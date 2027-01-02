# `zoren4ai` v0.3 — Complete Verified Results (M1–M6 + v2 + Phase 2 3D)

> **Device:** Unisoc `ums9230T` (AArch64 · CPUs 6–7 Cortex-A75 `1.95 GHz` · CPUs 0–5 Cortex-A55 `1.82 GHz` · `asimd`, `fphp`, `asimdhp`, `asimddp` / `SDOT`+`UDOT`)  
> **Stack:** Zero-dep Rust (`rustc 1.100.0 --edition=2024 -F unsafe-code`, zero Cargo crates) + C11/NEON (`clang 21.1.8 -O3 -march=armv8.2-a+fp16+dotprod -mtune=cortex-a75 -ffp-contract=off`)  
> **Isolation:** Zoren `v4.7.5` (`zoren/`, `std/`, `plugins/`, `zrn`) completely untouched.

## 1. Real Measured Benchmarks (`VmHWM` = true per-process peak)
| Workload | Threads / Core | Best `z4` Variant | Time | Throughput | `VmHWM` | Speedup / Memory Win |
| --- | --- | --- | ---: | ---: | ---: | --- |
| **Voxel AND** `512³` (`32 MiB`) | 1c A75 (CPU 6) | `u2_udot_pf512` | **`3.587 ms`** | **`9.35 GB/s`** | **`35,332 kB`** | **`17.07×` faster** than `256 MiB` naive (`61.449 ms`, `297,336 kB`); `1.08×` vs Rust `u64` (`3.870 ms`); ~tied w/ C11 scalar `u64` (`3.624 ms`, DRAM ceiling) |
| **Voxel AND** `512³` (`32 MiB`) | 1c A55 (CPU 0) | `u8_udot_pf0` | **`6.169 ms`** | **`5.44 GB/s`** | — | **`1.27×` vs C11 scalar `u64` (`7.815 ms`)**, **`1.22×` vs best widening NEON (`7.502 ms`)** |
| **Q4×Q8 GEMV** `8192×8192` (`36 MiB`) | 1c A75 (CPU 6) | `v1 r1_c1_pf256` | `16.360 ms` | `2.31 GB/s` | `39,672 kB` | `6.41×` vs `256 MiB` naive FP32 (`104.915 ms`, `301,640 kB`); **`7.11×` smaller weights** |
| **Q4×Q8 GEMV v2** (`vpaddq_s32` + `vcvt_f32_f16`) | 1c A75 (CPU 6) | `v2_1c_r1` | **`15.637 ms`** | **`2.41 GB/s`** | — | **`1.05×` vs v1**, **`6.71×` vs naive FP32**, `max\|E_kernel\|=3.34e-6` (**`3.5×` more accurate**) |
| **Q4×Q8 GEMV v2** *(persistent pool)* | **2c A75 (6+7)** | `v2_2c_pool` | **`8.465 ms`** | **`4.46 GB/s`** | — | **`1.85×` vs 1c**, **`12.39×` vs naive FP32 (`104.915 ms`)** |
| **Streaming Attn v1** `seq=4096, d=64` | 1c A75 (CPU 6) | `bq8_bk32 (expf)` | `990.01 ms` | `4.34 GFLOP/s` | **`6,776 kB`** | `3,200 B` scratch / `16,384 B` cap (`16.93×` vs `68 MiB` scores); `max_err=1.76e-8` |
| **Streaming Attn v2** *(gather-free NEON `exp2`)* | 1c A75 (CPU 6) | `v2_bq8_bk32` | **`637.85 ms`** | **`6.73 GFLOP/s`** | — | **`1.55×` vs v1** (`0` `expf` calls), **`max_err=1.84e-8`** vs FP64 oracle (`exp2` sweep `[-87,0]`: `max_abs=2.30e-6`, `max_rel=5.10e-6`) |

## 2. Phase 2 — 3D Spatial Core (All Verified)
| Primitive | Packed Size | Ratio vs Naive | Verified Quality / Safety |
| --- | ---: | ---: | --- |
| **`oct_norm16`** | **`2 B`** | **`6.00×`** vs `12 B f32x3` | `max_err = 0.941°` across 50,000 Fibonacci sphere normals |
| **`mlet<64v,128t>`** | **`792 B`** | **`3.88×`** vs `3,072 B` | `max_err = 0.522 mm` on 1 m cube (`11/11/10` local coords + `u8` idx + `oct_norm16`) |
| **`qbvh8` (indep-frame)** | **`80 B`** | **`2.80×`** vs `224 B` binary | **100,000 random rays: `FN = 0` (ZERO false negatives!)**, `FP = 0.10%` (`791` / `795,668` misses) |
| **`rel32` (16 B-scaled)** | **`4 B`** | **`2.00×`** vs `8 B` ptr | Checked overflow-safe bounds resolution up to `64 GiB` (**PASS**) |

## 3. Verification & Assembly Audits
- `z4c self-test` (`750 KB`, zero crates, `-F unsafe-code`): **PASS** (SHA-256 KATs + 10 negative cases + determinism)
- `z4verify self-test` (`585 KB`, independent 6-invariant verifier): **PASS** (reuse + 9 mutations rejected + all 3 `.z4cert.json` verified)
- `malloc`: **`0`** across all 5 kernel translation units (`voxel`, `gemv`, `gemv_v2`, `attention`, `attention_v2`)
- `gemv_v2`: `sdot=40, addp=15` · `attention_v2`: `fmla=66, expf=0`
- ASan + UBSan (`voxel_bench`): **0 errors, 0 UB** · `z4_ping_v1(11) == 40`: **PASS**

*(Note: Blood head-to-head remains unmeasured because `anomalyco/blood` is not installed on this host; no Blood victory claim is made without paired ABBA/BAAB measurements.)*
