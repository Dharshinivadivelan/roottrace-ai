import json
import pytest

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
    Contradiction,
    RemediationRecommendation,
)

from agents.investigation_state import InvestigationState
from agents.report_agent import ReportGenerationAgent


@pytest.fixture
def agent():

    return ReportGenerationAgent()


@pytest.fixture
def incident_state():

    state = InvestigationState(
        source_investigation_id="INC001",

        investigation_result={
            "summary": {
                "status": "FAILURE_DETECTED",
                "combined_status": "FAILURE_DETECTED",
                "total_logs": 25,
                "total_traces": 5,
                "failed_traces": 1,
                "healthy_traces": 4,
                "warning_traces": 0,
            }
        },
    )

    state.add_evidence(
        Evidence(
            evidence_id="E001",
            evidence_type=EvidenceType.ROOT_CAUSE,
            source="root_cause_ranker",
            service="database-service",
            description="Database ranked as failure candidate",
            details={
                "score": 95,
                "reasons": ["Early failure indicator"],
            },
        )
    )

    state.add_hypothesis(
        Hypothesis(
            hypothesis_id="H001",
            title="Database service failure",
            description="Possible database failure",
            suspected_service="database-service",
            status=HypothesisStatus.SUPPORTED,
            supporting_evidence_ids=["E001"],
            reasoning="Preliminary ranking evidence",
        )
    )

    state.add_hypothesis(
        Hypothesis(
            hypothesis_id="H002",
            title="Connection pool exhaustion",
            description="Possible connection exhaustion",
            suspected_service="database-service",
            status=HypothesisStatus.INSUFFICIENT_EVIDENCE,
            supporting_evidence_ids=["E001"],
            missing_evidence=[
                "Connection pool metrics"
            ],
        )
    )

    state.add_recommendation(
        RemediationRecommendation(
            hypothesis_id="H001",
            title="Inspect database connectivity",
            description="Review database connectivity metrics",
            priority=1,
            evidence_ids=["E001"],
            requires_human_approval=True,
        )
    )

    return state


def test_empty_state(agent):

    state = InvestigationState()

    response = agent.execute(state)

    assert response.is_successful

    assert state.final_report is not None


def test_report_generation(agent, incident_state):

    response = agent.execute(incident_state)

    assert response.is_successful

    assert response.output["report_generated"] is True


def test_report_saved_in_state(agent, incident_state):

    agent.execute(incident_state)

    assert incident_state.final_report is not None


def test_report_version(agent, incident_state):

    agent.execute(incident_state)

    assert incident_state.final_report[
        "report_version"
    ] == "1.0.0"


def test_investigation_reference(agent, incident_state):

    agent.execute(incident_state)

    assert incident_state.final_report[
        "investigation_id"
    ] == incident_state.investigation_id


def test_source_investigation_reference(
    agent,
    incident_state,
):

    agent.execute(incident_state)

    assert incident_state.final_report[
        "source_investigation_id"
    ] == "INC001"


def test_executive_summary(agent, incident_state):

    agent.execute(incident_state)

    summary = incident_state.final_report[
        "executive_summary"
    ]

    assert summary["total_hypotheses"] == 2

    assert summary["supported_hypotheses"] == 1

    assert summary["unresolved_hypotheses"] == 1


def test_no_false_root_cause_confirmation(
    agent,
    incident_state,
):

    agent.execute(incident_state)

    summary = incident_state.final_report[
        "executive_summary"
    ]

    assert summary["root_cause_confirmed"] is False


def test_incident_overview(agent, incident_state):

    agent.execute(incident_state)

    overview = incident_state.final_report[
        "incident_overview"
    ]

    assert overview["total_logs"] == 25

    assert overview["failed_traces"] == 1


def test_unknown_metrics_not_reported_as_zero(agent):

    state = InvestigationState()

    agent.execute(state)

    assert state.final_report[
        "incident_overview"
    ]["total_logs"] is None


def test_evidence_analysis(agent, incident_state):

    agent.execute(incident_state)

    evidence = incident_state.final_report[
        "evidence_analysis"
    ]["evidence"]

    assert len(evidence) == 1

    assert evidence[0]["evidence_id"] == "E001"


