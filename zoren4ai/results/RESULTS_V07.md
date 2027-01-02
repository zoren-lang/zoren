# `zoren4ai v0.7` — Animation, Skinning, Colors, Materials & Procedural Motion Report

> **Device:** Unisoc `ums9230T` (AArch64 · Cortex-A75 CPU 6 / Cortex-A55 CPU 0) · **Design review:** Codex (`gpt-6.3-astra`, [CODEX_ANIM_SKIN_V07.md](CODEX_ANIM_SKIN_V07.md)) · **ASan + UBSan:** **0 errors, 0 UB** · **Zoren `v4.7.5`:** untouched.

## Implemented Binary Layouts (All `_Static_assert` Verified)
| Struct | Size | Role |
| --- | ---: | --- |
| `z4_rgb565` / `z4_rgb9e5` | `2 B` / `4 B` | Compact sRGB albedo & shared-exponent HDR emissive |
| `z4_mat16` | `16 B` | PBR-lite material (4× smaller than 64 B AoS, 4 per cache line) |
| `z4_skin_view` | `16 B` | Swappable palette pointer view (0 B geometry duplication) |
| `z4_mlet_binding` | `4 B` | Meshlet-to-material-slot binding |
| `z4_bone16` | `16 B` | Compact skeleton joint (smallest-three quat + `i16[3]` + `parent`) |
| `z4_dq32` / `z4_affine48` | `32 B` / `48 B` | Dual-quaternion & affine skinning transforms |
| `z4_inf4` / `z4_inf8` | `4 B` / `8 B` | 4-bone vertex influences (`sum = 15×17 = 255` / `sum = 255`) |
| `z4_clip32` / `z4_player16` | `32 B` / `16 B` | Integer-tick clip header & player (`48,000 ticks/s`) |
| `z4_morph8` / `z4_morph14` | `8 B` / `14 B` | Sparse bind-space morph target deltas |
| `z4_osc8` / `z4_spring8` | `8 B` / `8 B` | Zero-RAM oscillator & critically-damped analytical spring |
| `z4_asset64` | `64 B` | Little-endian, pointer-free container header |
| `z4_anim_workspace` | `2,560 B` | Reusable `alignas(16)` rig + pose + active-meshlet SoA workspace |
| `z4_instance64` | `64 B` | Per-instance state (`128 B` with 8 scalar springs) |

## Verification Suite Results (Exact Measured Output)
- **sRGB8 ↔ linear LUT:** exact roundtrip (`max_err = 0`); 50% linear blend of black + white = **`188/255`** (vs naive `128/255`).
- **`RGB9E5` HDR encode/decode:** exact `0.5-LSB` bound; peak channel rel err **`0.0369%`**, dim channel **`2.40%`** at `65,000`.
- **Smallest-three 32-bit quaternion (`4 B` vs `16 B` = `4.00×`):** max error **`0.2167°`** over 100,000 Fibonacci axes (`≤ 0.28°` bound).
- **Largest-remainder weight quantization:** `inf8 sum = 255`, `inf4 × 17 sum = 255` exact.
- **Topological skeleton validator:** 16-bone acyclic insect rig accepted; cyclic rig (`parent >= i`) rejected.
- **Candy-wrapper 180° twist proof (`8/7` weight):** DQS `r = 1.0000` (**`0%` shrink**) vs LBS `r = 0.0667` (**`93.3%` collapse**).
- **Integer-tick playback clock:** `Loop`, `Once`, `PingPong`, and negative reverse scrub verified.
- **Sparse `z4_morph8` delta:** exact sparsity (vertex 5 = `+10.00 mm`, others untouched).
- **Critically-damped spring (`120 Hz`):** bit-exact deterministic replay (`settled x = -0.500000`).
- **Reference creature asset budget (512 v, 1,024 t, 16 bones, 4 skins, 3 clips, 2 morphs):** `126,112 B` classic AoS → **`17,760 B`** v0.7 (**`7.10×` smaller**, `85.92%` reduction, `0 B` kernel heap).

## Measured Hardware Performance (16-bone FK + 512-vertex DQS, 8×64 meshlets, 4-bone `inf4`, median of 201 trials)
| Core | Median Time | vs Codex Target (`0.25 ms`) |
| --- | ---: | ---: |
| **Cortex-A75 (CPU 6)** | **`45.81 µs` (`0.0458 ms`)** | **`5.46×` faster** |
| **Cortex-A55 (CPU 0)** | **`95.08 µs` (`0.0951 ms`)** | **`2.63×` faster** |

## Rendered Multi-Skin Animated Demo
- 4 swappable 8-slot skins (`Emerald Forest`, `Amber Desert`, `Cyber Night`, `Royal Iridescent`) — **`512 B` total** vs `2,048 B` classic AoS, swapped via 1 pointer (`z4_skin_view`), zero geometry duplication.
- Procedural bind-space patterns (`HEX_EYE`, `STRIPES`, `VEINS`, `NOISE`, `SCALES`) + thin-film interference iridescence + translucency + HDR `RGB9E5` emissive + `v0.5` `oct_norm24` normals + soft shadows + `z4_osc8` wing flaps + `z4_spring8` antennae + tripod insect gait.
- Outputs (also copied to `/sdcard/Download/` and scanned into Android Gallery):
  - `out/v07_skins_grid.png` (`768×512`, `126 KB`, rendered in `7,022.7 ms`)
  - `out/v07_fly_animated.gif` (`384×256`, 48 frames @ 24 fps, `702 KB`)
  - `out/v07_fly_animated.mp4` (`384×256`, 48 frames @ 24 fps, H.264, `105 KB`)
  - Render speed: `82,511.8 ms` total (`1,719.0 ms/frame` single-core A75 unthreaded software raymarch).
