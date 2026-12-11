"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { Heart, Sparkles, X } from "lucide-react";

interface FireworksFinaleProps {
  onClose?: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  trail: { x: number; y: number }[];
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  isHeart: boolean;
}

const COLORS = [
  "#f6d28b", // champagne gold
  "#f9a8d4", // rose blush
  "#fb7185", // romantic coral-rose
  "#fde68a", // warm starlight gold
  "#fff1f2", // pearl ivory
  "#e879f9", // soft orchid
];

export function FireworksFinale({ onClose }: FireworksFinaleProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const messageWrapRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);

  // GSAP luminous entrance for the sky message
  useEffect(() => {
    const tl = gsap.timeline({ delay: 0.45 });
    if (messageWrapRef.current) {
      tl.fromTo(
        messageWrapRef.current,
        { opacity: 0, scale: 0.9, y: 24 },
        { opacity: 1, scale: 1, y: 0, duration: 1.1, ease: "power3.out" }
      );
    }
    if (titleRef.current) {
      tl.fromTo(
        titleRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.95, ease: "power2.out" },
        "-=0.6"
      );
    }
    if (subRef.current) {
      tl.fromTo(
        subRef.current,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.85, ease: "power2.out" },
        "-=0.4"
      );
    }
    return () => {
      tl.kill();
    };
  }, []);

  // Fullscreen 60 FPS Canvas Fireworks Engine (radial + heart bursts)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];

    const spawnBurst = (x: number, y: number, color: string, isHeart: boolean) => {
      if (isHeart) {
        const count = 64;
        for (let i = 0; i < count; i++) {
          const t = (i / count) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t)
          );
          const speedScale = 0.24 + Math.random() * 0.06;
          sparks.push({
            x,
            y,
            vx: hx * speedScale,
            vy: hy * speedScale,
            alpha: 1,
            decay: 0.009 + Math.random() * 0.006,
            color: i % 3 === 0 ? "#fde68a" : "#fb7185",
            size: 2.4 + Math.random() * 1.4,
            trail: [],
          });
        }
        return;
      }

      const count = 78;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.12;
        const speed = 1.8 + Math.random() * 5.2;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.009,
          color: Math.random() > 0.25 ? color : "#fff7ed",
          size: 1.8 + Math.random() * 1.8,
          trail: [],
        });
      }
    };

    const launchRocket = (forceHeart = false) => {
      const startX = width * (0.15 + Math.random() * 0.7);
      const targetY = height * (0.14 + Math.random() * 0.34);
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      rockets.push({
        x: startX,
        y: height + 10,
        vx: (Math.random() - 0.5) * 1.8,
        vy: -(8.5 + Math.random() * 3.5),
        targetY,
        color,
        isHeart: forceHeart || Math.random() < 0.34,
      });
    };

    // Immediate opening salvo
    launchRocket(true);
    setTimeout(() => launchRocket(false), 260);
    setTimeout(() => launchRocket(true), 580);

    let lastLaunch = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);

      // Soft nocturnal fade to leave glowing trails
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(8, 4, 18, 0.2)";
      ctx.fillRect(0, 0, width, height);

      if (now - lastLaunch > 680) {
        launchRocket(false);
        if (Math.random() > 0.55) launchRocket(Math.random() < 0.45);
        lastLaunch = now;
      }

      ctx.globalCompositeOperation = "lighter";

      // Update rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.08;

        ctx.beginPath();
        ctx.arc(r.x, r.y, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.fill();

        if (r.y <= r.targetY || r.vy >= -1.2) {
          spawnBurst(r.x, r.y, r.color, r.isHeart);
          rockets.splice(i, 1);
        }
      }

      // Update sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.trail.push({ x: s.x, y: s.y });
        if (s.trail.length > 5) s.trail.shift();

        s.vx *= 0.982;
        s.vy *= 0.982;
        s.vy += 0.055;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        if (s.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(s.trail[0].x, s.trail[0].y);
          for (let j = 1; j < s.trail.length; j++) {
            ctx.lineTo(s.trail[j].x, s.trail[j].y);
          }
          ctx.strokeStyle = s.color;
          ctx.globalAlpha = s.alpha * 0.55;
          ctx.lineWidth = s.size * 0.7;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.globalAlpha = s.alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#080412]/80 backdrop-blur-[2px]"
    >
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none" />

      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer le feu d'artifice"
          className="cursor-pointer fixed right-5 top-5 z-[80] flex h-10 w-10 items-center justify-center rounded-full bg-[#130a24]/70 border border-[#e8c488]/35 text-[#f4d7a4] hover:bg-[#1e1035] transition"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div
        ref={messageWrapRef}
        className="relative z-[75] mx-4 max-w-2xl rounded-[30px] border border-[#e8c488]/35 bg-[#0c0618]/55 px-6 py-8 sm:px-10 sm:py-11 text-center backdrop-blur-md shadow-[0_0_80px_rgba(232,196,136,0.22)]"
      >
        <div className="mb-4 flex items-center justify-center gap-2.5">
          <Sparkles className="h-5 w-5 text-[#f6d28b]" />
          <Heart className="h-6 w-6 text-rose-300 fill-rose-400/80" />
          <Sparkles className="h-5 w-5 text-[#f6d28b]" />
        </div>

        <h2
          ref={titleRef}
          className="font-serif-romantic italic text-3xl sm:text-5xl font-medium leading-tight text-transparent bg-clip-text bg-gradient-to-r from-[#fde68a] via-[#fff5e6] to-[#fbcfe8] drop-shadow-[0_0_24px_rgba(246,210,139,0.55)]"
        >
          Marie Claude je t&apos;aime t&apos;es ma reine t&apos;es mon soldat.
          Bisou 🦀
        </h2>

        <div className="gold-hairline mx-auto my-5 h-px w-32 opacity-75" />

        <p
          ref={subRef}
          className="font-handwriting text-2xl sm:text-3xl text-[#f4d7a4]/95"
        >
          T&apos;avais pas le choix de toute façon, t&apos;es déjà ma femme !
        </p>
      </div>
    </div>
  );
}
