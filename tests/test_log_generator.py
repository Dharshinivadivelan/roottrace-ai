from simulator.log_generator import generate_log, generate_trace_id
from datetime import datetime, timezone
from uuid import UUID

def test_generate_log():

    trace_id = generate_trace_id()

    log = generate_log(
        service="database-service",
        level="ERROR",
        message="Database connection failed",
        trace_id=trace_id
    )

    assert log["service"] == "database-service"
    assert log["level"] == "ERROR"
    assert log["message"] == "Database connection failed"
    assert log["trace_id"] == trace_id
    assert "timestamp" in log

def test_trace_id_format():

    trace_id = generate_trace_id()

    assert len(trace_id) == 32
    assert UUID(trace_id).version == 4


def test_trace_id_uniqueness():

    trace_ids = {
        generate_trace_id()
        for _ in range(100)
    }

    assert len(trace_ids) == 100    

def test_default_timestamp():

    log = generate_log(
        service="api-gateway",
        level="INFO",
        message="Request received"
    )

    timestamp = datetime.fromisoformat(log["timestamp"])

    assert timestamp.tzinfo is not None
    assert timestamp.utcoffset().total_seconds() == 0


def test_custom_timestamp():

    custom_time = datetime(
        2026, 1, 1, 10, 0, 0,
        tzinfo=timezone.utc
    )

    log = generate_log(
        service="api-gateway",
        level="INFO",
        message="Request received",
        timestamp=custom_time
    )

    assert log["timestamp"] == custom_time.isoformat()    