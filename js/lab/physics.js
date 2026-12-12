// Gravity controls how quickly the projectile falls, in meters per second squared.
const GRAVITY = 9.81;
// This is the fixed horizontal distance from the launcher to the target, in meters.
const TARGET_DISTANCE = 100;
// This is the target's width, in meters; half the width is the hit tolerance.
const TARGET_SIZE = 12;

const physicsPanel = document.getElementById("physics-range");
const physicsModuleMessage = document.getElementById("module-message");
const physicsPlot = physicsPanel.querySelector(".physics-plot");
const physicsAngle = document.getElementById("physics-angle");
const physicsAngleValue = document.getElementById("physics-angle-value");
const physicsPower = document.getElementById("physics-power");
const physicsPowerValue = document.getElementById("physics-power-value");
const physicsLaunchButton = document.getElementById("physics-launch");
const physicsFlightTime = document.getElementById("physics-flight-time");
const physicsMaxHeight = document.getElementById("physics-max-height");
const physicsAttempts = document.getElementById("physics-attempts");
const physicsStatus = document.getElementById("physics-status");
const physicsCompleteMessage = document.getElementById("physics-complete");
const physicsFinishMission = document.getElementById("physics-finish-mission");
const physicsPreview = document.getElementById("physics-preview");
const physicsTrail = document.getElementById("physics-trail");
const physicsProjectile = document.getElementById("physics-projectile");
const physicsBarrel = document.getElementById("physics-barrel");
const physicsMuzzle = physicsPlot.querySelector(".physics-muzzle");
const physicsTarget = document.getElementById("physics-target");
const physicsTargetLabel = document.getElementById("physics-target-label");

const launchX = 100;
const groundY = 300;
const pixelsPerMeter = 4;
const plotRightEdge = 740;
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Place the target at its real distance using the fixed meters-to-pixels scale.
const targetX = launchX + TARGET_DISTANCE * pixelsPerMeter;
// Turn the target's real-world width into pixels using the same fixed scale as the flight.
const targetRadius = TARGET_SIZE * pixelsPerMeter / 2;
const svgNamespace = "http://www.w3.org/2000/svg";

const physicsLandingMarker = document.createElementNS(svgNamespace, "g");
const physicsLandingArrow = document.createElementNS(svgNamespace, "path");
const physicsLandingLabel = document.createElementNS(svgNamespace, "text");
let attempts = 0;
let physicsAnimationFrame = 0;
let shotInProgress = false;
let physicsComplete = false;
let currentFlight = null;

physicsLandingMarker.setAttribute("class", "physics-landing-marker");
physicsLandingMarker.setAttribute("visibility", "hidden");
physicsLandingMarker.setAttribute("transform", `translate(${plotRightEdge} ${groundY - 18})`);
physicsLandingArrow.setAttribute("d", "M-17 -9L0 0L-17 9M-12 0H0");
physicsLandingArrow.setAttribute("fill", "none");
physicsLandingArrow.setAttribute("stroke", "#7ceeff");
physicsLandingArrow.setAttribute("stroke-width", "3");
physicsLandingArrow.setAttribute("filter", "drop-shadow(0 0 4px #7ceeff)");
physicsLandingLabel.setAttribute("x", "-8");
physicsLandingLabel.setAttribute("y", "-16");
physicsLandingLabel.setAttribute("text-anchor", "end");
physicsLandingLabel.setAttribute("fill", "#c8fbff");
physicsLandingLabel.setAttribute("font-family", 'Consolas, "Courier New", monospace');
physicsLandingLabel.setAttribute("font-size", "12");
physicsLandingMarker.append(physicsLandingArrow, physicsLandingLabel);
physicsPlot.append(physicsLandingMarker);

