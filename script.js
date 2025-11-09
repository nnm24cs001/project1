// script.js

let chart = null;
let poll = {};

// Utility: show a page by id
function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const el = document.getElementById(id);
  if (el) el.classList.add("active");
}

// Set up creator UI handlers when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  const addOptionBtn = document.getElementById("addOption");
  const createPollBtn = document.getElementById("createPoll");
  const copyLinkBtn = document.getElementById("copyLink");
  const viewResultsBtn = document.getElementById("viewResults");
  const refreshBtn = document.getElementById("refresh");
  const exportPdfBtn = document.getElementById("exportPDF");

  // Add option field
  if (addOptionBtn) {
    addOptionBtn.onclick = () => {
      const opt = document.createElement("input");
      opt.placeholder = "New Option";
      document.getElementById("options").appendChild(opt);
    };
  }

  // Create poll
  if (createPollBtn) {
    createPollBtn.onclick = () => {
      const question = document.getElementById("question").value.trim();
      const options = [...document.querySelectorAll("#options input")]
        .map(o => o.value.trim())
        .filter(v => v);

      if (!question || options.length < 2) {
        document.getElementById("msg").textContent = "Enter a question and at least 2 options!";
        return;
      }

      const pollId = "poll_" + Date.now();
      const newPoll = { question, options, votes: Array(options.length).fill(0) };
      localStorage.setItem(pollId, JSON.stringify(newPoll));

      const link = `${window.location.origin}${window.location.pathname}?id=${pollId}`;
      document.getElementById("pollLink").value = link;
      showPage("linkPage");
    };
  }

  // Copy link (modern API + fallback)
  if (copyLinkBtn) {
    copyLinkBtn.onclick = async () => {
      const linkEl = document.getElementById("pollLink");
      const text = linkEl.value;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        } else {
          linkEl.select();
          document.execCommand("copy");
        }
        alert("Poll link copied!");
      } catch (err) {
        linkEl.select();
        document.execCommand("copy");
        alert("Poll link copied!");
      }
    };
  }

  // View results
  if (viewResultsBtn) {
    viewResultsBtn.onclick = () => {
      const pollId = document.getElementById("pollLink").value.split("?id=")[1];
      const savedPoll = localStorage.getItem(pollId);
      if (!savedPoll) {
        alert("Poll not found!");
        return;
      }
      poll = JSON.parse(savedPoll);
      showPage("resultsPage");
      drawChart();
    };
  }

  // Refresh chart
  if (refreshBtn) {
    refreshBtn.onclick = () => {
      if (!poll || !poll.options) return;
      drawChart();
    };
  }

  // Export to PDF
  if (exportPdfBtn) {
    exportPdfBtn.onclick = () => window.print();
  }

  // Participant view auto-load if ?id= present
  const params = new URLSearchParams(window.location.search);
  const pollId = params.get("id");
  if (pollId) {
    const saved = localStorage.getItem(pollId);
    if (!saved) {
      document.body.innerHTML = `<div class="page active"><h2>No poll found.</h2></div>`;
      return;
    }
    poll = JSON.parse(saved);
    showParticipantPoll(poll, pollId);
  }
});

// Draw Chart.js pie
function drawChart() {
  const canvas = document.getElementById("pieChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: poll.options,
      datasets: [
        {
          data: poll.votes,
          backgroundColor: ["#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f", "#edc949", "#af7aa1", "#ff9da7"]
        }
      ]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: "bottom" },
        title: { display: true, text: poll.question }
      }
    }
  });
}

// Participant UI builder (no inline HTML event handlers)
function showParticipantPoll(pollData, pollId) {
  const container = document.createElement("div");
  container.className = "page active";
  container.id = "participantPage";

  const h2 = document.createElement("h2");
  h2.textContent = pollData.question;
  container.appendChild(h2);

  pollData.options.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.textContent = opt;
    btn.addEventListener("click", () => submitVote(pollId, i));
    container.appendChild(btn);
  });

  document.body.innerHTML = "";
  document.body.appendChild(container);
}

// Submit a vote
function submitVote(id, index) {
  const pollData = JSON.parse(localStorage.getItem(id));
  if (!pollData) return;
  pollData.votes[index] = (pollData.votes[index] || 0) + 1;
  localStorage.setItem(id, JSON.stringify(pollData));

  document.body.innerHTML = `
    <div class="page active">
      <h2>✅ Vote Recorded!</h2>
      <p>Thank you for participating!</p>
    </div>`;
}
