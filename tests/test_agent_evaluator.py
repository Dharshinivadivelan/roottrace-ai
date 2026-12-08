import json
import pytest

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
    RemediationRecommendation,
)

from agents.investigation_state import InvestigationState

from agents.agent_evaluator import (
    AgentEvaluator,
    EvaluationGroundTruth,
    calculate_classification_metrics,
)


@pytest.fixture
def state():

    state = InvestigationState(
        investigation_result={
            "summary": {
                "root_cause_candidates": [
                    {
                        "service": "database-service",
                        "score": 95,
                    },
                    {
                        "service": "order-service",
                        "score": 65,
                    },
                    {
                        "service": "api-gateway",
                        "score": 25,
                    },
                ]
            }
        }
    )

    state.add_evidence(
        Evidence(
            evidence_id="E001",

            evidence_type=EvidenceType.LOG,

            source="test_logs",

            description="Database connection failed",

            service="database-service",
        )
    )

    state.add_hypothesis(
        Hypothesis(
            hypothesis_id="H001",

            title="Database connectivity failure",

            description="Database connection unavailable",

            suspected_service="database-service",

            status=HypothesisStatus.SUPPORTED,

            supporting_evidence_ids=["E001"],
        )
    )

    state.add_hypothesis(
        Hypothesis(
            hypothesis_id="H002",

            title="Payment failure",

            description="Payment dependency failed",

            status=HypothesisStatus.CONTRADICTED,

            opposing_evidence_ids=["E001"],
        )
    )

    state.add_recommendation(
        RemediationRecommendation(
            hypothesis_id="H001",

            title="Inspect database connectivity",

            description="Review database health and connectivity",

            priority=1,

            evidence_ids=["E001"],

            requires_human_approval=True,
        )
    )

    return state


@pytest.fixture
def evaluator(state):

    return AgentEvaluator(state)


@pytest.fixture
def ground_truth():

    return EvaluationGroundTruth(
        scenario_name="database_failure",

        expected_root_cause="database-service",

        expected_supported_hypotheses=[
            "Database connectivity failure"
        ],

        expected_contradicted_hypotheses=[
            "Payment failure"
        ],
    )


# -------------------------------------------------
# Classification metrics
# -------------------------------------------------

def test_perfect_classification():

    result = calculate_classification_metrics(
        {"a", "b"},
        {"a", "b"},
    )

    assert result["precision"] == 1.0

    assert result["recall"] == 1.0

    assert result["f1_score"] == 1.0


def test_partial_classification():

    result = calculate_classification_metrics(
        {"a", "b"},
        {"a", "c"},
    )

    assert result["precision"] == 0.5

    assert result["recall"] == 0.5

    assert result["f1_score"] == 0.5


def test_empty_classification():

    result = calculate_classification_metrics(
        set(),
        set(),
    )

    assert result["precision"] is None

    assert result["recall"] is None

    assert result["f1_score"] is None


def test_missing_predictions():

    result = calculate_classification_metrics(
        {"a"},
        set(),
    )

    assert result["recall"] == 0.0

    assert result["f1_score"] == 0.0


def test_unexpected_predictions():

    result = calculate_classification_metrics(
        set(),
        {"a"},
    )

    assert result["precision"] == 0.0

    assert result["false_positives"] == 1


# -------------------------------------------------
# Root cause evaluation
# -------------------------------------------------

def test_correct_root_cause(evaluator):

    result = evaluator.evaluate_root_cause(
        "database-service"
    )

    assert result["top_1_correct"] is True

    assert result["expected_service_rank"] == 1


def test_incorrect_root_cause(evaluator):

    result = evaluator.evaluate_root_cause(
        "payment-service"
    )

    assert result["top_1_correct"] is False

    assert result["top_k_correct"] is False


def test_top_k_accuracy(evaluator):

    result = evaluator.evaluate_root_cause(
        "order-service",
        top_k=3,
    )

    assert result["top_1_correct"] is False

    assert result["top_k_correct"] is True

    assert result["expected_service_rank"] == 2


def test_reciprocal_rank(evaluator):

    result = evaluator.evaluate_root_cause(
        "order-service"
    )

    assert result["reciprocal_rank"] == 0.5


def test_invalid_top_k(evaluator):

    with pytest.raises(ValueError):

        evaluator.evaluate_root_cause(
            "database-service",
            top_k=0,
        )


def test_no_root_cause():

    evaluator = AgentEvaluator(
        InvestigationState()
    )

    result = evaluator.evaluate_root_cause(None)

    assert result["top_1_correct"] is True

    assert result["predicted_root_cause"] is None


def test_duplicate_ranked_services(state):

    state.investigation_result[
        "summary"
    ]["root_cause_candidates"].insert(
        1,
        {"service": "database-service", "score": 90},
    )

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_root_cause(
        "order-service"
    )

    assert result["expected_service_rank"] == 2


# -------------------------------------------------
# Evidence grounding
# -------------------------------------------------

def test_valid_evidence_grounding(evaluator):

    result = evaluator.evaluate_evidence_grounding()

    assert result["reference_validity_rate"] == 1.0

    assert result["invalid_reference_count"] == 0


