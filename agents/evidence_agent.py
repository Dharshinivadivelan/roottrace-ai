from agents.base_agent import BaseAgent
from agents.evidence_registry import EvidenceRegistry

from agents.agent_schema import (
    AgentName,
    Evidence,
    EvidenceType,
)

from agents.investigation_state import InvestigationState
from agents.agent_protocol import AgentRequest


class EvidenceCollectionAgent(BaseAgent):

    def __init__(self):
        super().__init__(AgentName.EVIDENCE)

    def process(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> dict:

        initial_count = len(state.evidence)

        result = state.investigation_result

        self.collect_trace_evidence(state, result)

        self.collect_graph_evidence(state, result)

        self.collect_propagation_evidence(state, result)

        self.collect_root_cause_evidence(state, result)

        self.collect_ml_evidence(state, result)

        evidence_counts = {}

        for evidence in state.evidence:

            evidence_type = evidence.evidence_type.value

            evidence_counts[evidence_type] = (
                evidence_counts.get(evidence_type, 0) + 1
            )

        registry = EvidenceRegistry(state)

        return {
            "new_evidence": (
                len(state.evidence) - initial_count
            ),
            "total_evidence": len(state.evidence),
            "evidence_by_type": evidence_counts,
            "registry_statistics": registry.get_statistics(),
            "missing_information": (
                state.missing_information.copy()
            ),
        }

    # -------------------------------------------------
    # Evidence registration
    # -------------------------------------------------

    def register_evidence(
        self,
        state: InvestigationState,
        evidence_type: EvidenceType,
        source: str,
        description: str,
        service: str | None = None,
        trace_id: str | None = None,
        details: dict | None = None,
    ) -> None:

        evidence = Evidence(
            evidence_type=evidence_type,
            source=source,
            description=description,
            service=service,
            trace_id=trace_id,
            details=details or {},
        )

        registry = EvidenceRegistry(state)

        registry.register(evidence)

    # -------------------------------------------------
    # Trace evidence
    # -------------------------------------------------

    def collect_trace_evidence(
        self,
        state,
        result,
    ):

        analysis = result.get("trace_analysis")

        if not analysis:

            state.add_missing_information(
                "Trace analysis results unavailable"
            )

            return

        summary = result.get("summary", {})

        total_traces = summary.get("total_traces", 0)

        failed_traces = summary.get("failed_traces", 0)

        warning_traces = summary.get("warning_traces", 0)

        healthy_traces = summary.get("healthy_traces", 0)

        self.register_evidence(
            state=state,
            evidence_type=EvidenceType.TRACE,
            source="trace_analyzer",
            description=(
                f"Trace analysis identified "
                f"{total_traces} traces, including "
                f"{failed_traces} failed, "
                f"{warning_traces} warning and "
                f"{healthy_traces} healthy traces."
            ),
            details={
                "total_traces": total_traces,
                "failed_traces": failed_traces,
                "warning_traces": warning_traces,
                "healthy_traces": healthy_traces,
            },
        )

        uncorrelated_logs = summary.get(
            "uncorrelated_logs", 0
        )

        if uncorrelated_logs > 0:

            state.add_missing_information(
                f"{uncorrelated_logs} logs could not "
                "be correlated with request traces"
            )

    # -------------------------------------------------
    # Service graph evidence
    # -------------------------------------------------

    def collect_graph_evidence(
        self,
        state,
        result,
    ):

        graph = result.get("service_graph")

        if not graph:

            state.add_missing_information(
                "Service graph results unavailable"
            )

            return

        total_nodes = graph.get("total_nodes", 0)

        total_edges = graph.get("total_edges", 0)

        self.register_evidence(
            state=state,
            evidence_type=EvidenceType.GRAPH,
            source="service_graph",
            description=(
                f"Service graph contains "
                f"{total_nodes} services and "
                f"{total_edges} observed connections."
            ),
            details={
                "total_nodes": total_nodes,
                "total_edges": total_edges,
                "nodes": graph.get("nodes", []),
                "edges": graph.get("edges", []),
                "causality_confirmed": False,
            },
        )

    # -------------------------------------------------
    # Failure propagation evidence
    # -------------------------------------------------

    def collect_propagation_evidence(
        self,
        state,
        result,
    ):

        propagation = result.get(
            "failure_propagation"
        )

        if not propagation:

            state.add_missing_information(
                "Failure propagation analysis unavailable"
            )

            return

        failed_traces = (
            result.get("summary", {})
            .get("failed_traces", 0)
        )

        if failed_traces == 0:

            return

        self.register_evidence(
            state=state,
            evidence_type=EvidenceType.FAILURE_PROPAGATION,
            source="failure_propagation",
            description=(
                f"Failure propagation analysis is "
                f"available for an investigation "
                f"containing {failed_traces} failed traces."
            ),
            details={
                "propagation_analysis": propagation,
                "causality_confirmed": False,
            },
        )

    # -------------------------------------------------
    # Root cause ranking evidence
    # -------------------------------------------------

    def collect_root_cause_evidence(
        self,
        state,
        result,
    ):

        summary = result.get("summary", {})

        candidates = summary.get(
            "root_cause_candidates", []
        )

        for candidate in candidates:

            service = candidate.get("service")

            if not service:

                continue

            score = candidate.get("score")

            self.register_evidence(
                state=state,
                evidence_type=EvidenceType.ROOT_CAUSE,
                source="root_cause_ranker",
                description=(
                    f"{service} was ranked as a "
                    f"potential root cause with "
                    f"an evidence score of {score}."
                ),
                service=service,
                trace_id=candidate.get("trace_id"),
                details={
                    "score": score,
                    "base_score": candidate.get(
                        "base_score"
                    ),
                    "graph_score": candidate.get(
                        "graph_score"
                    ),
                    "reasons": candidate.get(
                        "reasons", []
                    ),
                    "confirmed_root_cause": False,
                    "score_is_probability": False,
                },
            )

        if (
            summary.get("failed_traces", 0) > 0
            and not candidates
        ):

            state.add_missing_information(
                "No root cause candidates available "
                "for detected failures"
            )

    # -------------------------------------------------
    # Machine learning anomaly evidence
    # -------------------------------------------------

    def collect_ml_evidence(
        self,
        state,
        result,
    ):

        anomaly_result = result.get(
            "anomaly_detection"
        )

        if not anomaly_result:

            state.add_missing_information(
                "Machine learning analysis unavailable"
            )

            return

        status = anomaly_result.get("status")

        if status == "MODEL_UNAVAILABLE":

            state.add_missing_information(
                "Trained anomaly detection model unavailable"
            )

            return

        if status in {
            "NO_DATA",
            "INSUFFICIENT_DATA",
        }:

            state.add_missing_information(
                "Insufficient trace data for "
                "machine learning analysis"
            )

            return

        anomalies = anomaly_result.get(
            "anomalies", []
        )

        for anomaly in anomalies:

            trace_id = anomaly.get("trace_id")

            anomaly_score = anomaly.get(
                "anomaly_score"
            )

            error_free = anomaly.get(
                "error_free", False
            )

            description = (
                f"Machine learning detected abnormal "
                f"behaviour in trace {trace_id}."
            )

            if error_free:

                description += (
                    " No explicit ERROR events "
                    "were present in this trace."
                )

            self.register_evidence(
                state=state,
                evidence_type=EvidenceType.ML_ANOMALY,
                source="anomaly_detector",
                description=description,
                trace_id=trace_id,
                details={
                    "prediction": anomaly.get(
                        "prediction"
                    ),
                    "anomaly_score": anomaly_score,
                    "threshold": anomaly.get(
                        "threshold"
                    ),
                    "score_margin": anomaly.get(
                        "score_margin"
                    ),
                    "error_free": error_free,
                    "indicators": anomaly.get(
                        "indicators", []
                    ),
                    "features": anomaly.get(
                        "features", {}
                    ),
                    "explanation_status": anomaly.get(
                        "explanation_status"
                    ),
                    "algorithm": anomaly_result.get(
                        "algorithm"
                    ),
                    "score_is_probability": False,
                },
            )

            if anomaly.get("explanation_status") == (
                "BASELINE_UNAVAILABLE"
            ):

                state.add_missing_information(
                    f"Statistical anomaly explanation "
                    f"unavailable for trace {trace_id}"
                )