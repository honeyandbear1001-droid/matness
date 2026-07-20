"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { hero } from "@/lib/site";
import WhatsAppButton from "./WhatsAppButton";
import Cart from "./Cart";

const navLinks = [
  { href: "/#finishes", label: "Finishes" },
  { href: "/#lookbook", label: "Lookbook" },
  { href: "/build", label: "Build & Buy" },
  { href: "/#founder", label: "Founder" },
  { href: "/#faq", label: "FAQ" },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  // Only the homepage opens on the light cream hero; elsewhere the hero is dark.
  const overLightHero = pathname === "/" && !scrolled;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-border bg-background/85 backdrop-blur-md"
          : "border-b border-transparent"
      }`}
    >
      <div className="container-px flex h-16 items-center justify-between sm:h-20">
        <a href="#top" className="flex items-center gap-2" aria-label="MATNESS home">
          <Image
            src="/logo.png"
            alt="MATNESS"
            width={150}
            height={54}
            priority
            className={`h-7 w-auto transition-[filter] duration-300 sm:h-8 ${
              overLightHero ? "[filter:brightness(0)_opacity(0.82)]" : ""
            }`}
          />
        </a>

        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`text-sm font-medium transition-colors ${
                overLightHero
                  ? "text-stone-700 hover:text-stone-950"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <a
            href="/account/orders"
            aria-label="My account"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
              overLightHero ? "border-stone-300 text-stone-700" : "border-border text-muted-foreground"
            }`}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true">
              <circle cx="12" cy="8" r="3.5" />
              <path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6" />
            </svg>
          </a>
          <Cart />
          <WhatsAppButton
            location="header"
            message={hero.quoteMessage}
            className="!px-4 !py-2.5 !text-sm"
          >
            <span className="hidden sm:inline">Get a Quote</span>
            <span className="sm:hidden">Quote</span>
          </WhatsAppButton>
        </div>
      </div>
    </header>
  );
}
