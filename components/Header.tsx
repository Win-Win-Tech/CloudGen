"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { nav, site } from "@/lib/site";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-white/95 backdrop-blur">
      <div className="mx-auto flex min-h-[4.25rem] w-full max-w-6xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-3" aria-label={`${site.company} home`}>
          <Image
            src={site.logo}
            alt="Smart Patrol logo"
            width={40}
            height={40}
            className="h-10 w-10 shrink-0 object-contain"
            priority
          />
          <span className="min-w-0">
            <span className="display block text-sm font-extrabold tracking-wide text-[var(--ink)] sm:text-[15px]">
              {site.company}
            </span>
            <span className="mt-0.5 block whitespace-nowrap text-[10px] font-semibold leading-none tracking-tight text-[var(--navy)] sm:text-[11px] lg:text-xs">
              {site.productLine}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {nav.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-[var(--mist)] text-[var(--teal-deep)]"
                    : "text-[var(--navy)] hover:bg-[var(--mist)] hover:text-[var(--teal-deep)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link href="/demo" className="btn-primary ml-2 whitespace-nowrap">
            Book a demo
          </Link>
        </nav>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[var(--line)] lg:hidden"
          aria-expanded={open}
          aria-label="Toggle menu"
          onClick={() => setOpen((v) => !v)}
        >
          <span className="sr-only">Menu</span>
          <div className="space-y-1.5">
            <span className="block h-0.5 w-5 bg-[var(--ink)]" />
            <span className="block h-0.5 w-5 bg-[var(--ink)]" />
            <span className="block h-0.5 w-5 bg-[var(--ink)]" />
          </div>
        </button>
      </div>

      {open ? (
        <div className="border-t border-[var(--line)] bg-white lg:hidden">
          <div className="shell flex flex-col gap-1 py-3">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-md px-3 py-2.5 text-sm font-semibold text-[var(--navy)]"
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/demo"
              className="btn-primary mt-2"
              onClick={() => setOpen(false)}
            >
              Book a demo
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
