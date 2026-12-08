import pytest
from datetime import datetime, timezone, timedelta

from simulator.noise_generator import generate_background_noise


@pytest.mark.parametrize("count", [0, 1, 10, 100])
def test_noise_log_count(count):

    logs = generate_background_noise(count)

    assert len(logs) == count


def test_noise_trace_uniqueness():

    logs = generate_background_noise(100)

    trace_ids = {
        log["trace_id"] for log in logs
    }

    assert len(trace_ids) == 100


def test_noise_log_levels():

    logs = generate_background_noise(50)

    assert all(
        log["level"] in {"INFO", "WARNING"}
        for log in logs
    )


def test_noise_time_window():

    end_time = datetime.now(timezone.utc)
    start_time = end_time - timedelta(seconds=5)

    logs = generate_background_noise(
        count=20,
        start_time=start_time,
        end_time=end_time
    )

    timestamps = [
        datetime.fromisoformat(log["timestamp"])
        for log in logs
    ]

    assert all(
        start_time <= timestamp <= end_time
        for timestamp in timestamps
    )


def test_noise_chronological_order():

    logs = generate_background_noise(50)

    timestamps = [
        datetime.fromisoformat(log["timestamp"])
        for log in logs
    ]

    assert timestamps == sorted(timestamps)


def test_negative_noise_count():

    with pytest.raises(
        ValueError,
        match="Log count cannot be negative"
    ):
        generate_background_noise(-5)


def test_invalid_time_window():

    start_time = datetime.now(timezone.utc)
    end_time = start_time - timedelta(seconds=5)

    with pytest.raises(
        ValueError,
        match="Start time cannot be after end time"
    ):
        generate_background_noise(
            count=10,
            start_time=start_time,
            end_time=end_time
        )