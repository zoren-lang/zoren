# `zoren4ai` Public Specification (v0.3 / v0.4)

`zoren4ai` is a **resource-bounded, AI-agent-only kernel language** in which physical data layout, numerical error, storage ownership, and scratchpad placement are explicit, independently verifiable compiler contracts.

> **For LLMs & ChatGPT:** fetch [`llms.txt`](./llms.txt) for the ultra-compact machine-readable ruleset.

## Core Architecture
- **Surface format (`.z4`):** Pure ASCII structured S-expression ANF with stable `%id` bindings, zero operator precedence, immutable loop carries, and explicit `prepare` / `execute` separation.
- **Zero-copy C11 ABI (`z4_abi.h` v1):** Caller-owned buffers, 64-byte alignment, `0` heap allocations during execution, explicit `z4_status` error codes.
- **Independent certificate verifier (`z4verify`):** Checks **6 invariants** over `.z4cert.json` outside the optimizer:
  1. Identity & coverage (SHA-256 `semantic_key`, `plan_key`, target, phase, exact temporary IDs)
  2. Independent layout & byte size derivation (checked overflow)
  3. Half-open lifetime validity `[first, end)`
  4. Alignment (`offset % align == 0`) & addressability
  5. Pairwise live-range noninterference (disjoint byte intervals)
  6. Exact high-water mark (`L ≤ U == workspace_upper ≤ workspace_cap`)
- **Note on RSS:** `.z4cert.json` proves compiler-controlled workspace placement. Process peak RSS (`VmHWM`) and throughput are **measured separately** on real hardware.

## Supported Features (v0.3 / v0.4)
- **Kernels:** `voxel_intersection` (`u2/u4/u8 × widen/UDOT × pf0/pf512`), `q4_gemv` (`blkq<i4,32,f16>` grouped `576 B` = 9×64 B, `SDOT` + `vpaddq_s32` + batched `vcvt_f32_f16`), `attention_f32` (online softmax, gather-free NEON `exp2` poly)
- **AI & Memory Primitives:** `plane<i4>` precision-certified progressive top-K pruning, 64-bit chunk-epoch `batch_pool` (`[32b epoch | 8b pool | 14b chunk | 10b slot]`) with pin-window borrows & chunk retirement on `UINT32_MAX`
- **3D Spatial Core:** `oct_norm16` (`2 B`), `mlet<64v,128t>` (`792 B`), `qbvh8` (`80 B` independent-frame, conservative outward rounding, `FN = 0`), `vbrick<8>` (`64 B`), Morton 3D (10 b/axis), `rel32` (16 B-scaled checked offsets)

## Verified Reports
- [RESULTS_BLOOD_H2H.md](./results/RESULTS_BLOOD_H2H.md) — Gate G10 paired ABBA/BAAB win vs `anomalyco/blood v0.0.30`
- [RESULTS_V03.md](./results/RESULTS_V03.md) — Voxel, Q4×Q8 GEMV (1c & 2c), Streaming Attention v2, Phase 2 3D core
- [RESULTS_V04.md](./results/RESULTS_V04.md) — `plane<i4>` top-K, 64-bit `batch_pool`, multi-level `qbvh8`, `z4c inspect`

## Examples & ABI
- [`examples/voxel.z4`](./examples/voxel.z4)
- [`examples/gemv_q4_q8.z4`](./examples/gemv_q4_q8.z4)
- [`examples/attention_f32.z4`](./examples/attention_f32.z4)
- [`z4_abi.h`](./z4_abi.h)
