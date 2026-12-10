import Link from "next/link";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentDbUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "3C Test Explained",
  description: "Understand Cognitive, Comprehensive, and Confidence calibration scoring on KILS.",
};

export default async function ThreeCTestExplainedPage() {
  const user = await getCurrentDbUser();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicHeader user={user ? { name: user.name, role: user.role } : null} />
      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 py-12 space-y-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal">
            Assessment Methodology
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-navy mt-2">
            The 3C Test: Cognitive, Comprehensive &amp; Confidence
          </h1>
          <p className="mt-3 text-base text-muted">
            Timed, server-proctored skill verification designed to measure what you know and how
            accurately you gauge your own certainty.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card>
            <CardContent className="p-6">
              <p className="text-xs font-bold uppercase text-teal">40% Weight</p>
              <h2 className="font-serif text-xl font-bold text-navy mt-1">Cognitive</h2>
              <p className="text-sm text-muted mt-2 leading-relaxed">
                Scenario-based reasoning, root-cause debugging, architectural trade-offs, and
                analytical problem solving.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-xs font-bold uppercase text-teal">40% Weight</p>
              <h2 className="font-serif text-xl font-bold text-navy mt-1">Comprehensive</h2>
              <p className="text-sm text-muted mt-2 leading-relaxed">
                Core principles, standards, security practices, and technical depth across the
                selected skill track.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <p className="text-xs font-bold uppercase text-teal">20% Weight</p>
              <h2 className="font-serif text-xl font-bold text-navy mt-1">Confidence</h2>
              <p className="text-sm text-muted mt-2 leading-relaxed">
                Before each answer, you rate confidence (Low, Medium, High). Calibration rewards
                accurate certainty and penalizes overconfidence.
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8 space-y-4">
            <h2 className="font-serif text-xl font-bold text-navy">
              Scoring Tiers &amp; Integrity Rules
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line text-muted">
                    <th className="py-2.5 pr-4 font-semibold">Overall 3C Score</th>
                    <th className="py-2.5 pr-4 font-semibold">Assigned Level</th>
                    <th className="py-2.5 font-semibold">Privileges</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  <tr>
                    <td className="py-2.5 pr-4 tabular-nums">0 – 49</td>
                    <td className="py-2.5 pr-4 font-semibold text-navy">Beginner</td>
                    <td className="py-2.5 text-muted">Foundational roadmap &amp; pool participation</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 tabular-nums">50 – 69</td>
                    <td className="py-2.5 pr-4 font-semibold text-navy">Intermediate</td>
                    <td className="py-2.5 text-muted">Unlocks Peer Reviewer Mode</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 tabular-nums">70 – 84</td>
                    <td className="py-2.5 pr-4 font-semibold text-navy">Advanced</td>
                    <td className="py-2.5 text-muted">Reviewer Mode &amp; advanced pool leadership</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-4 tabular-nums">85 – 100</td>
                    <td className="py-2.5 pr-4 font-semibold text-navy">Professional</td>
                    <td className="py-2.5 text-muted">Top-tier verified distinction</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted pt-2">
              Tests are strictly timed on the server (15 minutes per attempt). Late submissions are
              rejected, answer keys never leave the server, and retakes open 7 days after your last
              completed submission.
            </p>
          </CardContent>
        </Card>

        <div>
          <Link
            href={user ? "/dashboard/test" : "/register"}
            className="inline-block rounded bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-hover"
          >
            {user ? "Go to 3C Test Center" : "Register to Take a 3C Test"}
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
