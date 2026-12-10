import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentDbUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Terms of Service",
};

export default async function TermsPage() {
  const user = await getCurrentDbUser();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicHeader user={user ? { name: user.name, role: user.role } : null} />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-12">
        <Card>
          <CardContent className="p-6 sm:p-8 space-y-4 text-sm text-ink leading-relaxed">
            <h1 className="font-serif text-3xl font-bold text-navy">Terms of Service</h1>
            <p className="text-xs text-muted">Effective Prototype Notice &middot; KILS Platform</p>
            <p>
              By creating an account on Kryzora Institute of Learning Skills (KILS), you agree to
              uphold academic honesty and professional conduct across assessments, evidence uploads,
              Student Pools, and peer reviews.
            </p>
            <h2 className="font-serif text-lg font-semibold text-navy pt-2">
              1. Assessment Integrity
            </h2>
            <p>
              3C Tests are individual timed evaluations. Attempting to bypass timers, submit
              fabricated evidence, or manipulate peer reviews may result in account restriction or
              blocking by an administrator.
            </p>
            <h2 className="font-serif text-lg font-semibold text-navy pt-2">
              2. HR &amp; Recruiter Conduct
            </h2>
            <p>
              HR accounts require administrator approval before accessing candidate search. Revealed
              student contact information may only be used for legitimate hiring outreach.
            </p>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
