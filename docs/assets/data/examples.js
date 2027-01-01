// Preserved Zoren examples, compiler stage previews, solutions, and syntax reference.

export const COMPILER_SNIPPET = {
  file: "quickstart.zor",
  code: `enum Tier { Free = 1, Pro = 5 }

flow boost(v: Int) -> Int {
    deliver v * 2
}

bind score = (21).boost()
bind tier = Tier::Pro
post("Hello Zoren! score = {score}, tier = {tier}")`,
  stages: {
    write: {
      index: "01",
      title: "Write",
      subtitle: "Typed top-level script",
      activeLines: [3, 4, 7],
      note: "Top-level bindings, enums, and UFCS dot-flow chaining compile without main() boilerplate.",
      native: {
        cmd: "$ cat quickstart.zor",
        status: "preview · 9 lines · 0 external deps",
        out: "Parsed AST: enum Tier (2 variants), flow boost(Int) -> Int, 2 bindings, 1 post() call.",
      },
      wasm: {
        cmd: "$ cat quickstart.zor",
        status: "preview · target wasm32",
        out: "Same Zoren source compiles cleanly for WebAssembly without source edits.",
      },
    },
    optimize: {
      index: "02",
      title: "Optimize",
      subtitle: "SSA, inline & strength-reduce",
      activeLines: [4, 7],
      note: "(21).boost() inlines into 21 * 2, strength-reduces to 21 << 1, and constant-folds directly to 42.",
      native: {
        cmd: "$ zoren build -O3 --dump-opt quickstart.zor",
        status: "preview · ssa + inline + strength-reduction",
        out: "[optimize] (21).boost() inlined -> 21 << 1 -> constant 42\n[security] -mbranch-protection=standard, PIE, Full RELRO\n[output]   ./quickstart (aarch64 ELF)",
      },
      wasm: {
        cmd: "$ zoren web quickstart.zor",
        status: "preview · dead-flow prune + wasm32 emit",
        out: "[optimize] (21).boost() inlined -> constant 42\n[wasm]     emitting compact wasm32 module (zero GC runtime)\n[output]   quickstart.wasm + index.html runner",
      },
    },
    execute: {
      index: "03",
      title: "Execute",
      subtitle: "Native binary or Wasm",
      activeLines: [8, 9],
      note: "Precomputed compiler output captured from Zoren v4.7.5. No browser-side compiler runtime is attached.",
      native: {
        cmd: "$ zoren run quickstart.zor",
        status: "precomputed preview · exit 0 · 0.9 ms",
        out: "Hello Zoren! score = 42, tier = 5",
      },
      wasm: {
        cmd: "$ zoren web quickstart.zor",
        status: "precomputed preview · wasm32 + relay ready",
        out: "Emitted quickstart.wasm + index.html runner\nSignaling & static host ready on http://0.0.0.0:8080",
      },
    },
  },
};

