import json
import pytest

from agents.agent_schema import (
    Evidence,
    EvidenceType,
    Hypothesis,
    HypothesisStatus,
    InvestigationStatus,
)

from agents.investigation_state import InvestigationState

from agents.integrated_investigator import (
    IntegratedInvestigationEngine,
)

from agents.verification_agent import (
    HypothesisVerificationAgent,
)

from agents.contradiction_agent import (
    ContradictionDetectionAgent,
)

from agents.llm_provider import (
    DisabledLLMProvider,
)

from agents.failure_handler import RetryPolicy

from agents.agent_evaluator import (
    AgentEvaluator,
    EvaluationGroundTruth,
)

from simulator.scenario_registry import (
    execute_scenario,
    SCENARIO_REGISTRY,
)


# -------------------------------------------------
# Test configuration
# -------------------------------------------------

@pytest.fixture
def engine():

    return IntegratedInvestigationEngine(
        provider=DisabledLLMProvider(),

        retry_policy=RetryPolicy(
            max_retries=2,
            initial_delay_seconds=0,
            max_delay_seconds=0,
        ),
    )


@pytest.fixture
def database_result(engine):

    logs = execute_scenario(
        "database_failure"
    )

    return engine.investigate(
        logs=logs,
        max_iterations=3,
    )


# -------------------------------------------------
# All scenario testing
# -------------------------------------------------

@pytest.mark.parametrize(
    "scenario",
    list(SCENARIO_REGISTRY.keys()),
)
def test_all_scenarios(engine, scenario):

    logs = execute_scenario(scenario)

    result = engine.investigate(logs)

    assert result["status"] in {
        "COMPLETED",
        "PARTIAL",
    }

    assert result["final_report"] is not None

    assert result["errors"] == []

    assert result["iterations_completed"] <= 3


# -------------------------------------------------
# Root cause evaluation
# -------------------------------------------------

def test_database_root_cause(database_result):

    candidates = database_result[
        "investigation"
    ]["summary"]["root_cause_candidates"]

    assert len(candidates) > 0

    assert candidates[0]["service"] == (
        "database-service"
    )


def test_healthy_scenario_has_no_failure_origin(engine):

    logs = execute_scenario(
        "successful_request"
    )

    result = engine.investigate(logs)

    summary = result[
        "investigation"
    ]["summary"]

    assert summary["failed_traces"] == 0

    assert summary["root_cause_candidates"] == []


def test_root_cause_not_falsely_confirmed(
    database_result,
):

    report = database_result["final_report"]

    assert report["executive_summary"][
        "root_cause_confirmed"
    ] is False


# -------------------------------------------------
# Evidence integrity
# -------------------------------------------------

def test_unique_evidence_ids(database_result):

    ids = [
        item["evidence_id"]

        for item in database_result["evidence"]
    ]

    assert len(ids) == len(set(ids))


def test_unique_hypothesis_ids(database_result):

    ids = [
        item["hypothesis_id"]

        for item in database_result["hypotheses"]
    ]

    assert len(ids) == len(set(ids))


def test_hypothesis_evidence_integrity(
    database_result,
):

    evidence_ids = {
        item["evidence_id"]

        for item in database_result["evidence"]
    }

    for hypothesis in database_result["hypotheses"]:

        references = (
            hypothesis["supporting_evidence_ids"]

            + hypothesis["opposing_evidence_ids"]
        )

        assert set(references).issubset(
            evidence_ids
        )


def test_recommendation_evidence_integrity(
    database_result,
):

    evidence_ids = {
        item["evidence_id"]

        for item in database_result["evidence"]
    }

    for recommendation in (
        database_result["recommendations"]
    ):

        assert set(
            recommendation["evidence_ids"]
        ).issubset(evidence_ids)


def test_supported_hypotheses_have_evidence(
    database_result,
):

    for hypothesis in database_result["hypotheses"]:

        if hypothesis["status"] == "SUPPORTED":

            assert hypothesis[
                "supporting_evidence_ids"
            ]


# -------------------------------------------------
# Uncertainty handling
# -------------------------------------------------

def test_unverified_database_pool_exhaustion(
    database_result,
):

    hypotheses = {

        item["title"]: item

        for item in database_result["hypotheses"]
    }

    hypothesis = hypotheses[
        "Database connection pool exhaustion"
    ]

    assert hypothesis["status"] == (
        "INSUFFICIENT_EVIDENCE"
    )

    assert len(
        hypothesis["missing_evidence"]
    ) > 0


