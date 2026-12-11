"use client";

import { FormEvent, useRef, useState } from "react";
import gsap from "gsap";
import { Heart, Sparkles } from "lucide-react";
import { isValidSecretCode, sendTelegramNotification } from "@/lib/memories";

interface LockScreenProps {
  onUnlock: () => void;
}

export function LockScreen({ onUnlock }: LockScreenProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (unlocking) return;

    if (!isValidSecretCode(code)) {
      setError("Ce n'est pas encore la bonne date... essaie encore.");
      if (cardRef.current) {
        gsap.fromTo(
          cardRef.current,
          { x: -10 },
          {
            x: 0,
            duration: 0.45,
            ease: "elastic.out(1, 0.3)",
            clearProps: "x",
          }
        );
      }
      return;
    }

    setError(null);
    setUnlocking(true);

    void sendTelegramNotification(
      "Marie-Claude a déverrouillé le site et commencé le parcours."
    );

    onUnlock();

    if (overlayRef.current && cardRef.current) {
      const tl = gsap.timeline();
      tl.to(cardRef.current, {
        y: -26,
        scale: 0.95,
        opacity: 0,
        duration: 0.7,
        ease: "power3.in",
      }).to(
        overlayRef.current,
        {
          opacity: 0,
          backdropFilter: "blur(0px)",
          duration: 1.15,
          ease: "power2.out",
          onComplete: () => {
            if (overlayRef.current) {
              overlayRef.current.style.display = "none";
            }
          },
        },
        "-=0.4"
      );
    }
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#090412]/35 backdrop-blur-[9px]"
    >
      <div
        ref={cardRef}
        className="glass-luxury relative w-full max-w-[420px] rounded-[28px] p-2.5"
      >
        {/* Inner Haute-Couture Hairline Gold Frame */}
        <div className="relative rounded-[22px] border border-[#e8c488]/20 px-7 py-9 sm:px-9 sm:py-11 text-center">
          {/* Top Monogram Emblem */}
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full border border-[#e8c488]/40 bg-gradient-to-b from-[#e8c488]/15 to-rose-400/10 shadow-[0_0_28px_rgba(232,196,136,0.2)]">
            <Heart className="h-5 w-5 text-[#f4c2c2] fill-[#f4c2c2]/30" />
          </div>

          <p className="text-[10px] uppercase tracking-[0.34em] text-[#e8c488]/80 mb-2">
            Une nuit sous les étoiles
          </p>

          <h1 className="font-serif-romantic italic text-4xl sm:text-[44px] font-medium tracking-tight text-[#fbf5ec] leading-none mb-3">
            Pour Marie-Claude
          </h1>

          <div className="gold-hairline mx-auto my-5 h-px w-28 opacity-75" />

          <p className="text-[13px] font-light text-[#f3e4dc]/75 leading-relaxed mb-7">
            Entre notre code secret pour ouvrir les portes du jardin et suivre
            le chemin de nos souvenirs.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="JJ / MM / AA"
                aria-label="Code secret"
                className="w-full rounded-xl bg-[#090412]/65 border border-[#e8c488]/25 py-3.5 px-4 text-center font-serif-romantic text-2xl tracking-[0.26em] text-[#fbf5ec] placeholder:text-[#e8c488]/30 placeholder:text-base placeholder:tracking-[0.28em] focus:border-[#e8c488]/75 focus:outline-none focus:ring-2 focus:ring-[#e8c488]/15 transition"
              />
            </div>

            <p className="text-xs font-light text-[#e8c488]/85 italic flex items-center justify-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-[#e8c488]" />
              Indice : la date de notre début de relation
            </p>

            {error && (
              <p className="text-xs text-rose-200/95 bg-rose-500/12 border border-rose-300/25 rounded-xl py-2 px-3">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={unlocking}
              className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-[#d9ad6f] via-[#f2d3a3] to-[#d9ad6f] py-3.5 px-6 text-xs uppercase tracking-[0.24em] font-semibold text-[#180d1e] shadow-[0_12px_34px_rgba(232,196,136,0.28)] hover:brightness-105 active:scale-[0.98] transition disabled:opacity-60"
            >
              {unlocking ? "Ouverture du jardin..." : "Entrer dans le jardin"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
