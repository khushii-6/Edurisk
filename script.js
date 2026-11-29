
// EduRisk frontend: Flask + Decision Tree academic risk prediction

let studentRecords = [];
let currentPrediction = null;
let dashboardData = null;

const studyTimeLabels = {
  1: "Less than 2 hours",
  2: "2 to 5 hours",
  3: "5 to 10 hours",
  4: "More than 10 hours"
};

document.addEventListener("DOMContentLoaded", () => {
  const dateElement = document.getElementById("currentDate");

  if (dateElement) {
    dateElement.textContent = new Date().toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  loadDashboard();
  loadMetrics();
  setupForm();
  setupReset();
  setupNav();

  const refreshButton = document.getElementById("refreshMetrics");
  if (refreshButton) {
    refreshButton.addEventListener("click", loadMetrics);
  }
});

// ---------------- DASHBOARD ----------------

async function loadDashboard() {
  try {
    const response = await fetch("/api/dashboard");

    if (!response.ok) {
      throw new Error("Dashboard API error");
    }

    dashboardData = await response.json();

    const counts = dashboardData.risk_counts || {};
    const total = dashboardData.total_students || 0;

    const lowCount = counts["Low Risk"] || 0;
    const mediumCount = counts["Medium Risk"] || 0;
    const highCount = counts["High Risk"] || 0;

    setText("totalStudents", total);
    setText("lowRiskCount", lowCount);
    setText("mediumRiskCount", mediumCount);
    setText("highRiskCount", highCount);
    setText("chartTotal", total);

    if (total > 0) {
      const low = (lowCount / total) * 100;
      const med = (mediumCount / total) * 100;
      const high = (highCount / total) * 100;

      setText("legendLow", Math.round(low) + "%");
      setText("legendMedium", Math.round(med) + "%");
      setText("legendHigh", Math.round(high) + "%");

      const donut = document.getElementById("donutChart");

      if (donut) {
        donut.style.background =
          `conic-gradient(#20b486 0% ${low}%, #f3a43b ${low}% ${low + med}%, #ef6472 ${low + med}% 100%)`;
      }
    } else {
      setText("legendLow", "0%");
      setText("legendMedium", "0%");
      setText("legendHigh", "0%");
    }

  } catch (error) {
    console.error("Dashboard error:", error);
    setText("totalStudents", "Unavailable");
  }
}

// ---------------- PREDICTION FORM ----------------

function setupForm() {
  const form = document.getElementById("predictionForm");

  if (!form) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const student = {
      name: document.getElementById("studentName").value.trim(),
      id: document.getElementById("studentId").value.trim(),
      G1: Number(document.getElementById("G1").value),
      G2: Number(document.getElementById("G2").value),
      absences: Number(document.getElementById("absences").value),
      studytime: Number(document.getElementById("studytime").value),
      failures: Number(document.getElementById("failures").value)
    };

    // Validate the input values
    if (
      !student.name ||
      !student.id ||
      !Number.isFinite(student.G1) ||
      !Number.isFinite(student.G2) ||
      !Number.isFinite(student.absences) ||
      !Number.isFinite(student.studytime) ||
      !Number.isFinite(student.failures)
    ) {
      alert("Please complete all fields with valid values.");
      return;
    }

    if (
      student.G1 < 0 || student.G1 > 20 ||
      student.G2 < 0 || student.G2 > 20
    ) {
      alert("G1 and G2 grades must be between 0 and 20.");
      return;
    }

    if (
      student.absences < 0 ||
      student.failures < 0 ||
      !Number.isInteger(student.absences) ||
      !Number.isInteger(student.failures)
    ) {
      alert("Absences and failures must be whole numbers of 0 or greater.");
      return;
    }

    if (
      student.studytime < 1 ||
      student.studytime > 4
    ) {
      alert("Please select a valid study-time category.");
      return;
    }

    const btn = document.getElementById("predictBtn");
    btn.disabled = true;
    btn.textContent = "Analyzing...";

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          G1: student.G1,
          G2: student.G2,
          absences: student.absences,
          studytime: student.studytime,
          failures: student.failures
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Prediction failed.");
      }

      // Accept common response naming variations
      student.risk =
        data.risk_category ||
        data.risk ||
        data.prediction ||
        "Unknown";

      student.confidence =
        data.confidence ??
        data.confidence_score ??
        "N/A";

      student.recommendations =
        data.recommendations || [];

      student.disclaimer =
        data.disclaimer ||
        "This prediction is an estimate and should be used for supportive review.";

      student.explanation =
        data.explanation ||
        data.message ||
        `The model predicted the category: ${student.risk}.`;

      currentPrediction = student;

      displayPrediction(student);

    } catch (error) {
      console.error(error);
      alert(error.message || "Could not get prediction. Please try again.");
    } finally {
      btn.disabled = false;
      btn.textContent = "✦ Predict Academic Risk";
    }
  });
}

// ---------------- DISPLAY RESULT ----------------