export const PLAYGROUND_EXAMPLES = [
  {
    id: "hello",
    label: "hello.zor",
    file: "hello.zor",
    lang: "ZOREN",
    cmd: "$ zoren run hello.zor",
    timing: "Native AArch64 (-O2) · 1.1 ms",
    code: `// Top-level script mode — no main() wrapper needed
flow greet(who: Text) {
    post("Hello {who} from Zoren!")
}

bind name = "Developer"
bind tasks = 7 * 6
greet(name)
post("Ready to ship {tasks} features!")`,
    out: `Hello Developer from Zoren!\nReady to ship 42 features!`,
  },
  {
    id: "pipeline",
    label: "pipeline.zor",
    file: "pipeline.zor",
    lang: "ZOREN",
    cmd: "$ zoren run pipeline.zor",
    timing: "Constant-folded + SSA · 0.8 ms",
    code: `enum Role {
    Guest = 0x01,
    Editor = 0x03,
    Admin = 0x0F
}

flow add_bonus(score: Int, bonus: Int) -> Int {
    deliver score + bonus
}

bind mask = Role::Admin & 0b0101
bind final_score = 21 |> add_bonus(21)
post("mask={mask}, score={final_score}")`,
    out: `mask=5, score=42`,
  },
  {
    id: "webhook",
    label: "sol_webhook_rbac.zor",
    file: "examples/sol_webhook_rbac.zor",
    lang: "ZOREN",
    cmd: "$ zoren run examples/sol_webhook_rbac.zor",
    timing: "Verified Exit 0 · Constant-Time HMAC-SHA256",
    code: `bring webhook
bring rbac

bind secret = "whsec_live_9918"
bind body = "{\\"invoice\\":\\"inv_475\\",\\"paid\\":true}"
bind sig = webhook_sign(secret, 1700000100, body)
bind status = webhook_verify(secret, sig, body, 1700000125, 60)

bind rbac = rbac_create()
rbac_define_role(rbac, 1, RbacPerm::Read | RbacPerm::Write)
rbac_assign_user_role(rbac, 7, 1)
bind authorized = rbac_authorize_user(rbac, 7, RbacPerm::Write)

post("Webhook verify={status}, authorized={authorized}")
rbac_destroy(rbac)`,
    out: `Webhook verify=0, authorized=1`,
  },
  {
    id: "router",
    label: "api_router.zor",
    file: "api_router.zor",
    lang: "ZOREN",
    cmd: "$ zoren run api_router.zor",
    timing: "Built-In HTTP + Safe SQL · 1.4 ms",
    code: `bring router
bring sqlq

bind req = "GET /users/42 HTTP/1.1\\r\\nHost: zoren.dev\\r\\n\\r\\n"
bind path = http_req_path(req)
bind uid = http_route_param("/users/:id", path, "id")

bind sql = sql_select("users", "id, name, role")
    |> sql_where_eq("id", uid)
    |> sql_limit(1)

post(sql)
post(http_build_response(HttpStatus::Ok, "application/json", "{\\"ok\\":true}"))`,
    out: `SELECT id, name, role FROM users WHERE id = '42' LIMIT 1\nHTTP/1.1 200 OK\nContent-Type: application/json\nContent-Length: 11\n\n{"ok":true}`,
  },
  {
    id: "repl",
    label: "zoren repl",
    file: "zoren repl",
    lang: "REPL",
    cmd: "$ zoren",
    timing: "Interactive REPL Session",
    code: `x = 21
x * 2
enum Tier { Free = 1, Pro = 5 }
Tier::Pro
flow triple(n: Int) -> Int { deliver n * 3 }
4 |> triple()
post("score = {x}")`,
    out: `x: Int = 21\n=> [Int]: 42\nenum Tier\n=> [Int]: 5\nflow triple\n=> [Int]: 12\nscore = 21`,
  },
];

export const SYNTAX_CONCEPTS = [
  {
    token: "flow",
    title: "flow & deliver",
    summary: "Functions are declared with `flow` and return values explicitly with `deliver`.",
    code: `flow double(x: Int) -> Int {\n    deliver x * 2\n}`,
  },
  {
    token: "bind",
    title: "bind vs flex",
    summary: "`bind` creates immutable values by default. Use `flex` only when state needs mutation.",
    code: `bind limit = 100\nflex count = 0\ncount = count + 1`,
  },
  {
    token: "post",
    title: "post(...) interpolation",
    summary: "Unified output builtin with inline variable interpolation and zero format-string boilerplate.",
    code: `bind score = 42\npost("Score is {score}")`,
  },
  {
    token: "ufcs",
    title: "x.double().add(4)",
    summary: "UFCS chained dot dataflows work on variables, strings, plugins, and `(expr)`. Legacy `|>` stays supported.",
    code: `bind out = (10).double().add(4)\nbind clean = "  hi  ".str_trim().str_upper()`,
  },
];

