import pytest

from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentName,
    AgentExecutionStatus,
    InvestigationStatus,
    Evidence,
    EvidenceType,
)

from agents.investigation_state import InvestigationState


# -------------------------------------------------
# Successful test agent
# -------------------------------------------------

class SuccessfulAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        return {
            "processed": True,
            "investigation_id": state.investigation_id,
            "iteration": request.iteration,
            "context": request.context,
        }


# -------------------------------------------------
# Failing test agent
# -------------------------------------------------

class FailingAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.HYPOTHESIS)

    def process(self, state, request):

        raise RuntimeError("Simulated agent failure")


# -------------------------------------------------
# Skipped test agent
# -------------------------------------------------

class SkippedAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.VERIFICATION)

    def should_execute(self, state, request):

        return False

    def process(self, state, request):

        raise AssertionError(
            "Skipped agent should not execute"
        )


# -------------------------------------------------
# Invalid output agent
# -------------------------------------------------

class InvalidOutputAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.CONTRADICTION)

    def process(self, state, request):

        return "Invalid output"


# -------------------------------------------------
# State modification agent
# -------------------------------------------------

class StateModificationAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        state.add_evidence(
            Evidence(
                evidence_id="E001",
                evidence_type=EvidenceType.LOG,
                source="test_agent",
                description="Test evidence collected",
                service="database-service",
            )
        )

        return {
            "evidence_added": True
        }


# -------------------------------------------------
# State rollback agent
# -------------------------------------------------

class RollbackAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        state.add_evidence(
            Evidence(
                evidence_id="E002",
                evidence_type=EvidenceType.LOG,
                source="rollback_test",
                description="Temporary evidence",
            )
        )

        state.add_missing_information(
            "Temporary information"
        )

        raise RuntimeError(
            "Failure after state modification"
        )


# -------------------------------------------------
# Invalid investigation modification agent
# -------------------------------------------------

class InvalidStateAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        state.investigation_id = "modified-id"

        return {
            "modified": True
        }


# -------------------------------------------------
# Invalid source investigation modification agent
# -------------------------------------------------

class InvalidSourceAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        state.source_investigation_id = "modified-source"

        return {
            "modified": True
        }


# -------------------------------------------------
# Fixtures
# -------------------------------------------------

@pytest.fixture
def state():

    return InvestigationState()


@pytest.fixture
def successful_agent():

    return SuccessfulAgent()


# -------------------------------------------------
# Test 1: Agent initialization
# -------------------------------------------------

def test_agent_initialization(successful_agent):

    assert successful_agent.agent_name == (
        AgentName.EVIDENCE
    )


# -------------------------------------------------
# Test 2: Successful execution
# -------------------------------------------------

def test_successful_execution(
    successful_agent,
    state,
):

    response = successful_agent.execute(state)

    assert response.is_successful

    assert response.status == (
        AgentExecutionStatus.SUCCESS
    )

    assert response.output["processed"] is True


# -------------------------------------------------
# Test 3: Investigation ID propagation
# -------------------------------------------------

def test_investigation_id_propagation(
    successful_agent,
    state,
):

    response = successful_agent.execute(state)

    assert response.investigation_id == (
        state.investigation_id
    )

    assert response.output["investigation_id"] == (
        state.investigation_id
    )


# -------------------------------------------------
# Test 4: Context propagation
# -------------------------------------------------

def test_context_propagation(
    successful_agent,
    state,
):

    context = {
        "source": "test",
        "priority": "high",
    }

    response = successful_agent.execute(
        state,
        context=context,
    )

    assert response.output["context"] == context


# -------------------------------------------------
# Test 5: Iteration propagation
# -------------------------------------------------

def test_iteration_propagation(
    successful_agent,
    state,
):

    state.increment_iteration()

    response = successful_agent.execute(state)

    assert response.output["iteration"] == 1


# -------------------------------------------------
# Test 6: Execution duration
# -------------------------------------------------

def test_execution_duration(
    successful_agent,
    state,
):

    response = successful_agent.execute(state)

    assert response.duration_ms >= 0


# -------------------------------------------------
# Test 7: Successful execution history
# -------------------------------------------------

def test_successful_execution_history(
    successful_agent,
    state,
):

    successful_agent.execute(state)

    assert len(state.execution_history) == 1

    record = state.execution_history[0]

    assert record.agent_name == AgentName.EVIDENCE

    assert record.status == (
        AgentExecutionStatus.SUCCESS
    )

    assert record.error is None


# -------------------------------------------------
# Test 8: Failed execution
# -------------------------------------------------

def test_failed_execution(state):

    agent = FailingAgent()

    response = agent.execute(state)

    assert response.is_successful is False

    assert response.status == (
        AgentExecutionStatus.FAILED
    )

    assert response.error is not None


# -------------------------------------------------
# Test 9: Failure recorded in state
# -------------------------------------------------

def test_failure_recorded_in_state(state):

    agent = FailingAgent()

    agent.execute(state)

    assert len(state.errors) == 1

    assert len(state.execution_history) == 1

    assert state.execution_history[0].status == (
        AgentExecutionStatus.FAILED
    )


