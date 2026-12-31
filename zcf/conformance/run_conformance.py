#!/usr/bin/env python3
"""Cross-language ZCF v1.0 conformance suite (Python + Node.js + Ed25519 cross-verify)."""
import os
import subprocess
import sys
import tempfile

sys.path.insert(0, "/root/Zoren_lang/zcf/python")
import zcf

VALID_CASES = [
    (
        "basic_app",
        """# App config
@zcf 1

db:
  wal true
  pool 8
  url "sqlite://./app.db"

server:
  port 8080
  host "127.0.0.1"
  origins ["https://a.test" "https://b.test"]
  timeout null
""",
    ),
    (
        "types_and_depth4",
        """@zcf 1
int_sep 65_536
neg -42
flt 3.14
sci 1e-5
hash sha256:9F86D081884C7D659A2FEAA0C55AD015A3BF4F1B2B0B822CD15D6C15B0F00A08
escaped "a\\"b\\nc\\t\\u0041"
a:
  b:
    c:
      leaf true
""",
    ),
    (
        "empty_list_and_comments",
        """@zcf 1
items [] # empty list
""",
    ),
]

REJECT_CASES = [
    ("missing_header", "host \"127.0.0.1\"\n"),
    ("wrong_version", "@zcf 2\na 1\n"),
    ("duplicate_key", "@zcf 1\na 1\na 2\n"),
    ("duplicate_section", "@zcf 1\ns:\n  a 1\ns:\n  b 2\n"),
    ("depth_overflow", "@zcf 1\na:\n  b:\n    c:\n      d:\n        e 1\n"),
    ("octal_int", "@zcf 1\nx 010\n"),
    ("norway_yes", "@zcf 1\nflag yes\n"),
    ("norway_no", "@zcf 1\nflag no\n"),
    ("nan_float", "@zcf 1\nx NaN\n"),
    ("inf_float", "@zcf 1\nx Inf\n"),
    ("bad_sha256", "@zcf 1\nh sha256:abcd\n"),
    ("single_quote", "@zcf 1\ns 'hello'\n"),
    ("bad_escape", "@zcf 1\ns \"bad\\q\"\n"),
    ("comma_in_list", "@zcf 1\nl [1, 2]\n"),
    ("unclosed_list", "@zcf 1\nl [1 2\n"),
    ("tab_indent", "@zcf 1\ns:\n\ta 1\n"),
    ("odd_indent", "@zcf 1\ns:\n a 1\n"),
    ("trailing_junk", "@zcf 1\na 1 2\n"),
    ("raw_control", "@zcf 1\na \"hi\x01\"\n"),
    ("utf8_bom", "\ufeff@zcf 1\na 1\n"),
    ("content_after_sig", "@zcf 1\na 1\n@sig ed25519:AAAA\nb 2\n"),
    ("i64_overflow", "@zcf 1\nx 99999999999999999999\n"),
    ("anchor_attack", "@zcf 1\na &bomb [1 2]\n"),
]

NODE_DRIVER = r"""
import fs from "node:fs";
import * as zcf from "/root/Zoren_lang/zcf/js/zcf.mjs";
const req = JSON.parse(fs.readFileSync(0, "utf8"));
if (req.op === "valid") {
  const data = zcf.parse(req.text);
  console.log(JSON.stringify({ ok: true, canonical: zcf.dumpsCanonical(data), json: zcf.toJson(data) }));
} else if (req.op === "reject") {
  try { zcf.parse(req.text); console.log(JSON.stringify({ ok: false })); }
  catch (e) { console.log(JSON.stringify({ ok: true, err: e.message })); }
} else if (req.op === "sign") {
  const priv = fs.readFileSync(req.priv, "utf8");
  console.log(zcf.signEd25519(req.text, priv));
} else if (req.op === "verify") {
  const pub = fs.readFileSync(req.pub, "utf8");
  console.log(zcf.verifyEd25519(req.text, pub) ? "TRUE" : "FALSE");
}
"""

def call_node(payload: dict) -> str:
    import json
    out = subprocess.check_output(
        ["node", "--input-type=module", "-e", NODE_DRIVER],
        input=json.dumps(payload),
        text=True,
    )
    return out.strip()

def main() -> int:
    import json
    fails = 0

    for name, text in VALID_CASES:
        py_data = zcf.parse(text)
        py_can = zcf.dumps_canonical(py_data)
        py_json = zcf.to_json(py_data)
        # Round-trip check
        assert zcf.dumps_canonical(zcf.parse(py_can)) == py_can
        node_res = json.loads(call_node({"op": "valid", "text": text}))
        if not node_res["ok"] or node_res["canonical"] != py_can or json.loads(node_res["json"]) != json.loads(py_json):
            print(f"FAIL VALID {name}:\n  PY CAN={py_can!r}\n  JS CAN={node_res.get('canonical')!r}\n  PY JSON={py_json}\n  JS JSON={node_res.get('json')}")
            fails += 1
        else:
            print(f"PASS VALID {name} (Python == Node canonical & JSON)")

    for name, text in REJECT_CASES:
        py_rejected = False
        try:
            zcf.parse(text)
        except zcf.ZcfError:
            py_rejected = True
        node_res = json.loads(call_node({"op": "reject", "text": text}))
        if not py_rejected or not node_res["ok"]:
            print(f"FAIL REJECT {name}: py_rejected={py_rejected} node_rejected={node_res['ok']}")
            fails += 1
        else:
            print(f"PASS REJECT {name} (both rejected)")

    # Cross-language Ed25519 sign/verify (Python <-> Node.js)
    with tempfile.TemporaryDirectory() as td:
        priv = os.path.join(td, "priv.pem")
        pub = os.path.join(td, "pub.pem")
        subprocess.check_call(["openssl", "genpkey", "-algorithm", "ED25519", "-out", priv], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.check_call(["openssl", "pkey", "-in", priv, "-pubout", "-out", pub], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        sample = VALID_CASES[0][1]
        py_signed = zcf.sign_ed25519(sample, priv)
        assert zcf.verify_ed25519(py_signed, pub)
        assert call_node({"op": "verify", "text": py_signed, "pub": pub}) == "TRUE"
        # Tampered value must fail in BOTH
        tampered = py_signed.replace("port 8080", "port 9999")
        assert not zcf.verify_ed25519(tampered, pub)
        assert call_node({"op": "verify", "text": tampered, "pub": pub}) == "FALSE"
        # Node signs -> Python verifies
        js_signed = call_node({"op": "sign", "text": sample, "priv": priv}) + "\n"
        assert zcf.verify_ed25519(js_signed, pub)
        print("PASS CROSS-LANG ED25519 (Python->Node, Node->Python, tamper rejected)")

    print(f"=== ZCF Conformance Finished: failures={fails} ===")
    return fails

if __name__ == "__main__":
    sys.exit(main())
