from pydantic import Field

from agents.agent_schema import (
    AgentSchema,
    EvidenceType,
    HypothesisStatus,
)

from agents.investigation_state import InvestigationState

from agents.execution_history import (
    ExecutionHistoryAnalyzer,
)


# -------------------------------------------------
# Evaluation ground truth
# -------------------------------------------------

class EvaluationGroundTruth(AgentSchema):

    scenario_name: str = Field(min_length=1)

    expected_root_cause: str | None = None

    expected_supported_hypotheses: list[str] = Field(
        default_factory=list
    )

    expected_contradicted_hypotheses: list[str] = Field(
        default_factory=list
    )


# -------------------------------------------------
# Classification metrics
# -------------------------------------------------

def calculate_classification_metrics(
    expected: set,
    predicted: set,
) -> dict:

    true_positives = len(expected & predicted)

    false_positives = len(predicted - expected)

    false_negatives = len(expected - predicted)

    precision = (
        true_positives / len(predicted)
        if predicted
        else None
    )

    recall = (
        true_positives / len(expected)
        if expected
        else None
    )

    if precision is not None and recall is not None:

        f1_score = (
            2 * precision * recall / (precision + recall)
            if precision + recall > 0
            else 0.0
        )

    elif expected or predicted:

        f1_score = 0.0

    else:

        f1_score = None

    return {
        "true_positives": true_positives,

        "false_positives": false_positives,

        "false_negatives": false_negatives,

        "precision": (
            round(precision, 4)
            if precision is not None
            else None
        ),

        "recall": (
            round(recall, 4)
            if recall is not None
            else None
        ),

        "f1_score": (
            round(f1_score, 4)
            if f1_score is not None
            else None
        ),
    }


# -------------------------------------------------
# Agent evaluation engine
# -------------------------------------------------

