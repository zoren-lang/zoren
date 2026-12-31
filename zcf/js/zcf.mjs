// ZCF v1.0 (Zero-Ambiguity Config Format) — Zero-dependency Node.js/ESM reference parser,
// canonical formatter, JSON converter, and Ed25519 signer/verifier.
import crypto from "node:crypto";

const MAX_FILE_BYTES = 1_048_576;
const MAX_LINES = 16_384;
const MAX_DEPTH = 4;
const MAX_STR_BYTES = 65_536;
const MAX_LIST_ITEMS = 4_096;
const I64_MIN = -(1n << 63n);
const I64_MAX = (1n << 63n) - 1n;

const KEY_RE = /^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;
const INT_RE = /^-?(?:0|[1-9](?:_?[0-9])*)$/;
const FLOAT_RE = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/;
const SHA256_RE = /^sha256:([0-9a-fA-F]{64})$/;
const SHA512_RE = /^sha512:([0-9a-fA-F]{128})$/;

export class ZcfError extends Error {
  constructor(msg) { super(msg); this.name = "ZcfError"; }
}

class Scanner {
  constructor(s, lineNo) { this.s = s; this.i = 0; this.n = s.length; this.lineNo = lineNo; }
  skipWs() { while (this.i < this.n && this.s[this.i] === " ") this.i++; }
  atCommentOrEnd() { this.skipWs(); return this.i >= this.n || this.s[this.i] === "#"; }

  parseValue(depth) {
    this.skipWs();
    if (this.i >= this.n || this.s[this.i] === "#") throw new ZcfError(`line ${this.lineNo}: missing value`);
    const ch = this.s[this.i];
    if (ch === '"') return this.parseString();
    if (ch === "[") {
      if (depth >= MAX_DEPTH) throw new ZcfError(`line ${this.lineNo}: max nesting depth (${MAX_DEPTH}) exceeded`);
      return this.parseList(depth + 1);
    }
    if (ch === "'") throw new ZcfError(`line ${this.lineNo}: single-quoted strings are disallowed`);
    const start = this.i;
    while (this.i < this.n && !" ]#".includes(this.s[this.i])) {
      if (this.s[this.i] === "\t") throw new ZcfError(`line ${this.lineNo}: tabs disallowed in value spacing`);
      this.i++;
    }
    const tok = this.s.slice(start, this.i);
    if (tok === "true") return true;
    if (tok === "false") return false;
    if (tok === "null") return null;
    if (SHA256_RE.test(tok) || SHA512_RE.test(tok)) return tok.toLowerCase();
    if (INT_RE.test(tok)) {
      const bi = BigInt(tok.replace(/_/g, ""));
      if (bi < I64_MIN || bi > I64_MAX) throw new ZcfError(`line ${this.lineNo}: integer out of signed 64-bit range`);
      return Number(bi);
    }
    if ((tok.includes(".") || tok.includes("e") || tok.includes("E")) && FLOAT_RE.test(tok)) {
      const f = Number(tok);
      if (!Number.isFinite(f)) throw new ZcfError(`line ${this.lineNo}: non-finite float disallowed`);
      return f;
    }
    throw new ZcfError(`line ${this.lineNo}: invalid literal '${tok}'`);
  }

  parseString() {
    this.i++;
    let out = "";
    while (this.i < this.n) {
      const ch = this.s[this.i++];
      if (ch === '"') {
        if (Buffer.byteLength(out, "utf8") > MAX_STR_BYTES) {
          throw new ZcfError(`line ${this.lineNo}: string exceeds ${MAX_STR_BYTES} bytes`);
        }
        return out;
      }
      if (ch === "\\") {
        if (this.i >= this.n) throw new ZcfError(`line ${this.lineNo}: unterminated escape`);
        const esc = this.s[this.i++];
        if (esc === '"') out += '"';
        else if (esc === "\\") out += "\\";
        else if (esc === "n") out += "\n";
        else if (esc === "r") out += "\r";
        else if (esc === "t") out += "\t";
        else if (esc === "u") {
          const hx = this.s.slice(this.i, this.i + 4);
          if (!/^[0-9a-fA-F]{4}$/.test(hx)) throw new ZcfError(`line ${this.lineNo}: invalid \\u escape`);
          const cp = parseInt(hx, 16);
          if (cp >= 0xd800 && cp <= 0xdfff) throw new ZcfError(`line ${this.lineNo}: surrogate codepoint disallowed`);
          out += String.fromCharCode(cp);
          this.i += 4;
        } else {
          throw new ZcfError(`line ${this.lineNo}: invalid escape '\\${esc}'`);
        }
      } else {
        const code = ch.charCodeAt(0);
        if ((code < 0x20 && code !== 0x09) || code === 0x7f) {
          throw new ZcfError(`line ${this.lineNo}: raw control character in string`);
        }
        out += ch;
      }
    }
    throw new ZcfError(`line ${this.lineNo}: unterminated string`);
  }

