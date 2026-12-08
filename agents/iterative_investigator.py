from time import perf_counter

from agents.agent_schema import (
    InvestigationStatus,
    AgentExecutionStatus,
)

from agents.investigation_state import (
    create_investigation_state,
)

from agents.evidence_agent import (
    EvidenceCollectionAgent,
)

from agents.hypothesis_agent import (
    HypothesisGenerationAgent,
)

from agents.verification_agent import (
    HypothesisVerificationAgent,
)

from agents.contradiction_agent import (
    ContradictionDetectionAgent,
)

from agents.iteration_controller import (
    InvestigationIterationController,
)

from agents.llm_provider import BaseLLMProvider


class IterativeInvestigationEngine:

    def __init__(
        self,
        provider: BaseLLMProvider | None = None,
    ):

        self.agents = [
            EvidenceCollectionAgent(),

            HypothesisGenerationAgent(
                provider=provider
            ),

            HypothesisVerificationAgent(),

            ContradictionDetectionAgent(),
        ]

    # -------------------------------------------------
    # Run iterative investigation
    # -------------------------------------------------

    def run(
        self,
        investigation_result: dict,
        max_iterations: int = 3,
    ) -> dict:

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

        controller = (
            InvestigationIterationController()
        )

        iteration_history = []

        stop_reason = None

        # ---------------------------------------------
        # Controlled investigation loop
        # ---------------------------------------------

        while state.can_continue():

            state.increment_iteration()

            iteration_record = {
                "iteration": state.iteration_count,
                "agent_responses": [],
                "evaluation": None,
            }

            critical_failure = False

            for agent in self.agents:

                response = agent.execute(
                    state,
                    context={
                        "iteration": state.iteration_count,
                        "max_iterations": state.max_iterations,
                    },
                )

                iteration_record[
                    "agent_responses"
                ].append(
                    response.model_dump(mode="json")
                )

                if response.status != (
                    AgentExecutionStatus.SUCCESS
                ):

                    critical_failure = True

                    stop_reason = (
                        "CRITICAL_AGENT_FAILURE"
                    )

                    state.update_status(
                        InvestigationStatus.FAILED
                    )

                    break

            if critical_failure:

                iteration_history.append(
                    iteration_record
                )

                break

            # -----------------------------------------
            # Evaluate investigation progress
            # -----------------------------------------

            evaluation = controller.evaluate(
                state
            )

            iteration_record["evaluation"] = (
                evaluation
            )

            iteration_history.append(
                iteration_record
            )

            if not evaluation["should_continue"]:

                stop_reason = evaluation[
                    "stop_reason"
                ]

                break

        # ---------------------------------------------
        # Determine final investigation status
        # ---------------------------------------------

        unresolved = (
            controller.get_unresolved_hypotheses(
                state
            )
        )

        if state.status != InvestigationStatus.FAILED:

            if unresolved or state.missing_information:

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

        return {
            "investigation_id": (
                state.investigation_id
            ),

            "source_investigation_id": (
                state.source_investigation_id
            ),

            "status": state.status.value,

            "processing_time_ms": processing_time_ms,

            "iterations_completed": (
                state.iteration_count
            ),

            "max_iterations": state.max_iterations,

            "stop_reason": stop_reason,

            "unresolved_hypotheses": len(
                unresolved
            ),

            "summary": state.get_summary(),

            "iteration_history": iteration_history,

            "state": state.model_dump(mode="json"),
        }