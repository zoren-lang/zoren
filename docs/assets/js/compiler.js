// Interactive 3-stage compiler walkthrough: Write -> Optimize -> Execute (Native / Wasm).
import { COMPILER_SNIPPET } from "../data/examples.js";
import { highlightCode } from "./highlight.js";
import { swapContent, copyWithFeedback } from "./motion.js";

export function initCompiler() {
  const codeEl = document.getElementById("compiler-code");
  const cmdEl = document.getElementById("compiler-cmd");
  const statusEl = document.getElementById("compiler-status");
  const outEl = document.getElementById("compiler-out");
  const noteEl = document.getElementById("compiler-note");
  const trackFill = document.getElementById("compiler-track-fill");
  const stageBtns = Array.from(document.querySelectorAll("[data-compiler-stage]"));
  const targetBtns = Array.from(document.querySelectorAll("[data-compiler-target]"));
  const copyBtn = document.getElementById("compiler-copy");
  if (!codeEl || !outEl) return;

  const order = ["write", "optimize", "execute"];
  let stage = "write";
  let target = "native";

  const render = () => {
    const s = COMPILER_SNIPPET.stages[stage];
    const view = s[target];
    const idx = order.indexOf(stage);

    stageBtns.forEach((b) => {
      const on = b.dataset.compilerStage === stage;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
    targetBtns.forEach((b) => {
      const on = b.dataset.compilerTarget === target;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });
    if (trackFill) {
      trackFill.style.transform = `translateX(${idx * 100}%)`;
    }
    codeEl.innerHTML = highlightCode(COMPILER_SNIPPET.code, { activeLines: s.activeLines });
    swapContent(cmdEl, view.cmd, true);
    if (statusEl) statusEl.textContent = view.status;
    swapContent(outEl, view.out, true);
    if (noteEl) noteEl.textContent = s.note;
  };

  stageBtns.forEach((b) => {
    b.addEventListener("click", () => {
      stage = b.dataset.compilerStage;
      render();
    });
  });

  targetBtns.forEach((b) => {
    b.addEventListener("click", () => {
      target = b.dataset.compilerTarget;
      render();
    });
  });

  copyBtn?.addEventListener("click", () => copyWithFeedback(copyBtn, COMPILER_SNIPPET.code));

  render();
}
