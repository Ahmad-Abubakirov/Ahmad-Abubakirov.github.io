const startButton = document.getElementById("start-button");
const progress = document.getElementById("boot-progress");
const progressFill = document.getElementById("progress-fill");
const progressText = document.getElementById("progress-text");
const terminalStatus = document.getElementById("terminal-status");
const identityPanel = document.getElementById("identity-panel");
const levelProgress = document.getElementById("levels-progress");
const levelsCompleted = document.getElementById("levels-completed");
const levelSegments = document.querySelectorAll(".level-segment");
const levelTwo = document.getElementById("level-two");
const inputAButton = document.getElementById("input-a");
const inputBButton = document.getElementById("input-b");
const inputAValue = document.getElementById("input-a-value");
const inputBValue = document.getElementById("input-b-value");
const outputLight = document.getElementById("output-light");
const outputValue = document.getElementById("output-value");
const truthOutput = document.getElementById("truth-output");
const xorGate = document.getElementById("xor-gate");
const levelTwoComplete = document.getElementById("level-two-complete");
const levelThree = document.getElementById("level-three");
const trackPath = document.getElementById("track-path");
const lineRobot = document.getElementById("line-robot");
const lineStatus = document.getElementById("line-status");
const lineProgress = document.getElementById("line-progress");
const lineProgressFill = document.getElementById("line-progress-fill");
const lineProgressText = document.getElementById("line-progress-text");
const lineStartButton = document.getElementById("line-start-button");
const lineComplete = document.getElementById("line-complete");
const steerLeftButton = document.getElementById("steer-left");
const steerRightButton = document.getElementById("steer-right");
const levelFour = document.getElementById("level-four");
const physicsFeedback = document.getElementById("physics-feedback");
const physicsComplete = document.getElementById("physics-complete");
const answerButtons = document.querySelectorAll(".answer-choice");
const systemOnline = document.getElementById("system-online");
const playAgainButton = document.getElementById("play-again");

let progressValue = 0;
let inputA = false;
let inputB = false;
let puzzleComplete = false;
let physicsCompleteState = false;
let lineGameActive = false;
let lineElapsed = 0;
let lastLineFrame = 0;
let robotX = 180;
let lineFrameRequest = 0;
const activeSteering = new Set();
const lineDuration = 18;
const steeringSpeed = 70;
const lineTolerance = 52;
// Answer A is correct for the falling-ball question.
const correctPhysicsAnswer = "A";

function updateLevelProgress(completed) {
  levelsCompleted.textContent = `${completed} of 4 done`;
  levelProgress.setAttribute("aria-valuenow", String(completed));
  levelProgress.setAttribute("aria-valuetext", `${completed} of 4 done`);
  levelSegments.forEach((segment, index) => {
    segment.classList.toggle("is-done", index < completed);
  });
}

function updatePuzzle() {
  // XOR is 1 only when the two input switches are different.
  const output = Number(inputA !== inputB);
  const valueA = Number(inputA);
  const valueB = Number(inputB);

  inputAButton.setAttribute("aria-checked", String(inputA));
  inputBButton.setAttribute("aria-checked", String(inputB));
  inputAValue.textContent = String(valueA);
  inputBValue.textContent = String(valueB);
  outputValue.textContent = String(output);
  outputLight.classList.toggle("is-on", output === 1);
  xorGate.classList.toggle("is-on", output === 1);
  truthOutput.textContent = `A = ${valueA}, B = ${valueB}, A XOR B = ${output}`;

  if (output === 1 && !puzzleComplete) {
    puzzleComplete = true;
    updateLevelProgress(2);
    terminalStatus.textContent = "Level 2 complete.";
    levelTwoComplete.hidden = false;
    levelThree.hidden = false;
    levelTwoComplete.focus();
  }
}

inputAButton.addEventListener("click", () => {
  inputA = !inputA;
  updatePuzzle();
});

inputBButton.addEventListener("click", () => {
  inputB = !inputB;
  updatePuzzle();
});

function updateLineProgress(progressValue) {
  const percent = Math.round(progressValue * 100);
  lineProgress.setAttribute("aria-valuenow", String(percent));
  lineProgressFill.style.width = `${percent}%`;
  lineProgressText.textContent = `${percent}%`;
}

function renderLineRobot(point, nextPoint) {
  const angle = Math.atan2(nextPoint.y - point.y, nextPoint.x - point.x) * (180 / Math.PI) + 90;
  lineRobot.setAttribute("transform", `translate(${robotX} ${point.y}) rotate(${angle})`);
}

function setLineStatusLost() {
  lineGameActive = false;
  activeSteering.clear();
  lineStatus.textContent = "Signal lost";
  lineStartButton.disabled = false;
  lineStartButton.textContent = "Restart";
}

function completeLineLevel() {
  lineGameActive = false;
  activeSteering.clear();
  updateLineProgress(1);
  updateLevelProgress(3);
  lineStatus.textContent = "Level 3 complete";
  terminalStatus.textContent = "Level 3 complete.";
  lineStartButton.textContent = "Complete";
  lineStartButton.disabled = true;
  lineComplete.hidden = false;
  levelFour.hidden = false;
  lineComplete.focus();
}

