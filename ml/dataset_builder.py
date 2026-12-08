from pathlib import Path
from random import Random

import pandas as pd

from ml.baseline_generator import generate_baseline_dataset
from ml.anomaly_generator import generate_anomaly_dataset
from ml.feature_extractor import (
    extract_dataset_features,
    extract_trace_features,
)
from ml.feature_schema import FEATURE_NAMES


DATASET_DIRECTORY = Path(__file__).resolve().parents[1] / "datasets"

DATASET_COLUMNS = [
    "trace_id",
    *FEATURE_NAMES,
    "label",
    "anomaly_type",
]


def build_normal_records(
    trace_count: int,
    seed: int,
) -> list[dict]:

    logs = generate_baseline_dataset(
        trace_count=trace_count,
        seed=seed,
    )

    features = extract_dataset_features(logs)
    print("Expected traces:", trace_count)
    print("Generated logs:", len(logs))
    print("Unique trace IDs:", len(set(log["trace_id"] for log in logs)))
    print("Extracted features:", len(features))

    records = []

    for feature in features:

        record = {
            "trace_id": feature.trace_id,
            **feature.to_feature_dict(),
            "label": 0,
            "anomaly_type": "normal",
        }

        records.append(record)

    if len(records) != trace_count:
        raise ValueError(
            "Generated normal trace count mismatch"
        )

    return records


def build_anomaly_records(
    trace_count: int,
    seed: int,
) -> list[dict]:

    anomalies = generate_anomaly_dataset(
        trace_count=trace_count,
        seed=seed,
    )

    records = []

    for anomaly in anomalies:

        features = extract_trace_features(
            trace_id=anomaly["trace_id"],
            logs=anomaly["logs"],
        )

        record = {
            "trace_id": features.trace_id,
            **features.to_feature_dict(),
            "label": anomaly["label"],
            "anomaly_type": anomaly["anomaly_type"],
        }

        records.append(record)

    if len(records) != trace_count:
        raise ValueError(
            "Generated anomaly trace count mismatch"
        )

    return records


def build_dataset(
    normal_count: int,
    anomaly_count: int,
    seed: int,
) -> pd.DataFrame:

    records = []

    if normal_count > 0:

        records.extend(
            build_normal_records(
                trace_count=normal_count,
                seed=seed,
            )
        )

    if anomaly_count > 0:

        records.extend(
            build_anomaly_records(
                trace_count=anomaly_count,
                seed=seed + 1,
            )
        )

    rng = Random(seed + 2)
    rng.shuffle(records)

    dataset = pd.DataFrame(
        records,
        columns=DATASET_COLUMNS,
    )

    if dataset.empty:
        raise ValueError("Dataset cannot be empty")

    if dataset.isnull().any().any():
        raise ValueError("Dataset contains missing values")

    if dataset["trace_id"].duplicated().any():
        raise ValueError("Duplicate trace IDs detected")

    return dataset


def validate_dataset_separation(
    training: pd.DataFrame,
    validation: pd.DataFrame,
    testing: pd.DataFrame,
) -> None:

    training_ids = set(training["trace_id"])
    validation_ids = set(validation["trace_id"])
    testing_ids = set(testing["trace_id"])

    if training_ids & validation_ids:
        raise ValueError(
            "Training and validation datasets overlap"
        )

    if training_ids & testing_ids:
        raise ValueError(
            "Training and testing datasets overlap"
        )

    if validation_ids & testing_ids:
        raise ValueError(
            "Validation and testing datasets overlap"
        )

    if not training["label"].eq(0).all():
        raise ValueError(
            "Training dataset must contain only normal traces"
        )


def build_all_datasets() -> dict:

    training = build_dataset(
        normal_count=2000,
        anomaly_count=0,
        seed=42,
    )

    validation = build_dataset(
        normal_count=300,
        anomaly_count=210,
        seed=100,
    )

    testing = build_dataset(
        normal_count=500,
        anomaly_count=350,
        seed=200,
    )

    validate_dataset_separation(
        training,
        validation,
        testing,
    )

    return {
        "training": training,
        "validation": validation,
        "testing": testing,
    }


def save_datasets(datasets: dict) -> None:

    DATASET_DIRECTORY.mkdir(
        parents=True,
        exist_ok=True,
    )

    for name, dataset in datasets.items():

        file_path = (
            DATASET_DIRECTORY / f"{name}_dataset.csv"
        )

        dataset.to_csv(
            file_path,
            index=False,
        )

        print(f"Saved: {file_path}")
        print(f"Records: {len(dataset)}")


def print_dataset_summary(datasets: dict) -> None:

    for name, dataset in datasets.items():

        print(f"\n{'=' * 50}")
        print(f"{name.upper()} DATASET")
        print(f"{'=' * 50}")

        print("Total records:", len(dataset))

        print(
            "Normal traces:",
            int((dataset["label"] == 0).sum()),
        )

        print(
            "Anomalous traces:",
            int((dataset["label"] == 1).sum()),
        )

        print("Numerical features:", len(FEATURE_NAMES))

        print("\nCategory distribution:")

        print(
            dataset["anomaly_type"].value_counts()
        )


if __name__ == "__main__":

    datasets = build_all_datasets()

    save_datasets(datasets)

    print_dataset_summary(datasets)

    print("\nDataset preparation completed successfully.")