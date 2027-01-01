// Lightweight Language Studio playground with fullscreen mode, keyboard nav, and honest preview status.
import { PLAYGROUND_EXAMPLES } from "../data/examples.js";
import { highlightCode } from "./highlight.js";
import { swapContent, copyWithFeedback } from "./motion.js";

export function initPlayground() {
  const tabsEl = document.getElementById("pg-tabs");
  const fileEl = document.getElementById("pg-file");
  const codeEl = document.getElementById("pg-code");
  const cmdEl = document.getElementById("pg-cmd");
  const timingEl = document.getElementById("pg-timing");
  const outEl = document.getElementById("pg-out");
  const copyBtn = document.getElementById("pg-copy");
  const runBtn = document.getElementById("pg-run");
  const fsBtn = document.getElementById("pg-fullscreen");
  const shell = document.getElementById("pg-shell");
  if (!tabsEl || !codeEl || !outEl) return;

  let activeIdx = 0;

  tabsEl.innerHTML = PLAYGROUND_EXAMPLES.map(
    (ex, i) =>
      `<button class="pg-tab${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-pg-idx="${i}">${ex.label}</button>`
  ).join("");

  const buttons = Array.from(tabsEl.querySelectorAll(".pg-tab"));

  const render = (idx) => {
    activeIdx = idx;
    const ex = PLAYGROUND_EXAMPLES[idx];
    buttons.forEach((b, i) => {
      const on = i === idx;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    if (fileEl) fileEl.textContent = ex.file;
    swapContent(codeEl, highlightCode(ex.code, { lang: ex.lang }));
    if (cmdEl) cmdEl.textContent = ex.cmd;
    if (timingEl) timingEl.textContent = `precomputed preview · ${ex.timing}`;
    swapContent(outEl, ex.out, true);
  };

  buttons.forEach((btn, i) => {
    btn.addEventListener("click", () => render(i));
    btn.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") {
        const next = (i + 1) % buttons.length;
        buttons[next].focus();
        render(next);
      } else if (e.key === "ArrowLeft") {
        const prev = (i - 1 + buttons.length) % buttons.length;
        buttons[prev].focus();
        render(prev);
      }
    });
  });

  runBtn?.addEventListener("click", () => {
    const ex = PLAYGROUND_EXAMPLES[activeIdx];
    outEl.style.opacity = "0.4";
    if (timingEl) timingEl.textContent = "replaying preview...";
    setTimeout(() => {
      outEl.style.opacity = "1";
      swapContent(outEl, ex.out, true);
      if (timingEl) timingEl.textContent = `precomputed preview · ${ex.timing}`;
    }, 160);
  });

  copyBtn?.addEventListener("click", () => {
    copyWithFeedback(copyBtn, PLAYGROUND_EXAMPLES[activeIdx].code);
  });

  const setFullscreen = (open) => {
    if (!shell || !fsBtn) return;
    shell.classList.toggle("is-fullscreen", open);
    document.body.style.overflow = open ? "hidden" : "";
    fsBtn.setAttribute("aria-pressed", String(open));
    fsBtn.textContent = open ? "Exit fullscreen" : "Fullscreen";
  };

  fsBtn?.addEventListener("click", () => {
    setFullscreen(!shell?.classList.contains("is-fullscreen"));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && shell?.classList.contains("is-fullscreen")) {
      setFullscreen(false);
    }
  });

  render(0);
}
