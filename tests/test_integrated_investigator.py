import json
import pytest

from agents.agent_schema import (
    AgentName,
    Evidence,
    EvidenceType,
)

from agents.base_agent import BaseAgent

from agents.integrated_investigator import (
    IntegratedInvestigationEngine,
    investigate_with_agents,
)

from agents.llm_provider import DisabledLLMProvider

from agents.failure_handler import RetryPolicy

from simulator.scenario_registry import execute_scenario


# ----------------------------------------
# Fixtures
# ----------------------------------------

@pytest.fixture
def engine():

    return IntegratedInvestigationEngine(
        provider=DisabledLLMProvider(),
        retry_policy=RetryPolicy(
            max_retries=2,
            initial_delay_seconds=0,
            max_delay_seconds=0,
        ),
    )


@pytest.fixture
def database_logs():

    return execute_scenario(
        "database_failure"
    )


@pytest.fixture
def result(engine, database_logs):

    return engine.investigate(
        database_logs,
        max_iterations=3,
    )


# ----------------------------------------
# Custom agents for failure testing
# ----------------------------------------

class PermanentFailureAgent(BaseAgent):

    def __init__(self):

        super().__init__(
            AgentName.EVIDENCE
        )

    def process(self, state, request):

        raise ValueError(
            "Controlled permanent failure"
        )


class TransientFailureAgent(BaseAgent):

    def __init__(self):

        super().__init__(
            AgentName.EVIDENCE
        )

        self.attempts = 0

    def process(self, state, request):

        self.attempts += 1

        if self.attempts == 1:

            state.add_evidence(
                Evidence(
                    evidence_id="FAILED_ATTEMPT",
                    evidence_type=EvidenceType.LOG,
                    source="test_fixture",
                    description="Uncommitted evidence",
                )
            )

            raise TimeoutError(
                "Controlled transient failure"
            )

        if state.get_evidence("RECOVERED") is None:

            state.add_evidence(
                Evidence(
                    evidence_id="RECOVERED",
                    evidence_type=EvidenceType.LOG,
                    source="test_fixture",
                    description="Successful retry evidence",
                )
            )

        return {
            "recovered": True
        }


class FailedRemediationAgent(BaseAgent):

    def __init__(self):

        super().__init__(
            AgentName.REMEDIATION
        )

    def process(self, state, request):

        raise ValueError(
            "Controlled remediation failure"
        )


# ----------------------------------------
# Input validation
# ----------------------------------------

@pytest.mark.parametrize(
    "invalid_logs",
    [
        None,
        "invalid",
        123,
        {},
        (),
        [None],
        ["invalid"],
    ],
)
def test_invalid_log_input(engine, invalid_logs):

    with pytest.raises((ValueError, TypeError)):

        engine.investigate(invalid_logs)


@pytest.mark.parametrize(
    "limit",
    [
        0,
        -1,
        11,
        True,
        1.5,
        "3",
        None,
    ],
)
def test_invalid_iteration_limits(
    engine,
    database_logs,
    limit,
):

    with pytest.raises((ValueError, TypeError)):

        engine.investigate(
            database_logs,
            max_iterations=limit,
        )


@pytest.mark.parametrize(
    "invalid_result",
    [
        None,
        [],
        "",
        {},
    ],
)
def test_invalid_investigation_result(
    engine,
    invalid_result,
):

    with pytest.raises((ValueError, TypeError)):

        engine.investigate_result(
            invalid_result
        )


# ----------------------------------------
# Complete pipeline
# ----------------------------------------

def test_database_investigation_status(result):

    assert result["status"] == "PARTIAL"


def test_investigation_id_available(result):

    assert result["investigation_id"]


def test_source_investigation_id(result):

    assert result["source_investigation_id"] == (
        result["investigation"]["investigation_id"]
    )


def test_root_cause_preserved(result):

    candidates = result[
        "investigation"
    ]["summary"]["root_cause_candidates"]

    assert candidates

    assert candidates[0]["service"] == (
        "database-service"
    )


def test_evidence_collected(result):

    assert result["evidence"]

    assert result["summary"]["total_evidence"] == (
        len(result["evidence"])
    )


def test_hypotheses_generated(result):

    assert result["hypotheses"]

    assert result["summary"]["total_hypotheses"] == (
        len(result["hypotheses"])
    )


def test_recommendations_generated(result):

    assert result["recommendations"]

    assert result["summary"][
        "total_recommendations"
    ] == len(result["recommendations"])


def test_final_report_generated(result):

    assert result["final_report"] is not None

    assert result["summary"]["report_available"] is True


