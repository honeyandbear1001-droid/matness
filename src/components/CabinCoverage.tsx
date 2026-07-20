import Image from "next/image";
import { cabinCoverage as c } from "@/lib/site";
import SectionHeading from "./SectionHeading";
import Reveal from "./Reveal";

export default function CabinCoverage() {
  return (
    <section className="border-y border-white/[0.06] bg-card/30 section-y">
      <div className="container-px">
        <SectionHeading
          eyebrow={c.eyebrow}
          title={
            <>
              Total Cabin <span className="text-gold">Coverage</span>
            </>
          }
          sub={c.sub}
        />

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
          {/* Feature shot — full overhead coverage */}
          <Reveal>
            <figure className="relative overflow-hidden rounded-2xl border border-white/[0.06] shadow-luxe">
              <div className="relative aspect-[4/3]">
                <Image
                  src={c.feature.image}
                  alt={c.feature.alt}
                  fill
                  sizes="(min-width: 1024px) 56vw, 100vw"
                  className="object-cover"
                />
              </div>
            </figure>
          </Reveal>

          {/* Coverage points */}
          <div className="space-y-4">
            {c.points.map((point, i) => (
              <Reveal key={point} delay={i * 90}>
                <div className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/40 text-primary">
                    <svg
                      viewBox="0 0 20 20"
                      fill="currentColor"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path
                        fillRule="evenodd"
                        d="M16.704 5.29a1 1 0 010 1.42l-7.5 7.5a1 1 0 01-1.42 0l-3.5-3.5a1 1 0 011.42-1.42l2.79 2.79 6.79-6.79a1 1 0 011.42 0z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </span>
                  <p className="text-base leading-relaxed text-foreground/90">
                    {point}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Thumbnail row — coverage across finishes */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-6">
          {c.gallery.map((g, i) => (
            <Reveal key={g.image} delay={i * 70}>
              <figure className="group relative overflow-hidden rounded-xl border border-white/[0.06]">
                <div className="relative aspect-[4/3]">
                  <Image
                    src={g.image}
                    alt={g.alt}
                    fill
                    sizes="(min-width: 640px) 25vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                </div>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
