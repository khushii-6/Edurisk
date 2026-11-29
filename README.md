# EduRisk - Student Academic Risk Prediction

EduRisk is a machine-learning project that uses academic indicators
to classify student profiles into Low Risk, Medium Risk, or High Risk
categories to support academic check-ins.

## Features

- Flask backend and web frontend
- Decision Tree Classifier
- Student academic risk prediction
- Dashboard showing dataset risk distribution
- Model evaluation metrics
- Student prediction records for the current browser session
- Supportive recommendations

## Input Features

- G1: First period grade (0-20)
- G2: Second period grade (0-20)
- Absences
- Study time category (1-4)
- Previous class failures

## Dataset

The project uses the UCI Student Performance dataset.

The target categories are derived from G3 using project-defined thresholds:

- G3 >= 14: Low Risk
- G3 >= 10: Medium Risk
- G3 < 10: High Risk

These categories are for demonstration and supportive review only.
They are not validated judgments about students.

## Model

Decision Tree Classifier using:

- Criterion: Gini
- Maximum depth: 5
- Minimum samples per leaf: 4
- Random state: 42

## API Endpoints

- GET /api/health
- GET /api/dashboard
- GET /api/metrics
- POST /api/predict

## Prediction API Example

{
  "G1": 12,
  "G2": 14,
  "absences": 4,
  "studytime": 2,
  "failures": 0
}

## Run Locally

Install dependencies:

pip install -r requirements.txt

Train the model:

python train_model.py

Run the application:

python app.py

Open:

http://127.0.0.1:5000

## Deployment

Build command:

pip install -r requirements.txt

Start command:

gunicorn app:app

## Disclaimer

EduRisk is an educational demonstration project.
Predictions are indicators for supportive review and must not be
used as definitive judgments or for high-stakes decisions.
