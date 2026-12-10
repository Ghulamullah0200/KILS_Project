"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled application error:", error);
  }, [error]);

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardContent className="p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-danger">
            System Error
          </p>
          <h1 className="font-serif text-2xl font-bold text-navy mt-2">
            Something went wrong
          </h1>
          <p className="text-sm text-muted mt-2">
            An unexpected error occurred while loading this page. Please try again or return to
            the home page.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button onClick={reset} variant="primary">
              Try Again
            </Button>
            <Link
              href="/"
              className="rounded border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas"
            >
              Return Home
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
