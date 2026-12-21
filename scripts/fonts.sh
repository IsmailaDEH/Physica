#!/bin/sh
# Regenerate the Latin web fonts used by the interface. Requires fonttools with Brotli.
set -eu
mkdir -p src/fonts
for face in sans mono; do
  case "$face" in
    sans) file=node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2 ;;
    mono) file=node_modules/@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2 ;;
  esac
  pyftsubset "$file" --output-file="src/fonts/dm-$face.woff2" --flavor=woff2 \
    --unicodes="U+0020-007E,U+00A0-00FF,U+0152-0153,U+0178,U+2000-206F,U+20AC,U+2191,U+2193,U+2212" \
    --no-hinting --layout-features='kern,liga,clig,mark,mkmk'
done
