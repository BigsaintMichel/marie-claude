"use client";

import { PointerEvent, useRef, useState } from "react";

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
}

const MAX_RADIUS = 36;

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
      className={`relative h-26 w-26 rounded-full border transition-colors touch-none ${
        active
          ? "bg-[#140a22]/65 border-[#e8c488]/65"
          : "bg-[#0d0618]/45 border-[#e8c488]/25"
      } backdrop-blur-md shadow-[0_10px_30px_rgba(0,0,0,0.45)] flex items-center justify-center`}
    >
      <div className="pointer-events-none absolute inset-3 rounded-full border border-[#e8c488]/15" />

      <div
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className={`pointer-events-none h-10 w-10 rounded-full bg-gradient-to-br from-[#f2d3a3]/90 to-[#f4b3c2]/85 border border-white/40 shadow-[0_0_20px_rgba(232,196,136,0.45)] ${
          active ? "" : "transition-transform duration-150 ease-out"
        }`}
      />
    </div>
  );
}
