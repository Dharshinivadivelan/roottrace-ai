import pytest

from agents.agent_schema import (
    AgentName,
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
    InvestigationStatus,
)

from agents.investigation_state import InvestigationState

from agents.remediation_agent import RemediationAgent


# ----------------------------------------
# Fixtures
# ----------------------------------------

@pytest.fixture
def agent():
    return RemediationAgent()


@pytest.fixture
def state():

    return InvestigationState(
        status=InvestigationStatus.RUNNING
    )


def add_evidence(state, service="database-service"):

    evidence = Evidence(
        evidence_type=EvidenceType.ROOT_CAUSE,
        source="test_fixture",
        description=f"Failure detected in {service}",
        service=service,
        details={
            "score": 100,
            "confirmed_root_cause": False,
        },
    )

    state.add_evidence(evidence)

    return evidence


def add_hypothesis(
    state,
    status=HypothesisStatus.SUPPORTED,
    service="database-service",
    title=None,
    missing_evidence=None,
):

    evidence = add_evidence(state, service)

    hypothesis = Hypothesis(
        title=title or f"Failure originating in {service}",
        description=f"Possible failure in {service}",
        suspected_service=service,
        status=status,
        supporting_evidence_ids=[
            evidence.evidence_id
        ],
        missing_evidence=missing_evidence or [],
    )

    state.add_hypothesis(hypothesis)

    return hypothesis


# ----------------------------------------
# Agent initialization
# ----------------------------------------

def test_agent_name(agent):

    assert agent.agent_name == AgentName.REMEDIATION


def test_empty_state_execution(agent, state):

    response = agent.execute(state)

    assert response.is_successful


def test_empty_state_no_recommendations(agent, state):

    agent.execute(state)

    assert state.recommendations == []


# ----------------------------------------
# Supported hypotheses
# ----------------------------------------

def test_supported_hypothesis_generates_actions(
    agent,
    state,
):

    add_hypothesis(state)

    response = agent.execute(state)

    assert response.is_successful

    assert len(state.recommendations) > 0


@pytest.mark.parametrize(
    "service",
    [
        "database-service",
        "payment-service",
        "auth-service",
        "inventory-service",
        "order-service",
    ],
)
def test_service_specific_recommendations(
    agent,
    state,
    service,
):

    hypothesis = add_hypothesis(
        state,
        service=service,
    )

    response = agent.execute(state)

    assert response.is_successful

    assert any(
        recommendation.hypothesis_id
        == hypothesis.hypothesis_id

        for recommendation in state.recommendations
    )


def test_database_recommendations(agent, state):

    add_hypothesis(
        state,
        service="database-service",
    )

    agent.execute(state)

    titles = [
        item.title.lower()

        for item in state.recommendations
    ]

    assert any(
        "database" in title
        for title in titles
    )


# ----------------------------------------
# Unresolved hypotheses
# ----------------------------------------

def test_insufficient_evidence_generates_actions(
    agent,
    state,
):

    add_hypothesis(
        state,
        status=HypothesisStatus.INSUFFICIENT_EVIDENCE,
        missing_evidence=[
            "Database health metrics"
        ],
    )

    response = agent.execute(state)

    assert response.is_successful

    assert state.recommendations


def test_missing_evidence_collection(agent, state):

    add_hypothesis(
        state,
        status=HypothesisStatus.INSUFFICIENT_EVIDENCE,
        missing_evidence=[
            "Active database connections",
            "Maximum connection pool size",
        ],
    )

    agent.execute(state)

    recommendation_text = " ".join(
        f"{item.title} {item.description}"

        for item in state.recommendations
    ).lower()

    assert "active database connections" in (
        recommendation_text
    )

    assert "maximum connection pool size" in (
        recommendation_text
    )


def test_proposed_hypothesis_generates_guidance(
    agent,
    state,
):

    add_hypothesis(
        state,
        status=HypothesisStatus.PROPOSED,
    )

    response = agent.execute(state)

    assert response.is_successful

    assert state.recommendations


def test_contradicted_hypothesis_handling(
    agent,
    state,
):

    add_hypothesis(
        state,
        status=HypothesisStatus.CONTRADICTED,
    )

    response = agent.execute(state)

    assert response.is_successful

    assert state.recommendations

    text = " ".join(
        f"{item.title} {item.description}"

        for item in state.recommendations
    ).lower()

    assert any(
        word in text

        for word in [
            "avoid",
            "contradicted",
            "unverified",
        ]
    )


# ----------------------------------------
# Safety requirements
# ----------------------------------------

def test_all_actions_require_human_approval(
    agent,
    state,
):

    add_hypothesis(state)

    agent.execute(state)

    assert state.recommendations

    assert all(
        item.requires_human_approval is True

        for item in state.recommendations
    )


