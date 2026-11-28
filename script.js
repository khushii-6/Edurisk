// EduRisk frontend: calls the Flask Decision Tree backend.
let studentRecords = [];
let currentPrediction = null;
let dashboardData = null;

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("currentDate").textContent = new Date().toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric"
  });
  loadDashboard();
  loadMetrics();
  setupForm();
  setupReset();
  setupNav();
  document.getElementById("refreshMetrics").addEventListener("click", loadMetrics);
});

async function loadDashboard() {
  try {
    const response = await fetch("/api/dashboard");
    if (!response.ok) throw new Error("Dashboard API error");
    dashboardData = await response.json();
    const counts = dashboardData.risk_counts;
    const total = dashboardData.total_students;
    document.getElementById("totalStudents").textContent = total;
    document.getElementById("lowRiskCount").textContent = counts["Low Risk"];
    document.getElementById("mediumRiskCount").textContent = counts["Medium Risk"];
    document.getElementById("highRiskCount").textContent = counts["High Risk"];
    document.getElementById("chartTotal").textContent = total;
    const low = counts["Low Risk"] / total * 100;
    const med = counts["Medium Risk"] / total * 100;
    const high = counts["High Risk"] / total * 100;
    document.getElementById("legendLow").textContent = Math.round(low) + "%";
    document.getElementById("legendMedium").textContent = Math.round(med) + "%";
    document.getElementById("legendHigh").textContent = Math.round(high) + "%";
    document.getElementById("donutChart").style.background =
      `conic-gradient(#20b486 0% ${low}%, #f3a43b ${low}% ${low + med}%, #ef6472 ${low + med}% 100%)`;
  } catch (error) {
    console.error(error);
    alert("Could not load dashboard data. Is the Flask server running?");
  }
}

