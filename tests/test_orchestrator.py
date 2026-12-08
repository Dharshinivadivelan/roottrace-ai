import pytest

from agents.agent_schema import (
    AgentName,
    Evidence,
    EvidenceType,
    Hypothesis,
)

from agents.base_agent import BaseAgent

from agents.orchestrator import (
    InvestigationOrchestrator,
)


class TestEvidenceAgent(BaseAgent):

    __test__ = False

    def __init__(self):

        super().__init__(AgentName.EVIDENCE)

    def process(self, state, request):

        state.add_evidence(
            Evidence(
                evidence_type=EvidenceType.LOG,
                source="test_logs",
                description="Database connection failed",
                service="database-service",
            )
        )

        return {
            "evidence_count": len(state.evidence)
        }


class TestHypothesisAgent(BaseAgent):

    __test__ = False

    def __init__(self):

        super().__init__(AgentName.HYPOTHESIS)

    def process(self, state, request):

        for evidence in state.evidence:

            state.add_hypothesis(
                Hypothesis(
                    title="Database failure",
                    description="Possible database issue",
                    supporting_evidence_ids=[
                        evidence.evidence_id
                    ],
                )
            )

        return {
            "hypothesis_count": len(
                state.hypotheses
            )
        }


class FailingAgent(BaseAgent):

    def __init__(self):

        super().__init__(
            AgentName.VERIFICATION
        )

    def process(self, state, request):

        raise RuntimeError(
            "Simulated agent failure"
        )


class SkippedAgent(BaseAgent):

    def __init__(self):

        super().__init__(
            AgentName.CONTRADICTION
        )

    def should_execute(self, state, request):

        return False

    def process(self, state, request):

        raise AssertionError(
            "Skipped agent must not execute"
        )


class ContextAgent(BaseAgent):

    def __init__(self):

        super().__init__(
            AgentName.COORDINATOR
        )

    def process(self, state, request):

        return {
            "context": request.context,
            "iteration": request.iteration,
        }


@pytest.fixture
def orchestrator():

    return InvestigationOrchestrator()


@pytest.fixture
def investigation_result():

    return {
        "investigation_id": "incident-001",
        "summary": {
            "status": "FAILURE_DETECTED"
        },
    }


def test_empty_orchestrator(orchestrator):

    assert orchestrator.get_agent_count() == 0


def test_register_agent(orchestrator):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    assert orchestrator.get_agent_count() == 1


def test_duplicate_agent(orchestrator):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    with pytest.raises(ValueError):

        orchestrator.register_agent(
            TestEvidenceAgent()
        )


def test_invalid_agent(orchestrator):

    with pytest.raises(TypeError):

        orchestrator.register_agent(
            "invalid-agent"
        )


def test_unregister_agent(orchestrator):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    orchestrator.unregister_agent(
        AgentName.EVIDENCE
    )

    assert orchestrator.get_agent_count() == 0


def test_unregister_unknown_agent(orchestrator):

    with pytest.raises(ValueError):

        orchestrator.unregister_agent(
            AgentName.EVIDENCE
        )


def test_registered_agent_order(orchestrator):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    orchestrator.register_agent(
        TestHypothesisAgent()
    )

    agents = orchestrator.get_registered_agents()

    assert agents[0]["agent_name"] == "evidence_agent"

    assert agents[1]["agent_name"] == "hypothesis_agent"

    assert agents[0]["execution_order"] == 1

    assert agents[1]["execution_order"] == 2


def test_no_registered_agents(
    orchestrator,
    investigation_result,
):

    with pytest.raises(RuntimeError):

        orchestrator.run(
            investigation_result
        )


def test_empty_investigation_result(orchestrator):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    with pytest.raises(ValueError):

        orchestrator.run({})


def test_invalid_investigation_result(orchestrator):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    with pytest.raises(TypeError):

        orchestrator.run("invalid")


def test_successful_investigation(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    orchestrator.register_agent(
        TestHypothesisAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    assert result["status"] == "COMPLETED"

    assert (
        result["execution_summary"]
        ["successful_agents"] == 2
    )


def test_shared_state_between_agents(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    orchestrator.register_agent(
        TestHypothesisAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    state = result["state"]

    assert len(state["evidence"]) == 1

    assert len(state["hypotheses"]) == 1

    evidence_id = (
        state["evidence"][0]["evidence_id"]
    )

    assert evidence_id in (
        state["hypotheses"][0]
        ["supporting_evidence_ids"]
    )


def test_critical_failure(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        FailingAgent(),
        critical=True,
    )

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    assert result["status"] == "FAILED"

    assert (
        result["execution_summary"]
        ["failed_agents"] == 1
    )

    assert (
        result["execution_summary"]
        ["unexecuted_agents"] == 1
    )


def test_noncritical_failure(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        FailingAgent(),
        critical=False,
    )

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    assert result["status"] == "PARTIAL"

    assert (
        result["execution_summary"]
        ["successful_agents"] == 1
    )

    assert (
        result["execution_summary"]
        ["failed_agents"] == 1
    )


def test_noncritical_skipped_agent(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        SkippedAgent(),
        critical=False,
    )

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    assert result["status"] == "COMPLETED"

    assert (
        result["execution_summary"]
        ["skipped_agents"] == 1
    )


def test_critical_skipped_agent(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        SkippedAgent(),
        critical=True,
    )

    result = orchestrator.run(
        investigation_result
    )

    assert result["status"] == "PARTIAL"

    assert len(
        result["state"]["missing_information"]
    ) == 1


def test_all_agents_skipped(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        SkippedAgent(),
        critical=False,
    )

    result = orchestrator.run(
        investigation_result
    )

    assert result["status"] == "PARTIAL"


def test_source_investigation_id(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    assert (
        result["source_investigation_id"]
        == "incident-001"
    )


def test_execution_history(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    orchestrator.register_agent(
        TestHypothesisAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    assert len(
        result["state"]["execution_history"]
    ) == 2


def test_context_forwarding(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        ContextAgent()
    )

    result = orchestrator.run(
        investigation_result,
        context={"mode": "deep_analysis"},
    )

    output = (
        result["agent_responses"][0]["output"]
    )

    assert (
        output["context"]["mode"]
        == "deep_analysis"
    )

    assert output["iteration"] == 1


def test_independent_investigations(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    first = orchestrator.run(
        investigation_result
    )

    second = orchestrator.run(
        investigation_result
    )

    assert (
        first["investigation_id"]
        != second["investigation_id"]
    )

    assert len(first["state"]["evidence"]) == 1

    assert len(second["state"]["evidence"]) == 1


def test_processing_time(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    result = orchestrator.run(
        investigation_result
    )

    assert result["processing_time_ms"] >= 0


def test_iteration_count(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    result = orchestrator.run(
        investigation_result,
        max_iterations=5,
    )

    assert (
        result["summary"]["iteration_count"]
        == 1
    )

    assert (
        result["summary"]["max_iterations"]
        == 5
    )


def test_original_result_preserved(
    orchestrator,
    investigation_result,
):

    orchestrator.register_agent(
        TestEvidenceAgent()
    )

    orchestrator.run(
        investigation_result
    )

    assert investigation_result == {
        "investigation_id": "incident-001",
        "summary": {
            "status": "FAILURE_DETECTED"
        },
    }