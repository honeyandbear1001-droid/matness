import Image from "next/image";
import { site, brandStory, brands } from "@/lib/site";
import WhatsAppButton from "./WhatsAppButton";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="container-px py-14">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1.2fr]">
          {/* Brand */}
          <div>
            <Image src="/logo.png" alt="MATNESS" width={160} height={58} className="h-8 w-auto" />
            <p className="mt-2 text-sm font-medium uppercase tracking-[0.2em] text-primary">
              {site.tagline}
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {brandStory.vision}
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              Serving {site.regions.join(" & ")} · International by inquiry
            </p>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Explore
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li><a href="#finishes" className="transition-colors hover:text-foreground">Colour Range</a></li>
              <li><a href="#lookbook" className="transition-colors hover:text-foreground">Lookbook</a></li>
              <li><a href="#craftsmanship" className="transition-colors hover:text-foreground">Craftsmanship</a></li>
              <li><a href="#founder" className="transition-colors hover:text-foreground">Our Founder</a></li>
              <li><a href="#faq" className="transition-colors hover:text-foreground">FAQ</a></li>
            </ul>
          </div>

          {/* Contact / CTA */}
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Get in Touch
            </h3>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>
                <a href={`tel:${site.phoneDisplay.replace(/\s/g, "")}`} className="transition-colors hover:text-foreground">
                  {site.phoneDisplay}
                </a>
              </li>
              {site.emailReachable && (
                <li>
                  <a href={`mailto:${site.email}`} className="transition-colors hover:text-foreground">
                    {site.email}
                  </a>
                </li>
              )}
              <li className="flex gap-4 pt-1">
                <a href={site.socials.instagram.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground">
                  Instagram
                </a>
                <a href={site.socials.facebook.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-foreground">
                  Facebook
                </a>
              </li>
            </ul>
            <div className="mt-5">
              <WhatsAppButton location="footer" className="!px-5 !py-3 !text-sm">
                Message MATNESS
              </WhatsAppButton>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-8">
          <p className="text-xs leading-relaxed text-muted-foreground/70">
            Compatible with {brands.slice(0, 12).join(", ")} and more. Vehicle
            marques and logos are shown for fitment reference only; MATNESS is not
            affiliated with or endorsed by these manufacturers.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            © {site.name}. All rights reserved. · {site.productLine} · {site.tagline}.
          </p>
        </div>
      </div>
    </footer>
  );
}
