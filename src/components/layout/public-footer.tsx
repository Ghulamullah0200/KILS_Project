import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-white mt-auto">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-serif text-base font-semibold text-navy">
              Kryzora Institute of Learning Skills (KILS)
            </p>
            <p className="text-xs text-muted mt-1">
              Innovate | Build | Scale — Verified student skill credentials.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-5 text-sm" aria-label="Footer navigation">
            <Link href="/about" className="text-muted hover:text-teal transition-colors">
              About
            </Link>
            <Link href="/3c-test" className="text-muted hover:text-teal transition-colors">
              3C Test
            </Link>
            <Link href="/contact" className="text-muted hover:text-teal transition-colors">
              Contact Us
            </Link>
            <Link href="/privacy" className="text-muted hover:text-teal transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-muted hover:text-teal transition-colors">
              Terms
            </Link>
          </nav>
        </div>
        <div className="mt-6 border-t border-line pt-4 text-xs text-muted flex flex-col sm:flex-row justify-between gap-2">
          <span>&copy; {new Date().getFullYear()} Kryzora Institute of Learning Skills.</span>
          <span>All inquiries are handled via our Contact Us form.</span>
        </div>
      </div>
    </footer>
  );
}
