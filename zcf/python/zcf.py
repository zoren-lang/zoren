#!/usr/bin/env python3
"""ZCF v1.0 (Zero-Ambiguity Config Format) — Zero-dependency Python reference parser,
canonical formatter, JSON converter, and Ed25519 signer/verifier.
"""
from __future__ import annotations

import base64
import json
import math
import os
import re
import subprocess
import sys
import tempfile
from typing import Any

MAX_FILE_BYTES = 1_048_576
MAX_LINES = 16_384
MAX_DEPTH = 4
MAX_STR_BYTES = 65_536
MAX_LIST_ITEMS = 4_096
I64_MIN = -(1 << 63)
I64_MAX = (1 << 63) - 1

KEY_RE = re.compile(r"^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$")
INT_RE = re.compile(r"^-?(?:0|[1-9](?:_?[0-9])*)$")
FLOAT_RE = re.compile(r"^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$")
SHA256_RE = re.compile(r"^sha256:([0-9a-fA-F]{64})$")
SHA512_RE = re.compile(r"^sha512:([0-9a-fA-F]{128})$")
CTRL_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


class ZcfError(ValueError):
    """Raised on any ZCF syntax, type, duplicate-key, limit, or signature error."""


class _Scanner:
    def __init__(self, s: str, line_no: int):
        self.s = s
        self.i = 0
        self.n = len(s)
        self.line_no = line_no

    def skip_ws(self) -> None:
        while self.i < self.n and self.s[self.i] == " ":
            self.i += 1

    def at_comment_or_end(self) -> bool:
        self.skip_ws()
        return self.i >= self.n or self.s[self.i] == "#"

    def parse_value(self, depth: int) -> Any:
        self.skip_ws()
        if self.i >= self.n or self.s[self.i] == "#":
            raise ZcfError(f"line {self.line_no}: missing value")
        ch = self.s[self.i]
        if ch == '"':
            return self._parse_string()
        if ch == "[":
            if depth >= MAX_DEPTH:
                raise ZcfError(f"line {self.line_no}: max nesting depth ({MAX_DEPTH}) exceeded")
            return self._parse_list(depth + 1)
        if ch == "'":
            raise ZcfError(f"line {self.line_no}: single-quoted strings are disallowed")

        start = self.i
        while self.i < self.n and self.s[self.i] not in " ]#":
            if self.s[self.i] == "\t":
                raise ZcfError(f"line {self.line_no}: tabs disallowed in value spacing")
            self.i += 1
        tok = self.s[start:self.i]
        if tok == "true":
            return True
        if tok == "false":
            return False
        if tok == "null":
            return None
        m256 = SHA256_RE.match(tok)
        if m256:
            return f"sha256:{m256.group(1).lower()}"
        m512 = SHA512_RE.match(tok)
        if m512:
            return f"sha512:{m512.group(1).lower()}"
        if INT_RE.match(tok):
            val = int(tok.replace("_", ""))
            if val < I64_MIN or val > I64_MAX:
                raise ZcfError(f"line {self.line_no}: integer out of signed 64-bit range")
            return val
        if ("." in tok or "e" in tok or "E" in tok) and FLOAT_RE.match(tok):
            fval = float(tok)
            if not math.isfinite(fval):
                raise ZcfError(f"line {self.line_no}: non-finite float disallowed")
            return fval
        raise ZcfError(f"line {self.line_no}: invalid literal '{tok}'")

    def _parse_string(self) -> str:
        self.i += 1  # consume opening "
        out: list[str] = []
        while self.i < self.n:
            ch = self.s[self.i]
            self.i += 1
            if ch == '"':
                res = "".join(out)
                if len(res.encode("utf-8")) > MAX_STR_BYTES:
                    raise ZcfError(f"line {self.line_no}: string exceeds {MAX_STR_BYTES} bytes")
                return res
            if ch == "\\":
                if self.i >= self.n:
                    raise ZcfError(f"line {self.line_no}: unterminated escape")
                esc = self.s[self.i]
                self.i += 1
                if esc == '"':
                    out.append('"')
                elif esc == "\\":
                    out.append("\\")
                elif esc == "n":
                    out.append("\n")
                elif esc == "r":
                    out.append("\r")
                elif esc == "t":
                    out.append("\t")
                elif esc == "u":
                    hx = self.s[self.i:self.i + 4]
                    if len(hx) != 4 or not all(c in "0123456789abcdefABCDEF" for c in hx):
                        raise ZcfError(f"line {self.line_no}: invalid \\u escape")
                    cp = int(hx, 16)
                    if 0xD800 <= cp <= 0xDFFF:
                        raise ZcfError(f"line {self.line_no}: surrogate codepoint disallowed")
                    out.append(chr(cp))
                    self.i += 4
                else:
                    raise ZcfError(f"line {self.line_no}: invalid escape '\\{esc}'")
            else:
                code = ord(ch)
                if (code < 0x20 and code != 0x09) or code == 0x7F:
                    raise ZcfError(f"line {self.line_no}: raw control character in string")
                out.append(ch)
        raise ZcfError(f"line {self.line_no}: unterminated string")

    def _parse_list(self, depth: int) -> list[Any]:
        self.i += 1  # consume [
        items: list[Any] = []
        while True:
            self.skip_ws()
            if self.i >= self.n:
                raise ZcfError(f"line {self.line_no}: unterminated list")
            if self.s[self.i] == "]":
                self.i += 1
                return items
            if len(items) >= MAX_LIST_ITEMS:
                raise ZcfError(f"line {self.line_no}: list exceeds {MAX_LIST_ITEMS} items")
            items.append(self.parse_value(depth))
            self.skip_ws()
            if self.i < self.n and self.s[self.i] not in " ]":
                # Disallow commas or glued literals
                if self.s[self.i] == ",":
                    raise ZcfError(f"line {self.line_no}: commas are not allowed in ZCF lists")


