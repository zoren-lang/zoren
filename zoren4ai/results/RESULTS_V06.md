# `zoren4ai v0.6` — Static Analyzer, Duplication & Complexity Engine

> **Zero external crates**, Rust 2024 `-F unsafe-code`, **0 compiler warnings**. Audit blueprint: [CODEX_QUALITY_V06.md](file:///root/Zoren_lang/zoren4ai/CODEX_QUALITY_V06.md).

## Critical Bug Fixed
- **`canonical_kernel_str` omitted both executable bodies!** Replaced with **`compute_semantic_merkle()`** (`z4-sem-v2`): alpha-normalized Merkle hash covering **both `prepare` and `execute`**, referenced expanded layouts, literal bit patterns, and contracts. Renaming locals preserves `semantic_key`; changing a single opcode alters it.
- **`plan_key` upgraded (`z4-plan-v2`):** hashes every sorted buffer's `(id, layout, bytes, align, offset, first, end)` + target + cap + events.

## New Detectors & Capabilities (`src/z4c/diag.rs` + `src/z4c/analyze.rs`)
| Category | Implemented Codes |
| --- | --- |
| **Error Detection** | `E_DUP_KERNEL`, `E_LITERAL_RANGE`, `E_OVERFLOW` / `W_MAY_OVERFLOW` (checked `i128` intervals + affine carry solving), `E_DIV_ZERO` / `W_MAY_DIV_ZERO`, `W_MAY_OOB` (dynamic load & `dot_q4_q8_32` indices), `E_OP_DOMAIN`, `W_FP_RANGE` (`exp`/`exp2`), `E_ALIAS` (distinct attention scratch), `E_UNINIT`, `W_DEAD_STORE`, Damerau–Levenshtein typo suggestions (`%btoh` → `%both`, unique distance ≤ 2) |
| **Duplication Detection** | `H_DUP_KERNEL` (alpha-equivalent bodies), `H_DUP_LAYOUT` (equivalent layouts), `H_CSE` (exact duplicate pure expression), `H_REDUNDANT_SCRATCH`, **`H_FUSE_BITMAP`** (catches `{AND(a,a), AND(b,b), AND(a,b)}` 3-pass triple!) |
| **Complexity Budgets** | `ast_nodes` (512/8192), `block_depth` (8/32), `loop_nest` (4/8), `peak_live_scalars` (24/256), `static_ops` (256/4096), `W_FRAGMENTATION` (`(U-L)/U > 25%` when `U-L ≥ 256 B`) → `H_SPLIT` / `E_BUDGET` |
| **Unified JSON v2** | Single `{version:2, ok, source_hash, summary:{errors,warnings,hints,suppressed,truncated}, kernels:[], diagnostics:[]}` envelope on stdout for both success & failure |

## Verification Results (All Passing)
- `z4c self-test`: **PASS** (SHA-256 KATs + 10 v0.3 negative tests + 12 v0.6 detectors + alpha-rename Merkle test + `%btoh → %both` typo hint)
- `voxel.z4`: `errors:0, warnings:0, hints:0`
- `gemv_q4_q8.z4`: `errors:0, warnings:0, hints:0` *(affine carry `%rows ∈ [0, 8191]`)*
- `attention_f32.z4`: `errors:0, warnings:0, hints:0` (`workspace_upper=1680 / 16384`, `L=1584`)
- `mask_stats.z4`: `errors:0, warnings:0, hints:1` (**`H_FUSE_BITMAP`** — relational `both ≤ na, nb` prevented false underflow warnings!)
