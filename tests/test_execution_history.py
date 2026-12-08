from collections import defaultdict
from statistics import mean

from agents.agent_schema import (
    AgentName,
    AgentExecutionStatus,
)

from agents.investigation_state import InvestigationState


class ExecutionHistoryAnalyzer:

    def __init__(
        self,
        state: InvestigationState,
    ):

        self.state = state

    # -------------------------------------------------
    # Retrieve execution records
    # -------------------------------------------------

    def get_all(self) -> list:

        return [
            item.model_copy(deep=True)
            for item in self.state.execution_history
        ]

    # -------------------------------------------------
    # Filter execution records
    # -------------------------------------------------

    def filter(
        self,
        agent_name: AgentName | str | None = None,
        status: AgentExecutionStatus | str | None = None,
        iteration: int | None = None,
    ) -> list:

        if agent_name is not None:

            agent_name = AgentName(agent_name)

        if status is not None:

            status = AgentExecutionStatus(status)

        records = []

        for item in self.state.execution_history:

            if (
                agent_name is not None
                and item.agent_name != agent_name
            ):

                continue

            if (
                status is not None
                and item.status != status
            ):

                continue

            if (
                iteration is not None
                and item.iteration != iteration
            ):

                continue

            records.append(
                item.model_copy(deep=True)
            )

        return records

    # -------------------------------------------------
    # Retrieve individual execution
    # -------------------------------------------------

    def get_by_id(
        self,
        execution_id: str,
    ):

        for item in self.state.execution_history:

            if item.execution_id == execution_id:

                return item.model_copy(deep=True)

        return None

    # -------------------------------------------------
    # Execution timeline
    # -------------------------------------------------

    def get_timeline(self) -> list[dict]:

        records = sorted(
            self.state.execution_history,
            key=lambda item: item.started_at,
        )

        timeline = []

        for index, item in enumerate(
            records,
            start=1,
        ):

            timeline.append({
                "sequence": index,

                "execution_id": item.execution_id,

                "agent_name": item.agent_name.value,

                "iteration": item.iteration,

                "request_id": item.request_id,

                "response_id": item.response_id,

                "status": item.status.value,

                "started_at": (
                    item.started_at.isoformat()
                ),

                "completed_at": (
                    item.completed_at.isoformat()
                ),

                "duration_ms": item.duration_ms,

                "message": item.message,

                "error": item.error,
            })

        return timeline

    # -------------------------------------------------
    # Overall execution statistics
    # -------------------------------------------------

    def get_statistics(self) -> dict:

        records = self.state.execution_history

        total = len(records)

        successful = sum(
            item.status == AgentExecutionStatus.SUCCESS
            for item in records
        )

        failed = sum(
            item.status == AgentExecutionStatus.FAILED
            for item in records
        )

        skipped = sum(
            item.status == AgentExecutionStatus.SKIPPED
            for item in records
        )

        durations = [
            item.duration_ms
            for item in records
        ]

        attempted = successful + failed

        return {
            "total_executions": total,

            "successful_executions": successful,

            "failed_executions": failed,

            "skipped_executions": skipped,

            "success_rate": (
                round(successful / attempted * 100, 2)
                if attempted
                else None
            ),

            "total_agent_duration_ms": round(
                sum(durations),
                3,
            ),

            "average_duration_ms": (
                round(mean(durations), 3)
                if durations
                else None
            ),

            "minimum_duration_ms": (
                min(durations)
                if durations
                else None
            ),

            "maximum_duration_ms": (
                max(durations)
                if durations
                else None
            ),

            "unique_agents": len({
                item.agent_name
                for item in records
            }),
        }

    # -------------------------------------------------
    # Agent-level performance statistics
    # -------------------------------------------------

    def get_agent_statistics(self) -> dict:

        groups = defaultdict(list)

        for item in self.state.execution_history:

            groups[item.agent_name.value].append(item)

        statistics = {}

        for agent_name, records in groups.items():

            durations = [
                item.duration_ms
                for item in records
            ]

            statistics[agent_name] = {
                "total_executions": len(records),

                "successful": sum(
                    item.status
                    == AgentExecutionStatus.SUCCESS
                    for item in records
                ),

                "failed": sum(
                    item.status
                    == AgentExecutionStatus.FAILED
                    for item in records
                ),

                "skipped": sum(
                    item.status
                    == AgentExecutionStatus.SKIPPED
                    for item in records
                ),

                "total_duration_ms": round(
                    sum(durations),
                    3,
                ),

                "average_duration_ms": round(
                    mean(durations),
                    3,
                ),

                "maximum_duration_ms": max(
                    durations
                ),
            }

        return statistics

    # -------------------------------------------------
    # Iteration-level statistics
    # -------------------------------------------------

    def get_iteration_statistics(self) -> list[dict]:

        groups = defaultdict(list)

        for item in self.state.execution_history:

            groups[item.iteration].append(item)

        statistics = []

        for iteration, records in sorted(
            groups.items()
        ):

            statistics.append({
                "iteration": iteration,

                "total_executions": len(records),

                "successful": sum(
                    item.status
                    == AgentExecutionStatus.SUCCESS
                    for item in records
                ),

                "failed": sum(
                    item.status
                    == AgentExecutionStatus.FAILED
                    for item in records
                ),

                "skipped": sum(
                    item.status
                    == AgentExecutionStatus.SKIPPED
                    for item in records
                ),

                "total_duration_ms": round(
                    sum(
                        item.duration_ms
                        for item in records
                    ),
                    3,
                ),
            })

        return statistics

    # -------------------------------------------------
    # Failure history
    # -------------------------------------------------

    def get_failure_history(self) -> list[dict]:

        records = self.filter(
            status=AgentExecutionStatus.FAILED
        )

        return [
            {
                "execution_id": item.execution_id,

                "agent_name": item.agent_name.value,

                "iteration": item.iteration,

                "request_id": item.request_id,

                "error": item.error,

                "duration_ms": item.duration_ms,

                "completed_at": (
                    item.completed_at.isoformat()
                ),
            }
            for item in records
        ]

    # -------------------------------------------------
    # Slowest agent execution
    # -------------------------------------------------

    def get_slowest_execution(self) -> dict | None:

        if not self.state.execution_history:

            return None

        record = max(
            self.state.execution_history,
            key=lambda item: item.duration_ms,
        )

        return record.model_dump(mode="json")

    # -------------------------------------------------
    # Complete execution history report
    # -------------------------------------------------

    def generate_report(self) -> dict:

        return {
            "investigation_id": (
                self.state.investigation_id
            ),

            "statistics": self.get_statistics(),

            "agent_statistics": (
                self.get_agent_statistics()
            ),

            "iteration_statistics": (
                self.get_iteration_statistics()
            ),

            "timeline": self.get_timeline(),

            "failure_history": (
                self.get_failure_history()
            ),

            "slowest_execution": (
                self.get_slowest_execution()
            ),
        }