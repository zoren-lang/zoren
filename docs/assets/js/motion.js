// Motion helpers: scroll progress, section reveals, off-viewport pause, and copy-to-checkmark morph.
const COPY_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
const CHECK_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`;

export function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function copyWithFeedback(btn, text) {
  const finish = () => {
    if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
    clearTimeout(btn._copyTimer);
    btn.classList.add("is-copied");
    btn.innerHTML = `${CHECK_ICON}<span>Copied</span>`;
    btn.setAttribute("aria-label", "Copied to clipboard");
    btn._copyTimer = setTimeout(() => {
      btn.classList.remove("is-copied");
      btn.innerHTML = btn.dataset.origHtml;
      btn.setAttribute("aria-label", "Copy to clipboard");
    }, 1450);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(finish).catch(() => fallbackCopy(text, finish));
  } else {
    fallbackCopy(text, finish);
  }
}

function fallbackCopy(text, done) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand("copy");
  } catch (_) {}
  document.body.removeChild(ta);
  done();
}

export function swapContent(el, htmlOrText, isText = false) {
  if (!el) return;
  if (isText) el.textContent = htmlOrText;
  else el.innerHTML = htmlOrText;
  if (prefersReducedMotion()) return;
  el.classList.remove("is-swapping");
  void el.offsetWidth;
  el.classList.add("is-swapping");
}

export function initCopyIconButtons() {
  document.querySelectorAll("[data-copy-btn]").forEach((btn) => {
    if (!btn.querySelector("svg")) {
      btn.innerHTML = `${COPY_ICON}<span>Copy</span>`;
    }
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const targetId = btn.dataset.copyTarget;
      const literal = btn.dataset.copyText;
      const text = targetId ? document.getElementById(targetId)?.textContent?.trim() || "" : literal || "";
      if (text) copyWithFeedback(btn, text);
    });
  });
}

export function initMotion({ onBenchmarksVisible, onEcosystemVisible } = {}) {
  const prog = document.getElementById("scroll-progress");
  if (prog) {
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
      prog.style.width = `${ratio.toFixed(1)}%`;
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  const reveals = document.querySelectorAll(".reveal");
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    reveals.forEach((el) => el.classList.add("is-visible"));
    onBenchmarksVisible?.();
    onEcosystemVisible?.();
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        if (entry.target.id === "performance") onBenchmarksVisible?.();
        if (entry.target.id === "ecosystem-band") onEcosystemVisible?.();
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  reveals.forEach((el) => io.observe(el));

  // Pause hero/status CSS animations when scrolled off-screen to save mobile GPU/battery
  const pauseObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((en) => {
        en.target.classList.toggle("is-paused", !en.isIntersecting);
      });
    },
    { threshold: 0.02 }
  );
  document.querySelectorAll("[data-pause-offscreen]").forEach((el) => pauseObserver.observe(el));
}

export { COPY_ICON, CHECK_ICON };
