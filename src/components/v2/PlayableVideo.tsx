"use client";

import { useState } from "react";
import Image from "next/image";

/* Poster image + play button → swaps to a real <video> on tap. Keeps the heavy
 * mp4 off first load (poster only) and plays with sound on demand. */
export default function PlayableVideo({
  src,
  poster,
  label,
  portrait = false,
  sizes = "100vw",
}: {
  src: string;
  poster: string;
  label?: string;
  portrait?: boolean;
  sizes?: string;
}) {
  const [play, setPlay] = useState(false);
  const mono = { fontFamily: "var(--v2-mono)" };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl ${portrait ? "aspect-[9/16]" : "aspect-video"}`}
      style={{ background: "#000", boxShadow: "0 40px 90px -50px #000" }}
    >
      {play ? (
        <video src={src} poster={poster} controls autoPlay playsInline className="h-full w-full object-cover" />
      ) : (
        <button type="button" onClick={() => setPlay(true)} aria-label={`Play ${label || "video"}`} className="group absolute inset-0 h-full w-full">
          <Image src={poster} alt={label || "MATNESS video"} fill sizes={sizes} className="object-cover" />
          <span className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(20,16,9,0.1), rgba(20,16,9,0.35))" }} />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full shadow-lg transition-transform duration-200 group-hover:scale-110" style={{ background: "rgba(255,255,255,0.94)" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="#141009" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </span>
          </span>
          {label && (
            <span className="absolute bottom-3 left-3 px-2 py-1 text-[0.58rem] uppercase tracking-[0.18em]" style={{ ...mono, background: "rgba(20,16,9,0.8)", color: "#EFE7D8", border: "1px solid rgba(255,255,255,.15)" }}>
              {label}
            </span>
          )}
        </button>
      )}
    </div>
  );
}
