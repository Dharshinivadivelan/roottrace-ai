from fastapi import FastAPI, HTTPException, Query

from simulator.scenario_registry import (
    SCENARIO_REGISTRY,
    execute_scenario
)
from simulator.dataset_generator import generate_mixed_dataset
from investigation.trace_analyzer import analyze_traces
from investigation.investigation_engine import investigate_incident
from typing import Any
from pydantic import BaseModel, ConfigDict, Field
from ingestion.ingestion_engine import MAX_BATCH_SIZE
from ingestion.external_investigator import investigate_external_logs


class ExternalInvestigationRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    logs: list[Any] = Field(
        max_length=MAX_BATCH_SIZE,
        description="External structured logs to investigate"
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


@app.get("/dataset/{scenario_name}")
def get_mixed_dataset(
    scenario_name: str,
    noise_count: int = Query(default=20, ge=0, le=1000)
):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}"
        )

    logs = generate_mixed_dataset(
        scenario_name=scenario_name,
        noise_count=noise_count
    )

    return {
        "scenario": scenario_name,
        "total_logs": len(logs),
        "incident_logs": len(logs) - noise_count,
        "background_logs": noise_count,
        "logs": logs
    }


@app.get("/analyze/{scenario_name}")
def analyze_incident(
    scenario_name: str,
    noise_count: int = Query(default=20, ge=0, le=1000)
):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}"
        )

    logs = generate_mixed_dataset(
        scenario_name=scenario_name,
        noise_count=noise_count
    )

    analysis = analyze_traces(logs)

    return {
        "scenario": scenario_name,
        "analysis": analysis
    }


@app.get("/investigate/{scenario_name}")
def run_investigation(
    scenario_name: str,
    noise_count: int = Query(default=20, ge=0, le=1000)
):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}"
        )

    logs = generate_mixed_dataset(
        scenario_name=scenario_name,
        noise_count=noise_count
    )

    investigation = investigate_incident(logs)

    return {
        "scenario": scenario_name,
        "background_logs": noise_count,
        "investigation": investigation
    }

@app.post(
    "/investigate/logs",
    tags=["External Investigation"],
    summary="Investigate external application logs"
)
def investigate_uploaded_logs(
    request: ExternalInvestigationRequest
):

    result = investigate_external_logs(request.logs)

    return result    