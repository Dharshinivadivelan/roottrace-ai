from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentName,
    HypothesisStatus,
    RemediationRecommendation,
)

from agents.agent_protocol import AgentRequest
from agents.investigation_state import InvestigationState


class RemediationAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.REMEDIATION)

    # -------------------------------------------------
    # Main remediation process
    # -------------------------------------------------

    def process(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> dict:

        initial_count = len(state.recommendations)

        for hypothesis in state.hypotheses:

            recommendations = (
                self.generate_recommendations(
                    hypothesis
                )
            )

            for recommendation in recommendations:

                self.register_recommendation(
                    state,
                    recommendation,
                )

        self.generate_conflict_recommendations(
            state
        )

        self.generate_missing_information_recommendations(
            state
        )

        state.touch()

        ordered_recommendations = sorted(
            state.recommendations,
            key=lambda item: (
                item.priority,
                item.title,
            ),
        )

        return {
            "new_recommendations": (
                len(state.recommendations)
                - initial_count
            ),

            "total_recommendations": (
                len(state.recommendations)
            ),

            "high_priority_recommendations": sum(
                item.priority <= 2
                for item in state.recommendations
            ),

            "requires_human_approval": any(
                item.requires_human_approval
                for item in state.recommendations
            ),

            "automatic_execution": False,

            "recommendations": [
                item.model_dump(mode="json")
                for item in ordered_recommendations
            ],
        }

    # -------------------------------------------------
    # Generate recommendations based on status
    # -------------------------------------------------

    def generate_recommendations(
        self,
        hypothesis,
    ) -> list[RemediationRecommendation]:

        if hypothesis.status == HypothesisStatus.SUPPORTED:

            return self.generate_supported_recommendations(
                hypothesis
            )

        if hypothesis.status == (
            HypothesisStatus.INSUFFICIENT_EVIDENCE
        ):

            return self.generate_diagnostic_recommendations(
                hypothesis
            )

        if hypothesis.status == HypothesisStatus.CONTRADICTED:

            return [
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Avoid unverified corrective action",
                    description=(
                        f"The hypothesis '{hypothesis.title}' "
                        "has opposing evidence. Avoid corrective "
                        "changes based solely on this hypothesis "
                        "and review alternative explanations."
                    ),
                    priority=2,
                    evidence_ids=(
                        hypothesis.opposing_evidence_ids
                    ),
                )
            ]

        return [
            self.create_recommendation(
                hypothesis=hypothesis,
                title="Complete hypothesis verification",
                description=(
                    f"Verify '{hypothesis.title}' before "
                    "selecting any corrective action."
                ),
                priority=2,
            )
        ]

    # -------------------------------------------------
    # Supported hypothesis recommendations
    # -------------------------------------------------

    def generate_supported_recommendations(
        self,
        hypothesis,
    ) -> list[RemediationRecommendation]:

        service = (
            hypothesis.suspected_service
            or "affected service"
        )

        service_name = service.casefold()

        recommendations = [
            self.create_recommendation(
                hypothesis=hypothesis,
                title=f"Inspect health of {service}",
                description=(
                    f"Review health checks, error rates, "
                    f"latency and resource utilization for "
                    f"{service} during the incident. "
                    "Confirm the failure mechanism before "
                    "performing recovery actions."
                ),
                priority=1,
            )
        ]

        # Database-related recommendations

        if (
            "database" in service_name
            or "db-service" in service_name
        ):

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Inspect database connectivity",
                    description=(
                        "Check database availability, connection "
                        "errors, network connectivity and "
                        "connection pool utilization. Select "
                        "recovery actions only after identifying "
                        "the actual failure mechanism."
                    ),
                    priority=1,
                )
            )

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Review database resilience",
                    description=(
                        "Review connection timeout policies, "
                        "bounded retries, connection pool limits "
                        "and database health monitoring. Evaluate "
                        "changes in a test environment first."
                    ),
                    priority=3,
                )
            )

        # Payment-related recommendations

        elif "payment" in service_name:

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Inspect payment dependencies",
                    description=(
                        "Review payment provider availability, "
                        "response codes and request latency. "
                        "Verify transaction state before retrying "
                        "failed payment operations."
                    ),
                    priority=1,
                )
            )

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Review payment failure resilience",
                    description=(
                        "Evaluate idempotency protection, "
                        "bounded retries and circuit breaker "
                        "policies to reduce repeated failures "
                        "and duplicate transactions."
                    ),
                    priority=3,
                )
            )

        # Authentication-related recommendations

        elif "auth" in service_name:

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Inspect authentication dependencies",
                    description=(
                        "Review identity provider availability, "
                        "token validation failures and "
                        "authentication service health. Do not "
                        "disable security controls as a workaround."
                    ),
                    priority=1,
                )
            )

        # ML anomaly-related recommendations

        elif hypothesis.title.casefold() in {
            "silent operational degradation",
            "abnormal request execution",
        }:

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Investigate abnormal trace behaviour",
                    description=(
                        "Compare abnormal traces against "
                        "historical request behaviour. Review "
                        "latency, resource utilization, retries "
                        "and event gaps. An anomaly alone "
                        "does not establish a root cause."
                    ),
                    priority=2,
                )
            )

        # General service recommendations

        else:

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title=f"Inspect dependencies of {service}",
                    description=(
                        "Review dependency availability, "
                        "network connectivity and recent "
                        "deployment or configuration changes."
                    ),
                    priority=2,
                )
            )

        return recommendations

    # -------------------------------------------------
    # Diagnostic recommendations
    # -------------------------------------------------

    def generate_diagnostic_recommendations(
        self,
        hypothesis,
    ) -> list[RemediationRecommendation]:

        missing_evidence = (
            hypothesis.missing_evidence
            or [
                "Direct evidence of the proposed "
                "failure mechanism"
            ]
        )

        recommendations = []

        for information in missing_evidence[:10]:

            recommendations.append(
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title=f"Collect: {information}",
                    description=(
                        f"Collect and validate {information} "
                        f"for the hypothesis "
                        f"'{hypothesis.title}'. Ensure the "
                        "information corresponds to the "
                        "affected incident and service."
                    ),
                    priority=2,
                )
            )

        return recommendations

    # -------------------------------------------------
    # Contradiction-related recommendations
    # -------------------------------------------------

    def generate_conflict_recommendations(
        self,
        state: InvestigationState,
    ) -> None:

        for contradiction in state.contradictions:

            hypothesis = state.get_hypothesis(
                contradiction.hypothesis_id
            )

            if hypothesis is None:
                continue

            recommendation = (
                self.create_recommendation(
                    hypothesis=hypothesis,
                    title="Review conflicting evidence",
                    description=(
                        f"Review the recorded evidence conflict "
                        f"for '{hypothesis.title}'. Validate "
                        "evidence reliability, timestamps and "
                        "incident scope before selecting "
                        "corrective actions."
                    ),
                    priority=1,
                    evidence_ids=(
                        contradiction.evidence_ids
                    ),
                )
            )

            self.register_recommendation(
                state,
                recommendation,
            )

    # -------------------------------------------------
    # Investigation-level missing information
    # -------------------------------------------------

    def generate_missing_information_recommendations(
        self,
        state: InvestigationState,
    ) -> None:

        for information in state.missing_information[:10]:

            recommendation = RemediationRecommendation(
                title="Resolve investigation information gap",
                description=(
                    f"Review and resolve the following "
                    f"investigation information gap: "
                    f"{information}"
                ),
                priority=2,
                requires_human_approval=True,
            )

            self.register_recommendation(
                state,
                recommendation,
            )

    # -------------------------------------------------
    # Create evidence-linked recommendation
    # -------------------------------------------------

    def create_recommendation(
        self,
        hypothesis,
        title: str,
        description: str,
        priority: int,
        evidence_ids: list[str] | None = None,
    ) -> RemediationRecommendation:

        references = (
            evidence_ids
            if evidence_ids is not None
            else hypothesis.supporting_evidence_ids
        )

        return RemediationRecommendation(
            hypothesis_id=hypothesis.hypothesis_id,

            title=title,

            description=description,

            priority=priority,

            evidence_ids=list(
                dict.fromkeys(references)
            ),

            requires_human_approval=True,
        )

    # -------------------------------------------------
    # Prevent duplicate recommendations
    # -------------------------------------------------

    def register_recommendation(
        self,
        state: InvestigationState,
        recommendation: RemediationRecommendation,
    ) -> bool:

        for existing in state.recommendations:

            if (
                existing.hypothesis_id
                == recommendation.hypothesis_id

                and existing.title.casefold()
                == recommendation.title.casefold()

                and existing.description
                == recommendation.description

                and set(existing.evidence_ids)
                == set(recommendation.evidence_ids)
            ):

                return False

        state.add_recommendation(
            recommendation
        )

        return True