def _check_control_chars(text: str) -> None:
    m = CTRL_RE.search(text)
    if m:
        raise ZcfError(f"raw control character 0x{ord(m.group(0)):02x} at byte offset {m.start()}")


def parse_with_sig(raw: str | bytes) -> tuple[dict[str, Any], str | None]:
    if isinstance(raw, bytes):
        if len(raw) > MAX_FILE_BYTES:
            raise ZcfError(f"file exceeds {MAX_FILE_BYTES} bytes")
        if raw.startswith(b"\xef\xbb\xbf"):
            raise ZcfError("UTF-8 BOM is disallowed")
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError as e:
            raise ZcfError(f"invalid UTF-8: {e}") from e
    else:
        if len(raw.encode("utf-8")) > MAX_FILE_BYTES:
            raise ZcfError(f"file exceeds {MAX_FILE_BYTES} bytes")
        if raw.startswith("\ufeff"):
            raise ZcfError("UTF-8 BOM is disallowed")
        text = raw

    _check_control_chars(text)
    lines = text.splitlines()
    if len(lines) > MAX_LINES:
        raise ZcfError(f"file exceeds {MAX_LINES} lines")

    root: dict[str, Any] = {}
    stack: list[tuple[int, dict[str, Any]]] = [(0, root)]
    saw_header = False
    saw_sig = False
    sig: str | None = None

    for idx, raw_line in enumerate(lines, start=1):
        line = raw_line.rstrip(" ")
        stripped = line.lstrip(" ")
        if not stripped or stripped.startswith("#"):
            continue
        if stripped.startswith("\t"):
            raise ZcfError(f"line {idx}: tab indentation is disallowed")
        indent = len(line) - len(stripped)
        if indent % 2 != 0:
            raise ZcfError(f"line {idx}: indentation must be a multiple of 2 spaces")
        level = indent // 2

        if not saw_header:
            if level != 0 or stripped != "@zcf 1":
                raise ZcfError(f"line {idx}: expected '@zcf 1' header")
            saw_header = True
            continue

        if saw_sig:
            raise ZcfError(f"line {idx}: unexpected content after @sig")

        if stripped.startswith("@sig "):
            if level != 0:
                raise ZcfError(f"line {idx}: @sig must be top-level")
            val = stripped[5:].strip()
            if not val.startswith("ed25519:") or len(val) <= 8:
                raise ZcfError(f"line {idx}: invalid @sig format")
            sig = val
            saw_sig = True
            continue

        if level > MAX_DEPTH - 1:
            raise ZcfError(f"line {idx}: max nesting depth ({MAX_DEPTH}) exceeded")

        while stack and stack[-1][0] > level:
            stack.pop()
        if not stack or stack[-1][0] != level:
            raise ZcfError(f"line {idx}: invalid indentation jump")
        current = stack[-1][1]

        # Section header: "key:"
        colon_match = re.match(r"^([a-zA-Z_][a-zA-Z0-9_-]{0,63}):(?:\s*(#.*)?)?$", stripped)
        if colon_match:
            key = colon_match.group(1)
            if key in current:
                raise ZcfError(f"line {idx}: duplicate key '{key}'")
            sub: dict[str, Any] = {}
            current[key] = sub
            stack.append((level + 1, sub))
            continue

        # Key-value pair: "key value"
        parts = stripped.split(" ", 1)
        if len(parts) < 2:
            raise ZcfError(f"line {idx}: expected 'key value' or 'section:'")
        key, rest = parts[0], parts[1]
        if not KEY_RE.match(key):
            raise ZcfError(f"line {idx}: invalid key '{key}'")
        if key in current:
            raise ZcfError(f"line {idx}: duplicate key '{key}'")
        sc = _Scanner(rest, idx)
        val = sc.parse_value(level + 1)
        if not sc.at_comment_or_end():
            raise ZcfError(f"line {idx}: unexpected trailing tokens after value")
        current[key] = val

    if not saw_header:
        raise ZcfError("empty document: missing '@zcf 1' header")
    return root, sig


