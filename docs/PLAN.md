# MATNESS — Master Site Plan

Premium, conversion-engineered site for bespoke dual-layer leather car mats (Malaysia / Singapore). Funnel goal: turn Google-Ads traffic (mostly mobile) into **orders** and **WhatsApp inquiries**.

## 1. The strategic model — two lanes, one site
The product is *made-to-order* but the **price is deterministic** (body type × leather × coverage), so we run two conversion lanes off the same premium brand experience:

- **Buy lane** → `/build` configurator → Stripe checkout (decisive buyers, lower-touch).
- **Quote lane** → WhatsApp deep links (high-touch luxury buyers who want to talk).

Never force one path. The brand/storytelling pages feed both.

## 2. Site map
| Route | Purpose | Status |
|---|---|---|
| `/` | Premium landing — brand, proof, story; feeds both lanes | ✅ built (redesign + CRO fixes + scroll-film) |
| `/build` | Configurator → cart → checkout (the Buy lane) | ✅ built (Stripe-ready, WhatsApp fallback) |
| `/thank-you` | Order success + conversion firing | ⏳ repurpose existing page for Stripe success |
| `/api/checkout` | Server-side authoritative pricing → Stripe Session / WhatsApp fallback | ✅ built |

## 3. Commerce layer (built)
- **`lib/pricing.ts`** — mirrors the live Supabase `pricing_tiers` schema (material × car_type × layer, prices in cents per MYR/SGD/USD). Real rows embedded as fallback; refreshes live from Supabase so both sites stay in sync. Formula: `front_rear=base`, `boot=base[boot]`, `all=round((fr+boot)*0.95)`.
- **`Configurator.tsx`** — vehicle → leather → coverage → live total + delivery window → Add to Cart / Buy now. Matches the CEO's existing design.
- **`Cart.tsx`** — localStorage cart, header badge, slide-over drawer, checkout.
- **`/api/checkout`** — recomputes price server-side (never trusts client); creates a Stripe Checkout Session when `STRIPE_SECRET_KEY` is set, otherwise returns a pre-filled WhatsApp order.
- **Data source:** the existing MATNESS Supabase (`ajfgsagzdxllkoabbfjd`, public anon key, read-only) — single source of truth, no retyping.

### To go fully live (CEO inputs)
1. **Stripe keys** (test → live) + enable **FPX + GrabPay** for MY (big local conversion lift).
2. Confirm **deposit vs full payment**, currencies, returns policy on custom goods.
3. Confirm pricing is current (it reads live from Supabase, so edits there flow through).

## 4. Home page — section-by-section (current + 10× upgrades)
Order top→bottom. ✅ = premium now · ⏳ = 10× upgrade specced.

1. **Hero (light)** ✅ — founder-led, product headline, face above fold (mobile fixed).
2. **FeatureBar** ⏳ — sharpen 3 vague adjectives into objection-killers + self-drawing stitch seam.
3. **ScrollStory** ✅ — scroll-scrubbed product film (Higgsfield/Seedance frames; placeholder live).
4. **ProblemAgitation** ⏳ — drag-to-fix footwell schematic (shared SVG primitive).
5. **ValueProps** ⏳ — **"Fit Test"**: tap-toggle Universal vs MATNESS laser-blueprint (the flagship "show the mechanism" beat); add the missing CTA.
6. **Showcase (colour range)** ⏳ — **Colour Configurator**: swatch rail cross-fades one hero footwell; chosen colour rides into the CTA + WhatsApp pre-fill ("Get My Magma Red Quote") + per-finish attribution. *Highest lead-economics upgrade.*
7. **CabinCoverage** ✅ — real overhead coverage shots.
8. **Craftsmanship** ⏳ — interactive 5-layer "Dissection" (spotlight fallback first); feature→pain reframe + CTA.
9. **Lookbook** ✅ — catalogue + lightbox.
10. **Customise** ⏳ — mini "Build Your Set" preview (links to `/build`).
11. **Process** ⏳ — **"The Stitch"**: one gold thread self-draws down all 4 steps → ends at CTA; fixes mobile connector bug.
12. **Offer** ⏳ — **"Commission Manifest"** self-signing reveal; value anchoring; keep CTA prominent.
13. **FounderStory (light)** ✅.
14. **Guarantee** ✅ — signed Perfect-Fit Promise.
15. **Testimonials** — gated OFF until real reviews (do not ship fabricated).
16. **Certifications / Brands / FAQ / FinalCTA** ✅ — add cert verifiability + a "Build & Buy" CTA on the landing.

### Cross-cutting (from CRO audit, still open — need CEO data)
- Real **Google Ads + GA4 IDs** (currently zero conversions tracked).
- Real **price range** in FAQ; real **testimonials**.
- Fire the conversion on the `/thank-you` pageview (clean signal + remarketing).

## 5. Tech architecture
- **Next.js 15 (App Router) + React 19 + Tailwind v3**, deployed on **Vercel**.
- **Supabase** (shared with the current site) for pricing/catalog data, read via REST anon key.
- **Stripe** Checkout via REST (no SDK dep) — server-side price authority + webhook (Phase 2) → order email + `/thank-you`.
- Performance discipline: one signature motion per section, transform/opacity only, IntersectionObserver-gated, lazy images.

## 6. Build roadmap (recommended order)
**Phase A — 10× quick wins (copy + missing CTAs):** FeatureBar claims, plug dead-end CTAs (ValueProps/Craftsmanship/Process), Offer chips, Showcase tags. *Highest ROI per keystroke.*
**Phase B — flagship interactions:** (1) Showcase Colour Configurator, (2) Process "Stitch" timeline, (3) Offer "Commission Manifest", (4) ValueProps "Fit Test" + shared footwell SVG, (5) Craftsmanship "Dissection", (6) ProblemAgitation drag-compare.
**Phase C — commerce go-live:** Stripe keys + FPX/GrabPay, `/thank-you` success + conversion firing, webhook → order notifications, then real Ads/GA IDs.
**Phase D — polish/scale:** order tracking, abandoned-cart, real reviews section, 9:16 mobile Seedance variant.

### Risks to hold the line on
Footwell-diagram fatigue (share one primitive, differentiate interaction); drag controls trapping vertical scroll on mobile (scope to handle, `touch-action:pan-y`, or fall back to tap); auto-demos that loop/stick (run once, reset on interaction, resolved state under reduced-motion); Offer card bloat (one signature move + CTA); no competing CTAs / second sticky bar.

## 7. Open decisions (CEO)
1. Publish pricing publicly (already live in the configurator) — confirm.
2. Deposit vs full payment; currencies; returns policy on custom goods.
3. Stripe account access + FPX/GrabPay; SST/e-invoice compliance.
4. Reuse the existing Supabase, or fork a dedicated project for the new site.
5. Real reviews, real Ads/GA IDs.
