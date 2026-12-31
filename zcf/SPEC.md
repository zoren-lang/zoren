# ZCF — Zero-Ambiguity Config Format (Specification v1.0)

**License:** MIT / Apache-2.0 (open, universal, language-agnostic)  
**File extension:** `.zcf`  
**Encoding:** UTF-8 (no BOM), LF (`\n`) line endings recommended.

ZCF is a compact, human-readable, security-first configuration format designed to eliminate YAML/TOML parser-differential bugs, recursion/anchor DoS, ambiguous scalars, and unverified config tampering.

---

## 1. Hard Security Limits (Mandatory Defaults)

Every compliant parser MUST enforce these limits before allocating unbounded memory:

| Limit | Default |
| :--- | :--- |
| Maximum file size | `1,048,576` bytes (1 MiB) |
| Maximum lines | `16,384` |
| Maximum nesting depth | `4` levels |
| Maximum single string length | `65,536` bytes (64 KiB) |
| Maximum list elements | `4,096` |
| Duplicate keys (same scope) | **Hard error** |
| Raw control characters (`0x00–0x08`, `0x0B–0x1F`, `0x7F`) | **Hard error** |

---

## 2. Document Structure

1. The first non-blank, non-comment line MUST be the version header:
   ```text
   @zcf 1
   ```
2. Comments begin with `#` (outside strings) and run to end of line.
3. Keys match `^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$`.
4. Sections end with `:` and indent child entries by exact multiples of **2 spaces** (tabs rejected for indentation):
   ```text
   server:
     host "127.0.0.1"
     port 8080
     tls:
       enabled true
   ```
5. Entries are `key <spaces> value` (no `=`, no commas, no braces).
6. Optional final integrity seal line (must be the last non-blank, non-comment line):
   ```text
   @sig ed25519:<base64-signature>
   ```
   The signature covers the exact **canonical UTF-8 bytes** of the document **excluding** the `@sig` line (and trailing blank lines before it), terminated by a single `\n`.

---

## 3. Data Types (Exactly 7 — Zero Ambiguity)

| Type | Grammar | Reject Examples |
| :--- | :--- | :--- |
| **String** | `"..."` with escapes `\"`, `\\`, `\n`, `\r`, `\t`, `\uXXXX` | `'single'`, unescaped control chars, `\q` |
| **Int** | Signed 64-bit decimal, optional `_` separator (`0`, `-42`, `65_536`) | Leading zero octal `010`, `0x10`, overflow > 64-bit |
| **Float** | Decimal containing `.` or `e`/`E` (`3.14`, `-1e-5`) | `NaN`, `Inf`, `1.`, `.5` |
| **Bool** | `true` or `false` | `yes`, `no`, `on`, `off`, `True` |
| **Null** | `null` | `nil`, `None`, `~` |
| **Hash** | `sha256:<64-hex>` or `sha512:<128-hex>` (lowercase normalized) | Truncated or non-hex digest |
| **List** | `[v1 v2 ...]` whitespace-separated values (single-line, any scalar/hash/list up to max depth) | Trailing garbage, unclosed `[` |

No anchors, no aliases, no merge keys, no implicit dates, no unquoted strings.

---

## 4. Canonical Encoding (`fmt`)

Two compliant encoders given the same logical document MUST emit byte-identical output:
1. Header line `@zcf 1\n`
2. Keys sorted lexicographically (UTF-8 codepoint order) within every section.
3. Indentation: `2 * depth` ASCII spaces (`0x20`).
4. Single space between `key` and `value`.
5. No comments, no trailing spaces, single `\n` terminator at EOF.
6. Hashes lowercased; integers without `_` separators.
7. If signed, `@sig ed25519:<base64>\n` appended as the final line.

---

## 5. Reference Implementations & Interop

- **Python** (zero deps): `zcf/python/zcf.py`
- **Node.js / ESM** (zero deps): `zcf/js/zcf.mjs`
- **Zoren** (native plugin): `plugins/zcf.zor` (`bring zcf`)
- **JSON interop:** `to-json` converts any `.zcf` document into deterministic JSON (hashes become `{"$hash":"sha256:..."}` or plain `"sha256:..."` string — v1 emits `"sha256:<hex>"` strings for universal drop-in compatibility).
