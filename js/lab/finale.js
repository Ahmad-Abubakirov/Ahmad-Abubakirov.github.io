const finaleScreen = document.getElementById("lab-finale");
const finalePlayAgain = document.getElementById("finale-play-again");
const finaleLabFrame = document.getElementById("lab-frame");
const finaleHub = document.getElementById("lab-hub");
const finaleModulePanel = document.getElementById("module-panel");
const finaleAssistant = document.getElementById("lab-assistant");
const finaleModulesOnline = document.getElementById("modules-online");

let finaleShown = false;

function showFinale() {
  if (finaleShown || finaleModulesOnline.textContent !== "4 of 4") {
    return;
  }

  finaleShown = true;
  finaleHub.hidden = true;
  finaleModulePanel.hidden = true;
  finaleAssistant.hidden = true;
  finaleLabFrame.setAttribute("aria-hidden", "true");
  finaleLabFrame.inert = true;
  finaleScreen.hidden = false;
  document.body.classList.add("lab-finale-active");
  document.dispatchEvent(new CustomEvent("lab:finale-shown"));
  finalePlayAgain.focus();
}

document.addEventListener("lab:module-completed", showFinale);

document.addEventListener("lab:reset", () => {
  finaleShown = false;
  finaleScreen.hidden = true;
  finaleLabFrame.inert = false;
  finaleLabFrame.removeAttribute("aria-hidden");
  document.body.classList.remove("lab-finale-active");
});

finalePlayAgain.addEventListener("click", () => {
  document.dispatchEvent(new CustomEvent("lab:reset"));
});
