from functools import lru_cache
from pathlib import Path

import joblib
import numpy as np

from ml.feature_schema import (
    FEATURE_NAMES,
    FEATURE_SCHEMA_VERSION,
)


MODEL_DIRECTORY = (
    Path(__file__).resolve().parents[1] / "models"
)

MODEL_PATH = MODEL_DIRECTORY / "anomaly_model.joblib"


class ModelUnavailableError(RuntimeError):
    pass


@lru_cache(maxsize=1)
def load_anomaly_model():

    if not MODEL_PATH.exists():

        raise ModelUnavailableError(
            "Trained anomaly model not found. "
            "Run python -m ml.model_trainer first."
        )

    try:

        bundle = joblib.load(MODEL_PATH)

    except Exception as error:

        raise ModelUnavailableError(
            "Unable to load anomaly model"
        ) from error

    required_fields = {
        "model",
        "model_version",
        "feature_schema_version",
        "algorithm",
        "feature_set",
        "feature_names",
        "threshold",
    }

    if not isinstance(bundle, dict):

        raise ModelUnavailableError(
            "Invalid model bundle"
        )

    if not required_fields.issubset(bundle):

        raise ModelUnavailableError(
            "Model bundle contains missing fields"
        )

    if (
        bundle["feature_schema_version"]
        != FEATURE_SCHEMA_VERSION
    ):

        raise ModelUnavailableError(
            "Feature schema version mismatch"
        )

    feature_names = bundle["feature_names"]

    if (
        not isinstance(feature_names, (list, tuple))
        or not feature_names
        or len(feature_names) != len(set(feature_names))
        or any(
            name not in FEATURE_NAMES
            for name in feature_names
        )
    ):

        raise ModelUnavailableError(
            "Invalid model feature configuration"
        )

    model = bundle["model"]

    if not callable(
        getattr(model, "score_samples", None)
    ):

        raise ModelUnavailableError(
            "Model does not support anomaly scoring"
        )

    if getattr(
        model, "n_features_in_", None
    ) != len(feature_names):

        raise ModelUnavailableError(
            "Model feature count mismatch"
        )

    try:

        threshold = float(bundle["threshold"])

    except (TypeError, ValueError) as error:

        raise ModelUnavailableError(
            "Invalid anomaly threshold"
        ) from error

    if not np.isfinite(threshold):

        raise ModelUnavailableError(
            "Invalid anomaly threshold"
        )

    bundle["threshold"] = threshold

    return bundle


def get_model_information():

    bundle = load_anomaly_model()

    return {
        "status": "AVAILABLE",
        "model_version": bundle["model_version"],
        "algorithm": bundle["algorithm"],
        "feature_schema_version": (
            bundle["feature_schema_version"]
        ),
        "feature_set": bundle["feature_set"],
        "feature_names": list(
            bundle["feature_names"]
        ),
        "threshold": bundle["threshold"],
    }


def reload_anomaly_model():

    load_anomaly_model.cache_clear()

    return load_anomaly_model()


if __name__ == "__main__":

    import json

    print(
        json.dumps(
            get_model_information(),
            indent=4,
        )
    )