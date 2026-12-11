"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Heart, Sparkles, Star, X } from "lucide-react";
import { MemoryStep, sendTelegramNotification } from "@/lib/memories";
import { FireworksFinale } from "./FireworksFinale";

interface MemoryModalProps {
  step: MemoryStep;
  mediaFiles: string[];
  onClose: () => void;
}

type FinalChoice = "none" | "yes" | "no";

interface CelebrationParticle {
  id: number;
  left: number;
  delay: number;
  duration: number;
  size: number;
  isStar: boolean;
}

export function MemoryModal({ step, mediaFiles, onClose }: MemoryModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const buttonArenaRef = useRef<HTMLDivElement>(null);
  const noButtonRef = useRef<HTMLButtonElement>(null);

  const [typedText, setTypedText] = useState("");
  const [typingDone, setTypingDone] = useState(!step.handwrittenText);
  const [noAttempts, setNoAttempts] = useState(0);
  const [finalChoice, setFinalChoice] = useState<FinalChoice>("none");
  const [showFireworks, setShowFireworks] = useState(false);

  const celebrationParticles = useMemo<CelebrationParticle[]>(() => {
    return Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: ((i * 37) % 94) + 3,
      delay: (i % 7) * 0.2,
      duration: 2.8 + (i % 5) * 0.55,
      size: 16 + (i % 4) * 7,
      isStar: i % 3 === 0,
    }));
  }, []);

  useEffect(() => {
    if (backdropRef.current) {
      gsap.fromTo(
        backdropRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: "power2.out" }
      );
    }
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { y: 26, scale: 0.96, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: "power3.out" }
      );
    }
  }, [step.id]);

  useEffect(() => {
    if (!step.handwrittenText) {
      setTypedText("");
      setTypingDone(true);
      return;
    }

    const fullText = step.handwrittenText;
    setTypedText("");
    setTypingDone(false);

    const proxy = { count: 0 };
    const tween = gsap.to(proxy, {
      count: fullText.length,
      duration: 7.2,
      delay: 0.55,
      ease: "none",
      onUpdate: () => {
        setTypedText(fullText.slice(0, Math.floor(proxy.count)));
      },
      onComplete: () => {
        setTypedText(fullText);
        setTypingDone(true);
      },
    });

    return () => {
      tween.kill();
    };
  }, [step.handwrittenText]);

  const handleClose = () => {
    if (cardRef.current && backdropRef.current) {
      gsap.to(cardRef.current, {
        y: 16,
        scale: 0.96,
        opacity: 0,
        duration: 0.22,
        ease: "power2.in",
      });
      gsap.to(backdropRef.current, {
        opacity: 0,
        duration: 0.22,
        ease: "power2.in",
        onComplete: onClose,
      });
    } else {
      onClose();
    }
  };

  const handleAccept = () => {
    if (finalChoice !== "none") return;
    setFinalChoice("yes");
    setShowFireworks(true);
    void sendTelegramNotification(
      "OUI ! Marie-Claude a cliqué sur : J'accepte de revenir !"
    );
  };

  const handleNoClick = () => {
    if (finalChoice !== "none") return;

    if (noAttempts < 3) {
      const nextAttempt = noAttempts + 1;
      setNoAttempts(nextAttempt);

      void sendTelegramNotification(
        `Elle a essayé d'appuyer sur Non (tentative ${nextAttempt}/3)`
      );

      if (buttonArenaRef.current && noButtonRef.current) {
        const arena = buttonArenaRef.current.getBoundingClientRect();
        const btn = noButtonRef.current.getBoundingClientRect();
        const maxX = Math.max(24, (arena.width - btn.width) / 2 - 12);
        const maxY = Math.max(18, (arena.height - btn.height) / 2 - 8);

        const dirX = nextAttempt % 2 === 1 ? -1 : 1;
        const targetX = dirX * (maxX * (0.55 + Math.random() * 0.42));
        const targetY = (Math.random() * 2 - 1) * maxY;

        gsap.to(noButtonRef.current, {
          x: targetX,
          y: targetY,
          duration: 0.36,
          ease: "back.out(1.7)",
        });
      }
      return;
    }

    setFinalChoice("no");
    void sendTelegramNotification("Elle a cliqué sur Non");
  };

  const getMedia = (index: number): string | undefined => mediaFiles[index];

  return (
    <div
      ref={backdropRef}
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#070310]/72 backdrop-blur-md"
    >
      {/* Fullscreen Fireworks Finale Overlay */}
      {showFireworks && (
        <FireworksFinale onClose={() => setShowFireworks(false)} />
      )}

      {/* Hearts & Stars Celebration Overlay */}
      {finalChoice === "yes" && (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
          {celebrationParticles.map((p) => (
            <div
              key={p.id}
              style={{
                left: `${p.left}%`,
                bottom: "-40px",
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
              }}
              className="animate-float-heart absolute"
            >
              {p.isStar ? (
                <Star
                  style={{ width: p.size, height: p.size }}
                  className="text-[#f2d3a3] fill-[#f2d3a3]/85 drop-shadow-[0_0_12px_rgba(242,211,163,0.85)]"
                />
              ) : (
                <Heart
                  style={{ width: p.size, height: p.size }}
                  className="text-rose-300 fill-rose-400/85 drop-shadow-[0_0_12px_rgba(251,113,133,0.85)]"
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="glass-luxury relative w-full max-w-2xl rounded-[28px] p-2 sm:p-2.5"
      >
        <div className="custom-scrollbar relative max-h-[86vh] overflow-y-auto rounded-[22px] border border-[#e8c488]/20 px-5 py-6 sm:px-9 sm:py-8 text-[#faf2e8]">
          {/* Close Button */}
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer le souvenir"
            className="cursor-pointer absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.04] border border-[#e8c488]/25 text-[#e8c488]/80 hover:bg-white/10 hover:text-[#faf2e8] transition"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Editorial Header */}
          <div className="mb-5 pr-10">
            <p className="text-[10px] uppercase tracking-[0.3em] text-[#e8c488]/80 mb-1.5 flex items-center gap-1.5">
              <Sparkles className="h-3 w-3" />
              {step.label} · {step.subtitle}
            </p>
            <h2 className="font-serif-romantic italic text-3xl sm:text-4xl font-medium text-[#fbf5ec]">
              {step.title}
            </h2>
            <div className="gold-hairline mt-4 h-px w-24 opacity-60" />
          </div>

          {/* Media Layouts */}
          {step.layout === "text-only" && (
            <div className="my-5 flex items-center justify-center gap-4">
              <span className="h-px w-20 bg-gradient-to-r from-transparent to-[#e8c488]/60" />
              <Heart className="h-5 w-5 text-[#f4b3c2] fill-[#f4b3c2]/30" />
              <span className="h-px w-20 bg-gradient-to-l from-transparent to-[#e8c488]/60" />
            </div>
          )}

          {step.layout === "screenshot" && (
            <div className="mb-6 flex justify-center">
              <div className="overflow-hidden rounded-2xl border border-[#e8c488]/35 bg-[#090412] p-1.5 shadow-[0_18px_48px_rgba(0,0,0,0.6)] max-w-xs w-full">
                {getMedia(step.mediaIndices[0]) && (
                  <img
                    src={getMedia(step.mediaIndices[0])}
                    alt="Le jour où tu as dit oui"
                    className="w-full h-auto max-h-[48vh] rounded-xl object-contain"
                  />
                )}
              </div>
            </div>
          )}

          {step.layout === "photo-video" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              <div className="overflow-hidden rounded-2xl border border-[#e8c488]/28 bg-[#090412]/80 p-1.5 aspect-[4/5]">
                {getMedia(step.mediaIndices[0]) && (
                  <img
                    src={getMedia(step.mediaIndices[0])}
                    alt="Notre cadeau des 1 mois"
                    className="h-full w-full rounded-xl object-cover"
                  />
                )}
              </div>
              <div className="overflow-hidden rounded-2xl border border-[#e8c488]/28 bg-[#090412]/90 p-1.5 aspect-[4/5] flex items-center justify-center">
                {getMedia(step.mediaIndices[1]) && (
                  <video
                    src={getMedia(step.mediaIndices[1])}
                    controls
                    playsInline
                    preload="metadata"
                    className="h-full w-full rounded-xl object-cover"
                  />
                )}
              </div>
            </div>
          )}

          {step.layout === "single-photo" && (
            <div className="mb-6 flex justify-center">
              <div className="overflow-hidden rounded-2xl border border-[#e8c488]/32 bg-[#090412]/80 p-1.5 shadow-[0_18px_48px_rgba(0,0,0,0.55)] max-w-sm w-full">
                {getMedia(step.mediaIndices[0]) && (
                  <img
                    src={getMedia(step.mediaIndices[0])}
                    alt={step.title}
                    className="w-full max-h-[48vh] rounded-xl object-cover"
                  />
                )}
              </div>
            </div>
          )}

          {step.layout === "final" && (
            <div className="mb-6 flex justify-center">
              <div className="overflow-hidden rounded-2xl border border-[#e8c488]/45 bg-[#090412]/80 p-1.5 shadow-[0_0_45px_rgba(232,196,136,0.22)] max-w-md w-full">
                {getMedia(step.mediaIndices[0]) && (
                  <img
                    src={getMedia(step.mediaIndices[0])}
                    alt="Ton sourire"
                    className="w-full max-h-[38vh] rounded-xl object-cover"
                  />
                )}
              </div>
            </div>
          )}

          {/* Poetic Narrative Text */}
          <p
            className={`text-[15px] sm:text-[17px] font-light leading-relaxed text-[#f7eae2]/90 ${
              step.layout === "text-only"
                ? "text-center py-4 font-serif-romantic italic text-xl sm:text-2xl text-[#fbf5ec]"
                : ""
            }`}
          >
            {step.text}
          </p>

          {/* Handwritten GSAP Letter & Final Choice (Step 5) */}
          {step.layout === "final" && step.handwrittenText && (
            <div className="mt-6 pt-6 border-t border-[#e8c488]/20">
              <p className="font-handwriting text-2xl sm:text-[29px] leading-snug text-[#f4d7a4] min-h-[115px]">
                {typedText}
                {!typingDone && (
                  <span className="inline-block w-0.5 h-6 ml-1 bg-[#e8c488] align-middle animate-pulse" />
                )}
              </p>

              {finalChoice === "yes" && (
                <div className="mt-6 rounded-2xl bg-gradient-to-r from-emerald-500/18 via-[#e8c488]/20 to-rose-400/18 border border-[#e8c488]/50 p-6 text-center shadow-[0_0_36px_rgba(232,196,136,0.24)]">
                  <div className="flex items-center justify-center gap-2 mb-2.5">
                    <Heart className="h-5 w-5 text-rose-300 fill-rose-300" />
                    <Sparkles className="h-5 w-5 text-[#f2d3a3]" />
                    <Heart className="h-5 w-5 text-rose-300 fill-rose-300" />
                  </div>
                  <p className="font-serif-romantic italic text-2xl sm:text-3xl text-[#fbf5ec]">
                    T&apos;avais pas le choix de toute façon, t&apos;es déjà ma
                    femme !
                  </p>
                  <p className="mt-3 text-sm sm:text-base text-[#f4d7a4]/95">
                    Marie Claude je t&apos;aime t&apos;es ma reine t&apos;es mon
                    soldat. Bisou 🦀
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowFireworks(true)}
                    className="mt-4 cursor-pointer rounded-full bg-[#e8c488]/18 border border-[#e8c488]/40 px-4 py-1.5 text-xs uppercase tracking-[0.18em] text-[#f4d7a4] hover:bg-[#e8c488]/28 transition"
                  >
                    Revoir le feu d&apos;artifice
                  </button>
                </div>
              )}

              {finalChoice === "no" && (
                <div className="mt-6 rounded-2xl bg-white/[0.04] border border-[#e8c488]/20 p-5 text-center">
                  <p className="text-base sm:text-lg font-light text-[#f3e4dc]/90">
                    J&apos;ai bien reçu ta réponse. Prends le temps qu&apos;il te
                    faut.
                  </p>
                </div>
              )}

              {finalChoice === "none" && (
                <div
                  ref={buttonArenaRef}
                  className="relative mt-6 min-h-[126px] flex flex-col sm:flex-row items-center justify-center gap-4 overflow-hidden rounded-2xl bg-white/[0.02] border border-[#e8c488]/12 p-4"
                >
                  <button
                    type="button"
                    onClick={handleAccept}
                    className="cursor-pointer z-10 rounded-xl bg-gradient-to-r from-emerald-400 via-[#e8c488] to-[#f4d7a4] px-7 py-3.5 text-sm sm:text-base font-semibold text-[#131a15] shadow-[0_0_28px_rgba(232,196,136,0.42)] hover:brightness-105 active:scale-95 transition animate-champagne-glow"
                  >
                    J&apos;accepte de revenir
                  </button>

                  <button
                    ref={noButtonRef}
                    type="button"
                    onClick={handleNoClick}
                    className="cursor-pointer z-10 rounded-xl bg-white/[0.06] border border-white/15 px-6 py-3 text-sm font-light text-[#f3e4dc]/75 hover:bg-white/12 transition"
                  >
                    Non
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Footer Action for Steps 0 - 4 */}
          {step.layout !== "final" && (
            <div className="mt-7 flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="cursor-pointer rounded-xl bg-[#e8c488]/12 border border-[#e8c488]/35 px-5 py-2.5 text-xs uppercase tracking-[0.2em] text-[#f4d7a4] hover:bg-[#e8c488]/22 transition"
              >
                Continuer le chemin
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
