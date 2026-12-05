"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import Mascot from "@/components/Mascot";
import { EVENT_NAME } from "@/lib/config";

const ROUTE = ["#D6AD55", "#EE6A55", "#F07A2B", "#7D9B3C", "#4AA8E8", "#6E4FD8", "#7D9B3C"];
// fan layout: x offset (%), height (px at md), rotation, order from center
const FAN = [
  { x: -3, h: 0.42, r: -4 }, { x: 12, h: 0.56, r: -2 }, { x: 26, h: 0.7, r: -1 }, { x: 50, h: 0.86, r: 0 },
  { x: 74, h: 0.7, r: 1 }, { x: 88, h: 0.56, r: 2 }, { x: 103, h: 0.42, r: 4 },
];
const ORDER = [3, 2, 4, 1, 5, 0, 6];
// Hero photos by fan position (left to right). Center three = Manuela's venue shots; outer = Unsplash (free license, hotlinked).
const HERO: { src: string; alt: string; wide?: boolean }[] = [
  { src: "https://images.unsplash.com/photo-1517090504586-fde19ea6066f?w=700&h=900&q=75&auto=format&fit=crop", alt: "Toronto skyline from the islands" },
  { src: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=700&h=900&q=75&auto=format&fit=crop", alt: "A team coding together" },
  { src: "/hero/hero-room.webp", alt: "The hacking hall under string lights" },
  { src: "/hero/hero-selfie.webp", alt: "Two hackers smiling at Hack the 6ix", wide: true },
  { src: "/hero/hero-table.webp", alt: "Teams working at long tables" },
  { src: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=700&h=900&q=75&auto=format&fit=crop", alt: "Late-night pizza" },
  { src: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=700&h=900&q=75&auto=format&fit=crop", alt: "Crowd at the demo stage" },
];

export default function Splash() {
  const fanRef = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setTick((n) => n + 1), 3200);
    return () => clearInterval(t);
  }, [paused]);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => fanRef.current?.style.setProperty("--sy", String(Math.min(window.scrollY, 400)))); };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(raf); };
  }, []);
  return (
    <div className="relative flex min-h-[calc(100dvh+18vh)] flex-col overflow-hidden">
      <style>{`
        @keyframes p6-rise { from { transform: translate(-50%, 120%) rotate(var(--r)); opacity: 0 } to { transform: translate(-50%, 0) rotate(var(--r)); opacity: 1 } }
        @keyframes p6-fly { 0% { transform: translate(240px,-200px) rotate(-18deg) scale(.7); opacity: 0 } 15% { opacity: 1 } 45% { transform: translate(120px,-150px) rotate(-10deg) scale(.85) } 75% { transform: translate(30px,-50px) rotate(-3deg) scale(.97) } 90% { transform: translate(-3px,4px) rotate(2deg) scale(1) } 100% { transform: translate(0,0) rotate(0) scale(1); opacity: 1 } }
        @keyframes p6-squash { 0%,100% { transform: scale(1,1) } 25% { transform: scale(1.12,.86) } 55% { transform: scale(.95,1.06) } 80% { transform: scale(1.02,.98) } }
        @keyframes p6-idle { 0%,100% { transform: translateY(0) rotate(0) } 20% { transform: translateY(-2px) rotate(-2deg) } 40% { transform: translateY(0) rotate(0) } 60% { transform: translateY(-1px) rotate(1.5deg) } 80% { transform: translateY(0) rotate(0) } }
        @keyframes p6-tilt { from { transform: translateY(40px) rotate(0); opacity: 0 } to { transform: translateY(0) rotate(9deg); opacity: 1 } }
        @keyframes p6-tilt2 { from { transform: translateY(40px) rotate(0); opacity: 0 } to { transform: translateY(0) rotate(-12deg); opacity: .9 } }
        @keyframes p6-bob2 { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-10px) } }
        @keyframes p6-fade { from { opacity: 0; transform: scale(1.04) } to { opacity: 1; transform: scale(1) } }
        .p6-fan:hover .p6-bobw { animation-play-state: paused }
        @keyframes p6-pop { from { transform: translateY(12px) scale(.6); opacity: 0 } to { transform: none; opacity: 1 } }
        @media (prefers-reduced-motion: reduce) { .p6-anim { animation: none !important; opacity: 1 !important } }
      `}</style>
      <header className="relative z-10 flex flex-col items-center px-6 pt-8 text-center md:pt-10">
        <Logo />
        <h1 className="mt-5 font-display text-5xl font-semibold leading-[0.95] tracking-[-0.04em] sm:text-6xl md:text-7xl lg:text-8xl">
          Every moment,<br />one stop at a time.
        </h1>
        <p className="mt-5 max-w-lg text-base text-muted md:text-lg">The shared photo line for {EVENT_NAME.replace(/ \d{4}$/, "")}. Board your shots, ride back through the weekend.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/board" className="btn-cream !px-6 !py-3">Board your photos</Link>
          <Link href="/map" className="btn-ghost !px-6 !py-3">Explore the map</Link>
        </div>
      </header>

      <div ref={fanRef} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} className="p6-fan relative mt-auto h-[calc(var(--fanh)+18vh)] w-full pt-16 [--fanh:34vh] md:[--fanh:40vh]" style={{ ["--sy" as string]: "0" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/ticket-olive.webp" alt="" aria-hidden className="p6-anim pointer-events-none absolute -top-[14%] right-[2%] z-0 hidden w-[22%] max-w-[300px] md:block" style={{ animation: "p6-tilt 900ms cubic-bezier(.2,.8,.2,1) 1100ms both" }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/ticket-mustard.webp" alt="" aria-hidden className="p6-anim pointer-events-none absolute -top-[16%] -left-[6%] z-0 hidden w-[20%] max-w-[260px] md:block" style={{ animation: "p6-tilt2 900ms cubic-bezier(.2,.8,.2,1) 1250ms both" }} />
        {FAN.map((f, i) => {
          const delay = ORDER.indexOf(i) * 90;
          const isCenter = i === 3;
          return (
            <div key={i} className="p6-bobw pointer-events-none absolute inset-0" style={{ zIndex: 10 - Math.abs(i - 3), animation: `p6-bob2 ${5 + (i % 3)}s ease-in-out ${1.8 + i * 0.4}s infinite` }}>
            <div className="p6-anim pointer-events-auto absolute -bottom-[4vh] w-[34%] max-w-[300px] overflow-visible rounded-t-2xl border-[7px] border-b-0 sm:w-[24%] md:w-[20%]"
              style={{ left: `${f.x}%`, height: `calc(${f.h} * var(--fanh) + 22vh)`, translate: `calc(var(--sy) * ${(i - 3) * 0.05}px) calc(var(--sy) * ${-0.12 + Math.abs(i - 3) * 0.03}px)`, rotate: `calc(var(--sy) * ${(i - 3) * 0.004}deg)`, borderColor: ROUTE[i], background: ROUTE[i],
                ["--r" as string]: `${f.r}deg`, animation: `p6-rise 700ms cubic-bezier(.2,.8,.2,1) ${delay}ms both`, transform: `translate(-50%,0) rotate(${f.r}deg)` }}>
              <div className="relative h-full overflow-hidden rounded-t-lg bg-raised">
                {tick > 0 && (() => {
                  const prev = HERO[(i + tick - 1) % HERO.length];
                  // eslint-disable-next-line @next/next/no-img-element
                  return prev.wide ? <img key={"prev" + tick} src={prev.src} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover blur-xl brightness-90" /> : <img key={"prev" + tick} src={prev.src} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover" />;
                })()}
                {(() => {
                  const h = HERO[(i + tick) % HERO.length];
                  return h.wide ? (
                    <div key={h.src} className="p6-anim absolute inset-0" style={{ animation: "p6-fade 700ms ease-out both" }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={h.src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl brightness-90" />
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={h.src} alt={h.alt} className="absolute inset-x-0 top-[12%] w-full object-contain" />
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={h.src} src={h.src} alt={h.alt} className="p6-anim absolute inset-0 h-full w-full object-cover" style={{ animation: "p6-fade 700ms ease-out both" }} />
                  );
                })()}
              </div>
              {isCenter && (
                <span aria-hidden className="p6-anim pointer-events-none absolute -top-[46px] left-1/2 z-[2] ml-[22px] block md:-top-[58px] md:ml-[28px]" style={{ animation: "p6-pop 520ms cubic-bezier(.3,1.6,.5,1) 2100ms both" }}>
                  <span className="absolute -bottom-[3px] left-1/2 h-2 w-[140%] -translate-x-1/2 rounded-[50%] bg-cream/30 blur-[0.5px]" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/brand/bubble-tea.svg" alt="" className="relative h-[42px] w-auto max-w-none rotate-[6deg] md:h-[54px]" />
                </span>
              )}
              {isCenter && (
                <span aria-hidden className="p6-anim pointer-events-none absolute -top-[9px] left-1/2 z-[1] h-3 w-20 -translate-x-1/2 rounded-[50%] bg-cream/30 blur-[0.5px] md:w-24" style={{ animation: "p6-fade 500ms ease-out 1750ms both" }} />
              )}
              {isCenter && (
                <span className="p6-anim pointer-events-none absolute -top-[86px] left-1/2 -ml-11 block md:-top-[108px] md:-ml-14" style={{ animation: `p6-fly 1000ms cubic-bezier(.33,.0,.25,1) 800ms both`, willChange: "transform" }}>
                  <span className="p6-anim block origin-bottom" style={{ animation: "p6-squash 480ms ease-out 1780ms both" }}>
                    <span className="p6-anim block origin-bottom" style={{ animation: "p6-idle 4s ease-in-out 2.4s infinite" }}><Mascot className="h-[90px] w-auto md:h-[112px]" alt="The 6ix pigeon" /></span>
                  </span>
                </span>
              )}
            </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
