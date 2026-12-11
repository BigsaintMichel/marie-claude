"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { Heart, Sparkles, Star, X } from "lucide-react";
import { MemoryStep, sendTelegramNotification } from "@/lib/memories";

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

  const celebrationParticles = useMemo<CelebrationParticle[]>(() => {
    return Array.from({ length: 28 }, (_, i) => ({
      id: i,
      left: ((i * 37) % 94) + 3,
      delay: (i % 7) * 0.22,
      duration: 2.8 + (i % 5) * 0.55,
      size: 16 + (i % 4) * 7,
      isStar: i % 3 === 0,
    }));
  }, []);

  // GSAP modal entrance animation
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
        { y: 28, scale: 0.95, opacity: 0 },
        { y: 0, scale: 1, opacity: 1, duration: 0.55, ease: "power3.out" }
      );
    }
  }, [step.id]);

  // GSAP letter-by-letter handwritten animation for Step 5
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

      // Smooth GSAP dodge staying strictly inside the card arena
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

    // 4th click after 3 dodges
    setFinalChoice("no");
    void sendTelegramNotification("Elle a cliqué sur Non");
  };

  const getMedia = (index: number): string | undefined => mediaFiles[index];

  return (
    <div
      ref={backdropRef}
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#0a0516]/70 backdrop-blur-md"
    >
      {/* Hearts & Stars Celebration Overlay on "J'accepte de revenir" */}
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
                  className="text-amber-300 fill-amber-300/80 drop-shadow-[0_0_12px_rgba(251,191,36,0.85)]"
                />
              ) : (
                <Heart
                  style={{ width: p.size, height: p.size }}
                  className="text-rose-400 fill-rose-400/80 drop-shadow-[0_0_12px_rgba(251,113,133,0.85)]"
                />
              )}
            </div>
          ))}
        </div>
      )}

      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="glass-romantic custom-scrollbar relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl p-5 sm:p-8 text-amber-50"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={handleClose}
          aria-label="Fermer le souvenir"
          className="cursor-pointer absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/5 border border-amber-200/20 text-amber-100/80 hover:bg-white/10 hover:text-amber-50 transition"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Header */}
        <div className="mb-5 pr-10">
          <p className="text-[11px] uppercase tracking-[0.26em] text-amber-300/80 mb-1.5 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5" />
            {step.label} — {step.subtitle}
          </p>
          <h2 className="font-serif-romantic text-2xl sm:text-3xl font-semibold text-amber-50">
            {step.title}
          </h2>
        </div>

        {/* Media Sections by Layout */}
        {step.layout === "dual-photo" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
            {[0, 1].map((idx) => {
              const src = getMedia(step.mediaIndices[idx]);
              return (
                <div
                  key={idx}
                  className="overflow-hidden rounded-2xl border border-amber-200/25 bg-[#0e081a]/70 aspect-[4/5]"
                >
                  {src ? (
                    <img
                      src={src}
                      alt={`Souvenir ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs text-amber-200/50">
                      Média {idx + 1}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {step.layout === "text-only" && (
          <div className="my-4 flex items-center justify-center gap-3">
            <span className="h-px w-16 bg-gradient-to-r from-transparent to-amber-300/60" />
            <Heart className="h-5 w-5 text-rose-300 fill-rose-300/35" />
            <span className="h-px w-16 bg-gradient-to-l from-transparent to-amber-300/60" />
          </div>
        )}

        {step.layout === "screenshot" && (
          <div className="mb-5 flex justify-center">
            <div className="overflow-hidden rounded-2xl border-2 border-amber-300/35 bg-[#0b0614] shadow-[0_12px_36px_rgba(0,0,0,0.55)] max-w-xs w-full">
              {getMedia(step.mediaIndices[0]) && (
                <img
                  src={getMedia(step.mediaIndices[0])}
                  alt="Le jour où tu as dit oui"
                  className="w-full h-auto max-h-[48vh] object-contain"
                />
              )}
            </div>
          </div>
        )}

        {step.layout === "photo-video" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-5">
            <div className="overflow-hidden rounded-2xl border border-amber-200/25 bg-[#0e081a]/70 aspect-[4/5]">
              {getMedia(step.mediaIndices[0]) && (
                <img
                  src={getMedia(step.mediaIndices[0])}
                  alt="Notre cadeau des 1 mois"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            <div className="overflow-hidden rounded-2xl border border-amber-200/25 bg-[#0e081a]/90 aspect-[4/5] flex items-center justify-center">
              {getMedia(step.mediaIndices[1]) && (
                <video
                  src={getMedia(step.mediaIndices[1])}
                  controls
                  playsInline
                  preload="metadata"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
          </div>
        )}

        {step.layout === "single-photo" && (
          <div className="mb-5 flex justify-center">
            <div className="overflow-hidden rounded-2xl border border-amber-200/30 bg-[#0e081a]/70 max-w-sm w-full">
              {getMedia(step.mediaIndices[0]) && (
                <img
                  src={getMedia(step.mediaIndices[0])}
                  alt="Une attention pour toi"
                  className="w-full max-h-[46vh] object-cover"
                />
              )}
            </div>
          </div>
        )}

        {step.layout === "final" && (
          <div className="mb-5 flex justify-center">
            <div className="overflow-hidden rounded-2xl border-2 border-amber-300/40 bg-[#0e081a]/70 shadow-[0_0_40px_rgba(248,195,126,0.2)] max-w-md w-full">
              {getMedia(step.mediaIndices[0]) && (
                <img
                  src={getMedia(step.mediaIndices[0])}
                  alt="Ton sourire"
                  className="w-full max-h-[38vh] object-cover"
                />
              )}
            </div>
          </div>
        )}

        {/* Main Poetic Text */}
        <p
          className={`text-base sm:text-lg leading-relaxed text-rose-50/90 ${
            step.layout === "text-only" ? "text-center py-3 text-lg sm:text-xl" : ""
          }`}
        >
          {step.text}
        </p>

        {/* Handwritten GSAP Message & Interactive Final Choice (Step 5) */}
        {step.layout === "final" && step.handwrittenText && (
          <div className="mt-6 pt-5 border-t border-amber-200/20">
            <p className="font-handwriting text-2xl sm:text-[28px] leading-snug text-amber-200/95 min-h-[110px]">
              {typedText}
              {!typingDone && (
                <span className="inline-block w-0.5 h-6 ml-1 bg-amber-300 align-middle animate-pulse" />
              )}
            </p>

            {/* Final Response Display */}
            {finalChoice === "yes" && (
              <div className="mt-6 rounded-2xl bg-gradient-to-r from-emerald-500/20 via-amber-400/20 to-rose-400/20 border border-amber-300/50 p-5 text-center shadow-[0_0_32px_rgba(251,191,36,0.22)]">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Heart className="h-5 w-5 text-rose-300 fill-rose-300" />
                  <Sparkles className="h-5 w-5 text-amber-300" />
                  <Heart className="h-5 w-5 text-rose-300 fill-rose-300" />
                </div>
                <p className="font-serif-romantic text-xl sm:text-2xl text-amber-100">
                  T&apos;avais pas le choix de toute façon, t&apos;es déjà ma femme !
                </p>
              </div>
            )}

            {finalChoice === "no" && (
              <div className="mt-6 rounded-2xl bg-white/5 border border-rose-200/20 p-5 text-center">
                <p className="text-base sm:text-lg text-rose-100/90">
                  J&apos;ai bien reçu ta réponse. Prends le temps qu&apos;il te faut.
                </p>
              </div>
            )}

            {/* Two Interactive Final Buttons */}
            {finalChoice === "none" && (
              <div
                ref={buttonArenaRef}
                className="relative mt-6 min-h-[120px] flex flex-col sm:flex-row items-center justify-center gap-4 overflow-hidden rounded-2xl bg-white/[0.02] border border-amber-200/10 p-4"
              >
                <button
                  type="button"
                  onClick={handleAccept}
                  className="cursor-pointer z-10 rounded-2xl bg-gradient-to-r from-emerald-400 via-amber-300 to-amber-400 px-6 py-3.5 text-sm sm:text-base font-semibold text-[#131a15] shadow-[0_0_28px_rgba(110,231,183,0.4)] hover:brightness-105 active:scale-95 transition animate-golden-pulse"
                >
                  J&apos;accepte de revenir
                </button>

                <button
                  ref={noButtonRef}
                  type="button"
                  onClick={handleNoClick}
                  className="cursor-pointer z-10 rounded-2xl bg-white/10 border border-white/20 px-6 py-3 text-sm font-medium text-rose-100/80 hover:bg-white/15 transition"
                >
                  Non
                </button>
              </div>
            )}
          </div>
        )}

        {/* Footer Action for Steps 0 - 4 */}
        {step.layout !== "final" && (
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={handleClose}
              className="cursor-pointer rounded-xl bg-amber-300/15 border border-amber-300/35 px-5 py-2.5 text-sm font-medium text-amber-100 hover:bg-amber-300/25 transition"
            >
              Continuer le chemin
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