function displayPrediction(student) {
  const box = document.getElementById("predictionResult");

  box.classList.remove("hidden");

  setText("resultName", student.name);
  setText("resultG1", student.G1);
  setText("resultG2", student.G2);
  setText("resultAbsences", student.absences);
  setText("resultStudytime", studyTimeLabels[student.studytime]);
  setText("resultFailures", student.failures);

  const badge = document.getElementById("riskBadge");

  badge.textContent = student.risk;

  badge.className = "risk-badge " + ({
    "Low Risk": "risk-low",
    "Medium Risk": "risk-medium",
    "High Risk": "risk-high"
  }[student.risk] || "");

  setText("resultExplanation", student.explanation);

  setText(
    "confidenceText",
    student.confidence === "N/A"
      ? "Model confidence was not provided."
      : `Model confidence: ${student.confidence}%`
  );

  const list = document.getElementById("recommendations");
  list.innerHTML = "";

  student.recommendations.forEach(item => {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  });

  setText("disclaimer", student.disclaimer);

  box.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}

// ---------------- ADD STUDENT RECORD ----------------

document.getElementById("addRecordBtn").addEventListener("click", () => {
  if (!currentPrediction) {
    alert("Run a prediction first.");
    return;
  }

  const duplicate = studentRecords.some(
    record => record.id.toLowerCase() === currentPrediction.id.toLowerCase()
  );

  if (duplicate) {
    alert("This student ID is already in the session records.");
    return;
  }

  studentRecords.unshift({ ...currentPrediction });

  renderRecords();

  alert("Added to this browser session's records.");
});

// ---------------- RECORDS TABLE ----------------

function renderRecords() {
  const body = document.getElementById("recordsTable");

  setText("recordCount", studentRecords.length + " Records");

  if (!studentRecords.length) {
    body.innerHTML =
      '<tr class="empty-row"><td colspan="9">No predictions saved yet. Run a prediction to get started.</td></tr>';
    return;
  }

  body.innerHTML = "";

  studentRecords.forEach(student => {
    const riskClass = {
      "Low Risk": "table-low",
      "Medium Risk": "table-medium",
      "High Risk": "table-high"
    }[student.risk] || "";

    const tr = document.createElement("tr");

    // Student name and avatar
    const initials = student.name
      .split(/\s+/)
      .map(part => part[0] || "")
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const studentCell = document.createElement("td");

    studentCell.innerHTML =
      `<div class="student-cell">
        <div class="student-avatar">${escapeHTML(initials)}</div>
        <span class="student-name"></span>
      </div>`;

    studentCell.querySelector(".student-name").textContent = student.name;
    tr.appendChild(studentCell);

    // Student details
    const values = [
      student.id,
      student.G1,
      student.G2,
      student.absences,
      studyTimeLabels[student.studytime],
      student.failures
    ];

    values.forEach(value => {
      const td = document.createElement("td");
      td.textContent = value;
      tr.appendChild(td);
    });

    // Risk category
    const riskTd = document.createElement("td");

    riskTd.innerHTML =
      `<span class="table-risk ${riskClass}">${escapeHTML(student.risk)}</span>`;

    tr.appendChild(riskTd);

    // Confidence
    const confidenceTd = document.createElement("td");

    confidenceTd.textContent =
      student.confidence === "N/A"
        ? "N/A"
        : student.confidence + "%";

    tr.appendChild(confidenceTd);

    body.appendChild(tr);
  });
}

// ---------------- MODEL METRICS ----------------

async function loadMetrics() {
  try {
    const response = await fetch("/api/metrics");

    if (!response.ok) {
      throw new Error("Metrics endpoint unavailable");
    }

    const data = await response.json();

    setText("metricAccuracy", formatMetric(data.accuracy));
    setText("metricPrecision", formatMetric(data.precision_macro));
    setText("metricRecall", formatMetric(data.recall_macro));
    setText("metricF1", formatMetric(data.f1_macro));

    const labels = data.labels || [];
    const matrix = data.confusion_matrix || [];

    let html =
      "<table><thead><tr><th>Actual \\ Predicted</th>" +
      labels.map(label => `<th>${escapeHTML(label)}</th>`).join("") +
      "</tr></thead><tbody>";

    labels.forEach((label, index) => {
      html +=
        `<tr><th>${escapeHTML(label)}</th>` +
        (matrix[index] || []).map(value => `<td>${value}</td>`).join("") +
        "</tr>";
    });

    html += "</tbody></table>";

    document.getElementById("confusionMatrix").innerHTML = html;

    setText(
      "metricsNote",
      `${data.test_samples ?? "—"} test samples out of ${data.dataset_samples ?? "—"} rows. ${data.note || ""}`
    );

  } catch (error) {
    console.error("Metrics error:", error);

    setText(
      "metricsNote",
      "Metrics could not be loaded. Check that the model is trained and the Flask server is running."
    );
  }
}

function formatMetric(value) {
  if (value === undefined || value === null || isNaN(value)) {
    return "—";
  }

  return (Number(value) * 100).toFixed(1) + "%";
}

// ---------------- RESET ----------------

function setupReset() {
  const form = document.getElementById("predictionForm");

  form.addEventListener("reset", () => {
    setTimeout(() => {
      document.getElementById("predictionResult").classList.add("hidden");
      currentPrediction = null;
    }, 0);
  });
}

// ---------------- NAVIGATION ----------------

function setupNav() {
  document.querySelectorAll(".nav-item").forEach(link => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.remove("active");
      });

      link.classList.add("active");
    });
  });
}

// ---------------- HELPERS ----------------

function setText(id, value) {
  const element = document.getElementById(id);

  if (element) {
    element.textContent = value ?? "—";
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[character]));
}
