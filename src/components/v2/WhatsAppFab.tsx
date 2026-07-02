"use client";

import { useEffect, useState } from "react";
import { WHATSAPP_NUMBER } from "@/lib/site";
import { trackWhatsAppClick } from "@/lib/analytics";

/* Floating WhatsApp button — the one sanctioned "loud" element (recognisable
 * green) since WhatsApp is the core conversion rail. Appears after the hero and
 * sits ABOVE the mobile bottom bars (StickyActionBar / configurator buy bar) so
 * nothing stacks; on desktop it rests in the corner. */
export default function WhatsAppFab() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > window.innerHeight * 0.6);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
    "Hi MATNESS! I'd like a quote for custom leather mats. My vehicle is: "
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackWhatsAppClick("floating")}
      aria-label="Chat with MATNESS on WhatsApp"
      className={`group fixed right-4 z-[60] flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300 lg:right-6 lg:bottom-6 ${
        shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      }`}
      style={{
        bottom: "calc(5.25rem + env(safe-area-inset-bottom))",
        background: "#25D366",
        boxShadow: "0 12px 32px -8px rgba(0,0,0,.55), 0 0 0 1px rgba(255,255,255,.12)",
      }}
    >
      <svg viewBox="0 0 24 24" width="28" height="28" fill="#fff" aria-hidden className="transition-transform duration-200 group-hover:scale-110">
        <path d="M19.05 4.91A9.82 9.82 0 0 0 12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38a9.9 9.9 0 0 0 4.79 1.22h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.91-7.02ZM12.05 20.1h-.01a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3.11.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.36c0-4.54 3.7-8.23 8.24-8.23a8.18 8.18 0 0 1 8.22 8.24c0 4.54-3.69 8.23-8.23 8.23Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.01-.38.11-.51.11-.11.25-.29.37-.43.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.14-1.18-.06-.11-.22-.17-.47-.29Z" />
      </svg>
    </a>
  );
}
