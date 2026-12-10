import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  currentPage,
  totalPages,
  buildHref,
}: {
  currentPage: number;
  totalPages: number;
  buildHref: (page: number) => string;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      className="flex items-center justify-between border-t border-line pt-4 mt-4 text-sm"
      aria-label="Pagination"
    >
      <span className="text-muted">
        Page <strong className="text-ink">{currentPage}</strong> of{" "}
        <strong className="text-ink">{totalPages}</strong>
      </span>
      <div className="flex items-center gap-2">
        {currentPage > 1 ? (
          <Link
            href={buildHref(currentPage - 1)}
            className="inline-flex items-center gap-1 rounded border border-line bg-white px-3 py-1.5 font-medium text-ink hover:bg-canvas"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            Previous
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 rounded border border-line bg-canvas px-3 py-1.5 font-medium text-muted opacity-60">
            <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
            Previous
          </span>
        )}
        {currentPage < totalPages ? (
          <Link
            href={buildHref(currentPage + 1)}
            className="inline-flex items-center gap-1 rounded border border-line bg-white px-3 py-1.5 font-medium text-ink hover:bg-canvas"
          >
            Next
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1 rounded border border-line bg-canvas px-3 py-1.5 font-medium text-muted opacity-60">
            Next
            <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
          </span>
        )}
      </div>
    </nav>
  );
}
