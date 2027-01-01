// Searchable Module Explorer (desktop split list + contextual panel, mobile expandable rows).
import { FEATURED_MODULES, MODULE_CATEGORIES } from "../data/modules.js";
import { RELEASE } from "../data/release.js";
import { escapeHtml } from "./highlight.js";
import { copyWithFeedback, COPY_ICON } from "./motion.js";

export function initModules() {
  const catsEl = document.getElementById("mod-cats");
  const searchEl = document.getElementById("mod-search");
  const clearEl = document.getElementById("mod-clear");
  const countEl = document.getElementById("mod-count");
  const listEl = document.getElementById("mod-list");
  const detailEl = document.getElementById("mod-detail");
  if (!catsEl || !searchEl || !listEl || !detailEl) return;

  let activeCat = "all";
  let selectedName = FEATURED_MODULES[0].name;

  catsEl.innerHTML = MODULE_CATEGORIES.map(
    (c, i) =>
      `<button class="seg-btn${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-cat="${c.id}">${c.label}</button>`
  ).join("");

  const catBtns = Array.from(catsEl.querySelectorAll(".seg-btn"));

  const getFiltered = () => {
    const q = searchEl.value.trim().toLowerCase();
    return FEATURED_MODULES.filter((m) => {
      const catOk = activeCat === "all" || m.cat === activeCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.desc.toLowerCase().includes(q) ||
        m.cap.toLowerCase().includes(q) ||
        m.sigs.some((s) => s.toLowerCase().includes(q))
      );
    });
  };

  const renderDetailHtml = (m) => `
    <div class="mod-detail-head">
      <div>
        <div class="mod-detail-title">${escapeHtml(m.name)}</div>
        <p style="margin-top:0.35rem">${escapeHtml(m.desc)}</p>
      </div>
      <span class="preview-tag">${escapeHtml(m.cap)}</span>
    </div>
    <div>
      <div style="font-family:var(--font-mono); font-size:0.75rem; color:var(--text-muted); margin-bottom:0.5rem;">Exported signatures (preview)</div>
      <div class="sig-list">
        ${m.sigs.map((s) => `<code>${escapeHtml(s)}</code>`).join("")}
      </div>
    </div>
    <div class="mod-cmd-group">
      <div class="mod-cmd-box">
        <span>bring ${escapeHtml(m.name)}</span>
        <button class="copy-btn" data-inline-copy="bring ${escapeHtml(m.name)}" aria-label="Copy bring statement">${COPY_ICON}<span>Copy</span></button>
      </div>
      <div class="mod-cmd-box">
        <span>zrn i ${escapeHtml(m.name)}</span>
        <button class="copy-btn" data-inline-copy="zrn i ${escapeHtml(m.name)}" aria-label="Copy zrn install command">${COPY_ICON}<span>Copy</span></button>
      </div>
    </div>`;

  const bindInlineCopy = (root) => {
    root.querySelectorAll("[data-inline-copy]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        copyWithFeedback(btn, btn.dataset.inlineCopy);
      });
    });
  };

  const render = () => {
    const q = searchEl.value.trim();
    clearEl?.classList.toggle("is-visible", q.length > 0);

    const items = getFiltered();
    if (countEl) {
      countEl.textContent = `Showing ${items.length} of ${RELEASE.ecosystemCounts.featured} featured modules (${RELEASE.ecosystemCounts.total} unique in full ecosystem: ${RELEASE.ecosystemCounts.std} std + ${RELEASE.ecosystemCounts.compiler} compiler + ${RELEASE.ecosystemCounts.plugins} plugins)`;
    }

    if (!items.length) {
      listEl.innerHTML = `<div style="padding:2rem 1.25rem; color:var(--text-secondary);">No featured modules match <code>${escapeHtml(q)}</code>. Run <code>zrn search ${escapeHtml(q)}</code> locally to search all ${RELEASE.ecosystemCounts.plugins} official plugins.</div>`;
      detailEl.innerHTML = `<div style="color:var(--text-muted); font-size:0.95rem;">Select a module or clear your search filter to inspect exported signatures.</div>`;
      return;
    }

    if (!items.some((m) => m.name === selectedName)) {
      selectedName = items[0].name;
    }
    const active = items.find((m) => m.name === selectedName) || items[0];

    listEl.innerHTML = items
      .map((m) => {
        const on = m.name === active.name;
        return `
          <button class="mod-row${on ? " is-active" : ""}" role="option" aria-selected="${on}" data-mod="${escapeHtml(m.name)}">
            <div class="mod-row-top">
              <span class="mod-row-name">${escapeHtml(m.name)}</span>
              <span class="mod-cap">${escapeHtml(m.cap)}</span>
            </div>
            <span class="mod-row-desc">${escapeHtml(m.desc)}</span>
            <div class="mod-row-inline-detail">${on ? renderDetailHtml(m) : ""}</div>
          </button>`;
      })
      .join("");

    detailEl.innerHTML = renderDetailHtml(active);
    bindInlineCopy(detailEl);
    bindInlineCopy(listEl);

    const rows = Array.from(listEl.querySelectorAll(".mod-row"));
    rows.forEach((row, idx) => {
      row.addEventListener("click", () => {
        selectedName = row.dataset.mod;
        render();
      });
      row.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          const next = rows[(idx + 1) % rows.length];
          selectedName = next.dataset.mod;
          render();
          listEl.querySelector(`[data-mod="${CSS.escape(selectedName)}"]`)?.focus();
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          const prev = rows[(idx - 1 + rows.length) % rows.length];
          selectedName = prev.dataset.mod;
          render();
          listEl.querySelector(`[data-mod="${CSS.escape(selectedName)}"]`)?.focus();
        }
      });
    });
  };

  catBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCat = btn.dataset.cat;
      catBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      render();
    });
  });

  searchEl.addEventListener("input", render);
  clearEl?.addEventListener("click", () => {
    searchEl.value = "";
    searchEl.focus();
    render();
  });

  render();
}
