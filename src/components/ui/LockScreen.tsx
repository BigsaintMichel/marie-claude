"use client";

import { FormEvent, useRef, useState } from "react";
import gsap from "gsap";
import { Heart, Lock, Sparkles } from "lucide-react";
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
      setError("Ce n'est pas tout à fait la bonne date... essaie encore.");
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

    // Send Telegram notification immediately upon unlock
    void sendTelegramNotification(
      "Marie-Claude a déverrouillé le site et commencé le parcours."
    );

    // Trigger camera dive immediately as blur dissolves
    onUnlock();

    if (overlayRef.current && cardRef.current) {
      const tl = gsap.timeline();
      tl.to(cardRef.current, {
        y: -22,
        scale: 0.94,
        opacity: 0,
        duration: 0.65,
        ease: "power2.in",
      }).to(
        overlayRef.current,
        {
          opacity: 0,
          backdropFilter: "blur(0px)",
          duration: 1.05,
          ease: "power2.out",
          onComplete: () => {
            if (overlayRef.current) {
              overlayRef.current.style.display = "none";
            }
          },
        },
        "-=0.35"
      );
    }
  };

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-[#100820]/45 backdrop-blur-md"
    >
      <div
        ref={cardRef}
        className="glass-romantic relative w-full max-w-md rounded-3xl p-7 sm:p-9 text-center"
      >
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-rose-400/25 to-amber-300/25 border border-amber-200/35 shadow-[0_0_30px_rgba(251,191,36,0.22)]">
          <Heart className="h-6 w-6 text-rose-300 fill-rose-300/40" />
        </div>

        <p className="text-xs uppercase tracking-[0.26em] text-amber-200/75 mb-2">
          Une parenthèse sous les étoiles
        </p>

        <h1 className="font-serif-romantic text-3xl sm:text-4xl font-semibold text-amber-50 mb-3">
          Pour Marie-Claude
        </h1>

        <p className="text-sm text-rose-100/75 leading-relaxed mb-7">
          Entre notre code secret pour illuminer le chemin et découvrir ce que
          j&apos;ai préparé pour toi.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-amber-200/60" />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              value={code}
              onChange={(e) => {
                setCode(e.target.value);
                if (error) setError(null);
              }}
              placeholder="JJ/MM/AA"
              aria-label="Code secret"
              className="w-full rounded-2xl bg-[#0e081c]/75 border border-amber-200/25 py-3.5 pl-11 pr-4 text-center text-lg tracking-[0.22em] text-amber-50 placeholder:text-rose-200/35 focus:border-amber-300/70 focus:outline-none focus:ring-2 focus:ring-amber-300/20 transition"
            />
          </div>

          <p className="text-xs text-amber-200/80 italic flex items-center justify-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Indice : la date de nos 3 mois
          </p>

          {error && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/25 rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={unlocking}
            className="w-full cursor-pointer rounded-2xl bg-gradient-to-r from-amber-400 via-rose-300 to-amber-300 py-3.5 px-6 text-sm font-semibold tracking-wide text-[#1c1028] shadow-[0_10px_30px_rgba(248,195,126,0.3)] hover:brightness-105 active:scale-[0.98] transition disabled:opacity-60"
          >
            {unlocking ? "Ouverture du chemin..." : "Déverrouiller le parcours"}
          </button>
        </form>
      </div>
    </div>
  );
}
