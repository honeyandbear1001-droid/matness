import Image from "next/image";
import PlayableVideo from "./PlayableVideo";
import { BG, SURFACE, TEXT, SUB, BRASS, DATUM, LINE } from "./theme";

/* "See it in action" — the installation film proves "fitted in minutes", the
 * vertical brand film sets the tone, and the infographic is the full step guide. */
export default function Showcase() {
  const mono = { fontFamily: "var(--v2-mono)" };
  const serif = { fontFamily: "var(--v2-display)" };

  return (
    <section id="install" className="px-5 py-20 sm:px-8 sm:py-28" style={{ background: "rgba(20,16,9,0.6)", backdropFilter: "blur(2px)", color: TEXT }}>
      <div className="mx-auto max-w-6xl">
        <p className="flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.3em]" style={{ ...mono, color: BRASS }}>
          <span className="h-1.5 w-1.5" style={{ background: DATUM }} />
          See It In Action
        </p>
        <h2 className="mt-4 leading-[1.04]" style={{ ...serif, fontSize: "clamp(2.2rem, 6vw, 3.8rem)" }}>
          Fitted in minutes, by hand.
        </h2>
        <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg" style={{ color: SUB }}>
          No tools, no adhesive — laser-cut to drop in and pin. Watch the full
          fitment, front and rear, on a car and on an MPV, then keep the
          step-by-step guide for the day it arrives.
        </p>

        {/* installation films: car (16:9) + MPV (9:16). On lg the columns are
         * 1 : 81/256 so both frames come out the same height. */}
        <div className="mt-9 grid gap-6 lg:grid-cols-[1fr_0.3164fr] lg:items-start">
          <PlayableVideo src="/install.mp4" poster="/install-poster.jpg" label="Installation · front &amp; rear" sizes="(min-width:1024px) 820px, 100vw" />
          <div className="mx-auto w-full max-w-[260px] lg:max-w-none">
            <PlayableVideo src="/install-mpv.mp4" poster="/install-mpv-poster.jpg" label="MPV installation" portrait sizes="260px" />
          </div>
        </div>

        {/* brand film (portrait) + full fitment guide */}
        <div className="mt-6 grid gap-6 sm:grid-cols-[260px_1fr] sm:items-start">
          <div className="mx-auto w-full max-w-[260px]">
            <PlayableVideo src="/film.mp4" poster="/film-poster.jpg" label="The MATNESS film" portrait sizes="260px" />
          </div>

          <a
            href="/install-guide.jpg"
            target="_blank"
            rel="noopener noreferrer"
            className="group block overflow-hidden rounded-2xl"
            style={{ border: `1px solid ${LINE}`, background: SURFACE }}
          >
            <div className="relative aspect-[16/10] overflow-hidden" style={{ background: BG }}>
              <Image src="/install-guide.jpg" alt="MATNESS step-by-step fitment guide — front and rear seat installation" fill sizes="(min-width:640px) 60vw, 100vw" className="object-contain" />
            </div>
            <div className="flex items-center justify-between px-5 py-4">
              <span className="text-[0.72rem] uppercase tracking-[0.18em]" style={{ ...mono, color: TEXT }}>
                Step-by-step fitment guide
              </span>
              <span className="text-[0.72rem] uppercase tracking-[0.18em]" style={{ ...mono, color: BRASS }}>
                View full →
              </span>
            </div>
          </a>
        </div>

        {/* buy-first handoff */}
        <div className="mt-10 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-sm leading-relaxed" style={{ color: SUB }}>
            Every set is laser-measured to your exact car, so it drops in clean — no trimming, no gaps.
          </p>
          <a href="#configurator" className="inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-[0.72rem] uppercase tracking-[0.16em] transition-transform hover:-translate-y-0.5" style={{ ...mono, background: TEXT, color: BG }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: DATUM }} />
            Get My Personalised Quote
          </a>
        </div>
      </div>
    </section>
  );
}
