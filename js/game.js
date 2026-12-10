const startButton = document.getElementById("start-button");
const progress = document.getElementById("boot-progress");
const progressFill = document.getElementById("progress-fill");
const progressText = document.getElementById("progress-text");
const terminalStatus = document.getElementById("terminal-status");
const identityPanel = document.getElementById("identity-panel");

let progressValue = 0;

startButton.addEventListener("click", () => {
  startButton.disabled = true;
  startButton.textContent = "Booting...";
  terminalStatus.textContent = "Boot sequence in progress.";

  const timer = window.setInterval(() => {
    progressValue = Math.min(progressValue + 2, 100);
    progress.setAttribute("aria-valuenow", String(progressValue));
    progressFill.style.width = `${progressValue}%`;
    progressText.textContent = `${progressValue}%`;

    if (progressValue === 100) {
      window.clearInterval(timer);
      startButton.textContent = "System ready";
      terminalStatus.textContent = "Access granted.";
      identityPanel.hidden = false;
      identityPanel.focus();
    }
  }, 24);
});
