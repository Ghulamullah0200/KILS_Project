import Link from "next/link";
import { Clock } from "lucide-react";
import { signOut } from "@/lib/auth";
import { requireUser } from "@/lib/guards";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function HRPendingPage() {
  const user = await requireUser();

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <Card className="max-w-md w-full">
        <CardContent className="p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded border border-warning/40 bg-warning-light text-warning">
            <Clock className="h-6 w-6" strokeWidth={1.5} />
          </div>
          <h1 className="font-serif text-2xl font-bold text-navy">
            HR Account Pending Approval
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Hello <strong>{user.name}</strong>. Your HR / Recruiter registration is currently{" "}
            <strong>Pending</strong> administrator verification. You will receive an email
            notification once approved.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/contact"
              className="rounded border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-canvas"
            >
              Contact Us
            </Link>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/login" });
              }}
            >
              <button
                type="submit"
                className="rounded bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Sign Out
              </button>
            </form>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
