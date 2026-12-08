import pytest

from agents.agent_schema import (
    Evidence,
    EvidenceType,
)

from agents.investigation_state import (
    InvestigationState,
)

from agents.evidence_registry import (
    EvidenceRegistry,
    generate_evidence_fingerprint,
)

from agents.evidence_agent import (
    EvidenceCollectionAgent,
)


@pytest.fixture
def state():

    return InvestigationState(
        source_investigation_id="incident-001"
    )


@pytest.fixture
def registry(state):

    return EvidenceRegistry(state)


@pytest.fixture
def evidence():

    return Evidence(
        evidence_type=EvidenceType.LOG,
        source="application_logs",
        description="Database connection failed",
        service="database-service",
        trace_id="trace-001",
        details={
            "level": "ERROR",
            "error_code": 503,
        },
    )


def test_fingerprint_length(evidence):

    fingerprint = generate_evidence_fingerprint(
        evidence
    )

    assert len(fingerprint) == 64


def test_fingerprint_consistency(evidence):

    first = generate_evidence_fingerprint(
        evidence
    )

    second = generate_evidence_fingerprint(
        evidence
    )

    assert first == second


def test_fingerprint_ignores_evidence_id(evidence):

    duplicate = evidence.model_copy(
        update={"evidence_id": "different-id"}
    )

    assert (
        generate_evidence_fingerprint(evidence)
        == generate_evidence_fingerprint(duplicate)
    )


def test_fingerprint_dictionary_order(evidence):

    duplicate = evidence.model_copy(
        update={
            "details": {
                "error_code": 503,
                "level": "ERROR",
            }
        }
    )

    assert (
        generate_evidence_fingerprint(evidence)
        == generate_evidence_fingerprint(duplicate)
    )


def test_different_content_fingerprint(evidence):

    modified = evidence.model_copy(
        update={
            "description": "Database timeout"
        }
    )

    assert (
        generate_evidence_fingerprint(evidence)
        != generate_evidence_fingerprint(modified)
    )


def test_register_evidence(registry, evidence):

    registered, created = registry.register(
        evidence
    )

    assert created is True

    assert registered.evidence_id == (
        evidence.evidence_id
    )

    assert len(registry.get_all()) == 1


def test_duplicate_prevention(registry, evidence):

    registry.register(evidence)

    duplicate = evidence.model_copy(
        update={"evidence_id": "duplicate-id"}
    )

    registered, created = registry.register(
        duplicate
    )

    assert created is False

    assert len(registry.get_all()) == 1

    assert registered.evidence_id == (
        evidence.evidence_id
    )


def test_different_trace_not_duplicate(
    registry,
    evidence,
):

    registry.register(evidence)

    modified = evidence.model_copy(
        update={
            "evidence_id": "second-id",
            "trace_id": "trace-002",
        }
    )

    _, created = registry.register(modified)

    assert created is True

    assert len(registry.get_all()) == 2


def test_get_by_id(registry, evidence):

    registry.register(evidence)

    result = registry.get_by_id(
        evidence.evidence_id
    )

    assert result == evidence


def test_unknown_evidence_id(registry):

    assert registry.get_by_id("unknown") is None


def test_get_by_type(registry, evidence):

    registry.register(evidence)

    results = registry.get_by_type(
        EvidenceType.LOG
    )

    assert len(results) == 1


def test_get_by_service(registry, evidence):

    registry.register(evidence)

    results = registry.get_by_service(
        "database-service"
    )

    assert len(results) == 1


def test_get_by_trace(registry, evidence):

    registry.register(evidence)

    results = registry.get_by_trace(
        "trace-001"
    )

    assert len(results) == 1


def test_get_by_source(registry, evidence):

    registry.register(evidence)

    results = registry.get_by_source(
        "application_logs"
    )

    assert len(results) == 1


def test_combined_filter(registry, evidence):

    registry.register(evidence)

    results = registry.filter(
        evidence_type=EvidenceType.LOG,
        service="database-service",
        trace_id="trace-001",
    )

    assert len(results) == 1


def test_filter_no_match(registry, evidence):

    registry.register(evidence)

    results = registry.filter(
        service="payment-service"
    )

    assert results == []


def test_keyword_search(registry, evidence):

    registry.register(evidence)

    results = registry.search("connection")

    assert len(results) == 1


def test_case_insensitive_search(
    registry,
    evidence,
):

    registry.register(evidence)

    results = registry.search("DATABASE")

    assert len(results) == 1


def test_search_details(registry, evidence):

    registry.register(evidence)

    results = registry.search("503")

    assert len(results) == 1


def test_empty_search(registry, evidence):

    registry.register(evidence)

    assert registry.search(" ") == []


def test_evidence_provenance(registry, evidence):

    registry.register(evidence)

    provenance = registry.get_provenance(
        evidence.evidence_id
    )

    assert provenance["source"] == (
        "application_logs"
    )

    assert provenance["source_investigation_id"] == (
        "incident-001"
    )

    assert provenance["trace_id"] == "trace-001"

    assert len(provenance["fingerprint"]) == 64


def test_unknown_provenance(registry):

    assert registry.get_provenance("unknown") is None


def test_registry_statistics(registry, evidence):

    registry.register(evidence)

    statistics = registry.get_statistics()

    assert statistics["total_evidence"] == 1

    assert statistics["unique_evidence"] == 1

    assert statistics["duplicate_evidence"] == 0

    assert statistics["evidence_by_type"]["LOG"] == 1

    assert (
        statistics["evidence_by_service"]
        ["database-service"] == 1
    )


def test_empty_registry_statistics(registry):

    statistics = registry.get_statistics()

    assert statistics["total_evidence"] == 0

    assert statistics["unique_evidence"] == 0


def test_returned_evidence_isolated(
    registry,
    evidence,
):

    registry.register(evidence)

    result = registry.get_by_id(
        evidence.evidence_id
    )

    result.description = "Modified description"

    original = registry.get_by_id(
        evidence.evidence_id
    )

    assert original.description == (
        "Database connection failed"
    )


def test_repeated_agent_execution():

    state = InvestigationState(
        investigation_result={
            "summary": {
                "total_traces": 1,
                "failed_traces": 0,
                "healthy_traces": 1,
                "warning_traces": 0,
            },
            "trace_analysis": {
                "total_traces": 1,
            },
            "service_graph": {
                "total_nodes": 2,
                "total_edges": 1,
            },
            "failure_propagation": {
                "investigations": [],
            },
            "anomaly_detection": {
                "status": "NO_ANOMALIES_DETECTED",
                "anomalies": [],
            },
        }
    )

    agent = EvidenceCollectionAgent()

    first = agent.execute(state)

    assert first.is_successful

    initial_count = len(state.evidence)

    assert initial_count == 2

    second = agent.execute(state)

    assert second.is_successful

    assert len(state.evidence) == initial_count

    assert second.output["new_evidence"] == 0