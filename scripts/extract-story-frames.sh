#!/bin/zsh
# ============================================================================
#  Extract the scroll-scrubbed frame sequence for the MATNESS product film.
#
#  Usage:
#    ./scripts/extract-story-frames.sh <video.mp4> [frameCount] [width]
#  Example (the Higgsfield / Seedance 2.0 render):
#    ./scripts/extract-story-frames.sh ~/Downloads/matness-seedance.mp4 48 1200
#
#  Then set `frameCount` in src/lib/site.ts (story.frameCount) to the number
#  printed at the end. Frames land in public/story/frame-NNN.jpg.
# ============================================================================
set -e
VIDEO="${1:?Usage: extract-story-frames.sh <video.mp4> [frameCount] [width]}"
COUNT="${2:-48}"
WIDTH="${3:-1200}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/story"

mkdir -p "$OUT"
rm -f "$OUT"/frame-*.jpg

# Total duration -> evenly spaced fps so we land on ~COUNT frames
DUR=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$VIDEO")
FPS=$(awk -v c="$COUNT" -v d="$DUR" 'BEGIN{printf "%.4f", c/d}')
echo "duration=${DUR}s  target=${COUNT} frames  fps=${FPS}  width=${WIDTH}px"

ffmpeg -nostdin -loglevel error -y -i "$VIDEO" \
  -vf "fps=${FPS},scale=${WIDTH}:-1" -qscale:v 4 "$OUT/frame-%03d.jpg"

# Compress for mobile payload (sips is macOS-native; tune 40-60 for size/quality)
for f in "$OUT"/frame-*.jpg; do sips -s format jpeg -s formatOptions 48 "$f" --out "$f" >/dev/null 2>&1; done

N=$(ls "$OUT"/frame-*.jpg | wc -l | tr -d ' ')
echo "-> wrote $N frames to public/story  (total $(du -sh "$OUT" | cut -f1))"
echo "-> set story.frameCount = $N in src/lib/site.ts"