function setupForm() {
  document.getElementById("predictionForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const student = {
      name: document.getElementById("studentName").value.trim(),
      id: document.getElementById("studentId").value.trim(),
      attendance: Number(document.getElementById("attendance").value),
      internal_marks: Number(document.getElementById("internalMarks").value),
      assignment_performance: Number(document.getElementById("assignment").value),
      previous_exam_score: Number(document.getElementById("previousExam").value)
    };
    const vals = [student.attendance, student.internal_marks, student.assignment_performance, student.previous_exam_score];
    if (vals.some(v => !Number.isFinite(v) || v < 0 || v > 100)) {
      alert("Please provide valid scores between 0 and 100."); return;
    }
    const btn = document.getElementById("predictBtn");
    btn.disabled = true;
    btn.textContent = "Analyzing…";
    try {
      const response = await fetch("/api/predict", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({
          attendance: student.attendance,
          internal_marks: student.internal_marks,
          assignment_performance: student.assignment_performance,
          previous_exam_score: student.previous_exam_score
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Prediction failed");
      student.risk = data.risk_category;
      student.confidence = data.confidence;
      student.recommendations = data.recommendations;
      student.disclaimer = data.disclaimer;
      student.average = data.average_assessment;
      currentPrediction = student;
      displayPrediction(student);
    } catch (error) {
      alert(error.message);
    } finally {
      btn.disabled = false;
      btn.textContent = "✦ Predict Academic Risk";
    }
  });
}

function displayPrediction(student) {
  const box = document.getElementById("predictionResult");
  box.classList.remove("hidden");
  document.getElementById("resultName").textContent = student.name;
  document.getElementById("resultAttendance").textContent = student.attendance + "%";
  document.getElementById("resultInternal").textContent = student.internal_marks + "%";
  document.getElementById("resultAssignment").textContent = student.assignment_performance + "%";
  document.getElementById("resultExam").textContent = student.previous_exam_score + "%";
  const badge = document.getElementById("riskBadge");
  badge.textContent = student.risk;
  badge.className = "risk-badge " + ({
    "Low Risk": "risk-low", "Medium Risk": "risk-medium", "High Risk": "risk-high"
  }[student.risk] || "");
  document.getElementById("resultExplanation").textContent =
    `The model classified this profile as ${student.risk}. Average of the three assessment indicators: ${student.average}%.`;
  document.getElementById("confidenceText").textContent = `Model confidence: ${student.confidence}%`;
  const list = document.getElementById("recommendations");
  list.innerHTML = "";
  student.recommendations.forEach(item => {
    const li = document.createElement("li");
    li.textContent = item;
    list.appendChild(li);
  });
  document.getElementById("disclaimer").textContent = student.disclaimer;
  box.scrollIntoView({behavior: "smooth", block: "nearest"});
}

document.getElementById("addRecordBtn").addEventListener("click", () => {
  if (!currentPrediction) return alert("Run a prediction first.");
  if (studentRecords.some(r => r.id.toLowerCase() === currentPrediction.id.toLowerCase())) {
    return alert("This student ID is already in the session records.");
  }
  studentRecords.unshift({...currentPrediction});
  renderRecords();
  alert("Added to this browser session's records.");
});

function renderRecords() {
  const body = document.getElementById("recordsTable");
  document.getElementById("recordCount").textContent = studentRecords.length + " Records";
  if (!studentRecords.length) {
    body.innerHTML = '<tr class="empty-row"><td colspan="8">No predictions saved yet. Run a prediction to get started.</td></tr>';
    return;
  }
  body.innerHTML = "";
  studentRecords.forEach(s => {
    const riskClass = {"Low Risk":"table-low","Medium Risk":"table-medium","High Risk":"table-high"}[s.risk];
    const tr = document.createElement("tr");
    const initials = s.name.split(/\s+/).map(part => part[0] || "").join("").slice(0,2).toUpperCase();
    const studentCell = document.createElement("td");
    studentCell.innerHTML = `<div class="student-cell"><div class="student-avatar">${escapeHTML(initials)}</div><span class="student-name"></span></div>`;
    studentCell.querySelector(".student-name").textContent = s.name;
    tr.appendChild(studentCell);
    [s.id, s.attendance+"%", s.internal_marks+"%", s.assignment_performance+"%", s.previous_exam_score+"%"].forEach(val => {
      const td = document.createElement("td"); td.textContent = val; tr.appendChild(td);
    });
    const riskTd = document.createElement("td");
    riskTd.innerHTML = `<span class="table-risk ${riskClass}">${escapeHTML(s.risk)}</span>`;
    tr.appendChild(riskTd);
    const confTd = document.createElement("td"); confTd.textContent = s.confidence + "%"; tr.appendChild(confTd);
    body.appendChild(tr);
  });
}

async function loadMetrics() {
  try {
    const res = await fetch("/api/metrics");
    if (!res.ok) throw new Error("Metrics endpoint unavailable");
    const data = await res.json();
    document.getElementById("metricAccuracy").textContent = (data.accuracy * 100).toFixed(1) + "%";
    document.getElementById("metricPrecision").textContent = (data.precision_macro * 100).toFixed(1) + "%";
    document.getElementById("metricRecall").textContent = (data.recall_macro * 100).toFixed(1) + "%";
    document.getElementById("metricF1").textContent = (data.f1_macro * 100).toFixed(1) + "%";
    const labels = data.labels;
    const matrix = data.confusion_matrix;
    let html = "<table><thead><tr><th>Actual \\ Predicted</th>" + labels.map(l => `<th>${escapeHTML(l)}</th>`).join("") + "</tr></thead><tbody>";
    labels.forEach((label, i) => {
      html += `<tr><th>${escapeHTML(label)}</th>` + matrix[i].map(v => `<td>${v}</td>`).join("") + "</tr>";
    });
    html += "</tbody></table>";
    document.getElementById("confusionMatrix").innerHTML = html;
    document.getElementById("metricsNote").textContent = `${data.test_samples} test samples out of ${data.dataset_samples} rows. ${data.note}`;
  } catch (err) {
    console.error(err);
    document.getElementById("metricsNote").textContent = "Metrics could not be loaded. Train the model and ensure Flask is running.";
  }
}

function setupReset() {
  document.getElementById("predictionForm").addEventListener("reset", () => {
    setTimeout(() => {
      document.getElementById("predictionResult").classList.add("hidden");
      currentPrediction = null;
    }, 0);
  });
}
function setupNav() {
  document.querySelectorAll(".nav-item").forEach(link => link.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    link.classList.add("active");
  }));
}
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
}
