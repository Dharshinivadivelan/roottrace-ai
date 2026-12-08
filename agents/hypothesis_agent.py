from pydantic import BaseModel, ConfigDict, Field, ValidationError

from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentName,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
)

from agents.agent_protocol import AgentRequest
from agents.investigation_state import InvestigationState

from agents.llm_provider import (
    BaseLLMProvider,
    create_llm_provider,
    generate_with_fallback,
)


# -------------------------------------------------
# LLM output validation
# -------------------------------------------------

class GeneratedHypothesis(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
    )

    title: str = Field(
        min_length=1,
        max_length=200,
    )

    description: str = Field(
        min_length=1,
        max_length=2000,
    )

    suspected_service: str | None = None

    supporting_evidence_ids: list[str] = Field(
        default_factory=list,
        max_length=30,
    )

    missing_evidence: list[str] = Field(
        default_factory=list,
        max_length=20,
    )

    reasoning: str = Field(
        default="",
        max_length=2000,
    )


class HypothesisGenerationOutput(BaseModel):

    model_config = ConfigDict(extra="forbid")

    hypotheses: list[GeneratedHypothesis] = Field(
        default_factory=list,
        max_length=10,
    )


# -------------------------------------------------
# Hypothesis Generation Agent
# -------------------------------------------------

