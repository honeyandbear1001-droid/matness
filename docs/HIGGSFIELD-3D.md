# MATNESS — Higgsfield 3D Scroll Scene Brief

Goal: ONE continuous, single-shot cinematic 3D camera journey around a fitted
MATNESS leather mat, designed to be **scrubbed by scroll across the whole site**
(top → bottom). It must read as a moody, premium *backdrop* — product centred,
deep blacks, warm champagne key light, with the left/right thirds quiet enough
to layer copy over.

## The golden rules (why most attempts fail)
1. **No cuts.** A scrubbed cut looks broken. One unbroken camera move per clip.
2. **Slow, constant-speed motion.** Easing that stalls mid-clip scrubs badly.
3. **Dark & cinematic.** It sits under a grade with text on top — keep it moody, product-lit, not bright/busy.
4. **Product centred.** The site uses `object-cover`; centre survives the mobile crop.
5. **High-res, low motion-blur.** We extract still frames — motion blur ruins them.

## Media to upload — `~/Downloads/higgsfield-3d-upload/`
| File | Use |
|---|---|
| `01_HERO_footwell-bordeaux.jpg` | Main subject — the push-in / orbit hero |
| `02_FULLCABIN_overhead-red.jpg` | The "full set fits your whole cabin" reveal beat |
| `03_DETAIL_dual-layer-magma.jpg` | Texture / stitching / gold badge close detail |
| `04_ALT_classic-black.jpg` · `05_ALT_silk-beige.jpg` | Colour variants if you want alternates |

## Build it in 4 continuous segments (maps to the page scroll)
Generate each as a separate image-to-video clip with a Higgsfield **camera-motion preset**, then we extract frames and play them back-to-back so the film progresses as the user scrolls. Make the **end of one ≈ the start of the next** for a seamless join.

**Segment 1 — HERO push-in (scroll 0–25%)** · preset: **Dolly In / Super Dolly In**
> Slow cinematic dolly push-in toward bespoke quilted bordeaux leather floor mats fitted in a luxury car footwell. Warm champagne-gold key light rakes across the leather; deep cinematic shadows, rich blacks, shallow depth of field, faint dust motes in the beam. Premium automotive commercial, photoreal, 35mm anamorphic, single unbroken shot, constant slow speed.
> Start image: `01_HERO_footwell-bordeaux.jpg`

**Segment 2 — ORBIT the mat (25–55%)** · preset: **360 Orbit / Robo Arm**
> Slow 180° orbit around a single bespoke leather car mat on a dark reflective surface, warm raking light revealing full-grain leather, fine parallel stitching and a small round gold MATNESS emblem catching the light. Moody product hero, deep blacks, photoreal, smooth continuous orbit, no cuts.
> Start image: `03_DETAIL_dual-layer-magma.jpg` (or keep bordeaux for colour consistency)

**Segment 3 — CABIN reveal (55–85%)** · preset: **Crane Up / Tilt-down**
> Camera cranes up and tilts down to reveal a full matched set of leather mats covering an entire luxury car cabin floor, edge-to-edge, warm interior light, cinematic, photoreal, slow continuous crane move, no cuts.
> Start image: `02_FULLCABIN_overhead-red.jpg`

**Segment 4 — PULL BACK / settle (85–100%)** · preset: **Super Dolly Out**
> Slow elegant dolly-out from the finished leather footwell, settling on the complete cabin, warm champagne light fading to deep black at the edges, cinematic, photoreal, single unbroken shot.
> Start image: `01_HERO_footwell-bordeaux.jpg`

*(If you'd rather do ONE clip: use Segment 1's prompt with a "Super Dolly In" over the longest duration Higgsfield allows.)*

## Negative prompt (all segments)
```
cuts, jump cuts, scene change, text, captions, logos overlay, watermark,
people, hands, fast motion, motion blur, camera shake, jitter, flicker,
morphing, warping, distorted stitching, melting textures, extra objects,
duplicate mats, lens-flare spam, oversaturation, bright daylight
```

## Settings
- **Aspect:** 16:9 (desktop full-bleed). Optional **9:16** pass for a mobile-perfect crop — same prompts, the footwell stays centred.
- **Duration:** longest available per clip (more frames = smoother scrub).
- **Motion:** low–medium. Smooth beats dramatic.
- **Resolution:** highest available (1080p+).
- **Lock the seed** once a take is good so re-rolls stay consistent.

## Drop it into the site (one pipeline)
1. Download the 4 clips. Optionally stitch them in order into one MP4.
2. Extract frames into the backdrop sequence (≈ 30 frames per segment → ~120 total for a smooth full-page scrub):
   ```bash
   ./scripts/extract-story-frames.sh ~/Downloads/matness-3d.mp4 120 1280
   ```
3. Set `frameCount = 120` (the script prints the exact number) in `CinematicBackdrop` on `/v2`.
4. I'll then **reduce the cinematic grade opacity** so the real 3D scene reads boldly behind the copy (the placeholder is intentionally muted).

That's the whole flow — generate, extract, and the whole-site cinematic 3D backdrop goes live on desktop + mobile.