function calculateFlight(angleDegrees, launchSpeed) {
  // Convert the selected angle from degrees to radians for JavaScript's trigonometry.
  const angleRadians = angleDegrees * Math.PI / 180;
  // Find the part of launch speed that carries the projectile horizontally.
  const horizontalSpeed = launchSpeed * Math.cos(angleRadians);
  // Find the part of launch speed that carries the projectile upward.
  const verticalSpeed = launchSpeed * Math.sin(angleRadians);
  // Calculate the time to return to the same ground level using gravity.
  const flightTime = 2 * verticalSpeed / GRAVITY;
  // Calculate the highest point above the ground during the flight.
  const maximumHeight = verticalSpeed * verticalSpeed / (2 * GRAVITY);
  // Calculate the horizontal landing distance from the launch point.
  const range = horizontalSpeed * flightTime;
  // Choose enough samples to draw a smooth curve from launch to landing.
  const pointCount = Math.max(2, Math.ceil(flightTime * 24));
  const pathPoints = [];

  for (let index = 0; index <= pointCount; index += 1) {
    // Spread the sample times evenly across the calculated flight time.
    const time = flightTime * index / pointCount;
    // Calculate horizontal travel at this point in the flight.
    const distance = horizontalSpeed * time;
    // Calculate height above the ground after gravity pulls downward.
    const height = verticalSpeed * time - 0.5 * GRAVITY * time * time;

    pathPoints.push({
      time,
      distance,
      height,
      // Map horizontal meters to pixels with the same fixed scale for every shot.
      x: launchX + distance * pixelsPerMeter,
      // Map height to screen pixels; SVG y coordinates grow downward.
      y: groundY - height * pixelsPerMeter
    });
  }

  return { range, flightTime, maximumHeight, pathPoints };
}

function makePath(points) {
  return points.map((point, index) => (
    `${index === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`
  )).join(" ");
}

function pointAtProgress(flight, progress) {
  const lastIndex = flight.pathPoints.length - 1;
  // Convert flight progress into a position between the calculated path samples.
  const samplePosition = progress * lastIndex;
  const lowerIndex = Math.floor(samplePosition);
  const upperIndex = Math.min(lowerIndex + 1, lastIndex);
  // Measure the fraction of the interval between those two path points.
  const blend = samplePosition - lowerIndex;
  const lowerPoint = flight.pathPoints[lowerIndex];
  const upperPoint = flight.pathPoints[upperIndex];
  // Blend neighboring calculated samples so the projectile moves smoothly on that path.
  const interpolate = (start, end) => start + (end - start) * blend;

  return {
    time: interpolate(lowerPoint.time, upperPoint.time),
    height: interpolate(lowerPoint.height, upperPoint.height),
    x: interpolate(lowerPoint.x, upperPoint.x),
    y: interpolate(lowerPoint.y, upperPoint.y)
  };
}

function makeTrailAtProgress(flight, progress) {
  const lastIndex = flight.pathPoints.length - 1;
  // Find which pre-calculated path point the projectile has reached.
  const samplePosition = progress * lastIndex;
  const lastWholeIndex = Math.floor(samplePosition);
  const visiblePoints = flight.pathPoints.slice(0, lastWholeIndex + 1);

  if (lastWholeIndex < lastIndex) {
    visiblePoints.push(pointAtProgress(flight, progress));
  }

  return makePath(visiblePoints);
}

function updateLandingMarker(flight) {
  // Find the projectile's screen position using the fixed meters-to-pixels scale.
  const landingX = launchX + flight.range * pixelsPerMeter;

  if (landingX > plotRightEdge) {
    physicsLandingLabel.textContent = `Landed at ${flight.range.toFixed(2)} m`;
    physicsLandingMarker.setAttribute("visibility", "visible");
  } else {
    physicsLandingMarker.setAttribute("visibility", "hidden");
  }
}

function updateAim() {
  const angleDegrees = Number(physicsAngle.value);
  // Convert the selected angle to radians so the visual barrel points with the shot.
  const angleRadians = angleDegrees * Math.PI / 180;
  const barrelLength = 32;

  physicsAngleValue.textContent = `${angleDegrees}°`;
  physicsPowerValue.textContent = `${Number(physicsPower.value).toFixed(1)} m/s`;
  // Draw the barrel in the same direction as the calculated projectile path.
  physicsBarrel.setAttribute("x1", String(launchX));
  physicsBarrel.setAttribute("y1", String(groundY));
  physicsBarrel.setAttribute("x2", String(launchX + Math.cos(angleRadians) * barrelLength));
  physicsBarrel.setAttribute("y2", String(groundY - Math.sin(angleRadians) * barrelLength));

  if (!shotInProgress && !physicsComplete) {
    currentFlight = calculateFlight(angleDegrees, Number(physicsPower.value));
    physicsPreview.setAttribute("d", makePath(currentFlight.pathPoints));
  }
}

