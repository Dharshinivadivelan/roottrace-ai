from functools import lru_cache
from pathlib import Path

import numpy as np
import pandas as pd

from ml.feature_schema import FEATURE_NAMES


DATASET_PATH = (
    Path(__file__).resolve().parents[1]
    / "datasets"
    / "training_dataset.csv"
)


FEATURE_DESCRIPTIONS = {
    "duration_ms": "Observed trace duration",
    "log_count": "Number of log events",
    "service_count": "Number of involved services",
    "info_count": "Informational event count",
    "warning_count": "Warning event count",
    "error_count": "Error event count",
    "error_ratio": "Proportion of error events",
    "warning_ratio": "Proportion of warning events",
    "service_transition_count": "Service transitions",
    "max_event_gap_ms": "Maximum delay between log events",
    "avg_event_gap_ms": "Average delay between log events",
    "unique_message_ratio": "Proportion of unique log messages",
}


class BaselineUnavailableError(RuntimeError):
    pass


@lru_cache(maxsize=1)
def load_baseline_statistics():

    if not DATASET_PATH.exists():

        raise BaselineUnavailableError(
            "Training baseline dataset not found"
        )

    dataset = pd.read_csv(DATASET_PATH)

    if (
        dataset.empty
        or not dataset["label"].eq(0).all()
    ):

        raise BaselineUnavailableError(
            "Invalid normal baseline dataset"
        )

    statistics = {}

    for feature_name in FEATURE_NAMES:

        values = dataset[
            feature_name
        ].to_numpy(dtype=float)

        if not np.isfinite(values).all():

            raise BaselineUnavailableError(
                "Baseline contains invalid feature values"
            )

        statistics[feature_name] = {
            "lower_bound": float(
                np.percentile(values, 1)
            ),
            "upper_bound": float(
                np.percentile(values, 99)
            ),
            "median": float(
                np.median(values)
            ),
        }

    return statistics


def explain_anomaly(
    features,
    feature_names=None,
):

    baseline = load_baseline_statistics()

    feature_values = features.to_feature_dict()

    if feature_names is None:

        feature_names = FEATURE_NAMES

    indicators = []

    for feature_name in feature_names:

        observed = float(
            feature_values[feature_name]
        )

        statistics = baseline[feature_name]

        lower = statistics["lower_bound"]

        upper = statistics["upper_bound"]

        tolerance = 1e-6

        if observed > upper + tolerance:

            direction = "ABOVE_BASELINE"

            deviation = observed - upper

        elif observed < lower - tolerance:

            direction = "BELOW_BASELINE"

            deviation = lower - observed

        else:

            continue

        baseline_range = max(
            upper - lower,
            abs(statistics["median"]),
            1.0,
        )

        deviation_score = (
            deviation / baseline_range
        )

        indicators.append({
            "feature": feature_name,
            "description": FEATURE_DESCRIPTIONS[
                feature_name
            ],
            "observed_value": round(
                observed, 6
            ),
            "baseline_lower": round(
                lower, 6
            ),
            "baseline_upper": round(
                upper, 6
            ),
            "baseline_median": round(
                statistics["median"], 6
            ),
            "direction": direction,
            "deviation_score": round(
                deviation_score, 6
            ),
        })

    indicators.sort(
        key=lambda item: item["deviation_score"],
        reverse=True,
    )

    return indicators[:5]