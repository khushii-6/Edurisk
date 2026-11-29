
from pathlib import Path
import pandas as pd
import joblib

from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report
)

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "student_dataset.csv"
MODEL_PATH = ROOT / "decision_tree_model.joblib"

# Features from the genuine UCI Student Performance dataset
FEATURES = [
    "G1",
    "G2",
    "absences",
    "studytime",
    "failures"
]

LABELS = ["Low Risk", "Medium Risk", "High Risk"]


def load_dataset():
    if not DATA_PATH.exists():
        raise FileNotFoundError(
            "student_dataset.csv was not found in the repository."
        )

    # Automatically detect CSV separator (comma or semicolon)
    data = pd.read_csv(DATA_PATH, sep=None, engine="python")

    required_columns = FEATURES + ["G3"]

    missing = [
        column for column in required_columns
        if column not in data.columns
    ]

    if missing:
        raise ValueError(
            f"Dataset is missing required columns: {missing}"
        )

    # Convert relevant columns to numeric
    for column in required_columns:
        data[column] = pd.to_numeric(
            data[column], errors="coerce"
        )

    # Remove incomplete records
    data = data.dropna(subset=required_columns).copy()

    # Define project risk categories from final grade G3 (0-20)
    def assign_risk(grade):
        if grade >= 14:
            return "Low Risk"
        elif grade >= 10:
            return "Medium Risk"
        else:
            return "High Risk"

    data["risk_category"] = data["G3"].apply(assign_risk)

    return data


def create_model():
    return DecisionTreeClassifier(
        criterion="gini",
        max_depth=5,
        min_samples_leaf=4,
        random_state=42
    )


def train():
    data = load_dataset()

    X = data[FEATURES]
    y = data["risk_category"]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.25,
        random_state=42,
        stratify=y
    )

    # Model used for testing and evaluation
    evaluation_model = create_model()
    evaluation_model.fit(X_train, y_train)

    y_pred = evaluation_model.predict(X_test)

    print("\n===== DECISION TREE MODEL EVALUATION =====")
    print("Dataset:", DATA_PATH.name)
    print("Total records:", len(data))
    print("Training records:", len(X_train))
    print("Testing records:", len(X_test))

    print("\nAccuracy:")
    print(round(accuracy_score(y_test, y_pred), 4))

    print("\nClassification Report:")
    print(
        classification_report(
            y_test,
            y_pred,
            labels=LABELS,
            zero_division=0
        )
    )

    print("\nConfusion Matrix:")
    print(confusion_matrix(y_test, y_pred, labels=LABELS))

    # Train final model on the full dataset for website use
    final_model = create_model()
    final_model.fit(X, y)

    joblib.dump(final_model, MODEL_PATH)

    print("\nFinal model saved successfully:")
    print(MODEL_PATH)

    print("\nFeature Importances:")
    for feature, importance in zip(
        FEATURES,
        final_model.feature_importances_
    ):
        print(f"{feature}: {importance:.4f}")

    print("\nRisk category distribution:")
    print(data["risk_category"].value_counts())

    return final_model


def evaluate():
    data = load_dataset()

    X = data[FEATURES]
    y = data["risk_category"]

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.25,
        random_state=42,
        stratify=y
    )

    model = create_model()
    model.fit(X_train, y_train)

    predictions = model.predict(X_test)

    return {
        "accuracy": round(
            float(accuracy_score(y_test, predictions)), 4
        ),
        "precision_macro": round(
            float(
                precision_score(
                    y_test,
                    predictions,
                    average="macro",
                    zero_division=0
                )
            ), 4
        ),
        "recall_macro": round(
            float(
                recall_score(
                    y_test,
                    predictions,
                    average="macro",
                    zero_division=0
                )
            ), 4
        ),
        "f1_macro": round(
            float(
                f1_score(
                    y_test,
                    predictions,
                    average="macro",
                    zero_division=0
                )
            ), 4
        ),
        "labels": LABELS,
        "confusion_matrix": confusion_matrix(
            y_test,
            predictions,
            labels=LABELS
        ).tolist(),
        "test_samples": int(len(y_test)),
        "dataset_samples": int(len(data)),
        "risk_counts": {
            category: int(
                (data["risk_category"] == category).sum()
            )
            for category in LABELS
        },
        "features": FEATURES,
        "note": (
            "Trained using the UCI Student Performance dataset. "
            "Risk categories are derived from final grade G3 using "
            "project-defined thresholds. Metrics reflect this "
            "classification task and are not proof of real-world "
            "academic risk prediction."
        )
    }


if __name__ == "__main__":
    train()
