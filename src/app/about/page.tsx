import Link from "next/link";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentDbUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "About KILS",
  description: "Mission and academic architecture of Kryzora Institute of Learning Skills.",
};

export default async function AboutPage() {
  const user = await getCurrentDbUser();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicHeader user={user ? { name: user.name, role: user.role } : null} />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 py-12 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal">About KILS</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-navy mt-2">
            Kryzora Institute of Learning Skills
          </h1>
          <p className="mt-3 text-base text-muted">
            Innovate | Build | Scale — bridging independent learning and verified technical readiness.
          </p>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8 space-y-5 text-sm sm:text-base text-ink leading-relaxed">
            <p>
              Modern students acquire practical skills across university lectures, open courseware,
              documentation, and independent tutorials. However, employers and peer mentors still
              struggle to evaluate unstructured self-reported resumes.
            </p>
            <p>
              KILS provides a unified academic ledger: students record learning evidence, validate
              depth and calibration through the server-timed <strong>3C Test</strong>, practice
              teamwork inside <strong>SDLC Student Pools</strong>, and publish a controlled public
              Skill Dashboard at{" "}
              <code className="rounded bg-canvas px-1.5 py-0.5 text-xs border border-line">
                /username
              </code>
              .
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="rounded border border-line bg-canvas p-4">
                <h2 className="font-serif text-base font-semibold text-navy">Students</h2>
                <p className="text-xs text-muted mt-1">
                  Track roadmaps, verify certificates, join SDLC sprints, and share proof safely.
                </p>
              </div>
              <div className="rounded border border-line bg-canvas p-4">
                <h2 className="font-serif text-base font-semibold text-navy">Peer Reviewers</h2>
                <p className="text-xs text-muted mt-1">
                  Unlocked at Intermediate+ 3C level to deliver structured strengths and growth gaps.
                </p>
              </div>
              <div className="rounded border border-line bg-canvas p-4">
                <h2 className="font-serif text-base font-semibold text-navy">HR Teams</h2>
                <p className="text-xs text-muted mt-1">
                  Admin-approved recruiters search verified scores and request opt-in contact details.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-4">
          <Link
            href="/register"
            className="rounded bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-hover"
          >
            Join KILS
          </Link>
          <Link
            href="/contact"
            className="rounded border border-line bg-white px-5 py-2.5 text-sm font-semibold text-navy hover:bg-canvas"
          >
            Contact Us
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
