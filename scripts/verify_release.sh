#!/usr/bin/env bash
set -euo pipefail
DIR="${1:-.}"
echo "==> Verifying Ed25519 signature over SHA256SUMS..."
openssl pkeyutl -verify -pubin -inkey "$DIR/zoren-release-ed25519.pub" -rawin -in "$DIR/SHA256SUMS" -sigfile "$DIR/SHA256SUMS.sig"
echo "==> Verifying SHA-256 digests..."
(cd "$DIR" && sha256sum -c SHA256SUMS)
echo "✓ Release integrity verified."
