<div align="center">

# ⚡ Zoren Programming Language

### *Pythonic Simplicity. Bare-Metal AArch64 Speed. Zero-GC Chamber Safety. 219 Unique Modules.*

[![CI](https://github.com/zoren-lang/zoren/actions/workflows/ci.yml/badge.svg)](https://github.com/zoren-lang/zoren/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-4.7.5-00e5c3.svg)](https://github.com/zoren-lang/zoren/releases)
[![Arch](https://img.shields.io/badge/targets-x86__64%20%7C%20ARM64%20%7C%20RISC--V%20%7C%20ARMv7%20%7C%20Wasm32-green.svg)](https://github.com/zoren-lang/zoren)
[![OS](https://img.shields.io/badge/os-Linux%20%7C%20macOS%20%7C%20Windows%20%7C%20Android%20%7C%20FreeBSD-blue.svg)](https://github.com/zoren-lang/zoren)
[![Tests](https://img.shields.io/badge/tests-312%2F312%20passed-brightgreen.svg)](https://github.com/zoren-lang/zoren)
[![Modules](https://img.shields.io/badge/modules-80%20std%20%2B%205%20compiler%20%2B%20134%20plugins-purple.svg)](plugins)
[![Python SDK](https://img.shields.io/badge/python%20sdk-pyzoren%20v1.0-3776AB.svg?logo=python&logoColor=white)](pyzoren)
[![VS Code](https://img.shields.io/badge/vscode-v1.3.0-007ACC.svg?logo=visualstudiocode&logoColor=white)](dist/zoren-lang-1.3.0.vsix)
[![License](https://img.shields.io/badge/license-MIT-orange.svg)](LICENSE.md)

[**Quickstart**](#-zoren-in-30-seconds) •
[**Benchmarks**](#-bare-metal-benchmarks-aarch64-linux) •
[**Modules (218)**](#-218-built-in-modules-84-std--134-plugins) •
[**Security**](#-security--verified-releases) •
[**Editors**](#-editor--lsp-support) •
[**Python SDK**](#-use-from-python-pyzoren)

</div>

---

## 💡 Why Developers Try Zoren

Normally you pick one: **Python** for readability or **Rust/C++** for native speed.  
**Zoren gives you both in one ~61 KB binary toolchain:**

1. **Zero Boilerplate:** Write 2-line scripts (`bind name = "Zoren"` + `post("Hi {name}!")`), natural chained dot dataflows (`x.double().add(4)`), `enum`s, and bitwise ops without ceremony.
2. **Native Speed & Fast Compiles:** Compiles directly to **AArch64 machine code** and **WebAssembly (`wasm32`)** with dead-flow pruning, precompiled runtime objects, direct `llvm-mc` + `ld.lld` linking, and a content-addressed incremental build cache (**294 ms–1.36 s cold**, **23–31 ms warm**).
3. **219 Unique Modules (0 Collisions):** `80` stdlib + `5` compiler + `134` single-name plugins — HTTP router, SQL builder, email/IBAN/Luhn/money, IPv4/IPv6 CIDR SSRF guards, MIME sniffing, cookies, HTML escaping, logfmt, path traversal jail, INI/ZCF/YAML/TOML, Raft/Paxos, HNSW vector search, JWT/TOTP/Argon2id — imported in one line via `bring <name>`.
4. **Hardened by Default:** PIE/ASLR, Full RELRO, `BIND_NOW`, NX stack, stack canaries (SSP), ARM64 PAC/BTI, OpenSSL 3.5 Argon2id + AES-256-GCM, generational safe buffer handles, and Ed25519-signed releases with CycloneDX 1.5 SBOM.
5. **Instant Tooling:** Interactive REPL, `-e` one-liner eval, `zoren plugin` with auto-update checks, `zoren verify --security`, AST linter (`zoren check`), doc generator (`zoren doc`), and LSP for **VS Code, Neovim, Zed, Helix, Vim, Sublime**.

---

## ⚡ Zoren in 30 Seconds

No `main()` boilerplate required for scripts:

```zoren
// hello.zor
enum Role { Guest = 1, Admin = 7 }

flow double(x: Int) -> Int {
    deliver x * 2
}

bind user = "Alex"
bind score = (21).double()
post("Hello {user}! score={score}, role={Role::Admin}")
```

Run it immediately:
```bash
zoren run hello.zor          # Hello Alex! score=42, role=7
zoren -e "0xFF & 0x0F"       # => [Int]: 15
zoren build hello.zor        # Builds standalone ~61 KB ./hello binary
zoren                        # Launches interactive REPL
```

Real-world plugin example:
```zoren
bring router
bring sqlq
bring email
bring money
bring logfmt

flow main() -> Int {
    bind query = sql_select("users", "id, name")
        .sql_where_eq("status", "active")
        .sql_limit(25)

    bind total = (10000).money_with_tax_bps(1800)
    bind line = logfmt_line("INFO", "billing", total.money_format("INR"))
        .logfmt_append("user", "Alice@Example.com".email_mask())

    post(query)
    post(line)
    deliver 0
}
```

---

## 🛠️ Quick Install (All OS & Architectures)

Linux (`x86_64`, `aarch64`, `riscv64`, `armv7`), macOS (`arm64` Apple Silicon & `x86_64`), Android Termux, & FreeBSD:
```bash
curl -sSL https://raw.githubusercontent.com/zoren-lang/zoren/master/install.sh | bash
```

Windows (`x64` & `ARM64` PowerShell):
```powershell
irm https://raw.githubusercontent.com/zoren-lang/zoren/master/install.ps1 | iex
```

Check targets & everyday commands:
```bash
zoren targets                            # List all Arch/OS triples & detected linkers
zoren build app.zor --target linux-x64   # Cross-target x86_64 Linux
zoren build app.zor --target windows-x64 # Windows PE (.exe) target
zoren build app.zor --target macos-arm64 # Apple Silicon macOS target
zoren build app.zor --target riscv64     # RISC-V 64GC target
zoren build app.zor --target wasm32      # WebAssembly + browser runner
zoren build app.zor --emit-c -o app.c    # Portable standalone C11 output
zoren plugin list                        # Browse all 134 plugins with descriptions
zoren plugin info money                  # Inspect plugin functions
zoren verify ./app --security            # Audit ELF PIE/RELRO/BIND_NOW/NX/stripped
```

<details>
<summary><b>Everyday CLI commands</b></summary>

| Command | Shortcut | What it does |
| :--- | :--- | :--- |
| `zoren` | — | Open interactive REPL |
| `zoren -e "<code>"` | `eval` | Evaluate expression or snippet |
| `zoren run <file.zor>` | `r` | Compile cleanly and execute |
| `zoren build <file.zor>` | `b` | Compile standalone executable (`--secure`, `--fast`, `--no-cache`) |
| `zoren verify <bin> --security` | — | Verify ELF exploit mitigations (supports `--json`) |
| `zoren new <name>` | `init` | Create new Zoren workspace |
| `zoren check [path]` | `c` | Run static linter & typechecker |
| `zoren fmt <file.zor>` | — | Format source file |
| `zrn i <pkg_name>` | `install` | Install plugin from official GitHub repo (SHA-256 verified) |
| `zrn search / ls / rm <pkg>` | — | Search, list, or remove official plugins |
| `zoren plugin <cmd>` | `p` | `list`, `info`, `search`, `new`, `verify`, `update` |
| `zoren web <file.zor>` | — | Compile to WebAssembly (`.wasm`) + HTML runner |
| `zoren doc [path]` | — | Generate Markdown + HTML API docs |
| `zoren doctor [path]` | — | Security, range & memory analyzer |

</details>

---

## 💻 Interactive REPL

```text
▲ Zoren REPL — Interactive Studio
  Type expressions (2 + 2), bindings (x = 42), or :help (:q to exit)

zoren> x = 21
✓ x: Int = 21
zoren> x * 2
=> [Int]: 42
zoren> enum Tier { Free = 1, Pro = 5 }
✓ enum Tier
zoren> Tier::Pro
=> [Int]: 5
zoren> flow triple(n: Int) { deliver n * 3 }
✓ flow triple
zoren> 4 |> triple()
=> [Int]: 12
zoren> post("Hi {x}")
Hi 21
```

---

## 📊 Bare-Metal Benchmarks (AArch64 Linux, 8 cores)

Measured head-to-head on **Zoren `4.7.5` (`--fast`)** vs **`clang++ 21.1.8 -O3`**, **`rustc 1.100.0 -C opt-level=3`**, **`Node.js v22.22.1`**, and **`Python 3.14.4`**.

### Runtime (reported inner time, lower is better)

| Benchmark | Zoren `4.7.5` | C++ `-O3` | Rust `-O3` | Node `v22` | Python `3.14` | vs Python |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Complex Vector Math (`1M`)** | **47 ms** | 76.87 ms | 73.72 ms | 333.14 ms | 4,960.89 ms | **105x faster** |
| **Recursive `fib(38)`** | 300 ms | 338.20 ms | **266.21 ms** | 1,263.69 ms | 12,569.06 ms | **41.9x faster** |
| **Collatz Conjecture (`1M`)** | **219 ms** | 286.67 ms | 282.17 ms | 2,435.66 ms | 22,838.57 ms | **104x faster** |
| **Monte Carlo Pi (`10M`)** | **174 ms** | 220 ms | 220 ms | 801.73 ms | 11,632.34 ms | **66.9x faster** |
| **Prime Count `≤ 250K`** | **19 ms** | **19 ms** | **19 ms** | 116.22 ms | 690.34 ms | **36.3x faster** |

> **Honest note:** On `complex`, Zoren's AArch64 backend recognizes the integer Newton-`isqrt` loop and lowers it to guarded hardware `scvtf; fsqrt; fcvtzs` (same exact checksum `815953000` as C++/Rust). Large real-world programs relying on full LLVM auto-vectorization still benefit from `rustc`/`clang++`.

### Cold Compile Time & Binary Size

| Benchmark | Zoren Cold | Zoren Warm | C++ `-O3` | Rust `-O3` | Zoren Size | Rust Size |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `complex` | **1,361.1 ms** | 30.8 ms | 6,530.3 ms | 1,576.4 ms | 61.8 KB | 559.0 KB |
| `fib` | **457.5 ms** | 22.9 ms | 9,416.0 ms | 2,126.8 ms | 60.8 KB | 558.4 KB |
| `collatz` | **342.1 ms** | 23.0 ms | 5,027.0 ms | 658.8 ms | 60.9 KB | 558.4 KB |
| `monte_carlo` | **293.5 ms** | 24.3 ms | 4,169.9 ms | 654.0 ms | 60.9 KB | 532.5 KB |
| `prime` | **374.8 ms** | 23.0 ms | 5,834.5 ms | 1,326.3 ms | 60.8 KB | 532.6 KB |

---

## 🧩 219 Unique Modules (`80 std` + `5 compiler` + `134 plugins`)

Every plugin uses a **single clean short name** — import with `bring <name>`:

- **Web, HTTP & Security:** [`router`](plugins/router.zor), [`sqlq`](plugins/sqlq.zor), [`webhook`](plugins/webhook.zor), [`rbac`](plugins/rbac.zor), [`pwhash`](plugins/pwhash.zor), [`csrf`](plugins/csrf.zor), [`envelope`](plugins/envelope.zor), [`cors`](plugins/cors.zor), [`audit`](plugins/audit.zor), [`idemp`](plugins/idemp.zor), [`cookie`](plugins/cookie.zor), [`html`](plugins/html.zor), [`url_parser`](plugins/url_parser.zor), [`cidr`](plugins/cidr.zor), [`cidr6`](plugins/cidr6.zor), [`pathsec`](plugins/pathsec.zor), [`mime`](plugins/mime.zor), [`ua`](plugins/ua.zor), [`jwt`](plugins/jwt.zor), [`oauth`](plugins/oauth.zor), [`totp`](plugins/totp.zor), [`vault`](plugins/vault.zor)
- **Payments, Validation & Daily Utils:** [`money`](plugins/money.zor), [`luhn`](plugins/luhn.zor), [`iban`](plugins/iban.zor), [`email`](plugins/email.zor), [`uuidx`](plugins/uuidx.zor), [`logfmt`](plugins/logfmt.zor), [`glob`](plugins/glob.zor), [`color`](plugins/color.zor), [`slugify`](plugins/slugify.zor), [`vercmp`](plugins/vercmp.zor), [`std/semver`](std/semver.zor), [`cron_parser`](plugins/cron_parser.zor), [`csv_parser`](plugins/csv_parser.zor), [`env_loader`](plugins/env_loader.zor), [`base58_codec`](plugins/base58_codec.zor), [`qr`](plugins/qr.zor), [`prom`](plugins/prom.zor), [`flags`](plugins/flags.zor)
- **Config Formats:** [`zcf`](plugins/zcf.zor) (universal **ZCF v1.0** format), [`ini`](plugins/ini.zor), [`yaml_config`](plugins/yaml_config.zor), [`std/toml_parser`](std/toml_parser.zor), [`std/json`](std/json.zor)
- **Distributed Systems:** [`raft`](plugins/raft.zor), [`mpaxos`](plugins/mpaxos.zor), [`gossip`](plugins/gossip.zor), [`dlock`](plugins/dlock.zor), [`saga`](plugins/saga.zor), [`tpc`](plugins/tpc.zor), [`actor_system`](plugins/actor_system.zor), [`breaker`](plugins/breaker.zor), [`retry`](plugins/retry.zor)
- **AI, Compression & Storage:** [`hnsw`](plugins/hnsw.zor), [`vector_db`](plugins/vector_db.zor), [`kmeans`](plugins/kmeans.zor), [`llm`](plugins/llm.zor), [`zstd`](plugins/zstd.zor), [`snappy`](plugins/snappy.zor), [`lz4_framed`](plugins/lz4_framed.zor), [`bptree_db`](plugins/bptree_db.zor), [`std/sqlite`](std/sqlite.zor), [`std/nn`](std/nn.zor)
- **Self-Hosted Core:** [`std/compiler/lexer.zor`](std/compiler/lexer.zor), [`std/compiler/parser.zor`](std/compiler/parser.zor), [`std/compiler/typechecker.zor`](std/compiler/typechecker.zor), [`std/compiler/codegen_aarch64.zor`](std/compiler/codegen_aarch64.zor)

---

## 🔒 Security & Verified Releases

- **Binary & runtime hardening:** PIE/ASLR, Full RELRO + `BIND_NOW`, NX stack, stack canaries (`__stack_chk`), ARM64 PAC/BTI, stripped `--secure` builds, thread-local dynamic string arenas (no ring-buffer overwrites), fail-closed `/dev/urandom` CSPRNG, and constant-time comparisons.
- **Cryptography:** OpenSSL 3.5 native **Argon2id** (PHC format with DoS bounds) and **AES-256-GCM**, plus parameterized ACID SQLite3 (WAL + FK + 32-slot prepared-statement LRU cache).
- **Safe buffers & verification:** generational safe buffer handles (bounds/UAF/double-free guarded), ASan+UBSan runtime harness, fuzzers, CycloneDX 1.5 SBOM, `SHA256SUMS`, and OpenSSL 3.5 **Ed25519 release signatures**.

Verify any release download:
```bash
bash scripts/verify_release.sh dist
zoren verify ./your_binary --security
```

---

## 🎨 Editor & LSP Support

- **VS Code:** [`dist/zoren-lang-1.3.0.vsix`](dist/zoren-lang-1.3.0.vsix) (`code --install-extension dist/zoren-lang-1.3.0.vsix`)
- **Neovim:** [`tools/editors/neovim/zoren.lua`](tools/editors/neovim/zoren.lua)
- **Zed Editor:** [`tools/editors/zed-zoren/`](tools/editors/zed-zoren/extension.toml)
- **Helix / Vim / Sublime:** [`helix_languages.toml`](tools/editors/helix_languages.toml), [`vim-zoren`](tools/vim-zoren/syntax/zoren.vim), [`zoren.sublime-syntax`](tools/editors/zoren.sublime-syntax)

---

## 🐍 Use from Python (`pyzoren`)

```bash
pip install -e .
```
```python
import pyzoren

assert pyzoren.eval_expr("100 / 4") == 25
res = pyzoren.run("kernel.zor")
```

---

## 🤝 Docs & Community

- [**Tutorial**](docs/TUTORIAL.md) • [**Cookbook**](docs/COOKBOOK.md) • [**Quick Reference**](docs/QUICK_REFERENCE.md) • [**Python to Zoren**](docs/PYTHON_TO_ZOREN_GUIDE.md)
- [**Contributing**](CONTRIBUTING.md) • [**Roadmap**](ROADMAP.md) • [**Security Policy**](SECURITY.md) • [**Launch Playbook**](docs/LAUNCH_PLAYBOOK.md)

**License:** MIT — see [LICENSE.md](LICENSE.md).
