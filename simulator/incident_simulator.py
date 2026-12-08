from simulator.log_generator import generate_log


def simulate_database_failure():
    logs = [
        generate_log(
            "api-gateway",
            "INFO",
            "Incoming order request received"
        ),
        generate_log(
            "order-service",
            "INFO",
            "Processing customer order"
        ),
        generate_log(
            "database-service",
            "ERROR",
            "Database connection failed"
        ),
        generate_log(
            "order-service",
            "ERROR",
            "Unable to save order to database"
        ),
        generate_log(
            "api-gateway",
            "ERROR",
            "HTTP 503 Service Unavailable"
        )
    ]

    return logs