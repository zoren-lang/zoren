// Zoren official website entry module.
import { TARGETS, CLI_COMMANDS } from "../data/release.js";
import { SYNTAX_CONCEPTS, DEV_SOLUTIONS, SYNTAX_REFERENCE } from "../data/examples.js";
import { highlightCode, escapeHtml } from "./highlight.js";
import { initNavigation } from "./navigation.js";
import { initHero } from "./hero.js";
import { initCompiler } from "./compiler.js";
import { initPlayground } from "./playground.js";
import { initModules } from "./modules.js";
import { initBenchmarks } from "./benchmarks.js";
import { initMotion, initCopyIconButtons, swapContent, copyWithFeedback, COPY_ICON } from "./motion.js";

function initSyntaxStory() {
  const tabsEl = document.getElementById("syntax-tabs");
  const codeEl = document.getElementById("syntax-code");
  const summaryEl = document.getElementById("syntax-summary");
  if (!tabsEl || !codeEl) return;

  tabsEl.innerHTML = SYNTAX_CONCEPTS.map(
    (c, i) => `<button class="syntax-tab${i === 0 ? " is-active" : ""}" data-syn="${i}">${escapeHtml(c.title)}</button>`
  ).join("");

  const render = (idx) => {
    const c = SYNTAX_CONCEPTS[idx];
    tabsEl.querySelectorAll(".syntax-tab").forEach((b, i) => b.classList.toggle("is-active", i === idx));
    if (summaryEl) summaryEl.textContent = c.summary;
    swapContent(codeEl, highlightCode(c.code));
  };
  tabsEl.querySelectorAll(".syntax-tab").forEach((b, i) => b.addEventListener("click", () => render(i)));
  render(0);
}

function initArchDiagram() {
  const detailEl = document.getElementById("arch-detail");
  const nodes = Array.from(document.querySelectorAll("[data-arch-id]"));
  if (!detailEl || !nodes.length) return;

  const setActive = (id) => {
    const t = TARGETS.find((x) => x.id === id) || TARGETS[0];
    detailEl.innerHTML = `<span><strong>${escapeHtml(t.alias)}</strong> · ${escapeHtml(t.triple)}</span><code>${escapeHtml(t.cmd)}</code>`;
  };
  nodes.forEach((n) => {
    n.addEventListener("click", () => setActive(n.dataset.archId));
    n.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setActive(n.dataset.archId);
      }
    });
  });
  setActive("linux-arm64");
}

function initSolutions() {
  const tabsEl = document.getElementById("sol-tabs");
  const fileEl = document.getElementById("sol-file");
  const summaryEl = document.getElementById("sol-summary");
  const codeEl = document.getElementById("sol-code");
  const cmdEl = document.getElementById("sol-cmd");
  const outEl = document.getElementById("sol-out");
  const copyBtn = document.getElementById("sol-copy");
  if (!tabsEl || !codeEl) return;

  let active = 0;
  tabsEl.innerHTML = DEV_SOLUTIONS.map(
    (s, i) =>
      `<button class="sol-btn${i === 0 ? " is-active" : ""}" data-sol="${i}"><span class="sol-src">${escapeHtml(s.src)}</span><strong>${escapeHtml(s.title)}</strong><span>${escapeHtml(s.note)}</span></button>`
  ).join("");

  const render = (idx) => {
    active = idx;
    const s = DEV_SOLUTIONS[idx];
    tabsEl.querySelectorAll(".sol-btn").forEach((b, i) => b.classList.toggle("is-active", i === idx));
    if (fileEl) fileEl.textContent = s.file;
    if (summaryEl) summaryEl.textContent = s.summary;
    swapContent(codeEl, highlightCode(s.code));
    if (cmdEl) cmdEl.textContent = s.cmd;
    swapContent(outEl, s.out, true);
  };
  tabsEl.querySelectorAll(".sol-btn").forEach((b, i) => b.addEventListener("click", () => render(i)));
  copyBtn?.addEventListener("click", () => copyWithFeedback(copyBtn, DEV_SOLUTIONS[active].code));
  render(0);
}

function initReferenceTables() {
  const synBody = document.getElementById("ref-syntax-body");
  if (synBody) {
    synBody.innerHTML = SYNTAX_REFERENCE.map(
      (r) =>
        `<tr><td data-label="Construct">${escapeHtml(r.construct)}</td><td data-label="Syntax"><code>${escapeHtml(r.syntax)}</code></td><td data-label="Behavior">${escapeHtml(r.behavior)}</td></tr>`
    ).join("");
  }

  const targetBody = document.getElementById("ref-targets-body");
  if (targetBody) {
    targetBody.innerHTML = TARGETS.map(
      (t) =>
        `<tr><td data-label="Alias">${escapeHtml(t.alias)}</td><td data-label="Triple"><code>${escapeHtml(t.triple)}</code></td><td data-label="Backend">${escapeHtml(t.backend)}</td><td data-label="Command"><code>${escapeHtml(t.cmd)}</code></td></tr>`
    ).join("");
  }

  const cliList = document.getElementById("cli-list");
  if (cliList) {
    cliList.innerHTML = CLI_COMMANDS.map(
      (c) => `
        <div class="cli-item">
          <strong>${escapeHtml(c.group)}</strong>
          <div class="mod-cmd-box">
            <span style="overflow-x:auto; white-space:nowrap;">${escapeHtml(c.cmd)}</span>
            <button class="copy-btn" data-copy-btn data-copy-text="${escapeHtml(c.cmd)}" aria-label="Copy command">${COPY_ICON}<span>Copy</span></button>
          </div>
          <p>${escapeHtml(c.note)}</p>
        </div>`
    ).join("");
  }

  // Search filter for syntax & target reference
  const refSearch = document.getElementById("ref-search");
  refSearch?.addEventListener("input", () => {
    const q = refSearch.value.trim().toLowerCase();
    document.querySelectorAll("#ref-syntax-body tr, #ref-targets-body tr").forEach((tr) => {
      tr.style.display = !q || tr.textContent.toLowerCase().includes(q) ? "" : "none";
    });
  });

  // Auto-open accordions when navigating directly via hash
  const syncHash = () => {
    const h = location.hash;
    if (h === "#syntax-ref") document.getElementById("acc-syntax")?.setAttribute("open", "");
    if (h === "#targets") document.getElementById("acc-targets")?.setAttribute("open", "");
  };
  window.addEventListener("hashchange", syncHash);
  syncHash();
}

function bootstrap() {
  initNavigation();
  initHero();
  initCompiler();
  initSyntaxStory();
  initArchDiagram();
  initPlayground();
  initModules();
  initSolutions();
  initReferenceTables();
  const bench = initBenchmarks();
  initCopyIconButtons();
  initMotion({
    onBenchmarksVisible: () => bench?.revealBars(),
    onEcosystemVisible: () => {
      document.querySelectorAll(".eco-fill[data-pct]").forEach((el) => {
        el.style.width = `${el.dataset.pct}%`;
      });
    },
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}
