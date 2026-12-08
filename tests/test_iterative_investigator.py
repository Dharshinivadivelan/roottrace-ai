import pytest

from pydantic import ValidationError

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
    InvestigationStatus,
)

from agents.investigation_state import (
    InvestigationState,
)

from agents.iteration_controller import (
    InvestigationIterationController,
)

from agents.iterative_investigator import (
    IterativeInvestigationEngine,
)

from agents.llm_provider import DisabledLLMProvider


@pytest.fixture
def controller():

    return InvestigationIterationController()


@pytest.fixture
def engine():

    return IterativeInvestigationEngine(
        provider=DisabledLLMProvider()
    )


@pytest.fixture
def unresolved_state():

    state = InvestigationState(
        max_iterations=3
    )

    state.update_status(
        InvestigationStatus.RUNNING
    )

    state.increment_iteration()

    state.add_hypothesis(
        Hypothesis(
            title="Possible database failure",
            description="Requires additional evidence",
            status=(
                HypothesisStatus.INSUFFICIENT_EVIDENCE
            ),
        )
    )

    return state


@pytest.fixture
def database_result():

    return {
        "investigation_id": "incident-001",

        "summary": {
            "total_traces": 1,
            "failed_traces": 1,
            "warning_traces": 0,
            "healthy_traces": 0,
            "root_cause_candidates": [
                {
                    "service": "database-service",
                    "score": 95,
                    "trace_id": "trace-001",
                }
            ],
        },

        "trace_analysis": {
            "available": True,
        },

        "service_graph": {
            "total_nodes": 3,
            "total_edges": 2,
        },

        "failure_propagation": {
            "available": True,
        },

        "anomaly_detection": {
            "status": "NO_ANOMALIES_DETECTED",
            "anomalies": [],
        },
    }


def test_first_iteration_progress(
    controller,
    unresolved_state,
):

    result = controller.evaluate(
        unresolved_state
    )

    assert result["progress_detected"] is True

    assert result["should_continue"] is True


def test_no_progress_detection(
    controller,
    unresolved_state,
):

    controller.evaluate(
        unresolved_state
    )

    result = controller.evaluate(
        unresolved_state
    )

    assert result["progress_detected"] is False

    assert result["should_continue"] is False

    assert result["stop_reason"] == (
        "NO_NEW_PROGRESS"
    )


def test_new_evidence_progress(
    controller,
    unresolved_state,
):

    controller.evaluate(
        unresolved_state
    )

    unresolved_state.add_evidence(
        Evidence(
            evidence_type=EvidenceType.LOG,
            source="test",
            description="Additional telemetry",
        )
    )

    result = controller.evaluate(
        unresolved_state
    )

    assert result["progress_detected"] is True


def test_maximum_iterations(
    controller,
    unresolved_state,
):

    unresolved_state.increment_iteration()

    unresolved_state.increment_iteration()

    result = controller.evaluate(
        unresolved_state
    )

    assert result["should_continue"] is False

    assert result["stop_reason"] == (
        "MAX_ITERATIONS_REACHED"
    )


def test_resolved_hypothesis(
    controller,
    unresolved_state,
):

    unresolved_state.hypotheses[0].status = (
        HypothesisStatus.SUPPORTED
    )

    result = controller.evaluate(
        unresolved_state
    )

    assert result["should_continue"] is False

    assert result["stop_reason"] == (
        "NO_UNRESOLVED_HYPOTHESES"
    )


def test_empty_hypotheses(controller):

    state = InvestigationState()

    result = controller.evaluate(state)

    assert result["unresolved_hypotheses"] == 0


def test_timestamp_does_not_affect_progress(
    controller,
    unresolved_state,
):

    first = controller.create_fingerprint(
        unresolved_state
    )

    unresolved_state.touch()

    second = controller.create_fingerprint(
        unresolved_state
    )

    assert first == second


def test_iteration_count_not_progress(
    controller,
    unresolved_state,
):

    first = controller.create_fingerprint(
        unresolved_state
    )

    unresolved_state.increment_iteration()

    second = controller.create_fingerprint(
        unresolved_state
    )

    assert first == second


def test_database_investigation(
    engine,
    database_result,
):

    result = engine.run(database_result)

    assert result["status"] == "PARTIAL"

    assert result["summary"][
        "total_hypotheses"
    ] == 4


def test_database_unresolved_hypotheses(
    engine,
    database_result,
):

    result = engine.run(database_result)

    assert result["unresolved_hypotheses"] == 3


def test_no_progress_stopping(
    engine,
    database_result,
):

    result = engine.run(database_result)

    assert result["stop_reason"] == (
        "NO_NEW_PROGRESS"
    )

    assert result["iterations_completed"] == 2


def test_single_iteration_limit(
    engine,
    database_result,
):

    result = engine.run(
        database_result,
        max_iterations=1,
    )

    assert result["iterations_completed"] == 1

    assert result["stop_reason"] == (
        "MAX_ITERATIONS_REACHED"
    )


def test_iteration_history(
    engine,
    database_result,
):

    result = engine.run(database_result)

    assert len(
        result["iteration_history"]
    ) == result["iterations_completed"]


def test_agent_execution_count(
    engine,
    database_result,
):

    result = engine.run(database_result)

    assert result["summary"][
        "total_agent_executions"
    ] == result["iterations_completed"] * 4


def test_no_duplicate_hypotheses(
    engine,
    database_result,
):

    result = engine.run(database_result)

    assert len(
        result["state"]["hypotheses"]
    ) == 4


def test_no_duplicate_evidence(
    engine,
    database_result,
):

    result = engine.run(database_result)

    evidence = result["state"]["evidence"]

    evidence_ids = [
        item["evidence_id"]
        for item in evidence
    ]

    assert len(evidence_ids) == len(
        set(evidence_ids)
    )

    assert len(evidence) == 4


def test_empty_investigation(engine):

    with pytest.raises(ValueError):

        engine.run({})


def test_invalid_investigation(engine):

    with pytest.raises(TypeError):

        engine.run([])


def test_invalid_iteration_limit(
    engine,
    database_result,
):

    with pytest.raises(ValidationError):

        engine.run(
            database_result,
            max_iterations=0,
        )


def test_independent_investigations(
    engine,
    database_result,
):

    first = engine.run(database_result)

    second = engine.run(database_result)

    assert first["investigation_id"] != (
        second["investigation_id"]
    )

    assert first["iterations_completed"] == (
        second["iterations_completed"]
    )


def test_critical_agent_failure(
    engine,
    database_result,
    monkeypatch,
):

    def fail_process(state, request):

        raise RuntimeError(
            "Simulated agent failure"
        )

    monkeypatch.setattr(
        engine.agents[0],
        "process",
        fail_process,
    )

    result = engine.run(database_result)

    assert result["status"] == "FAILED"

    assert result["stop_reason"] == (
        "CRITICAL_AGENT_FAILURE"
    )

    assert result["iterations_completed"] == 1