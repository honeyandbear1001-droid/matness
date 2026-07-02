import Image from "next/image";
import { finalCta, site } from "@/lib/site";
import WhatsAppButton from "./WhatsAppButton";
import Reveal from "./Reveal";

export default function FinalCTA() {
  const tel = site.phoneDisplay.replace(/\s/g, "");
  return (
    <section id="quote" className="relative isolate overflow-hidden section-y">
      <div className="absolute inset-0 -z-10">
        <Image
          src="/cabin/cabin-01.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-background/90" />
        <div className="absolute inset-0 bg-gradient-radial-gold" />
      </div>

      <div className="container-px text-center">
        <Reveal>
          <p className="eyebrow justify-center">{finalCta.eyebrow}</p>
          <h2 className="mx-auto mt-5 max-w-3xl text-balance text-[2rem] font-bold leading-[1.08] sm:text-4xl lg:text-[3.25rem]">
            {finalCta.headline}
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-foreground/80">
            {finalCta.sub}
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <WhatsAppButton
              location="final-cta"
              message={finalCta.message}
              className="!px-9 !py-5 !text-lg"
            >
              {finalCta.cta}
            </WhatsAppButton>
            {/* tel: fallback for callers / desktop visitors who avoid WhatsApp Web */}
            <a href={`tel:${tel}`} className="btn-outline" data-cta="final-cta-call">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              Call {site.phoneDisplay}
            </a>
          </div>
          <p className="mt-6 text-sm uppercase tracking-[0.18em] text-foreground/75">
            {finalCta.reassurance}
          </p>
        </Reveal>
      </div>
    </section>
  );
}
