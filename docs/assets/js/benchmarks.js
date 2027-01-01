// True-to-scale animated benchmark charts (runtime, cold compile time, binary size).
import { BENCHMARKS, BENCHMARK_ENV } from "../data/benchmarks.js";
import { escapeHtml } from "./highlight.js";

export function initBenchmarks() {
  const benchTabsEl = document.getElementById("bench-tabs");
  const metricTabsEl = document.getElementById("metric-tabs");
  const titleEl = document.getElementById("bench-title");
  const checksumEl = document.getElementById("bench-checksum");
  const rowsEl = document.getElementById("bench-rows");
  const envEl = document.getElementById("bench-env");
  const compEl = document.getElementById("bench-compilers");
  const noteEl = document.getElementById("bench-note");
  if (!benchTabsEl || !metricTabsEl || !rowsEl) return;

  if (envEl) envEl.textContent = BENCHMARK_ENV.platform;
  if (compEl) compEl.textContent = BENCHMARK_ENV.compilers;
  if (noteEl) noteEl.textContent = BENCHMARK_ENV.note;

  const keys = Object.keys(BENCHMARKS);
  const metrics = [
    { id: "runtime", label: "Runtime (ms)", unit: "ms" },
    { id: "compile", label: "Cold Compile (ms)", unit: "ms" },
    { id: "size", label: "Binary Size (KB)", unit: "KB" },
  ];

  let activeKey = "fib";
  let activeMetric = "runtime";
  let visible = false;

  benchTabsEl.innerHTML = keys
    .map(
      (k, i) =>
        `<button class="seg-btn${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-bench="${k}">${BENCHMARKS[k].label}</button>`
    )
    .join("");

  metricTabsEl.innerHTML = metrics
    .map(
      (m, i) =>
        `<button class="seg-btn${i === 0 ? " is-active" : ""}" role="tab" aria-selected="${i === 0}" data-metric="${m.id}">${m.label}</button>`
    )
    .join("");

  const render = () => {
    const b = BENCHMARKS[activeKey];
    const m = metrics.find((x) => x.id === activeMetric) || metrics[0];
    const data = b[activeMetric];
    const maxVal = Math.max(...data.map((d) => d.val));

    if (titleEl) titleEl.textContent = `${b.title} — ${m.label}`;
    if (checksumEl) checksumEl.textContent = `verified output: ${b.checksum}`;

    rowsEl.innerHTML = data
      .map((d) => {
        // Strict linear scale anchored at 0
        const pct = Math.max(0.8, (d.val / maxVal) * 100);
        const formatted = m.unit === "KB" ? `${d.val.toFixed(1)} KB` : `${d.val.toLocaleString(undefined, { minimumFractionDigits: d.val % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })} ms`;
        return `
          <div class="bench-row${d.zoren ? " is-zoren" : ""}" title="${escapeHtml(`${d.name}: ${formatted} (${d.note})`)}" aria-label="${escapeHtml(`${d.name}: ${formatted}, ${d.note}`)}">
            <div class="bench-row-head">
              <div class="bench-row-label">
                <strong>${escapeHtml(d.name)}</strong>
                <span>${escapeHtml(d.note)}</span>
              </div>
              <div class="bench-val">${formatted}</div>
            </div>
            <div class="bench-track" role="img" aria-label="${escapeHtml(`${d.name} ${formatted}`)}">
              <div class="bench-fill" data-pct="${pct.toFixed(2)}" style="width:0%"></div>
            </div>
          </div>`;
      })
      .join("");

    if (visible) {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          rowsEl.querySelectorAll(".bench-fill[data-pct]").forEach((el) => {
            el.style.width = `${el.dataset.pct}%`;
          });
        })
      );
    }
  };

  benchTabsEl.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeKey = btn.dataset.bench;
      benchTabsEl.querySelectorAll(".seg-btn").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      render();
    });
  });

  metricTabsEl.querySelectorAll(".seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeMetric = btn.dataset.metric;
      metricTabsEl.querySelectorAll(".seg-btn").forEach((b) => {
        const on = b === btn;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      render();
    });
  });

  render();

  return {
    revealBars() {
      visible = true;
      requestAnimationFrame(() => {
        rowsEl.querySelectorAll(".bench-fill[data-pct]").forEach((el) => {
          el.style.width = `${el.dataset.pct}%`;
        });
      });
    },
  };
}
