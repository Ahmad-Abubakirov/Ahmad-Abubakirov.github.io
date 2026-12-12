const assistantTranscript = document.getElementById("assistant-transcript");
const assistantStatus = document.getElementById("assistant-status");
const assistantSkip = document.getElementById("assistant-skip");
const assistantForm = document.getElementById("assistant-form");
const assistantInput = document.getElementById("assistant-input");
const quickCommandButtons = document.querySelectorAll("[data-command]");
const assistantLinkedinUrl = "https://www.linkedin.com/in/ahmad-abubakirov-a70817381?utm_source=share_via&utm_content=profile&utm_medium=member_android";

const replies = {
  about: "Ahmad is an undergraduate computer engineering student at ADA University, interested in physics, brain-computer interfaces, robotics and AI.",
  medals: "Ahmad won a bronze medal (2024) and a silver medal (2025) in Republic Subject Olympiads in physics.",
  logic: "Together with his teammates, Ahmad built the NOT, AND, OR and XOR gates in the Logic Gates project.",
  robotics: "Together with his teammates, Ahmad programmed LEGO EV3 robots to follow lines on two different tracks.",
  projects: "Three projects: Logic Gates, Hour of Code and Robotics.",
  linkedin: "Ahmad's LinkedIn profile:",
  help: "Commands: help, about, projects, medals, robotics, logic, linkedin."
};

const replyQueue = [];
let currentReply = null;
let typingTimer = 0;
let greeted = false;

function scrollTranscriptToBottom() {
  assistantTranscript.scrollTop = assistantTranscript.scrollHeight;
}

function addUserCommand(command) {
  const item = document.createElement("li");
  item.className = "lab-chat-message lab-chat-user";

  const speaker = document.createElement("span");
  speaker.className = "lab-chat-speaker";
  speaker.textContent = "YOU";

  const text = document.createElement("p");
  text.textContent = command;

  item.append(speaker, text);
  assistantTranscript.append(item);
  scrollTranscriptToBottom();
}

function finishCurrentReply() {
  if (!currentReply) {
    return;
  }

  window.clearTimeout(typingTimer);
  currentReply.output.textContent = currentReply.text;

  if (currentReply.link) {
    const link = document.createElement("a");
    link.href = currentReply.link;
    link.textContent = currentReply.text;
    if (currentReply.opensNewTab) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", "Ahmad Abubakirov on LinkedIn");
      link.title = "Ahmad Abubakirov on LinkedIn";
    }
    currentReply.output.replaceChildren(link);
  }

  assistantStatus.textContent = currentReply.text;
  assistantSkip.hidden = true;
  currentReply = null;
  typingTimer = 0;
  scrollTranscriptToBottom();

  if (replyQueue.length > 0) {
    window.setTimeout(showNextReply, 100);
  }
}

function typeNextCharacter() {
  if (!currentReply) {
    return;
  }

  if (currentReply.index >= currentReply.text.length) {
    finishCurrentReply();
    return;
  }

  currentReply.output.textContent += currentReply.text[currentReply.index];
  currentReply.index += 1;
  scrollTranscriptToBottom();
  typingTimer = window.setTimeout(typeNextCharacter, 22);
}

function showNextReply() {
  if (currentReply || replyQueue.length === 0) {
    return;
  }

  const reply = replyQueue.shift();
  const item = document.createElement("li");
  item.className = "lab-chat-message lab-chat-nova";

  const speaker = document.createElement("span");
  speaker.className = "lab-chat-speaker";
  speaker.textContent = "NOVA";

  const text = document.createElement("p");
  text.className = "lab-chat-text";
  item.append(speaker, text);
  assistantTranscript.append(item);

  currentReply = {
    text: reply.text,
    link: reply.link,
    opensNewTab: reply.opensNewTab,
    output: text,
    index: 0
  };
  scrollTranscriptToBottom();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    finishCurrentReply();
    return;
  }

  assistantSkip.hidden = false;
  typeNextCharacter();
}

function queueReply(text, link, opensNewTab) {
  replyQueue.push({ text, link: link || "", opensNewTab: Boolean(opensNewTab) });
  showNextReply();
}

function skipTyping() {
  if (currentReply) {
    finishCurrentReply();
  }
}

function handleCommand(rawCommand) {
  const command = rawCommand.trim().toLowerCase();
  if (!command) {
    return;
  }

  addUserCommand(command);
  if (Object.prototype.hasOwnProperty.call(replies, command)) {
    const link = command === "projects"
      ? "projects.html"
      : command === "linkedin"
        ? assistantLinkedinUrl
        : "";
    queueReply(replies[command], link, command === "linkedin");
  } else {
    queueReply("Command not recognized, type help");
  }
}

function greetVisitor() {
  if (greeted) {
    return;
  }

  greeted = true;
  queueReply("NOVA online. This assistant presents Ahmad's portfolio. Select a module or enter a command.");
}

assistantForm.addEventListener("submit", (event) => {
  event.preventDefault();
  handleCommand(assistantInput.value);
  assistantInput.value = "";
  assistantInput.focus();
});

quickCommandButtons.forEach((button) => {
  button.addEventListener("click", () => handleCommand(button.dataset.command));
});

assistantSkip.addEventListener("click", skipTyping);

document.addEventListener("lab:reset", () => {
  window.clearTimeout(typingTimer);
  typingTimer = 0;
  replyQueue.length = 0;
  currentReply = null;
  greeted = false;
  assistantTranscript.replaceChildren();
  assistantTranscript.scrollTop = 0;
  assistantStatus.textContent = "";
  assistantSkip.hidden = true;
  assistantInput.value = "";
});

document.addEventListener("lab:hub-ready", greetVisitor);
document.addEventListener("lab:module-opened", (event) => {
  if (event.detail.id === "identity") {
    queueReply(replies.about);
    return;
  }
  queueReply(`${event.detail.name} module opened.`);
});
document.addEventListener("lab:module-closed", () => {
  queueReply("Back at the command hub.");
});
document.addEventListener("lab:module-completed", (event) => {
  if (event.detail.id === "logic") {
    queueReply(replies.logic, "projects.html");
  } else if (event.detail.id === "robotics") {
    queueReply(replies.robotics, "projects.html");
  } else if (event.detail.id === "physics") {
    queueReply(replies.medals);
  }
});

document.addEventListener("lab:finale-shown", () => {
  queueReply("All systems online. Ahmad's portfolio has been presented. Thanks for exploring.");
});

if (!document.getElementById("lab-hub").hidden) {
  greetVisitor();
}
