
from flask import Flask, request, jsonify, send_from_directory
from pathlib import Path
import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "decision_tree_model.joblib"
DATA_PATH = ROOT / "student_dataset.csv"

app = Flask(__name__, static_folder=None)

FEATURES = [
    "G1",
    "G2",
    "absences",
    "studytime",
    "failures"
]

LABELS = ["Low Risk", "Medium Risk", "High Risk"]


def load_model():
    if not MODEL_PATH.exists():
        from train_model import train
        train()

    return joblib.load(MODEL_PATH)


model = load_model()


@app.route("/")
def home():
    return send_from_directory(ROOT, "index.html")


@app.route("/static/<filename>")
def frontend_files(filename):
    if filename not in ["style.css", "script.js"]:
        return "Not Found", 404

    return send_from_directory(ROOT, filename)


@app.route("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "model": "Decision Tree Classifier",
        "dataset": "UCI Student Performance Dataset"
    })


@app.route("/api/predict", methods=["POST"])
def predict():
    payload = request.get_json(silent=True) or {}

    try:
        row = {
            "G1": float(payload["G1"]),
            "G2": float(payload["G2"]),
            "absences": float(payload["absences"]),
            "studytime": float(payload["studytime"]),
            "failures": float(payload["failures"])
        }

    except (KeyError, TypeError, ValueError):
        return jsonify({
            "error": "Please provide all five valid numeric inputs."
        }), 400

    # Validate grade ranges
    if not 0 <= row["G1"] <= 20:
        return jsonify({"error": "G1 must be between 0 and 20."}), 400

    if not 0 <= row["G2"] <= 20:
        return jsonify({"error": "G2 must be between 0 and 20."}), 400

    # Validate absences
    if row["absences"] < 0 or not row["absences"].is_integer():
        return jsonify({
            "error": "Absences must be a non-negative whole number."
        }), 400

    # Validate studytime
    if row["studytime"] not in [1, 2, 3, 4]:
        return jsonify({
            "error": "Study time must be a category from 1 to 4."
        }), 400

    # Validate failures
    if row["failures"] < 0 or not row["failures"].is_integer():
        return jsonify({
            "error": "Failures must be a non-negative whole number."
        }), 400

    frame = pd.DataFrame([row], columns=FEATURES)

    prediction = str(model.predict(frame)[0])

    probabilities = model.predict_proba(frame)[0]
    confidence = float(max(probabilities)) * 100

    recommendations = {
        "Low Risk": [
            "Continue regular academic monitoring.",
            "Encourage consistent study habits.",
            "Offer enrichment and learning opportunities."
        ],
        "Medium Risk": [
            "Review topics where the student needs additional support.",
            "Encourage consistent attendance and study routines.",
            "Consider tutoring or an academic advisor check-in."
        ],
        "High Risk": [
            "Arrange a supportive academic check-in.",
            "Discuss learning barriers and support needs.",
            "Consider tutoring or appropriate academic resources."
        ]
    }

    explanation = (
        f"The Decision Tree model classified this profile as {prediction} "
        "based on the five academic indicators provided."
    )

    return jsonify({
        "risk_category": prediction,
        "confidence": round(confidence, 1),
        "explanation": explanation,
        "recommendations": recommendations.get(
            prediction,
            ["Review the prediction with an academic support professional."]
        ),
        "disclaimer": (
            "Risk categories are based on project-defined grade thresholds "
            "and model predictions. They are indicators for supportive review, "
            "not definitive judgments about students."
        )
    })


@app.route("/api/metrics")
def metrics():
    from train_model import evaluate
    return jsonify(evaluate())


@app.route("/api/dashboard")
def dashboard():
    if not DATA_PATH.exists():
        return jsonify({"error": "Dataset file not found"}), 500

    from train_model import load_dataset

    data = load_dataset()
    counts = data["risk_category"].value_counts().to_dict()
    total = int(len(data))

    return jsonify({
        "total_students": total,
        "risk_counts": {
            "Low Risk": int(counts.get("Low Risk", 0)),
            "Medium Risk": int(counts.get("Medium Risk", 0)),
            "High Risk": int(counts.get("High Risk", 0))
        }
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
