import Image from "next/image";
import Link from "next/link";
import { SocialLinks } from "@/components/SocialLinks";
import { WhatsAppLink } from "@/components/WhatsAppChat";
import { PRODUCT_PILLARS } from "@/lib/seo";
import { SOLUTIONS } from "@/lib/solutions";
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
              <p className="mt-1 text-sm text-[var(--steel)]">
                {site.product} · {site.appName} workforce app
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--steel)]">
            Smart Patrol packages for attendance, checkpoints, visitors, ANPR vehicle gates,
            Vision AI, CCTV AI surveillance, industry apps and custom builds — from Madurai, India.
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
            <Link href="/about">About Us</Link>
            <Link href="/solutions">Product</Link>
            <Link href="/regions">Regions — APAC, EMEA & US</Link>
            <Link href="/campaigns">Campaigns</Link>
            <Link href="/industries">Industries</Link>
            <Link href="/testimonials">Testimonials</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/blog">Guides</Link>
            <Link href="/regions/malaysia">Malaysia</Link>
            <Link href="/regions/singapore">Singapore</Link>
            <Link href="/regions/australia">Australia</Link>
            <Link href="/regions/united-arab-emirates">UAE</Link>
            <Link href="/regions/united-kingdom">UK</Link>
            <Link href="/regions/united-states">USA</Link>
            <Link href="/regions/germany">Germany</Link>
            <Link href="/regions/canada">Canada</Link>
            <Link href="/blog/best-guard-tour-app-india">
              Best guard tour app India
            </Link>
            <Link href="/blog/security-guard-management-software-india">
              Guard management software
            </Link>
            <Link href="/blog/guard-tour-system-malaysia-singapore">
              Guard tour Malaysia & Singapore
            </Link>
            <Link href="/blog/guard-tour-software-uae-saudi">
              Guard tour UAE & Saudi
            </Link>
            <Link href="/blog/best-guard-tour-app-usa">
              Best guard tour app USA
            </Link>
            <Link href="/contact">Contact</Link>
            <Link href="/app">Get the App</Link>
            <Link href="/demo">Book a Demo</Link>
            <Link href="/privacy">Privacy Policy</Link>
          </div>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--steel)]">
            Solutions
          </p>
          <div className="mt-3 flex flex-col gap-2 text-sm font-semibold">
            {PRODUCT_PILLARS.map((pillar) => (
              <Link key={pillar.slug} href={`/solutions/${pillar.slug}`}>
                {pillar.h1.split(" for ")[0]}
              </Link>
            ))}
            {SOLUTIONS.filter((solution) => solution.href).map((solution) => (
              <Link key={solution.id} href={solution.href!}>
                {solution.name.replace(" — SOS Alerts", "")}
              </Link>
            ))}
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
