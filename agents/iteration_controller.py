import hashlib
import json

from agents.agent_schema import HypothesisStatus
from agents.investigation_state import InvestigationState
from agents.evidence_registry import (
    generate_evidence_fingerprint,
)


class InvestigationIterationController:

    def __init__(self):

        self.previous_fingerprint = None

    # -------------------------------------------------
    # Investigation progress fingerprint
    # -------------------------------------------------

    def create_fingerprint(
        self,
        state: InvestigationState,
    ) -> str:

        evidence = sorted(
            generate_evidence_fingerprint(item)
            for item in state.evidence
        )

        hypotheses = sorted(
            [
                {
                    "title": item.title,
                    "description": item.description,
                    "service": item.suspected_service,
                    "status": item.status.value,
                    "supporting_evidence_ids": sorted(
                        item.supporting_evidence_ids
                    ),
                    "opposing_evidence_ids": sorted(
                        item.opposing_evidence_ids
                    ),
                    "missing_evidence": sorted(
                        item.missing_evidence
                    ),
                }
                for item in state.hypotheses
            ],
            key=lambda item: json.dumps(
                item,
                sort_keys=True,
            ),
        )

        contradictions = sorted(
            [
                {
                    "hypothesis_id": item.hypothesis_id,
                    "description": item.description,
                    "evidence_ids": sorted(
                        item.evidence_ids
                    ),
                }
                for item in state.contradictions
            ],
            key=lambda item: json.dumps(
                item,
                sort_keys=True,
            ),
        )

        payload = {
            "evidence": evidence,
            "hypotheses": hypotheses,
            "contradictions": contradictions,
            "missing_information": sorted(
                state.missing_information
            ),
        }

        serialized = json.dumps(
            payload,
            sort_keys=True,
            ensure_ascii=False,
            allow_nan=False,
        )

        return hashlib.sha256(
            serialized.encode("utf-8")
        ).hexdigest()

    # -------------------------------------------------
    # Check unresolved hypotheses
    # -------------------------------------------------

    def get_unresolved_hypotheses(
        self,
        state: InvestigationState,
    ) -> list:

        return [
            item
            for item in state.hypotheses
            if item.status in {
                HypothesisStatus.PROPOSED,
                HypothesisStatus.INSUFFICIENT_EVIDENCE,
            }
        ]

    # -------------------------------------------------
    # Evaluate iteration
    # -------------------------------------------------

    def evaluate(
        self,
        state: InvestigationState,
    ) -> dict:

        fingerprint = self.create_fingerprint(
            state
        )

        progress_detected = (
            fingerprint != self.previous_fingerprint
        )

        self.previous_fingerprint = fingerprint

        unresolved = (
            self.get_unresolved_hypotheses(state)
        )

        result = {
            "iteration": state.iteration_count,

            "max_iterations": state.max_iterations,

            "progress_detected": progress_detected,

            "total_hypotheses": len(
                state.hypotheses
            ),

            "unresolved_hypotheses": len(
                unresolved
            ),

            "unresolved_hypothesis_ids": [
                item.hypothesis_id
                for item in unresolved
            ],

            "total_contradictions": len(
                state.contradictions
            ),

            "should_continue": False,

            "stop_reason": None,
        }

        # ---------------------------------------------
        # All hypotheses evaluated
        # ---------------------------------------------

        if not unresolved:

            result["stop_reason"] = (
                "NO_UNRESOLVED_HYPOTHESES"
            )

            return result

        # ---------------------------------------------
        # Investigation cannot continue
        # ---------------------------------------------

        if not state.can_continue():

            if (
                state.iteration_count
                >= state.max_iterations
            ):

                result["stop_reason"] = (
                    "MAX_ITERATIONS_REACHED"
                )

            else:

                result["stop_reason"] = (
                    "INVESTIGATION_NOT_ACTIVE"
                )

            return result

        # ---------------------------------------------
        # No measurable progress
        # ---------------------------------------------

        if not progress_detected:

            result["stop_reason"] = (
                "NO_NEW_PROGRESS"
            )

            return result

        # ---------------------------------------------
        # Continue investigation
        # ---------------------------------------------

        result["should_continue"] = True

        return result