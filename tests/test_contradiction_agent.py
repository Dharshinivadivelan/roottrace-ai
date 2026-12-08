import pytest

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
)

from agents.investigation_state import InvestigationState

from agents.contradiction_agent import (
    ContradictionDetectionAgent,
)


@pytest.fixture
def agent():

    return ContradictionDetectionAgent()


@pytest.fixture
def evidence_state():

    state = InvestigationState()

    state.add_evidence(
        Evidence(
            evidence_id="E001",
            evidence_type=EvidenceType.ROOT_CAUSE,
            source="root_cause_ranker",
            service="database-service",
            description="Database failure candidate",
        )
    )

    state.add_evidence(
        Evidence(
            evidence_id="E002",
            evidence_type=EvidenceType.LOG,
            source="test_telemetry",
            service="database-service",
            description="Opposing verification finding",
        )
    )

    return state


@pytest.fixture
def conflicting_state(evidence_state):

    evidence_state.add_hypothesis(
        Hypothesis(
            hypothesis_id="H001",
            title="Database failure",
            description="Possible database failure",
            suspected_service="database-service",
            status=HypothesisStatus.INSUFFICIENT_EVIDENCE,
            supporting_evidence_ids=["E001"],
            opposing_evidence_ids=["E002"],
        )
    )

    return evidence_state


def test_empty_state(agent):

    state = InvestigationState()

    response = agent.execute(state)

    assert response.is_successful

    assert response.output["total_contradictions"] == 0


def test_no_hypotheses(agent, evidence_state):

    response = agent.execute(evidence_state)

    assert response.is_successful

    assert response.output["total_hypotheses"] == 0


def test_supporting_evidence_only(
    agent,
    evidence_state,
):

    evidence_state.add_hypothesis(
        Hypothesis(
            title="Database failure",
            description="Possible database failure",
            supporting_evidence_ids=["E001"],
        )
    )

    response = agent.execute(evidence_state)

    assert response.is_successful

    assert len(evidence_state.contradictions) == 0


def test_conflict_detection(
    agent,
    conflicting_state,
):

    response = agent.execute(conflicting_state)

    assert response.is_successful

    assert len(conflicting_state.contradictions) == 1


def test_contradiction_hypothesis_reference(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    contradiction = conflicting_state.contradictions[0]

    assert contradiction.hypothesis_id == "H001"


def test_contradiction_evidence_references(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    contradiction = conflicting_state.contradictions[0]

    assert set(contradiction.evidence_ids) == {
        "E001",
        "E002",
    }


def test_conflicting_status(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    assert conflicting_state.hypotheses[0].status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )


def test_missing_evidence_added(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    assert conflicting_state.hypotheses[0].missing_evidence


def test_state_missing_information(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    assert conflicting_state.missing_information


def test_further_investigation_required(
    agent,
    conflicting_state,
):

    response = agent.execute(conflicting_state)

    assert (
        response.output["requires_further_investigation"]
        is True
    )


def test_affected_hypotheses(
    agent,
    conflicting_state,
):

    response = agent.execute(conflicting_state)

    assert response.output["affected_hypotheses"] == [
        "H001"
    ]


def test_duplicate_contradiction_prevention(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    response = agent.execute(conflicting_state)

    assert len(conflicting_state.contradictions) == 1

    assert response.output["new_contradictions"] == 0


def test_overlapping_evidence(
    agent,
    evidence_state,
):

    evidence_state.add_hypothesis(
        Hypothesis(
            title="Database failure",
            description="Possible database failure",
            supporting_evidence_ids=["E001"],
            opposing_evidence_ids=["E001"],
        )
    )

    response = agent.execute(evidence_state)

    assert response.is_successful

    contradiction = evidence_state.contradictions[0]

    assert "classification conflict" in (
        contradiction.description
    )

    assert contradiction.evidence_ids == ["E001"]


def test_opposing_evidence_only(
    agent,
    evidence_state,
):

    evidence_state.add_hypothesis(
        Hypothesis(
            title="Database unavailable",
            description="Possible database outage",
            status=HypothesisStatus.CONTRADICTED,
            opposing_evidence_ids=["E002"],
        )
    )

    response = agent.execute(evidence_state)

    assert response.is_successful

    assert len(evidence_state.contradictions) == 1

    assert evidence_state.hypotheses[0].status == (
        HypothesisStatus.CONTRADICTED
    )


def test_preserve_contradicted_status(
    agent,
    conflicting_state,
):

    conflicting_state.hypotheses[0].status = (
        HypothesisStatus.CONTRADICTED
    )

    agent.execute(conflicting_state)

    assert conflicting_state.hypotheses[0].status == (
        HypothesisStatus.CONTRADICTED
    )


def test_multiple_hypotheses(
    agent,
    conflicting_state,
):

    conflicting_state.add_hypothesis(
        Hypothesis(
            hypothesis_id="H002",
            title="Connection pool exhaustion",
            description="Possible connection exhaustion",
            supporting_evidence_ids=["E001"],
            opposing_evidence_ids=["E002"],
        )
    )

    response = agent.execute(conflicting_state)

    assert response.is_successful

    assert len(conflicting_state.contradictions) == 2


def test_supported_hypothesis_unchanged(
    agent,
    evidence_state,
):

    evidence_state.add_hypothesis(
        Hypothesis(
            title="Database failure",
            description="Possible database failure",
            status=HypothesisStatus.SUPPORTED,
            supporting_evidence_ids=["E001"],
        )
    )

    agent.execute(evidence_state)

    assert evidence_state.hypotheses[0].status == (
        HypothesisStatus.SUPPORTED
    )


def test_contradiction_summary(
    agent,
    conflicting_state,
):

    response = agent.execute(conflicting_state)

    assert response.output["new_contradictions"] == 1

    assert response.output["total_contradictions"] == 1

    assert len(response.output["contradictions"]) == 1


def test_no_duplicate_missing_information(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    agent.execute(conflicting_state)

    information = conflicting_state.missing_information

    assert len(information) == len(set(information))


def test_valid_evidence_references(
    agent,
    conflicting_state,
):

    agent.execute(conflicting_state)

    for contradiction in conflicting_state.contradictions:

        conflicting_state.validate_evidence_references(
            contradiction.evidence_ids
        )