class HypothesisGenerationAgent(BaseAgent):

    def __init__(
        self,
        provider: BaseLLMProvider | None = None,
    ):

        super().__init__(AgentName.HYPOTHESIS)

        self.provider = (
            provider
            if provider is not None
            else create_llm_provider()
        )

    def process(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> dict:

        initial_count = len(state.hypotheses)

        fallback = self.generate_rule_based_hypotheses(
            state
        )

        if not fallback["hypotheses"]:

            return {
                "generation_mode": "no_hypotheses_required",
                "llm_used": False,
                "new_hypotheses": 0,
                "total_hypotheses": initial_count,
                "fallback_reason": None,
            }

        generation_result = generate_with_fallback(
            provider=self.provider,
            instruction=self.get_instruction(),
            evidence=self.prepare_evidence(state),
            fallback=fallback,
        )

        try:

            generated = self.validate_output(
                generation_result["output"],
                state,
            )

        except (ValidationError, ValueError):

            generated = self.validate_output(
                fallback,
                state,
            )

            generation_result["generation_mode"] = (
                "deterministic_fallback"
            )

            generation_result["llm_used"] = False

            generation_result["fallback_reason"] = (
                "Invalid hypothesis output"
            )

        for item in generated.hypotheses:

            self.register_hypothesis(
                state,
                item,
            )

        return {
            "generation_mode": (
                generation_result["generation_mode"]
            ),
            "llm_used": generation_result["llm_used"],
            "fallback_reason": (
                generation_result["fallback_reason"]
            ),
            "new_hypotheses": (
                len(state.hypotheses) - initial_count
            ),
            "total_hypotheses": len(state.hypotheses),
        }

    # -------------------------------------------------
    # LLM instructions
    # -------------------------------------------------

    def get_instruction(self) -> str:

        return """
Generate plausible incident hypotheses using only
the supplied evidence.

Requirements:

1. Generate at most 10 hypotheses.
2. Reference only existing evidence IDs.
3. Use only services present in the supplied evidence.
4. Distinguish observed failures from underlying causes.
5. Identify missing evidence required for verification.
6. Do not declare any hypothesis confirmed.
7. Do not invent measurements or observations.
8. Return at least one hypothesis when failure or
   anomaly evidence is present.

Return a JSON object with this structure:

{
    "hypotheses": [
        {
            "title": "Hypothesis title",
            "description": "Possible explanation",
            "suspected_service": null,
            "supporting_evidence_ids": [],
            "missing_evidence": [],
            "reasoning": "Evidence-based reasoning"
        }
    ]
}
""".strip()

    # -------------------------------------------------
    # Prepare limited evidence for LLM
    # -------------------------------------------------

    def prepare_evidence(
        self,
        state: InvestigationState,
    ) -> dict:

        relevant_types = {
            EvidenceType.ROOT_CAUSE,
            EvidenceType.ML_ANOMALY,
            EvidenceType.TRACE,
        }

        evidence = []

        for item in state.evidence:

            if item.evidence_type not in relevant_types:
                continue

            evidence.append({
                "evidence_id": item.evidence_id,
                "evidence_type": item.evidence_type.value,
                "service": item.service,
                "trace_id": item.trace_id,
                "description": item.description[:500],
            })

        return {
            "evidence": evidence[:30],
        }

    # -------------------------------------------------
    # Rule-based hypothesis generation
    # -------------------------------------------------

    def generate_rule_based_hypotheses(
        self,
        state: InvestigationState,
    ) -> dict:

        hypotheses = []

        for evidence in state.evidence:

            if len(hypotheses) >= 10:
                break

            if evidence.evidence_type == EvidenceType.ROOT_CAUSE:

                hypotheses.extend(
                    self.generate_service_hypotheses(
                        evidence
                    )
                )

            elif evidence.evidence_type == EvidenceType.ML_ANOMALY:

                hypotheses.append(
                    self.generate_anomaly_hypothesis(
                        evidence
                    )
                )

        # Handle failed traces without ranked candidates.

        if not hypotheses:

            for evidence in state.evidence:

                if (
                    evidence.evidence_type == EvidenceType.TRACE
                    and evidence.details.get("failed_traces", 0) > 0
                ):

                    hypotheses.append({
                        "title": "Unidentified service failure",
                        "description": (
                            "Failed request traces were detected, "
                            "but the responsible service is unknown."
                        ),
                        "suspected_service": None,
                        "supporting_evidence_ids": [
                            evidence.evidence_id
                        ],
                        "missing_evidence": [
                            "Service-level error logs",
                            "Distributed request traces",
                            "Service health metrics",
                        ],
                        "reasoning": (
                            "Failure evidence exists without "
                            "a ranked root cause candidate."
                        ),
                    })

                    break

        return {
            "hypotheses": hypotheses[:10]
        }

    # -------------------------------------------------
    # Service-specific hypotheses
    # -------------------------------------------------

    def generate_service_hypotheses(
        self,
        evidence,
    ) -> list[dict]:

        service = evidence.service

        if not service:
            return []

        service_name = service.lower()

        evidence_ids = [
            evidence.evidence_id
        ]

        hypotheses = [
            {
                "title": f"Failure originating in {service}",
                "description": (
                    f"{service} may be an origin of "
                    "the observed incident."
                ),
                "suspected_service": service,
                "supporting_evidence_ids": evidence_ids,
                "missing_evidence": [
                    "Service health metrics",
                    "Detailed service error logs",
                    "Dependency availability",
                ],
                "reasoning": (
                    "The root cause ranking engine identified "
                    "this service as a potential failure origin."
                ),
            }
        ]

        if "database" in service_name or "db-service" in service_name:

            alternatives = [
                (
                    "Database connectivity failure",
                    "Database connections may be failing.",
                    [
                        "Database connection error logs",
                        "Network connectivity metrics",
                    ],
                ),
                (
                    "Database connection pool exhaustion",
                    "Available database connections may be exhausted.",
                    [
                        "Active database connections",
                        "Maximum connection pool size",
                        "Connection acquisition wait time",
                    ],
                ),
                (
                    "Database service unavailable",
                    "The database instance may be unavailable.",
                    [
                        "Database health status",
                        "Database restart history",
                        "Database uptime metrics",
                    ],
                ),
            ]

        elif "payment" in service_name:

            alternatives = [
                (
                    "External payment dependency failure",
                    "An external payment dependency may be unavailable.",
                    [
                        "Payment provider response logs",
                        "External API availability",
                    ],
                ),
                (
                    "Payment request timeout",
                    "Payment requests may exceed configured timeouts.",
                    [
                        "Payment request latency",
                        "Timeout configuration",
                    ],
                ),
            ]

        elif "auth" in service_name:

            alternatives = [
                (
                    "Authentication dependency failure",
                    "An authentication dependency may be unavailable.",
                    [
                        "Identity provider health",
                        "Authentication error logs",
                    ],
                ),
            ]

        else:

            alternatives = [
                (
                    f"Resource exhaustion in {service}",
                    "Resource constraints may contribute to the failure.",
                    [
                        "CPU utilization",
                        "Memory utilization",
                        "Thread pool metrics",
                    ],
                ),
                (
                    f"Dependency failure affecting {service}",
                    "An upstream or downstream dependency may be failing.",
                    [
                        "Dependency health metrics",
                        "Network connectivity",
                        "Dependency error logs",
                    ],
                ),
            ]

        for title, description, missing in alternatives:

            hypotheses.append({
                "title": title,
                "description": description,
                "suspected_service": service,
                "supporting_evidence_ids": evidence_ids,
                "missing_evidence": missing,
                "reasoning": (
                    "A plausible alternative explanation "
                    "associated with the suspected service. "
                    "The available evidence does not establish "
                    "this specific mechanism."
                ),
            })

        return hypotheses

    # -------------------------------------------------
    # ML anomaly hypotheses
    # -------------------------------------------------

    def generate_anomaly_hypothesis(
        self,
        evidence,
    ) -> dict:

        error_free = evidence.details.get(
            "error_free",
            False,
        )

        if error_free:

            title = "Silent operational degradation"

            description = (
                "Abnormal request behaviour may indicate "
                "operational degradation without explicit errors."
            )

        else:

            title = "Abnormal request execution"

            description = (
                "Abnormal request behaviour may be associated "
                "with an underlying operational issue."
            )

        return {
            "title": title,
            "description": description,
            "suspected_service": evidence.service,
            "supporting_evidence_ids": [
                evidence.evidence_id
            ],
            "missing_evidence": [
                "Historical request behaviour",
                "Request latency metrics",
                "Resource utilization metrics",
                "Service-level telemetry",
            ],
            "reasoning": (
                "The machine learning model detected "
                "abnormal trace behaviour. Anomaly detection "
                "alone cannot establish the root cause."
            ),
        }

    # -------------------------------------------------
    # Validate generated hypotheses
    # -------------------------------------------------

    def validate_output(
        self,
        output: dict,
        state: InvestigationState,
    ) -> HypothesisGenerationOutput:

        validated = (
            HypothesisGenerationOutput.model_validate(
                output
            )
        )

        if not validated.hypotheses:

            raise ValueError(
                "Expected at least one hypothesis"
            )

        known_services = {
            evidence.service
            for evidence in state.evidence
            if evidence.service is not None
        }

        for hypothesis in validated.hypotheses:

            if not hypothesis.supporting_evidence_ids:

                raise ValueError(
                    "Hypothesis requires evidence references"
                )

            state.validate_evidence_references(
                hypothesis.supporting_evidence_ids
            )

            if (
                hypothesis.suspected_service is not None
                and hypothesis.suspected_service not in known_services
            ):

                raise ValueError(
                    "Unknown suspected service"
                )

        return validated

    # -------------------------------------------------
    # Register hypothesis without duplicates
    # -------------------------------------------------

    def register_hypothesis(
        self,
        state: InvestigationState,
        item: GeneratedHypothesis,
    ) -> None:

        for existing in state.hypotheses:

            if (
                existing.title.casefold()
                == item.title.casefold()
                and existing.suspected_service
                == item.suspected_service
                and set(existing.supporting_evidence_ids)
                == set(item.supporting_evidence_ids)
            ):

                return

        hypothesis = Hypothesis(
            title=item.title,
            description=item.description,
            suspected_service=item.suspected_service,
            status=HypothesisStatus.PROPOSED,
            supporting_evidence_ids=list(
                dict.fromkeys(
                    item.supporting_evidence_ids
                )
            ),
            missing_evidence=list(
                dict.fromkeys(
                    item.missing_evidence
                )
            ),
            reasoning=item.reasoning,
        )

        state.add_hypothesis(hypothesis)