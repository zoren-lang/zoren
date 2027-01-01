// Centralized release, repository, install, target, and maintainer metadata.
export const RELEASE = {
  version: "4.7.5",
  tag: "v4.7.5",
  repoUrl: "https://github.com/zoren-lang/zoren",
  releaseUrl: "https://github.com/zoren-lang/zoren/releases/tag/v4.7.5",
  issuesUrl: "https://github.com/zoren-lang/zoren/issues",
  readmeUrl: "https://github.com/zoren-lang/zoren/blob/master/README.md",
  securityUrl: "https://github.com/zoren-lang/zoren/blob/master/SECURITY.md",
  licenseUrl: "https://github.com/zoren-lang/zoren/blob/master/LICENSE.md",
  pythonGuideUrl: "https://github.com/zoren-lang/zoren/blob/master/docs/PYTHON_TO_ZOREN_GUIDE.md",
  pluginsUrl: "https://github.com/zoren-lang/zoren/tree/master/plugins",
  tarballName: "zoren-v4.7.5-linux-aarch64.tar.gz",
  testsPassed: 312,
  testsTotal: 312,
  ecosystemCounts: {
    std: 80,
    compiler: 5,
    plugins: 134,
    total: 219,
    featured: 49,
  },
  officialPluginRepo: "https://raw.githubusercontent.com/zoren-lang/zoren/master",
  maintainer: {
    name: "Pradeep",
    handle: "@juniorsir",
    profileUrl: "https://github.com/juniorsir",
    avatarUrl: "https://avatars.githubusercontent.com/u/140545024?v=4",
    location: "Sapotra, Karauli",
    publicRepos: 23,
    channels: "GitHub & GitHub Pages only",
  },
};

export const INSTALL_MODES = [
  {
    id: "unix",
    label: "Unix / macOS",
    cmd: "curl -sSL https://raw.githubusercontent.com/zoren-lang/zoren/master/install.sh | bash",
  },
  {
    id: "windows",
    label: "Windows",
    cmd: "irm https://raw.githubusercontent.com/zoren-lang/zoren/master/install.ps1 | iex",
  },
  {
    id: "zrn",
    label: "zrn plugins",
    cmd: "zrn i email money cidr6",
  },
  {
    id: "tarball",
    label: "Tarball",
    cmd: "curl -LO https://github.com/zoren-lang/zoren/releases/download/v4.7.5/zoren-v4.7.5-linux-aarch64.tar.gz",
  },
  {
    id: "eval",
    label: "One-liner",
    cmd: "zoren -e 'bind v = 7; post(\"fast mul = {v * 8}\")'",
  },
];

export const TARGETS = [
  { id: "linux-arm64", alias: "linux-arm64", arch: "ARM64", os: "Linux", triple: "aarch64-unknown-linux-gnu", backend: "Native AArch64 ELF (PAC/BTI)", cmd: "zoren build app.zor --target linux-arm64" },
  { id: "linux-x64", alias: "linux-x64", arch: "x86_64", os: "Linux", triple: "x86_64-unknown-linux-gnu", backend: "Portable C11 / ELF SystemV", cmd: "zoren build app.zor --target linux-x64" },
  { id: "macos-arm64", alias: "macos-arm64", arch: "ARM64", os: "macOS", triple: "aarch64-apple-darwin", backend: "Mach-O Apple Silicon (M1-M4)", cmd: "zoren build app.zor --target macos-arm64" },
  { id: "macos-x64", alias: "macos-x64", arch: "x86_64", os: "macOS", triple: "x86_64-apple-darwin", backend: "Mach-O Intel macOS", cmd: "zoren build app.zor --target macos-x64" },
  { id: "windows-x64", alias: "windows-x64", arch: "x86_64", os: "Windows", triple: "x86_64-pc-windows-gnu", backend: "PE (.exe) Windows x64", cmd: "zoren build app.zor --target windows-x64" },
  { id: "windows-arm64", alias: "windows-arm64", arch: "ARM64", os: "Windows", triple: "aarch64-pc-windows-gnu", backend: "PE (.exe) Windows ARM64", cmd: "zoren build app.zor --target windows-arm64" },
  { id: "android-arm64", alias: "android-arm64", arch: "ARM64", os: "Android", triple: "aarch64-linux-android", backend: "Native ELF (Termux / Android)", cmd: "zoren build app.zor --target android-arm64" },
  { id: "riscv64", alias: "riscv64", arch: "RISC-V", os: "Linux", triple: "riscv64-unknown-linux-gnu", backend: "Portable C11 / ELF RV64GC", cmd: "zoren build app.zor --target riscv64" },
  { id: "armv7", alias: "armv7 / freebsd", arch: "ARMv7 / x64", os: "Linux / BSD", triple: "armv7-linux / freebsd-x64", backend: "ELF 32-bit ARM & FreeBSD", cmd: "zoren build app.zor --target freebsd-x64" },
  { id: "wasm32", alias: "wasm32 / wasi", arch: "Wasm32", os: "Browser / WASI", triple: "wasm32-unknown-wasi", backend: "Wasm32 + Browser Runner", cmd: "zoren build app.zor --target wasm32" },
];

export const CLI_COMMANDS = [
  { group: "REPL & Inline Eval", cmd: "zoren -e 'post(\"hello\")'", note: "Instant evaluation or run `zoren` for the interactive REPL." },
  { group: "Cross-Arch & C11", cmd: "zoren targets && zoren build app.zor --target linux-x64", note: "Inspect detected linkers or emit portable C11 via `--emit-c`." },
  { group: "Official Plugins", cmd: "zrn i email money cidr6", note: "Locked to zoren-lang/zoren over HTTPS with exact SHA-256 checks." },
  { group: "Security Audit", cmd: "zoren verify ./app --security", note: "Audits PIE, Full RELRO, BIND_NOW, NX stack, and symbol stripping." },
  { group: "Lint, Docs & LSP", cmd: "zoren check . && zoren plugin list", note: "Ships with AST linter, doc generator, and LSP for VS Code, Neovim, Zed, Helix, Vim, Sublime." },
  { group: "Release Verification", cmd: "bash scripts/verify_release.sh dist", note: "Verifies Ed25519 signature over SHA256SUMS and CycloneDX 1.5 SBOM." },
];
