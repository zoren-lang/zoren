# `zoren4ai v0.8–v0.9` — Native Animation IR, `emit-c` Backend & Live Hardware Report

> **Device:** Unisoc `ums9230T` (AArch64 · Cortex-A75 CPU 6 / Cortex-A55 CPU 0) · **Compiler:** `z4c` (`rustc --edition=2024 -F unsafe-code`) + `z4verify` (6 invariants) · **Zoren `v4.7.5`:** untouched.

## New `.z4` IR Opcodes (`z4c v0.8`)
All 8 opcodes enforce exact span element counts, bone/slot bounds (`E_BOUNDS`), access modes (`ro`/`wo`/`rw`), and return types:
- `fk_eval_dq` — topological 16-bone dual-quaternion FK (`parent < i`, 0 recursion, 0 heap)
- `skin_dqs_soa` — dual-quaternion skinning (SoA, volume-preserving)
- `morph8_apply` — sparse bind-space morph target delta application
- `quat_nlerp` — shortest-arc quaternion blending
- `srgb_blend_lin` — linear-light sRGB8 blending (`50%` black+white = `188/255`)
- `mat16_shade` — PBR-lite `z4_mat16` shading (thin-film iridescence, translucency, patterns, HDR `RGB9E5` emissive)
- `wing_flap_rad` — zero-RAM analytical wing flap oscillator (fundamental + 2nd harmonic)
- `spring_step` — exact critically-damped spring follow-through (`120 Hz`, deterministic)

## Verified Live Hardware Results (via Akash MCP + `z4-agent`)
- **`fly_anim_v08.z4`:** `0` errors, `0` warnings, `0` hints → **`VERIFIED fly_anim_v08 (4 bufs, L=1280 B, U=1280 B, cap=2048 B)`** (exact tight bound: `%skin` 512 B + `%mx/%my/%mz` 3×256 B, zero wasted padding).
- **End-to-end 8-op animation pipeline (`bench v08`, 0 B heap, median of 201 trials):**
  - **Cortex-A75 (CPU 6):** **`6.54 µs` (`0.0065 ms`)** *(warmed live run; `10.35 µs` cold boost)*
  - **Cortex-A55 (CPU 0):** **`13.19 µs` (`0.0132 ms`)**
  - Deterministic parity on both cores: `flap=-0.297 rad | spring=0.5000 | rgb=[0.702,0.658,0.559] | blend=[255,188,188]`
- **`fly_kernel.z4` (`64 B` / `8×8×8` brick collision, 4,096 bricks, median of 51 trials):**
  - **Cortex-A75 (CPU 6):** `NEON vcnt` **`9.08 ns/brick`** (`110.1 M/s`, `7.05 GB/s`), inline **`7.94 ns/brick`** (`125.9 M/s`, `8.06 GB/s`, `25.44×` vs oracle)
  - **Cortex-A55 (CPU 0):** `NEON vcnt` **`24.59 ns/brick`** (`40.7 M/s`, `2.60 GB/s`), inline **`17.94 ns/brick`** (`55.7 M/s`, `3.57 GB/s`, `19.98×` vs oracle)
- **Cache-aware `H_FUSE_BITMAP`:** `mask_stats.z4` (`256 KiB` L2-resident) now explicitly advises *"benchmark before fusing (3-pass UDOT can beat 1-pass on A75)"*.
- **`swarm_mask.z4` (Codex-authored `256 B` overlap kernel):** `0` errors/warnings/hints, **`VERIFIED swarm_mask (0 bufs, L=0 B, U=0 B, cap=0 B)`**.

## Generic `z4c emit-c` Backend (`v0.9`)
Compiles any valid `.z4` v0.3/v0.8 kernel directly to zero-heap AArch64 NEON C11 with exact proven `ws + offset` scratch placement (`z4_gen_<kernel>`), stamped with `semantic_key`, `plan_key`, `L`, `U`, and `cap`.
