from flask import Flask, request, jsonify, send_from_directory
from pathlib import Path
import joblib
import pandas as pd

ROOT = Path(__file__).resolve().parent
MODEL_PATH = ROOT / "decision_tree_model.joblib"
DATA_PATH = ROOT / "student_dataset.csv"

app = Flask(__name__, static_folder=None)

FEATURES = [
    "attendance",
    "internal_marks",
    "assignment_performance",
    "previous_exam_score",
]
LABELS = ["Low Risk", "Medium Risk", "High Risk"]

def load_model():
    if not MODEL_PATH.exists():
        # Automatically train the model on the included synthetic demonstration dataset.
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
    return jsonify({"status": "ok", "model": "Decision Tree Classifier"})

@app.route("/api/predict", methods=["POST"])
def predict():
    payload = request.get_json(silent=True) or {}
    try:
        row = {feature: float(payload[feature]) for feature in FEATURES}
    except (KeyError, TypeError, ValueError):
        return jsonify({"error": "Please provide all four numeric academic indicators."}), 400

    if any(not 0 <= value <= 100 for value in row.values()):
        return jsonify({"error": "All academic indicators must be between 0 and 100."}), 400

    frame = pd.DataFrame([row], columns=FEATURES)
    prediction = str(model.predict(frame)[0])
    probabilities = model.predict_proba(frame)[0]
    confidence = float(max(probabilities))
    average = (row["internal_marks"] + row["assignment_performance"] + row["previous_exam_score"]) / 3

    recommendations = {
        "Low Risk": [
            "Continue regular academic monitoring.",
            "Encourage consistent attendance and assignment completion.",
            "Offer enrichment or peer-learning opportunities."
        ],
        "Medium Risk": [
            "Review weaker assessment areas with the student.",
            "Monitor attendance and assignment completion.",
            "Consider tutoring or a check-in with an academic advisor."
        ],
        "High Risk": [
            "Arrange a supportive academic check-in.",
            "Identify attendance or learning barriers collaboratively.",
            "Discuss appropriate tutoring, resources, or accommodations."
        ]
    }

    return jsonify({
        "risk_category": prediction,
        "confidence": round(confidence * 100, 1),
        "average_assessment": round(average, 1),
        "recommendations": recommendations[prediction],
        "disclaimer": "Demo model trained on synthetic data. Predictions are indicators for supportive review, not definitive judgments."
    })

@app.route("/api/metrics")
def metrics():
    from train_model import evaluate
    return jsonify(evaluate())

@app.route("/api/dashboard")
def dashboard():
    if not DATA_PATH.exists():
        return jsonify({"error": "Dataset file not found"}), 500
    df = pd.read_csv(DATA_PATH)
    counts = df["risk_category"].value_counts().to_dict()
    total = int(len(df))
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
