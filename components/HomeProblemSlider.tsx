"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CCTV_AI_CAMPAIGNS,
  cctvAiCampaignPath,
  cctvAiImagePath,
} from "@/lib/cctvAiCampaigns";

const coreSlides = [
  {
    id: "attendance",
    kicker: "Attendance",
    problem: "A register cannot show who was really on duty.",
    fix: "Face punch confirms the person and the time.",
    href: "/solutions/face-biometric-attendance",
    linkLabel: "See face attendance",
    image: "/campaigns/face-biometric-attendance-campaign-poster.jpg",
    imageAlt: "Guard punching attendance with face recognition on a phone",
    fit: "cover",
  },
  {
    id: "patrol",
    kicker: "QR code checkpoint scan",
    problem: "Paper rounds cannot prove the guard walked the site.",
    fix: "A QR scan logs the checkpoint, time and place.",
    href: "/solutions/qr-checkpoint-guard-tour",
    linkLabel: "See QR code checkpoint scan",
    image: "/campaigns/qr-checkpoint-patrol-campaign-poster.jpg",
    imageAlt: "Security guard scanning a QR checkpoint on a night patrol",
    fit: "cover",
  },
  {
    id: "visitor",
    kicker: "Visitor management",
    problem: "A paper visitor book cannot show who entered or when they left.",
    fix: "The mobile app creates a QR visitor pass. A guard scans it to mark check-in and check-out.",
    href: "/solutions/visitor-management-system",
    linkLabel: "See visitor management",
    image: "/home/visitor-qr-pass-check.jpg",
    imageAlt: "Guard scanning an auto-generated QR visitor pass on a phone, with check-in and check-out marked",
    fit: "contain",
  },
  {
    id: "vehicle",
    kicker: "Vehicle management",
    problem: "A handwritten vehicle log misses the driver, the plate and the exit.",
    fix: "The phone reads the ID card name and ID number, captures the car and plate, then marks check-out by scanning the car again or the QR code.",
    href: "/solutions/vehicle-management-system",
    linkLabel: "See vehicle management",
    image: "/home/vehicle-id-ocr-car-qr.jpg",
    imageAlt: "Phone capture of an ID card with name and ID number OCR, a car photo with the vehicle number extracted, and check-out by car scan or QR scan",
    fit: "contain",
  },
  {
    id: "cctv",
    kicker: "CCTV AI alerts",
    problem: "Incidents are found only after someone watches the recording.",
    fix: "CCTV AI sends an SOS as soon as a site rule is broken.",
    href: "/campaigns/cctv-ai",
    linkLabel: "See CCTV AI alerts",
    image: "/home/cctv-sos-alert.jpg",
    imageAlt: "Live CCTV cameras with an SOS sent as soon as the gate camera sees a problem",
    fit: "contain",
  },
] as const;

const slides = [
  ...coreSlides,
  {
    id: "ppe",
    kicker: "PPE compliance SOS",
    problem: "A missing helmet, gloves, jacket or mask is often found only after a site walk.",
    fix: "CCTV AI raises an SOS when a person is not wearing the required PPE.",
    href: "/solutions/vision-ai-cctv",
    linkLabel: "See Vision AI CCTV",
    image: "/cctv-ai/ppe-compliance-sos.jpg",
    imageAlt: "Worker wearing helmet, gloves, jacket and mask beside a worker missing that PPE, with an SOS alert",
    fit: "contain" as const,
  },
  ...CCTV_AI_CAMPAIGNS.filter((campaign) => campaign.slug !== "anpr-extract-sos").map((campaign) => ({
    id: campaign.slug,
    kicker: campaign.shortTitle,
    problem: campaign.problem,
    fix: campaign.solution,
    href: cctvAiCampaignPath(campaign.slug),
    linkLabel: `See ${campaign.shortTitle}`,
    image: cctvAiImagePath(campaign.slug),
    imageAlt: campaign.imageAlt,
    fit: "contain" as const,
  })),
];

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
      <div className="shell py-3">
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#10283a]">
          {slides.map((slide, slideIndex) => {
            const active = slideIndex === index;
            return (
              <article
                key={slide.id}
                className={`grid lg:grid-cols-[1.15fr_0.85fr] ${active ? "relative" : "hidden"}`}
                aria-hidden={!active}
              >
                <div className="relative min-h-[200px] overflow-hidden bg-[#10283a] sm:min-h-[260px] lg:min-h-[340px]">
                  <Image
                    src={slide.image}
                    alt={slide.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 640px, 100vw"
                    className={
                      slide.id === "attendance"
                        ? "scale-[1.38] object-cover object-[center_18%]"
                        : slide.fit === "contain"
                          ? "object-contain object-center"
                          : "object-cover object-center"
                    }
                    priority={slideIndex === 0}
                  />
                </div>
                <div className="flex flex-col justify-center px-4 py-4 sm:px-6 sm:py-5">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9be7ee]">
                    {slideIndex + 1} / {slides.length} · {slide.kicker}
                  </p>
                  <h2 className="display mt-2 text-lg font-extrabold leading-tight sm:text-2xl">
                    {slide.problem}
                  </h2>
                  <p className="mt-2 text-sm leading-snug text-white/85 sm:text-base">{slide.fix}</p>
                  <Link
                    href={slide.href}
                    className="mt-3 inline-flex w-fit text-sm font-semibold text-[#9be7ee] hover:underline"
                  >
                    {slide.linkLabel} →
                  </Link>
                </div>
              </article>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2">
            <button
              type="button"
              className="rounded-md border border-white/20 px-3 py-1.5 text-sm font-semibold hover:bg-white/10"
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
            >
              Previous
            </button>
            <div
              className="order-last flex w-full flex-wrap items-center justify-center gap-2 sm:order-none sm:w-auto"
              role="tablist"
              aria-label="Slide"
            >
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
