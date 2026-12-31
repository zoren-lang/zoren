#!/usr/bin/env python3
"""Honest head-to-head parse benchmark: ZCF vs TOML (tomllib) vs JSON (stdlib)."""
import json
import sys
import time
import tomllib

sys.path.insert(0, "/root/Zoren_lang/zcf/python")
import zcf

ZCF_DOC = """@zcf 1
server:
  host "127.0.0.1"
  port 8080
  tls true
  timeout null
  origins ["https://app.example.com" "https://pay.example.com"]
db:
  url "sqlite://./data/app.db"
  pool 8
  wal true
security:
  argon2_mem_kib 65536
  pin sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
"""

TOML_DOC = """[server]
host = "127.0.0.1"
port = 8080
tls = true
origins = ["https://app.example.com", "https://pay.example.com"]
[db]
url = "sqlite://./data/app.db"
pool = 8
wal = true
[security]
argon2_mem_kib = 65536
pin = "sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08"
"""

JSON_DOC = json.dumps(zcf.parse(ZCF_DOC))
N = 2000

for label, fn in [("ZCF (pure Python)", lambda: zcf.parse(ZCF_DOC)),
                  ("TOML (tomllib)", lambda: tomllib.loads(TOML_DOC)),
                  ("JSON (C _json)", lambda: json.loads(JSON_DOC))]:
    # Warmup
    for _ in range(50):
        fn()
    t0 = time.perf_counter()
    for _ in range(N):
        fn()
    ms = (time.perf_counter() - t0) * 1000
    print(f"{label:20s}: {ms:7.2f} ms for {N} parses ({ms/N*1000:.2f} us/op)")
