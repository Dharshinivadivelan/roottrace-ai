from simulator.incident_simulator import (
    simulate_database_failure,
    simulate_payment_failure,
    simulate_api_timeout,
    simulate_authentication_failure,
    simulate_successful_request
)


SCENARIO_REGISTRY = {
    "database_failure": simulate_database_failure,
    "payment_failure": simulate_payment_failure,
    "api_timeout": simulate_api_timeout,
    "authentication_failure": simulate_authentication_failure,
    "successful_request": simulate_successful_request
}

def execute_scenario(scenario_name: str) -> list:
    if scenario_name not in SCENARIO_REGISTRY:
        raise ValueError(f"Invalid scenario: {scenario_name}")

    scenario_function = SCENARIO_REGISTRY[scenario_name]

    return scenario_function()