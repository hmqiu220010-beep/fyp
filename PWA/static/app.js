const fileInput = document.getElementById("fileInput");
const dropZone = document.getElementById("dropZone");
const preview = document.getElementById("preview");
const uploadText = document.getElementById("uploadText");
const analyzeBtn = document.getElementById("analyzeBtn");
const statusBox = document.getElementById("status");
const resultsBox = document.getElementById("results");
const explanationBox = document.getElementById("explanation");
const explanationText = document.getElementById("explanationText");

let selectedFile = null;

function chooseFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showStatus("Please choose an image file.", true);
    return;
  }
  selectedFile = file;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  uploadText.hidden = true;
  analyzeBtn.disabled = false;
  statusBox.hidden = true;
  resultsBox.hidden = true;
  explanationBox.hidden = true;
}

fileInput.addEventListener("change", () => chooseFile(fileInput.files[0]));

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragging");
});
dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragging"));
dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragging");
  chooseFile(event.dataTransfer.files[0]);
});

analyzeBtn.addEventListener("click", async () => {
  if (!selectedFile) return;

  analyzeBtn.disabled = true;
  resultsBox.hidden = true;
  explanationBox.hidden = true;
  showStatus("Analysing… the first run can take a while because the models load.");

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": selectedFile.type },
      body: selectedFile,
    });
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || "Analysis failed.");

    statusBox.hidden = true;
    showResults(data.results);
    explanationText.textContent = data.explanation;
    explanationBox.hidden = false;
  } catch (error) {
    showStatus(
      navigator.onLine
        ? "Error: " + error.message
        : "You are offline. Start the server and try again.",
      true
    );
  } finally {
    analyzeBtn.disabled = false;
  }
});

function showStatus(message, isError = false) {
  statusBox.textContent = message;
  statusBox.classList.toggle("error", isError);
  statusBox.hidden = false;
}

function showResults(results) {
  resultsBox.replaceChildren();

  for (const result of results) {
    const card = document.createElement("article");
    card.className = "result " + (result.status === "ok" ? "ok" : "failed");

    const title = document.createElement("h3");
    title.textContent = result.parameter;

    const value = document.createElement("div");
    value.className = "value";

    const meta = document.createElement("div");
    meta.className = "meta";

    card.append(title, value, meta);

    if (result.status !== "ok") {
      value.textContent = result.status === "missing_model"
        ? "Model file missing"
        : "Could not run";
      meta.textContent = result.error;
    } else if (result.radiance_score !== undefined) {
      value.textContent = result.radiance_score + " / 100";
      meta.textContent = "Based on photo brightness and colour";
      card.append(makeBar(result.radiance_score));
    } else {
      value.textContent = result.severity;
      const grade = result.predicted_grade !== undefined
        ? "Grade " + result.predicted_grade + " · "
        : "";
      meta.textContent = grade + "Confidence " + result.confidence + "%";
      card.append(makeBar(result.confidence));
    }

    resultsBox.append(card);
  }

  resultsBox.hidden = false;
}

function makeBar(percent) {
  const bar = document.createElement("div");
  bar.className = "bar";
  const fill = document.createElement("span");
  fill.style.width = Math.max(0, Math.min(100, percent)) + "%";
  bar.append(fill);
  return bar;
}

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js").catch(() => {});
}
