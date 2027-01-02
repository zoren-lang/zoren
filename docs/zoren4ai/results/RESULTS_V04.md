# `zoren4ai v0.4` — Verified New Subsystems & Results

> **Device:** Unisoc `ums9230T` (AArch64 · Cortex-A75 CPU 6) · **Zoren `v4.7.5`:** completely untouched.

## 1. Precision-Certified Progressive Bit-Plane Top-K (`native/bitplane_topk.c`)
- **Exact interval bound:** `q = 4*hi + lo`, `y_hat = ∑ s*(4*hi + 1.5)*x`, `|y - y_hat| ≤ ∑ 1.5*|s|*|x|`
- **4,096 embeddings × 256 dims (`top-K = 16`):**
  - **Exact top-16 ID parity:** **PASS (`16/16` identical to full Q4 scan)**
  - **LSB planes skipped:** **`2,228 / 4,096` (`54.39%` pruned — never read!)**
  - **Ideal payload read:** **`436.8 KiB` vs `576.0 KiB` (`1.32×` less traffic)**
  - **Honest scalar timing note:** `pruned = 4.181 ms` vs `full = 2.739 ms` (`0.66×`) because the entire 576 KiB dataset fits in CPU cache and the unvectorized prototype does scalar bit unpacking + a second pass on refined rows — expected to flip to a clear win on DRAM-resident multi-MB/GB indexes or NEON-vectorized `plane<i4>` scans.

## 2. 64-Bit Chunk-Epoch Batch Pool + Pin Windows (`native/batch_pool.c`)
- **Handle layout:** `[63..32] epoch | [31..24] pool_id | [23..10] chunk | [9..0] slot`
- **Safety tests:** pin blocks reset (`Z4_POOL_E_PINNED`), stale handle rejected (`Z4_POOL_E_STALE`), `UINT32_MAX` retires chunk cleanly (`Z4_POOL_E_RETIRED`, zero silent wraparound) — **PASS**
- **Epoch metadata (1,048,576 items):** **`4,096 B`** vs `8,388,608 B` per-object 8 B header = **`2,048×` smaller**!

## 3. `vbrick<8>` + Morton 3D + Multi-Level `qbvh8` (`native/scene3d.c`)
- **Morton 3D (10 b/axis):** `10,000` roundtrips **PASS**
- **`vbrick<8>`:** **`64 B` exact**, safe `ctz(0) = 64` **PASS**
- **Multi-level `qbvh8` (`4,096` random AABBs):**
  - Build: **`2.80 ms`**, **`585` nodes = `46,800 B`** vs `131,040 B` binary BVH = **`2.80×` smaller**
  - Brute-force verification (`5,000` rays): **`FN = 0` (ZERO false negatives!)**, `hits = 1,243`
  - Throughput (`50,000` rays): **`94.80 ms`** (**`0.53 M rays/s`**)

## 4. `z4c inspect` (3-Tier Content-Addressed Keys)
- Zero-dep Rust (`-F unsafe-code`) now emits structured JSON with `semantic_key`, `plan_key`, `object_key`, `workspace_upper`, `workspace_cap`, `lower_bound`, `stack_cap`, and `events`.

## 5. Sanitizer Catch & Fix
- **ASan + UBSan caught a real bug** in `bench/v04_suite.c` (`test_batch_pool` passed a 4-byte `uint32_t` to a 16-byte `elem_bytes = 16` pool!). Fixed to `uint32_t val[4]` and re-verified clean.