  parseList(depth) {
    this.i++;
    const items = [];
    while (true) {
      this.skipWs();
      if (this.i >= this.n) throw new ZcfError(`line ${this.lineNo}: unterminated list`);
      if (this.s[this.i] === "]") { this.i++; return items; }
      if (items.length >= MAX_LIST_ITEMS) throw new ZcfError(`line ${this.lineNo}: list exceeds ${MAX_LIST_ITEMS} items`);
      items.push(this.parseValue(depth));
      this.skipWs();
      if (this.i < this.n && this.s[this.i] === ",") {
        throw new ZcfError(`line ${this.lineNo}: commas are not allowed in ZCF lists`);
      }
    }
  }
}

export function parseWithSig(raw) {
  let text;
  if (Buffer.isBuffer(raw)) {
    if (raw.length > MAX_FILE_BYTES) throw new ZcfError(`file exceeds ${MAX_FILE_BYTES} bytes`);
    if (raw.length >= 3 && raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) throw new ZcfError("UTF-8 BOM is disallowed");
    text = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  } else {
    if (Buffer.byteLength(raw, "utf8") > MAX_FILE_BYTES) throw new ZcfError(`file exceeds ${MAX_FILE_BYTES} bytes`);
    if (raw.startsWith("\ufeff")) throw new ZcfError("UTF-8 BOM is disallowed");
    text = raw;
  }
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if ((c < 0x20 && c !== 0x09 && c !== 0x0a && c !== 0x0d) || c === 0x7f) {
      throw new ZcfError(`raw control character 0x${c.toString(16)} at offset ${i}`);
    }
  }
  const lines = text.split(/\r?\n/);
  if (lines.length > MAX_LINES) throw new ZcfError(`file exceeds ${MAX_LINES} lines`);

  const root = Object.create(null);
  const stack = [[0, root]];
  let sawHeader = false;
  let sawSig = false;
  let sig = null;

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNo = idx + 1;
    const line = lines[idx].replace(/ +$/, "");
    const stripped = line.replace(/^ +/, "");
    if (!stripped || stripped.startsWith("#")) continue;
    if (stripped.startsWith("\t")) throw new ZcfError(`line ${lineNo}: tab indentation is disallowed`);
    const indent = line.length - stripped.length;
    if (indent % 2 !== 0) throw new ZcfError(`line ${lineNo}: indentation must be a multiple of 2 spaces`);
    const level = indent / 2;

    if (!sawHeader) {
      if (level !== 0 || stripped !== "@zcf 1") throw new ZcfError(`line ${lineNo}: expected '@zcf 1' header`);
      sawHeader = true;
      continue;
    }
    if (sawSig) throw new ZcfError(`line ${lineNo}: unexpected content after @sig`);
    if (stripped.startsWith("@sig ")) {
      if (level !== 0) throw new ZcfError(`line ${lineNo}: @sig must be top-level`);
      const val = stripped.slice(5).trim();
      if (!val.startsWith("ed25519:") || val.length <= 8) throw new ZcfError(`line ${lineNo}: invalid @sig format`);
      sig = val;
      sawSig = true;
      continue;
    }
    if (level > MAX_DEPTH - 1) throw new ZcfError(`line ${lineNo}: max nesting depth (${MAX_DEPTH}) exceeded`);
    while (stack.length && stack[stack.length - 1][0] > level) stack.pop();
    if (!stack.length || stack[stack.length - 1][0] !== level) throw new ZcfError(`line ${lineNo}: invalid indentation jump`);
    const current = stack[stack.length - 1][1];

    const secMatch = stripped.match(/^([a-zA-Z_][a-zA-Z0-9_-]{0,63}):(?:\s*(?:#.*)?)?$/);
    if (secMatch) {
      const key = secMatch[1];
      if (Object.prototype.hasOwnProperty.call(current, key)) throw new ZcfError(`line ${lineNo}: duplicate key '${key}'`);
      const sub = Object.create(null);
      current[key] = sub;
      stack.push([level + 1, sub]);
      continue;
    }
    const sp = stripped.indexOf(" ");
    if (sp < 0) throw new ZcfError(`line ${lineNo}: expected 'key value' or 'section:'`);
    const key = stripped.slice(0, sp);
    const rest = stripped.slice(sp + 1);
    if (!KEY_RE.test(key)) throw new ZcfError(`line ${lineNo}: invalid key '${key}'`);
    if (Object.prototype.hasOwnProperty.call(current, key)) throw new ZcfError(`line ${lineNo}: duplicate key '${key}'`);
    const sc = new Scanner(rest, lineNo);
    const val = sc.parseValue(level + 1);
    if (!sc.atCommentOrEnd()) throw new ZcfError(`line ${lineNo}: unexpected trailing tokens after value`);
    current[key] = val;
  }
  if (!sawHeader) throw new ZcfError("empty document: missing '@zcf 1' header");
  return { data: root, sig };
}

export function parse(raw) { return parseWithSig(raw).data; }

function escStr(s) {
  return '"' + s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t") + '"';
}

function fmtScalar(v) {
  if (v === null) return "null";
  if (typeof v === "boolean") return v ? "true" : "false";
  if (typeof v === "number") {
    if (!Number.isFinite(v)) throw new ZcfError("cannot encode non-finite float");
    return String(v);
  }
  if (typeof v === "string") return (SHA256_RE.test(v) || SHA512_RE.test(v)) ? v.toLowerCase() : escStr(v);
  if (Array.isArray(v)) return "[" + v.map(fmtScalar).join(" ") + "]";
  throw new ZcfError(`unsupported value type: ${typeof v}`);
}

function fmtMap(m, depth, lines) {
  if (depth >= MAX_DEPTH) throw new ZcfError(`max nesting depth (${MAX_DEPTH}) exceeded`);
  const pad = "  ".repeat(depth);
  for (const k of Object.keys(m).sort()) {
    if (!KEY_RE.test(k)) throw new ZcfError(`invalid key '${k}'`);
    const v = m[k];
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      lines.push(`${pad}${k}:`);
      fmtMap(v, depth + 1, lines);
    } else {
      lines.push(`${pad}${k} ${fmtScalar(v)}`);
    }
  }
}

export function dumpsCanonical(data, sig = null) {
  const lines = ["@zcf 1"];
  fmtMap(data, 0, lines);
  if (sig) lines.push(`@sig ${sig}`);
  return lines.join("\n") + "\n";
}

function sortDeep(v) {
  if (v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(sortDeep);
  const out = {};
  for (const k of Object.keys(v).sort()) out[k] = sortDeep(v[k]);
  return out;
}

export function toJson(data) {
  return JSON.stringify(sortDeep(data));
}

export function signEd25519(raw, privKeyPem) {
  const data = parse(raw);
  const canonical = Buffer.from(dumpsCanonical(data), "utf8");
  const sig = crypto.sign(null, canonical, privKeyPem).toString("base64");
  return dumpsCanonical(data, `ed25519:${sig}`);
}

export function verifyEd25519(raw, pubKeyPem) {
  const { data, sig } = parseWithSig(raw);
  if (!sig || !sig.startsWith("ed25519:")) return false;
  const canonical = Buffer.from(dumpsCanonical(data), "utf8");
  return crypto.verify(null, canonical, pubKeyPem, Buffer.from(sig.slice(8), "base64"));
}
