# Zoren Security Policy & Hardening Status

## Enforced Controls (v4.7.5)
- **Compiler & ELF Hardening** (`--secure` / `--hardened`, verified via `zoren verify <bin> --security --json`):
  - `PIE` (ASLR), Full `RELRO` + `BIND_NOW`, non-executable stack (`GNU_STACK RW`), no `RWX` load segments.
  - `-fstack-protector-strong`, `-fvisibility=hidden`, `-Wl,--gc-sections`, `-mbranch-protection=standard` (AArch64 PAC/BTI), `-fcf-protection=full` (x86_64 CET), and symbol stripping (`-s`).
  - Embedded C runtime assembly compiled with `-fstack-protector-strong -mbranch-protection=standard -fPIE` (`20` canary refs in stdlib, `42` in enterprise, `89` PAC/BTI hints).
- **Cryptography & Password Hashing**:
  - OpenSSL `EVP_aes_256_gcm()` authenticated encryption (with key-versioned `secret_envelope.zor` rotation + AAD).
  - OpenSSL 3.5 native **Argon2id** (RFC 9106 PHC format) with strict pre-allocation DoS bounds, `CRYPTO_memcmp`, and `OPENSSL_cleanse`.
  - Fail-closed `/dev/urandom` CSPRNG (aborts if unavailable), branchless constant-time comparisons, honest `secure_zeroize()` (returns `0` on read-only memory).
- **HTTP/1.1 & SSE Server**:
  - Loopback-safe default bind (`127.0.0.1`), constant-time `server_sse_auth`, `ZSRV_MAX_ACTIVE_CONNS = 256`, monotonic header/body deadlines.
  - Strict RFC 9112-subset header parser rejecting duplicate `Content-Length`, `Transfer-Encoding` (`501`), whitespace before `:`, obs-folding, invalid HTTP versions, EOF-truncated bodies, and excess pipelined bytes.
  - Checked `snprintf()` bounds on HTTP/SSE output, CR/LF/NUL rejection in headers & SSE frames, mutex released prior to SSE network I/O.
  - 1024-slot open-addressed token-bucket rate limiter (monotonic ms, fail-closed on saturation).
- **Memory & Capability Safety**:
  - Dynamic chained string arenas with overflow checks and `sys_arena_checkpoint()` / `sys_arena_reset()` / `sys_http_arena_reset()` reclamation.
  - Generational safe buffer handles (`safe_buf_*`) with bounds checking, alignment-safe `memcpy`, wipe-on-free, and UAF/double-free detection.
  - `zoren audit <path> [--strict]` enforces `zoren.toml` `[capabilities]` manifests and exits nonzero on violations/errors.
- **Verification**:
  - Standalone ASan+UBSan runtime harness (`tests/security/test_runtime_sanitizers.c`).
  - Mutation fuzz harnesses (`fuzz_http_headers.c`, `fuzz_json_field.c`) — 100,000+ clean ASan+UBSan iterations.
  - CycloneDX 1.5 SBOM + `SHA256SUMS` + Ed25519 release signatures verified by `scripts/verify_release.sh`.

## Known Limitations & Production Requirements
- **No inbound TLS:** Always run `std/http_server.zor` behind Caddy, Nginx, or Cloudflare Tunnel for HTTPS.
- **Raw memory builtins:** `alloc_buffer` / `mem_read_i64` / `mem_write_i64` remain available for legacy compatibility; prefer `safe_buf_*` handles and flag raw pointer usage with `zoren audit --strict`.
- **SQLite:** Always use parameterized `db_exec_1..4` and `db_query_*` — never concatenate untrusted input into `db_exec`.
- **Anti-RE stance:** Release builds strip symbols and hide internal visibility; never embed permanent secrets in client binaries (use env vars, OS Keystore, or server-side verification).

## Reporting Vulnerabilities
Please report security issues privately to the maintainers via GitHub Security Advisories on `zoren-lang/zoren`.
