import json

from agents.agent_schema import (
    AgentName,
    Evidence,
    EvidenceType,
    Hypothesis,
)

from agents.base_agent import BaseAgent

from agents.orchestrator import (
    InvestigationOrchestrator,
)

from simulator.scenario_registry import (
    execute_scenario,
)

from investigation.investigation_engine import (
    investigate_incident,
)


class DemoEvidenceAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        candidates = (
            state.investigation_result
            .get("summary", {})
            .get("root_cause_candidates", [])
        )

        for candidate in candidates:

            state.add_evidence(
                Evidence(
                    evidence_type=(
                        EvidenceType.ROOT_CAUSE
                    ),

                    source="root_cause_ranker",

                    description=(
                        f"Root cause candidate: "
                        f"{candidate['service']}"
                    ),

                    service=candidate["service"],

                    trace_id=candidate.get(
                        "trace_id"
                    ),

                    details={
                        "score": candidate["score"],
                        "reasons": candidate.get(
                            "reasons", []
                        ),
                    },
                )
            )

        return {
            "collected_evidence": len(
                state.evidence
            )
        }


class DemoHypothesisAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.HYPOTHESIS)

    def process(self, state, request):

        for evidence in state.evidence:

            state.add_hypothesis(
                Hypothesis(
                    title=(
                        f"Possible failure involving "
                        f"{evidence.service}"
                    ),

                    description=(
                        f"{evidence.service} may be "
                        "associated with the incident."
                    ),

                    suspected_service=(
                        evidence.service
                    ),

                    supporting_evidence_ids=[
                        evidence.evidence_id
                    ],
                )
            )

        return {
            "generated_hypotheses": len(
                state.hypotheses
            )
        }


def run_demo():

    logs = execute_scenario(
        "database_failure"
    )

    investigation_result = investigate_incident(
        logs
    )

    orchestrator = InvestigationOrchestrator()

    orchestrator.register_agent(
        DemoEvidenceAgent(),
        critical=True,
    )

    orchestrator.register_agent(
        DemoHypothesisAgent(),
        critical=True,
    )

    result = orchestrator.run(
        investigation_result
    )

    output = {
        "status": result["status"],

        "execution_summary": (
            result["execution_summary"]
        ),

        "summary": result["summary"],

        "evidence": (
            result["state"]["evidence"]
        ),

        "hypotheses": (
            result["state"]["hypotheses"]
        ),
    }

    print(
        json.dumps(
            output,
            indent=4,
        )
    )


if __name__ == "__main__":

    run_demo()