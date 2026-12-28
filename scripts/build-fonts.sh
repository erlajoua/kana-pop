#!/usr/bin/env bash
set -euo pipefail
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/fonts"
TMP="$(mktemp -d)"
BASE="https://raw.githubusercontent.com/google/fonts/main/ofl"
KANA="U+3000-3002,U+300C-300D,U+3040-309F,U+30A0-30FF,U+FF01,U+FF1F"
LATIN="U+0020-007E,U+00A0-00FF,U+0100-017F,U+2010-2026,U+2030,U+2039-203A,U+20AC,U+00D7,U+221E,U+2190-2193,U+2713"

subset() {
  uvx --from 'fonttools[woff]' pyftsubset "$1" --unicodes="$2" --text="${4:-}" --flavor=woff2 --layout-features='*' --output-file="$OUT/$3.woff2"
}
mkdir -p "$OUT"
cd "$TMP"
KANJI="$(cd "$OUT/../.." && node -e "Promise.all([import('./src/data/words.js'),import('./src/conf.js')]).then(([w,c])=>console.log([...new Set(w.words.map(x=>x.kanji).join('')+c.ARCADE.map(a=>a.jp).join('')+'仮名駅行日本語')].join('')))")"

for weight in Medium ExtraBold Black; do
  curl -fsSL "$BASE/mplusrounded1c/MPLUSRounded1c-$weight.ttf" -o "round-$weight.ttf"
  subset "round-$weight.ttf" "$LATIN,$KANA" "round-$weight" "$KANJI"
done
while read -r path name; do
  curl -fsSL "$BASE/$path" -o "$name.ttf"
  subset "$name.ttf" "$KANA" "$name"
done <<'LIST'
delagothicone/DelaGothicOne-Regular.ttf dela
rocknrollone/RocknRollOne-Regular.ttf rocknroll
yuseimagic/YuseiMagic-Regular.ttf yusei
reggaeone/ReggaeOne-Regular.ttf reggae
pottaone/PottaOne-Regular.ttf potta
kaiseidecol/KaiseiDecol-Bold.ttf kaisei
LIST
curl -fsSL "$BASE/notosansjp/NotoSansJP%5Bwght%5D.ttf" -o noto-variable.ttf
uvx --from 'fonttools[woff]' fonttools varLib.instancer -q noto-variable.ttf wght=900 -o noto.ttf
subset noto.ttf "$KANA" noto
rm -rf "$TMP"
