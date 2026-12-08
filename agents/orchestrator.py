from copy import deepcopy
from dataclasses import dataclass
from time import perf_counter

from agents import AGENT_SYSTEM_VERSION

from agents.agent_schema import (
    AgentName,
    AgentExecutionStatus,
    InvestigationStatus,
)

from agents.agent_protocol import AgentResponse

from agents.base_agent import BaseAgent

from agents.investigation_state import (
    InvestigationState,
    create_investigation_state,
)


@dataclass(frozen=True)
class AgentRegistration:

    agent: BaseAgent

    critical: bool = True


class InvestigationOrchestrator:

    def __init__(self):

        self._agents: list[AgentRegistration] = []

    def register_agent(
        self,
        agent: BaseAgent,
        critical: bool = True,
    ) -> None:

        if not isinstance(agent, BaseAgent):

            raise TypeError(
                "Agent must inherit from BaseAgent"
            )

        if any(
            registration.agent.agent_name
            == agent.agent_name
            for registration in self._agents
        ):

            raise ValueError(
                f"Agent already registered: "
                f"{agent.agent_name.value}"
            )

        self._agents.append(
            AgentRegistration(
                agent=agent,
                critical=critical,
            )
        )

    def unregister_agent(
        self,
        agent_name: AgentName,
    ) -> None:

        agent_name = AgentName(agent_name)

        for index, registration in enumerate(
            self._agents
        ):

            if (
                registration.agent.agent_name
                == agent_name
            ):

                self._agents.pop(index)

                return

        raise ValueError(
            f"Agent not registered: "
            f"{agent_name.value}"
        )

    def get_registered_agents(self) -> list[dict]:

        return [
            {
                "agent_name": (
                    registration.agent.agent_name.value
                ),
                "critical": registration.critical,
                "execution_order": index + 1,
            }
            for index, registration in enumerate(
                self._agents
            )
        ]

    def get_agent_count(self) -> int:

        return len(self._agents)

    def run(
        self,
        investigation_result: dict,
        context: dict | None = None,
        max_iterations: int = 3,
    ) -> dict:

        if not self._agents:

            raise RuntimeError(
                "No investigation agents registered"
            )

        if not isinstance(
            investigation_result,
            dict,
        ):

            raise TypeError(
                "Investigation result must be a dictionary"
            )

        if not investigation_result:

            raise ValueError(
                "Investigation result cannot be empty"
            )

        start_time = perf_counter()

        state = create_investigation_state(
            investigation_result=investigation_result,
            max_iterations=max_iterations,
        )

        state.update_status(
            InvestigationStatus.RUNNING
        )

        state.increment_iteration()

        responses: list[AgentResponse] = []

        critical_failure = False

        non_critical_failure = False

        execution_context = deepcopy(
            context or {}
        )

        for registration in self._agents:

            agent = registration.agent

            response = agent.execute(
                state=state,
                context=execution_context,
            )

            responses.append(response)

            if (
                response.status
                == AgentExecutionStatus.FAILED
            ):

                if registration.critical:

                    critical_failure = True

                    break

                non_critical_failure = True

            elif (
                response.status
                == AgentExecutionStatus.SKIPPED
            ):

                if registration.critical:

                    non_critical_failure = True

                    state.add_missing_information(
                        f"Critical agent skipped: "
                        f"{agent.agent_name.value}"
                    )

        if critical_failure:

            state.update_status(
                InvestigationStatus.FAILED
            )

        elif non_critical_failure:

            state.update_status(
                InvestigationStatus.PARTIAL
            )

        elif not any(
            response.status
            == AgentExecutionStatus.SUCCESS
            for response in responses
        ):

            state.update_status(
                InvestigationStatus.PARTIAL
            )

        else:

            state.update_status(
                InvestigationStatus.COMPLETED
            )

        processing_time_ms = round(
            (perf_counter() - start_time) * 1000,
            3,
        )

        return self.build_result(
            state=state,
            responses=responses,
            processing_time_ms=processing_time_ms,
        )

    def build_result(
        self,
        state: InvestigationState,
        responses: list[AgentResponse],
        processing_time_ms: float,
    ) -> dict:

        successful_agents = sum(
            response.status
            == AgentExecutionStatus.SUCCESS
            for response in responses
        )

        failed_agents = sum(
            response.status
            == AgentExecutionStatus.FAILED
            for response in responses
        )

        skipped_agents = sum(
            response.status
            == AgentExecutionStatus.SKIPPED
            for response in responses
        )

        return {
            "agent_system_version": (
                AGENT_SYSTEM_VERSION
            ),

            "investigation_id": (
                state.investigation_id
            ),

            "source_investigation_id": (
                state.source_investigation_id
            ),

            "status": state.status.value,

            "processing_time_ms": (
                processing_time_ms
            ),

            "execution_summary": {
                "registered_agents": (
                    self.get_agent_count()
                ),
                "executed_agents": len(responses),
                "successful_agents": successful_agents,
                "failed_agents": failed_agents,
                "skipped_agents": skipped_agents,
                "unexecuted_agents": (
                    self.get_agent_count()
                    - len(responses)
                ),
            },

            "registered_agents": (
                self.get_registered_agents()
            ),

            "summary": state.get_summary(),

            "agent_responses": [
                response.model_dump(mode="json")
                for response in responses
            ],

            "state": state.model_dump(
                mode="json"
            ),
        }