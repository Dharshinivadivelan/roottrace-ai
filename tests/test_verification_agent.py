import pytest

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
)

from agents.investigation_state import InvestigationState

from agents.hypothesis_agent import (
    HypothesisGenerationAgent,
)

from agents.verification_agent import (
    HypothesisVerificationAgent,
)

from agents.llm_provider import DisabledLLMProvider


@pytest.fixture
def agent():

    return HypothesisVerificationAgent()


@pytest.fixture
def database_state():

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_id="E001",
            evidence_type=EvidenceType.ROOT_CAUSE,
            source="root_cause_ranker",
            service="database-service",
            description="Database ranked as failure candidate",
            details={
                "score": 95,
                "confirmed_root_cause": False,
            },
        )
    )

    generator = HypothesisGenerationAgent(
        provider=DisabledLLMProvider()
    )

    response = generator.execute(state)

    assert response.is_successful

    return state


def find_hypothesis(state, title):

    return next(
        item
        for item in state.hypotheses
        if item.title == title
    )


def add_verification_finding(
    state,
    hypothesis,
    outcome,
    reliable=True,
    scope_verified=True,
    service="database-service",
):

    state.add_evidence(
        Evidence(
            evidence_type=EvidenceType.LOG,
            source="test_verification_fixture",
            service=service,
            description="Structured test verification finding",
            details={
                "verification_finding": {
                    "hypothesis_id": (
                        hypothesis.hypothesis_id
                    ),
                    "outcome": outcome,
                    "reliable": reliable,
                    "incident_scope_verified": (
                        scope_verified
                    ),
                }
            },
        )
    )


def test_empty_hypotheses(agent):

    state = InvestigationState()

    response = agent.execute(state)

    assert response.is_successful

    assert response.output["total_hypotheses"] == 0


def test_database_verification(
    agent,
    database_state,
):

    response = agent.execute(database_state)

    assert response.is_successful

    assert response.output["total_hypotheses"] == 4


def test_general_failure_supported(
    agent,
    database_state,
):

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Failure originating in database-service",
    )

    assert hypothesis.status == HypothesisStatus.SUPPORTED


@pytest.mark.parametrize(
    "title",
    [
        "Database connectivity failure",
        "Database connection pool exhaustion",
        "Database service unavailable",
    ],
)
def test_specific_mechanism_insufficient(
    agent,
    database_state,
    title,
):

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        title,
    )

    assert hypothesis.status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )


def test_verification_summary(
    agent,
    database_state,
):

    response = agent.execute(database_state)

    assert response.output["supported"] == 1

    assert response.output["contradicted"] == 0

    assert response.output["insufficient_evidence"] == 3


def test_missing_evidence_preserved(
    agent,
    database_state,
):

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Database connection pool exhaustion",
    )

    assert "Maximum connection pool size" in (
        hypothesis.missing_evidence
    )


def test_supporting_evidence_preserved(
    agent,
    database_state,
):

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Failure originating in database-service",
    )

    assert "E001" in hypothesis.supporting_evidence_ids


def test_direct_support(
    agent,
    database_state,
):

    hypothesis = find_hypothesis(
        database_state,
        "Database connection pool exhaustion",
    )

    add_verification_finding(
        database_state,
        hypothesis,
        "SUPPORTS",
    )

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Database connection pool exhaustion",
    )

    assert hypothesis.status == HypothesisStatus.SUPPORTED


def test_direct_contradiction(
    agent,
    database_state,
):

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    add_verification_finding(
        database_state,
        hypothesis,
        "CONTRADICTS",
    )

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    assert hypothesis.status == (
        HypothesisStatus.CONTRADICTED
    )

    assert hypothesis.opposing_evidence_ids


def test_conflicting_findings(
    agent,
    database_state,
):

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    add_verification_finding(
        database_state,
        hypothesis,
        "SUPPORTS",
    )

    add_verification_finding(
        database_state,
        hypothesis,
        "CONTRADICTS",
    )

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    assert hypothesis.status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )

    assert hypothesis.supporting_evidence_ids

    assert hypothesis.opposing_evidence_ids


def test_unreliable_finding_ignored(
    agent,
    database_state,
):

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    add_verification_finding(
        database_state,
        hypothesis,
        "CONTRADICTS",
        reliable=False,
    )

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    assert hypothesis.status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )


def test_unverified_scope_ignored(
    agent,
    database_state,
):

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    add_verification_finding(
        database_state,
        hypothesis,
        "SUPPORTS",
        scope_verified=False,
    )

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    assert hypothesis.status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )


def test_wrong_service_finding_ignored(
    agent,
    database_state,
):

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    add_verification_finding(
        database_state,
        hypothesis,
        "SUPPORTS",
        service="payment-service",
    )

    agent.execute(database_state)

    hypothesis = find_hypothesis(
        database_state,
        "Database service unavailable",
    )

    assert hypothesis.status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )


def test_silent_anomaly_supported(agent):

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_id="E002",
            evidence_type=EvidenceType.ML_ANOMALY,
            source="anomaly_detector",
            description="Abnormal error-free trace",
            details={
                "error_free": True,
            },
        )
    )

    generator = HypothesisGenerationAgent(
        provider=DisabledLLMProvider()
    )

    generator.execute(state)

    response = agent.execute(state)

    assert response.is_successful

    assert state.hypotheses[0].status == (
        HypothesisStatus.SUPPORTED
    )


def test_hypothesis_without_evidence(agent):

    state = InvestigationState()

    state.add_hypothesis(
        Hypothesis(
            title="Unknown failure",
            description="Possible unidentified issue",
        )
    )

    agent.execute(state)

    assert state.hypotheses[0].status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )

    assert state.hypotheses[0].missing_evidence


def test_repeated_verification(
    agent,
    database_state,
):

    agent.execute(database_state)

    first_results = [
        item.model_dump()
        for item in database_state.hypotheses
    ]

    agent.execute(database_state)

    second_results = [
        item.model_dump()
        for item in database_state.hypotheses
    ]

    assert first_results == second_results


def test_all_hypotheses_verified(
    agent,
    database_state,
):

    agent.execute(database_state)

    assert all(
        item.status != HypothesisStatus.PROPOSED
        for item in database_state.hypotheses
    )


def test_evidence_references_remain_valid(
    agent,
    database_state,
):

    agent.execute(database_state)

    for hypothesis in database_state.hypotheses:

        database_state.validate_evidence_references(
            hypothesis.supporting_evidence_ids
            + hypothesis.opposing_evidence_ids
        )