# EduRisk - Student Academic Risk Prediction (Flask)

## Included
- Flask API and frontend served from Flask
- Decision Tree Classifier training script
- Synthetic sample CSV (500 rows) to make the project runnable
- Prediction endpoint, dashboard endpoint, evaluation metrics endpoint
- Responsive dashboard and student-record table

> **Important:** The included CSV is synthetic and labels are generated from demonstration rules. The resulting metrics are only for software demonstration. Replace it with an ethically sourced, consented, appropriately de-identified and labeled dataset before research or real use. Predictions should be used to offer support, not to make high-stakes decisions.

## Run locally
1. Install Python 3.10+.
2. Open a terminal in this folder.
3. Create and activate a virtual environment (optional but recommended):
   - Windows: `python -m venv .venv` then `.venv\\Scripts\\activate`
   - macOS/Linux: `python3 -m venv .venv` then `source .venv/bin/activate`
4. Install dependencies: `pip install -r requirements.txt`
5. Train: `python train_model.py`
6. Run Flask: `python app.py`
7. Open http://127.0.0.1:5000

## API
- `GET /api/health`
- `GET /api/dashboard`
- `GET /api/metrics`
- `POST /api/predict`

Prediction JSON:
```json
{
  "attendance": 88,
  "internal_marks": 72,
  "assignment_performance": 85,
  "previous_exam_score": 70
}
```

## Dataset features
Attendance, internal assessment marks, assignment performance, previous exam score, and risk category.

## Model
A scikit-learn DecisionTreeClassifier with max depth 5, trained/test split 75/25 with stratification and random seed 42. The evaluation route returns accuracy, macro precision/recall/F1 and confusion matrix.
