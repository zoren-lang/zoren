# `zoren4ai v0.5` — High-Precision 3D Detail Report

> **Device:** Unisoc `ums9230T` (AArch64 · Cortex-A75 CPU 6) · **ASan + UBSan:** **0 errors, 0 UB** · **Zoren `v4.7.5`:** untouched.

## Verified Precision Upgrade (100,000 Fibonacci Sphere Normals & 1 m Cube)
| Primitive | Size | vs `f32x3` (`12 B`) | Measured Max Error | Precision Gain |
| --- | ---: | ---: | ---: | ---: |
| `oct_norm16` | `2 B` | `6.00×` smaller | `0.9350°` | baseline |
| **`oct_norm24`** | **`3 B`** | **`4.00×` smaller** | **`0.0626°`** | **`14.9×` more precise** |
| `qpos<11,11,10>` | `4 B` | `3.00×` smaller | `0.5985 mm` | baseline |
| **`qpos16`** | **`6 B`** | **`2.00×` smaller** | **`0.0132 mm`** | **`45.3×` more precise** |
| **`mlet_hq<64v,128t>`** | **`984 B`** | **`3.12×` vs `3,072 B`** | `qpos16 + oct_norm24 + u8 idx + 24 B frame` | `< 1 KiB` studio meshlet |

## Additional v0.5 Capabilities
- **Exact Möller–Trumbore ray-triangle hit** (`z4_ray_tri_hit`): **PASS** (`t = 2.0000, u = 0.20, v = 0.20`)
- **Smooth SDF primitives** (`sphere`, `torus`, `round_box`, `smin`): **0 B persistent mesh RAM**, rendered `640×400` glossy amber torus + mint orb + beveled pedestal + soft shadows with `oct_norm24` normals in **`171.7 ms`** single-core Cortex-A75!
- **Generalized `bitmap_and_count`**: updated `z4c` to accept any matching `(span ro u8 N)` (`N >= 1`), independently verifying ChatGPT's generated `mask_stats.z4` (`L = 0 B, U = 0 B`).