def parse(raw: str | bytes) -> dict[str, Any]:
    data, _ = parse_with_sig(raw)
    return data


def _escape_str(s: str) -> str:
    out = ['"']
    for ch in s:
        if ch == '"':
            out.append('\\"')
        elif ch == "\\":
            out.append("\\\\")
        elif ch == "\n":
            out.append("\\n")
        elif ch == "\r":
            out.append("\\r")
        elif ch == "\t":
            out.append("\\t")
        else:
            out.append(ch)
    out.append('"')
    return "".join(out)


def _fmt_float_jcs(v: float) -> str:
    if not math.isfinite(v):
        raise ZcfError("cannot encode non-finite float")
    if v == 0.0:
        return "0"
    s = repr(v)
    if "e" not in s and "E" not in s:
        return s
    mant, exp_s = s.lower().split("e")
    exp = int(exp_s)
    neg = mant.startswith("-")
    if neg:
        mant = mant[1:]
    if "." in mant:
        ip, fp = mant.split(".")
        digits = ip + fp
        dec_pos = len(ip) + exp
    else:
        digits = mant
        dec_pos = len(digits) + exp
    # Match ECMAScript/JCS (RFC 8785): plain decimal for 1e-6 <= |x| < 1e21
    if -6 < dec_pos <= 21:
        if dec_pos <= 0:
            res = "0." + ("0" * (-dec_pos)) + digits
        elif dec_pos >= len(digits):
            res = digits + ("0" * (dec_pos - len(digits)))
        else:
            res = digits[:dec_pos] + "." + digits[dec_pos:]
    else:
        if len(digits) > 1:
            res = f"{digits[0]}.{digits[1:]}e{'+' if exp >= 0 else ''}{exp}"
        else:
            res = f"{digits}e{'+' if exp >= 0 else ''}{exp}"
    return ("-" + res) if neg else res


def _fmt_scalar(v: Any) -> str:
    if v is None:
        return "null"
    if isinstance(v, bool):
        return "true" if v else "false"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        return _fmt_float_jcs(v)
    if isinstance(v, str):
        if SHA256_RE.match(v) or SHA512_RE.match(v):
            return v.lower()
        return _escape_str(v)
    if isinstance(v, list):
        return "[" + " ".join(_fmt_scalar(x) for x in v) + "]"
    raise ZcfError(f"unsupported value type: {type(v).__name__}")


