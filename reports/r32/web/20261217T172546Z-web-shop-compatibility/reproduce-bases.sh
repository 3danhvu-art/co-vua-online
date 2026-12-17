#!/usr/bin/env bash
# Construct disposable DB33 SQL and Web source trees. No database/network calls.
set -euo pipefail
repo=$(cd "${1:?Git clone required}" && pwd -P)
mkdir -- "${2:?new output directory required}"
cd -- "$2"; root=$PWD
p=reports/r32/web/20261217T165445Z-web-shop-pending-resolution
m=reports/r32/coordinator/db33-patches.sha256
prev=2b36f1e40573ba30712f06335b276ace70c0cdce
coord=11e08326ec4d1300abac4052861753917640d561
mkdir files
git -C "$repo" archive "$prev" "$p" | tar -xC files
git -C "$repo" show "$coord:$m" > db33-patches.sha256
(cd files && sha256sum -c ../db33-patches.sha256)
(cd "files/$p" && sha256sum -c SHA256SUMS)
bash "files/$p/reproduce-bases.sh" "$repo" "$root/db32-and-web"
cd "$root/db32-and-web/db31-and-web/db-composition/src"
git apply --check --index "$root/files/$p/sql/db33-shop-resolution-sql.patch"
git apply --index "$root/files/$p/sql/db33-shop-resolution-sql.patch"
test "$(git write-tree)" = 218ef2242474880f7d103273df74ffc765018d69
sha256sum -c "$root/files/$p/sql/db33.sha256"
cd "$root/db32-and-web/db31-and-web/web-base"
git apply --check --index "$root/files/$p/web/shop-pending-web.patch"
git apply --index "$root/files/$p/web/shop-pending-web.patch"
tree=$(git write-tree)
test "$(git rev-parse "$tree:web")" = 1772308688df7ee5ad4c52e6d9601fd41086134f
echo 'DB33 SQL and web/ subtree verified without running a server.'
