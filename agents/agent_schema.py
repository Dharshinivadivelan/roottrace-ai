from datetime import datetime, timezone
from enum import Enum
from uuid import uuid4

from pydantic import BaseModel, ConfigDict, Field


def current_utc_time() -> datetime:
    return datetime.now(timezone.utc)


def generate_id() -> str:
    return uuid4().hex


class AgentName(str, Enum):

    COORDINATOR = "coordinator_agent"
    EVIDENCE = "evidence_agent"
    HYPOTHESIS = "hypothesis_agent"
    VERIFICATION = "verification_agent"
    CONTRADICTION = "contradiction_agent"
    REMEDIATION = "remediation_agent"
    REPORT = "report_agent"


class InvestigationStatus(str, Enum):

    PENDING = "PENDING"
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"


class EvidenceType(str, Enum):

    LOG = "LOG"
    TRACE = "TRACE"
    GRAPH = "GRAPH"
    FAILURE_PROPAGATION = "FAILURE_PROPAGATION"
    ROOT_CAUSE = "ROOT_CAUSE"
    ML_ANOMALY = "ML_ANOMALY"


class HypothesisStatus(str, Enum):

    PROPOSED = "PROPOSED"
    SUPPORTED = "SUPPORTED"
    CONTRADICTED = "CONTRADICTED"
    INSUFFICIENT_EVIDENCE = "INSUFFICIENT_EVIDENCE"


class AgentExecutionStatus(str, Enum):

    SUCCESS = "SUCCESS"
    FAILED = "FAILED"
    SKIPPED = "SKIPPED"


class AgentSchema(BaseModel):

    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True,
        allow_inf_nan=False,
    )


class Evidence(AgentSchema):

    evidence_id: str = Field(
        default_factory=generate_id,
        min_length=1,
    )

    evidence_type: EvidenceType

    source: str = Field(min_length=1)

    description: str = Field(min_length=1)

    service: str | None = None

    trace_id: str | None = None

    details: dict = Field(default_factory=dict)

    created_at: datetime = Field(
        default_factory=current_utc_time
    )


class Hypothesis(AgentSchema):

    hypothesis_id: str = Field(
        default_factory=generate_id,
        min_length=1,
    )

    title: str = Field(min_length=1)

    description: str = Field(min_length=1)

    suspected_service: str | None = None

    status: HypothesisStatus = (
        HypothesisStatus.PROPOSED
    )

    supporting_evidence_ids: list[str] = Field(
        default_factory=list
    )

    opposing_evidence_ids: list[str] = Field(
        default_factory=list
    )

    missing_evidence: list[str] = Field(
        default_factory=list
    )

    reasoning: str = ""

    created_at: datetime = Field(
        default_factory=current_utc_time
    )


class Contradiction(AgentSchema):

    contradiction_id: str = Field(
        default_factory=generate_id
    )

    hypothesis_id: str

    description: str = Field(min_length=1)

    evidence_ids: list[str] = Field(
        default_factory=list
    )


class RemediationRecommendation(AgentSchema):

    recommendation_id: str = Field(
        default_factory=generate_id
    )

    hypothesis_id: str | None = None

    title: str = Field(min_length=1)

    description: str = Field(min_length=1)

    priority: int = Field(
        default=3,
        ge=1,
        le=5,
    )

    evidence_ids: list[str] = Field(
        default_factory=list
    )

    requires_human_approval: bool = True


class AgentExecutionRecord(AgentSchema):

    execution_id: str = Field(
        default_factory=generate_id
    )

    agent_name: AgentName

    iteration: int = Field(
        default=0,
        ge=0,
    )

    request_id: str | None = None

    response_id: str | None = None

    status: AgentExecutionStatus

    started_at: datetime

    completed_at: datetime

    duration_ms: float = Field(
        ge=0
    )

    message: str = ""

    error: str | None = None