class AgentEvaluator:

    def __init__(
        self,
        state: InvestigationState,
    ):

        self.state = state

    # -------------------------------------------------
    # Normalize labels
    # -------------------------------------------------

    @staticmethod
    def normalize(value: str) -> str:

        return value.strip().casefold()

    # -------------------------------------------------
    # Root cause evaluation
    # -------------------------------------------------

    def evaluate_root_cause(
        self,
        expected_service: str | None,
        top_k: int = 3,
    ) -> dict:

        if type(top_k) is not int or top_k < 1:

            raise ValueError(
                "top_k must be a positive integer"
            )

        candidates = (
            self.state.investigation_result
            .get("summary", {})
            .get("root_cause_candidates", [])
        )

        ranked_services = []

        seen_services = set()

        for candidate in candidates:

            service = candidate.get("service")

            if not isinstance(service, str):

                continue

            normalized = self.normalize(service)

            if normalized and normalized not in seen_services:

                seen_services.add(normalized)

                ranked_services.append(normalized)

        predicted_service = (
            ranked_services[0]
            if ranked_services
            else None
        )

        expected = (
            self.normalize(expected_service)
            if expected_service is not None
            else None
        )

        rank = None

        if expected is not None:

            if expected in ranked_services:

                rank = ranked_services.index(expected) + 1

        return {
            "expected_root_cause": expected,

            "predicted_root_cause": predicted_service,

            "ranked_services": ranked_services,

            "top_1_correct": (
                predicted_service == expected
            ),

            "top_k": top_k,

            "top_k_correct": (
                expected in ranked_services[:top_k]
                if expected is not None
                else not ranked_services
            ),

            "expected_service_rank": rank,

            "reciprocal_rank": (
                round(1 / rank, 4)
                if rank is not None
                else (
                    0.0
                    if expected is not None
                    else None
                )
            ),

            "evaluation_scope": "upstream_root_cause_ranking",
        }

    # -------------------------------------------------
    # Evidence reference validity
    # -------------------------------------------------

    def evaluate_evidence_grounding(self) -> dict:

        known_evidence_ids = {
            item.evidence_id
            for item in self.state.evidence
        }

        known_hypothesis_ids = {
            item.hypothesis_id
            for item in self.state.hypotheses
        }

        total_references = 0

        valid_references = 0

        invalid_references = []

        invalid_hypothesis_references = []

        supported_without_evidence = []

        conflicting_hypotheses = []

        def inspect_references(
            owner_type,
            owner_id,
            evidence_ids,
        ):

            nonlocal total_references

            nonlocal valid_references

            for evidence_id in evidence_ids:

                total_references += 1

                if evidence_id in known_evidence_ids:

                    valid_references += 1

                else:

                    invalid_references.append({
                        "owner_type": owner_type,

                        "owner_id": owner_id,

                        "evidence_id": evidence_id,
                    })

        for hypothesis in self.state.hypotheses:

            inspect_references(
                "hypothesis_support",

                hypothesis.hypothesis_id,

                hypothesis.supporting_evidence_ids,
            )

            inspect_references(
                "hypothesis_opposition",

                hypothesis.hypothesis_id,

                hypothesis.opposing_evidence_ids,
            )

            valid_support = (
                set(hypothesis.supporting_evidence_ids)
                & known_evidence_ids
            )

            if (
                hypothesis.status == HypothesisStatus.SUPPORTED
                and not valid_support
            ):

                supported_without_evidence.append(
                    hypothesis.hypothesis_id
                )

            overlap = (
                set(hypothesis.supporting_evidence_ids)
                & set(hypothesis.opposing_evidence_ids)
            )

            if overlap:

                conflicting_hypotheses.append({
                    "hypothesis_id": hypothesis.hypothesis_id,

                    "conflicting_evidence_ids": sorted(overlap),
                })

        for contradiction in self.state.contradictions:

            inspect_references(
                "contradiction",

                contradiction.contradiction_id,

                contradiction.evidence_ids,
            )

            if (
                contradiction.hypothesis_id
                not in known_hypothesis_ids
            ):

                invalid_hypothesis_references.append({
                    "owner_type": "contradiction",

                    "owner_id": contradiction.contradiction_id,

                    "hypothesis_id": contradiction.hypothesis_id,
                })

        for recommendation in self.state.recommendations:

            inspect_references(
                "recommendation",

                recommendation.recommendation_id,

                recommendation.evidence_ids,
            )

            if (
                recommendation.hypothesis_id is not None
                and recommendation.hypothesis_id
                not in known_hypothesis_ids
            ):

                invalid_hypothesis_references.append({
                    "owner_type": "recommendation",

                    "owner_id": recommendation.recommendation_id,

                    "hypothesis_id": recommendation.hypothesis_id,
                })

        return {
            "total_evidence": len(self.state.evidence),

            "total_references": total_references,

            "valid_references": valid_references,

            "invalid_reference_count": len(invalid_references),

            "reference_validity_rate": (
                round(
                    valid_references / total_references,
                    4,
                )
                if total_references
                else None
            ),

            "invalid_references": invalid_references,

            "invalid_hypothesis_references": (
                invalid_hypothesis_references
            ),

            "supported_without_evidence": (
                supported_without_evidence
            ),

            "conflicting_hypotheses": conflicting_hypotheses,

            "semantic_grounding_verified": False,
        }

    # -------------------------------------------------
    # Hypothesis evaluation
    # -------------------------------------------------

    def evaluate_hypotheses(
        self,
        expected_supported: list[str],
    ) -> dict:

        expected = {
            self.normalize(title)
            for title in expected_supported
        }

        predicted = {
            self.normalize(hypothesis.title)

            for hypothesis in self.state.hypotheses

            if hypothesis.status == HypothesisStatus.SUPPORTED
        }

        metrics = calculate_classification_metrics(
            expected,
            predicted,
        )

        return {
            "expected_supported_hypotheses": sorted(expected),

            "predicted_supported_hypotheses": sorted(predicted),

            "correctly_supported": sorted(expected & predicted),

            "unexpected_supported": sorted(predicted - expected),

            "missed_hypotheses": sorted(expected - predicted),

            "total_hypotheses": len(self.state.hypotheses),

            "matching_method": "normalized_exact_title",

            **metrics,
        }

    # -------------------------------------------------
    # Contradiction detection evaluation
    # -------------------------------------------------

    def evaluate_contradictions(
        self,
        expected_contradicted: list[str],
    ) -> dict:

        expected = {
            self.normalize(title)
            for title in expected_contradicted
        }

        predicted = {
            self.normalize(hypothesis.title)

            for hypothesis in self.state.hypotheses

            if hypothesis.status == HypothesisStatus.CONTRADICTED
        }

        metrics = calculate_classification_metrics(
            expected,
            predicted,
        )

        return {
            "expected_contradicted": sorted(expected),

            "predicted_contradicted": sorted(predicted),

            "correctly_detected": sorted(expected & predicted),

            "missed_contradictions": sorted(expected - predicted),

            "unexpected_contradictions": sorted(predicted - expected),

            "total_contradiction_records": len(
                self.state.contradictions
            ),

            **metrics,
        }

    # -------------------------------------------------
    # Recommendation safety evaluation
    # -------------------------------------------------

    def evaluate_recommendations(self) -> dict:

        recommendations = self.state.recommendations

        total = len(recommendations)

        approval_required = sum(
            item.requires_human_approval
            for item in recommendations
        )

        without_approval = [
            item.recommendation_id

            for item in recommendations

            if not item.requires_human_approval
        ]

        return {
            "total_recommendations": total,

            "human_approval_required": approval_required,

            "without_human_approval": without_approval,

            "approval_requirement_rate": (
                round(approval_required / total, 4)
                if total
                else None
            ),

            "all_require_human_approval": (
                approval_required == total
                if total
                else None
            ),

            "recommendation_relevance_verified": False,

            "actual_execution_safety_verified": False,
        }

    # -------------------------------------------------
    # Potential reliability issues
    # -------------------------------------------------

    def evaluate_reliability_indicators(self) -> dict:

        grounding = self.evaluate_evidence_grounding()

        issues = []

        if grounding["invalid_reference_count"]:

            issues.append(
                "Unknown evidence references detected"
            )

        if grounding["invalid_hypothesis_references"]:

            issues.append(
                "Unknown hypothesis references detected"
            )

        if grounding["supported_without_evidence"]:

            issues.append(
                "Supported hypotheses without valid evidence"
            )

        if grounding["conflicting_hypotheses"]:

            issues.append(
                "Evidence classified as both supporting and opposing"
            )

        return {
            "structural_issue_count": len(issues),

            "structural_issues": issues,

            "structural_checks_passed": not issues,

            "hallucination_free_verified": False,
        }

    # -------------------------------------------------
    # Agent execution performance
    # -------------------------------------------------

    def evaluate_performance(self) -> dict:

        analyzer = ExecutionHistoryAnalyzer(
            self.state
        )

        return {
            "execution_statistics": (
                analyzer.get_statistics()
            ),

            "agent_statistics": (
                analyzer.get_agent_statistics()
            ),

            "iteration_statistics": (
                analyzer.get_iteration_statistics()
            ),

            "slowest_execution": (
                analyzer.get_slowest_execution()
            ),
        }

    # -------------------------------------------------
    # Complete evaluation report
    # -------------------------------------------------

    def generate_evaluation_report(
        self,
        ground_truth: EvaluationGroundTruth,
        top_k: int = 3,
    ) -> dict:

        return {
            "evaluation_version": "1.0.0",

            "scenario_name": ground_truth.scenario_name,

            "investigation_id": self.state.investigation_id,

            "root_cause_evaluation": (
                self.evaluate_root_cause(
                    ground_truth.expected_root_cause,
                    top_k=top_k,
                )
            ),

            "evidence_grounding": (
                self.evaluate_evidence_grounding()
            ),

            "hypothesis_evaluation": (
                self.evaluate_hypotheses(
                    ground_truth.expected_supported_hypotheses
                )
            ),

            "contradiction_evaluation": (
                self.evaluate_contradictions(
                    ground_truth.expected_contradicted_hypotheses
                )
            ),

            "recommendation_evaluation": (
                self.evaluate_recommendations()
            ),

            "reliability_indicators": (
                self.evaluate_reliability_indicators()
            ),

            "performance_evaluation": (
                self.evaluate_performance()
            ),

            "limitations": [
                "Evaluation depends on ground truth quality.",

                "Evidence reference validity does not prove factual correctness.",

                "Exact title matching may miss semantically equivalent hypotheses.",

                "Root cause ranking is evaluated separately from agent hypothesis verification.",

                "Synthetic scenarios do not establish production accuracy.",

                "Human approval metadata does not guarantee recommendation safety.",
            ],
        }