#!/usr/bin/env bash
# Rebuild the BMW S 1000 RR model from the Sketchfab download.
#
#   scripts/build-bmw-s1000rr.sh [path/to/scene.gltf]
#
# Needs Blender 4.2+ (written against 5.3; set BLENDER=/path/to/blender if it is not on PATH).
# See docs/MODEL.md ("The S 1000 RR model").
#
# The model is CC-BY-NC-SA-4.0 (non-commercial, ShareAlike). The raw download stays in the
# git-ignored public/models/local/; the built GLB is committed, under the same licence.
set -euo pipefail
cd "$(dirname "$0")/.."

SLUG=bmw-s1000rr
SRC="${1:-public/models/local/$SLUG/source/scene.gltf}"
OUT="public/models/$SLUG/car.glb"
BLENDER="${BLENDER:-blender}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

[ -f "$SRC" ] || { echo "Not found: $SRC - download the model first (docs/MODEL.md)"; exit 1; }

# 1. drop the add-ons, split by part, assign role materials, keep the roundels, name nodes
"$BLENDER" -b --factory-startup -P "scripts/blender/build_$SLUG.py" -- --src "$SRC" --out "$TMP/source.glb" \
  | grep -E "^(TOTAL|WROTE|UNCLASSIFIED|DROP|BADGE)|Error|Traceback" || true
[ -f "$TMP/source.glb" ] || { echo "Blender export failed"; exit 1; }

# 2. simplify + compress. The engine, the switch gear on the bars, the exhaust and the
#    brake calipers carry most of the triangles; the painted panels, the windscreen and the
#    lamps are left alone (gloss black paint shows every facet). The looser error bound
#    (as for the Mercedes) only applies to the nodes being simplified: at the default, the
#    dense small hardware barely simplifies at all.
mkdir -p "$(dirname "$OUT")"
node scripts/optimize-model.mjs "$TMP/source.glb" "$OUT" \
  --ratio 1 \
  --error 0.002 \
  --part-ratio "engine__trim=0.45" \
  --part-ratio "handlebars__trim=0.35" \
  --part-ratio "exhaust__chrome=0.55" \
  --part-ratio "mudguard__paint=0.6" \
  --part-ratio "swingarm__*=0.6" \
  --part-ratio "fork__caliper=0.5" \
  --part-ratio "brake_*__caliper=0.5" \
  --part-ratio "frame__chrome=0.8" \
  --part-ratio "body__*=0.6" \
  --part-ratio "wheel_*__rim=0.8" \
  --texture-size 512

node scripts/inspect-model.mjs "$OUT" --binding "public/models/$SLUG/binding.json" | sed -n '/^binding/,$p'
