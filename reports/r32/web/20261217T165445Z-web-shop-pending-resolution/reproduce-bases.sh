#!/usr/bin/env bash
# Build only disposable QA DB32 source and web/ trees (no network or executing SQL).
set -euo pipefail
repo=$(cd "${1:?Git clone required}" && pwd -P)
mkdir -- "${2:?new output directory required}"
cd -- "$2"; root=$PWD
prev=37587f4691bab36974284f3132872e6577e61202
coord=df048e2e2d7340387f98216b09642d3c0c72df36
p=reports/r32/web/20261217T161601Z-web-shop-quote
m=reports/r32/coordinator/db32-patches.sha256
mkdir files
git -C "$repo" archive "$prev" "$p" | tar -xC files
git -C "$repo" show "$coord:$m" > db32-patches.sha256
(cd files && sha256sum -c ../db32-patches.sha256)
(cd "files/$p" && sha256sum -c SHA256SUMS)
bash "files/$p/reproduce-bases.sh" "$repo" "$root/db31-and-web"
cd "$root/db31-and-web/db-composition/src"
git apply --check --index "$root/files/$p/sql/db32-shop-quote-sql.patch"
git apply --index "$root/files/$p/sql/db32-shop-quote-sql.patch"
test "$(git write-tree)" = 6cdcc03fc4f104916cc8fb739b0134d95d91c1f4
sha256sum -c "$root/files/$p/sql/db32.sha256"
cd "$root/db31-and-web/web-base"
git apply --check --index "$root/files/$p/web/shop-quote-web.patch"
git apply --index "$root/files/$p/web/shop-quote-web.patch"
tree=$(git write-tree)
test "$(git rev-parse "$tree:web")" = e8c8b1bf3c142b2805284d94850ba9aa716074bf
echo 'DB32 SQL and web/ subtree reproduced without running a server.'
