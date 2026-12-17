#!/usr/bin/env bash
# Create a disposable test-only supabase/ tree from an existing public Git clone.
# Usage: bash reproduce-inputs.sh /path/to/clone /path/to/new-output-directory
set -euo pipefail
repo=$(cd "${1:?Git clone required}" && pwd -P)
out=${2:?new output directory required}
mkdir -- "$out"
cd "$out"
out=$PWD
r3=6ba0e71b3dfab25d5df29201c4aead58c51c7d82
shop=3ee0e95259cf0d43efb2e059c65d07918fbbbc94
prior=e5b2e69e70f711cce5d00ea3f8ba964720e84547
ev=reports/r32/web/20261217T140800Z-web-wallet-upgrade
mkdir src previous
git -C "$repo" archive "$r3" supabase | tar -xC src
git -C "$repo" archive "$shop" \
  supabase/migrations/20261217000000_shop_v2_bundles_singles.sql \
  supabase/migrations/20261217010000_shop_v2_prices_chests.sql \
  supabase/tests/shop_v2.test.cjs | tar -xC src
git -C "$repo" archive "$prior" "$ev" | tar -xC previous
(cd "previous/$ev" && sha256sum -c SHA256SUMS)
git -C src init -q
git -C src config core.autocrlf false
git -C src add supabase
test "$(git -C src write-tree)" = 8d52f57c4cbf12544d05133ce9c9e765b29b46d9
(cd src && sha256sum -c "$out/previous/$ev/db29.sha256")
git -C src apply --index --check "$out/previous/$ev/wallet-upgrade-fixture-only.patch"
git -C src apply --index --check "$out/previous/$ev/wallet-lock-proposal.patch"
git -C src apply --index "$out/previous/$ev/wallet-upgrade-fixture-only.patch"
test "$(git -C src write-tree)" = a3071df28f64d4872b6010f31ce6ca1bd755ef8f
git -C src apply --index "$out/previous/$ev/wallet-lock-proposal.patch"
git -C src diff --cached --check
test "$(git -C src write-tree)" = 48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca
(cd src && sha256sum -c "$out/previous/$ev/db30.sha256")
printf 'DB29, fixture-only, DB30: expected Git trees; 29/30 migration hashes verified.\n'
