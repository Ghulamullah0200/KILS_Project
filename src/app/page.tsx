import Link from "next/link";
import { BookOpen, ClipboardCheck, Users, Share2, CheckCircle2, ArrowRight } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent } from "@/components/ui/card";
import { getCurrentDbUser } from "@/lib/guards";

export const dynamic = "force-dynamic";

const steps = [
  {
    number: "01",
    title: "Learn & Record Knowledge",
    description:
      "Add your target skills and log courses, certificates, or hands-on projects from any learning platform in one structured academic record.",
    icon: BookOpen,
  },
  {
    number: "02",
    title: "Take the 3C Test",
    description:
      "Complete timed skill assessments measuring Cognitive logic, Comprehensive depth, and Confidence calibration to earn a verified level.",
    icon: ClipboardCheck,
  },
  {
    number: "03",
    title: "Join a Student Pool",
    description:
      "Collaborate in real SDLC cohorts as a Developer, Designer, Analyst, Tester, DevOps, Documentation, or Project Manager.",
    icon: Users,
  },
  {
    number: "04",
    title: "Share Your Dashboard",
    description:
      "Publish a clean, verified dashboard at kils/username that replaces ad-hoc portfolios for peer reviewers and hiring teams.",
    icon: Share2,
  },
];

export default async function HomePage() {
  const user = await getCurrentDbUser();

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicHeader user={user ? { name: user.name, role: user.role } : null} />

      <main className="flex-1">
        {/* Institutional Hero */}
        <section className="bg-white border-b border-line">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-teal">
                Kryzora Institute of Learning Skills &middot; Innovate | Build | Scale
              </p>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold text-navy mt-3 leading-tight">
                One verified skill record. No portfolio website required.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-ink leading-relaxed">
                Students learn across courses, videos, and certificates, yet lack a single,
                trustworthy proof of what they can actually do. KILS brings your evidence, timed
                3C assessments, and real SDLC team contributions into one shareable dashboard.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  href={user ? "/dashboard" : "/register"}
                  className="inline-flex items-center gap-2 rounded bg-teal px-6 py-3 text-sm font-semibold text-white hover:bg-teal-hover transition-colors"
                >
                  {user ? "Open Your Dashboard" : "Create Student Account"}
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Link>
                <Link
                  href="/3c-test"
                  className="inline-flex items-center rounded border border-line bg-white px-6 py-3 text-sm font-semibold text-navy hover:bg-canvas transition-colors"
                >
                  How the 3C Test Works
                </Link>
                <Link
                  href="/aarav-mehta"
                  className="text-sm font-semibold text-teal hover:underline px-2 py-2"
                >
                  View Sample Skill Dashboard &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* How it works in 4 steps */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-14">
          <div className="max-w-2xl mb-8">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-navy">
              How KILS Works in Four Steps
            </h2>
            <p className="text-sm sm:text-base text-muted mt-2">
              A disciplined pathway from self-paced learning to employer-ready verification.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <Card key={step.number}>
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold tracking-wider text-teal uppercase">
                        Step {step.number}
                      </span>
                      <Icon className="h-5 w-5 text-navy" strokeWidth={1.5} />
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-navy">{step.title}</h3>
                    <p className="mt-2 text-sm text-muted leading-relaxed">{step.description}</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* The "No Portfolio Needed" Promise & 3C Explained */}
        <section className="bg-white border-y border-line">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal">
                The KILS Promise
              </p>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-navy mt-2">
                Replace fragmented links with a standardized technical record
              </h2>
              <p className="mt-3 text-sm sm:text-base text-ink leading-relaxed">
                Instead of maintaining custom portfolio templates or sending scattered PDFs, every
                student receives a structured public profile at{" "}
                <code className="rounded bg-canvas px-1.5 py-0.5 text-xs border border-line">
                  /username
                </code>{" "}
                with granular privacy controls.
              </p>
              <ul className="mt-5 space-y-3 text-sm text-ink">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>
                    Server-proctored, timed 3C evaluations with 7-day retake discipline.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>
                    Admin-verified certificates, courses, and project submissions.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>
                    Peer reviews from qualified students and controlled HR contact opt-in.
                  </span>
                </li>
              </ul>
            </div>

            <Card className="bg-canvas">
              <CardContent className="p-6 sm:p-8 space-y-5">
                <div>
                  <h3 className="font-serif text-xl font-bold text-navy">
                    The 3C Assessment Framework
                  </h3>
                  <p className="text-sm text-muted mt-1">
                    Every skill level is computed from three complementary dimensions:
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="rounded border border-line bg-white p-4">
                    <h4 className="font-serif text-base font-semibold text-navy">
                      1. Cognitive
                    </h4>
                    <p className="text-sm text-muted mt-1">
                      Evaluates applied debugging, logic, trade-off reasoning, and problem-solving
                      under realistic constraints.
                    </p>
                  </div>
                  <div className="rounded border border-line bg-white p-4">
                    <h4 className="font-serif text-base font-semibold text-navy">
                      2. Comprehensive
                    </h4>
                    <p className="text-sm text-muted mt-1">
                      Measures foundational breadth and technical depth across core domain standards.
                    </p>
                  </div>
                  <div className="rounded border border-line bg-white p-4">
                    <h4 className="font-serif text-base font-semibold text-navy">
                      3. Confidence (Calibration)
                    </h4>
                    <p className="text-sm text-muted mt-1">
                      Before each answer you rate your confidence (Low, Medium, High). Your score
                      reflects how accurately your certainty matches real performance.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
          <div className="rounded border border-line bg-navy text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h2 className="font-serif text-2xl font-bold text-white">
                Ready to build a verifiable skill profile?
              </h2>
              <p className="text-sm text-white/80 mt-2 max-w-xl">
                Register as a Student to document your skills and take the 3C Test, or apply as an
                HR Recruiter to discover vetted candidates.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link
                href="/register"
                className="rounded bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-hover transition-colors"
              >
                Register Now
              </Link>
              <Link
                href="/contact"
                className="rounded border border-white/30 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 transition-colors"
              >
                Contact Us
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
