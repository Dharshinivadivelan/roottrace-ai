import pytest
import json

from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentName,
    InvestigationStatus,
    Evidence,
    EvidenceType,
)

from agents.investigation_state import InvestigationState

from agents.failure_handler import (
    AgentFailureHandler,
    RetryPolicy,
    FailureCategory,
)


# -------------------------------------------------
# Test agents
# -------------------------------------------------

class SuccessfulAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        return {"processed": True}


class TransientFailureAgent(BaseAgent):

    def __init__(self, failures=1):

        super().__init__(AgentName.EVIDENCE)

        self.failures = failures

        self.calls = 0

    def process(self, state, request):

        self.calls += 1

        if self.calls <= self.failures:

            raise TimeoutError(
                "Temporary timeout"
            )

        return {"processed": True}


class PermanentFailureAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.HYPOTHESIS)

    def process(self, state, request):

        raise ValueError(
            "Invalid investigation input"
        )


class SkippedAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.VERIFICATION)

    def should_execute(self, state, request):

        return False

    def process(self, state, request):

        return {}


class RollbackRetryAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

        self.calls = 0

    def process(self, state, request):

        self.calls += 1

        state.add_evidence(
            Evidence(
                evidence_id="E001",
                evidence_type=EvidenceType.LOG,
                source="test",
                description="Test evidence",
            )
        )

        if self.calls == 1:

            raise TimeoutError(
                "Temporary failure"
            )

        return {"processed": True}


# -------------------------------------------------
# Fixtures
# -------------------------------------------------

@pytest.fixture
def state():

    state = InvestigationState()

    state.update_status(
        InvestigationStatus.RUNNING
    )

    return state


@pytest.fixture
def handler():

    return AgentFailureHandler(
        retry_policy=RetryPolicy(
            max_retries=2,
            initial_delay_seconds=0,
            max_delay_seconds=0,
        )
    )


# -------------------------------------------------
# Retry policy tests
# -------------------------------------------------

def test_default_retry_policy():

    policy = RetryPolicy()

    assert policy.max_retries == 2


def test_invalid_retry_limit():

    with pytest.raises(ValueError):

        RetryPolicy(max_retries=-1)


def test_excessive_retry_limit():

    with pytest.raises(ValueError):

        RetryPolicy(max_retries=10)


def test_negative_delay():

    with pytest.raises(ValueError):

        RetryPolicy(initial_delay_seconds=-1)


def test_invalid_backoff():

    with pytest.raises(ValueError):

        RetryPolicy(backoff_multiplier=0.5)


def test_exponential_backoff():

    policy = RetryPolicy()

    assert policy.get_delay(1) == 0.25

    assert policy.get_delay(2) == 0.50


def test_maximum_delay():

    policy = RetryPolicy(
        initial_delay_seconds=1,
        backoff_multiplier=2,
        max_delay_seconds=2,
    )

    assert policy.get_delay(5) == 2


def test_nonfinite_delay():

    with pytest.raises(ValueError):

        RetryPolicy(
            initial_delay_seconds=float("inf")
        )


# -------------------------------------------------
# Failure classification tests
# -------------------------------------------------

@pytest.mark.parametrize(
    "error, expected",
    [
        (
            "TimeoutError: Agent processing failed",
            FailureCategory.TRANSIENT,
        ),
        (
            "ConnectionError: Agent processing failed",
            FailureCategory.TRANSIENT,
        ),
        (
            "ValueError: Agent processing failed",
            FailureCategory.VALIDATION,
        ),
        (
            "TypeError: Agent processing failed",
            FailureCategory.VALIDATION,
        ),
        (
            "ValidationError: Agent processing failed",
            FailureCategory.VALIDATION,
        ),
        (
            "LLMConfigurationError: Agent processing failed",
            FailureCategory.CONFIGURATION,
        ),
        (
            "RuntimeError: Agent processing failed",
            FailureCategory.EXECUTION,
        ),
        (
            "UnexpectedError",
            FailureCategory.UNKNOWN,
        ),
        (
            None,
            FailureCategory.UNKNOWN,
        ),
    ],
)
def test_failure_classification(
    handler,
    error,
    expected,
):

    assert handler.classify_failure(error) == expected


# -------------------------------------------------
# Agent recovery tests
# -------------------------------------------------

def test_successful_execution(handler, state):

    result = handler.execute_with_recovery(
        SuccessfulAgent(),
        state,
    )

    assert result["final_status"] == "SUCCESS"

    assert result["total_attempts"] == 1

    assert result["should_continue"] is True


