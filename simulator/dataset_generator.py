from datetime import datetime

from simulator.scenario_registry import execute_scenario
from simulator.noise_generator import generate_background_noise


def generate_mixed_dataset(
    scenario_name: str,
    noise_count: int = 20
) -> list[dict]:

    incident_logs = execute_scenario(scenario_name)

    start_time = datetime.fromisoformat(
        incident_logs[0]["timestamp"]
    )

    end_time = datetime.fromisoformat(
        incident_logs[-1]["timestamp"]
    )

    background_logs = generate_background_noise(
        count=noise_count,
        start_time=start_time,
        end_time=end_time
    )

    mixed_logs = incident_logs + background_logs

    return sorted(
        mixed_logs,
        key=lambda log: datetime.fromisoformat(log["timestamp"])
    )