function setReadouts(flight, progress, highestPoint) {
  // Show simulated flight time in proportion to progress along the calculated path.
  physicsFlightTime.textContent = `${(flight.flightTime * progress).toFixed(1)} s`;
  physicsMaxHeight.textContent = `${highestPoint.toFixed(1)} m`;

  if (progress === 1) {
    physicsFlightTime.textContent = `${flight.flightTime.toFixed(1)} s`;
    physicsMaxHeight.textContent = `${flight.maximumHeight.toFixed(1)} m`;
  }
}

function releasePhysicsShotLock() {
  shotInProgress = false;
  physicsAnimationFrame = 0;
  physicsLaunchButton.disabled = false;
  physicsAngle.disabled = physicsComplete;
  physicsPower.disabled = physicsComplete;
}

function reportPhysicsShotError(error) {
  physicsStatus.textContent = "Shot failed. Please try again.";
  releasePhysicsShotLock();
  throw error;
}

function finishShot(flight) {
  try {
    const finalPoint = flight.pathPoints[flight.pathPoints.length - 1];
    physicsProjectile.setAttribute("cx", String(finalPoint.x));
    physicsProjectile.setAttribute("cy", String(finalPoint.y));
    physicsTrail.setAttribute("d", makePath(flight.pathPoints));
    setReadouts(flight, 1, flight.maximumHeight);
    updateLandingMarker(flight);

    // Compare the landing distance with the target center using half its width as tolerance.
    const missDistance = flight.range - TARGET_DISTANCE;
    const landingText = `Landed at ${flight.range.toFixed(2)} m, target at ${TARGET_DISTANCE} m.`;

    if (Math.abs(missDistance) <= TARGET_SIZE / 2) {
      const newlyCompleted = !physicsComplete;
      physicsComplete = true;
      physicsStatus.textContent = `Target hit. ${landingText}`;
      physicsCompleteMessage.hidden = false;
      physicsFinishMission.hidden = false;
      physicsPreview.hidden = true;
      physicsAngle.disabled = true;
      physicsPower.disabled = true;

      if (newlyCompleted) {
        document.dispatchEvent(new CustomEvent("lab:module-complete", {
          detail: { id: "physics" }
        }));
      }
      return;
    }

    physicsPreview.hidden = false;
    physicsStatus.textContent = `${missDistance < 0 ? "Short" : "Long"} by ${Math.abs(missDistance).toFixed(2)} m. ${landingText} Adjust the sliders and try again.`;
  } finally {
    releasePhysicsShotLock();
  }
}

