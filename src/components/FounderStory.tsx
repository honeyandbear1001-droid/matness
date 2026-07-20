import Image from "next/image";
import { founder } from "@/lib/site";
import Reveal from "./Reveal";

export default function FounderStory() {
  return (
    <section
      id="founder"
      className="theme-light surface-cream section-y border-y border-foreground/10"
    >
      <div className="container-px">
        <div className="grid items-center gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          {/* Portrait */}
          <Reveal>
            <figure className="relative mx-auto max-w-sm lg:max-w-none">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem] ring-1 ring-foreground/10 shadow-[0_40px_90px_-45px_hsl(28_30%_25%_/_0.5)]">
                <Image
                  src={founder.portrait}
                  alt={founder.portraitAlt}
                  fill
                  sizes="(min-width: 1024px) 38vw, 90vw"
                  className="object-cover object-top"
                />
              </div>
              {/* small accent portrait, overlapping */}
              <div className="absolute -bottom-6 -right-4 hidden h-40 w-32 overflow-hidden rounded-2xl ring-4 ring-[hsl(34_30%_93%)] shadow-xl sm:block lg:-right-6 lg:h-48 lg:w-36">
                <Image
                  src={founder.accentImage}
                  alt={founder.accentImageAlt}
                  fill
                  sizes="160px"
                  className="object-cover object-top"
                />
              </div>
            </figure>
          </Reveal>

          {/* Story */}
          <div>
            <Reveal>
              <p className="eyebrow">{founder.eyebrow}</p>
              <h2 className="mt-5 font-serif text-[2rem] font-semibold leading-tight sm:text-4xl lg:text-[2.9rem]">
                {founder.name}
              </h2>
              <p className="mt-1 text-sm font-semibold uppercase tracking-[0.2em] text-primary">
                {founder.role}
              </p>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {founder.bio}
              </p>
            </Reveal>

            <Reveal delay={120}>
              <blockquote className="relative mt-8 max-w-xl border-l-2 border-primary/50 pl-6">
                <span
                  aria-hidden="true"
                  className="absolute -left-1 -top-5 font-serif text-5xl leading-none text-primary/40"
                >
                  &ldquo;
                </span>
                <p className="font-serif text-xl italic leading-snug text-foreground/85 sm:text-2xl">
                  {founder.quote}
                </p>
                <footer className="mt-4 font-serif text-lg italic text-foreground/70">
                  — {founder.name}
                </footer>
              </blockquote>
            </Reveal>
          </div>
        </div>

        {/* Trust points row */}
        <div className="mt-16 grid gap-px overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/10 sm:grid-cols-2 lg:grid-cols-4">
          {founder.trustPoints.map((t, i) => (
            <Reveal
              key={t.label}
              delay={i * 70}
              className="bg-[hsl(36_32%_97%)] p-6"
            >
              <div className="flex items-center gap-2.5">
                <svg
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-5 w-5 shrink-0 text-primary"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 1.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17zm3.7 6.8a1 1 0 00-1.4-1.42L9 10.18 7.7 8.88a1 1 0 10-1.4 1.42l2 2a1 1 0 001.4 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <h3 className="text-sm font-semibold uppercase tracking-wide">
                  {t.label}
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t.detail}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