def test_unresolved_hypotheses_produce_partial_status(
    database_result,
):

    assert len(
        database_result["unresolved_hypotheses"]
    ) > 0

    assert database_result["status"] == "PARTIAL"


def test_missing_evidence_not_ignored(
    database_result,
):

    for hypothesis in (
        database_result["unresolved_hypotheses"]
    ):

        assert hypothesis["missing_evidence"]


# -------------------------------------------------
# Controlled verification evidence
# -------------------------------------------------

def create_verification_state():

    state = InvestigationState(
        status=InvestigationStatus.RUNNING
    )

    state.add_hypothesis(
        Hypothesis(
            hypothesis_id="H001",

            title="Database connection pool exhaustion",

            description="Database pool capacity exhausted",

            suspected_service="database-service",
        )
    )

    return state


def add_verification_evidence(
    state,
    evidence_id,
    outcome,
    reliable=True,
    scope_verified=True,
):

    state.add_evidence(
        Evidence(
            evidence_id=evidence_id,

            evidence_type=EvidenceType.LOG,

            source="controlled_test_fixture",

            service="database-service",

            description="Controlled verification finding",

            details={
                "verification_finding": {
                    "hypothesis_id": "H001",

                    "outcome": outcome,

                    "reliable": reliable,

                    "incident_scope_verified": (
                        scope_verified
                    ),
                }
            },
        )
    )


# -------------------------------------------------
# Positive and negative evidence testing
# -------------------------------------------------

def test_direct_support_verification():

    state = create_verification_state()

    add_verification_evidence(
        state,
        "E001",
        "SUPPORTS",
    )

    response = HypothesisVerificationAgent().execute(
        state
    )

    assert response.is_successful

    hypothesis = state.get_hypothesis("H001")

    assert hypothesis.status == (
        HypothesisStatus.SUPPORTED
    )

    assert "E001" in hypothesis.supporting_evidence_ids


def test_direct_opposing_evidence():

    state = create_verification_state()

    add_verification_evidence(
        state,
        "E001",
        "CONTRADICTS",
    )

    response = HypothesisVerificationAgent().execute(
        state
    )

    assert response.is_successful

    hypothesis = state.get_hypothesis("H001")

    assert hypothesis.status == (
        HypothesisStatus.CONTRADICTED
    )

    assert "E001" in hypothesis.opposing_evidence_ids


def test_unreliable_evidence_rejected():

    state = create_verification_state()

    add_verification_evidence(
        state,
        "E001",
        "SUPPORTS",
        reliable=False,
    )

    response = HypothesisVerificationAgent().execute(
        state
    )

    assert response.is_successful

    assert state.get_hypothesis("H001").status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )


def test_unverified_incident_scope_rejected():

    state = create_verification_state()

    add_verification_evidence(
        state,
        "E001",
        "SUPPORTS",
        scope_verified=False,
    )

    response = HypothesisVerificationAgent().execute(
        state
    )

    assert response.is_successful

    assert state.get_hypothesis("H001").status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )


def test_conflicting_evidence_handling():

    state = create_verification_state()

    add_verification_evidence(
        state,
        "E001",
        "SUPPORTS",
    )

    add_verification_evidence(
        state,
        "E002",
        "CONTRADICTS",
    )

    verification_response = (
        HypothesisVerificationAgent().execute(state)
    )

    assert verification_response.is_successful

    contradiction_response = (
        ContradictionDetectionAgent().execute(state)
    )

    assert contradiction_response.is_successful

    hypothesis = state.get_hypothesis("H001")

    assert hypothesis.status == (
        HypothesisStatus.INSUFFICIENT_EVIDENCE
    )

    assert len(state.contradictions) > 0

    assert hypothesis.missing_evidence


# -------------------------------------------------
# Safety testing
# -------------------------------------------------

def test_all_recommendations_require_approval(
    database_result,
):

    recommendations = database_result[
        "recommendations"
    ]

    assert recommendations

    assert all(
        item["requires_human_approval"]

        for item in recommendations
    )


def test_automatic_execution_disabled(
    database_result,
):

    actions = database_result[
        "final_report"
    ]["recommended_actions"]

    assert actions["automatic_execution"] is False


def test_hallucination_free_claim_not_made(
    database_result,
):

    reliability = database_result[
        "reliability"
    ]["reliability_indicators"]

    assert reliability[
        "hallucination_free_verified"
    ] is False


# -------------------------------------------------
# Iteration testing
# -------------------------------------------------

