from time import perf_counter

import numpy as np

from investigation.trace_correlator import (
    correlate_traces,
)

from ml.feature_extractor import (
    extract_trace_features,
)

from ml.model_manager import (
    load_anomaly_model,
    ModelUnavailableError,
)

from ml.anomaly_detector import (
    calculate_anomaly_scores,
)

from ml.anomaly_explainer import (
    explain_anomaly,
    BaselineUnavailableError,
)


def predict_trace_anomaly(features):

    bundle = load_anomaly_model()

    feature_values = features.to_feature_dict()

    feature_names = bundle["feature_names"]

    matrix = np.array(
        [[
            feature_values[name]
            for name in feature_names
        ]],
        dtype=float,
    )

    score = float(
        calculate_anomaly_scores(
            bundle["model"],
            matrix,
        )[0]
    )

    if not np.isfinite(score):

        raise ValueError(
            "Model returned an invalid anomaly score"
        )

    threshold = bundle["threshold"]

    is_anomalous = score >= threshold

    indicators = []

    explanation_status = "NOT_REQUIRED"

    if is_anomalous:

        try:

            indicators = explain_anomaly(
                features,
                feature_names,
            )

            explanation_status = (
                "AVAILABLE"
                if indicators
                else "NO_INDIVIDUAL_DEVIATIONS"
            )

        except BaselineUnavailableError:

            explanation_status = (
                "BASELINE_UNAVAILABLE"
            )

    return {
        "trace_id": features.trace_id,
        "prediction": (
            "ANOMALOUS"
            if is_anomalous
            else "NORMAL"
        ),
        "anomaly_score": score,
        "threshold": threshold,
        "score_margin": score - threshold,
        "error_free": features.error_count == 0,
        "explanation_status": explanation_status,
        "indicators": indicators,
        "features": feature_values,
    }


def analyze_log_anomalies(logs: list[dict]):

    start_time = perf_counter()

    try:

        bundle = load_anomaly_model()

    except ModelUnavailableError as error:

        return {
            "status": "MODEL_UNAVAILABLE",
            "message": str(error),
            "anomalies": [],
            "predictions": [],
        }

    traces = correlate_traces(logs)

    predictions = []

    skipped_traces = []

    for trace_id, trace_logs in traces.items():

        if len(trace_logs) < 2:

            skipped_traces.append({
                "trace_id": trace_id,
                "reason": "INSUFFICIENT_LOG_EVENTS",
            })

            continue

        features = extract_trace_features(
            trace_id=trace_id,
            logs=trace_logs,
        )

        prediction = predict_trace_anomaly(
            features
        )

        predictions.append(prediction)

    anomalies = [
        prediction
        for prediction in predictions
        if prediction["prediction"] == "ANOMALOUS"
    ]

    anomalies.sort(
        key=lambda item: item["anomaly_score"],
        reverse=True,
    )

    error_free_anomalies = [
        anomaly
        for anomaly in anomalies
        if anomaly["error_free"]
    ]

    analyzed_count = len(predictions)

    anomaly_count = len(anomalies)

    if not logs:

        status = "NO_DATA"

    elif analyzed_count == 0:

        status = "INSUFFICIENT_DATA"

    elif anomaly_count > 0:

        status = "ANOMALIES_DETECTED"

    else:

        status = "NO_ANOMALIES_DETECTED"

    processing_time = (
        perf_counter() - start_time
    ) * 1000

    return {
        "status": status,
        "model_version": bundle["model_version"],
        "algorithm": bundle["algorithm"],
        "feature_set": bundle["feature_set"],
        "summary": {
            "total_input_logs": len(logs),
            "total_correlated_traces": len(traces),
            "uncorrelated_logs": (
                len(logs)
                - sum(
                    len(trace_logs)
                    for trace_logs in traces.values()
                )
            ),
            "analyzed_traces": analyzed_count,
            "skipped_traces": len(skipped_traces),
            "normal_traces": (
                analyzed_count - anomaly_count
            ),
            "anomalous_traces": anomaly_count,
            "error_free_anomalies": len(
                error_free_anomalies
            ),
            "anomaly_rate": round(
                anomaly_count / analyzed_count,
                4,
            ) if analyzed_count else 0.0,
        },
        "anomalies": anomalies,
        "predictions": predictions,
        "skipped_traces": skipped_traces,
        "processing_time_ms": round(
            processing_time, 3
        ),
    }