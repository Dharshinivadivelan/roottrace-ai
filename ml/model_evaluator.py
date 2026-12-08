import numpy as np

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    average_precision_score,
    confusion_matrix,
    precision_recall_curve,
)


def find_best_threshold(labels, scores):

    precision, recall, thresholds = (
        precision_recall_curve(labels, scores)
    )

    if len(thresholds) == 0:
        raise ValueError(
            "Unable to calculate anomaly threshold"
        )

    f1_values = np.divide(
        2 * precision[:-1] * recall[:-1],
        precision[:-1] + recall[:-1],
        out=np.zeros_like(thresholds),
        where=(
            precision[:-1] + recall[:-1]
        ) != 0,
    )

    best_index = int(np.argmax(f1_values))

    return float(thresholds[best_index])


def evaluate_model(labels, scores, threshold):

    predictions = (
        scores >= threshold
    ).astype(int)

    tn, fp, fn, tp = confusion_matrix(
        labels,
        predictions,
        labels=[0, 1],
    ).ravel()

    return {
        "accuracy": float(
            accuracy_score(labels, predictions)
        ),
        "precision": float(
            precision_score(
                labels,
                predictions,
                zero_division=0,
            )
        ),
        "recall": float(
            recall_score(
                labels,
                predictions,
                zero_division=0,
            )
        ),
        "f1_score": float(
            f1_score(
                labels,
                predictions,
                zero_division=0,
            )
        ),
        "roc_auc": float(
            roc_auc_score(labels, scores)
        ),
        "average_precision": float(
            average_precision_score(labels, scores)
        ),
        "false_positive_rate": float(
            fp / (fp + tn)
            if fp + tn > 0
            else 0
        ),
        "confusion_matrix": {
            "true_negative": int(tn),
            "false_positive": int(fp),
            "false_negative": int(fn),
            "true_positive": int(tp),
        },
    }


def evaluate_anomaly_categories(
    dataset,
    scores,
    threshold,
):

    results = dataset[
        ["label", "anomaly_type", "error_count"]
    ].copy()

    results["prediction"] = (
        scores >= threshold
    ).astype(int)

    anomalies = results[
        results["label"] == 1
    ]

    category_results = {}

    for category, group in anomalies.groupby(
        "anomaly_type"
    ):

        detected = int(
            group["prediction"].sum()
        )

        total = len(group)

        category_results[category] = {
            "total": total,
            "detected": detected,
            "missed": total - detected,
            "detection_rate": detected / total,
        }

    silent_anomalies = anomalies[
        anomalies["error_count"] == 0
    ]

    category_results["all_error_free_anomalies"] = {
        "total": len(silent_anomalies),
        "detected": int(
            silent_anomalies["prediction"].sum()
        ),
        "detection_rate": float(
            silent_anomalies["prediction"].mean()
        ) if len(silent_anomalies) else 0.0,
    }

    return category_results