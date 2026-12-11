"use client";

import { PointerEvent, useRef, useState } from "react";

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
}

const MAX_RADIUS = 38;

export function VirtualJoystick({ onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const updateFromClient = (clientX: number, clientY: number) => {
    if (!baseRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);

    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;

    setKnob({ x: kx, y: ky });
    // Invert Y so dragging up = positive forward movement
    onChange(kx / MAX_RADIUS, -ky / MAX_RADIUS);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerRelease = (e: PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
      aria-label="Joystick de déplacement"
      className={`relative h-28 w-28 rounded-full border transition-colors touch-none ${
        active
          ? "bg-[#1a102e]/65 border-amber-300/60"
          : "bg-[#140c24]/45 border-amber-200/25"
      } backdrop-blur-md shadow-[0_8px_28px_rgba(0,0,0,0.45)] flex items-center justify-center`}
    >
      {/* Subtle cross guides */}
      <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-amber-200/15" />

      {/* Draggable Knob */}
      <div
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className={`pointer-events-none h-11 w-11 rounded-full bg-gradient-to-br from-amber-200/90 to-rose-300/85 border border-white/40 shadow-[0_0_18px_rgba(251,191,36,0.45)] ${
          active ? "" : "transition-transform duration-150 ease-out"
        }`}
      />
    </div>
  );
}
