#!/usr/bin/env bash
# Rebuild the frozen DB34 Web source only; verify the DB34 SQL bytes, don't run SQL.
set -euo pipefail
repo=$(cd "${1:?Git clone required}" && pwd -P)
mkdir -- "${2:?new output directory required}"
cd -- "$2"; root=$PWD
p=reports/r32/web/20261217T172546Z-web-shop-compatibility
m=reports/r32/coordinator/db34-patches.sha256
prev=87442181fe231352d5061db53227f0dc83e8a045
coord=869d3c83c0cfb312758e16c76207f03bddfa532f
mkdir files
git -C "$repo" archive "$prev" "$p" | tar -xC files
git -C "$repo" show "$coord:$m" > db34-patches.sha256
(cd files && sha256sum -c ../db34-patches.sha256)
(cd "files/$p" && sha256sum -c SHA256SUMS)
bash "files/$p/reproduce-bases.sh" "$repo" "$root/db33-and-web"
cd "$root/db33-and-web/db32-and-web/db31-and-web/db-composition/src"
git apply --check --index "$root/files/$p/sql/db34-shop-admission-sql.patch"
git apply --index "$root/files/$p/sql/db34-shop-admission-sql.patch"
test "$(git write-tree)" = 80a38eae8251ca3435fd6af0d0e383e0adc9836c
sha256sum -c "$root/files/$p/sql/db34.sha256"
cd "$root/db33-and-web/db32-and-web/db31-and-web/web-base"
git apply --check --index "$root/files/$p/web/shop-b3-web.patch"
git apply --index "$root/files/$p/web/shop-b3-web.patch"
tree=$(git write-tree)
test "$(git rev-parse "$tree:web")" = cf21953e0362ae4738cceab60f3cff101ff19fdd
echo 'DB34 SQL (bytes only) and Web subtree matched; no server started.'