def _fmt_map(m: dict[str, Any], depth: int, lines: list[str]) -> None:
    if depth >= MAX_DEPTH:
        raise ZcfError(f"max nesting depth ({MAX_DEPTH}) exceeded")
    pad = "  " * depth
    for k in sorted(m.keys()):
        if not KEY_RE.match(k):
            raise ZcfError(f"invalid key '{k}'")
        v = m[k]
        if isinstance(v, dict):
            lines.append(f"{pad}{k}:")
            _fmt_map(v, depth + 1, lines)
        else:
            lines.append(f"{pad}{k} {_fmt_scalar(v)}")


def dumps_canonical(data: dict[str, Any], sig: str | None = None) -> str:
    lines = ["@zcf 1"]
    _fmt_map(data, 0, lines)
    if sig:
        lines.append(f"@sig {sig}")
    return "\n".join(lines) + "\n"


def to_json(data: dict[str, Any]) -> str:
    return json.dumps(data, sort_keys=True, separators=(",", ":"), ensure_ascii=False)


def sign_ed25519(raw: str | bytes, priv_key_pem: str) -> str:
    data = parse(raw)
    canonical = dumps_canonical(data).encode("utf-8")
    with tempfile.NamedTemporaryFile("wb", delete=False) as tf_in, \
         tempfile.NamedTemporaryFile("wb", delete=False) as tf_sig:
        in_path, sig_path = tf_in.name, tf_sig.name
        tf_in.write(canonical)
    try:
        subprocess.check_call([
            "openssl", "pkeyutl", "-sign", "-inkey", priv_key_pem,
            "-rawin", "-in", in_path, "-out", sig_path,
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sig_b64 = base64.b64encode(open(sig_path, "rb").read()).decode("ascii")
    finally:
        for p in (in_path, sig_path):
            if os.path.exists(p):
                os.unlink(p)
    return dumps_canonical(data, f"ed25519:{sig_b64}")


def verify_ed25519(raw: str | bytes, pub_key_pem: str) -> bool:
    data, sig = parse_with_sig(raw)
    if not sig or not sig.startswith("ed25519:"):
        return False
    try:
        sig_bytes = base64.b64decode(sig[8:], validate=True)
    except Exception:
        return False
    canonical = dumps_canonical(data).encode("utf-8")
    with tempfile.NamedTemporaryFile("wb", delete=False) as tf_in, \
         tempfile.NamedTemporaryFile("wb", delete=False) as tf_sig:
        in_path, sig_path = tf_in.name, tf_sig.name
        tf_in.write(canonical)
        tf_sig.write(sig_bytes)
    try:
        rc = subprocess.call([
            "openssl", "pkeyutl", "-verify", "-pubin", "-inkey", pub_key_pem,
            "-rawin", "-in", in_path, "-sigfile", sig_path,
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return rc == 0
    finally:
        for p in (in_path, sig_path):
            if os.path.exists(p):
                os.unlink(p)


def main(argv: list[str]) -> int:
    if len(argv) < 3:
        print("Usage: zcf.py <check|fmt|to-json|sign|verify> <file.zcf> [key.pem]", file=sys.stderr)
        return 1
    cmd, path = argv[1], argv[2]
    raw = open(path, "rb").read()
    try:
        if cmd == "check":
            parse_with_sig(raw)
            print(f"OK: {path}")
            return 0
        if cmd == "fmt":
            data, sig = parse_with_sig(raw)
            sys.stdout.write(dumps_canonical(data, sig))
            return 0
        if cmd == "to-json":
            print(to_json(parse(raw)))
            return 0
        if cmd == "sign" and len(argv) >= 4:
            sys.stdout.write(sign_ed25519(raw, argv[3]))
            return 0
        if cmd == "verify" and len(argv) >= 4:
            ok = verify_ed25519(raw, argv[3])
            print("VERIFIED" if ok else "INVALID SIGNATURE")
            return 0 if ok else 2
        raise ZcfError(f"unknown command or missing key: {cmd}")
    except ZcfError as e:
        print(f"ZCF ERROR: {e}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