# ----------------------------------------
# Iteration management
# ----------------------------------------

def test_iteration_limit_respected(
    engine,
    database_logs,
):

    result = engine.investigate(
        database_logs,
        max_iterations=1,
    )

    assert result["iterations_completed"] == 1


def test_iteration_history_count(result):

    assert len(result["iteration_history"]) == (
        result["iterations_completed"]
    )


def test_iteration_sequence(result):

    actual = [
        item["iteration"]

        for item in result["iteration_history"]
    ]

    expected = list(
        range(
            1,
            result["iterations_completed"] + 1,
        )
    )

    assert actual == expected


def test_no_new_progress_stop(result):

    assert result["stop_reason"] == (
        "NO_NEW_PROGRESS"
    )


def test_core_agent_execution_order(result):

    expected = [
        "evidence_agent",
        "hypothesis_agent",
        "verification_agent",
        "contradiction_agent",
    ]

    for iteration in result["iteration_history"]:

        actual = [
            item["agent_name"]

            for item in iteration["agent_results"]
        ]

        assert actual == expected


def test_finalization_agent_order(result):

    actual = [
        item["agent_name"]

        for item in result["finalization_history"]
    ]

    assert actual == [
        "remediation_agent",
        "report_agent",
    ]


# ----------------------------------------
# Critical agent failure
# ----------------------------------------

def test_critical_agent_failure(
    engine,
    database_logs,
):

    engine.core_agent_factories = [
        (PermanentFailureAgent, True)
    ]

    result = engine.investigate(
        database_logs
    )

    assert result["status"] == "FAILED"

    assert result["stop_reason"] == (
        "CRITICAL_AGENT_FAILURE"
    )


def test_critical_failure_skips_finalization(
    engine,
    database_logs,
):

    engine.core_agent_factories = [
        (PermanentFailureAgent, True)
    ]

    result = engine.investigate(
        database_logs
    )

    assert result["finalization_history"] == []

    assert result["final_report"] is None


def test_permanent_failure_not_retried(
    engine,
    database_logs,
):

    engine.core_agent_factories = [
        (PermanentFailureAgent, True)
    ]

    result = engine.investigate(
        database_logs
    )

    execution = result[
        "iteration_history"
    ][0]["agent_results"][0]

    assert execution["total_attempts"] == 1

    assert execution["retries_completed"] == 0


# ----------------------------------------
# Transient failure recovery
# ----------------------------------------

def test_transient_failure_recovery(
    engine,
    database_logs,
):

    engine.core_agent_factories[0] = (
        TransientFailureAgent,
        True,
    )

    result = engine.investigate(
        database_logs
    )

    assert result["status"] != "FAILED"

    assert result["recovery_summary"][
        "recovered_invocations"
    ] >= 1


def test_transient_failure_retry_count(
    engine,
    database_logs,
):

    engine.core_agent_factories[0] = (
        TransientFailureAgent,
        True,
    )

    result = engine.investigate(
        database_logs
    )

    execution = result[
        "iteration_history"
    ][0]["agent_results"][0]

    assert execution["total_attempts"] == 2

    assert execution["retries_completed"] == 1

    assert execution["recovered"] is True

    assert execution["final_status"] == "SUCCESS"


def test_failed_attempt_state_rollback(
    engine,
    database_logs,
):

    engine.core_agent_factories[0] = (
        TransientFailureAgent,
        True,
    )

    result = engine.investigate(
        database_logs
    )

    evidence_ids = {
        item["evidence_id"]

        for item in result["evidence"]
    }

    assert "FAILED_ATTEMPT" not in evidence_ids

    assert "RECOVERED" in evidence_ids


# ----------------------------------------
# Non-critical agent failure
# ----------------------------------------

def test_noncritical_failure_partial_status(
    engine,
    database_logs,
):

    engine.final_agent_factories[0] = (
        FailedRemediationAgent,
        False,
    )

    result = engine.investigate(
        database_logs
    )

    assert result["status"] == "PARTIAL"

    assert result["recovery_summary"][
        "unresolved_agent_failures"
    ] >= 1


def test_report_generated_after_remediation_failure(
    engine,
    database_logs,
):

    engine.final_agent_factories[0] = (
        FailedRemediationAgent,
        False,
    )

    result = engine.investigate(
        database_logs
    )

    assert result["final_report"] is not None

    report_execution = result[
        "finalization_history"
    ][-1]

    assert report_execution["agent_name"] == (
        "report_agent"
    )

    assert report_execution["final_status"] == (
        "SUCCESS"
    )


