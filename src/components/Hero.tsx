import Image from "next/image";
import { hero, founder, site, trustPoints } from "@/lib/site";
import WhatsAppButton from "./WhatsAppButton";

export default function Hero() {
  return (
    <section
      id="top"
      className="theme-light surface-cream relative isolate overflow-hidden"
    >
      {/* soft champagne glow anchored behind the portrait */}
      <div
        className="pointer-events-none absolute -right-32 top-0 -z-10 h-[60rem] w-[60rem] rounded-full opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, hsl(38 60% 70% / 0.45), transparent 65%)",
        }}
        aria-hidden="true"
      />

      <div className="container-px grid min-h-[100svh] items-center gap-8 pb-14 pt-24 sm:pt-28 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-28">
        {/* ---- Copy ---- */}
        <div className="order-2 max-w-2xl animate-fade-in lg:order-1 lg:py-10">
          <p className="eyebrow">{hero.eyebrow}</p>

          <h1 className="mt-5 text-balance font-serif text-[2.5rem] font-semibold leading-[1.05] tracking-tightest sm:text-[3.4rem] lg:text-[4.1rem]">
            {hero.headlineBefore}{" "}
            <span className="text-gold">{hero.headlineAccent}</span>
            {hero.headlineAfter ? ` ${hero.headlineAfter}` : ""}
          </h1>

          <p className="mt-5 max-w-xl font-serif text-lg italic leading-snug text-foreground/70 sm:text-xl">
            {hero.promise}
          </p>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {hero.sub}
          </p>

          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
            <WhatsAppButton location="hero" message={hero.quoteMessage}>
              {hero.primaryCta}
            </WhatsAppButton>
            {/* secondary path demoted to a quiet link so the gold CTA is the one action */}
            <a
              href="#finishes"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold text-foreground/70 transition-colors hover:text-foreground"
            >
              {hero.secondaryCta}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">
                →
              </span>
            </a>
          </div>

          <ul className="mt-9 flex flex-wrap gap-x-7 gap-y-2.5">
            {trustPoints.slice(0, 3).map((point) => (
              <li
                key={point}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-4 w-4 text-primary"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 5.29a1 1 0 010 1.42l-7.5 7.5a1 1 0 01-1.42 0l-3.5-3.5a1 1 0 011.42-1.42l2.79 2.79 6.79-6.79a1 1 0 011.42 0z"
                    clipRule="evenodd"
                  />
                </svg>
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* ---- Founder portrait — her face leads the page (mobile: compact, on top) ---- */}
        <div className="order-1 mx-auto w-full max-w-md lg:order-2 lg:max-w-none">
          <figure className="relative overflow-hidden rounded-[1.75rem] ring-1 ring-foreground/10 shadow-[0_40px_90px_-40px_hsl(28_30%_25%_/_0.45)]">
            <div className="relative aspect-[16/11] sm:aspect-[3/2] lg:aspect-[4/5]">
              <Image
                src={founder.heroImage}
                alt={founder.heroImageAlt}
                fill
                priority
                sizes="(min-width: 1024px) 42vw, 100vw"
                className="object-cover object-top"
              />
            </div>
            {/* name chip ties the face to the brand instantly */}
            <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/70 via-black/20 to-transparent p-5 pt-10">
              <div>
                <p className="font-serif text-lg font-semibold text-white">
                  {founder.name}
                </p>
                <p className="text-xs uppercase tracking-[0.2em] text-white">
                  {founder.role}
                </p>
              </div>
              <span className="rounded-full bg-black/40 px-3 py-1 text-[0.7rem] font-medium uppercase tracking-[0.18em] text-white ring-1 ring-white/25 backdrop-blur-sm">
                {site.tagline}
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
