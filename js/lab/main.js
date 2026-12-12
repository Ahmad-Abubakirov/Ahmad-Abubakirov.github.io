const bootScreen = document.getElementById("lab-boot");
const bootOutput = document.getElementById("lab-boot-output");
const hubScreen = document.getElementById("lab-hub");
const assistantPanel = document.getElementById("lab-assistant");
const announcer = document.getElementById("lab-announcer");
const modulesOnline = document.getElementById("modules-online");
const systemLevel = document.getElementById("system-level");
const modulesProgress = document.getElementById("modules-progress");
const modulesProgressFill = document.getElementById("modules-progress-fill");
const modulesProgressText = document.getElementById("modules-progress-text");
const hubClock = document.getElementById("hub-clock");
const modulePanel = document.getElementById("module-panel");
const moduleNumber = document.getElementById("module-number");
const moduleTitle = document.getElementById("module-title");
const closeModuleButton = document.getElementById("module-close");
const identityCard = document.getElementById("identity-card");
const modulePlaceholder = document.getElementById("module-message");
const moduleButtons = Array.from(document.querySelectorAll(".lab-module"));

const moduleList = [
  { id: "identity", name: "Identity", unlocked: true, visited: false, completeOnOpen: true },
  { id: "logic", name: "Logic Lab", unlocked: false, visited: false, completeOnOpen: false },
  { id: "robotics", name: "Robotics Bay", unlocked: false, visited: false, completeOnOpen: false },
  { id: "physics", name: "Physics Range", unlocked: false, visited: false, completeOnOpen: false }
];

let activeModuleButton = null;

function updateModuleStatus() {
  const onlineCount = moduleList.filter((module) => module.visited).length;
  const percent = Math.round((onlineCount / moduleList.length) * 100);

  modulesOnline.textContent = `${onlineCount} of ${moduleList.length}`;
  systemLevel.textContent = `LEVEL ${onlineCount}`;
  modulesProgress.setAttribute("aria-valuenow", String(onlineCount));
  modulesProgress.setAttribute("aria-valuetext", `${onlineCount} of ${moduleList.length} modules online`);
  modulesProgressFill.style.width = `${percent}%`;
  modulesProgressText.textContent = `${percent}%`;

  moduleList.forEach((module) => {
    const button = moduleButtons.find((item) => item.dataset.module === module.id);
    const state = document.getElementById(`${module.id}-state`);
    button.disabled = !module.unlocked;
    state.textContent = module.visited ? "ONLINE" : module.unlocked ? "AVAILABLE" : "LOCKED";
  });
}

function updateClock() {
  const now = new Date();
  hubClock.dateTime = now.toISOString();
  hubClock.textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function openModule(button) {
  const module = moduleList.find((item) => item.id === button.dataset.module);
  if (!module || !module.unlocked) {
    return;
  }

  activeModuleButton = button;
  const moduleIndex = moduleList.indexOf(module);
  if (module.completeOnOpen) {
    module.visited = true;
    if (moduleList[moduleIndex + 1]) {
      moduleList[moduleIndex + 1].unlocked = true;
    }
    updateModuleStatus();
  }

  moduleNumber.textContent = `MODULE ${String(moduleIndex + 1).padStart(2, "0")}`;
  moduleTitle.textContent = module.name;
  identityCard.hidden = module.id !== "identity";

  hubScreen.hidden = true;
  modulePanel.hidden = false;
  closeModuleButton.focus();

  const nextModule = moduleList[moduleIndex + 1];
  announcer.textContent = module.visited && nextModule
    ? `${module.name} opened. ${nextModule.name} is now available.`
    : module.visited
      ? `${module.name} opened. All modules are online.`
      : `${module.name} opened.`;
  document.dispatchEvent(new CustomEvent("lab:module-opened", {
    detail: { id: module.id, name: module.name }
  }));
  modulePlaceholder.hidden = true;
}

function closeModule() {
  modulePanel.hidden = true;
  hubScreen.hidden = false;
  identityCard.hidden = true;
  document.getElementById("logic-lab").hidden = true;
  modulePlaceholder.hidden = false;
  announcer.textContent = "Command hub ready.";
  document.dispatchEvent(new CustomEvent("lab:module-closed"));
  if (activeModuleButton) {
    activeModuleButton.focus();
  }
}

function resetHub() {
  moduleList.forEach((module, index) => {
    module.visited = false;
    module.unlocked = index === 0;
  });
  activeModuleButton = null;
  modulePanel.hidden = true;
  hubScreen.hidden = false;
  assistantPanel.hidden = false;
  identityCard.hidden = true;
  document.getElementById("logic-lab").hidden = true;
  document.getElementById("robotics-bay").hidden = true;
  document.getElementById("physics-range").hidden = true;
  modulePlaceholder.hidden = false;
  moduleNumber.textContent = "MODULE 01";
  moduleTitle.textContent = "Identity";
  announcer.textContent = "Command hub ready. Identity is available.";
  updateModuleStatus();

  window.setTimeout(() => {
    moduleButtons.find((button) => button.dataset.module === "identity").focus();
    document.dispatchEvent(new CustomEvent("lab:hub-ready"));
  }, 0);
}

document.addEventListener("lab:module-complete", (event) => {
  const module = moduleList.find((item) => item.id === event.detail.id);
  if (!module || module.visited) {
    return;
  }

  const moduleIndex = moduleList.indexOf(module);
  module.visited = true;
  if (moduleList[moduleIndex + 1]) {
    moduleList[moduleIndex + 1].unlocked = true;
  }
  updateModuleStatus();

  const nextModule = moduleList[moduleIndex + 1];
  announcer.textContent = nextModule
    ? `${module.name} online. ${nextModule.name} is now available.`
    : `${module.name} online. All modules are online.`;
  document.dispatchEvent(new CustomEvent("lab:module-completed", {
    detail: { id: module.id, name: module.name }
  }));
});

function showHub() {
  bootScreen.hidden = true;
  hubScreen.hidden = false;
  assistantPanel.hidden = false;
  announcer.textContent = "Command hub ready. Identity is available.";
  updateClock();
  document.dispatchEvent(new CustomEvent("lab:hub-ready"));
}

function typeBootLine(lineIndex, characterIndex, lines) {
  if (lineIndex >= lines.length) {
    window.setTimeout(showHub, 220);
    return;
  }

  const line = lines[lineIndex];
  if (characterIndex < line.length) {
    bootOutput.textContent += line[characterIndex];
    window.setTimeout(() => typeBootLine(lineIndex, characterIndex + 1, lines), 24);
    return;
  }

  bootOutput.textContent += "\n";
  window.setTimeout(() => typeBootLine(lineIndex + 1, 0, lines), 180);
}

const bootLines = [
  "COMMAND HUB / INITIALIZING",
  "MODULE CHANNELS / CHECKING",
  "INTERFACE / READY"
];

moduleButtons.forEach((button) => {
  button.addEventListener("click", () => openModule(button));
});

closeModuleButton.addEventListener("click", closeModule);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !modulePanel.hidden) {
    event.preventDefault();
    closeModule();
  }
});
document.addEventListener("lab:reset", resetHub);

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  bootOutput.textContent = bootLines.join("\n");
  showHub();
} else {
  typeBootLine(0, 0, bootLines);
}

updateModuleStatus();
window.setInterval(updateClock, 1000);
