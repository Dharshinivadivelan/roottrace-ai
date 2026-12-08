from random import uniform
from datetime import datetime, timezone, timedelta


def randomize_duration(
    base_duration: int,
    variation: float = 0.20
) -> int:

    lower_bound = base_duration * (1 - variation)
    upper_bound = base_duration * (1 + variation)

    return int(uniform(lower_bound, upper_bound))


def generate_timeline(
    base_delays: list[int],
    variation: float = 0.20
) -> list[datetime]:

    randomized_delays = [
        randomize_duration(delay, variation)
        for delay in base_delays
    ]

    total_duration = sum(randomized_delays)

    start_time = datetime.now(timezone.utc) - timedelta(
        milliseconds=total_duration
    )

    timestamps = [start_time]

    current_time = start_time

    for delay in randomized_delays:
        current_time += timedelta(milliseconds=delay)
        timestamps.append(current_time)

    return timestamps