def test_transient_failure_recovery(handler, state):

    result = handler.execute_with_recovery(
        TransientFailureAgent(failures=1),
        state,
    )

    assert result["final_status"] == "SUCCESS"

    assert result["total_attempts"] == 2

    assert result["recovered"] is True


def test_multiple_retries(handler, state):

    result = handler.execute_with_recovery(
        TransientFailureAgent(failures=2),
        state,
    )

    assert result["total_attempts"] == 3

    assert result["retries_completed"] == 2

    assert result["recovered"] is True


def test_retry_limit(handler, state):

    result = handler.execute_with_recovery(
        TransientFailureAgent(failures=10),
        state,
    )

    assert result["total_attempts"] == 3

    assert result["final_status"] == "FAILED"

    assert result["recovered"] is False


def test_permanent_failure_not_retried(
    handler,
    state,
):

    result = handler.execute_with_recovery(
        PermanentFailureAgent(),
        state,
    )

    assert result["total_attempts"] == 1

    assert result["retries_completed"] == 0


def test_critical_failure_stops_investigation(
    handler,
    state,
):

    result = handler.execute_with_recovery(
        PermanentFailureAgent(),
        state,
        critical=True,
    )

    assert result["final_action"] == "STOP"

    assert result["should_continue"] is False

    assert state.status == InvestigationStatus.FAILED


def test_noncritical_failure_continues(
    handler,
    state,
):

    result = handler.execute_with_recovery(
        PermanentFailureAgent(),
        state,
        critical=False,
    )

    assert result["should_continue"] is True

    assert result["partial_result"] is True

    assert state.status == InvestigationStatus.RUNNING


def test_noncritical_failure_information_gap(
    handler,
    state,
):

    handler.execute_with_recovery(
        PermanentFailureAgent(),
        state,
        critical=False,
    )

    assert len(state.missing_information) == 1


def test_critical_skipped_agent(handler, state):

    result = handler.execute_with_recovery(
        SkippedAgent(),
        state,
        critical=True,
    )

    assert result["final_status"] == "SKIPPED"

    assert result["total_attempts"] == 1

    assert result["should_continue"] is False

    assert state.status == InvestigationStatus.PARTIAL


def test_noncritical_skipped_agent(handler, state):

    result = handler.execute_with_recovery(
        SkippedAgent(),
        state,
        critical=False,
    )

    assert result["should_continue"] is True

    assert result["partial_result"] is True


def test_retry_execution_history(handler, state):

    handler.execute_with_recovery(
        TransientFailureAgent(failures=2),
        state,
    )

    assert len(state.execution_history) == 3


def test_retry_failure_history_preserved(
    handler,
    state,
):

    handler.execute_with_recovery(
        TransientFailureAgent(failures=1),
        state,
    )

    assert len(state.errors) == 1

    assert state.execution_history[0].status.value == (
        "FAILED"
    )

    assert state.execution_history[1].status.value == (
        "SUCCESS"
    )


def test_retry_state_rollback(handler, state):

    result = handler.execute_with_recovery(
        RollbackRetryAgent(),
        state,
    )

    assert result["recovered"] is True

    assert len(state.evidence) == 1

    assert state.evidence[0].evidence_id == "E001"


def test_disabled_retries(state):

    handler = AgentFailureHandler(
        RetryPolicy(max_retries=0)
    )

    result = handler.execute_with_recovery(
        TransientFailureAgent(failures=1),
        state,
    )

    assert result["total_attempts"] == 1


def test_invalid_agent(handler, state):

    with pytest.raises(TypeError):

        handler.execute_with_recovery(
            "invalid-agent",
            state,
        )


def test_json_serializable_result(handler, state):

    result = handler.execute_with_recovery(
        SuccessfulAgent(),
        state,
    )

    assert isinstance(
        json.dumps(result, allow_nan=False),
        str,
    )


def test_inactive_investigation(handler, state):

    state.update_status(
        InvestigationStatus.COMPLETED
    )

    with pytest.raises(RuntimeError):

        handler.execute_with_recovery(
            SuccessfulAgent(),
            state,
        )


def test_remaining_agent_after_noncritical_failure(
    handler,
    state,
):

    handler.execute_with_recovery(
        PermanentFailureAgent(),
        state,
        critical=False,
    )

    result = handler.execute_with_recovery(
        SuccessfulAgent(),
        state,
    )

    assert result["final_status"] == "SUCCESS"