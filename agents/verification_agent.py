from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentName,
    EvidenceType,
    HypothesisStatus,
)

from agents.agent_protocol import AgentRequest
from agents.investigation_state import InvestigationState
from agents.evidence_registry import EvidenceRegistry


class HypothesisVerificationAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.VERIFICATION)

    # -------------------------------------------------
    # Main verification process
    # -------------------------------------------------

    def process(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> dict:

        registry = EvidenceRegistry(state)

        verification_results = []

        for hypothesis in state.hypotheses:

            result = self.verify_hypothesis(
                hypothesis,
                registry,
            )

            hypothesis.status = result["status"]

            hypothesis.supporting_evidence_ids = (
                result["supporting_evidence_ids"]
            )

            hypothesis.opposing_evidence_ids = (
                result["opposing_evidence_ids"]
            )

            hypothesis.missing_evidence = (
                result["missing_evidence"]
            )

            hypothesis.reasoning = result["reasoning"]

            state.validate_evidence_references(
                hypothesis.supporting_evidence_ids
                + hypothesis.opposing_evidence_ids
            )

            verification_results.append({
                "hypothesis_id": hypothesis.hypothesis_id,
                "title": hypothesis.title,
                "status": hypothesis.status.value,
                "supporting_evidence_ids": (
                    hypothesis.supporting_evidence_ids
                ),
                "opposing_evidence_ids": (
                    hypothesis.opposing_evidence_ids
                ),
                "missing_evidence": (
                    hypothesis.missing_evidence
                ),
                "reasoning": hypothesis.reasoning,
            })

        state.touch()

        return {
            "total_hypotheses": len(state.hypotheses),

            "supported": sum(
                item.status == HypothesisStatus.SUPPORTED
                for item in state.hypotheses
            ),

            "contradicted": sum(
                item.status == HypothesisStatus.CONTRADICTED
                for item in state.hypotheses
            ),

            "insufficient_evidence": sum(
                item.status
                == HypothesisStatus.INSUFFICIENT_EVIDENCE
                for item in state.hypotheses
            ),

            "verification_results": verification_results,
        }

    # -------------------------------------------------
    # Verify individual hypothesis
    # -------------------------------------------------

    def verify_hypothesis(
        self,
        hypothesis,
        registry: EvidenceRegistry,
    ) -> dict:

        supporting_ids = []

        opposing_ids = []

        missing_evidence = list(
            hypothesis.missing_evidence
        )

        title = hypothesis.title.casefold()

        service = hypothesis.suspected_service

        evidence_items = registry.get_all()

        # ---------------------------------------------
        # Evaluate existing evidence references
        # ---------------------------------------------

        for evidence_id in hypothesis.supporting_evidence_ids:

            evidence = registry.get_by_id(evidence_id)

            if evidence is None:
                continue

            if self.is_relevant_evidence(
                hypothesis,
                evidence,
            ):

                supporting_ids.append(evidence_id)

        # ---------------------------------------------
        # Evaluate structured verification findings
        # ---------------------------------------------

        for evidence in evidence_items:

            finding = evidence.details.get(
                "verification_finding"
            )

            if not isinstance(finding, dict):
                continue

            if not self.matches_verification_finding(
                hypothesis,
                evidence,
                finding,
            ):
                continue

            outcome = finding.get("outcome")

            if outcome == "SUPPORTS":

                supporting_ids.append(
                    evidence.evidence_id
                )

            elif outcome == "CONTRADICTS":

                opposing_ids.append(
                    evidence.evidence_id
                )

        supporting_ids = list(
            dict.fromkeys(supporting_ids)
        )

        opposing_ids = list(
            dict.fromkeys(opposing_ids)
        )

        # ---------------------------------------------
        # Direct structured findings
        # ---------------------------------------------

        direct_support = any(
            self.has_direct_support(
                hypothesis,
                registry.get_by_id(evidence_id),
            )
            for evidence_id in supporting_ids
        )

        # ---------------------------------------------
        # Conflicting evidence
        # ---------------------------------------------

        if opposing_ids and direct_support:

            status = (
                HypothesisStatus.INSUFFICIENT_EVIDENCE
            )

            reasoning = (
                "Conflicting verification findings exist. "
                "Additional investigation is required "
                "before reaching a conclusion."
            )

            missing_evidence.append(
                "Independent evidence to resolve "
                "conflicting verification findings"
            )

        # ---------------------------------------------
        # Contradicted hypothesis
        # ---------------------------------------------

        elif opposing_ids:

            status = HypothesisStatus.CONTRADICTED

            reasoning = (
                "A matching structured verification finding "
                "contradicts this hypothesis. The conclusion "
                "depends on the reliability of that finding."
            )

        # ---------------------------------------------
        # Directly supported hypothesis
        # ---------------------------------------------

        elif direct_support:

            status = HypothesisStatus.SUPPORTED

            reasoning = (
                "A matching structured verification finding "
                "supports this hypothesis. This does not "
                "establish definitive causation."
            )

        # ---------------------------------------------
        # General failure-origin hypothesis
        # ---------------------------------------------

        elif (
            service
            and title == (
                f"Failure originating in {service}"
            ).casefold()
            and self.has_root_cause_evidence(
                hypothesis,
                registry,
                supporting_ids,
            )
        ):

            status = HypothesisStatus.SUPPORTED

            reasoning = (
                "The root cause ranking engine identified "
                "this service as a potential failure origin. "
                "This is preliminary support, not proof "
                "of the underlying failure mechanism."
            )

        # ---------------------------------------------
        # ML anomaly hypothesis
        # ---------------------------------------------

        elif self.has_anomaly_support(
            hypothesis,
            registry,
            supporting_ids,
        ):

            status = HypothesisStatus.SUPPORTED

            reasoning = (
                "Machine learning evidence supports "
                "the presence of abnormal request behaviour. "
                "The underlying cause remains unverified."
            )

        # ---------------------------------------------
        # Insufficient evidence
        # ---------------------------------------------

        else:

            status = (
                HypothesisStatus.INSUFFICIENT_EVIDENCE
            )

            reasoning = (
                "Available evidence does not establish "
                "the proposed failure mechanism. "
                "Additional telemetry is required."
            )

            if not missing_evidence:

                missing_evidence.append(
                    "Direct evidence of the proposed "
                    "failure mechanism"
                )

        return {
            "status": status,

            "supporting_evidence_ids": supporting_ids,

            "opposing_evidence_ids": opposing_ids,

            "missing_evidence": list(
                dict.fromkeys(missing_evidence)
            ),

            "reasoning": reasoning,
        }

    # -------------------------------------------------
    # Check evidence relevance
    # -------------------------------------------------

    def is_relevant_evidence(
        self,
        hypothesis,
        evidence,
    ) -> bool:

        if (
            hypothesis.suspected_service is not None
            and evidence.service is not None
            and hypothesis.suspected_service
            != evidence.service
        ):

            return False

        if evidence.evidence_type == EvidenceType.ROOT_CAUSE:

            return (
                hypothesis.suspected_service is not None
                and evidence.service
                == hypothesis.suspected_service
            )

        if evidence.evidence_type == EvidenceType.ML_ANOMALY:

            return True

        if evidence.evidence_type == EvidenceType.TRACE:

            return (
                evidence.details.get(
                    "failed_traces",
                    0,
                ) > 0
            )

        finding = evidence.details.get(
            "verification_finding"
        )

        if isinstance(finding, dict):

            return (
                self.matches_verification_finding(
                    hypothesis,
                    evidence,
                    finding,
                )
                and finding.get("outcome") == "SUPPORTS"
            )

        return False

    # -------------------------------------------------
    # Match structured verification finding
    # -------------------------------------------------

    def matches_verification_finding(
        self,
        hypothesis,
        evidence,
        finding: dict,
    ) -> bool:

        if finding.get("hypothesis_id") != (
            hypothesis.hypothesis_id
        ):

            return False

        if finding.get("incident_scope_verified") is not True:

            return False

        if finding.get("reliable") is not True:

            return False

        if (
            hypothesis.suspected_service is not None
            and evidence.service
            != hypothesis.suspected_service
        ):

            return False

        return True

    # -------------------------------------------------
    # Check direct supporting evidence
    # -------------------------------------------------

    def has_direct_support(
        self,
        hypothesis,
        evidence,
    ) -> bool:

        if evidence is None:
            return False

        finding = evidence.details.get(
            "verification_finding"
        )

        if not isinstance(finding, dict):

            return False

        return (
            self.matches_verification_finding(
                hypothesis,
                evidence,
                finding,
            )
            and finding.get("outcome") == "SUPPORTS"
        )

    # -------------------------------------------------
    # Check root cause ranking evidence
    # -------------------------------------------------

    def has_root_cause_evidence(
        self,
        hypothesis,
        registry,
        supporting_ids,
    ) -> bool:

        for evidence_id in supporting_ids:

            evidence = registry.get_by_id(evidence_id)

            if evidence is None:
                continue

            if (
                evidence.evidence_type
                == EvidenceType.ROOT_CAUSE

                and evidence.service
                == hypothesis.suspected_service
            ):

                return True

        return False

    # -------------------------------------------------
    # Check ML anomaly evidence
    # -------------------------------------------------

    def has_anomaly_support(
        self,
        hypothesis,
        registry,
        supporting_ids,
    ) -> bool:

        title = hypothesis.title.casefold()

        for evidence_id in supporting_ids:

            evidence = registry.get_by_id(evidence_id)

            if evidence is None:
                continue

            if evidence.evidence_type != (
                EvidenceType.ML_ANOMALY
            ):

                continue

            if title == "abnormal request execution":

                return True

            if (
                title == "silent operational degradation"
                and evidence.details.get(
                    "error_free"
                ) is True
            ):

                return True

        return False