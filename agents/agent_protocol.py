from datetime import datetime
from typing import Any

from pydantic import Field, model_validator

from agents.agent_schema import (
    AgentSchema,
    AgentName,
    AgentExecutionStatus,
    current_utc_time,
    generate_id,
)


class AgentRequest(AgentSchema):

    request_id: str = Field(
        default_factory=generate_id,
        min_length=1,
    )

    investigation_id: str = Field(
        min_length=1
    )

    agent_name: AgentName

    iteration: int = Field(
        default=0,
        ge=0,
    )

    context: dict[str, Any] = Field(
        default_factory=dict
    )

    created_at: datetime = Field(
        default_factory=current_utc_time
    )


class AgentResponse(AgentSchema):

    response_id: str = Field(
        default_factory=generate_id,
        min_length=1,
    )

    request_id: str = Field(min_length=1)

    investigation_id: str = Field(
        min_length=1
    )

    agent_name: AgentName

    status: AgentExecutionStatus

    message: str = ""

    output: dict[str, Any] = Field(
        default_factory=dict
    )

    error: str | None = None

    duration_ms: float = Field(
        default=0,
        ge=0,
    )

    created_at: datetime = Field(
        default_factory=current_utc_time
    )

    @model_validator(mode="after")
    def validate_execution_status(self):

        if (
            self.status
            == AgentExecutionStatus.FAILED
            and not self.error
        ):

            raise ValueError(
                "Failed response must contain an error"
            )

        if (
            self.status
            != AgentExecutionStatus.FAILED
            and self.error is not None
        ):

            raise ValueError(
                "Only failed responses can contain errors"
            )

        return self

    @property
    def is_successful(self) -> bool:

        return (
            self.status
            == AgentExecutionStatus.SUCCESS
        )


def create_success_response(
    request: AgentRequest,
    output: dict | None = None,
    message: str = "Agent executed successfully",
    duration_ms: float = 0,
) -> AgentResponse:

    return AgentResponse(
        request_id=request.request_id,
        investigation_id=request.investigation_id,
        agent_name=request.agent_name,
        status=AgentExecutionStatus.SUCCESS,
        message=message,
        output=output if output is not None else {},
        duration_ms=duration_ms,
    )


def create_failure_response(
    request: AgentRequest,
    error: str,
    duration_ms: float = 0,
) -> AgentResponse:

    return AgentResponse(
        request_id=request.request_id,
        investigation_id=request.investigation_id,
        agent_name=request.agent_name,
        status=AgentExecutionStatus.FAILED,
        message="Agent execution failed",
        error=error,
        duration_ms=duration_ms,
    )


def create_skipped_response(
    request: AgentRequest,
    reason: str,
    duration_ms: float = 0,
) -> AgentResponse:

    return AgentResponse(
        request_id=request.request_id,
        investigation_id=request.investigation_id,
        agent_name=request.agent_name,
        status=AgentExecutionStatus.SKIPPED,
        message=reason,
        duration_ms=duration_ms,
    )