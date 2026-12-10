import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardContent className="p-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal">404</p>
          <h1 className="font-serif text-2xl font-bold text-navy mt-2">Page not found</h1>
          <p className="text-sm text-muted mt-2">
            The page or public skill dashboard you requested does not exist or is unavailable.
          </p>
          <div className="mt-6">
            <Link
              href="/"
              className="inline-block rounded bg-teal px-5 py-2 text-sm font-semibold text-white hover:bg-teal-hover"
            >
              Go to KILS Home
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
