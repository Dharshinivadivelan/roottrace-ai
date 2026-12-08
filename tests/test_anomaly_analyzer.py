from datetime import datetime, timezone
from random import Random

import numpy as np
import pytest

from ml import anomaly_analyzer
from ml.model_manager import ModelUnavailableError
from ml.baseline_generator import generate_normal_trace


class FakeModel:

    def score_samples(self, matrix):

        return np.array(
            [-0.8] * len(matrix)
        )


@pytest.fixture
def mock_model(monkeypatch):

    bundle = {
        "model": FakeModel(),
        "model_version": "1.0.0",
        "algorithm": "test_model",
        "feature_set": "behaviour",
        "feature_names": [
            "duration_ms",
            "log_count",
        ],
        "threshold": 0.5,
    }

    monkeypatch.setattr(
        anomaly_analyzer,
        "load_anomaly_model",
        lambda: bundle,
    )

    monkeypatch.setattr(
        anomaly_analyzer,
        "explain_anomaly",
        lambda features, names: [],
    )

    return bundle


@pytest.fixture
def sample_logs():

    return generate_normal_trace(
        workflow="order_processing",
        start_time=datetime(
            2026, 1, 1,
            tzinfo=timezone.utc,
        ),
        rng=Random(42),
    )


def test_anomaly_prediction(
    mock_model,
    sample_logs,
):

    result = anomaly_analyzer.analyze_log_anomalies(
        sample_logs
    )

    assert result["status"] == "ANOMALIES_DETECTED"

    assert result["summary"]["anomalous_traces"] == 1


def test_normal_prediction(
    mock_model,
    sample_logs,
):

    mock_model["threshold"] = 0.9

    result = anomaly_analyzer.analyze_log_anomalies(
        sample_logs
    )

    assert result["summary"]["normal_traces"] == 1

    assert result["anomalies"] == []


def test_error_free_anomaly(
    mock_model,
    sample_logs,
):

    result = anomaly_analyzer.analyze_log_anomalies(
        sample_logs
    )

    assert result["summary"]["error_free_anomalies"] == 1


def test_empty_logs(mock_model):

    result = anomaly_analyzer.analyze_log_anomalies(
        []
    )

    assert result["status"] == "NO_DATA"


def test_single_event_trace(
    mock_model,
    sample_logs,
):

    result = anomaly_analyzer.analyze_log_anomalies(
        sample_logs[:1]
    )

    assert result["status"] == "INSUFFICIENT_DATA"

    assert result["summary"]["skipped_traces"] == 1


def test_score_margin(
    mock_model,
    sample_logs,
):

    result = anomaly_analyzer.analyze_log_anomalies(
        sample_logs
    )

    prediction = result["predictions"][0]

    assert prediction["score_margin"] == pytest.approx(
        0.3
    )


def test_missing_model(monkeypatch):

    def unavailable_model():

        raise ModelUnavailableError(
            "Model not found"
        )

    monkeypatch.setattr(
        anomaly_analyzer,
        "load_anomaly_model",
        unavailable_model,
    )

    result = anomaly_analyzer.analyze_log_anomalies(
        []
    )

    assert result["status"] == "MODEL_UNAVAILABLE"