from typing import Any

from fastapi import (
    APIRouter,
    HTTPException,
    UploadFile,
    File,
    Query,
)

from pydantic import BaseModel, ConfigDict, Field

from starlette.concurrency import run_in_threadpool

from agents import AGENT_SYSTEM_VERSION

from agents.agent_schema import AgentName

from agents.integrated_investigator import (
    IntegratedInvestigationEngine,
)

from agents.llm_provider import (
    create_llm_provider,
    LLMProviderError,
)

from agents.failure_handler import RetryPolicy

from simulator.scenario_registry import (
    SCENARIO_REGISTRY,
)

from simulator.dataset_generator import (
    generate_mixed_dataset,
)

from ingestion.ingestion_engine import (
    ingest_logs,
    MAX_BATCH_SIZE,
)

from ingestion.file_parser import (
    parse_log_file,
    FileValidationError,
    MAX_FILE_SIZE,
)


router = APIRouter(
    prefix="/agents",
    tags=["AI Investigation Agents"],
)


# -------------------------------------------------
# Request schema
# -------------------------------------------------

class AgentInvestigationRequest(BaseModel):

    model_config = ConfigDict(
        extra="forbid"
    )

    logs: list[Any] = Field(
        max_length=MAX_BATCH_SIZE
    )

    max_iterations: int = Field(
        default=3,
        ge=1,
        le=10,
        strict=True,
    )


# -------------------------------------------------
# Create investigation engine
# -------------------------------------------------

def create_engine():

    return IntegratedInvestigationEngine(
        provider=create_llm_provider(),

        retry_policy=RetryPolicy(
            max_retries=2
        ),
    )


# -------------------------------------------------
# Safe investigation execution
# -------------------------------------------------

def run_investigation(
    logs: list[dict],
    max_iterations: int,
) -> dict:

    try:

        engine = create_engine()

        return engine.investigate(
            logs=logs,

            max_iterations=max_iterations,
        )

    except LLMProviderError:

        raise HTTPException(
            status_code=503,

            detail="AI provider configuration or availability error",
        )

    except Exception:

        raise HTTPException(
            status_code=500,

            detail="Intelligent investigation could not be completed",
        )


# -------------------------------------------------
# External log investigation helper
# -------------------------------------------------

def investigate_external_agent_logs(
    raw_logs: list,
    max_iterations: int,
) -> dict:

    ingestion_result = ingest_logs(
        raw_logs
    )

    valid_logs = ingestion_result[
        "valid_logs"
    ]

    ingestion_summary = ingestion_result[
        "summary"
    ]

    response = {
        "source": "external_logs",

        "ingestion": {
            "ingestion_id": ingestion_result[
                "ingestion_id"
            ],

            "summary": ingestion_summary,

            "rejected_logs": ingestion_result[
                "rejected_logs"
            ],
        },

        "investigation": None,
    }

    if not raw_logs:

        response["status"] = "NO_DATA"

        return response

    if not valid_logs:

        response["status"] = "INGESTION_FAILED"

        return response

    investigation = run_investigation(
        logs=valid_logs,

        max_iterations=max_iterations,
    )

    response["investigation"] = investigation

    if investigation["status"] == "FAILED":

        response["status"] = "INVESTIGATION_FAILED"

    elif (
        ingestion_summary["rejected_logs"] > 0

        or investigation["status"] == "PARTIAL"
    ):

        response["status"] = "PARTIAL_SUCCESS"

    else:

        response["status"] = "SUCCESS"

    return response


# -------------------------------------------------
# GET: Agent system status
# -------------------------------------------------

@router.get("/status")
def get_agent_system_status():

    try:

        provider = create_llm_provider()

        provider_information = (
            provider.get_information()
        )

    except LLMProviderError:

        provider_information = {
            "available": False,

            "mode": "configuration_error",
        }

    return {
        "system": "RootTrace AI Agent System",

        "version": AGENT_SYSTEM_VERSION,

        "status": "AVAILABLE",

        "registered_agents": [
            agent.value

            for agent in AgentName
        ],

        "active_pipeline": [
            AgentName.EVIDENCE.value,

            AgentName.HYPOTHESIS.value,

            AgentName.VERIFICATION.value,

            AgentName.CONTRADICTION.value,

            AgentName.REMEDIATION.value,

            AgentName.REPORT.value,
        ],

        "llm_provider": provider_information,

        "configuration": {
            "default_max_iterations": 3,

            "maximum_iterations": 10,

            "maximum_agent_retries": 2,

            "maximum_log_batch_size": MAX_BATCH_SIZE,

            "maximum_file_size_bytes": MAX_FILE_SIZE,
        },

        "capabilities": {
            "evidence_collection": True,

            "hypothesis_generation": True,

            "hypothesis_verification": True,

            "contradiction_detection": True,

            "iterative_investigation": True,

            "failure_recovery": True,

            "remediation_recommendations": True,

            "report_generation": True,

            "execution_history": True,

            "structural_reliability_checks": True,

            "automatic_remediation": False,
        },
    }


# -------------------------------------------------
# GET: Simulated incident investigation
# -------------------------------------------------

@router.get("/investigate/{scenario_name}")
def investigate_agent_scenario(
    scenario_name: str,

    noise_count: int = Query(
        default=20,
        ge=0,
        le=1000,
    ),

    max_iterations: int = Query(
        default=3,
        ge=1,
        le=10,
    ),
):

    if scenario_name not in SCENARIO_REGISTRY:

        raise HTTPException(
            status_code=404,

            detail="Unknown incident scenario",
        )

    logs = generate_mixed_dataset(
        scenario_name,

        noise_count,
    )

    investigation = run_investigation(
        logs=logs,

        max_iterations=max_iterations,
    )

    return {
        "source": "simulated_incident",

        "scenario": scenario_name,

        "background_logs": noise_count,

        "total_logs": len(logs),

        "status": investigation["status"],

        "investigation": investigation,
    }


# -------------------------------------------------
# POST: External log investigation
# -------------------------------------------------

@router.post("/investigate/logs")
def investigate_agent_logs(
    request: AgentInvestigationRequest,
):

    return investigate_external_agent_logs(
        raw_logs=request.logs,

        max_iterations=request.max_iterations,
    )


# -------------------------------------------------
# POST: JSON file investigation
# -------------------------------------------------

@router.post("/investigate/file")
async def investigate_agent_file(

    file: UploadFile = File(...),

    max_iterations: int = Query(
        default=3,
        ge=1,
        le=10,
    ),
):

    try:

        filename = file.filename or ""

        if not filename.lower().endswith(".json"):

            raise HTTPException(
                status_code=415,

                detail="Only JSON files are supported",
            )

        content = await file.read(
            MAX_FILE_SIZE + 1
        )

        if len(content) > MAX_FILE_SIZE:

            raise HTTPException(
                status_code=413,

                detail="File exceeds maximum allowed size",
            )

        try:

            raw_logs = await run_in_threadpool(
                parse_log_file,

                filename,

                content,
            )

        except FileValidationError:

            raise HTTPException(
                status_code=400,

                detail="Invalid JSON log file",
            )

        response = await run_in_threadpool(
            investigate_external_agent_logs,

            raw_logs,

            max_iterations,
        )

        response["source"] = "uploaded_file"

        response["file"] = {
            "filename": filename,

            "size_bytes": len(content),

            "total_logs": len(raw_logs),

            "format": "json",
        }

        return response

    finally:

        await file.close()