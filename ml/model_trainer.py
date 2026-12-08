import json
from pathlib import Path
from time import perf_counter

import joblib
import numpy as np
import pandas as pd

from ml.anomaly_detector import (
    FEATURE_SETS,
    create_model,
    calculate_anomaly_scores,
)

from ml.model_evaluator import (
    find_best_threshold,
    evaluate_model,
    evaluate_anomaly_categories,
)

from ml.feature_schema import FEATURE_SCHEMA_VERSION

from ml.dataset_builder import validate_dataset_separation


PROJECT_ROOT = Path(__file__).resolve().parents[1]

DATASET_DIRECTORY = PROJECT_ROOT / "datasets"

MODEL_DIRECTORY = PROJECT_ROOT / "models"

MODEL_VERSION = "1.0.0"


MODEL_CONFIGURATIONS = [
    {
        "algorithm": "isolation_forest",
        "parameters": {
            "n_estimators": 100,
            "max_samples": 256,
        },
    },
    {
        "algorithm": "isolation_forest",
        "parameters": {
            "n_estimators": 200,
            "max_samples": 512,
        },
    },
    {
        "algorithm": "isolation_forest",
        "parameters": {
            "n_estimators": 300,
            "max_samples": 1024,
        },
    },
    {
        "algorithm": "local_outlier_factor",
        "parameters": {
            "n_neighbors": 20,
        },
    },
    {
        "algorithm": "local_outlier_factor",
        "parameters": {
            "n_neighbors": 35,
        },
    },
    {
        "algorithm": "one_class_svm",
        "parameters": {
            "nu": 0.03,
        },
    },
    {
        "algorithm": "one_class_svm",
        "parameters": {
            "nu": 0.10,
        },
    },
]


def load_dataset(name):

    file_path = (
        DATASET_DIRECTORY / f"{name}_dataset.csv"
    )

    if not file_path.exists():
        raise FileNotFoundError(
            f"Dataset not found: {file_path}"
        )

    dataset = pd.read_csv(
        file_path,
        dtype={"trace_id": str},
    )

    if dataset.empty:
        raise ValueError(
            f"{name} dataset is empty"
        )

    if dataset.isnull().any().any():
        raise ValueError(
            f"{name} dataset contains missing values"
        )

    if not dataset["label"].isin([0, 1]).all():
        raise ValueError(
            f"{name} dataset contains invalid labels"
        )

    if not dataset["trace_id"].is_unique:
        raise ValueError(
            f"{name} dataset contains duplicate trace IDs"
        )

    return dataset


def get_feature_matrix(dataset, feature_names):

    matrix = dataset[feature_names].to_numpy(
        dtype=float
    )

    if not np.isfinite(matrix).all():
        raise ValueError(
            "Feature matrix contains non-finite values"
        )

    return matrix


