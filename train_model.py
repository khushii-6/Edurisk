from pathlib import Path
import pandas as pd
import joblib
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, classification_report

ROOT = Path(__file__).resolve().parent
DATA_PATH = ROOT / "student_dataset.csv"
MODEL_PATH = ROOT / "decision_tree_model.joblib"
FEATURES = ["attendance", "internal_marks", "assignment_performance", "previous_exam_score"]
TARGET = "risk_category"

def train():
    data = pd.read_csv(DATA_PATH)
    X, y = data[FEATURES], data[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )
    model = DecisionTreeClassifier(
        criterion="gini", max_depth=5, min_samples_leaf=4, random_state=42
    )
    model.fit(X_train, y_train)
    joblib.dump(model, MODEL_PATH)
    y_pred = model.predict(X_test)
    print("Model saved:", MODEL_PATH)
    print("Accuracy:", round(accuracy_score(y_test, y_pred), 4))
    print(classification_report(y_test, y_pred, zero_division=0))
    return model

def evaluate():
    data = pd.read_csv(DATA_PATH)
    X, y = data[FEATURES], data[TARGET]
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )
    model = DecisionTreeClassifier(
        criterion="gini", max_depth=5, min_samples_leaf=4, random_state=42
    )
    model.fit(X_train, y_train)
    pred = model.predict(X_test)
    labels = ["Low Risk", "Medium Risk", "High Risk"]
    return {
        "accuracy": round(float(accuracy_score(y_test, pred)), 4),
        "precision_macro": round(float(precision_score(y_test, pred, average="macro", zero_division=0)), 4),
        "recall_macro": round(float(recall_score(y_test, pred, average="macro", zero_division=0)), 4),
        "f1_macro": round(float(f1_score(y_test, pred, average="macro", zero_division=0)), 4),
        "labels": labels,
        "confusion_matrix": confusion_matrix(y_test, pred, labels=labels).tolist(),
        "test_samples": int(len(y_test)),
        "dataset_samples": int(len(data)),
        "note": "These metrics reflect synthetic rule-generated data and are not evidence of real-world performance."
    }

if __name__ == "__main__":
    train()
