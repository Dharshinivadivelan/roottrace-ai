from pathlib import Path

import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt
import pandas as pd

from ml.feature_schema import FEATURE_NAMES


DATASET_DIRECTORY = Path(__file__).resolve().parents[1] / "datasets"

ANALYSIS_DIRECTORY = DATASET_DIRECTORY / "analysis"


def analyze_training_dataset():

    dataset = pd.read_csv(
        DATASET_DIRECTORY / "training_dataset.csv"
    )

    ANALYSIS_DIRECTORY.mkdir(
        parents=True,
        exist_ok=True,
    )

    features = dataset[list(FEATURE_NAMES)]

    print("\nDataset shape:")
    print(dataset.shape)

    print("\nMissing values:")
    print(features.isnull().sum())

    print("\nFeature statistics:")
    print(features.describe().round(3))

    print("\nConstant features:")

    constant_features = [
        column
        for column in features.columns
        if features[column].nunique() <= 1
    ]

    print(constant_features)

    features.describe().to_csv(
        ANALYSIS_DIRECTORY / "feature_statistics.csv"
    )

    correlation = features.corr()

    correlation.to_csv(
        ANALYSIS_DIRECTORY / "feature_correlation.csv"
    )

    # Generate individual feature distributions
    for feature_name in FEATURE_NAMES:

        plt.figure(figsize=(8, 5))

        plt.hist(
            features[feature_name],
            bins=30,
            edgecolor="black",
        )

        plt.title(f"Distribution of {feature_name}")
        plt.xlabel(feature_name)
        plt.ylabel("Trace count")
        plt.tight_layout()

        plt.savefig(
            ANALYSIS_DIRECTORY / f"{feature_name}.png",
            dpi=150,
        )

        plt.close()

    # Feature correlation heatmap
    plt.figure(figsize=(12, 10))

    plt.imshow(
        correlation,
        cmap="coolwarm",
        vmin=-1,
        vmax=1,
    )

    plt.colorbar(label="Correlation")

    plt.xticks(
        range(len(FEATURE_NAMES)),
        FEATURE_NAMES,
        rotation=90,
    )

    plt.yticks(
        range(len(FEATURE_NAMES)),
        FEATURE_NAMES,
    )

    plt.title("Training Feature Correlation")
    plt.tight_layout()

    plt.savefig(
        ANALYSIS_DIRECTORY / "correlation_heatmap.png",
        dpi=150,
    )

    plt.close()

    print("\nAnalysis files saved to:")
    print(ANALYSIS_DIRECTORY)


if __name__ == "__main__":

    analyze_training_dataset()