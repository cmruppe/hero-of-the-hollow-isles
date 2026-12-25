#!/bin/bash
# Fetches the 149 picked VS Chamber Orchestra 2 CE recordings (CC0, github.com/sgossner/VSCO-2-CE,
# about 213 MB) into .cache/vsco (ignored by git). Then: node tools/samples.mjs
mkdir -p "$(dirname "$0")/../.cache/vsco" && cd "$(dirname "$0")/../.cache/vsco"
ok=0; bad=0
while IFS=$'\t' read -r p size || [ -n "$p" ]; do
  [ -z "$p" ] && continue
  out="$p"
  if [ -f "$out" ] && [ "$(stat -c %s "$out")" = "$size" ]; then ok=$((ok+1)); continue; fi
  mkdir -p "$(dirname "$out")"
  enc=$(printf '%s' "$p" | sed -e 's/ /%20/g' -e 's/#/%23/g' -e "s/'/%27/g")
  curl -sfL --retry 3 -o "$out" "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/$enc"
  if [ -f "$out" ] && [ "$(stat -c %s "$out")" = "$size" ]; then ok=$((ok+1)); else bad=$((bad+1)); echo "FAILED $p"; fi
done < ../../tools/vsco_pick.txt
echo "downloaded ok=$ok failed=$bad"; du -sh .
