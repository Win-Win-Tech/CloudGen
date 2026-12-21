"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

const slides = [
  {
    id: "patrol",
    kicker: "Patrol",
    problem: "Paper rounds cannot prove the guard walked the site.",
    fix: "A QR scan logs the checkpoint, time and place.",
    href: "/solutions/qr-checkpoint-guard-tour",
    linkLabel: "See guard tour",
    image: "/campaigns/qr-checkpoint-patrol-campaign-poster.jpg",
    imageAlt: "Security guard scanning a QR checkpoint on a night patrol",
  },
  {
    id: "attendance",
    kicker: "Attendance",
    problem: "A register cannot show who was really on duty.",
    fix: "Face punch confirms the person and the time.",
    href: "/solutions/face-biometric-attendance",
    linkLabel: "See face attendance",
    image: "/campaigns/face-biometric-attendance-campaign-poster.jpg",
    imageAlt: "Guard punching attendance with face recognition on a phone",
  },
  {
    id: "gate",
    kicker: "Gate",
    problem: "Visitor books and vehicle logs slow the gate.",
    fix: "A QR pass and plate match open the barrier for approved entry.",
    href: "/solutions/vehicle-management-system",
    linkLabel: "See visitor and vehicle gate",
    image: null,
    imageAlt: "Site gate with a visitor QR pass and a boom barrier",
  },
  {
    id: "cctv",
    kicker: "CCTV AI",
    problem: "Incidents are found only after someone watches the recording.",
    fix: "CCTV AI sends an SOS when a site rule is broken.",
    href: "/campaigns/cctv-ai",
    linkLabel: "See CCTV AI alerts",
    image: null,
    imageAlt: "Security monitors raising a CCTV AI SOS alert",
  },
] as const;

function GateScene() {
  return (
    <svg viewBox="0 0 640 420" className="h-full w-full" role="img" aria-hidden>
      <defs>
        <linearGradient id="gateSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#16344a" />
          <stop offset="100%" stopColor="#0b1c2a" />
        </linearGradient>
      </defs>
      <rect width="640" height="420" fill="url(#gateSky)" />
      <rect x="0" y="292" width="640" height="128" fill="#132433" />
      <rect x="0" y="318" width="640" height="8" fill="#1d3b4d" />
      <rect x="48" y="78" width="168" height="214" rx="10" fill="#1a3d52" />
      <rect x="68" y="104" width="128" height="86" rx="8" fill="#0e2433" />
      <rect x="86" y="122" width="92" height="52" rx="4" fill="#e7f6f7" />
      <rect x="98" y="134" width="22" height="22" fill="#0b6f78" />
      <rect x="132" y="134" width="22" height="22" fill="#0b6f78" />
      <rect x="98" y="160" width="36" height="6" rx="3" fill="#0b6f78" />
      <rect x="286" y="64" width="46" height="28" rx="6" fill="#23485c" />
      <circle cx="309" cy="78" r="7" fill="#9be7ee" />
      <rect x="268" y="150" width="16" height="168" rx="4" fill="#c5d2dc" />
      <rect x="284" y="162" width="248" height="12" rx="6" fill="#f07a2a" transform="rotate(-22 284 162)" />
      <path d="M250 292h250l-18 46H268z" fill="#1c4a60" />
      <rect x="292" y="304" width="132" height="22" rx="4" fill="#f4f7fb" />
      <circle cx="292" cy="338" r="14" fill="#0b1c2a" />
      <circle cx="470" cy="338" r="14" fill="#0b1c2a" />
      <circle cx="292" cy="338" r="6" fill="#8aa0b0" />
      <circle cx="470" cy="338" r="6" fill="#8aa0b0" />
    </svg>
  );
}

