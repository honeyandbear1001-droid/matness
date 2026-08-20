/* ============================================================================
 *  MATNESS — central site configuration
 *  All copy, products, FAQ and brand data live here so the page is easy to
 *  tune for ad campaigns without touching component code.
 * ========================================================================== */

/* ----------------------------------------------------------------------------
 *  ⚠️  THE #1 THING TO SET BEFORE GOING LIVE  ⚠️
 *  This is the WhatsApp number every CTA on the site points to. The whole
 *  funnel (Google Ads → landing page → WhatsApp inquiry) dies if it's wrong.
 *  Set NEXT_PUBLIC_WHATSAPP_NUMBER in the environment. International format,
 *  digits only (e.g. Malaysian +60 12-345 6789 -> "60123456789").
 *  The fallback below is a PLACEHOLDER — replace before running ads.
 * ------------------------------------------------------------------------- */
export const WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/[^0-9]/g, "") ||
  "60174228099"; // MATNESS WhatsApp — +60 17-422 8099 (from official catalogue)

/** Default message pre-filled when a visitor opens WhatsApp. */
export const WHATSAPP_DEFAULT_MESSAGE =
  "Hi MATNESS! I'd like a quote for custom-fit leather car mats for my vehicle.";

/**
 * Build a wa.me deep link with a pre-filled message. Centralised so every
 * button is consistent and tracked the same way.
 */
