import json

from agents.evidence_agent import (
    EvidenceCollectionAgent,
)

from agents.orchestrator import (
    InvestigationOrchestrator,
)

from simulator.scenario_registry import (
    execute_scenario,
)

from investigation.investigation_engine import (
    investigate_incident,
)


def run_demo():

    logs = execute_scenario(
        "database_failure"
    )

    investigation_result = investigate_incident(
        logs
    )

    orchestrator = InvestigationOrchestrator()

    orchestrator.register_agent(
        EvidenceCollectionAgent(),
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

        "evidence_summary": (
            result["agent_responses"][0]["output"]
        ),

        "evidence": result["state"]["evidence"],

        "missing_information": (
            result["state"]["missing_information"]
        ),
    }

    print(json.dumps(output, indent=4))


if __name__ == "__main__":

    run_demo()