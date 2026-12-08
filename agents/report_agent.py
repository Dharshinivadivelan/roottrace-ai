from agents.base_agent import BaseAgent

from agents.agent_schema import (
    AgentName,
    HypothesisStatus,
    InvestigationStatus,
    current_utc_time,
)

from agents.agent_protocol import AgentRequest
from agents.investigation_state import InvestigationState
from agents.evidence_registry import EvidenceRegistry


class ReportGenerationAgent(BaseAgent):

    def __init__(self):

        super().__init__(AgentName.REPORT)

    # -------------------------------------------------
    # Main report generation
    # -------------------------------------------------

    def process(
        self,
        state: InvestigationState,
        request: AgentRequest,
    ) -> dict:

        report = {
            "report_version": "1.0.0",

            "report_title": (
                "RootTrace AI Incident Investigation Report"
            ),

            "investigation_id": state.investigation_id,

            "source_investigation_id": (
                state.source_investigation_id
            ),

            "generated_at": (
                current_utc_time().isoformat()
            ),

            "executive_summary": (
                self.generate_executive_summary(state)
            ),

            "incident_overview": (
                self.generate_incident_overview(state)
            ),

            "evidence_analysis": (
                self.generate_evidence_analysis(state)
            ),

            "root_cause_candidates": (
                self.generate_root_cause_candidates(state)
            ),

            "hypothesis_analysis": (
                self.generate_hypothesis_analysis(state)
            ),

            "contradictions": (
                self.generate_contradiction_analysis(state)
            ),

            "missing_information": (
                self.generate_missing_information(state)
            ),

            "recommended_actions": (
                self.generate_recommendations(state)
            ),

            "investigation_limitations": (
                self.generate_limitations(state)
            ),

            "investigation_statistics": (
                self.generate_statistics(state)
            ),
        }

        report["readable_report"] = (
            self.generate_readable_report(report)
        )

        state.set_final_report(report)

        return {
            "report_generated": True,

            "report_version": report["report_version"],

            "investigation_id": state.investigation_id,

            "total_sections": 10,

            "report": report,
        }

    # -------------------------------------------------
    # Executive summary
    # -------------------------------------------------

    def generate_executive_summary(
        self,
        state: InvestigationState,
    ) -> dict:

        supported = [
            item
            for item in state.hypotheses
            if item.status == HypothesisStatus.SUPPORTED
        ]

        unresolved = [
            item
            for item in state.hypotheses
            if item.status in {
                HypothesisStatus.PROPOSED,
                HypothesisStatus.INSUFFICIENT_EVIDENCE,
            }
        ]

        incident_summary = (
            state.investigation_result.get("summary", {})
        )

        incident_status = incident_summary.get(
            "combined_status",
            incident_summary.get("status", "UNKNOWN"),
        )

        if state.errors:

            conclusion = (
                "The investigation encountered processing "
                "errors. Available findings may be incomplete."
            )

        elif unresolved:

            conclusion = (
                "Potential incident explanations have been "
                "identified, but additional evidence is "
                "required to verify unresolved hypotheses."
            )

        elif supported:

            conclusion = (
                "Available evidence supports one or more "
                "hypotheses. Definitive root cause confirmation "
                "has not been established."
            )

        elif state.hypotheses:

            conclusion = (
                "No currently evaluated hypothesis has "
                "sufficient supporting evidence."
            )

        elif incident_status == "HEALTHY":

            conclusion = (
                "No failure or anomaly hypotheses were "
                "generated from the available evidence."
            )

        else:

            conclusion = (
                "Available investigation data did not produce "
                "a supported incident hypothesis."
            )

        return {
            "incident_status": incident_status,

            "total_evidence": len(state.evidence),

            "total_hypotheses": len(state.hypotheses),

            "supported_hypotheses": len(supported),

            "unresolved_hypotheses": len(unresolved),

            "total_contradictions": len(
                state.contradictions
            ),

            "total_recommendations": len(
                state.recommendations
            ),

            "root_cause_confirmed": False,

            "conclusion": conclusion,
        }

    # -------------------------------------------------
    # Incident overview
    # -------------------------------------------------

    def generate_incident_overview(
        self,
        state: InvestigationState,
    ) -> dict:

        summary = state.investigation_result.get(
            "summary",
            {},
        )

        return {
            "incident_status": summary.get(
                "status",
                "UNKNOWN",
            ),

            "combined_status": summary.get(
                "combined_status",
                summary.get("status", "UNKNOWN"),
            ),

            "total_logs": summary.get("total_logs"),

            "total_traces": summary.get("total_traces"),

            "failed_traces": summary.get("failed_traces"),

            "warning_traces": summary.get("warning_traces"),

            "healthy_traces": summary.get("healthy_traces"),

            "uncorrelated_logs": summary.get(
                "uncorrelated_logs"
            ),

            "total_services": summary.get("total_services"),

            "total_service_connections": summary.get(
                "total_service_connections"
            ),
        }

    # -------------------------------------------------
    # Evidence analysis
    # -------------------------------------------------

    def generate_evidence_analysis(
        self,
        state: InvestigationState,
    ) -> dict:

        registry = EvidenceRegistry(state)

        return {
            "statistics": registry.get_statistics(),

            "evidence": [
                {
                    "evidence_id": item.evidence_id,

                    "evidence_type": item.evidence_type.value,

                    "source": item.source,

                    "service": item.service,

                    "trace_id": item.trace_id,

                    "description": item.description,

                    "provenance": registry.get_provenance(
                        item.evidence_id
                    ),
                }
                for item in state.evidence
            ],
        }

    # -------------------------------------------------
    # Root cause candidates
    # -------------------------------------------------

    def generate_root_cause_candidates(
        self,
        state: InvestigationState,
    ) -> list[dict]:

        candidates = []

        for item in state.evidence:

            if item.evidence_type.value != "ROOT_CAUSE":

                continue

            candidates.append({
                "service": item.service,

                "trace_id": item.trace_id,

                "evidence_id": item.evidence_id,

                "evidence_score": item.details.get("score"),

                "reasons": item.details.get("reasons", []),

                "confirmed": False,

                "score_is_probability": False,
            })

        return candidates

    # -------------------------------------------------
    # Hypothesis analysis
    # -------------------------------------------------

    def generate_hypothesis_analysis(
        self,
        state: InvestigationState,
    ) -> dict:

        groups = {
            "supported": [],

            "contradicted": [],

            "insufficient_evidence": [],

            "proposed": [],
        }

        for hypothesis in state.hypotheses:

            status_key = hypothesis.status.value.lower()

            groups[status_key].append(
                hypothesis.model_dump(mode="json")
            )

        return {
            "total_hypotheses": len(state.hypotheses),

            "status_counts": {
                key: len(value)
                for key, value in groups.items()
            },

            "hypotheses": groups,

            "interpretation": (
                "Supported hypotheses represent preliminary "
                "evidence-based findings, not confirmed causation."
            ),
        }

    # -------------------------------------------------
    # Contradiction analysis
    # -------------------------------------------------

    def generate_contradiction_analysis(
        self,
        state: InvestigationState,
    ) -> dict:

        contradictions = []

        for item in state.contradictions:

            hypothesis = state.get_hypothesis(
                item.hypothesis_id
            )

            contradictions.append({
                "contradiction_id": item.contradiction_id,

                "hypothesis_id": item.hypothesis_id,

                "hypothesis_title": (
                    hypothesis.title
                    if hypothesis is not None
                    else None
                ),

                "description": item.description,

                "evidence_ids": item.evidence_ids,
            })

        return {
            "total_contradictions": len(contradictions),

            "records": contradictions,

            "review_required": bool(contradictions),
        }

    # -------------------------------------------------
    # Missing information
    # -------------------------------------------------

    def generate_missing_information(
        self,
        state: InvestigationState,
    ) -> dict:

        hypothesis_information = []

        for hypothesis in state.hypotheses:

            if not hypothesis.missing_evidence:

                continue

            hypothesis_information.append({
                "hypothesis_id": hypothesis.hypothesis_id,

                "hypothesis_title": hypothesis.title,

                "status": hypothesis.status.value,

                "missing_evidence": (
                    hypothesis.missing_evidence.copy()
                ),
            })

        return {
            "investigation_gaps": (
                state.missing_information.copy()
            ),

            "hypothesis_gaps": hypothesis_information,

            "additional_evidence_required": bool(
                state.missing_information
                or hypothesis_information
            ),
        }

    # -------------------------------------------------
    # Recommended actions
    # -------------------------------------------------

    def generate_recommendations(
        self,
        state: InvestigationState,
    ) -> dict:

        recommendations = sorted(
            state.recommendations,
            key=lambda item: (
                item.priority,
                item.title,
            ),
        )

        return {
            "total_recommendations": len(recommendations),

            "high_priority_recommendations": sum(
                item.priority <= 2
                for item in recommendations
            ),

            "automatic_execution": False,

            "human_review_required": any(
                item.requires_human_approval
                for item in recommendations
            ),

            "actions": [
                item.model_dump(mode="json")
                for item in recommendations
            ],
        }

    # -------------------------------------------------
    # Investigation limitations
    # -------------------------------------------------

    def generate_limitations(
        self,
        state: InvestigationState,
    ) -> list[str]:

        limitations = [
            "Root cause ranking scores are not probabilities.",

            "Machine learning anomaly detection does not "
            "independently establish root causes.",

            "Observed service relationships do not prove "
            "causal dependencies.",

            "Supported hypotheses do not establish "
            "definitive causation.",

            "Recommendations are advisory and require "
            "human evaluation.",

            "The system does not automatically execute "
            "production changes.",
        ]

        if state.missing_information:

            limitations.append(
                "Some investigation information is unavailable."
            )

        if state.contradictions:

            limitations.append(
                "Recorded evidence conflicts require review."
            )

        if state.errors:

            limitations.append(
                "Agent execution errors may affect "
                "investigation completeness."
            )

        return limitations

    # -------------------------------------------------
    # Investigation statistics
    # -------------------------------------------------

    def generate_statistics(
        self,
        state: InvestigationState,
    ) -> dict:

        return {
            "iterations_completed": state.iteration_count,

            "max_iterations": state.max_iterations,

            "total_evidence": len(state.evidence),

            "total_hypotheses": len(state.hypotheses),

            "total_contradictions": len(state.contradictions),

            "total_recommendations": len(
                state.recommendations
            ),

            "agent_executions_before_report": len(
                state.execution_history
            ),

            "total_errors": len(state.errors),

            "errors": state.errors.copy(),
        }

    # -------------------------------------------------
    # Human-readable report
    # -------------------------------------------------

    def generate_readable_report(
        self,
        report: dict,
    ) -> str:

        summary = report["executive_summary"]

        lines = [
            report["report_title"].upper(),

            "=" * 60,

            f"Investigation ID: {report['investigation_id']}",

            f"Generated At: {report['generated_at']}",

            "",

            "1. EXECUTIVE SUMMARY",

            f"Incident Status: {summary['incident_status']}",

            f"Evidence Collected: {summary['total_evidence']}",

            f"Total Hypotheses: {summary['total_hypotheses']}",

            f"Supported: {summary['supported_hypotheses']}",

            f"Unresolved: {summary['unresolved_hypotheses']}",

            summary["conclusion"],

            "",

            "2. INCIDENT OVERVIEW",
        ]

        for key, value in report["incident_overview"].items():

            label = key.replace("_", " ").title()

            display_value = (
                value
                if value is not None
                else "Unavailable"
            )

            lines.append(
                f"{label}: {display_value}"
            )

        lines.extend([
            "",
            "3. EVIDENCE ANALYSIS",
        ])

        for item in report["evidence_analysis"]["evidence"]:

            lines.append(
                f"[{item['evidence_id']}] "
                f"{item['description']}"
            )

        lines.extend([
            "",
            "4. ROOT CAUSE CANDIDATES",
        ])

        candidates = report["root_cause_candidates"]

        if not candidates:

            lines.append(
                "No ranked root cause candidates available."
            )

        for item in candidates:

            lines.append(
                f"- {item['service']} | "
                f"Evidence score: {item['evidence_score']} | "
                "Unconfirmed"
            )

        lines.extend([
            "",
            "5. HYPOTHESIS VERIFICATION",
        ])

        groups = report["hypothesis_analysis"]["hypotheses"]

        for status, hypotheses in groups.items():

            lines.append(
                f"\n{status.upper()}:"
            )

            if not hypotheses:

                lines.append("None")

            for hypothesis in hypotheses:

                lines.append(
                    f"- {hypothesis['title']}"
                )

                lines.append(
                    f"  Reasoning: {hypothesis['reasoning']}"
                )

                lines.append(
                    "  Evidence IDs: "
                    + ", ".join(
                        hypothesis["supporting_evidence_ids"]
                    )
                )

                lines.append(
                    "  Opposing evidence IDs: "
                    + ", ".join(
                        hypothesis["opposing_evidence_ids"]
                    )
                )

        lines.extend([
            "",
            "6. CONTRADICTIONS",
        ])

        contradictions = report["contradictions"]["records"]

        if not contradictions:

            lines.append(
                "No evidence conflicts recorded."
            )

        for item in contradictions:

            lines.append(
                f"- {item['description']}"
            )

        lines.extend([
            "",
            "7. MISSING INFORMATION",
        ])

        information = report["missing_information"]

        for item in information["investigation_gaps"]:

            lines.append(f"- {item}")

        for item in information["hypothesis_gaps"]:

            lines.append(
                f"- {item['hypothesis_title']}:"
            )

            for missing in item["missing_evidence"]:

                lines.append(
                    f"  * {missing}"
                )

        lines.extend([
            "",
            "8. RECOMMENDED ACTIONS",
        ])

        for item in report["recommended_actions"]["actions"]:

            lines.append(
                f"[Priority {item['priority']}] "
                f"{item['title']}"
            )

            lines.append(
                f"  {item['description']}"
            )

        lines.extend([
            "",
            "9. INVESTIGATION LIMITATIONS",
        ])

        for item in report["investigation_limitations"]:

            lines.append(
                f"- {item}"
            )

        lines.extend([
            "",
            "10. INVESTIGATION STATISTICS",
        ])

        for key, value in (
            report["investigation_statistics"].items()
        ):

            label = key.replace("_", " ").title()

            lines.append(
                f"{label}: {value}"
            )

        lines.extend([
            "",
            "=" * 60,
            "END OF INVESTIGATION REPORT",
        ])

        return "\n".join(lines)