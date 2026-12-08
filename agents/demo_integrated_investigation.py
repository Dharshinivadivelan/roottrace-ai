import json

from simulator.scenario_registry import (
    execute_scenario,
)

from agents.integrated_investigator import (
    IntegratedInvestigationEngine,
)

from agents.llm_provider import (
    DisabledLLMProvider,
)


def main():

    print("=" * 65)

    print("ROOTTRACE AI - INTELLIGENT INVESTIGATION")

    print("=" * 65)

    logs = execute_scenario(
        "database_failure"
    )

    engine = IntegratedInvestigationEngine(
        provider=DisabledLLMProvider()
    )

    result = engine.investigate(
        logs=logs,

        max_iterations=3,
    )

    print("\nINVESTIGATION SUMMARY")

    print(
        json.dumps(
            result["summary"],
            indent=4,
        )
    )

    print("\nSTOP REASON")

    print(result["stop_reason"])

    print("\nRECOVERY SUMMARY")

    print(
        json.dumps(
            result["recovery_summary"],
            indent=4,
        )
    )

    print("\nEXECUTION STATISTICS")

    print(
        json.dumps(
            result["execution_history"]["statistics"],
            indent=4,
        )
    )

    print("\nHYPOTHESES")

    for hypothesis in result["hypotheses"]:

        print(
            hypothesis["title"],
            "->",
            hypothesis["status"],
        )

    print("\nRECOMMENDATIONS")

    for recommendation in result["recommendations"]:

        print(
            recommendation["priority"],
            "-",
            recommendation["title"],
        )

    print("\nFINAL REPORT")

    if result["final_report"]:

        print(
            result["final_report"].get(
                "readable_report",
                "",
            )
        )

    else:

        print("Report unavailable")


if __name__ == "__main__":

    main()