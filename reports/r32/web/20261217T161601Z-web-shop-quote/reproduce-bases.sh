#!/usr/bin/env bash
# Construct two disposable QA source trees; runs no SQL and no network.
# Usage: bash reproduce-bases.sh /path/to/clone /path/to/new-output-directory
set -euo pipefail
repo=$(cd "${1:?Git clone required}" && pwd -P)
mkdir -- "${2:?new output directory required}"
cd -- "$2"
root=$PWD
chest=2be694bf4eadf382ac6880a1be16e091bccc6929
webbase=19967977a38fafa9b2faffea4bf867ac34eb0462
r=reports/r32/web/20261217T152619Z-web-chest-receipt
g=reports/r32/coordinator/db31-patches.sha256
old=reports/r32/web/20261217T143923Z-web-db30-recovery/reproduce-inputs.sh
mkdir previous web-base
git -C "$repo" archive "$chest" "$r" | tar -xC previous
git -C "$repo" show "4182b854a8b02edf5a08a9ab9ccc5fb2adca776e:$g" > db31-patches.sha256
(cd previous && sha256sum -c ../db31-patches.sha256)
(cd "previous/$r" && sha256sum -c SHA256SUMS)
git -C "$repo" show "d99a1a60e7c4ffa424db3d84e77c9c54155e7fb0:$old" > reproduce-db30.sh
bash reproduce-db30.sh "$repo" "$root/db-composition"
cd "$root/db-composition/src"
git apply --check --index "$root/previous/$r/sql/db31-chest-receipts-sql.patch"
git apply --index "$root/previous/$r/sql/db31-chest-receipts-sql.patch"
test "$(git write-tree)" = a80884fcc54f50c2f287c798fd8a094976ca805b
sha256sum -c "$root/previous/$r/sql/db31.sha256"
cd "$root/web-base"
git -C "$repo" archive "$webbase" web | tar -x
git init -q
git config core.autocrlf false
git add web
base=$(git write-tree)
test "$(git rev-parse "$base:web")" = 060654942cf018b14f83d7f9cbd3b33e3b411215
git apply --check --index "$root/previous/$r/web/chest-receipt-web.patch"
git apply --index "$root/previous/$r/web/chest-receipt-web.patch"
tree=$(git write-tree)
test "$(git rev-parse "$tree:web")" = e4e757baaea2552c65643cf2f3687754ab32252b
echo 'Bases verified: db-composition/src (DB31), web-base (Web subtree with chest receipt)'
