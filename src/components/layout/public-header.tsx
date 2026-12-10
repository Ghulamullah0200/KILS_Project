"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, GraduationCap } from "lucide-react";
import { clsx } from "clsx";

interface PublicHeaderProps {
  user?: {
    name: string;
    role: string;
  } | null;
}

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/3c-test", label: "3C Test" },
  { href: "/contact", label: "Contact Us" },
];

export function PublicHeader({ user }: PublicHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const dashboardHref =
    user?.role === "ADMIN" ? "/admin" : user?.role === "HR" ? "/hr" : "/dashboard";

  return (
    <header className="bg-navy text-white border-b border-navy-700">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 text-white hover:opacity-95">
            <span className="flex h-9 w-9 items-center justify-center rounded border border-white/25 bg-navy-800">
              <GraduationCap className="h-5 w-5 text-white" strokeWidth={1.5} />
            </span>
            <div className="leading-tight">
              <span className="block font-serif text-base font-bold tracking-tight">
                KILS
              </span>
              <span className="hidden sm:block text-[11px] text-white/75 tracking-wide uppercase">
                Innovate | Build | Scale
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={clsx(
                    "text-sm font-medium transition-colors py-1 border-b-2",
                    active
                      ? "text-white border-teal"
                      : "text-white/80 border-transparent hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <Link
                href={dashboardHref}
                className="rounded bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-hover transition-colors"
              >
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded border border-white/30 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="rounded bg-teal px-4 py-1.5 text-sm font-semibold text-white hover:bg-teal-hover transition-colors"
                >
                  Register
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="md:hidden rounded p-2 text-white hover:bg-navy-800"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" strokeWidth={1.5} />
            ) : (
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            )}
          </button>
        </div>

        {mobileOpen && (
          <nav
            className="md:hidden border-t border-navy-700 py-4 space-y-2"
            aria-label="Mobile navigation"
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="block rounded px-3 py-2 text-sm font-medium text-white/90 hover:bg-navy-800"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-navy-700 flex flex-col gap-2">
              {user ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="rounded bg-teal px-4 py-2 text-center text-sm font-semibold text-white"
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded border border-white/30 px-4 py-2 text-center text-sm font-semibold text-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileOpen(false)}
                    className="rounded bg-teal px-4 py-2 text-center text-sm font-semibold text-white"
                  >
                    Register
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