// Recalculate each click and keep Launch locked only while that shot is running.
function launchProjectile() {
  if (shotInProgress) {
    return;
  }

  try {
    currentFlight = calculateFlight(Number(physicsAngle.value), Number(physicsPower.value));
    const flight = currentFlight;

    attempts += 1;
    physicsAttempts.textContent = String(attempts);
    physicsStatus.textContent = "Projectile launched.";
    physicsPreview.hidden = true;
    physicsTrail.setAttribute("d", "");
    physicsLaunchButton.disabled = true;
    physicsAngle.disabled = true;
    physicsPower.disabled = true;
    physicsProjectile.hidden = false;
    physicsLandingMarker.setAttribute("visibility", "hidden");
    physicsProjectile.setAttribute("cx", String(launchX));
    physicsProjectile.setAttribute("cy", String(groundY));
    physicsFlightTime.textContent = "0.0 s";
    physicsMaxHeight.textContent = "0.0 m";
    shotInProgress = true;

    if (prefersReducedMotion) {
      physicsTrail.setAttribute("d", makePath(flight.pathPoints));
      finishShot(flight);
      return;
    }

    // Keep the visual flight short while preserving the calculated physics time and path.
    const animationDuration = Math.min(1800, Math.max(650, flight.flightTime * 350));
    const startTime = performance.now();
    let maximumHeightReached = 0;

    function animateProjectile(timestamp) {
      try {
        // Scale visible animation time to the same progress used by the calculated path points.
        const progress = Math.min((timestamp - startTime) / animationDuration, 1);
        const point = pointAtProgress(flight, progress);

        physicsProjectile.setAttribute("cx", String(point.x));
        physicsProjectile.setAttribute("cy", String(point.y));
        physicsTrail.setAttribute("d", makeTrailAtProgress(flight, progress));
        maximumHeightReached = Math.max(maximumHeightReached, point.height);
        setReadouts(flight, progress, maximumHeightReached);

        if (progress === 1) {
          finishShot(flight);
          return;
        }

        physicsAnimationFrame = window.requestAnimationFrame(animateProjectile);
      } catch (error) {
        reportPhysicsShotError(error);
      }
    }

    physicsAnimationFrame = window.requestAnimationFrame(animateProjectile);
  } catch (error) {
    reportPhysicsShotError(error);
  }
}

function resetPhysics() {
  window.cancelAnimationFrame(physicsAnimationFrame);
  physicsAnimationFrame = 0;
  attempts = 0;
  shotInProgress = false;
  physicsComplete = false;
  physicsAngle.value = "45";
  physicsPower.value = "29";
  physicsLaunchButton.disabled = false;
  physicsAngle.disabled = false;
  physicsPower.disabled = false;
  physicsAttempts.textContent = "0";
  physicsFlightTime.textContent = "-- s";
  physicsMaxHeight.textContent = "-- m";
  physicsStatus.textContent = "Adjust the sliders and take a shot.";
  physicsCompleteMessage.hidden = true;
  physicsFinishMission.hidden = true;
  physicsPreview.hidden = false;
  physicsProjectile.hidden = true;
  physicsTrail.setAttribute("d", "");
  physicsLandingMarker.setAttribute("visibility", "hidden");
  physicsProjectile.setAttribute("cx", String(launchX));
  physicsProjectile.setAttribute("cy", String(groundY));
  physicsPanel.hidden = true;
  physicsModuleMessage.hidden = false;
  updateAim();
}

physicsAngle.addEventListener("input", updateAim);
physicsPower.addEventListener("input", updateAim);
physicsLaunchButton.addEventListener("click", launchProjectile);
document.addEventListener("lab:reset", resetPhysics);

document.addEventListener("lab:module-opened", (event) => {
  const isPhysicsModule = event.detail.id === "physics";
  physicsPanel.hidden = !isPhysicsModule;
  physicsModuleMessage.hidden = isPhysicsModule;

  if (isPhysicsModule) {
    updateAim();
  }
});

document.addEventListener("lab:module-closed", () => {
  physicsPanel.hidden = true;
  physicsModuleMessage.hidden = false;

  if (shotInProgress) {
    window.cancelAnimationFrame(physicsAnimationFrame);
    releasePhysicsShotLock();
    physicsProjectile.hidden = true;
    physicsTrail.setAttribute("d", "");
    physicsPreview.hidden = false;
    physicsStatus.textContent = "Shot stopped. Adjust the sliders and try again.";
  }
});

physicsProjectile.setAttribute("cx", String(launchX));
physicsProjectile.setAttribute("cy", String(groundY));
physicsMuzzle.setAttribute("cx", String(launchX));
physicsMuzzle.setAttribute("cy", String(groundY));
physicsTarget.setAttribute("transform", `translate(${targetX} 0)`);
physicsTarget.querySelector(".physics-target-outline").setAttribute("rx", String(targetRadius));
physicsTarget.querySelector(".physics-target-inner").setAttribute("rx", String(targetRadius / 2));
physicsTargetLabel.textContent = `${TARGET_DISTANCE} M`;
physicsAttempts.textContent = String(attempts);
updateAim();
