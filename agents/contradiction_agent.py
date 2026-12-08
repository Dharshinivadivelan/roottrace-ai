from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentName,
    Contradiction,
    HypothesisStatus,
)

from agents.agent_protocol import AgentRequest
from agents.investigation_state import InvestigationState
from agents.evidence_registry import EvidenceRegistry


class ContradictionDetectionAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.CONTRADICTION)

    # -------------------------------------------------
    # Main contradiction detection process
    # -------------------------------------------------

    def process(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> dict:

        initial_count = len(state.contradictions)

        registry = EvidenceRegistry(state)

        affected_hypotheses = []

        for hypothesis in state.hypotheses:

            contradiction = self.detect_contradiction(
                hypothesis,
                registry,
            )

            if contradiction is None:
                continue

            self.register_contradiction(
                state,
                contradiction,
            )

            affected_hypotheses.append(
                hypothesis.hypothesis_id
            )

            self.update_hypothesis(
                state,
                hypothesis,
            )

        state.touch()

        return {
            "total_hypotheses": len(state.hypotheses),

            "new_contradictions": (
                len(state.contradictions) - initial_count
            ),

            "total_contradictions": (
                len(state.contradictions)
            ),

            "affected_hypotheses": (
                affected_hypotheses
            ),

            "requires_further_investigation": (
                bool(affected_hypotheses)
            ),

            "contradictions": [
                item.model_dump(mode="json")
                for item in state.contradictions
            ],
        }

    # -------------------------------------------------
    # Detect contradiction
    # -------------------------------------------------

    def detect_contradiction(
        self,
        hypothesis,
        registry: EvidenceRegistry,
    ) -> Contradiction | None:

        supporting_ids = list(
            dict.fromkeys(
                hypothesis.supporting_evidence_ids
            )
        )

        opposing_ids = list(
            dict.fromkeys(
                hypothesis.opposing_evidence_ids
            )
        )

        if not opposing_ids:

            return None

        valid_supporting_ids = [
            evidence_id
            for evidence_id in supporting_ids
            if registry.get_by_id(evidence_id)
            is not None
        ]

        valid_opposing_ids = [
            evidence_id
            for evidence_id in opposing_ids
            if registry.get_by_id(evidence_id)
            is not None
        ]

        if not valid_opposing_ids:

            return None

        # ---------------------------------------------
        # Same evidence classified in both categories
        # ---------------------------------------------

        overlapping_ids = (
            set(valid_supporting_ids)
            & set(valid_opposing_ids)
        )

        if overlapping_ids:

            description = (
                f"Evidence classification conflict detected "
                f"for hypothesis '{hypothesis.title}'. "
                f"The same evidence was classified as both "
                f"supporting and opposing evidence."
            )

            return Contradiction(
                hypothesis_id=hypothesis.hypothesis_id,
                description=description,
                evidence_ids=sorted(overlapping_ids),
            )

        # ---------------------------------------------
        # Supporting and opposing evidence
        # ---------------------------------------------

        if valid_supporting_ids:

            description = (
                f"Potential evidence conflict detected "
                f"for hypothesis '{hypothesis.title}'. "
                f"{len(valid_supporting_ids)} supporting "
                f"and {len(valid_opposing_ids)} opposing "
                f"evidence records are available. "
                f"The strength and reliability of these "
                f"findings require further evaluation."
            )

            return Contradiction(
                hypothesis_id=hypothesis.hypothesis_id,
                description=description,
                evidence_ids=list(
                    dict.fromkeys(
                        valid_supporting_ids
                        + valid_opposing_ids
                    )
                ),
            )

        # ---------------------------------------------
        # Opposing evidence without supporting evidence
        # ---------------------------------------------

        description = (
            f"Opposing evidence detected for "
            f"hypothesis '{hypothesis.title}'. "
            f"No supporting evidence is currently "
            f"registered for this hypothesis."
        )

        return Contradiction(
            hypothesis_id=hypothesis.hypothesis_id,
            description=description,
            evidence_ids=valid_opposing_ids,
        )

    # -------------------------------------------------
    # Register contradiction without duplicates
    # -------------------------------------------------

    def register_contradiction(
        self,
        state: InvestigationState,
        contradiction: Contradiction,
    ) -> bool:

        for existing in state.contradictions:

            if (
                existing.hypothesis_id
                == contradiction.hypothesis_id

                and existing.description
                == contradiction.description

                and set(existing.evidence_ids)
                == set(contradiction.evidence_ids)
            ):

                return False

        state.add_contradiction(
            contradiction
        )

        return True

    # -------------------------------------------------
    # Update affected hypothesis
    # -------------------------------------------------

    def update_hypothesis(
        self,
        state: InvestigationState,
        hypothesis,
    ) -> None:

        overlapping_ids = (
            set(hypothesis.supporting_evidence_ids)
            & set(hypothesis.opposing_evidence_ids)
        )

        if overlapping_ids:

            hypothesis.status = (
                HypothesisStatus.INSUFFICIENT_EVIDENCE
            )

            missing_information = (
                "Resolve inconsistent evidence classification"
            )

        elif hypothesis.status == (
            HypothesisStatus.CONTRADICTED
        ):

            # Preserve the verification agent's decision.
            # Preliminary supporting evidence should not
            # override a reliable direct contradiction.

            missing_information = (
                "Review opposing evidence and verify "
                "the rejected failure mechanism"
            )

        else:

            hypothesis.status = (
                HypothesisStatus.INSUFFICIENT_EVIDENCE
            )

            missing_information = (
                "Independent evidence to resolve "
                "conflicting verification findings"
            )

        if missing_information not in (
            hypothesis.missing_evidence
        ):

            hypothesis.missing_evidence.append(
                missing_information
            )

        state.add_missing_information(
            f"{hypothesis.title}: "
            f"{missing_information}"
        )

        state.touch()