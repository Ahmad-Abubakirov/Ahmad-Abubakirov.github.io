// Change this to adjust how quickly a held Left or Right control turns the robot.
const TURN_SPEED = 70;
// Change this to adjust how far the robot moves forward each second.
const ROBOT_SPEED = 33;
// Change this to adjust the stripe width and the sensor's allowed distance from it.
const ROBOTICS_LINE_WIDTH = 28;

const roboticsPanel = document.getElementById("robotics-bay");
const roboticsMessage = document.getElementById("module-message");
const roboticsTrack = document.getElementById("robotics-track-line");
const roboticsTrackPanel = roboticsPanel.querySelector(".robotics-track-panel");
const roboticsRobot = document.getElementById("robotics-robot");
const sensorIndicator = document.getElementById("robotics-sensor-indicator");
const sensorReading = document.getElementById("robotics-sensor-reading");
const roboticsStatus = document.getElementById("robotics-status");
const progressTrack = document.getElementById("robotics-progress");
const progressFill = document.getElementById("robotics-progress-fill");
const progressText = document.getElementById("robotics-progress-text");
const leftButton = document.getElementById("robotics-left");
const rightButton = document.getElementById("robotics-right");
const restartButton = document.getElementById("robotics-restart");
const completeMessage = document.getElementById("robotics-complete");

document.documentElement.style.setProperty("--robotics-line-width", String(ROBOTICS_LINE_WIDTH));
document.documentElement.style.setProperty("--robotics-line-glow-width", String(ROBOTICS_LINE_WIDTH * 1.15));

const lineTolerance = ROBOTICS_LINE_WIDTH / 2;
const signalLossDelay = 1.1;
const activeSteering = new Set();
const trackLength = roboticsTrack.getTotalLength();
const trackStart = roboticsTrack.getPointAtLength(0);
const trackSampleCount = Math.ceil(trackLength / 2);
const trackSegments = [];

for (let index = 0; index < trackSampleCount; index += 1) {
  const startDistance = trackLength * index / trackSampleCount;
  const endDistance = trackLength * (index + 1) / trackSampleCount;
  const startPoint = roboticsTrack.getPointAtLength(startDistance);
  const endPoint = roboticsTrack.getPointAtLength(endDistance);
  const dx = endPoint.x - startPoint.x;
  const dy = endPoint.y - startPoint.y;

  trackSegments.push({
    startDistance,
    endDistance,
    startX: startPoint.x,
    startY: startPoint.y,
    dx,
    dy,
    lengthSquared: dx * dx + dy * dy
  });
}

let lastFrameTime = 0;
let robotX = trackStart.x;
let robotY = trackStart.y;
let heading = 0;
let routeDistance = 0;
let offLineTime = 0;
let animationFrame = 0;
let hasStarted = false;
let isRunning = false;
let hasLostSignal = false;
let roboticsComplete = false;
let sensorState = "LINE";

function updateSensor(onLine) {
  const nextState = onLine ? "LINE" : "FLOOR";
  if (nextState === sensorState) {
    return;
  }

  sensorState = nextState;
  sensorReading.textContent = nextState;
  sensorIndicator.classList.toggle("is-line", onLine);
  sensorIndicator.classList.toggle("is-floor", !onLine);
  roboticsStatus.textContent = onLine ? "Robot is back on the line." : "Sensor sees floor.";
}

function updateProgress(progress) {
  const percent = Math.round(progress * 100);
  progressTrack.setAttribute("aria-valuenow", String(percent));
  progressFill.style.width = `${percent}%`;
  progressText.textContent = `${percent}%`;
}

function findClosestTrackPoint(x, y) {
  let closestDistanceSquared = Infinity;
  let closestRouteDistance = 0;

  for (const segment of trackSegments) {
    const fromStartX = x - segment.startX;
    const fromStartY = y - segment.startY;
    const position = Math.max(0, Math.min(
      1,
      (fromStartX * segment.dx + fromStartY * segment.dy) / segment.lengthSquared
    ));
    const closestX = segment.startX + segment.dx * position;
    const closestY = segment.startY + segment.dy * position;
    const distanceX = x - closestX;
    const distanceY = y - closestY;
    const distanceSquared = distanceX * distanceX + distanceY * distanceY;

    if (distanceSquared < closestDistanceSquared) {
      closestDistanceSquared = distanceSquared;
      closestRouteDistance = segment.startDistance
        + (segment.endDistance - segment.startDistance) * position;
    }
  }

  return {
    distance: Math.sqrt(closestDistanceSquared),
    routeDistance: closestRouteDistance
  };
}

function renderRobot() {
  roboticsRobot.setAttribute("transform", `translate(${robotX} ${robotY}) rotate(${heading})`);
  return findClosestTrackPoint(robotX, robotY);
}

function stopRun() {
  isRunning = false;
  activeSteering.clear();
  window.cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  lastFrameTime = 0;
}