def test_evidence_provenance(agent, incident_state):

    agent.execute(incident_state)

    evidence = incident_state.final_report[
        "evidence_analysis"
    ]["evidence"][0]

    assert evidence["provenance"] is not None


def test_root_cause_candidates(agent, incident_state):

    agent.execute(incident_state)

    candidates = incident_state.final_report[
        "root_cause_candidates"
    ]

    assert len(candidates) == 1

    assert candidates[0]["service"] == "database-service"

    assert candidates[0]["confirmed"] is False


def test_score_not_probability(agent, incident_state):

    agent.execute(incident_state)

    candidate = incident_state.final_report[
        "root_cause_candidates"
    ][0]

    assert candidate["score_is_probability"] is False


def test_hypothesis_grouping(agent, incident_state):

    agent.execute(incident_state)

    counts = incident_state.final_report[
        "hypothesis_analysis"
    ]["status_counts"]

    assert counts["supported"] == 1

    assert counts["insufficient_evidence"] == 1

    assert counts["contradicted"] == 0


def test_missing_information(agent, incident_state):

    agent.execute(incident_state)

    information = incident_state.final_report[
        "missing_information"
    ]

    assert information[
        "additional_evidence_required"
    ] is True


def test_investigation_gaps(agent, incident_state):

    incident_state.add_missing_information(
        "Database telemetry unavailable"
    )

    agent.execute(incident_state)

    gaps = incident_state.final_report[
        "missing_information"
    ]["investigation_gaps"]

    assert "Database telemetry unavailable" in gaps


def test_contradiction_reporting(agent, incident_state):

    incident_state.add_contradiction(
        Contradiction(
            hypothesis_id="H001",
            description="Potential evidence conflict",
            evidence_ids=["E001"],
        )
    )

    agent.execute(incident_state)

    contradictions = incident_state.final_report[
        "contradictions"
    ]

    assert contradictions["total_contradictions"] == 1

    assert contradictions["review_required"] is True


def test_recommendation_reporting(agent, incident_state):

    agent.execute(incident_state)

    actions = incident_state.final_report[
        "recommended_actions"
    ]

    assert actions["total_recommendations"] == 1

    assert actions["human_review_required"] is True


def test_no_automatic_execution(agent, incident_state):

    agent.execute(incident_state)

    actions = incident_state.final_report[
        "recommended_actions"
    ]

    assert actions["automatic_execution"] is False


def test_report_limitations(agent, incident_state):

    agent.execute(incident_state)

    limitations = incident_state.final_report[
        "investigation_limitations"
    ]

    assert len(limitations) >= 6


def test_readable_report(agent, incident_state):

    agent.execute(incident_state)

    report = incident_state.final_report[
        "readable_report"
    ]

    assert "EXECUTIVE SUMMARY" in report

    assert "ROOT CAUSE CANDIDATES" in report

    assert "HYPOTHESIS VERIFICATION" in report

    assert "RECOMMENDED ACTIONS" in report

    assert "END OF INVESTIGATION REPORT" in report


def test_json_serializable_report(agent, incident_state):

    agent.execute(incident_state)

    serialized = json.dumps(
        incident_state.final_report,
        allow_nan=False,
    )

    assert isinstance(serialized, str)


def test_report_does_not_modify_hypotheses(
    agent,
    incident_state,
):

    original = [
        item.model_dump()
        for item in incident_state.hypotheses
    ]

    agent.execute(incident_state)

    updated = [
        item.model_dump()
        for item in incident_state.hypotheses
    ]

    assert original == updated


def test_report_handles_agent_errors(
    agent,
    incident_state,
):

    incident_state.add_error(
        "Simulated agent execution failure"
    )

    agent.execute(incident_state)

    summary = incident_state.final_report[
        "executive_summary"
    ]

    assert "errors" in summary["conclusion"]

    assert incident_state.final_report[
        "investigation_statistics"
    ]["total_errors"] == 1


def test_repeated_report_generation(agent, incident_state):

    agent.execute(incident_state)

    agent.execute(incident_state)

    assert len(incident_state.evidence) == 1

    assert len(incident_state.hypotheses) == 2

    assert len(incident_state.recommendations) == 1