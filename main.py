from typing import Any
import os

from fastapi import (
    FastAPI,
    HTTPException,
    Query,
    UploadFile,
    File,
)

from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

# Agent modules
from agents.agent_api import router as agent_router

# Security middleware
from security.api_security import APISecurityMiddleware

# Simulator modules
from simulator.scenario_registry import (
    SCENARIO_REGISTRY,
    execute_scenario,
)

from simulator.dataset_generator import generate_mixed_dataset

# Investigation modules
from investigation.trace_analyzer import analyze_traces
from investigation.investigation_engine import investigate_incident

# Ingestion modules
from ingestion.ingestion_engine import (
    MAX_BATCH_SIZE,
    ingest_logs,
)

from ingestion.external_investigator import investigate_external_logs

from ingestion.file_parser import (
    parse_log_file,
    FileValidationError,
    MAX_FILE_SIZE,
    validate_file_extension,
)

# Machine learning modules
from ml.model_manager import (
    get_model_information,
    ModelUnavailableError,
)

from ml.anomaly_analyzer import analyze_log_anomalies


# Request schemas

class ExternalInvestigationRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    logs: list[Any] = Field(
        max_length=MAX_BATCH_SIZE,
        description="External structured logs to investigate",
    )


class AnomalyDetectionRequest(BaseModel):

    model_config = ConfigDict(extra="forbid")

    logs: list[Any] = Field(
        max_length=MAX_BATCH_SIZE,
        description="Application logs for ML anomaly detection",
    )


# Initialize FastAPI application

app = FastAPI(
    title="RootTrace AI",
    description=(
        "Intelligent incident investigation, "
        "root cause analysis and multi-agent reasoning platform."
    ),
    version="0.1.0",
)


# API security middleware

app.add_middleware(
    APISecurityMiddleware,
)


# Frontend CORS configuration

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]


# CORS must wrap the security middleware so that
# security rejection responses also receive CORS headers.

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Accept"],
    expose_headers=["Retry-After"],
)


# Register multi-agent investigation endpoints

app.include_router(agent_router)


# Home endpoint

@app.get("/")
def home():

    return {
        "project": "RootTrace AI",
        "status": "running",
        "version": "0.1.0",
    }


# Incident simulation

@app.get("/simulate/{scenario_name}")
def simulate_incident(scenario_name: str):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}",
        )

    logs = execute_scenario(scenario_name)

    return {
        "incident_type": scenario_name,
        "total_logs": len(logs),
        "logs": logs,
    }


# Available scenarios

@app.get("/scenarios")
def list_scenarios():

    return {
        "total_scenarios": len(SCENARIO_REGISTRY),
        "scenarios": list(SCENARIO_REGISTRY.keys()),
    }


# Mixed dataset generation

@app.get("/dataset/{scenario_name}")
def get_mixed_dataset(
    scenario_name: str,
    noise_count: int = Query(
        default=20,
        ge=0,
        le=1000,
    ),
):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}",
        )

    logs = generate_mixed_dataset(
        scenario_name=scenario_name,
        noise_count=noise_count,
    )

    return {
        "scenario": scenario_name,
        "total_logs": len(logs),
        "incident_logs": len(logs) - noise_count,
        "background_logs": noise_count,
        "logs": logs,
    }


# Trace analysis

@app.get("/analyze/{scenario_name}")
def analyze_incident(
    scenario_name: str,
    noise_count: int = Query(
        default=20,
        ge=0,
        le=1000,
    ),
):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}",
        )

    logs = generate_mixed_dataset(
        scenario_name=scenario_name,
        noise_count=noise_count,
    )

    analysis = analyze_traces(logs)

    return {
        "scenario": scenario_name,
        "analysis": analysis,
    }


# Unified incident investigation

@app.get("/investigate/{scenario_name}")
def run_investigation(
    scenario_name: str,
    noise_count: int = Query(
        default=20,
        ge=0,
        le=1000,
    ),
):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,
            detail=f"Invalid scenario: {scenario_name}",
        )

    logs = generate_mixed_dataset(
        scenario_name=scenario_name,
        noise_count=noise_count,
    )

    investigation = investigate_incident(logs)

    return {
        "scenario": scenario_name,
        "background_logs": noise_count,
        "investigation": investigation,
    }


# External log investigation

@app.post(
    "/investigate/logs",
    tags=["External Investigation"],
    summary="Investigate external application logs",
)
def investigate_uploaded_logs(
    request: ExternalInvestigationRequest,
):

    result = investigate_external_logs(request.logs)

    return result


# File upload investigation

@app.post(
    "/investigate/file",
    tags=["External Investigation"],
    summary="Upload and investigate a JSON log file",
)
def investigate_uploaded_file(
    file: UploadFile = File(...),
):

    try:

        filename = file.filename or ""

        validate_file_extension(filename)

        content = file.file.read(MAX_FILE_SIZE + 1)

        logs = parse_log_file(
            filename=filename,
            content=content,
        )

        result = investigate_external_logs(logs)

        result["source"] = "uploaded_file"

        result["file"] = {
            "filename": filename,
            "size_bytes": len(content),
            "total_logs": len(logs),
            "format": "json",
        }

        return result

    except FileValidationError as error:

        status_codes = {
            "UNSUPPORTED_FILE_FORMAT": 415,
            "FILE_TOO_LARGE": 413,
            "EMPTY_FILE": 400,
            "INVALID_ENCODING": 400,
            "INVALID_JSON": 400,
            "MISSING_LOGS_FIELD": 422,
            "INVALID_JSON_STRUCTURE": 422,
            "INVALID_LOGS_TYPE": 422,
            "BATCH_LIMIT_EXCEEDED": 422,
        }

        raise HTTPException(
            status_code=status_codes.get(
                error.error_code,
                400,
            ),
            detail={
                "error_code": error.error_code,
                "message": str(error),
            },
        ) from error

    finally:

        file.file.close()


# Machine learning model information

@app.get(
    "/ml/model",
    tags=["Machine Learning"],
    summary="Get trained anomaly detection model information",
)
def get_ml_model():

    try:

        return get_model_information()

    except ModelUnavailableError as error:

        raise HTTPException(
            status_code=503,
            detail=str(error),
        ) from error


# Standalone ML anomaly detection

@app.post(
    "/ml/analyze",
    tags=["Machine Learning"],
    summary="Detect anomalies in application logs",
)
def analyze_external_anomalies(
    request: AnomalyDetectionRequest,
):

    ingestion_result = ingest_logs(request.logs)

    valid_logs = ingestion_result["valid_logs"]

    anomaly_result = analyze_log_anomalies(
        valid_logs
    )

    return {
        "source": "external_logs",
        "ingestion_summary": ingestion_result["summary"],
        "rejected_logs": ingestion_result["rejected_logs"],
        "anomaly_detection": anomaly_result,
    }