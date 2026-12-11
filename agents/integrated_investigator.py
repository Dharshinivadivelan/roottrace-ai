from time import perf_counter

from agents import AGENT_SYSTEM_VERSION

from agents.agent_schema import (
    InvestigationStatus,
    HypothesisStatus,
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

from agents.remediation_agent import (
    RemediationAgent,
)

from agents.report_agent import (
    ReportGenerationAgent,
)

from agents.iteration_controller import (
    InvestigationIterationController,
)

from agents.failure_handler import (
    AgentFailureHandler,
    RetryPolicy,
)

from agents.execution_history import (
    ExecutionHistoryAnalyzer,
)

from agents.agent_evaluator import (
    AgentEvaluator,
)

from investigation.investigation_engine import (
    investigate_incident,
)


class IntegratedInvestigationEngine:

    def __init__(
        self,
        provider=None,
        retry_policy: RetryPolicy | None = None,
    ):

        self.failure_handler = AgentFailureHandler(
            retry_policy=retry_policy
        )

        # Agent factories ensure fresh agents
        # for every investigation.

        self.core_agent_factories = [
            (EvidenceCollectionAgent, True),

            (
                lambda: HypothesisGenerationAgent(
                    provider=provider
                ),
                True,
            ),

            (HypothesisVerificationAgent, True),

            (ContradictionDetectionAgent, True),
        ]

        self.final_agent_factories = [
            (RemediationAgent, False),

            (ReportGenerationAgent, False),
        ]

    # -------------------------------------------------
    # Execute complete investigation
    # -------------------------------------------------

    def investigate(
        self,
        logs: list[dict],
        max_iterations: int = 3,
    ) -> dict:

        if not isinstance(logs, list):

            raise TypeError(
                "Logs must be a list"
            )

        if not all(
            isinstance(log, dict)
            for log in logs
        ):

            raise TypeError(
                "Every log must be a dictionary"
            )

        if (
            type(max_iterations) is not int
            or not 1 <= max_iterations <= 10
        ):

            raise ValueError(
                "Maximum iterations must be between 1 and 10"
            )

        started_at = perf_counter()

        # Execute existing investigation engine

        investigation_result = investigate_incident(
            logs
        )
        investigation_result["logs"] = logs

        # Execute multi-agent investigation

        result = self.investigate_result(
            investigation_result=investigation_result,
            max_iterations=max_iterations,
        )

        result["total_processing_time_ms"] = round(
            (perf_counter() - started_at) * 1000,
            3,
        )

        return result

    # -------------------------------------------------
    # Investigate existing analysis results
    # -------------------------------------------------

    def investigate_result(
        self,
        investigation_result: dict,
        max_iterations: int = 3,
    ) -> dict:

        if not isinstance(investigation_result, dict):

            raise TypeError(
                "Investigation result must be a dictionary"
            )

        if not investigation_result:

            raise ValueError(
                "Investigation result cannot be empty"
            )

        if (
            type(max_iterations) is not int
            or not 1 <= max_iterations <= 10
        ):

            raise ValueError(
                "Maximum iterations must be between 1 and 10"
            )

        started_at = perf_counter()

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

        core_agents = [
            (factory(), critical)
            for factory, critical
            in self.core_agent_factories
        ]

        iteration_history = []

        recovery_history = []

        finalization_history = []

        partial_result = False

        critical_failure = False

        stop_reason = None

        # ---------------------------------------------
        # Iterative investigation
        # ---------------------------------------------

        while state.can_continue():

            state.increment_iteration()

            iteration_record = {
                "iteration": state.iteration_count,

                "agent_results": [],

                "evaluation": None,
            }

            for agent, critical in core_agents:

                result = (
                    self.failure_handler
                    .execute_with_recovery(
                        agent=agent,

                        state=state,

                        context={
                            "iteration": (
                                state.iteration_count
                            ),

                            "max_iterations": (
                                state.max_iterations
                            ),
                        },

                        critical=critical,
                    )
                )

                iteration_record[
                    "agent_results"
                ].append(result)

                recovery_history.append(result)

                if result["partial_result"]:

                    partial_result = True

                if not result["should_continue"]:

                    critical_failure = (
                        result["final_status"] == "FAILED"
                    )

                    partial_result = True

                    stop_reason = (
                        "CRITICAL_AGENT_FAILURE"
                        if critical_failure
                        else "CRITICAL_AGENT_SKIPPED"
                    )

                    break

            if stop_reason is not None:

                iteration_history.append(
                    iteration_record
                )

                break

            # Evaluate investigation progress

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

        if stop_reason is None:

            stop_reason = "ITERATION_LOOP_ENDED"

        # ---------------------------------------------
        # Finalization agents
        # ---------------------------------------------

        # Do not finalize the investigation status
        # before remediation and report generation.
        #
        # BaseAgent only executes for active states.

        if state.status == InvestigationStatus.RUNNING:

            for factory, critical in (
                self.final_agent_factories
            ):

                agent = factory()

                result = (
                    self.failure_handler
                    .execute_with_recovery(
                        agent=agent,

                        state=state,

                        context={
                            "phase": "finalization",

                            "stop_reason": stop_reason,
                        },

                        critical=critical,
                    )
                )

                finalization_history.append(
                    result
                )

                recovery_history.append(
                    result
                )

                if result["partial_result"]:

                    partial_result = True

                if not result["should_continue"]:

                    critical_failure = (
                        result["final_status"] == "FAILED"
                    )

                    partial_result = True

                    break

        # ---------------------------------------------
        # Determine final investigation status
        # ---------------------------------------------

        unresolved_hypotheses = [

            hypothesis

            for hypothesis in state.hypotheses

            if hypothesis.status in {
                HypothesisStatus.PROPOSED,

                HypothesisStatus.INSUFFICIENT_EVIDENCE,
            }
        ]

        unresolved_agent_failures = [

            result

            for result in recovery_history

            if result["final_status"] == "FAILED"
        ]

        recovered_agents = [

            result

            for result in recovery_history

            if result["recovered"]
        ]

        if (
            critical_failure
            or state.status == InvestigationStatus.FAILED
        ):

            final_status = InvestigationStatus.FAILED

        elif (
            partial_result

            or unresolved_hypotheses

            or state.missing_information

            or unresolved_agent_failures

            or state.final_report is None
        ):

            final_status = InvestigationStatus.PARTIAL

        else:

            final_status = InvestigationStatus.COMPLETED

        state.update_status(
            final_status
        )

        # ---------------------------------------------
        # Final execution history
        # ---------------------------------------------

        history_analyzer = ExecutionHistoryAnalyzer(
            state
        )

        execution_history = (
            history_analyzer.generate_report()
        )

        # ---------------------------------------------
        # Structural reliability checks
        # ---------------------------------------------

        evaluator = AgentEvaluator(
            state
        )

        reliability = {
            "evidence_grounding": (
                evaluator.evaluate_evidence_grounding()
            ),

            "reliability_indicators": (
                evaluator.evaluate_reliability_indicators()
            ),

            "recommendation_safety": (
                evaluator.evaluate_recommendations()
            ),
        }

        recovery_summary = {
            "total_agent_invocations": len(
                recovery_history
            ),

            "total_attempts": sum(
                item["total_attempts"]
                for item in recovery_history
            ),

            "total_retries": sum(
                item["retries_completed"]
                for item in recovery_history
            ),

            "recovered_invocations": len(
                recovered_agents
            ),

            "unresolved_agent_failures": len(
                unresolved_agent_failures
            ),
        }

        # ---------------------------------------------
        # Attach final metadata to report
        # ---------------------------------------------

        if state.final_report is not None:

            state.final_report[
                "final_investigation_status"
            ] = state.status.value

            state.final_report[
                "stop_reason"
            ] = stop_reason

            state.final_report[
                "execution_statistics"
            ] = execution_history["statistics"]

            state.final_report[
                "recovery_summary"
            ] = recovery_summary

            state.touch()

        # ---------------------------------------------
        # Complete investigation response
        # ---------------------------------------------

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

            "agent_processing_time_ms": round(
                (perf_counter() - started_at) * 1000,
                3,
            ),

            "iterations_completed": (
                state.iteration_count
            ),

            "max_iterations": state.max_iterations,

            "stop_reason": stop_reason,

            "summary": state.get_summary(),

            "investigation": investigation_result,

            "iteration_history": iteration_history,

            "finalization_history": finalization_history,

            "recovery_summary": recovery_summary,

            "execution_history": execution_history,

            "reliability": reliability,

            "unresolved_hypotheses": [
                item.model_dump(mode="json")
                for item in unresolved_hypotheses
            ],

            "evidence": [
                item.model_dump(mode="json")
                for item in state.evidence
            ],

            "hypotheses": [
                item.model_dump(mode="json")
                for item in state.hypotheses
            ],

            "contradictions": [
                item.model_dump(mode="json")
                for item in state.contradictions
            ],

            "recommendations": [
                item.model_dump(mode="json")
                for item in state.recommendations
            ],

            "missing_information": (
                list(state.missing_information)
            ),

            "errors": list(state.errors),

            "final_report": state.final_report,

            "state": state.model_dump(
                mode="json"
            ),
        }


# -----------------------------------------------------
# Public investigation function
# -----------------------------------------------------

def investigate_with_agents(
    logs: list[dict],
    max_iterations: int = 3,
    provider=None,
) -> dict:

    engine = IntegratedInvestigationEngine(
        provider=provider
    )

    return engine.investigate(
        logs=logs,
        max_iterations=max_iterations,
    )