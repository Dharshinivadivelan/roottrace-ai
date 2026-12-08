import pytest

from agents.evidence_agent import (
    EvidenceCollectionAgent,
)

from agents.agent_schema import (
    AgentName,
    EvidenceType,
    AgentExecutionStatus,
)

from agents.investigation_state import (
    create_investigation_state,
)

from simulator.scenario_registry import (
    execute_scenario,
)

from investigation.investigation_engine import (
    investigate_incident,
)


@pytest.fixture
def investigation_result():

    return {
        "investigation_id": "incident-001",

        "summary": {
            "total_traces": 1,
            "failed_traces": 1,
            "warning_traces": 0,
            "healthy_traces": 0,
            "uncorrelated_logs": 0,

            "root_cause_candidates": [
                {
                    "service": "database-service",
                    "trace_id": "trace-001",
                    "score": 95,
                    "base_score": 85,
                    "graph_score": 10,
                    "reasons": [
                        "Database connection failed"
                    ],
                }
            ],
        },

        "trace_analysis": {
            "total_traces": 1
        },

        "service_graph": {
            "total_nodes": 3,
            "total_edges": 2,
            "nodes": [],
            "edges": [],
        },

        "failure_propagation": {
            "investigations": [
                {
                    "trace_id": "trace-001",
                    "origin": "database-service",
                }
            ]
        },

        "anomaly_detection": {
            "status": "ANOMALIES_DETECTED",
            "algorithm": "isolation_forest",
            "anomalies": [
                {
                    "trace_id": "trace-001",
                    "prediction": "ANOMALOUS",
                    "anomaly_score": 0.8,
                    "threshold": 0.5,
                    "score_margin": 0.3,
                    "error_free": False,
                    "indicators": [],
                    "features": {},
                    "explanation_status": "AVAILABLE",
                }
            ],
        },
    }


@pytest.fixture
def agent():

    return EvidenceCollectionAgent()


@pytest.fixture
def state(investigation_result):

    return create_investigation_state(
        investigation_result
    )


def test_agent_name(agent):

    assert agent.agent_name == AgentName.EVIDENCE


def test_successful_execution(agent, state):

    response = agent.execute(state)

    assert (
        response.status
        == AgentExecutionStatus.SUCCESS
    )


def test_total_evidence(agent, state):

    response = agent.execute(state)

    assert len(state.evidence) == 5

    assert response.output["total_evidence"] == 5


@pytest.mark.parametrize(
    "evidence_type",
    [
        EvidenceType.TRACE,
        EvidenceType.GRAPH,
        EvidenceType.FAILURE_PROPAGATION,
        EvidenceType.ROOT_CAUSE,
        EvidenceType.ML_ANOMALY,
    ],
)
def test_supported_evidence_types(
    agent,
    state,
    evidence_type,
):

    agent.execute(state)

    assert any(
        evidence.evidence_type == evidence_type
        for evidence in state.evidence
    )


def test_unique_evidence_ids(agent, state):

    agent.execute(state)

    ids = [
        evidence.evidence_id
        for evidence in state.evidence
    ]

    assert len(ids) == len(set(ids))


def test_root_cause_service(agent, state):

    agent.execute(state)

    evidence = next(
        item
        for item in state.evidence
        if item.evidence_type
        == EvidenceType.ROOT_CAUSE
    )

    assert evidence.service == "database-service"

    assert evidence.details["score"] == 95

    assert (
        evidence.details["confirmed_root_cause"]
        is False
    )


def test_ml_anomaly_score(agent, state):

    agent.execute(state)

    evidence = next(
        item
        for item in state.evidence
        if item.evidence_type
        == EvidenceType.ML_ANOMALY
    )

    assert evidence.details["anomaly_score"] == 0.8

    assert evidence.details["threshold"] == 0.5

    assert (
        evidence.details["score_is_probability"]
        is False
    )


