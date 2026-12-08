import json

from datetime import datetime, timezone
from random import Random

from ml.baseline_generator import (
    generate_normal_trace,
)

from ml.anomaly_generator import (
    generate_anomalous_trace,
)

from ml.anomaly_analyzer import (
    analyze_log_anomalies,
)


def run_demo():

    rng = Random(500)

    start_time = datetime.now(timezone.utc)

    normal_logs = generate_normal_trace(
        workflow="order_processing",
        start_time=start_time,
        rng=rng,
    )

    latency_anomaly = generate_anomalous_trace(
        workflow="order_processing",
        anomaly_type="silent_latency",
        start_time=start_time,
        rng=rng,
    )

    retry_anomaly = generate_anomalous_trace(
        workflow="payment_processing",
        anomaly_type="excessive_retries",
        start_time=start_time,
        rng=rng,
    )

    error_anomaly = generate_anomalous_trace(
        workflow="authentication",
        anomaly_type="error_burst",
        start_time=start_time,
        rng=rng,
    )

    logs = (
        normal_logs
        + latency_anomaly["logs"]
        + retry_anomaly["logs"]
        + error_anomaly["logs"]
    )

    expected_labels = {
        normal_logs[0]["trace_id"]: "NORMAL",
        latency_anomaly["trace_id"]: "ANOMALOUS",
        retry_anomaly["trace_id"]: "ANOMALOUS",
        error_anomaly["trace_id"]: "ANOMALOUS",
    }

    result = analyze_log_anomalies(logs)

    for prediction in result["predictions"]:

        prediction["expected_prediction"] = (
            expected_labels[prediction["trace_id"]]
        )

    print(
        json.dumps(
            result,
            indent=4,
            allow_nan=False,
        )
    )


if __name__ == "__main__":

    run_demo()