def train_models():

    training = load_dataset("training")

    validation = load_dataset("validation")

    if not training["label"].eq(0).all():
        raise ValueError(
            "Training dataset must contain only normal traces"
        )

    if set(training["trace_id"]) & set(
        validation["trace_id"]
    ):
        raise ValueError(
            "Training and validation datasets overlap"
        )

    if validation["label"].nunique() != 2:
        raise ValueError(
            "Validation requires normal and anomalous traces"
        )

    MODEL_DIRECTORY.mkdir(
        parents=True,
        exist_ok=True,
    )

    comparison_results = []

    best_model = None

    best_result = None

    best_selection_key = None

    validation_labels = validation[
        "label"
    ].to_numpy()

    for feature_set_name, feature_names in (
        FEATURE_SETS.items()
    ):

        training_features = get_feature_matrix(
            training,
            feature_names,
        )

        validation_features = get_feature_matrix(
            validation,
            feature_names,
        )

        for configuration in MODEL_CONFIGURATIONS:

            algorithm = configuration["algorithm"]

            parameters = configuration["parameters"]

            print(
                f"\nTraining {algorithm} "
                f"with {feature_set_name} features"
            )

            start_time = perf_counter()

            model = create_model(
                algorithm,
                parameters,
            )

            model.fit(training_features)

            training_time = (
                perf_counter() - start_time
            )

            validation_scores = (
                calculate_anomaly_scores(
                    model,
                    validation_features,
                )
            )

            threshold = find_best_threshold(
                validation_labels,
                validation_scores,
            )

            metrics = evaluate_model(
                validation_labels,
                validation_scores,
                threshold,
            )

            result = {
                "algorithm": algorithm,
                "parameters": parameters,
                "feature_set": feature_set_name,
                "feature_names": feature_names,
                "threshold": threshold,
                "training_time_seconds": round(
                    training_time, 4
                ),
                "validation_metrics": metrics,
            }

            comparison_results.append(result)

            print(
                "Validation F1:",
                round(metrics["f1_score"], 4),
            )

            print(
                "Validation ROC-AUC:",
                round(metrics["roc_auc"], 4),
            )

            selection_key = (
                metrics["f1_score"],
                metrics["roc_auc"],
                -metrics["false_positive_rate"],
            )

            if (
                best_selection_key is None
                or selection_key > best_selection_key
            ):

                best_selection_key = selection_key

                best_model = model

                best_result = result

    # Final test evaluation after model selection
    testing = load_dataset("testing")

    validate_dataset_separation(
        training,
        validation,
        testing,
    )

    if testing["label"].nunique() != 2:
        raise ValueError(
            "Testing requires normal and anomalous traces"
        )

    testing_features = get_feature_matrix(
        testing,
        best_result["feature_names"],
    )

    testing_labels = testing["label"].to_numpy()

    testing_scores = calculate_anomaly_scores(
        best_model,
        testing_features,
    )

    test_metrics = evaluate_model(
        testing_labels,
        testing_scores,
        best_result["threshold"],
    )

    category_metrics = evaluate_anomaly_categories(
        testing,
        testing_scores,
        best_result["threshold"],
    )

    report = {
        "model_version": MODEL_VERSION,
        "feature_schema_version": FEATURE_SCHEMA_VERSION,
        "training_records": len(training),
        "validation_records": len(validation),
        "testing_records": len(testing),
        "models_compared": len(comparison_results),
        "best_configuration": best_result,
        "test_metrics": test_metrics,
        "anomaly_category_metrics": category_metrics,
        "comparison_results": comparison_results,
    }

    model_bundle = {
        "model": best_model,
        "model_version": MODEL_VERSION,
        "feature_schema_version": FEATURE_SCHEMA_VERSION,
        "algorithm": best_result["algorithm"],
        "feature_set": best_result["feature_set"],
        "feature_names": best_result["feature_names"],
        "threshold": best_result["threshold"],
    }

    joblib.dump(
        model_bundle,
        MODEL_DIRECTORY / "anomaly_model.joblib",
    )

    with open(
        MODEL_DIRECTORY / "evaluation_report.json",
        "w",
        encoding="utf-8",
    ) as file:

        json.dump(
            report,
            file,
            indent=4,
            allow_nan=False,
        )

    comparison_table = []

    for result in comparison_results:

        metrics = result["validation_metrics"]

        comparison_table.append({
            "algorithm": result["algorithm"],
            "feature_set": result["feature_set"],
            "parameters": json.dumps(
                result["parameters"]
            ),
            "threshold": result["threshold"],
            "precision": metrics["precision"],
            "recall": metrics["recall"],
            "f1_score": metrics["f1_score"],
            "roc_auc": metrics["roc_auc"],
            "false_positive_rate": metrics[
                "false_positive_rate"
            ],
            "training_time_seconds": result[
                "training_time_seconds"
            ],
        })

    pd.DataFrame(
        comparison_table
    ).sort_values(
        "f1_score",
        ascending=False,
    ).to_csv(
        MODEL_DIRECTORY / "model_comparison.csv",
        index=False,
    )

    print("\n" + "=" * 60)

    print("BEST MODEL")

    print("=" * 60)

    print("Algorithm:", best_result["algorithm"])

    print("Feature set:", best_result["feature_set"])

    print("Parameters:", best_result["parameters"])

    print("Threshold:", best_result["threshold"])

    print("\nFINAL TEST PERFORMANCE")

    for name, value in test_metrics.items():

        if isinstance(value, float):

            print(f"{name}: {value:.4f}")

        else:

            print(f"{name}: {value}")

    print("\nANOMALY CATEGORY PERFORMANCE")

    for category, metrics in category_metrics.items():

        print(category, metrics)

    print("\nModel and evaluation files saved.")

    return report


if __name__ == "__main__":

    train_models()