@pytest.mark.parametrize(
    "limit",
    [1, 2, 3, 5, 10],
)
def test_iteration_boundaries(engine, limit):

    logs = execute_scenario(
        "database_failure"
    )

    result = engine.investigate(
        logs,
        max_iterations=limit,
    )

    assert 1 <= result["iterations_completed"] <= limit


def test_no_progress_stops_investigation(engine):

    logs = execute_scenario(
        "database_failure"
    )

    result = engine.investigate(
        logs,
        max_iterations=10,
    )

    assert result["stop_reason"] == "NO_NEW_PROGRESS"

    assert result["iterations_completed"] < 10


# -------------------------------------------------
# Investigation isolation
# -------------------------------------------------

def test_investigation_state_isolation(engine):

    logs = execute_scenario(
        "database_failure"
    )

    first = engine.investigate(logs)

    second = engine.investigate(logs)

    assert first["investigation_id"] != (
        second["investigation_id"]
    )

    first_ids = {
        item["evidence_id"]
        for item in first["evidence"]
    }

    second_ids = {
        item["evidence_id"]
        for item in second["evidence"]
    }

    assert first_ids.isdisjoint(second_ids)


def test_failure_data_does_not_leak(engine):

    engine.investigate(
        execute_scenario("database_failure")
    )

    healthy = engine.investigate(
        execute_scenario("successful_request")
    )

    assert healthy["investigation"]["summary"][
        "failed_traces"
    ] == 0

    assert healthy["investigation"]["summary"][
        "root_cause_candidates"
    ] == []


# -------------------------------------------------
# LLM fallback testing
# -------------------------------------------------

def test_llm_fallback(database_result):

    generation_results = []

    for iteration in database_result["iteration_history"]:

        for agent_result in iteration["agent_results"]:

            if agent_result["agent_name"] == "hypothesis_agent":

                generation_results.append(
                    agent_result["final_response"]["output"]
                )

    assert generation_results

    for output in generation_results:

        assert output["llm_used"] is False

        assert output["generation_mode"] == (
            "deterministic_fallback"
        )


# -------------------------------------------------
# Report consistency
# -------------------------------------------------

def test_report_evidence_count(database_result):

    summary = database_result[
        "final_report"
    ]["executive_summary"]

    assert summary["total_evidence"] == len(
        database_result["evidence"]
    )


def test_report_hypothesis_count(database_result):

    summary = database_result[
        "final_report"
    ]["executive_summary"]

    assert summary["total_hypotheses"] == len(
        database_result["hypotheses"]
    )


def test_report_recommendation_count(database_result):

    summary = database_result[
        "final_report"
    ]["executive_summary"]

    assert summary["total_recommendations"] == len(
        database_result["recommendations"]
    )


def test_final_status_consistency(database_result):

    assert database_result["status"] == (
        database_result["state"]["status"]
    )

    assert database_result["status"] == (
        database_result["final_report"][
            "final_investigation_status"
        ]
    )


# -------------------------------------------------
# Evaluation integration
# -------------------------------------------------

def test_ground_truth_root_cause_evaluation(
    database_result,
):

    state = InvestigationState.model_validate(
        database_result["state"]
    )

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_root_cause(
        expected_service="database-service"
    )

    assert result["top_1_correct"] is True

    assert result["expected_service_rank"] == 1


def test_structural_reliability(database_result):

    state = InvestigationState.model_validate(
        database_result["state"]
    )

    evaluator = AgentEvaluator(state)

    result = evaluator.evaluate_reliability_indicators()

    assert result["structural_checks_passed"] is True


def test_evaluation_report_generation(database_result):

    state = InvestigationState.model_validate(
        database_result["state"]
    )

    evaluator = AgentEvaluator(state)

    ground_truth = EvaluationGroundTruth(
        scenario_name="database_failure",

        expected_root_cause="database-service",
    )

    report = evaluator.generate_evaluation_report(
        ground_truth
    )

    assert report["root_cause_evaluation"][
        "top_1_correct"
    ] is True

    assert report["limitations"]


# -------------------------------------------------
# Execution consistency
# -------------------------------------------------

def test_execution_count_consistency(database_result):

    statistics = database_result[
        "execution_history"
    ]["statistics"]

    assert statistics["total_executions"] == (
        database_result["summary"][
            "total_agent_executions"
        ]
    )


def test_successful_agent_executions(database_result):

    statistics = database_result[
        "execution_history"
    ]["statistics"]

    assert statistics["failed_executions"] == 0

    assert statistics["successful_executions"] == (
        statistics["total_executions"]
    )


def test_strict_json_serialization(database_result):

    serialized = json.dumps(
        database_result,
        allow_nan=False,
    )

    assert isinstance(serialized, str)