def test_automatic_execution_disabled(
    agent,
    state,
):

    add_hypothesis(state)

    response = agent.execute(state)

    assert response.is_successful

    assert response.output[
        "automatic_execution"
    ] is False


def test_human_approval_response(agent, state):

    add_hypothesis(state)

    response = agent.execute(state)

    assert response.is_successful

    assert response.output[
        "requires_human_approval"
    ] is True


def test_valid_recommendation_priorities(
    agent,
    state,
):

    add_hypothesis(state)

    agent.execute(state)

    assert state.recommendations

    assert all(
        1 <= item.priority <= 5

        for item in state.recommendations
    )


# ----------------------------------------
# Evidence integrity
# ----------------------------------------

def test_recommendation_evidence_references(
    agent,
    state,
):

    add_hypothesis(state)

    agent.execute(state)

    evidence_ids = {
        item.evidence_id
        for item in state.evidence
    }

    assert state.recommendations

    for recommendation in state.recommendations:

        assert set(
            recommendation.evidence_ids
        ).issubset(evidence_ids)


def test_recommendation_hypothesis_references(
    agent,
    state,
):

    add_hypothesis(state)

    agent.execute(state)

    hypothesis_ids = {
        item.hypothesis_id
        for item in state.hypotheses
    }

    assert state.recommendations

    for recommendation in state.recommendations:

        if recommendation.hypothesis_id is not None:

            assert recommendation.hypothesis_id in (
                hypothesis_ids
            )


def test_recommendation_ids_are_unique(
    agent,
    state,
):

    add_hypothesis(state)

    agent.execute(state)

    ids = [
        item.recommendation_id

        for item in state.recommendations
    ]

    assert len(ids) == len(set(ids))


# ----------------------------------------
# Duplicate prevention
# ----------------------------------------

def test_repeated_execution_no_duplicates(
    agent,
    state,
):

    add_hypothesis(state)

    first_response = agent.execute(state)

    assert first_response.is_successful

    first_count = len(state.recommendations)

    second_response = agent.execute(state)

    assert second_response.is_successful

    assert len(state.recommendations) == first_count


def test_second_execution_no_new_recommendations(
    agent,
    state,
):

    add_hypothesis(state)

    agent.execute(state)

    response = agent.execute(state)

    assert response.is_successful

    assert response.output[
        "new_recommendations"
    ] == 0


# ----------------------------------------
# Multiple hypotheses
# ----------------------------------------

def test_multiple_hypotheses(agent, state):

    first = add_hypothesis(
        state,
        service="database-service",
    )

    second = add_hypothesis(
        state,
        service="payment-service",
    )

    response = agent.execute(state)

    assert response.is_successful

    referenced_hypotheses = {
        item.hypothesis_id

        for item in state.recommendations
    }

    assert first.hypothesis_id in (
        referenced_hypotheses
    )

    assert second.hypothesis_id in (
        referenced_hypotheses
    )


# ----------------------------------------
# Response consistency
# ----------------------------------------

def test_response_structure(agent, state):

    add_hypothesis(state)

    response = agent.execute(state)

    assert response.is_successful

    expected_keys = {
        "new_recommendations",
        "total_recommendations",
        "high_priority_recommendations",
        "requires_human_approval",
        "automatic_execution",
        "recommendations",
    }

    assert expected_keys.issubset(
        response.output.keys()
    )


def test_recommendation_count_consistency(
    agent,
    state,
):

    add_hypothesis(state)

    response = agent.execute(state)

    assert response.is_successful

    assert response.output[
        "total_recommendations"
    ] == len(state.recommendations)

    assert len(
        response.output["recommendations"]
    ) == len(state.recommendations)


def test_recommendation_content_not_empty(
    agent,
    state,
):

    add_hypothesis(state)

    agent.execute(state)

    assert state.recommendations

    for recommendation in state.recommendations:

        assert recommendation.title.strip()

        assert recommendation.description.strip()


# ----------------------------------------
# State preservation
# ----------------------------------------

def test_hypotheses_not_modified(agent, state):

    add_hypothesis(state)

    before = [
        item.model_dump()

        for item in state.hypotheses
    ]

    response = agent.execute(state)

    assert response.is_successful

    after = [
        item.model_dump()

        for item in state.hypotheses
    ]

    assert before == after


def test_evidence_not_modified(agent, state):

    add_hypothesis(state)

    before = [
        item.model_dump()

        for item in state.evidence
    ]

    response = agent.execute(state)

    assert response.is_successful

    after = [
        item.model_dump()

        for item in state.evidence
    ]

    assert before == after


def test_independent_investigation_states(agent):

    first = InvestigationState(
        status=InvestigationStatus.RUNNING
    )

    second = InvestigationState(
        status=InvestigationStatus.RUNNING
    )

    add_hypothesis(first)

    agent.execute(first)

    agent.execute(second)

    assert first.recommendations

    assert second.recommendations == []