export function whatsappLink(message: string = WHATSAPP_DEFAULT_MESSAGE) {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export const site = {
  name: "MATNESS",
  legalName: "MATNESS",
  tagline: "Luxurious Inside Out",
  productLine: "Bespoke Dual-Layer Leather Car Mats",
  domain: "matness.co",
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://matness.co",
  description:
    "Hand-crafted, custom-fit dual-layer leather car mats engineered for the world's finest automobiles. Laser-measured to your vehicle, hand-stitched to order. Delivered worldwide.",
  regions: ["Malaysia", "Singapore"],
  /* Real contact details from the official MATNESS catalogue. */
  email: "info@matnessmy.com",
  /* ⚠️ THIS ADDRESS DOES NOT RECEIVE MAIL. Checked 2026-08-20: matnessmy.com
   * is not a registered domain (whois: "No match"), so it has no nameservers
   * and no MX — every mail sent to it bounces. The address in the Founding
   * Program catalogue, info@matness.com, is worse: matness.com belongs to an
   * unrelated German registrant (created 2013), so mail would reach a stranger.
   * Until MATNESS has a real mailbox, the site must not advertise either one —
   * WhatsApp is the working channel. Flip this to true once mail is verified.
   * TODO(client): register a domain + mailbox, or use a Gmail/Workspace address. */
  emailReachable: false,
  phoneDisplay: "+60 17-422 8099",
  socials: {
    instagram: { handle: "@matness_carmat", url: "https://instagram.com/matness_carmat" },
    facebook: { handle: "MATnesS.carmat", url: "https://facebook.com/MATnesS.carmat" },
  },
  /* Registered operating entity (Singapore). Shown in the footer as the HQ /
   * legal block. Source: official MATNESS quotation letterhead. */
  company: {
    entity: "LUXWELL PTE LTD",
    regNo: "202511934N",
    addressLines: ["61 New Upper Changi Road", "#11-1200", "Singapore 461061"],
  },
  /* Support hours — TODO(client): confirm the exact hours. Reasonable default
   * for MY/SG retail; every WhatsApp CTA still works 24/7. */
  hours: [
    { days: "Monday – Friday", time: "9:00am – 6:00pm" },
    { days: "Saturday", time: "9:00am – 1:00pm" },
    { days: "Sunday & Public Holidays", time: "Closed" },
  ],
  metaTitle: "MATNESS — Bespoke Leather Car Mats for Luxury Vehicles",
  metaDescription:
    "Custom-fit dual-layer leather car mats, laser-measured to your exact vehicle and hand-stitched to order. ISO 9001 & OEKO-TEX certified. Get a quote on WhatsApp.",
} as const;

/* --- Hero ---------------------------------------------------------------- */
export const hero = {
  // Brand line demoted to the eyebrow so the H1 can do the selling.
  eyebrow: "Redefining Automotive Luxury",
  // Product-led headline: names the product + the dream outcome + ad keyword
  // scent ("leather car mats") so a Google-Ads skimmer passes the 5-second test.
  // Split so the closing phrase carries the gold accent.
  headlineBefore: "Bespoke Leather Car Mats,",
  headlineAccent: "Cut to Your Exact Car",
  headlineAfter: "",
  // One-line dream outcome — what they actually get.
  promise:
    "The first thing you see when the door opens. The last detail your car was missing.",
  sub: "Dual-layer leather mats, laser-measured to your exact make, model and year, then hand-stitched to order. Flawless fit. First-class feel. Free quote on WhatsApp in minutes — no deposit.",
  primaryCta: "Get My Free Quote on WhatsApp",
  secondaryCta: "See the colour range",
  quoteMessage:
    "Hi MATNESS! I'd like a quote for custom leather mats. My vehicle is: ",
} as const;

/* --- Three-feature bar (dark strip directly under the light hero) ---------
 *  Mirrors the official MATNESS comp: Premium Quality · Precision · Comfort.
 * ------------------------------------------------------------------------- */
export const heroFeatures = [
  {
    title: "Premium Quality",
    desc: "Full-grain Nappa and top-grain leather selected for lasting luxury.",
  },
  {
    title: "Precision Craftsmanship",
    desc: "Laser-measured and hand-stitched — meticulous attention to every detail.",
  },
  {
    title: "Enhanced Comfort",
    desc: "A cushioned, multi-layer build thoughtfully designed to elevate every journey.",
  },
] as const;

/* --- Founder (Jessie Kang) — the human anchor of the brand ----------------
 *  Portraits + signature pulled from the official brand shoot.
 * ------------------------------------------------------------------------- */
export const founder = {
  eyebrow: "Meet the Founder",
  name: "Jessie Kang",
  role: "Founder of MATNESS",
  bio: "Driven by a passion for craftsmanship and automotive excellence, Jessie founded MATNESS to create premium custom-made leather car mats that elevate every driving experience.",
  quote:
    "Luxury is found in the details. Every material, every stitch, and every finish matters.",
  portrait: "/founder/founder-portrait.jpg",
  portraitAlt: "Jessie Kang, founder of MATNESS",
  heroImage: "/founder/founder-swatches-face.jpg",
  heroImageAlt:
    "Jessie Kang holding a fan of MATNESS leather colour swatches beside her face",
  accentImage: "/founder/founder-chin.jpg",
  accentImageAlt: "Jessie Kang holding the full MATNESS leather colour range",
  trustPoints: [
    { label: "Tailored to Perfection", detail: "Custom fit for your vehicle." },
    { label: "Wide Range of Colours", detail: "Seven signature leathers, plus any custom shade." },
    { label: "Safe & Sustainable", detail: "OEKO-TEX® certified materials." },
    { label: "Warranty Protection", detail: "Quality you can trust." },
  ],
} as const;

/* --- Trust bar (above the fold, fast credibility) ------------------------ */
export const trustPoints = [
  "Custom-fit to 30+ luxury marques",
  "ISO 9001:2015 certified",
  "OEKO-TEX® certified leather",
  "Hand-stitched, made to order",
  "Ships worldwide, made to order",
] as const;

/* --- Hard proof stats (all verifiable / truthful) ------------------------ */
export const proofStats = [
  { value: "30+", label: "Luxury marques fitted" },
  { value: "5-Layer", label: "Bespoke construction" },
  { value: "5–7 Days", label: "Hand-made to order" },
  { value: "2×", label: "Independent certifications" },
] as const;

/* --- Problem → Agitation (Sabri Suby PAS) -------------------------------
 *  The hidden cost of what most drivers settle for. All claims are generic,
 *  observable truths about cheap/universal mats — nothing fabricated.
 * ------------------------------------------------------------------------- */
export const problem = {
  eyebrow: "The Uncomfortable Truth",
  title: "You spent a fortune on the car. Then dressed the floor like an afterthought.",
  sub: "Universal mats are the single fastest way to cheapen a beautiful interior — and most owners never notice until a passenger does.",
  pains: [
    {
      title: "They slide toward the pedals",
      desc: "Generic mats bunch and creep while you drive — an annoyance at best, a hazard at worst.",
    },
    {
      title: "The gaps trap grit & water",
      desc: "One-size-fits-most leaves your carpet exposed exactly where mud, salt and spills do the most damage.",
    },
    {
      title: "They look — and smell — aftermarket",
      desc: "Thin rubber and chemical odour announce themselves the second the door opens. Your guests notice.",
    },
    {
      title: "They quietly age the car",
      desc: "Worn, mismatched mats drag down resale value and the whole feel of a cabin you paid premium money for.",
    },
  ],
  closer:
    "The floor is the one surface in your car you touch every single drive. It deserves better than a compromise.",
} as const;

/* --- The 5-layer construction (core product story) ----------------------- */
export const layers = [
  {
    name: "Full-Grain Cowhide Leather",
    desc: "A premium top surface that looks and feels like the interior of a flagship car — durable, breathable and easy to wipe clean.",
  },
  {
    name: "High-Density Memory Foam",
    desc: "A cushioned core that absorbs road vibration and adds genuine underfoot comfort on every drive.",
  },
  {
    name: "Hook-and-Loop Fastening",
    desc: "Secure Velcro mounting keeps mats locked in place — no sliding, no bunching, no pedal interference.",
  },
  {
    name: "Eco-Friendly XPE Base",
    desc: "A lightweight, water-resistant structural layer that holds the mat's precise shape for years.",
  },
  {
    name: "Silicone Anti-Slip Bottom",
    desc: "Grips the cabin floor so the set stays exactly where it was fitted — safe around the pedals.",
  },
] as const;

/* --- Leather colour range (real MATNESS showcase styles) -----------------
 *  Images and colour data sourced from matness.co's own product library so
 *  the gallery shows exactly what the client offers.
 * ------------------------------------------------------------------------- */
export const showcaseStyles = [
  {
    name: "Bordeaux Red",
    tone: "Dark Bordeaux",
    hex: "#5c0700",
    desc: "A deep, wine-dark red with a genuine sense of occasion.",
    image: "/product/bordeaux.jpg",
  },
  {
    name: "Classic Black",
    tone: "Timeless Black",
    hex: "#2b2b2b",
    desc: "Deep, understated black that disappears into any cabin — the quiet upgrade.",
    image: "/product/classic-black.jpg",
  },
  {
    name: "Magma Red",
    tone: "Signature Red",
    hex: "#c0182a",
    desc: "Bold, confident red for an interior that loves to be noticed.",
    image: "/product/magma-red.jpg",
  },
  {
    name: "Ruby Red",
    tone: "Burgundy Wine",
    hex: "#7a1020",
    desc: "Rich, jewel-deep red with subtle warmth — quietly dramatic.",
    image: "/product/bordeaux-alt.jpg",
  },
  {
    name: "Mocca Brown",
    tone: "Rich Espresso",
    hex: "#583400",
    desc: "Warm, sophisticated brown with rich amber undertones.",
    image: "/product/mocca-brown.jpg",
  },
  {
    name: "Canyon Tan",
    tone: "Cognac Tan",
    hex: "#a96800",
    desc: "Vibrant warm cognac with copper undertones.",
    image: "/product/canyon-tan.jpg",
  },
  {
    name: "Silk Beige",
    tone: "Warm Beige",
    hex: "#d4a574",
    desc: "Soft, warm beige for the lightest luxury interiors.",
    image: "/product/silk-beige.jpg",
  },
] as const;

/* --- Scroll-scrubbed product film (Higgsfield / Seedance 2.0) -------------
 *  A pinned, scroll-driven canvas animation. Frames are extracted from the
 *  product video (see scripts/extract-frames note) into /public/story.
 *  Swap in the real render by re-running the extraction over the Seedance MP4
 *  and updating `frameCount` if it changes.
 * ------------------------------------------------------------------------- */
export const story = {
  frameCount: 36,
  framePath: (i: number) => `/story/frame-${String(i).padStart(3, "0")}.jpg`,
  poster: "/story/frame-001.jpg",
  eyebrow: "The MATNESS Film",
  // Copy "chapters" cross-fade over the animation as you scroll.
  // start/end are scroll-progress thresholds (0 = top of track, 1 = bottom).
  chapters: [
    {
      start: 0.0,
      end: 0.34,
      kicker: "Engineered to be seen",
      title: "A dual-layer build",
      text: "Full-grain leather over a plush, sculpted base — depth and quiet you can feel the moment you step in.",
    },
    {
      start: 0.34,
      end: 0.67,
      kicker: "Precision, not approximation",
      title: "Laser-measured to fit",
      text: "Cut to your exact make, model and year. Edge-to-edge coverage with no gaps, no trimming, no compromise.",
    },
    {
      start: 0.67,
      end: 1.0,
      kicker: "Made to order",
      title: "Hand-stitched, then yours",
      text: "Finished by hand and delivered in 5–7 days. Dropped in, in minutes — the last detail your car was missing.",
    },
  ],
} as const;

/* --- Full-cabin coverage gallery (real overhead installation shots) -------
 *  Top-down photos showing edge-to-edge front + rear coverage in 3 finishes.
 * ------------------------------------------------------------------------- */
export const cabinCoverage = {
  eyebrow: "Edge-to-Edge Coverage",
  title: "Total Cabin Coverage",
  sub: "Front, rear and every contour in between. Each MATNESS set wraps the entire footwell — including the transmission tunnel and dead pedal — so nothing of your cabin floor is left exposed.",
  feature: {
    image: "/cabin/cabin-01.jpg",
    alt: "Overhead view of a full MATNESS mat set in ruby red covering the entire cabin floor",
  },
  gallery: [
    { image: "/cabin/cabin-04.jpg", alt: "Full-cabin MATNESS mats in canyon tan, overhead view" },
    { image: "/cabin/cabin-06.jpg", alt: "Full-cabin MATNESS mats in silk beige, overhead view" },
    { image: "/cabin/cabin-03.jpg", alt: "MATNESS mats covering front and rear footwells edge to edge, overhead view" },
    { image: "/cabin/cabin-07.jpg", alt: "MATNESS mats with raised containment edges around the transmission tunnel, overhead view" },
  ],
  points: [
    "Wraps the transmission tunnel & dead-pedal area",
    "Raised lips contain spills, grit and water",
    "Matched front + rear sets for a finished cabin",
  ],
} as const;

/* --- Signature Series lookbook (designed catalogue spreads) ---------------
 *  The brand's own per-vehicle catalogue pages + craft explainers, shown as
 *  a lookbook. These are finished layouts with baked-in art direction.
 * ------------------------------------------------------------------------- */
export const lookbook = {
  eyebrow: "The Signature Series",
  title: "Fitted to the World's Finest Cars",
  sub: "Explore bespoke MATNESS sets, photographed in the vehicles they were created for.",
  signature: [
    { image: "/catalogue/signature-rolls-ruby.jpg", car: "Rolls-Royce Cullinan", colour: "Ruby Red" },
    { image: "/catalogue/signature-mercedes-mocca.jpg", car: "Mercedes-Benz E-Class", colour: "Mocca Brown" },
    { image: "/catalogue/signature-bmw7-tan.jpg", car: "BMW 7 Series", colour: "Canyon Tan" },
    { image: "/catalogue/signature-porsche-black.jpg", car: "Porsche Cayenne", colour: "Classic Black" },
    { image: "/catalogue/signature-bmw5-magma.jpg", car: "BMW 5 Series", colour: "Magma Red" },
    { image: "/catalogue/signature-tesla-snow.jpg", car: "Tesla Model 3", colour: "Snow White" },
    { image: "/catalogue/rolls-hermes-lifestyle.jpg", car: "Rolls-Royce Cullinan", colour: "Hermès Orange" },
  ],
  craft: [
    { image: "/catalogue/why-matness.jpg", label: "Why MATNESS — the detachable dual-layer system" },
    { image: "/catalogue/multilayer-material.jpg", label: "Multilayer material & international test reports" },
    { image: "/catalogue/product-highlights.jpg", label: "Product highlights — ten engineered details" },
    { image: "/catalogue/leather-selection.jpg", label: "Nappa & Luxe leather selection guide" },
    { image: "/catalogue/trunk-series.jpg", label: "Trunk Mat Series — imported top-grain leather" },
  ],
} as const;

/* --- Customisation options ----------------------------------------------- */
export const customisation = [
  { label: "Leather colours", detail: "A full palette to match or contrast your cabin." },
  { label: "Stitching colours", detail: "Contrast or tonal thread, your choice." },
  { label: "Design patterns", detail: "Quilted, diamond, hex and more." },
  { label: "Embroidery & logos", detail: "Add your initials or vehicle marque." },
] as const;

/* --- The MATNESS Difference (unique mechanism — the "turn" after PAS) ----- */
export const valueProps = [
  {
    title: "Laser-Measured Perfect Fit",
    desc: "Every set is cut to your exact make, model and year — edge-to-edge coverage with no gaps, no trimming, no compromise. This is the mechanism universal mats can't copy.",
  },
  {
    title: "An Interior Upgrade, Not Just a Mat",
    desc: "Five engineered layers — leather, memory foam, secure fastening, structural base and an anti-slip bottom — turn a floor mat into a genuine interior upgrade system.",
  },
  {
    title: "Verified Craftsmanship",
    desc: "ISO 9001:2015 quality management and OEKO-TEX® certified leather. Independently verified excellence — not marketing promises.",
  },
  {
    title: "Hand-Made to Order in 5–7 Days",
    desc: "Hand-stitched to your spec and shipped worldwide, then fitted in minutes — no tools. Malaysia & Singapore usually arrive in 5–7 working days.",
  },
] as const;

/* --- Process steps ------------------------------------------------------- */
export const processSteps = [
  {
    step: "01",
    title: "Tell us your vehicle",
    desc: "Simply share your vehicle's make, model and year via WhatsApp, and we'll confirm the perfect fit.",
  },
  {
    step: "02",
    title: "Choose your finish",
    desc: "Select your leather, colour, stitching and optional embroidery. We'll prepare your final specification and personalised quote.",
  },
  {
    step: "03",
    title: "Crafted to Order",
    desc: "Crafted and finished to your approved specification, typically ready within 5–7 working days.",
  },
  {
    step: "04",
    title: "Delivered & Ready to Install",
    desc: "Mats arrive ready to drop in. Installation takes minutes, no tools required.",
  },
] as const;

/* --- The Offer / value stack (everything included in a bespoke set) ------
 *  Real deliverables only — no invented dollar figures. Framed so the quote
 *  reads as a complete transformation rather than "a pair of mats".
 * ------------------------------------------------------------------------- */
export const offer = {
  eyebrow: "What's Included",
  title: "Every MATNESS commission is a complete interior transformation",
  sub: "Not a product off a shelf — a bespoke set built around your car and only your car. Here's everything that comes standard with every quote.",
  includes: [
    {
      item: "Laser-measured bespoke fit",
      desc: "Cut to your exact make, model and year for true edge-to-edge coverage.",
    },
    {
      item: "Premium leather options",
      desc: "Seven signature leathers — or any shade, matched to your cabin.",
    },
    {
      item: "Five-layer engineered build",
      desc: "Multi-layer construction engineered for comfort, insulation and long-term durability.",
    },
    {
      item: "Custom stitching & pattern",
      desc: "Contrast or tonal thread; quilted, diamond, hex and more — your choice.",
    },
    {
      item: "Optional embroidery & logo",
      desc: "Your initials or vehicle marque, hand-finished into the set.",
    },
    {
      item: "Anti-slip safety system",
      desc: "Hook-and-loop plus silicone base keeps everything locked away from the pedals.",
    },
    {
      item: "Delivered & drop-in fitted",
      desc: "Arrives ready to install in minutes — no tools, no trimming, no fuss.",
    },
    {
      item: "Certified, defect-backed quality",
      desc: "ISO 9001:2015 & OEKO-TEX® materials, covered by our craftsmanship guarantee.",
    },
  ],
  cta: "Get My Personalised Quote",
  // Free, truthful value-add — MATNESS already colour-matches with leather
  // swatches (see the founder shoot). Reframes the first step as a low-risk yes.
  bonus: {
    label: "Plus a free personal colour-match",
    detail:
      "Send your vehicle and we'll help you choose the perfect leather and stitching for your exact cabin — no obligation, no deposit.",
  },
  // Honest urgency from the REAL made-to-order lead time (no invented scarcity).
  urgency:
    "Every set is crafted to order in 5–7 working days. Start today and we'll begin your fitment right away — ahead of festive-season demand.",
} as const;

/* --- Risk reversal / guarantee (built from the real warranty terms) ------ */
export const guarantee = {
  eyebrow: "Our Promise to You",
  title: "The Perfect-Fit Promise",
  body: "Every MATNESS set is tailored to your vehicle's exact make, model and year. Every commission is also covered against manufacturing defects. If anything isn't right, tell us within 7 days of delivery and we'll remake or repair it, on us. Because each set is custom-made to your spec, that's how we stand behind the craft.",
  points: [
    "We'll remake it at no extra cost.",
    "Covered against manufacturing defects",
    "7-day fitment check — not right, we make it right",
  ],
  // TODO(client): confirm the fitment window (set to 7 days) and add any
  // formal craftsmanship warranty period (e.g. stitching/leather) if offered.
  signature: "Jessie Kang",
  signatureRole: "Founder, MATNESS",
} as const;

/* --- Others vs MATNESS comparison ----------------------------------------- */
export const comparison = {
  eyebrow: "Why MATNESS",
  title: "Crafted Beyond Ordinary",
  sub: "Universal mats are cut to fit nobody in particular. Here's the difference a bespoke, laser-measured set actually makes.",
  rows: [
    { others: "Universal, one-size-fits-all", matness: "Laser-measured to your exact make, model & year" },
    { others: "Thin, low-grade material", matness: "Full-grain cowhide leather, five-layer construction" },
    { others: "Basic overlocked edge", matness: "Precision dual-stitched detailing" },
    { others: "Standard, off-the-shelf look", matness: "A genuine luxury interior upgrade" },
  ],
} as const;

/* --- Real installation photo tutorial -------------------------------------
 *  Cropped from the client's own install-guide.jpg infographic
 *  (public/install-guide.jpg) — real atelier fitting photos, not stock art.
 * ------------------------------------------------------------------------- */
export const installSteps = {
  eyebrow: "How To Install",
  title: "In your cabin in minutes — no tools required",
  sub: "Designed for a simple, tool-free installation in just a few minutes.",
  front: {
    label: "Front Seats",
    steps: [
      { image: "/install-steps/front-1-move-seats.jpg", title: "Move the seats back", desc: "Slide both front seats backwards to the end of the track." },
      { image: "/install-steps/front-2-position-mat.jpg", title: "Position the mat", desc: "Take the mat to the driver or passenger side." },
      { image: "/install-steps/front-3-lay-mat.jpg", title: "Lay it on the floor", desc: "Set the mat on the floor, following the footwell's dimensions." },
      { image: "/install-steps/front-4-pin-mat.jpg", title: "Pin it in place", desc: "Pin the mat into the gap as shown to lock the fit." },
    ],
  },
  rear: {
    label: "Rear Seats",
    steps: [
      { image: "/install-steps/rear-1-move-seats.jpg", title: "Move the front seats forward", desc: "Slide the front seats forward to the end of the track for access." },
      { image: "/install-steps/rear-2-lay-mat.jpg", title: "Lay it on the floor", desc: "Set the mat on the floor, following the footwell's dimensions." },
      { image: "/install-steps/rear-3-tuck-edge.jpg", title: "Tuck the edge under", desc: "Insert the mat's edge below the front seats." },
      { image: "/install-steps/rear-4-pin-mat.jpg", title: "Pin it in place", desc: "Pin the mat into the gap as shown to lock the fit." },
    ],
  },
} as const;

/* --- Social proof — testimonials -----------------------------------------
 *  ⚠️ PLACEHOLDER CONTENT ⚠️
 *  These are illustrative examples written to demonstrate the layout. They
 *  are NOT real customer reviews. Replace every entry with genuine, verifiable
 *  testimonials (ideally with permission + real names) BEFORE going live or
 *  running ads — publishing fabricated reviews is misleading and, in many
 *  markets, unlawful. Same applies to `testimonialRating` below.
 * ------------------------------------------------------------------------- */
/**
 * ⚠️ Set to `true` ONLY after replacing the placeholder entries below with real,
 * permissioned customer reviews. Publishing fabricated reviews destroys trust
 * with discerning buyers and risks Google Ads suspension + MY CPA 1999 / SG
 * CPFTA breaches, so the Testimonials section is hidden from the live page until
 * then. (Audit P0 — do not flip without genuine, verifiable testimonials.)
 */
export const showTestimonials = false;

export const testimonials = [
  {
    quote:
      "The fit is unreal — edge to edge, like the car came with them. First thing every passenger comments on now.",
    attribution: "Bentley Continental GT · Kuala Lumpur",
  },
  {
    quote:
      "I've bought 'custom' mats before that were anything but. These actually are. The leather and stitching feel factory-fitted.",
    attribution: "Porsche Cayenne · Singapore",
  },
  {
    quote:
      "Quoted on WhatsApp in minutes, delivered in under a week, dropped straight in. Effortless from start to finish.",
    attribution: "Range Rover Sport · Johor Bahru",
  },
] as const;

/** ⚠️ PLACEHOLDER rating — replace with a real, verifiable figure or remove. */
export const testimonialRating = {
  stars: 5,
  label: "Loved by drivers worldwide",
} as const;

/* --- Certifications ------------------------------------------------------ */
export const certifications = [
  {
    name: "ISO 9001:2015",
    desc: "Certified quality-management standard across our production.",
    image: "/cert-iso.png",
  },
  {
    name: "OEKO-TEX® Standard",
    desc: "Tested for harmful substances — safe materials, inside and out.",
    image: "/cert-oeko.png",
  },
] as const;

/* --- Supported marques (brand wall = instant credibility) ---------------- */
export const brands = [
  "Aston Martin",
  "Ferrari",
  "Lamborghini",
  "Porsche",
  "Bentley",
  "Rolls-Royce",
  "Maserati",
  "McLaren",
  "Bugatti",
  "Mercedes-Benz",
  "BMW",
  "Audi",
  "Lexus",
  "Tesla",
  "Koenigsegg",
  "Land Rover",
  "Jaguar",
  "Volvo",
  "Lotus",
  "Genesis",
  "Cadillac",
  "Alfa Romeo",
  "Mini",
  "Volkswagen",
  "Toyota",
  "Honda",
  "Mazda",
  "Nissan",
  "Hyundai",
  "Kia",
] as const;

/* --- FAQ (verbatim from matness.co, lightly tightened) ------------------- */
export const faqs = [
  {
    q: "How much does a MATNESS set cost?",
    // TODO(client): add a real starting price / range to cut "blind bounce",
    // e.g. "Sets typically start from RM___ and depend on…". Keep it truthful.
    a: "Pricing depends on your vehicle, the leather edition you choose and any custom detailing — stitching, pattern or embroidery. Because every set is bespoke, we give you an exact, no-obligation quote on WhatsApp in minutes. There's no deposit to get a price.",
  },
  {
    q: "Are the mats custom-made for my car?",
    a: "Yes. Every MATNESS set is laser-measured and cut to your exact make, model and year for precise, edge-to-edge fitment — never a universal one-size mat.",
  },
  {
    q: "Are they safe around the pedals?",
    a: "Absolutely. The silicone anti-slip base and hook-and-loop fastening lock each mat in place so nothing shifts toward the pedals while you drive.",
  },
  {
    q: "What materials are used?",
    a: "A five-layer build: full-grain cowhide leather, high-density memory foam, hook-and-loop fastening, an eco-friendly XPE base and a silicone anti-slip bottom.",
  },
  {
    q: "Are the mats waterproof?",
    a: "The surface is water-resistant and wipes clean easily, protecting your cabin floor from spills, mud and daily wear.",
  },
  {
    q: "Can I customise the design?",
    a: "Yes — choose your leather edition, leather colour, stitching colour, design pattern and optional embroidery or logo.",
  },
  {
    q: "How long does production take?",
    a: "Because each set is hand-made to order, production typically takes about 5–7 working days before dispatch.",
  },
  {
    q: "Where do you deliver?",
    a: "We ship worldwide. Malaysia & Singapore orders usually arrive within 5–7 working days; international takes a little longer. Message us on WhatsApp and we'll confirm timing and shipping for your country.",
  },
  {
    q: "How do I install and clean them?",
    a: "Installation takes minutes and needs no tools — just drop them in. To clean, wipe with a damp cloth or a leather-safe cleaner; the top layer is detachable.",
  },
  {
    q: "What's your warranty and return policy?",
    a: "Every set is covered against manufacturing defects. If there's a fitment issue, contact us within 48 hours of delivery. As items are custom-made, they aren't returnable for change of mind.",
  },
  {
    q: "How do I order?",
    a: "The fastest way is WhatsApp — send us your vehicle details and we'll guide you through fitment, finish and a quote. You can also order via the website or our authorised dealers.",
  },
] as const;

/* --- Brand mission / vision (for footer + about strip) ------------------- */
export const brandStory = {
  vision:
    "To become a leading premium automotive lifestyle brand, setting the standard for refined comfort, craftsmanship and elevated driving experiences.",
  mission:
    "To craft custom-fit leather car mats with precision, quality materials and thoughtful detailing — enhancing comfort and elevating every drive.",
} as const;

/* --- Final CTA ----------------------------------------------------------- */
export const finalCta = {
  eyebrow: "Your Car Is Waiting",
  headline: "Give the Floor the Same Standard as the Drive",
  sub: "Tell us your vehicle.\n\nWe'll prepare a personalised quotation within minutes during business hours.\n\nNo obligation. No deposit required.",
  cta: "Get My Free Quote on WhatsApp",
  reassurance: "Free quote · Guaranteed fit · Made to order",
  message:
    "Hi MATNESS! I'm interested in custom leather car mats. Can you send me a quote? My vehicle is: ",
} as const;

/* ----------------------------------------------------------------------------
 *  Founding Partner Program (B2B)
 *  Source: "Matness Founding Program" catalogue supplied by the client.
 *  Copy is verbatim-faithful to that document — tier requirements and benefits
 *  are contractual, so do not paraphrase them without client sign-off.
 * ------------------------------------------------------------------------- */
export const partnerProgram = {
  eyebrow: "Founding Partner Program",
  headline: "Partner With MATNESS",
  intro:
    "MATNESS is a premium automotive interior brand specialising in bespoke dual-layer leather car mats crafted for comfort, protection and refined driving experiences.",
  intro2:
    "Our Founding Partner Program is designed to collaborate with selected automotive businesses who share the same commitment to premium customer experiences and quality-driven services.",
  cta: "Apply on WhatsApp",
  ctaMessage:
    "Hi MATNESS! I'd like to apply for the Founding Partner Program. My business is: ",

  why: {
    eyebrow: "Why Partner With MATNESS",
    title: "Premium positioning, zero stock burden",
    points: [
      "Premium bespoke automotive interior positioning",
      "Custom-made fitment with no stock burden",
      "High-quality dual-layer leather materials",
      "Suitable for premium vehicle owners",
      "Marketing and branding support",
      "Long-term dealer partnership opportunities",
    ],
  },

  tiers: {
    eyebrow: "Partnership Tiers",
    title: "Four tiers. One standard.",
    sub: "Tier placement is based on committed volume over a rolling six-month period.",
    rows: [
      {
        name: "Authorized Partner",
        requirement: "No minimum order requirement",
        benefits: ["Official dealer pricing", "Marketing materials", "Product support"],
      },
      {
        name: "Silver Partner",
        requirement: "15 sets within 6 months",
        benefits: ["Enhanced dealer pricing", "Priority production support", "Social media support"],
      },
      {
        name: "Gold Partner",
        requirement: "30 sets within 6 months",
        benefits: [
          "Premium pricing tier",
          "Lead referral priority",
          "Area protection consideration",
          "Eligibility for annual performance incentives",
        ],
      },
      {
        name: "Elite Partner",
        requirement: "50 sets within 6 months",
        benefits: [
          "Highest partnership pricing tier",
          "Strategic collaboration opportunities",
          "Premium marketing support",
          "Exclusive campaign participation",
        ],
      },
    ],
  },

  review: {
    eyebrow: "Partnership Review Policy",
    title: "Reviewed every six months",
    paragraphs: [
      "Partner status will be reviewed every 6 months based on cumulative sales performance and overall partnership contribution.",
      "Partners who are unable to maintain the required performance criteria may be adjusted to the corresponding partnership tier.",
    ],
  },

  incentives: {
    eyebrow: "Annual Performance Incentives",
    title: "Selected high-performing partners may qualify for exclusive MATNESS appreciation rewards",
    items: [
      "3D2N luxury staycation",
      "Fine dining experiences",
      "Exclusive partner appreciation events",
      "Premium MATNESS gifts",
      "Future overseas incentive campaigns",
    ],
    note: "Incentive campaigns are subject to annual arrangements by MATNESS.",
  },

  dashboard: {
    eyebrow: "Dealer Dashboard",
    title: "Your performance, always visible",
    sub: "Dealers may access a dedicated portal to view their current tier, sales performance, progress to next tier, lifetime sales and partnership benefits.",
    items: [
      "Current partnership tier",
      "Sales performance",
      "Progress to next tier",
      "Lifetime sales",
      "Partnership benefits",
    ],
    /* The portal is live at /partners/dashboard (dealer accounts, tier pricing
     * and order attribution all ship together). Set false to hide the sign-in
     * link again without removing the section. */
    live: true,
  },

  contact: {
    eyebrow: "Contact",
    name: "Jessie Kang",
    role: "Founder",
  },
} as const;
