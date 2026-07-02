import { heroFeatures } from "@/lib/site";
import Reveal from "./Reveal";

/* Minimal gold line-icons, one per feature — drawn to match the brand mark. */
const icons = [
  // Premium quality — faceted gem
  <path
    key="gem"
    d="M6 4h12l3 5-9 11L3 9l3-5zM3 9h18M9 4l3 16M15 4l-3 16M8.5 9.5 12 4l3.5 5.5"
  />,
  // Precision craftsmanship — needle & thread
  <path key="stitch" d="M4 20 20 4M14 4h6v6M7 12l2 2m-4 1 2 2" />,
  // Enhanced comfort — cushioned seat
  <path
    key="seat"
    d="M5 11V7a3 3 0 0 1 3-3h4a3 3 0 0 1 3 3v4m4 0a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h14M7 20v1m10-1v1"
  />,
];

export default function FeatureBar() {
  return (
    <section className="border-b border-white/[0.06] bg-card/40" aria-label="Why MATNESS">
      <h2 className="sr-only">Why MATNESS</h2>
      <div className="container-px">
        <div className="grid divide-y divide-white/[0.06] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {heroFeatures.map((f, i) => (
            <Reveal
              key={f.title}
              delay={i * 90}
              className="flex items-start gap-4 py-8 sm:px-7 sm:py-10"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/40 text-primary">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  {icons[i]}
                </svg>
              </span>
              <div>
                <h3 className="text-base font-semibold tracking-tight">
                  {f.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {f.desc}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