function CctvScene() {
  return (
    <svg viewBox="0 0 640 420" className="h-full w-full" role="img" aria-hidden>
      <rect width="640" height="420" fill="#0d1c2e" />
      <rect x="28" y="28" width="276" height="168" rx="12" fill="#143044" />
      <rect x="320" y="28" width="292" height="168" rx="12" fill="#143044" />
      <rect x="28" y="212" width="276" height="168" rx="12" fill="#143044" />
      <rect x="320" y="212" width="292" height="168" rx="12" fill="#17382f" />
      <rect x="52" y="52" width="228" height="120" rx="8" fill="#1d4660" />
      <circle cx="150" cy="104" r="22" fill="#2d6780" />
      <path d="M112 148c12-28 64-28 76 0" fill="#2d6780" />
      <rect x="344" y="52" width="244" height="120" rx="8" fill="#1d4660" />
      <rect x="368" y="78" width="70" height="68" rx="6" fill="#2a5d74" />
      <rect x="456" y="92" width="104" height="12" rx="6" fill="#9be7ee" />
      <rect x="456" y="116" width="78" height="10" rx="5" fill="#3d6d82" />
      <rect x="52" y="236" width="228" height="120" rx="8" fill="#1d4660" />
      <rect x="78" y="268" width="176" height="14" rx="7" fill="#2a5d74" />
      <rect x="78" y="296" width="120" height="12" rx="6" fill="#2a5d74" />
      <circle cx="368" cy="296" r="18" fill="#f07a2a" />
      <rect x="400" y="278" width="160" height="14" rx="7" fill="#f4f7fb" />
      <rect x="400" y="304" width="112" height="12" rx="6" fill="#9be7ee" />
    </svg>
  );
}

export function HomeProblemSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || paused) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused]);

  function go(next: number) {
    setIndex((next + slides.length) % slides.length);
  }

  return (
    <section
      className="border-b border-[var(--line)] bg-[#0d1c2e] text-white"
      aria-roledescription="carousel"
      aria-label="Problems SmartPatrol solves"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="shell py-5 sm:py-6">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#10283a]">
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index;
            return (
              <article
                key={slide.id}
                className={`grid lg:grid-cols-[1.15fr_0.85fr] ${active ? "relative" : "hidden"}`}
                aria-hidden={!active}
              >
                <div className="relative min-h-[168px] overflow-hidden bg-[#10283a] sm:min-h-[320px] lg:min-h-[420px]">
                  {slide.image ? (
                    <Image
                      src={slide.image}
                      alt={slide.imageAlt}
                      fill
                      sizes="(min-width: 1024px) 640px, 100vw"
                      className={
                        slide.id === "attendance"
                          ? "scale-[1.38] object-cover object-[center_18%]"
                          : "object-cover object-center"
                      }
                      priority={slideIndex === 0}
                    />
                  ) : slide.id === "gate" ? (
                    <GateScene />
                  ) : (
                    <CctvScene />
                  )}
                </div>
                <div className="flex flex-col justify-center px-5 py-6 pb-16 sm:px-8 sm:pb-6">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9be7ee]">
                    {slideIndex + 1} / {slides.length} · {slide.kicker}
                  </p>
                  <h2 className="display mt-3 text-xl font-extrabold leading-tight sm:text-3xl">
                    {slide.problem}
                  </h2>
                  <p className="mt-3 text-base leading-snug text-white/85 sm:text-lg">{slide.fix}</p>
                  <Link
                    href={slide.href}
                    className="mt-5 inline-flex w-fit text-sm font-semibold text-[#9be7ee] hover:underline"
                  >
                    {slide.linkLabel} →
                  </Link>
                </div>
              </article>
            );
          })}

          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3">
            <button
              type="button"
              className="rounded-md border border-white/20 px-3 py-1.5 text-sm font-semibold hover:bg-white/10"
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
            >
              Previous
            </button>
            <div className="flex items-center gap-2" role="tablist" aria-label="Slide">
              {slides.map((slide, slideIndex) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={slideIndex === index}
                  aria-label={`Show slide ${slideIndex + 1}: ${slide.kicker}`}
                  className={`h-2.5 rounded-full transition ${
                    slideIndex === index ? "w-7 bg-[#f07a2a]" : "w-2.5 bg-white/35 hover:bg-white/60"
                  }`}
                  onClick={() => setIndex(slideIndex)}
                />
              ))}
            </div>
            <button
              type="button"
              className="rounded-md border border-white/20 px-3 py-1.5 text-sm font-semibold hover:bg-white/10"
              onClick={() => go(index + 1)}
              aria-label="Next slide"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
