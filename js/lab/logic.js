const logicPanel = document.getElementById("logic-lab");
const moduleMessage = document.getElementById("module-message");
const inputASwitch = document.getElementById("logic-switch-a");
const inputBSwitch = document.getElementById("logic-switch-b");
const inputAValue = document.getElementById("logic-value-a");
const inputBValue = document.getElementById("logic-value-b");
const inputAKnob = document.getElementById("logic-knob-a");
const inputBKnob = document.getElementById("logic-knob-b");
const signalA = document.getElementById("logic-signal-a");
const signalB = document.getElementById("logic-signal-b");
const signalOutput = document.getElementById("logic-signal-output");
const outputLamp = document.getElementById("logic-output-lamp");
const liveOutput = document.getElementById("logic-live-output");
const truthRows = document.querySelectorAll(".logic-truth-table tbody tr");
const logicCompleteMessage = document.getElementById("logic-complete");

const testedCombinations = new Set();
const allCombinations = ["00", "01", "10", "11"];
let inputA = false;
let inputB = false;
let isComplete = false;

function currentCombination() {
  return `${Number(inputA)}${Number(inputB)}`;
}

function updateCircuit(previousCombination) {
  const output = Number(inputA !== inputB);
  const combination = currentCombination();

  if (previousCombination) {
    testedCombinations.add(previousCombination);
    testedCombinations.add(combination);
  }

  inputASwitch.setAttribute("aria-checked", String(inputA));
  inputBSwitch.setAttribute("aria-checked", String(inputB));
  inputAValue.textContent = String(Number(inputA));
  inputBValue.textContent = String(Number(inputB));
  inputAKnob.setAttribute("cx", inputA ? "124" : "96");
  inputBKnob.setAttribute("cx", inputB ? "124" : "96");
  signalA.classList.toggle("is-on", inputA);
  signalB.classList.toggle("is-on", inputB);
  signalOutput.classList.toggle("is-on", output === 1);
  outputLamp.classList.toggle("is-on", output === 1);
  liveOutput.textContent = `A = ${Number(inputA)}, B = ${Number(inputB)}, A XOR B = ${output}`;

  truthRows.forEach((row) => {
    const rowCombination = row.dataset.combination;
    const isCurrent = rowCombination === combination;
    row.classList.toggle("is-current", isCurrent);
    if (isCurrent) {
      row.setAttribute("aria-current", "true");
    } else {
      row.removeAttribute("aria-current");
    }
    row.classList.toggle("is-tested", testedCombinations.has(rowCombination));
    row.querySelector(".logic-check").hidden = !testedCombinations.has(rowCombination);
  });

  if (!isComplete && allCombinations.every((item) => testedCombinations.has(item))) {
    isComplete = true;
    logicCompleteMessage.hidden = false;
    document.dispatchEvent(new CustomEvent("lab:module-complete", {
      detail: { id: "logic" }
    }));
  }
}

function toggleInput(input) {
  const previousCombination = currentCombination();
  if (input === "a") {
    inputA = !inputA;
  } else {
    inputB = !inputB;
  }
  updateCircuit(previousCombination);
}

function bindSwitch(element, input) {
  element.addEventListener("click", () => toggleInput(input));
  element.addEventListener("keydown", (event) => {
    if ((event.key === " " || event.key === "Enter") && !event.repeat) {
      event.preventDefault();
      toggleInput(input);
    }
  });
}

bindSwitch(inputASwitch, "a");
bindSwitch(inputBSwitch, "b");

document.addEventListener("lab:module-opened", (event) => {
  const isLogicModule = event.detail.id === "logic";
  logicPanel.hidden = !isLogicModule;
  moduleMessage.hidden = isLogicModule;
});

document.addEventListener("lab:module-closed", () => {
  logicPanel.hidden = true;
  moduleMessage.hidden = false;
});

document.addEventListener("lab:reset", () => {
  testedCombinations.clear();
  inputA = false;
  inputB = false;
  isComplete = false;
  logicCompleteMessage.hidden = true;
  updateCircuit("");
});

updateCircuit("");
