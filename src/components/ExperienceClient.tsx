"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Compass, Heart, Sparkles } from "lucide-react";
import { MEMORY_STEPS } from "@/lib/memories";
import { WorldCanvas } from "./scene/WorldCanvas";
import { InputVector } from "./scene/Character";
import { LockScreen } from "./ui/LockScreen";
import { VirtualJoystick } from "./ui/VirtualJoystick";
import { MemoryModal } from "./ui/MemoryModal";

interface ExperienceClientProps {
  mediaFiles: string[];
}

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V", "✦"] as const;

export default function ExperienceClient({
  mediaFiles,
}: ExperienceClientProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [nearbyStepId, setNearbyStepId] = useState<number | null>(null);
  const [activeStepId, setActiveStepId] = useState<number | null>(null);
  const [visitedSteps, setVisitedSteps] = useState<number[]>([]);

  const inputRef = useRef<InputVector>({ x: 0, y: 0 });
  const keysPressedRef = useRef<Set<string>>(new Set());
  const joystickRef = useRef<InputVector>({ x: 0, y: 0 });

  const recomputeInput = useCallback(() => {
    const keys = keysPressedRef.current;
    let kx = 0;
    let ky = 0;

    if (keys.has("z") || keys.has("w") || keys.has("arrowup")) ky += 1;
    if (keys.has("s") || keys.has("arrowdown")) ky -= 1;
    if (keys.has("q") || keys.has("a") || keys.has("arrowleft")) kx -= 1;
    if (keys.has("d") || keys.has("arrowright")) kx += 1;

    if (kx !== 0 || ky !== 0) {
      inputRef.current = { x: kx, y: ky };
    } else {
      inputRef.current = { ...joystickRef.current };
    }
  }, []);

  const openStep = useCallback((stepId: number) => {
    setActiveStepId(stepId);
    setVisitedSteps((prev) =>
      prev.includes(stepId) ? prev : [...prev, stepId]
    );
  }, []);

  const toggleNearbyStep = useCallback(() => {
    if (activeStepId !== null) {
      setActiveStepId(null);
      return;
    }
    if (nearbyStepId !== null) {
      openStep(nearbyStepId);
    }
  }, [activeStepId, nearbyStepId, openStep]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!unlocked) return;
      const key = e.key.toLowerCase();

      if (key === "escape" && activeStepId !== null) {
        setActiveStepId(null);
        return;
      }

      if (key === " " || e.code === "Space") {
        if (activeStepId !== null || nearbyStepId !== null) {
          e.preventDefault();
          toggleNearbyStep();
        }
        return;
      }

      if (
        [
          "z",
          "q",
          "s",
          "d",
          "w",
          "a",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
        ].includes(key)
      ) {
        keysPressedRef.current.add(key);
        recomputeInput();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (keysPressedRef.current.delete(key)) {
        recomputeInput();
      }
    };

    const onBlur = () => {
      keysPressedRef.current.clear();
      joystickRef.current = { x: 0, y: 0 };
      inputRef.current = { x: 0, y: 0 };
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [unlocked, activeStepId, nearbyStepId, toggleNearbyStep, recomputeInput]);

  const handleJoystickChange = useCallback(
    (x: number, y: number) => {
      joystickRef.current = { x, y };
      recomputeInput();
    },
    [recomputeInput]
  );

  const nearbyStep =
    nearbyStepId !== null ? MEMORY_STEPS[nearbyStepId] : null;
  const activeStep =
    activeStepId !== null ? MEMORY_STEPS[activeStepId] : null;

  return (
    <main className="relative h-full w-full overflow-hidden">
      <WorldCanvas
        unlocked={unlocked}
        nearbyStepId={nearbyStepId}
        activeStepId={activeStepId}
        visitedSteps={visitedSteps}
        inputRef={inputRef}
        onNearbyStepChange={setNearbyStepId}
        onSelectStep={(id) => {
          if (unlocked) openStep(id);
        }}
      />

      <LockScreen onUnlock={() => setUnlocked(true)} />

      {unlocked && (
        <>
          {/* Refined Top Chapter Ribbon */}
          <header className="pointer-events-none fixed top-4 inset-x-0 z-20 flex flex-col items-center gap-2 px-4">
            <div className="pointer-events-auto glass-pill flex items-center gap-2.5 sm:gap-3.5 rounded-full px-4 py-2">
              <span className="font-serif-romantic italic text-sm sm:text-base text-[#fbf5ec] pr-2 border-r border-[#e8c488]/25">
                Pour Marie-Claude
              </span>
              <div className="flex items-center gap-1.5 sm:gap-2">
                {MEMORY_STEPS.map((step) => {
                  const visited = visitedSteps.includes(step.id);
                  const isNear = nearbyStepId === step.id;
                  return (
                    <div
                      key={step.id}
                      title={step.title}
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-serif-romantic tracking-wider transition ${
                        visited
                          ? "bg-[#e8c488] text-[#180d1e]"
                          : isNear
                            ? "bg-[#f4b3c2]/85 text-[#180d1e] ring-2 ring-[#f4b3c2]/45"
                            : "bg-white/[0.06] text-[#e8c488]/65 border border-[#e8c488]/15"
                      }`}
                    >
                      {visited ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        ROMAN_NUMERALS[step.id]
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {visitedSteps.length === 0 && nearbyStep === null && (
              <div className="rounded-full bg-[#0c0618]/60 border border-[#e8c488]/20 px-4 py-1 text-[11px] font-light tracking-wide text-[#f4d7a4]/85 backdrop-blur-md flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-[#e8c488]" />
                <span>Suis le chemin illuminé sous les cerisiers</span>
              </div>
            )}
          </header>

          {/* Proximity Floating Prompt */}
          {nearbyStep && activeStep === null && (
            <div className="fixed bottom-32 sm:bottom-10 left-1/2 -translate-x-1/2 z-30">
              <button
                type="button"
                onClick={() => openStep(nearbyStep.id)}
                className="cursor-pointer glass-pill animate-champagne-glow flex items-center gap-2.5 rounded-full px-6 py-3 text-sm sm:text-base font-light tracking-wide text-[#fbf5ec] hover:scale-[1.03] active:scale-95 transition"
              >
                <Heart className="h-4 w-4 text-[#f4b3c2] fill-[#f4b3c2]/40" />
                <span>Ouvrir le souvenir</span>
                <span className="hidden sm:inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] uppercase tracking-widest text-[#e8c488]/85">
                  Espace
                </span>
              </button>
            </div>
          )}

          {/* Bottom-Left Virtual Joystick */}
          {activeStep === null && (
            <div className="fixed bottom-5 left-5 z-30">
              <VirtualJoystick onChange={handleJoystickChange} />
            </div>
          )}

          {/* Bottom-Right Tactile Action Button */}
          {activeStep === null && (
            <div className="fixed bottom-7 right-5 z-30 flex flex-col items-end gap-2">
              <button
                type="button"
                disabled={nearbyStep === null}
                onClick={toggleNearbyStep}
                aria-label="Ouvrir le souvenir"
                className={`cursor-pointer flex h-15 w-15 items-center justify-center rounded-full border backdrop-blur-md transition active:scale-95 ${
                  nearbyStep !== null
                    ? "bg-gradient-to-br from-[#e8c488] to-[#f4b3c2] border-white/50 text-[#180d1e] shadow-[0_0_28px_rgba(232,196,136,0.55)] animate-champagne-glow"
                    : "bg-[#0d0618]/45 border-[#e8c488]/20 text-[#e8c488]/40"
                }`}
              >
                <Sparkles className="h-5 w-5" />
              </button>
              <span className="hidden md:inline-block rounded-full bg-[#0d0618]/55 border border-[#e8c488]/15 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[#e8c488]/65 backdrop-blur-sm">
                ZQSD / Flèches · Espace
              </span>
            </div>
          )}
        </>
      )}

      {activeStep && (
        <MemoryModal
          step={activeStep}
          mediaFiles={mediaFiles}
          onClose={() => setActiveStepId(null)}
        />
      )}
    </main>
  );
}
