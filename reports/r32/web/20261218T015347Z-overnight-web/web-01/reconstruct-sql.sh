#!/usr/bin/env bash
# Inputs are the 27-file R3 Git archive and the locally verified/pinned patch files.
# No network or product writes; create a fresh disposable path only.
set -euo pipefail
git_source="$(realpath "$1")"
in="$(realpath "$2")"
out="$3"
test ! -e "$out"
mkdir -p "$out"
out="$(realpath "$out")"
base=6ba0e71b3dfab25d5df29201c4aead58c51c7d82
git -C "$git_source" archive "$base" -- supabase | tar -x -C "$out"
git -C "$out" init -q
git -C "$out" -c core.autocrlf=false add supabase
printf 'DB27_TREE=%s\n' "$(git -C "$out" write-tree)"
for name in 20261217000000_shop_v2_bundles_singles.sql 20261217010000_shop_v2_prices_chests.sql; do
 cp "$in/$name" "$out/supabase/migrations/$name"
done
test "$(git -C "$out" hash-object "$out/supabase/migrations/20261217000000_shop_v2_bundles_singles.sql")" = 93ba11820a8d2841ee46063e481fcd409266b8f0
test "$(git -C "$out" hash-object "$out/supabase/migrations/20261217010000_shop_v2_prices_chests.sql")" = 13b62d6d47ad2cc8489dcea84ba748be18c8c513
cp "$(realpath "$4")" "$out/supabase/tests/shop_v2.test.cjs"
test "$(git -C "$out" hash-object "$out/supabase/tests/shop_v2.test.cjs")" = a43ae4d2119f7b3bf6292111c5c68cec4bd62e8c
git -C "$out" add supabase
db29="$(git -C "$out" write-tree)"
test "$db29" = 8d52f57c4cbf12544d05133ce9c9e765b29b46d9
echo "DB29_TREE=$db29"
echo "380710cafa9eb07a8140eb658ae692707956691e915238c3a56849659c6008e3  wallet-lock-proposal.patch" | (cd "$in"; sha256sum -c -)
echo "ac6fa4bb7bd83625cfa7ab00160e646228691b0ae0d35f6f00921f7f311dcc1a  wallet-upgrade-fixture-only.patch" | (cd "$in"; sha256sum -c -)
for p in wallet-lock-proposal.patch wallet-upgrade-fixture-only.patch; do
 git -C "$out" apply --check --index "$in/$p"
 git -C "$out" apply --index "$in/$p"
done
db30="$(git -C "$out" write-tree)"
test "$db30" = 48fdd2ff4c8f5f39ec7cc9c6d68189a0ba02d6ca
echo "DB30_TREE=$db30"
(cd "$out"; sha256sum -c "$in/db30.sha256")
n=31
for p in db31-chest-receipts-sql.patch db32-shop-quote-sql.patch db33-shop-resolution-sql.patch db34-shop-admission-sql.patch; do
 while read -r sum name; do echo "$sum  ${name##*/}"| (cd "$in"; sha256sum -c -); done < "$in/db$n-patches.sha256"
 git -C "$out" apply --check --index "$in/$p"
 git -C "$out" apply --index "$in/$p"
 printf 'DB%s_TREE=%s\n' "$n" "$(git -C "$out" write-tree)"
 n=$((n+1))
done
test "$(git -C "$out" write-tree)" = 80a38eae8251ca3435fd6af0d0e383e0adc9836c
test "$(ls "$out/supabase/migrations"/*.sql | wc -l)" = 34
(cd "$out"; sha256sum -c "$in/db34.sha256")
echo 'DB34_MIGRATIONS_VERIFIED=34/34'
echo 'DB31_34_INPUT_PATCHES_VERIFIED=8/8 (only SQL patches applied)'
