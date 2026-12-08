from datetime import datetime
from copy import deepcopy

from pydantic import Field

from agents.agent_schema import (
    AgentSchema,
    Evidence,
    Hypothesis,
    Contradiction,
    RemediationRecommendation,
    AgentExecutionRecord,
    InvestigationStatus,
    current_utc_time,
    generate_id,
)


class InvestigationState(AgentSchema):

    investigation_id: str = Field(
        default_factory=generate_id,
        min_length=1,
    )

    source_investigation_id: str | None = None

    status: InvestigationStatus = (
        InvestigationStatus.PENDING
    )

    created_at: datetime = Field(
        default_factory=current_utc_time
    )

    updated_at: datetime = Field(
        default_factory=current_utc_time
    )

    investigation_result: dict = Field(
        default_factory=dict
    )

    evidence: list[Evidence] = Field(
        default_factory=list
    )

    hypotheses: list[Hypothesis] = Field(
        default_factory=list
    )

    contradictions: list[Contradiction] = Field(
        default_factory=list
    )

    recommendations: list[
        RemediationRecommendation
    ] = Field(default_factory=list)

    execution_history: list[
        AgentExecutionRecord
    ] = Field(default_factory=list)

    missing_information: list[str] = Field(
        default_factory=list
    )

    errors: list[str] = Field(
        default_factory=list
    )

    final_report: dict | None = None

    iteration_count: int = Field(
        default=0,
        ge=0,
    )

    max_iterations: int = Field(
        default=3,
        ge=1,
        le=10,
    )

    def touch(self) -> None:

        self.updated_at = current_utc_time()

    def update_status(
        self,
        status: InvestigationStatus,
    ) -> None:

        self.status = InvestigationStatus(status)

        self.touch()

    def get_evidence(
        self,
        evidence_id: str,
    ) -> Evidence | None:

        for item in self.evidence:

            if item.evidence_id == evidence_id:

                return item

        return None

    def validate_evidence_references(
        self,
        evidence_ids: list[str],
    ) -> None:

        available_ids = {
            item.evidence_id
            for item in self.evidence
        }

        unknown_ids = (
            set(evidence_ids) - available_ids
        )

        if unknown_ids:

            raise ValueError(
                "Unknown evidence IDs: "
                + ", ".join(sorted(unknown_ids))
            )

    def add_evidence(
        self,
        evidence: Evidence,
    ) -> None:

        if self.get_evidence(
            evidence.evidence_id
        ) is not None:

            raise ValueError(
                "Duplicate evidence ID"
            )

        self.evidence.append(
            evidence.model_copy(deep=True)
        )

        self.touch()

    def get_hypothesis(
        self,
        hypothesis_id: str,
    ) -> Hypothesis | None:

        for hypothesis in self.hypotheses:

            if (
                hypothesis.hypothesis_id
                == hypothesis_id
            ):

                return hypothesis

        return None

    def add_hypothesis(
        self,
        hypothesis: Hypothesis,
    ) -> None:

        if self.get_hypothesis(
            hypothesis.hypothesis_id
        ) is not None:

            raise ValueError(
                "Duplicate hypothesis ID"
            )

        self.validate_evidence_references(
            hypothesis.supporting_evidence_ids
            + hypothesis.opposing_evidence_ids
        )

        self.hypotheses.append(
            hypothesis.model_copy(deep=True)
        )

        self.touch()

    def add_contradiction(
        self,
        contradiction: Contradiction,
    ) -> None:

        if self.get_hypothesis(
            contradiction.hypothesis_id
        ) is None:

            raise ValueError(
                "Unknown hypothesis ID"
            )

        self.validate_evidence_references(
            contradiction.evidence_ids
        )

        if any(
            item.contradiction_id
            == contradiction.contradiction_id
            for item in self.contradictions
        ):

            raise ValueError(
                "Duplicate contradiction ID"
            )

        self.contradictions.append(
            contradiction.model_copy(deep=True)
        )

        self.touch()

    def add_recommendation(
        self,
        recommendation: RemediationRecommendation,
    ) -> None:

        if recommendation.hypothesis_id is not None:

            if self.get_hypothesis(
                recommendation.hypothesis_id
            ) is None:

                raise ValueError(
                    "Unknown hypothesis ID"
                )

        self.validate_evidence_references(
            recommendation.evidence_ids
        )

        if any(
            item.recommendation_id
            == recommendation.recommendation_id
            for item in self.recommendations
        ):

            raise ValueError(
                "Duplicate recommendation ID"
            )

        self.recommendations.append(
            recommendation.model_copy(deep=True)
        )

        self.touch()

    def add_execution_record(
        self,
        record: AgentExecutionRecord,
    ) -> None:

        self.execution_history.append(
            record.model_copy(deep=True)
        )

        self.touch()

    def add_missing_information(
        self,
        information: str,
    ) -> None:

        information = information.strip()

        if (
            information
            and information
            not in self.missing_information
        ):

            self.missing_information.append(
                information
            )

            self.touch()

    def add_error(
        self,
        error: str,
    ) -> None:

        self.errors.append(error)

        self.touch()

    def can_continue(self) -> bool:

        return (
            self.iteration_count
            < self.max_iterations
            and self.status in {
                InvestigationStatus.PENDING,
                InvestigationStatus.RUNNING,
            }
        )

    def increment_iteration(self) -> None:

        if not self.can_continue():

            raise RuntimeError(
                "Investigation cannot continue"
            )

        self.iteration_count += 1

        self.touch()

    def set_final_report(
        self,
        report: dict,
    ) -> None:

        self.final_report = deepcopy(report)

        self.touch()

    def get_summary(self) -> dict:

        return {
            "investigation_id": (
                self.investigation_id
            ),
            "source_investigation_id": (
                self.source_investigation_id
            ),
            "status": self.status.value,
            "total_evidence": len(self.evidence),
            "total_hypotheses": len(
                self.hypotheses
            ),
            "total_contradictions": len(
                self.contradictions
            ),
            "total_recommendations": len(
                self.recommendations
            ),
            "total_agent_executions": len(
                self.execution_history
            ),
            "missing_information_count": len(
                self.missing_information
            ),
            "error_count": len(self.errors),
            "iteration_count": (
                self.iteration_count
            ),
            "max_iterations": (
                self.max_iterations
            ),
            "report_available": (
                self.final_report is not None
            ),
        }


def create_investigation_state(
    investigation_result: dict,
    max_iterations: int = 3,
) -> InvestigationState:

    return InvestigationState(
        source_investigation_id=(
            investigation_result.get(
                "investigation_id"
            )
        ),
        investigation_result=deepcopy(
            investigation_result
        ),
        max_iterations=max_iterations,
    )