from fastapi import FastAPI, HTTPException
from simulator.scenario_registry import (
    SCENARIO_REGISTRY,
    execute_scenario
)

app = FastAPI(title="RootTrace AI")


@app.get("/")
def home():
    return {
        "project": "RootTrace AI",
        "status": "running",
        "version": "0.1.0"
    }


@app.get("/simulate/{scenario_name}")
def simulate_incident(scenario_name: str):

    if scenario_name not in SCENARIO_REGISTRY:
        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}"
        )

    logs = execute_scenario(scenario_name)

    return {
        "incident_type": scenario_name,
        "total_logs": len(logs),
        "logs": logs
    }

@app.get("/scenarios")
def list_scenarios():
    return {
        "total_scenarios": len(SCENARIO_REGISTRY),
        "scenarios": list(SCENARIO_REGISTRY.keys())
}