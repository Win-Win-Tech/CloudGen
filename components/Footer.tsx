import Image from "next/image";
import Link from "next/link";
import { SocialLinks } from "@/components/SocialLinks";
import { WhatsAppLink } from "@/components/WhatsAppChat";
import { CORE_SOLUTION_LINKS, SOLUTIONS } from "@/lib/solutions";
import { site } from "@/lib/site";

export function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[#eef2f6]">
      <div className="shell grid gap-8 py-10 md:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Image
              src={site.logo}
              alt="Smart Patrol logo"
              width={52}
              height={52}
              className="h-[52px] w-[52px] object-contain"
            />
            <div>
              <p className="display text-xl font-extrabold uppercase">{site.company}</p>
              <p className="mt-1 whitespace-nowrap text-[11px] leading-snug text-[var(--steel)] sm:text-sm">
                {site.productLine}
              </p>
              <p className="mt-1 text-sm text-[var(--steel)]">{site.appName} workforce app</p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--steel)]">
            Smart Patrol packages for attendance, QR code checkpoint scan, visitor management,
            vehicle management, incident management, then CCTV AI surveillance — from Madurai, India.
          </p>
          <SocialLinks className="mt-5" />
          <p className="mt-4 text-xs text-[var(--steel)]">
            Copyright © {new Date().getFullYear()} {site.company}
          </p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
            Pages
          </p>
          <div className="mt-3 flex flex-col gap-2 text-sm font-semibold">
            <Link href="/">Home</Link>
            <Link href="/solutions">Solutions</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/testimonials">Customers</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/blog">Guides</Link>
            <Link href="/industries">Industries</Link>
            <Link href="/regions">Regions</Link>
            <Link href="/campaigns/cctv-ai">CCTV AI solutions</Link>
            <Link href="/demo">Book a demo</Link>
            <Link href="/app">Get the app</Link>
            <Link href="/privacy">Privacy policy</Link>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
            Solutions
          </p>
          <div className="mt-3 flex flex-col gap-2 text-sm font-semibold">
            {CORE_SOLUTION_LINKS.map((item) => (
              <Link key={item.href} href={item.href}>
                {item.label}
              </Link>
            ))}
            {SOLUTIONS.filter((solution) => solution.href?.startsWith("/campaigns/")).map((solution) => (
              <Link key={solution.id} href={solution.href!}>
                {solution.name.replace(" — SOS Alerts", "")}
              </Link>
            ))}
            <Link href="/solutions/vision-ai-cctv">Vision AI CCTV</Link>
            <Link href="/pricing" className="text-[var(--teal-deep)]">
              All packages →
            </Link>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
            Contact
          </p>
          <div className="mt-3 space-y-2 text-sm">
            <p>
              <a className="font-semibold text-[var(--teal-deep)]" href={site.phoneHref}>
                {site.phone}
              </a>
            </p>
            <p>
              <WhatsAppLink className="font-semibold text-[var(--teal-deep)]">
                Chat on WhatsApp
              </WhatsAppLink>
            </p>
            <p>
              <a
                className="font-semibold text-[var(--teal-deep)]"
                href={`mailto:${site.email}`}
              >
                {site.email}
              </a>
            </p>
            <p className="text-[var(--steel)]">{site.address}</p>
            <p>
              <a
                className="font-semibold text-[var(--teal-deep)]"
                href={site.companyUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                cloudgentechnologies.com
              </a>
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