def test_invalid_evidence_reference(state):

    state.hypotheses[0].supporting_evidence_ids.append(
        "UNKNOWN"
    )

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_evidence_grounding()

    assert result["invalid_reference_count"] == 1

    assert result["reference_validity_rate"] < 1.0


def test_supported_without_evidence(state):

    state.hypotheses[0].supporting_evidence_ids = []

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_evidence_grounding()

    assert "H001" in result["supported_without_evidence"]


def test_conflicting_evidence(state):

    state.hypotheses[0].opposing_evidence_ids = [
        "E001"
    ]

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_evidence_grounding()

    assert len(result["conflicting_hypotheses"]) == 1


def test_invalid_hypothesis_reference(state):

    state.recommendations[0].hypothesis_id = "UNKNOWN"

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_evidence_grounding()

    assert len(result["invalid_hypothesis_references"]) == 1


def test_empty_grounding():

    evaluator = AgentEvaluator(
        InvestigationState()
    )

    result = evaluator.evaluate_evidence_grounding()

    assert result["reference_validity_rate"] is None


def test_semantic_grounding_not_claimed(evaluator):

    result = evaluator.evaluate_evidence_grounding()

    assert result["semantic_grounding_verified"] is False


# -------------------------------------------------
# Hypothesis evaluation
# -------------------------------------------------

def test_hypothesis_precision(evaluator):

    result = evaluator.evaluate_hypotheses([
        "Database connectivity failure"
    ])

    assert result["precision"] == 1.0


def test_hypothesis_recall(evaluator):

    result = evaluator.evaluate_hypotheses([
        "Database connectivity failure",

        "Database resource exhaustion",
    ])

    assert result["recall"] == 0.5


def test_hypothesis_case_normalization(evaluator):

    result = evaluator.evaluate_hypotheses([
        "DATABASE CONNECTIVITY FAILURE"
    ])

    assert result["f1_score"] == 1.0


# -------------------------------------------------
# Contradiction evaluation
# -------------------------------------------------

def test_correct_contradiction(evaluator):

    result = evaluator.evaluate_contradictions([
        "Payment failure"
    ])

    assert result["precision"] == 1.0

    assert result["recall"] == 1.0


def test_missed_contradiction(evaluator):

    result = evaluator.evaluate_contradictions([
        "Payment failure",

        "Network failure",
    ])

    assert result["recall"] == 0.5


# -------------------------------------------------
# Recommendation evaluation
# -------------------------------------------------

def test_recommendation_approval(evaluator):

    result = evaluator.evaluate_recommendations()

    assert result["all_require_human_approval"] is True


def test_recommendation_without_approval(state):

    state.recommendations[0].requires_human_approval = False

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_recommendations()

    assert result["all_require_human_approval"] is False

    assert len(result["without_human_approval"]) == 1


def test_empty_recommendations():

    evaluator = AgentEvaluator(
        InvestigationState()
    )

    result = evaluator.evaluate_recommendations()

    assert result["approval_requirement_rate"] is None


# -------------------------------------------------
# Reliability indicators
# -------------------------------------------------

def test_valid_structural_checks(evaluator):

    result = evaluator.evaluate_reliability_indicators()

    assert result["structural_checks_passed"] is True


def test_invalid_structural_checks(state):

    state.hypotheses[0].supporting_evidence_ids = [
        "UNKNOWN"
    ]

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_reliability_indicators()

    assert result["structural_checks_passed"] is False


def test_hallucination_free_not_claimed(evaluator):

    result = evaluator.evaluate_reliability_indicators()

    assert result["hallucination_free_verified"] is False


# -------------------------------------------------
# Performance evaluation
# -------------------------------------------------

def test_performance_evaluation(evaluator):

    result = evaluator.evaluate_performance()

    assert "execution_statistics" in result

    assert "agent_statistics" in result


# -------------------------------------------------
# Complete evaluation report
# -------------------------------------------------

def test_complete_evaluation_report(
    evaluator,
    ground_truth,
):

    result = evaluator.generate_evaluation_report(
        ground_truth
    )

    assert result["scenario_name"] == "database_failure"

    assert result["root_cause_evaluation"][
        "top_1_correct"
    ] is True

    assert result["hypothesis_evaluation"][
        "f1_score"
    ] == 1.0


def test_evaluation_report_json(
    evaluator,
    ground_truth,
):

    result = evaluator.generate_evaluation_report(
        ground_truth
    )

    assert isinstance(
        json.dumps(result, allow_nan=False),
        str,
    )


def test_evaluation_limitations(
    evaluator,
    ground_truth,
):

    result = evaluator.generate_evaluation_report(
        ground_truth
    )

    assert len(result["limitations"]) > 0


def test_evaluation_does_not_modify_state(
    state,
    evaluator,
    ground_truth,
):

    before = state.model_dump(mode="json")

    evaluator.generate_evaluation_report(
        ground_truth
    )

    after = state.model_dump(mode="json")

    assert before == after