import pytest

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
    InvestigationStatus,
)

from agents.investigation_state import InvestigationState

from agents.iteration_controller import (
    InvestigationIterationController,
)


@pytest.fixture
def controller():
    return InvestigationIterationController()


@pytest.fixture
def state():
    return InvestigationState(
        status=InvestigationStatus.RUNNING,
        max_iterations=3,
    )


def add_hypothesis(
    state,
    hypothesis_id="H001",
    status=HypothesisStatus.PROPOSED,
):
    hypothesis = Hypothesis(
        hypothesis_id=hypothesis_id,
        title=f"Test hypothesis {hypothesis_id}",
        description="Possible incident explanation",
        status=status,
    )

    state.add_hypothesis(hypothesis)

    return hypothesis


def add_evidence(state, evidence_id="E001"):
    evidence = Evidence(
        evidence_id=evidence_id,
        evidence_type=EvidenceType.LOG,
        source="test_fixture",
        description=f"Test evidence {evidence_id}",
    )

    state.add_evidence(evidence)

    return evidence


# ---------------------------------------
# Unresolved hypotheses
# ---------------------------------------

def test_no_hypotheses(controller, state):
    assert controller.get_unresolved_hypotheses(state) == []


@pytest.mark.parametrize(
    "status",
    [
        HypothesisStatus.PROPOSED,
        HypothesisStatus.INSUFFICIENT_EVIDENCE,
    ],
)
def test_unresolved_hypothesis(controller, state, status):
    add_hypothesis(state, status=status)

    unresolved = controller.get_unresolved_hypotheses(state)

    assert len(unresolved) == 1


@pytest.mark.parametrize(
    "status",
    [
        HypothesisStatus.SUPPORTED,
        HypothesisStatus.CONTRADICTED,
    ],
)
def test_resolved_hypothesis(controller, state, status):
    add_hypothesis(state, status=status)

    assert controller.get_unresolved_hypotheses(state) == []


def test_mixed_hypothesis_statuses(controller, state):
    add_hypothesis(
        state,
        "H001",
        HypothesisStatus.PROPOSED,
    )

    add_hypothesis(
        state,
        "H002",
        HypothesisStatus.SUPPORTED,
    )

    add_hypothesis(
        state,
        "H003",
        HypothesisStatus.INSUFFICIENT_EVIDENCE,
    )

    add_hypothesis(
        state,
        "H004",
        HypothesisStatus.CONTRADICTED,
    )

    unresolved = controller.get_unresolved_hypotheses(state)

    assert len(unresolved) == 2


# ---------------------------------------
# Stop conditions
# ---------------------------------------

def test_stop_when_no_hypotheses(controller, state):
    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["should_continue"] is False

    assert result["stop_reason"] == (
        "NO_UNRESOLVED_HYPOTHESES"
    )


def test_stop_when_all_hypotheses_resolved(controller, state):
    add_hypothesis(
        state,
        status=HypothesisStatus.SUPPORTED,
    )

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["should_continue"] is False

    assert result["stop_reason"] == (
        "NO_UNRESOLVED_HYPOTHESES"
    )


def test_first_iteration_detects_progress(controller, state):
    add_hypothesis(state)

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["progress_detected"] is True

    assert result["should_continue"] is True


def test_no_progress_stops_iteration(controller, state):
    add_hypothesis(state)

    state.increment_iteration()

    controller.evaluate(state)

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["progress_detected"] is False

    assert result["should_continue"] is False

    assert result["stop_reason"] == "NO_NEW_PROGRESS"


def test_max_iterations_reached(controller, state):
    add_hypothesis(state)

    for _ in range(3):
        state.increment_iteration()

    result = controller.evaluate(state)

    assert result["should_continue"] is False

    assert result["stop_reason"] == "MAX_ITERATIONS_REACHED"


@pytest.mark.parametrize(
    "status",
    [
        InvestigationStatus.COMPLETED,
        InvestigationStatus.PARTIAL,
        InvestigationStatus.FAILED,
    ],
)
def test_inactive_investigation(controller, state, status):
    add_hypothesis(state)

    state.increment_iteration()

    state.update_status(status)

    result = controller.evaluate(state)

    assert result["should_continue"] is False

    assert result["stop_reason"] == "INVESTIGATION_NOT_ACTIVE"


# ---------------------------------------
# Progress detection
# ---------------------------------------

def test_new_evidence_counts_as_progress(controller, state):
    add_hypothesis(state)

    state.increment_iteration()

    controller.evaluate(state)

    add_evidence(state)

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["progress_detected"] is True

    assert result["should_continue"] is True


def test_new_hypothesis_counts_as_progress(controller, state):
    add_hypothesis(state, "H001")

    state.increment_iteration()

    controller.evaluate(state)

    add_hypothesis(state, "H002")

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["progress_detected"] is True

    assert result["total_hypotheses"] == 2


def test_hypothesis_status_change_counts_as_progress(
    controller,
    state,
):
    add_hypothesis(state)

    state.increment_iteration()

    controller.evaluate(state)

    state.get_hypothesis("H001").status = (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["progress_detected"] is True


def test_missing_information_counts_as_progress(
    controller,
    state,
):
    add_hypothesis(state)

    state.increment_iteration()

    controller.evaluate(state)

    state.add_missing_information(
        "Database health metrics required"
    )

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["progress_detected"] is True


def test_timestamp_change_is_not_progress(controller, state):
    add_hypothesis(state)

    state.increment_iteration()

    controller.evaluate(state)

    state.touch()

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["progress_detected"] is False


# ---------------------------------------
# Evaluation response
# ---------------------------------------

def test_evaluation_response_structure(controller, state):
    add_hypothesis(state)

    state.increment_iteration()

    result = controller.evaluate(state)

    expected_keys = {
        "iteration",
        "max_iterations",
        "progress_detected",
        "total_hypotheses",
        "unresolved_hypotheses",
        "unresolved_hypothesis_ids",
        "total_contradictions",
        "should_continue",
        "stop_reason",
    }

    assert expected_keys.issubset(result.keys())


def test_evaluation_counts(controller, state):
    add_hypothesis(state, "H001")

    add_hypothesis(
        state,
        "H002",
        HypothesisStatus.SUPPORTED,
    )

    state.increment_iteration()

    result = controller.evaluate(state)

    assert result["iteration"] == 1

    assert result["max_iterations"] == 3

    assert result["total_hypotheses"] == 2

    assert result["unresolved_hypotheses"] == 1

    assert result["unresolved_hypothesis_ids"] == ["H001"]

    assert result["total_contradictions"] == 0


def test_independent_controllers(state):
    add_hypothesis(state)

    state.increment_iteration()

    first = InvestigationIterationController()

    second = InvestigationIterationController()

    first_result = first.evaluate(state)

    second_result = second.evaluate(state)

    assert first_result["progress_detected"] is True

    assert second_result["progress_detected"] is True


def test_evaluation_does_not_increment_iteration(
    controller,
    state,
):
    add_hypothesis(state)

    state.increment_iteration()

    previous_iteration = state.iteration_count

    controller.evaluate(state)

    assert state.iteration_count == previous_iteration