def test_error_free_anomaly(
    agent,
    investigation_result,
):

    investigation_result[
        "anomaly_detection"
    ]["anomalies"][0]["error_free"] = True

    state = create_investigation_state(
        investigation_result
    )

    agent.execute(state)

    evidence = next(
        item
        for item in state.evidence
        if item.evidence_type
        == EvidenceType.ML_ANOMALY
    )

    assert evidence.details["error_free"] is True

    assert "No explicit ERROR" in evidence.description


def test_missing_ml_model(
    agent,
    investigation_result,
):

    investigation_result["anomaly_detection"] = {
        "status": "MODEL_UNAVAILABLE"
    }

    state = create_investigation_state(
        investigation_result
    )

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.evidence) == 4

    assert (
        "Trained anomaly detection model unavailable"
        in state.missing_information
    )


def test_missing_trace_analysis(
    agent,
    investigation_result,
):

    investigation_result.pop("trace_analysis")

    state = create_investigation_state(
        investigation_result
    )

    agent.execute(state)

    assert (
        "Trace analysis results unavailable"
        in state.missing_information
    )


def test_missing_graph(
    agent,
    investigation_result,
):

    investigation_result.pop("service_graph")

    state = create_investigation_state(
        investigation_result
    )

    agent.execute(state)

    assert (
        "Service graph results unavailable"
        in state.missing_information
    )


def test_uncorrelated_logs(
    agent,
    investigation_result,
):

    investigation_result[
        "summary"
    ]["uncorrelated_logs"] = 3

    state = create_investigation_state(
        investigation_result
    )

    agent.execute(state)

    assert any(
        "3 logs could not be correlated" in item
        for item in state.missing_information
    )


def test_missing_root_cause_candidates(
    agent,
    investigation_result,
):

    investigation_result[
        "summary"
    ]["root_cause_candidates"] = []

    state = create_investigation_state(
        investigation_result
    )

    agent.execute(state)

    assert any(
        "No root cause candidates" in item
        for item in state.missing_information
    )


def test_missing_baseline(
    agent,
    investigation_result,
):

    investigation_result[
        "anomaly_detection"
    ]["anomalies"][0][
        "explanation_status"
    ] = "BASELINE_UNAVAILABLE"

    state = create_investigation_state(
        investigation_result
    )

    agent.execute(state)

    assert any(
        "Statistical anomaly explanation unavailable"
        in item
        for item in state.missing_information
    )


def test_no_anomalies(
    agent,
    investigation_result,
):

    investigation_result["anomaly_detection"] = {
        "status": "NO_ANOMALIES_DETECTED",
        "anomalies": [],
    }

    state = create_investigation_state(
        investigation_result
    )

    agent.execute(state)

    assert not any(
        item.evidence_type == EvidenceType.ML_ANOMALY
        for item in state.evidence
    )


def test_empty_investigation_result(agent):

    state = create_investigation_state({})

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.evidence) == 0

    assert len(state.missing_information) > 0


def test_evidence_summary(agent, state):

    response = agent.execute(state)

    counts = response.output["evidence_by_type"]

    assert counts["TRACE"] == 1

    assert counts["ROOT_CAUSE"] == 1

    assert counts["ML_ANOMALY"] == 1


def test_execution_history(agent, state):

    agent.execute(state)

    assert len(state.execution_history) == 1


def test_real_database_failure(agent):

    logs = execute_scenario(
        "database_failure"
    )

    result = investigate_incident(logs)

    state = create_investigation_state(result)

    response = agent.execute(state)

    assert response.is_successful

    assert any(
        evidence.evidence_type
        == EvidenceType.ROOT_CAUSE
        and evidence.service == "database-service"
        for evidence in state.evidence
    )


def test_real_successful_request(agent):

    logs = execute_scenario(
        "successful_request"
    )

    result = investigate_incident(logs)

    state = create_investigation_state(result)

    response = agent.execute(state)

    assert response.is_successful

    assert not any(
        evidence.evidence_type
        == EvidenceType.ROOT_CAUSE
        for evidence in state.evidence
    )