import pytest

from unittest.mock import Mock

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    HypothesisStatus,
)

from agents.investigation_state import InvestigationState

from agents.hypothesis_agent import (
    HypothesisGenerationAgent,
)

from agents.llm_provider import (
    DisabledLLMProvider,
    BaseLLMProvider,
    LLMUnavailableError,
)


@pytest.fixture
def agent():

    return HypothesisGenerationAgent(
        provider=DisabledLLMProvider()
    )


@pytest.fixture
def database_state():

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_id="E001",
            evidence_type=EvidenceType.ROOT_CAUSE,
            source="root_cause_ranker",
            service="database-service",
            description="Database ranked as potential root cause",
            details={
                "score": 95,
                "confirmed_root_cause": False,
            },
        )
    )

    return state


@pytest.fixture
def anomaly_state():

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_id="E002",
            evidence_type=EvidenceType.ML_ANOMALY,
            source="anomaly_detector",
            description="Abnormal request behaviour",
            trace_id="trace-001",
            details={
                "error_free": True,
            },
        )
    )

    return state


def test_database_hypothesis_generation(
    agent,
    database_state,
):

    response = agent.execute(database_state)

    assert response.is_successful

    assert len(database_state.hypotheses) == 4


def test_database_hypothesis_titles(
    agent,
    database_state,
):

    agent.execute(database_state)

    titles = [
        item.title
        for item in database_state.hypotheses
    ]

    assert "Database connectivity failure" in titles

    assert "Database connection pool exhaustion" in titles

    assert "Database service unavailable" in titles


def test_hypotheses_are_proposed(
    agent,
    database_state,
):

    agent.execute(database_state)

    assert all(
        item.status == HypothesisStatus.PROPOSED
        for item in database_state.hypotheses
    )


def test_evidence_references(
    agent,
    database_state,
):

    agent.execute(database_state)

    for hypothesis in database_state.hypotheses:

        assert "E001" in hypothesis.supporting_evidence_ids


def test_missing_evidence_present(
    agent,
    database_state,
):

    agent.execute(database_state)

    assert all(
        hypothesis.missing_evidence
        for hypothesis in database_state.hypotheses
    )


def test_disabled_llm_fallback(
    agent,
    database_state,
):

    response = agent.execute(database_state)

    assert response.output["llm_used"] is False

    assert (
        response.output["generation_mode"]
        == "deterministic_fallback"
    )


def test_no_duplicate_hypotheses(
    agent,
    database_state,
):

    agent.execute(database_state)

    response = agent.execute(database_state)

    assert len(database_state.hypotheses) == 4

    assert response.output["new_hypotheses"] == 0


def test_silent_anomaly_hypothesis(
    agent,
    anomaly_state,
):

    response = agent.execute(anomaly_state)

    assert response.is_successful

    assert len(anomaly_state.hypotheses) == 1

    assert (
        anomaly_state.hypotheses[0].title
        == "Silent operational degradation"
    )


def test_empty_evidence(agent):

    state = InvestigationState()

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.hypotheses) == 0


def test_healthy_trace(agent):

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_type=EvidenceType.TRACE,
            source="trace_analyzer",
            description="Healthy request traces",
            details={
                "failed_traces": 0,
            },
        )
    )

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.hypotheses) == 0


def test_failed_trace_without_candidates(agent):

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_type=EvidenceType.TRACE,
            source="trace_analyzer",
            description="Failed request traces",
            details={
                "failed_traces": 2,
            },
        )
    )

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.hypotheses) == 1

    assert (
        state.hypotheses[0].title
        == "Unidentified service failure"
    )


@pytest.mark.parametrize(
    "service, expected_count",
    [
        ("payment-service", 3),
        ("auth-service", 2),
        ("inventory-service", 3),
    ],
)
def test_service_specific_hypotheses(
    agent,
    service,
    expected_count,
):

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_type=EvidenceType.ROOT_CAUSE,
            source="root_cause_ranker",
            service=service,
            description="Potential root cause",
        )
    )

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.hypotheses) == expected_count


def test_valid_llm_generation(database_state):

    provider = Mock(spec=BaseLLMProvider)

    provider.is_available.return_value = True

    provider.generate_json.return_value = {
        "hypotheses": [
            {
                "title": "Possible database outage",
                "description": "Database may be unavailable",
                "suspected_service": "database-service",
                "supporting_evidence_ids": ["E001"],
                "missing_evidence": [
                    "Database health metrics"
                ],
                "reasoning": "Potential failure origin",
            }
        ]
    }

    agent = HypothesisGenerationAgent(
        provider=provider
    )

    response = agent.execute(database_state)

    assert response.is_successful

    assert response.output["llm_used"] is True

    assert len(database_state.hypotheses) == 1


def test_invented_evidence_id_fallback(database_state):

    provider = Mock(spec=BaseLLMProvider)

    provider.is_available.return_value = True

    provider.generate_json.return_value = {
        "hypotheses": [
            {
                "title": "Invalid hypothesis",
                "description": "Invalid evidence reference",
                "supporting_evidence_ids": ["FAKE-ID"],
            }
        ]
    }

    agent = HypothesisGenerationAgent(
        provider=provider
    )

    response = agent.execute(database_state)

    assert response.is_successful

    assert response.output["llm_used"] is False

    assert len(database_state.hypotheses) == 4


def test_unknown_service_fallback(database_state):

    provider = Mock(spec=BaseLLMProvider)

    provider.is_available.return_value = True

    provider.generate_json.return_value = {
        "hypotheses": [
            {
                "title": "Unknown service failure",
                "description": "Invalid service reference",
                "suspected_service": "fake-service",
                "supporting_evidence_ids": ["E001"],
            }
        ]
    }

    agent = HypothesisGenerationAgent(
        provider=provider
    )

    response = agent.execute(database_state)

    assert response.is_successful

    assert response.output["llm_used"] is False


def test_empty_llm_output_fallback(database_state):

    provider = Mock(spec=BaseLLMProvider)

    provider.is_available.return_value = True

    provider.generate_json.return_value = {
        "hypotheses": []
    }

    agent = HypothesisGenerationAgent(
        provider=provider
    )

    response = agent.execute(database_state)

    assert response.is_successful

    assert response.output["llm_used"] is False

    assert len(database_state.hypotheses) == 4


def test_llm_failure_fallback(database_state):

    provider = Mock(spec=BaseLLMProvider)

    provider.is_available.return_value = True

    provider.generate_json.side_effect = (
        LLMUnavailableError("API unavailable")
    )

    agent = HypothesisGenerationAgent(
        provider=provider
    )

    response = agent.execute(database_state)

    assert response.is_successful

    assert response.output["llm_used"] is False

    assert len(database_state.hypotheses) == 4


def test_maximum_hypothesis_limit(agent):

    state = InvestigationState()

    for index in range(20):

        state.add_evidence(
            Evidence(
                evidence_type=EvidenceType.ROOT_CAUSE,
                source="root_cause_ranker",
                service=f"service-{index}",
                description="Potential root cause",
            )
        )

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.hypotheses) <= 10