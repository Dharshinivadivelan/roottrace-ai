from abc import ABC, abstractmethod
from copy import deepcopy
from time import perf_counter

from agents.agent_schema import (
    AgentName,
    AgentExecutionRecord,
    InvestigationStatus,
    current_utc_time,
)

from agents.agent_protocol import (
    AgentRequest,
    AgentResponse,
    create_success_response,
    create_failure_response,
    create_skipped_response,
)

from agents.investigation_state import InvestigationState


class BaseAgent(ABC):

    # -------------------------------------------------
    # Agent initialization
    # -------------------------------------------------

    def __init__(
        self,
        agent_name: AgentName,
    ):

        self.agent_name = AgentName(agent_name)

    # -------------------------------------------------
    # Abstract processing method
    # -------------------------------------------------

    @abstractmethod
    def process(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> dict:

        raise NotImplementedError

    # -------------------------------------------------
    # Check execution eligibility
    # -------------------------------------------------

    def should_execute(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> bool:

        return state.status in {
            InvestigationStatus.PENDING,
            InvestigationStatus.RUNNING,
        }

    # -------------------------------------------------
    # Execute agent
    # -------------------------------------------------

    def execute(
        self,
        state: InvestigationState,
        context: dict | None = None,
    ) -> AgentResponse:

        request = AgentRequest(
            investigation_id=state.investigation_id,

            agent_name=self.agent_name,

            iteration=state.iteration_count,

            context=deepcopy(context or {}),
        )

        started_at = current_utc_time()

        start_time = perf_counter()

        try:

            # Isolate state modifications

            working_state = state.model_copy(
                deep=True
            )

            # Check whether execution is allowed

            if not self.should_execute(
                working_state,
                request,
            ):

                duration_ms = round(
                    (perf_counter() - start_time) * 1000,
                    3,
                )

                response = create_skipped_response(
                    request=request,

                    reason=(
                        "Agent execution conditions not met"
                    ),

                    duration_ms=duration_ms,
                )

            else:

                # Execute agent processing

                output = self.process(
                    working_state,
                    request,
                )

                # Validate agent output

                if not isinstance(output, dict):

                    raise TypeError(
                        "Agent output must be a dictionary"
                    )

                # Validate modified investigation state

                validated_state = (
                    InvestigationState.model_validate(
                        working_state.model_dump()
                    )
                )

                # Protect investigation identity

                if (
                    validated_state.investigation_id
                    != state.investigation_id
                ):

                    raise ValueError(
                        "Agent cannot change investigation ID"
                    )

                # Protect source investigation identity

                if (
                    validated_state.source_investigation_id
                    != state.source_investigation_id
                ):

                    raise ValueError(
                        "Agent cannot change source "
                        "investigation ID"
                    )

                duration_ms = round(
                    (perf_counter() - start_time) * 1000,
                    3,
                )

                # Generate successful response

                response = create_success_response(
                    request=request,

                    output=deepcopy(output),

                    duration_ms=duration_ms,
                )

                # Commit validated state modifications

                for field_name in (
                    InvestigationState.model_fields
                ):

                    setattr(
                        state,
                        field_name,
                        getattr(
                            validated_state,
                            field_name,
                        ),
                    )

        except Exception as error:

            duration_ms = round(
                (perf_counter() - start_time) * 1000,
                3,
            )

            # Sanitize error messages

            error_message = (
                f"{type(error).__name__}: "
                "Agent processing failed"
            )

            response = create_failure_response(
                request=request,

                error=error_message,

                duration_ms=duration_ms,
            )

            # Preserve original investigation state

            state.add_error(
                f"{self.agent_name.value}: "
                f"{error_message}"
            )

        # ---------------------------------------------
        # Record execution history
        # ---------------------------------------------

        completed_at = current_utc_time()

        execution_record = AgentExecutionRecord(
            agent_name=self.agent_name,

            iteration=request.iteration,

            request_id=request.request_id,

            response_id=response.response_id,

            status=response.status,

            started_at=started_at,

            completed_at=completed_at,

            duration_ms=response.duration_ms,

            message=response.message,

            error=response.error,
        )

        state.add_execution_record(
            execution_record
        )

        # Return the final agent response

        return response