// Sticky navigation, animated active indicator, Resources dropdown, keyboard nav, mobile drawer, and theme switcher.
const THEME_KEY = "zoren-theme";

function setTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (_) {}
  const btn = document.getElementById("theme-toggle");
  if (btn) {
    const isLight = theme === "light";
    btn.setAttribute("aria-label", isLight ? "Switch to dark theme" : "Switch to light theme");
    btn.setAttribute("aria-pressed", String(isLight));
    btn.innerHTML = isLight
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
  }
}

export function initNavigation() {
  // Restore persisted theme (default: dark)
  let saved = "dark";
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "light" || stored === "dark") saved = stored;
  } catch (_) {}
  setTheme(saved);

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    setTheme(document.documentElement.dataset.theme === "light" ? "dark" : "light");
  });

  // Sticky translucent header on scroll
  const topbar = document.getElementById("topbar");
  if (topbar) {
    const onScroll = () => topbar.classList.toggle("is-scrolled", window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // Animated active indicator across top-level nav links
  const navCenter = document.getElementById("nav-center");
  const indicator = document.getElementById("nav-indicator");
  const navLinks = Array.from(document.querySelectorAll(".nav-center > a.nav-link"));

  const moveIndicator = (el) => {
    if (!navCenter || !indicator || !el) return;
    const pr = navCenter.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    indicator.style.width = `${er.width - 16}px`;
    indicator.style.transform = `translateX(${er.left - pr.left + 8}px)`;
    indicator.style.opacity = "1";
  };

  // Highlight active section on scroll
  const tracked = navLinks
    .map((a) => ({ link: a, el: document.querySelector(a.getAttribute("href")) }))
    .filter((x) => x.el);

  const updateActive = () => {
    const y = window.scrollY + 140;
    let current = tracked[0];
    for (const item of tracked) {
      if (item.el.offsetTop <= y) current = item;
    }
    navLinks.forEach((a) => a.classList.remove("is-active"));
    if (current) {
      current.link.classList.add("is-active");
      moveIndicator(current.link);
    }
  };
  window.addEventListener("scroll", updateActive, { passive: true });
  window.addEventListener("resize", () => {
    const act = navLinks.find((a) => a.classList.contains("is-active"));
    if (act) moveIndicator(act);
  });
  window.addEventListener("load", updateActive);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => requestAnimationFrame(updateActive));
  }
  requestAnimationFrame(updateActive);

  // Resources dropdown + Escape + keyboard support
  const dropdown = document.getElementById("resources-dropdown");
  const dropBtn = document.getElementById("resources-btn");
  const closeDropdown = (returnFocus = false) => {
    if (!dropdown || !dropBtn) return;
    dropdown.classList.remove("is-open");
    dropBtn.setAttribute("aria-expanded", "false");
    if (returnFocus) dropBtn.focus();
  };

  if (dropdown && dropBtn) {
    dropBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = !dropdown.classList.contains("is-open");
      dropdown.classList.toggle("is-open", open);
      dropBtn.setAttribute("aria-expanded", String(open));
      if (open) dropdown.querySelector(".dropdown-item")?.focus();
    });

    dropdown.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => closeDropdown(false));
    });

    document.addEventListener("click", (e) => {
      if (!dropdown.contains(e.target)) closeDropdown(false);
    });
  }

  // Mobile menu drawer
  const mobileBtn = document.getElementById("mobile-toggle");
  const mobileNav = document.getElementById("mobile-nav");
  const closeMobile = () => {
    if (!mobileBtn || !mobileNav) return;
    mobileNav.classList.remove("is-open");
    mobileBtn.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  };
  if (mobileBtn && mobileNav) {
    mobileBtn.addEventListener("click", () => {
      const open = !mobileNav.classList.contains("is-open");
      mobileNav.classList.toggle("is-open", open);
      mobileBtn.setAttribute("aria-expanded", String(open));
      document.body.style.overflow = open ? "hidden" : "";
    });
    mobileNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", closeMobile));
  }

  // Global Escape handler
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDropdown(dropdown?.classList.contains("is-open"));
      closeMobile();
    }
  });
}
