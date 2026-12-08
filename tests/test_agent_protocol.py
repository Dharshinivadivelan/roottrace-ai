import pytest

from pydantic import ValidationError

from agents.agent_schema import (
    AgentName,
    AgentExecutionStatus,
)

from agents.agent_protocol import (
    AgentRequest,
    AgentResponse,
    create_success_response,
    create_failure_response,
    create_skipped_response,
)


@pytest.fixture
def request_data():

    return AgentRequest(
        investigation_id="investigation-001",
        agent_name=AgentName.EVIDENCE,
    )


def test_agent_request(request_data):

    assert (
        request_data.investigation_id
        == "investigation-001"
    )

    assert request_data.iteration == 0

    assert request_data.context == {}


def test_unique_request_ids():

    first = AgentRequest(
        investigation_id="test",
        agent_name=AgentName.EVIDENCE,
    )

    second = AgentRequest(
        investigation_id="test",
        agent_name=AgentName.EVIDENCE,
    )

    assert first.request_id != second.request_id


def test_invalid_iteration():

    with pytest.raises(ValidationError):

        AgentRequest(
            investigation_id="test",
            agent_name=AgentName.EVIDENCE,
            iteration=-1,
        )


def test_invalid_agent_name():

    with pytest.raises(ValidationError):

        AgentRequest(
            investigation_id="test",
            agent_name="unknown_agent",
        )


def test_success_response(request_data):

    response = create_success_response(
        request=request_data,
        output={"total_evidence": 5},
    )

    assert response.is_successful is True

    assert (
        response.status
        == AgentExecutionStatus.SUCCESS
    )

    assert response.output["total_evidence"] == 5

    assert response.error is None


def test_failure_response(request_data):

    response = create_failure_response(
        request=request_data,
        error="Processing failed",
    )

    assert response.is_successful is False

    assert (
        response.status
        == AgentExecutionStatus.FAILED
    )

    assert response.error == "Processing failed"


def test_skipped_response(request_data):

    response = create_skipped_response(
        request=request_data,
        reason="No evidence available",
    )

    assert (
        response.status
        == AgentExecutionStatus.SKIPPED
    )

    assert response.is_successful is False

    assert response.error is None


def test_response_request_link(request_data):

    response = create_success_response(
        request_data
    )

    assert (
        response.request_id
        == request_data.request_id
    )

    assert (
        response.investigation_id
        == request_data.investigation_id
    )

    assert (
        response.agent_name
        == request_data.agent_name
    )


def test_failed_response_requires_error(
    request_data,
):

    with pytest.raises(ValidationError):

        AgentResponse(
            request_id=request_data.request_id,
            investigation_id=(
                request_data.investigation_id
            ),
            agent_name=request_data.agent_name,
            status=AgentExecutionStatus.FAILED,
        )


def test_success_response_cannot_have_error(
    request_data,
):

    with pytest.raises(ValidationError):

        AgentResponse(
            request_id=request_data.request_id,
            investigation_id=(
                request_data.investigation_id
            ),
            agent_name=request_data.agent_name,
            status=AgentExecutionStatus.SUCCESS,
            error="Unexpected error",
        )


def test_negative_duration(request_data):

    with pytest.raises(ValidationError):

        create_success_response(
            request=request_data,
            duration_ms=-1,
        )


def test_response_serialization(request_data):

    response = create_success_response(
        request_data
    )

    result = response.model_dump(mode="json")

    assert result["status"] == "SUCCESS"

    assert result["agent_name"] == "evidence_agent"