function runLineFrame(timestamp) {
  if (!lineGameActive) {
    return;
  }

  // Move forward along the path and steer left or right across it.
  const delta = lastLineFrame ? Math.min((timestamp - lastLineFrame) / 1000, 0.05) : 0;
  lastLineFrame = timestamp;
  lineElapsed += delta;

  const progress = Math.min(lineElapsed / lineDuration, 1);
  const distance = trackPath.getTotalLength() * progress;
  const point = trackPath.getPointAtLength(distance);
  const nextPoint = trackPath.getPointAtLength(Math.min(distance + 1, trackPath.getTotalLength()));
  const steerRight = activeSteering.has("key-right") || activeSteering.has("touch-right");
  const steerLeft = activeSteering.has("key-left") || activeSteering.has("touch-left");
  const direction = Number(steerRight) - Number(steerLeft);

  robotX += direction * steeringSpeed * delta;
  renderLineRobot(point, nextPoint);
  updateLineProgress(progress);

  // Lose the signal if the robot moves too far from the line or track edges.
  if (Math.abs(robotX - point.x) > lineTolerance || robotX < 28 || robotX > 332) {
    setLineStatusLost();
    return;
  }

  if (progress === 1) {
    completeLineLevel();
    return;
  }

  lineFrameRequest = window.requestAnimationFrame(runLineFrame);
}

function startLineLevel() {
  window.cancelAnimationFrame(lineFrameRequest);
  lineElapsed = 0;
  lastLineFrame = 0;
  activeSteering.clear();
  lineComplete.hidden = true;
  updateLineProgress(0);

  const startPoint = trackPath.getPointAtLength(0);
  const nextPoint = trackPath.getPointAtLength(1);
  robotX = startPoint.x;
  renderLineRobot(startPoint, nextPoint);
  lineStatus.textContent = "Follow the glowing line.";
  lineStartButton.disabled = true;
  lineStartButton.textContent = "Following...";
  lineGameActive = true;
  lineFrameRequest = window.requestAnimationFrame(runLineFrame);
}

function bindSteeringButton(button, direction) {
  const control = `touch-${direction}`;

  // Keep steering while a touch button is held; stop when it is released.
  button.addEventListener("pointerdown", (event) => {
    if (!lineGameActive) {
      return;
    }

    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    activeSteering.add(control);
  });

  const release = () => activeSteering.delete(control);
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
}

bindSteeringButton(steerLeftButton, "left");
bindSteeringButton(steerRightButton, "right");

// Arrow keys steer the active level without scrolling the page.
window.addEventListener("keydown", (event) => {
  if (!lineGameActive) {
    return;
  }

  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    activeSteering.add(event.key === "ArrowLeft" ? "key-left" : "key-right");
  }
});

window.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft") {
    activeSteering.delete("key-left");
  } else if (event.key === "ArrowRight") {
    activeSteering.delete("key-right");
  }
});

window.addEventListener("blur", () => {
  activeSteering.clear();
});

lineStartButton.addEventListener("click", startLineLevel);

answerButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (physicsCompleteState) {
      return;
    }

    if (button.dataset.answer !== correctPhysicsAnswer) {
      physicsFeedback.textContent = "Try again";
      return;
    }

    physicsCompleteState = true;
    answerButtons.forEach((answerButton) => {
      answerButton.disabled = true;
    });
    updateLevelProgress(4);
    physicsFeedback.textContent = "Level 4 complete";
    physicsComplete.hidden = false;
    systemOnline.hidden = false;
    terminalStatus.textContent = "System online.";
    systemOnline.focus();
  });
});

function resetGame() {
  // Return every level and control to its starting state.
  window.cancelAnimationFrame(lineFrameRequest);
  lineGameActive = false;
  activeSteering.clear();

  progressValue = 0;
  startButton.disabled = false;
  startButton.textContent = "Start";
  progress.setAttribute("aria-valuenow", "0");
  progressFill.style.width = "0%";
  progressText.textContent = "0%";
  terminalStatus.textContent = "Awaiting start command.";
  updateLevelProgress(0);

  identityPanel.hidden = true;
  levelTwo.hidden = true;
  levelTwoComplete.hidden = true;
  levelThree.hidden = true;
  lineComplete.hidden = true;
  levelFour.hidden = true;
  physicsComplete.hidden = true;
  systemOnline.hidden = true;

  inputA = false;
  inputB = false;
  puzzleComplete = false;
  physicsCompleteState = false;
  inputAButton.setAttribute("aria-checked", "false");
  inputBButton.setAttribute("aria-checked", "false");
  inputAValue.textContent = "0";
  inputBValue.textContent = "0";
  outputValue.textContent = "0";
  outputLight.classList.remove("is-on");
  xorGate.classList.remove("is-on");
  truthOutput.textContent = "A = 0, B = 0, A XOR B = 0";
  physicsFeedback.textContent = "";
  answerButtons.forEach((button) => {
    button.disabled = false;
  });

  lineElapsed = 0;
  lastLineFrame = 0;
  lineFrameRequest = 0;
  robotX = trackPath.getPointAtLength(0).x;
  renderLineRobot(trackPath.getPointAtLength(0), trackPath.getPointAtLength(1));
  lineStatus.textContent = "Ready. Follow the glowing line.";
  lineStartButton.disabled = false;
  lineStartButton.textContent = "Start";
  updateLineProgress(0);

  startButton.focus();
}

playAgainButton.addEventListener("click", resetGame);

// Fill the boot bar before unlocking the first level.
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
      levelTwo.hidden = false;
      updateLevelProgress(1);
      identityPanel.focus();
    }
  }, 24);
});
