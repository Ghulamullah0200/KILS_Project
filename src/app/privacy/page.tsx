import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentDbUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Privacy Policy",
};

export default async function PrivacyPage() {
  const user = await getCurrentDbUser();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicHeader user={user ? { name: user.name, role: user.role } : null} />
      <main className="flex-1 mx-auto max-w-3xl w-full px-4 sm:px-6 py-12">
        <Card>
          <CardContent className="p-6 sm:p-8 space-y-4 text-sm text-ink leading-relaxed">
            <h1 className="font-serif text-3xl font-bold text-navy">Privacy Policy</h1>
            <p className="text-xs text-muted">Effective Prototype Notice &middot; KILS Platform</p>
            <p>
              Kryzora Institute of Learning Skills (KILS) collects only the information needed to
              operate student skill records, 3C assessments, peer reviews, and approved recruiter
              discovery.
            </p>
            <h2 className="font-serif text-lg font-semibold text-navy pt-2">
              1. Public Dashboard Visibility
            </h2>
            <p>
              Students choose which sections (Overview, Skills, Evidence, Pools, Reviews) appear
              on their public URL. Private fields and contact details are never exposed on public
              pages.
            </p>
            <h2 className="font-serif text-lg font-semibold text-navy pt-2">
              2. HR Contact Reveals
            </h2>
            <p>
              LinkedIn URLs and contact email addresses are hidden from HR accounts unless a
              student explicitly opts in. Every contact reveal by an approved HR user is recorded in
              an administrative audit log.
            </p>
            <h2 className="font-serif text-lg font-semibold text-navy pt-2">
              3. Security &amp; Retention
            </h2>
            <p>
              Passwords are stored using salted bcrypt hashes, session tokens use httpOnly cookies,
              and password reset links expire automatically after 30 minutes.
            </p>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
