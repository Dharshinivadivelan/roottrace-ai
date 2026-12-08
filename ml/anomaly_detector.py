from sklearn.ensemble import IsolationForest
from sklearn.neighbors import LocalOutlierFactor
from sklearn.svm import OneClassSVM
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline

from ml.feature_schema import FEATURE_NAMES


FULL_FEATURES = list(FEATURE_NAMES)

BEHAVIOUR_FEATURES = [
    "duration_ms",
    "log_count",
    "service_count",
    "service_transition_count",
    "max_event_gap_ms",
    "avg_event_gap_ms",
    "unique_message_ratio",
]

FEATURE_SETS = {
    "full": FULL_FEATURES,
    "behaviour": BEHAVIOUR_FEATURES,
}


def create_model(
    algorithm: str,
    parameters: dict | None = None,
):
    parameters = parameters or {}

    if algorithm == "isolation_forest":

        config = {
            "n_estimators": 200,
            "max_samples": "auto",
            "contamination": "auto",
            "random_state": 42,
            "n_jobs": -1,
        }

        config.update(parameters)

        return IsolationForest(**config)

    if algorithm == "local_outlier_factor":

        config = {
            "n_neighbors": 20,
            "novelty": True,
            "contamination": "auto",
        }

        config.update(parameters)

        return Pipeline([
            ("scaler", StandardScaler()),
            ("model", LocalOutlierFactor(**config)),
        ])

    if algorithm == "one_class_svm":

        config = {
            "kernel": "rbf",
            "gamma": "scale",
            "nu": 0.05,
        }

        config.update(parameters)

        return Pipeline([
            ("scaler", StandardScaler()),
            ("model", OneClassSVM(**config)),
        ])

    raise ValueError(
        f"Unsupported algorithm: {algorithm}"
    )


def calculate_anomaly_scores(model, features):
    """
    Higher score indicates more anomalous behaviour.
    Scores are not probabilities.
    """

    return -model.score_samples(features)
    