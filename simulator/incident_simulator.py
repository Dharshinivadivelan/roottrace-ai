from datetime import datetime, timezone, timedelta
from simulator.log_generator import generate_log, generate_trace_id
from simulator.time_utils import generate_timeline


def simulate_database_failure():
    trace_id = generate_trace_id()

    timestamps = generate_timeline([150, 3050, 150, 150])

    logs = [
        generate_log(
            "api-gateway",
            "INFO",
            "Incoming order request received",
            trace_id=trace_id,
            timestamp=timestamps[0]
        ),
        generate_log(
            "order-service",
            "INFO",
            "Processing customer order",
            trace_id=trace_id,
            timestamp=timestamps[1]
        ),
        generate_log(
            "database-service",
            "ERROR",
            "Database connection failed",
            trace_id=trace_id,
            timestamp=timestamps[2]
        ),
        generate_log(
            "order-service",
            "ERROR",
            "Unable to save order to database",
            trace_id=trace_id,
            timestamp=timestamps[3]
        ),
        generate_log(
            "api-gateway",
            "ERROR",
            "HTTP 503 Service Unavailable",
            trace_id=trace_id,
            timestamp=timestamps[4]
        )
    ]

    return logs

def simulate_payment_failure():
    trace_id = generate_trace_id()

    timestamps = generate_timeline([100, 150, 50, 5000, 50, 50])

    logs = [
        generate_log(
            "api-gateway",
            "INFO",
            "Incoming checkout request received",
            trace_id=trace_id,
            timestamp=timestamps[0]
        ),
        generate_log(
            "order-service",
            "INFO",
            "Order validation successful",
            trace_id=trace_id,
            timestamp=timestamps[1]
        ),
        generate_log(
            "database-service",
            "INFO",
            "Order record saved successfully",
            trace_id=trace_id,
            timestamp=timestamps[2]
        ),
        generate_log(
            "payment-service",
            "INFO",
            "Initiating payment transaction",
            trace_id=trace_id,
            timestamp=timestamps[3]
        ),
        generate_log(
            "payment-service",
            "ERROR",
            "External payment provider connection timeout",
            trace_id=trace_id,
            timestamp=timestamps[4]
        ),
        generate_log(
            "order-service",
            "ERROR",
            "Transaction cancelled due to payment failure",
            trace_id=trace_id,
            timestamp=timestamps[5]
        ),
        generate_log(
            "api-gateway",
            "ERROR",
            "HTTP 502 Bad Gateway",
            trace_id=trace_id,
            timestamp=timestamps[6]
        )
    ]

    return logs

def simulate_api_timeout():
    trace_id = generate_trace_id()

    timestamps = generate_timeline([100, 4900, 5100, 100])

    logs = [
        generate_log(
            "api-gateway",
            "INFO",
            "Product details request received",
            trace_id=trace_id,
            timestamp=timestamps[0]
        ),
        generate_log(
            "product-service",
            "INFO",
            "Fetching product information",
            trace_id=trace_id,
            timestamp=timestamps[1]
        ),
        generate_log(
            "inventory-service",
            "WARNING",
            "Inventory response latency exceeds threshold",
            trace_id=trace_id,
            timestamp=timestamps[2]
        ),
        generate_log(
            "product-service",
            "ERROR",
            "Inventory service request timed out",
            trace_id=trace_id,
            timestamp=timestamps[3]
        ),
        generate_log(
            "api-gateway",
            "ERROR",
            "HTTP 504 Gateway Timeout",
            trace_id=trace_id,
            timestamp=timestamps[4]
        )
    ]

    return logs

def simulate_authentication_failure():
    trace_id = generate_trace_id()

    timestamps = generate_timeline([100, 150, 50, 100])

    logs = [
        generate_log(
            "api-gateway",
            "INFO",
            "Protected resource request received",
            trace_id=trace_id,
            timestamp=timestamps[0]
        ),
        generate_log(
            "auth-service",
            "INFO",
            "Validating access token",
            trace_id=trace_id,
            timestamp=timestamps[1]
        ),
        generate_log(
            "auth-service",
            "WARNING",
            "Access token has expired",
            trace_id=trace_id,
            timestamp=timestamps[2]
        ),
        generate_log(
            "auth-service",
            "WARNING",
            "Authentication rejected",
            trace_id=trace_id,
            timestamp=timestamps[3]
        ),
        generate_log(
            "api-gateway",
            "WARNING",
            "HTTP 401 Unauthorized",
            trace_id=trace_id,
            timestamp=timestamps[4]
        )
    ]

    return logs

def simulate_successful_request():
    trace_id = generate_trace_id()

    timestamps = generate_timeline([100, 150, 400, 100, 100])

    logs = [
        generate_log(
            "api-gateway",
            "INFO",
            "Incoming checkout request received",
            trace_id=trace_id,
            timestamp=timestamps[0]
        ),
        generate_log(
            "order-service",
            "INFO",
            "Order validation successful",
            trace_id=trace_id,
            timestamp=timestamps[1]
        ),
        generate_log(
            "database-service",
            "INFO",
            "Order record saved successfully",
            trace_id=trace_id,
            timestamp=timestamps[2]
        ),
        generate_log(
            "payment-service",
            "INFO",
            "Payment transaction successful",
            trace_id=trace_id,
            timestamp=timestamps[3]
        ),
        generate_log(
            "order-service",
            "INFO",
            "Customer order confirmed",
            trace_id=trace_id,
            timestamp=timestamps[4]
        ),
        generate_log(
            "api-gateway",
            "INFO",
            "HTTP 200 OK",
            trace_id=trace_id,
            timestamp=timestamps[5]
        )
    ]

    return logs