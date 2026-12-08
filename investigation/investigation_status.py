def determine_combined_status(
    existing_status: str,
    anomaly_detection: dict,
) -> str:

    ml_status = anomaly_detection.get("status")

    if existing_status in {
        "NO_DATA",
        "INSUFFICIENT_DATA",
    }:

        return existing_status

    if existing_status == "FAILURE_DETECTED":

        return "FAILURE_DETECTED"

    if ml_status == "ANOMALIES_DETECTED":

        return "ANOMALIES_DETECTED"

    if existing_status == "INCOMPLETE_DATA":

        return "INCOMPLETE_DATA"

    if existing_status == "WARNING_DETECTED":

        return "WARNING_DETECTED"

    if ml_status in {
        "MODEL_UNAVAILABLE",
        "INSUFFICIENT_DATA",
    }:

        return "ML_ANALYSIS_INCOMPLETE"

    return existing_status