export const DEV_SOLUTIONS = [
  {
    src: "reddit / r/python · r/rust",
    title: "GIL Speed vs. Iteration Friction",
    note: "Top-level AArch64 compute loop with bitwise checks.",
    file: "examples/sol_fast_compute.zor",
    summary: "Python-simple top-level loops and bitwise checks compiled straight to AArch64 without borrow-checker stalls.",
    cmd: "$ zoren run examples/sol_fast_compute.zor",
    code: `flow collatz_steps(n: Int) -> Int {\n    flex x = n\n    flex steps = 0\n    while x > 1 {\n        if (x & 1) == 0 {\n            x = x / 2\n        } else {\n            x = 3 * x + 1\n        }\n        steps = steps + 1\n    }\n    deliver steps\n}\n\nbind seed = 837799\nbind count = seed |> collatz_steps()\npost("Native AArch64 Collatz({seed}) -> {count} steps")`,
    out: `Native AArch64 Collatz(837799) -> 524 steps`,
  },
  {
    src: "github / backend-security",
    title: "SQL Injection & Rate Limiting",
    note: "Quote doubling + identifier cleanup + GCRA limiter.",
    file: "examples/sol_backend_security.zor",
    summary: "Quote-doubling SQL sanitization + table/column identifier guards paired with in-memory GCRA rate limiting.",
    cmd: "$ zoren run examples/sol_backend_security.zor",
    code: `bring sqlq\nbring gcra\n\nbind uid = "42'; DROP TABLE users; --"\nbind query = sql_select("users", "id, email, role")\n    |> sql_where_eq("id", uid)\n    |> sql_limit(1)\n\nbind lim = gcra_new(100, 200)\nbind allowed = gcra_allow(lim, 1000)\n\npost("Safe SQL: {query}")\npost("GCRA Allowed: {allowed}")\ngcra_free(lim)`,
    out: `Safe SQL: SELECT id, email, role FROM users WHERE id = '42'' DROP TABLE users ' LIMIT 1\nGCRA Allowed: 1`,
  },
  {
    src: "github / webhooks-auth",
    title: "Replay Windows & Bitmask RBAC",
    note: "Constant-time HMAC-SHA256 verification in 14 lines.",
    file: "examples/sol_webhook_rbac.zor",
    summary: "Built-in constant-time HMAC-SHA256 replay-window checks + bitmask RBAC permissions with zero third-party deps.",
    cmd: "$ zoren run examples/sol_webhook_rbac.zor",
    code: `bring webhook\nbring rbac\n\nbind secret = "whsec_live_9918"\nbind body = "{\\"invoice\\":\\"inv_475\\",\\"paid\\":true}"\nbind sig = webhook_sign(secret, 1700000100, body)\nbind status = webhook_verify(secret, sig, body, 1700000125, 60)\n\nbind rbac = rbac_create()\nrbac_define_role(rbac, 1, RbacPerm::Read | RbacPerm::Write)\nrbac_assign_user_role(rbac, 7, 1)\nbind authorized = rbac_authorize_user(rbac, 7, RbacPerm::Write)\n\npost("Webhook verify={status}, authorized={authorized}")\nrbac_destroy(rbac)`,
    out: `Webhook verify=0, authorized=1`,
  },
  {
    src: "dev.to / supply-chain",
    title: "Zero-Dependency Auth & HTTP",
    note: "HS256 JWT verify (blocking alg:none) + HTTP builder.",
    file: "examples/sol_zero_dep_enclave.zor",
    summary: "Zero external package trees — HS256 JWT validation (rejecting alg:none & empty secrets) + HTTP response building built in.",
    cmd: "$ zoren run examples/sol_zero_dep_enclave.zor",
    code: `bring jwt_auth\nbring router\n\nbind token = jwt_sign("dev_475", "admin", 3600, "enclave_key")\nbind valid = jwt_verify(token, "enclave_key")\nbind resp = http_build_response(HttpStatus::Ok, "application/json", "{\\"ok\\":true}")\n\npost("JWT Valid={valid}")\npost(resp)`,
    out: `JWT Valid=1\nHTTP/1.1 200 OK\nContent-Type: application/json\nContent-Length: 11\nConnection: close\n\n{"ok":true}`,
  },
];

export const SYNTAX_REFERENCE = [
  { construct: "Output", syntax: 'post("score = {score}")', behavior: "Unified built-in output primitive with inline variable interpolation." },
  { construct: "Bindings", syntax: "bind x = 10 / flex n = 0", behavior: "Explicit immutable bindings vs. mutable local state with static type inference." },
  { construct: "Dataflows (UFCS)", syntax: "x.double().add(4)", behavior: "Natural chained dot-flow syntax on variables, strings, plugins, and (expr); legacy |> remains supported." },
  { construct: "Flows & Models", syntax: "flow f(a: Int) -> Int { deliver a }", behavior: "Functions modeled as flows returning via deliver; data grouped in model / enum." },
  { construct: "Adaptive Optimizer", syntax: "optimize.rs (Auto O1-O3)", behavior: "Dead-flow reachability pruning, constant folding, strength reduction (x * 2^k -> x << k), and inline heuristics." },
  { construct: "Security", syntax: "Binary & Runtime Hardening", behavior: "ARM64 PAC/BTI, Stack Canaries (SSP), Full RELRO/PIE, chained dynamic string arena, quote-doubling SQL builder, HS256 JWT allowlist." },
  { construct: "Full-Stack Runtime", syntax: "sqlite · crypto · net · server · qr", behavior: "Native libsqlite3 ACID/WAL DB, OpenSSL 3.5 AES-256-GCM + Argon2id, concurrent pthread HTTP/1.1 + SSE server, libcurl HTTPS client, and QR SVG/ASCII." },
  { construct: "Targets & Intrinsics", syntax: "host_os() / target_arch() / ptr_bits()", behavior: "Compile natively via AArch64 ASM, portable C11 (x86_64, macOS, Windows, RISC-V, ARMv7, FreeBSD), or Wasm32." },
];
