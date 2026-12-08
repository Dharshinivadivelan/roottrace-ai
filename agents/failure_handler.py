from dataclasses import dataclass
from enum import Enum
from time import sleep
from math import isfinite

from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentExecutionStatus,
    InvestigationStatus,
)

from agents.investigation_state import InvestigationState


class FailureCategory(str, Enum):

    TRANSIENT = "TRANSIENT"

    VALIDATION = "VALIDATION"

    CONFIGURATION = "CONFIGURATION"

    EXECUTION = "EXECUTION"

    UNKNOWN = "UNKNOWN"


class FailureAction(str, Enum):

    CONTINUE = "CONTINUE"

    RETRY = "RETRY"

    CONTINUE_PARTIAL = "CONTINUE_PARTIAL"

    STOP = "STOP"


# -------------------------------------------------
# Retry policy
# -------------------------------------------------

@dataclass(frozen=True)
class RetryPolicy:

    max_retries: int = 2

    initial_delay_seconds: float = 0.25

    backoff_multiplier: float = 2.0

    max_delay_seconds: float = 2.0

    def __post_init__(self):

        if (
            type(self.max_retries) is not int
            or not 0 <= self.max_retries <= 5
        ):

            raise ValueError(
                "Maximum retries must be between 0 and 5"
            )

        values = [
            self.initial_delay_seconds,
            self.backoff_multiplier,
            self.max_delay_seconds,
        ]

        if not all(isfinite(value) for value in values):

            raise ValueError(
                "Retry policy values must be finite"
            )

        if self.initial_delay_seconds < 0:

            raise ValueError(
                "Initial delay cannot be negative"
            )

        if self.backoff_multiplier < 1:

            raise ValueError(
                "Backoff multiplier must be at least 1"
            )

        if self.max_delay_seconds < 0:

            raise ValueError(
                "Maximum delay cannot be negative"
            )

    def get_delay(
        self,
        retry_number: int,
    ) -> float:

        if retry_number < 1:

            raise ValueError(
                "Retry number must be at least 1"
            )

        delay = (
            self.initial_delay_seconds
            * self.backoff_multiplier
            ** (retry_number - 1)
        )

        return min(
            delay,
            self.max_delay_seconds,
        )


# -------------------------------------------------
# Agent failure handler
# -------------------------------------------------

class AgentFailureHandler:

    def __init__(
        self,
        retry_policy: RetryPolicy | None = None,
    ):

        self.retry_policy = (
            retry_policy or RetryPolicy()
        )

    # -------------------------------------------------
    # Classify sanitized agent errors
    # -------------------------------------------------

    def classify_failure(
        self,
        error: str | None,
    ) -> FailureCategory:

        if not error:

            return FailureCategory.UNKNOWN

        error_type = error.split(":", 1)[0].strip()

        if error_type in {
            "TimeoutError",
            "ConnectionError",
            "ConnectionResetError",
            "ConnectionAbortedError",
            "ConnectionRefusedError",
        }:

            return FailureCategory.TRANSIENT

        if error_type in {
            "ValueError",
            "TypeError",
            "ValidationError",
        }:

            return FailureCategory.VALIDATION

        if error_type in {
            "LLMConfigurationError",
            "ModuleNotFoundError",
            "ImportError",
        }:

            return FailureCategory.CONFIGURATION

        if error_type in {
            "RuntimeError",
            "KeyError",
            "AttributeError",
            "IndexError",
            "AssertionError",
        }:

            return FailureCategory.EXECUTION

        return FailureCategory.UNKNOWN

    # -------------------------------------------------
    # Determine retry eligibility
    # -------------------------------------------------

    def should_retry(
        self,
        category: FailureCategory,
        retries_completed: int,
    ) -> bool:

        return (
            category == FailureCategory.TRANSIENT
            and retries_completed
            < self.retry_policy.max_retries
        )

    # -------------------------------------------------
    # Determine next action
    # -------------------------------------------------

    def determine_action(
        self,
        status: AgentExecutionStatus,
        category: FailureCategory,
        critical: bool,
        retries_completed: int,
    ) -> FailureAction:

        if status == AgentExecutionStatus.SUCCESS:

            return FailureAction.CONTINUE

        if status == AgentExecutionStatus.SKIPPED:

            if critical:

                return FailureAction.STOP

            return FailureAction.CONTINUE_PARTIAL

        if self.should_retry(
            category,
            retries_completed,
        ):

            return FailureAction.RETRY

        if critical:

            return FailureAction.STOP

        return FailureAction.CONTINUE_PARTIAL

    # -------------------------------------------------
    # Execute agent with bounded retries
    # -------------------------------------------------

    def execute_with_recovery(
        self,
        agent: BaseAgent,
        state: InvestigationState,
        context: dict | None = None,
        critical: bool = True,
    ) -> dict:

        if not isinstance(agent, BaseAgent):

            raise TypeError(
                "Agent must inherit from BaseAgent"
            )

        if state.status not in {
            InvestigationStatus.PENDING,
            InvestigationStatus.RUNNING,
        }:

            raise RuntimeError(
                "Investigation is not active"
            )

        attempts = []

        retries_completed = 0

        failure_categories = []

        while True:

            response = agent.execute(
                state,
                context=context,
            )

            category = self.classify_failure(
                response.error
            )

            action = self.determine_action(
                status=response.status,
                category=category,
                critical=critical,
                retries_completed=retries_completed,
            )

            attempt_record = {
                "attempt": len(attempts) + 1,

                "status": response.status.value,

                "error": response.error,

                "duration_ms": response.duration_ms,

                "request_id": response.request_id,

                "response_id": response.response_id,

                "failure_category": (
                    category.value
                    if response.status
                    == AgentExecutionStatus.FAILED
                    else None
                ),

                "action": action.value,
            }

            attempts.append(attempt_record)

            if response.status == AgentExecutionStatus.FAILED:

                failure_categories.append(
                    category.value
                )

            # Retry transient failures only

            if action == FailureAction.RETRY:

                retries_completed += 1

                delay = self.retry_policy.get_delay(
                    retries_completed
                )

                attempt_record[
                    "retry_delay_seconds"
                ] = delay

                sleep(delay)

                continue

            # Critical agent failure

            if action == FailureAction.STOP:

                if response.status == AgentExecutionStatus.FAILED:

                    state.update_status(
                        InvestigationStatus.FAILED
                    )

                else:

                    state.add_missing_information(
                        f"Critical agent "
                        f"{agent.agent_name.value} "
                        "was skipped"
                    )

                    state.update_status(
                        InvestigationStatus.PARTIAL
                    )

            # Non-critical failure
            # Keep state active for remaining agents

            elif action == FailureAction.CONTINUE_PARTIAL:

                state.add_missing_information(
                    f"Agent {agent.agent_name.value} "
                    f"did not complete successfully"
                )

            recovered = (
                response.status
                == AgentExecutionStatus.SUCCESS
                and retries_completed > 0
            )

            return {
                "agent_name": agent.agent_name.value,

                "critical": critical,

                "final_status": response.status.value,

                "final_action": action.value,

                "total_attempts": len(attempts),

                "retries_completed": retries_completed,

                "recovered": recovered,

                "should_continue": action in {
                    FailureAction.CONTINUE,
                    FailureAction.CONTINUE_PARTIAL,
                },

                "partial_result": (
                    action
                    == FailureAction.CONTINUE_PARTIAL
                ),

                "failure_categories": failure_categories,

                "attempts": attempts,

                "final_response": response.model_dump(
                    mode="json"
                ),
            }