function loseSignal() {
  stopRun();
  hasLostSignal = true;
  roboticsPanel.classList.add("is-lost");
  roboticsStatus.textContent = "Signal lost";
  restartButton.hidden = false;
}

function completeRun() {
  stopRun();
  roboticsComplete = true;
  updateProgress(1);
  roboticsStatus.textContent = "Robotics Bay online";
  completeMessage.hidden = false;
  document.dispatchEvent(new CustomEvent("lab:module-complete", {
    detail: { id: "robotics" }
  }));
}

function runFrame(timestamp) {
  if (!isRunning) {
    return;
  }

  const delta = lastFrameTime ? Math.min((timestamp - lastFrameTime) / 1000, 0.05) : 0;
  lastFrameTime = timestamp;
  const steerRight = activeSteering.has("right");
  const steerLeft = activeSteering.has("left");
  heading += (Number(steerRight) - Number(steerLeft)) * TURN_SPEED * delta;
  const headingRadians = heading * Math.PI / 180;
  robotX += Math.sin(headingRadians) * ROBOT_SPEED * delta;
  robotY -= Math.cos(headingRadians) * ROBOT_SPEED * delta;

  const closestTrackPoint = renderRobot();
  const onLine = closestTrackPoint.distance <= lineTolerance;
  routeDistance = Math.max(routeDistance, closestTrackPoint.routeDistance);
  updateProgress(routeDistance / trackLength);

  if (onLine) {
    offLineTime = 0;
  } else {
    offLineTime += delta;
  }
  updateSensor(onLine);

  if (offLineTime >= signalLossDelay) {
    loseSignal();
    return;
  }

  if (routeDistance >= trackLength - 1 && onLine) {
    completeRun();
    return;
  }

  animationFrame = window.requestAnimationFrame(runFrame);
}

function startRun() {
  if (isRunning || hasLostSignal || roboticsComplete) {
    return;
  }

  hasStarted = true;
  isRunning = true;
  lastFrameTime = 0;
  roboticsStatus.textContent = sensorState === "LINE" ? "Follow the glowing line." : "Sensor sees floor.";
  animationFrame = window.requestAnimationFrame(runFrame);
}

function resetRun(startImmediately = true) {
  stopRun();
  roboticsPanel.classList.remove("is-lost");
  robotX = trackStart.x;
  robotY = trackStart.y;
  heading = 0;
  routeDistance = 0;
  offLineTime = 0;
  hasStarted = false;
  hasLostSignal = false;
  roboticsComplete = false;
  sensorState = "LINE";
  sensorReading.textContent = "LINE";
  sensorIndicator.classList.add("is-line");
  sensorIndicator.classList.remove("is-floor");
  restartButton.hidden = true;
  completeMessage.hidden = true;
  roboticsStatus.textContent = "Follow the glowing line.";
  updateProgress(0);
  renderRobot();
  if (startImmediately) {
    startRun();
  }
}

function bindSteeringButton(button, direction) {
  const control = direction;

  button.addEventListener("pointerdown", (event) => {
    if (!isRunning) {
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

bindSteeringButton(leftButton, "left");
bindSteeringButton(rightButton, "right");

function preventNativeTrackInteraction(event) {
  event.preventDefault();
}

[roboticsTrackPanel, leftButton, rightButton].forEach((element) => {
  element.addEventListener("contextmenu", preventNativeTrackInteraction);
  element.addEventListener("dragstart", preventNativeTrackInteraction);
  element.addEventListener("selectstart", preventNativeTrackInteraction);
});

window.addEventListener("keydown", (event) => {
  if (!isRunning || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) {
    return;
  }

  event.preventDefault();
  activeSteering.add(event.key === "ArrowLeft" ? "left" : "right");
});

window.addEventListener("keyup", (event) => {
  if (event.key === "ArrowLeft") {
    activeSteering.delete("left");
  } else if (event.key === "ArrowRight") {
    activeSteering.delete("right");
  }
});

window.addEventListener("blur", () => activeSteering.clear());
restartButton.addEventListener("click", () => resetRun());

document.addEventListener("lab:reset", () => {
  resetRun(false);
  roboticsPanel.hidden = true;
  roboticsMessage.hidden = false;
});

document.addEventListener("lab:module-opened", (event) => {
  const isRoboticsModule = event.detail.id === "robotics";
  roboticsPanel.hidden = !isRoboticsModule;
  roboticsMessage.hidden = isRoboticsModule;

  if (isRoboticsModule) {
    if (!hasStarted && !hasLostSignal && !roboticsComplete) {
      renderRobot();
    }
    startRun();
  }
});

document.addEventListener("lab:module-closed", () => {
  roboticsPanel.hidden = true;
  roboticsMessage.hidden = false;
  if (isRunning) {
    stopRun();
  }
});

updateProgress(0);