# -------------------------------------------------
# Test 10: Skipped execution
# -------------------------------------------------

def test_skipped_execution(state):

    agent = SkippedAgent()

    response = agent.execute(state)

    assert response.status == (
        AgentExecutionStatus.SKIPPED
    )

    assert response.error is None

    assert len(state.errors) == 0


# -------------------------------------------------
# Test 11: Invalid agent output
# -------------------------------------------------

def test_invalid_output(state):

    agent = InvalidOutputAgent()

    response = agent.execute(state)

    assert response.status == (
        AgentExecutionStatus.FAILED
    )

    assert response.error is not None


# -------------------------------------------------
# Test 12: Successful state modification
# -------------------------------------------------

def test_successful_state_modification(state):

    agent = StateModificationAgent()

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.evidence) == 1

    assert state.evidence[0].evidence_id == "E001"


# -------------------------------------------------
# Test 13: State rollback after failure
# -------------------------------------------------

def test_state_rollback_after_failure(state):

    agent = RollbackAgent()

    response = agent.execute(state)

    assert response.status == (
        AgentExecutionStatus.FAILED
    )

    assert len(state.evidence) == 0

    assert len(state.missing_information) == 0

    assert len(state.errors) == 1


# -------------------------------------------------
# Test 14: Investigation ID protection
# -------------------------------------------------

def test_investigation_id_protection(state):

    original_id = state.investigation_id

    agent = InvalidStateAgent()

    response = agent.execute(state)

    assert response.status == (
        AgentExecutionStatus.FAILED
    )

    assert state.investigation_id == original_id


# -------------------------------------------------
# Test 15: Source investigation ID protection
# -------------------------------------------------

def test_source_investigation_id_protection(state):

    state.source_investigation_id = "original-source"

    agent = InvalidSourceAgent()

    response = agent.execute(state)

    assert response.status == (
        AgentExecutionStatus.FAILED
    )

    assert state.source_investigation_id == (
        "original-source"
    )


# -------------------------------------------------
# Test 16-18: Inactive investigation protection
# -------------------------------------------------

@pytest.mark.parametrize(
    "status",
    [
        InvestigationStatus.COMPLETED,
        InvestigationStatus.PARTIAL,
        InvestigationStatus.FAILED,
    ],
)
def test_inactive_investigation(
    successful_agent,
    state,
    status,
):

    state.update_status(status)

    response = successful_agent.execute(state)

    assert response.status == (
        AgentExecutionStatus.SKIPPED
    )


# -------------------------------------------------
# Test 19: Multiple agent executions
# -------------------------------------------------

def test_multiple_agent_executions(
    successful_agent,
    state,
):

    successful_agent.execute(state)

    successful_agent.execute(state)

    assert len(state.execution_history) == 2

    execution_ids = [
        record.execution_id
        for record in state.execution_history
    ]

    assert len(execution_ids) == len(
        set(execution_ids)
    )


# -------------------------------------------------
# Test 20: Execution timestamps
# -------------------------------------------------

def test_execution_timestamps(
    successful_agent,
    state,
):

    successful_agent.execute(state)

    record = state.execution_history[0]

    assert record.completed_at >= record.started_at

    assert record.started_at.tzinfo is not None

    assert record.completed_at.tzinfo is not None


# -------------------------------------------------
# Test 21: Request and response traceability
# -------------------------------------------------

def test_request_response_traceability(
    successful_agent,
    state,
):

    response = successful_agent.execute(state)

    record = state.execution_history[0]

    assert record.request_id == response.request_id

    assert record.response_id == response.response_id

    assert record.request_id is not None

    assert record.response_id is not None


# -------------------------------------------------
# Test 22: Execution history iteration tracking
# -------------------------------------------------

def test_execution_history_iteration(
    successful_agent,
    state,
):

    state.increment_iteration()

    successful_agent.execute(state)

    record = state.execution_history[0]

    assert record.iteration == 1


# -------------------------------------------------
# Test 23: Sensitive error message protection
# -------------------------------------------------

def test_error_message_protection(state):

    agent = FailingAgent()

    response = agent.execute(state)

    assert "Simulated agent failure" not in response.error

    assert "RuntimeError" in response.error


# -------------------------------------------------
# Test 24: Independent investigation states
# -------------------------------------------------

def test_independent_investigation_states():

    first_state = InvestigationState()

    second_state = InvestigationState()

    agent = StateModificationAgent()

    agent.execute(first_state)

    assert len(first_state.evidence) == 1

    assert len(second_state.evidence) == 0

    assert len(second_state.execution_history) == 0


# -------------------------------------------------
# Test 25: Context isolation
# -------------------------------------------------

def test_context_isolation(state):

    class ContextModificationAgent(BaseAgent):

        def __init__(self):

            super().__init__(AgentName.EVIDENCE)

        def process(self, state, request):

            request.context["nested"]["value"] = 999

            return {
                "modified": True
            }

    context = {
        "nested": {
            "value": 100
        }
    }

    agent = ContextModificationAgent()

    response = agent.execute(
        state,
        context=context,
    )

    assert response.is_successful

    assert context["nested"]["value"] == 100