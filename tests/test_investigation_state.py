import pytest

from pydantic import ValidationError

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    Contradiction,
    RemediationRecommendation,
    InvestigationStatus,
)

from agents.investigation_state import (
    InvestigationState,
    create_investigation_state,
)


@pytest.fixture
def state():

    return InvestigationState()


@pytest.fixture
def evidence():

    return Evidence(
        evidence_type=EvidenceType.LOG,
        source="application_logs",
        description="Database connection failed",
        service="database-service",
    )


def test_default_state(state):

    assert state.status == InvestigationStatus.PENDING

    assert state.iteration_count == 0

    assert state.max_iterations == 3

    assert state.evidence == []

    assert state.hypotheses == []


def test_unique_investigation_ids():

    first = InvestigationState()

    second = InvestigationState()

    assert (
        first.investigation_id
        != second.investigation_id
    )


def test_create_state_from_result():

    result = {
        "investigation_id": "original-001",
        "summary": {
            "status": "FAILURE_DETECTED"
        },
    }

    state = create_investigation_state(result)

    assert (
        state.source_investigation_id
        == "original-001"
    )

    assert state.investigation_result == result


def test_source_result_is_copied():

    result = {
        "summary": {
            "status": "HEALTHY"
        }
    }

    state = create_investigation_state(result)

    result["summary"]["status"] = "FAILED"

    assert (
        state.investigation_result["summary"]["status"]
        == "HEALTHY"
    )


def test_add_evidence(state, evidence):

    state.add_evidence(evidence)

    assert len(state.evidence) == 1

    assert (
        state.get_evidence(evidence.evidence_id)
        == evidence
    )


def test_duplicate_evidence(state, evidence):

    state.add_evidence(evidence)

    with pytest.raises(ValueError):

        state.add_evidence(evidence)


def test_unknown_evidence(state):

    assert state.get_evidence("unknown") is None


def test_add_hypothesis(state, evidence):

    state.add_evidence(evidence)

    hypothesis = Hypothesis(
        title="Database failure",
        description="Database connectivity issue",
        supporting_evidence_ids=[
            evidence.evidence_id
        ],
    )

    state.add_hypothesis(hypothesis)

    assert len(state.hypotheses) == 1


def test_invalid_evidence_reference(state):

    hypothesis = Hypothesis(
        title="Database failure",
        description="Possible connectivity issue",
        supporting_evidence_ids=[
            "nonexistent-evidence"
        ],
    )

    with pytest.raises(ValueError):

        state.add_hypothesis(hypothesis)


def test_duplicate_hypothesis(state):

    hypothesis = Hypothesis(
        title="Database failure",
        description="Possible connectivity issue",
    )

    state.add_hypothesis(hypothesis)

    with pytest.raises(ValueError):

        state.add_hypothesis(hypothesis)


def test_add_contradiction(state, evidence):

    state.add_evidence(evidence)

    hypothesis = Hypothesis(
        title="Network failure",
        description="Possible network issue",
    )

    state.add_hypothesis(hypothesis)

    contradiction = Contradiction(
        hypothesis_id=hypothesis.hypothesis_id,
        description="Alternative database failure evidence",
        evidence_ids=[evidence.evidence_id],
    )

    state.add_contradiction(contradiction)

    assert len(state.contradictions) == 1


def test_invalid_contradiction(state):

    contradiction = Contradiction(
        hypothesis_id="unknown",
        description="Conflicting evidence",
    )

    with pytest.raises(ValueError):

        state.add_contradiction(contradiction)


def test_add_recommendation(state):

    recommendation = RemediationRecommendation(
        title="Check database availability",
        description="Verify database connectivity",
        priority=1,
    )

    state.add_recommendation(recommendation)

    assert len(state.recommendations) == 1

    assert (
        state.recommendations[0]
        .requires_human_approval
        is True
    )


def test_invalid_recommendation_priority():

    with pytest.raises(ValidationError):

        RemediationRecommendation(
            title="Check database",
            description="Verify connectivity",
            priority=6,
        )


def test_update_status(state):

    state.update_status(
        InvestigationStatus.RUNNING
    )

    assert state.status == InvestigationStatus.RUNNING


def test_iteration_increment(state):

    state.increment_iteration()

    assert state.iteration_count == 1


def test_iteration_limit():

    state = InvestigationState(
        max_iterations=2
    )

    state.increment_iteration()

    state.increment_iteration()

    assert state.can_continue() is False

    with pytest.raises(RuntimeError):

        state.increment_iteration()


def test_completed_state_cannot_continue(state):

    state.update_status(
        InvestigationStatus.COMPLETED
    )

    assert state.can_continue() is False


def test_invalid_max_iterations():

    with pytest.raises(ValidationError):

        InvestigationState(
            max_iterations=0
        )


def test_missing_information(state):

    state.add_missing_information(
        "Database health metrics"
    )

    state.add_missing_information(
        "Database health metrics"
    )

    assert len(state.missing_information) == 1


def test_add_error(state):

    state.add_error("Agent execution failed")

    assert len(state.errors) == 1


def test_final_report(state):

    state.set_final_report({
        "title": "Database investigation"
    })

    assert state.final_report is not None

    assert (
        state.get_summary()["report_available"]
        is True
    )


def test_state_summary(state, evidence):

    state.add_evidence(evidence)

    summary = state.get_summary()

    assert summary["total_evidence"] == 1

    assert summary["total_hypotheses"] == 0

    assert summary["status"] == "PENDING"


def test_state_isolation(evidence):

    first = InvestigationState()

    second = InvestigationState()

    first.add_evidence(evidence)

    assert len(first.evidence) == 1

    assert len(second.evidence) == 0