// Hero install selector and pointer/scroll-responsive 3D layered metallic Zoren symbol.
import { INSTALL_MODES } from "../data/release.js";
import { prefersReducedMotion, copyWithFeedback } from "./motion.js";

export function initHero() {
  // Compact single-row install selector
  const select = document.getElementById("install-select");
  const cmdEl = document.getElementById("install-cmd");
  const copyBtn = document.getElementById("install-copy");
  if (select && cmdEl) {
    select.innerHTML = INSTALL_MODES.map((m) => `<option value="${m.id}">${m.label}</option>`).join("");
    const sync = () => {
      const found = INSTALL_MODES.find((m) => m.id === select.value) || INSTALL_MODES[0];
      cmdEl.textContent = found.cmd;
    };
    select.addEventListener("change", sync);
    sync();
    copyBtn?.addEventListener("click", () => copyWithFeedback(copyBtn, cmdEl.textContent.trim()));
  }

  // Signature 3D layered metallic Zoren symbol (subtle pointer tilt + scroll drift)
  const stage = document.getElementById("hero-stage");
  const hero = document.getElementById("overview");
  if (!stage || !hero || prefersReducedMotion()) return;

  const isCoarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  let targetRx = 0;
  let targetRy = 0;
  let curRx = 0;
  let curRy = 0;
  let scrollY = 0;
  let rafId = null;
  let active = true;

  const tick = () => {
    curRx += (targetRx - curRx) * 0.08;
    curRy += (targetRy - curRy) * 0.08;
    const parallax = Math.min(48, scrollY * 0.08);
    const scale = Math.max(0.92, 1 - scrollY * 0.00018);
    stage.style.transform = `translate3d(0, ${parallax.toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
    if (active && (Math.abs(targetRx - curRx) > 0.02 || Math.abs(targetRy - curRy) > 0.02)) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  const kick = () => {
    if (!rafId && active) rafId = requestAnimationFrame(tick);
  };

  if (!isCoarse) {
    hero.addEventListener(
      "pointermove",
      (e) => {
        const rect = hero.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        targetRy = nx * 16;
        targetRx = -ny * 12;
        kick();
      },
      { passive: true }
    );
    hero.addEventListener("pointerleave", () => {
      targetRx = 0;
      targetRy = 0;
      kick();
    });
  }

  window.addEventListener(
    "scroll",
    () => {
      scrollY = window.scrollY;
      active = scrollY < window.innerHeight * 1.3;
      if (active) kick();
    },
    { passive: true }
  );
}
