const repoUrl = "https://github.com/Ahmad-Abubakirov/Ahmad-Abubakirov.github.io";
const linkedinProfileUrl = "https://www.linkedin.com/in/ahmad-abubakirov-a70817381?utm_source=share_via&utm_content=profile&utm_medium=member_android";

const pages = [
  { file: "index.html", label: "Home" },
  { file: "about.html", label: "About" },
  { file: "projects.html", label: "Projects" },
  { file: "lab.html", label: "Interactive" }
];

function currentFile() {
  const file = window.location.pathname.split("/").filter(Boolean).pop();
  if (!file || !file.includes(".")) {
    return "index.html";
  }
  return file;
}

function githubIcon() {
  return `
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"></path>
    </svg>
  `;
}

function githubLink() {
  return `
    <a class="github-link" href="${repoUrl}" target="_blank" rel="noopener noreferrer" aria-label="GitHub repository">
      ${githubIcon()}
    </a>
  `;
}

function linkedinIcon() {
  return `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="2.5" y="2.5" width="19" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"></rect>
      <circle cx="7.25" cy="8" r="1.25" fill="currentColor"></circle>
      <path d="M6 11v6M11 17v-6m0 2.5c0-1.4 1-2.5 2.5-2.5s2.5 1.1 2.5 2.5V17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"></path>
    </svg>
  `;
}

function linkedinLink() {
  const href = linkedinProfileUrl.replace(/&/g, "&amp;");
  return `
    <a class="linkedin-link" href="${href}" target="_blank" rel="noopener noreferrer" aria-label="Ahmad Abubakirov on LinkedIn" title="Ahmad Abubakirov on LinkedIn">
      ${linkedinIcon()}
    </a>
  `;
}

function socialLinks() {
  return `
    <div class="social-links">
      ${githubLink()}
      ${linkedinLink()}
    </div>
  `;
}

function renderHeader() {
  const current = currentFile();
  const currentPage = pages.find((page) => page.file === current);
  const links = pages.map((page) => {
    const currentAttr = page === currentPage ? ' aria-current="page"' : "";
    return `<a href="${page.file}"${currentAttr}>${page.label}</a>`;
  }).join("");

  document.getElementById("site-header").innerHTML = `
    <div class="bar header-bar">
      <a class="brand" href="index.html">Ahmad Abubakirov</a>
      <div class="nav-group">
        <nav aria-label="Main">
          ${links}
        </nav>
        ${socialLinks()}
      </div>
    </div>
  `;
}

function renderFooter() {
  document.getElementById("site-footer").innerHTML = `
    <div class="bar footer-bar">
      <p>Ahmad Abubakirov · ADA University</p>
      ${socialLinks()}
    </div>
  `;
}

renderHeader();
renderFooter();