# ----------------------------------------
# Execution history
# ----------------------------------------

def test_execution_history_consistency(result):

    statistics = result[
        "execution_history"
    ]["statistics"]

    assert statistics["total_executions"] == (
        result["summary"]["total_agent_executions"]
    )


def test_successful_pipeline_has_no_failures(result):

    assert result["execution_history"][
        "statistics"
    ]["failed_executions"] == 0


def test_recovery_summary_consistency(result):

    recovery = result["recovery_summary"]

    assert recovery["total_attempts"] >= (
        recovery["total_agent_invocations"]
    )

    assert recovery["total_retries"] == 0

    assert recovery["unresolved_agent_failures"] == 0


# ----------------------------------------
# Evidence and recommendation integrity
# ----------------------------------------

def test_evidence_reference_integrity(result):

    evidence_ids = {
        item["evidence_id"]

        for item in result["evidence"]
    }

    for hypothesis in result["hypotheses"]:

        references = (
            hypothesis["supporting_evidence_ids"]

            + hypothesis["opposing_evidence_ids"]
        )

        assert set(references).issubset(
            evidence_ids
        )


def test_human_approval_required(result):

    assert result["recommendations"]

    assert all(
        item["requires_human_approval"]

        for item in result["recommendations"]
    )


def test_automatic_remediation_disabled(result):

    assert result["final_report"][
        "recommended_actions"
    ]["automatic_execution"] is False


# ----------------------------------------
# Reliability evaluation
# ----------------------------------------

def test_reliability_sections_available(result):

    reliability = result["reliability"]

    assert "evidence_grounding" in reliability

    assert "reliability_indicators" in reliability

    assert "recommendation_safety" in reliability


def test_no_unsupported_hallucination_claim(result):

    assert result["reliability"][
        "reliability_indicators"
    ]["hallucination_free_verified"] is False


def test_root_cause_not_falsely_confirmed(result):

    assert result["final_report"][
        "executive_summary"
    ]["root_cause_confirmed"] is False


# ----------------------------------------
# Report consistency
# ----------------------------------------

def test_final_report_status_consistency(result):

    assert result["final_report"][
        "final_investigation_status"
    ] == result["status"]


def test_report_stop_reason_consistency(result):

    assert result["final_report"][
        "stop_reason"
    ] == result["stop_reason"]


def test_report_recovery_summary_consistency(result):

    assert result["final_report"][
        "recovery_summary"
    ] == result["recovery_summary"]


# ----------------------------------------
# Independent investigations
# ----------------------------------------

def test_independent_investigation_ids(
    engine,
    database_logs,
):

    first = engine.investigate(
        database_logs
    )

    second = engine.investigate(
        database_logs
    )

    assert first["investigation_id"] != (
        second["investigation_id"]
    )


def test_independent_evidence_records(
    engine,
    database_logs,
):

    first = engine.investigate(
        database_logs
    )

    second = engine.investigate(
        database_logs
    )

    first_ids = {
        item["evidence_id"]

        for item in first["evidence"]
    }

    second_ids = {
        item["evidence_id"]

        for item in second["evidence"]
    }

    assert first_ids.isdisjoint(second_ids)


# ----------------------------------------
# Empty and healthy investigations
# ----------------------------------------

def test_empty_logs(engine):

    result = engine.investigate([])

    assert result["status"] != "FAILED"

    assert result["investigation"]["summary"][
        "total_logs"
    ] == 0


def test_healthy_investigation(engine):

    logs = execute_scenario(
        "successful_request"
    )

    result = engine.investigate(logs)

    assert result["status"] != "FAILED"

    assert result["investigation"]["summary"][
        "failed_traces"
    ] == 0

    assert result["investigation"]["summary"][
        "root_cause_candidates"
    ] == []


# ----------------------------------------
# Public helper function
# ----------------------------------------

def test_public_investigation_function(
    database_logs,
):

    result = investigate_with_agents(
        database_logs,
        max_iterations=3,
        provider=DisabledLLMProvider(),
    )

    assert result["investigation_id"]

    assert result["final_report"] is not None


# ----------------------------------------
# JSON serialization
# ----------------------------------------

def test_json_serializable_response(result):

    serialized = json.dumps(
        result,
        allow_nan=False,
    )

    restored = json.loads(serialized)

    assert restored["investigation_id"] == (
        result["investigation_id"]
    )


def test_processing_time_nonnegative(result):

    assert result["agent_processing_time_ms"] >= 0

    assert result["total_processing_time_ms"] >= 0