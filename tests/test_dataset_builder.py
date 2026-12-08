import pytest

from ml.dataset_builder import (
    build_dataset,
    validate_dataset_separation,
    DATASET_COLUMNS,
)

from ml.feature_schema import FEATURE_NAMES


@pytest.fixture
def normal_dataset():

    return build_dataset(
        normal_count=20,
        anomaly_count=0,
        seed=42,
    )


@pytest.fixture
def mixed_dataset():

    return build_dataset(
        normal_count=20,
        anomaly_count=14,
        seed=100,
    )


def test_normal_dataset_size(normal_dataset):

    assert len(normal_dataset) == 20


def test_normal_labels(normal_dataset):

    assert normal_dataset["label"].eq(0).all()


def test_normal_error_counts(normal_dataset):

    assert normal_dataset["error_count"].eq(0).all()


def test_mixed_dataset_size(mixed_dataset):

    assert len(mixed_dataset) == 34


def test_mixed_label_distribution(mixed_dataset):

    assert (mixed_dataset["label"] == 0).sum() == 20
    assert (mixed_dataset["label"] == 1).sum() == 14


def test_dataset_columns(mixed_dataset):

    assert list(mixed_dataset.columns) == DATASET_COLUMNS


def test_feature_count(mixed_dataset):

    assert len(mixed_dataset[list(FEATURE_NAMES)].columns) == 12


def test_no_missing_values(mixed_dataset):

    assert not mixed_dataset.isnull().any().any()


def test_unique_trace_ids(mixed_dataset):

    assert mixed_dataset["trace_id"].is_unique


def test_anomaly_categories(mixed_dataset):

    anomalies = mixed_dataset[
        mixed_dataset["label"] == 1
    ]

    counts = anomalies["anomaly_type"].value_counts()

    assert len(counts) == 7
    assert counts.eq(2).all()


def test_anomalies_without_errors(mixed_dataset):

    anomalies = mixed_dataset[
        mixed_dataset["label"] == 1
    ]

    assert (anomalies["error_count"] == 0).sum() == 12


def test_dataset_reproducibility():

    first = build_dataset(10, 7, 42)
    second = build_dataset(10, 7, 42)

    assert first.equals(second)


def test_empty_dataset_rejected():

    with pytest.raises(ValueError):

        build_dataset(0, 0, 42)


def test_valid_dataset_separation():

    training = build_dataset(10, 0, 42)
    validation = build_dataset(10, 7, 100)
    testing = build_dataset(10, 7, 200)

    validate_dataset_separation(
        training,
        validation,
        testing,
    )


def test_overlapping_datasets_rejected():

    training = build_dataset(10, 0, 42)
    validation = training.copy()
    testing = build_dataset(10, 7, 200)

    with pytest.raises(ValueError):

        validate_dataset_separation(
            training,
            validation,
            testing,
        )


def test_anomalous_training_data_rejected():

    training = build_dataset(10, 7, 42)
    validation = build_dataset(10, 7, 100)
    testing = build_dataset(10, 7, 200)

    with pytest.raises(ValueError):

        validate_dataset_separation(
            training,
            validation,
            testing,
        )