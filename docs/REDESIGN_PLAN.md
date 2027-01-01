# Zoren Official Website Redesign Plan (`v4.7.5`)

Complete architectural rebuild of `https://zoren-lang.github.io/` and `https://zoren-lang.github.io/zoren/` as a modular, static GitHub Pages site (`docs/`).

## Source Inventory (Preserved Verbatim)
- **Version & Repos:** `4.7.5`, `https://github.com/zoren-lang/zoren`, `https://github.com/zoren-lang/zoren-lang.github.io`, `https://github.com/juniorsir` (`Pradeep @juniorsir`, Sapotra, Karauli, 23 public repos).
- **Install Commands:** `install.sh` (Linux/macOS/Termux), `install.ps1` (Windows PowerShell), `zrn i email money cidr6` (locked official repo), `v4.7.5` tarball, `zoren -e` one-liner.
- **Compiler & Playground Examples:** `quickstart.zor` (`21 -> 42` via `boost`, Run / SSA / Wasm previews), `hello.zor`, `pipeline.zor`, `sol_webhook_rbac.zor`, `api_router.zor`, `zoren repl`, plus 4 community solutions (`sol_fast_compute.zor`, `sol_backend_security.zor`, `sol_webhook_rbac.zor`, `sol_zero_dep_enclave.zor`).
- **Module Catalog:** `49` featured modules preserved verbatim (`plugins/semver.zor` updated to renamed `vercmp.zor`), clearly distinguished from the `219` total unique ecosystem modules (`80 std + 5 compiler + 134 plugins`, `0` collisions).
- **Benchmarks:** Exact `v4.7.5` AArch64 8-core measurements across `fib(38)`, `collatz 1M`, `monte carlo 10M`, `vector math 1M`, and `prime sieve 250K` — runtime, cold compile time, warm cache, and binary size. Explicitly notes Rust `-O3` leads `fib(38)` (`266.21 ms` vs `300 ms`) and Zoren's hardware `fsqrt` lowering on `complex`.
- **Targets & Security:** 10 cross-arch/OS targets, binary hardening (`PIE`, `Full RELRO`, `BIND_NOW`, `NX`, `PAC/BTI`, `SSP`), OpenSSL 3.5 `Argon2id` + `AES-256-GCM`, Ed25519 signatures, CycloneDX 1.5 SBOM, `zrn` SHA-256 lock.

## Implementation Checklist
- [x] **Phase 1 — Data Layer (`assets/data/`):** `release.js`, `examples.js`, `modules.js`, `benchmarks.js`.
- [x] **Phase 2 — Design System (`assets/css/`):** `variables.css` (dark `#08090B` + warm light theme), `base.css`, `components.css`, `animations.css`, `responsive.css` (`320px–1920px`, `>=44px` touch targets).
- [x] **Phase 3 — Interactive Modules (`assets/js/`):** `highlight.js`, `navigation.js`, `motion.js`, `hero.js` (3D layered metallic Zoren symbol + fallback), `compiler.js` (3-stage Write/Optimize/Execute), `playground.js` (fullscreen + keyboard + preview disclaimer), `modules.js` (split desktop explorer + mobile expandable), `benchmarks.js` (Runtime / Compile / Binary Size + tooltips), `main.js`.
- [x] **Phase 4 — Semantic HTML (`index.html`):** Sticky nav + Resources dropdown, hero, 3-stage compiler section, 5 alternating editorial feature storytelling sections (Performance, Syntax, Security, Ecosystem, Cross-platform), Playground, Module Explorer, Benchmarks, searchable Syntax Reference & Solutions, Security & Targets, CLI & Author, Final CTA, oversized-wordmark Footer, Open Graph metadata.
- [x] **Phase 5 — Verification:** Local HTTP server (`200 OK` on all assets), ES module `node --check` (13/13 OK), real headless Chromium DOM (`49/49` module rows, all dynamic sections populated, `0` console JS errors), visual inspection of desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) screenshots — fixed mobile `minmax(0,1fr)` overflow, `.install-cmd` fade mask, and post-font-load active nav indicator alignment.
- [x] **Phase 6 — Sync & Publish:** Mirror `index.html` + `assets/` identically to `zoren-lang/zoren` (`docs/`), `zoren-lang/zoren-lang.github.io` (root `/`), and `juniorsir/Zoren_lang` (`docs/`).
