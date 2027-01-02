# `zoren4ai v0.3` vs `anomalyco/blood v0.0.30` — Verified Head-to-Head Report

> **Date:** 2027-01-02 · **Device:** Unisoc `ums9230T` (AArch64 · CPU 6 Cortex-A75 `1.95 GHz` · CPU 0 Cortex-A55 `1.82 GHz`)  
> **Blood:** `anomalyco/blood v0.0.30` (`#a0f93d20`), built via `BLOOD_CPU=cortex-a75 blood build --release --opt 3 --lto=thin` (`137 KB` binary)  
> **zoren4ai:** `v0.3` (`libz4.so` `14 KB`, `libz4.a` `11 KB`), compiled via `clang 21.1.8 -std=c11 -O3 -march=armv8.2-a+fp16+dotprod -mtune=cortex-a75 -ffp-contract=off`  
> **Parity:** **Exact identical input seed** (`0x5A34A1C0DE123456`) and **exact identical checksum (`33557073`)** on every single run.

## Gate G10 Paired ABBA/BAAB Results (`512³ = 134,217,728` voxels, `32 MiB` bitmaps)

| Core | Pairs (`n`) | Blood `v0.0.30` *(best-of-15)* | `zoren4ai v0.3` *(median-of-15)* | Paired Speedup (`Blood/z4`) | 95% Bootstrap CI | Gate G10 |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| **Cortex-A75 (CPU 6)** | 15 | `3.973 ms` *(3.854–5.852)* | **`3.872 ms`** *(3.669–4.942)* | **`1.058×`** | **`[1.012×, 1.193×]`** | **WIN** (`≥1.05×` & CI `>1.00×`) |
| **Cortex-A55 (CPU 0)** | 7 | `8.234 ms` *(7.919–11.141)* | **`6.263 ms`** *(6.025–8.004)* | **`1.314×`** | **`[1.285×, 1.331×]`** | **WIN** (`≥1.05×` & CI `>1.00×`) |

*(Note: this comparison is **slightly conservative in Blood's favor** because `voxel_blood` reported its **minimum** of 15 reps while `zoren4ai` reported its **median** of 15 reps!)*

## Root Cause (Verified via `llvm-objdump -d`)
- **`anomalyco/blood v0.0.30` DID auto-vectorize** (`cnt: 64`, `udot: 64`, **not** a weak strawman!).
- **However**, because Blood's loop carried `u64`, LLVM emitted **8× `movi v*.2d, #0` accumulator resets inside the hot loop** to widen back to `u64` lanes every iteration, plus **`0` `prfm` prefetches** (`brk: 14` elsewhere in binary).
- **`zoren4ai v0.3`** proves `512³ = 134,217,728 < 2³²` statically and keeps **persistent `u32x4` accumulators across the entire `32 MiB` sweep** (`cnt: 58`, `udot: 30`, `prfm: 12`, `malloc: 0`), winning on **both** the big core (DRAM-ceiling limited) and little core (compute/pipeline limited — **`1.314×`**!).

## Artifacts
- Blood benchmark: [main.blood](file:///root/Zoren_lang/zoren4ai/bench/blood_voxel/voxel_bench/main.blood)
- Paired ABBA/BAAB harness: [paired_blood_vs_z4.py](file:///root/Zoren_lang/zoren4ai/bench/paired_blood_vs_z4.py)
- Previous M1–M6 + v2 + 3D spatial report: [RESULTS_V03.md](file:///root/Zoren_lang/zoren4ai/RESULTS_V03.md)
- Honest scope note: this proves Gate G10 for **`voxel_intersection`** against idiomatic `u64.popcount` Blood. Blood **does** also ship `std.simd.i8x16.sdot` and `std.simd.u8x16.popcount` — writing hand-tuned Blood SIMD versions for Voxel AND Q4×Q8 GEMV is the next honest stress-test!
