import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  Users,
} from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SkillRadarChart } from "@/components/charts/skill-radar-chart";
import { CopyLinkButton } from "@/components/dashboard/copy-link-button";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { SKILL_LEVEL_LABELS, SDLC_ROLE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function StudentOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const user = await requireStudentOrReviewerPage();
  const params = await searchParams;

  const [profile, userSkills, evidences, attempts, poolMemberships, reviewsReceived] =
    await Promise.all([
      prisma.profile.findUnique({
        where: { userId: user.id },
        select: { headline: true, openToOpportunities: true },
      }),
      prisma.userSkill.findMany({
        where: { userId: user.id },
        include: { skill: { select: { id: true, name: true } } },
        orderBy: { overallScore: "desc" },
      }),
      prisma.evidence.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 4,
        select: { id: true, title: true, type: true, status: true, createdAt: true },
      }),
      prisma.testAttempt.findMany({
        where: { userId: user.id, submittedAt: { not: null } },
        include: { skill: { select: { name: true } } },
        orderBy: { submittedAt: "desc" },
        take: 4,
      }),
      prisma.poolMember.findMany({
        where: { userId: user.id },
        include: { pool: { select: { id: true, title: true } } },
        orderBy: { joinedAt: "desc" },
      }),
      prisma.review.count({ where: { studentId: user.id } }),
    ]);

  const assessedSkills = userSkills.filter((s) => s.level !== "UNASSESSED");
  const avgCognitive =
    assessedSkills.length > 0
      ? Math.round(
          assessedSkills.reduce((acc, s) => acc + s.cognitiveScore, 0) / assessedSkills.length
        )
      : 0;
  const avgComprehensive =
    assessedSkills.length > 0
      ? Math.round(
          assessedSkills.reduce((acc, s) => acc + s.comprehensiveScore, 0) / assessedSkills.length
        )
      : 0;
  const avgConfidence =
    assessedSkills.length > 0
      ? Math.round(
          assessedSkills.reduce((acc, s) => acc + s.confidenceScore, 0) / assessedSkills.length
        )
      : 0;

  const topSkill = assessedSkills[0];
  const overallLevelLabel = topSkill
    ? SKILL_LEVEL_LABELS[topSkill.level] || topSkill.level
    : "Unassessed";

  const radarData =
    assessedSkills.length > 0
      ? [
          { subject: "Cognitive", score: avgCognitive, fullMark: 100 },
          { subject: "Comprehensive", score: avgComprehensive, fullMark: 100 },
          { subject: "Confidence", score: avgConfidence, fullMark: 100 },
          ...assessedSkills.slice(0, 3).map((s) => ({
            subject: s.skill.name,
            score: s.overallScore,
            fullMark: 100,
          })),
        ]
      : [];

  let nextStep = {
    title: "Share your public skill dashboard",
    description: "Your profile is active. Copy your public URL and share it with mentors or recruiters.",
    href: "/dashboard/privacy",
    cta: "Manage Sharing",
  };

  if (userSkills.length === 0) {
    nextStep = {
      title: "Add your first learning skill",
      description: "Choose a domain such as Web Development or UI/UX Design to unlock roadmaps and 3C tests.",
      href: "/dashboard/skills",
      cta: "Add a Skill",
    };
  } else if (assessedSkills.length === 0) {
    nextStep = {
      title: "Take your first 3C Test",
      description: "Verify your skill level across Cognitive, Comprehensive, and Confidence dimensions.",
      href: "/dashboard/test",
      cta: "Start 3C Test",
    };
  } else if (evidences.length === 0) {
    nextStep = {
      title: "Upload course or project evidence",
      description: "Attach certificates or project links so reviewers and admins can verify your work.",
      href: "/dashboard/evidence",
      cta: "Add Evidence",
    };
  } else if (poolMemberships.length === 0) {
    nextStep = {
      title: "Join an SDLC Student Pool",
      description: "Select an SDLC role and collaborate on a team project brief.",
      href: "/dashboard/pools",
      cta: "Browse Pools",
    };
  }

  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/${user.username}`;

  return (
    <DashboardShell
      user={user}
      title="Student Overview"
      subtitle="Your verified learning record, 3C assessment telemetry, and next steps."
    >
      <div className="space-y-6">
        {params.notice === "reviewer-locked" && (
          <div
            role="status"
            className="rounded border border-warning/40 bg-warning-light px-4 py-3 text-sm text-ink"
          >
            <strong className="font-semibold text-warning">Reviewer Mode Locked:</strong> Pass any
            3C Test at <strong>Intermediate</strong> level or higher (score 50+) to unlock peer
            reviewing.
          </div>
        )}

        {/* Profile summary card */}
        <Card>
          <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-serif text-2xl font-bold text-navy">{user.name}</h2>
                <Badge variant={topSkill ? "teal" : "default"}>
                  Overall Level: {overallLevelLabel}
                </Badge>
                {user.reviewerUnlocked && <Badge variant="success">Reviewer Unlocked</Badge>}
                {profile?.openToOpportunities && (
                  <Badge variant="navy">Open to Opportunities</Badge>
                )}
              </div>
              <p className="text-sm text-ink">
                {user.currentRoleTitle} &middot; {user.qualificationLevel}
              </p>
              {profile?.headline && <p className="text-sm text-muted">{profile.headline}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <CopyLinkButton url={publicUrl} />
              <Link
                href={`/${user.username}`}
                className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-1.5 text-sm font-semibold text-navy hover:bg-canvas"
              >
                <span>Preview</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Next Recommended Step + Quick Counts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2 border-l-4 border-l-teal">
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-teal">
                  Next Recommended Step
                </p>
                <h3 className="font-serif text-lg font-bold text-navy mt-1">{nextStep.title}</h3>
                <p className="text-sm text-muted mt-1">{nextStep.description}</p>
              </div>
              <Link
                href={nextStep.href}
                className="inline-flex items-center gap-2 rounded bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-hover shrink-0"
              >
                <span>{nextStep.cta}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6 grid grid-cols-3 gap-3 text-center">
              <div>
                <p className="text-2xl font-bold text-navy tabular-nums">{userSkills.length}</p>
                <p className="text-xs text-muted mt-0.5">Skills</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-navy tabular-nums">{evidences.length}</p>
                <p className="text-xs text-muted mt-0.5">Evidence</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-navy tabular-nums">{reviewsReceived}</p>
                <p className="text-xs text-muted mt-0.5">Reviews</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 3C Score Meters & Skill Radar Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>3C Score Meters</CardTitle>
              <CardDescription>
                Average performance across your assessed skills ({assessedSkills.length} tested)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {[
                {
                  label: "Cognitive (Problem Solving)",
                  score: avgCognitive,
                  desc: "Applied logic and debugging",
                },
                {
                  label: "Comprehensive (Skill Depth)",
                  score: avgComprehensive,
                  desc: "Domain standards and breadth",
                },
                {
                  label: "Confidence (Calibration)",
                  score: avgConfidence,
                  desc: "Alignment between certainty and accuracy",
                },
              ].map((meter) => (
                <div key={meter.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-ink">{meter.label}</span>
                    <span className="font-bold text-navy tabular-nums">{meter.score} / 100</span>
                  </div>
                  <div className="h-2.5 w-full rounded bg-canvas border border-line overflow-hidden">
                    <div
                      className="h-full bg-teal transition-all"
                      style={{ width: `${meter.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted">{meter.desc}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Skill Radar</CardTitle>
              <CardDescription>
                Balance across 3C dimensions and assessed skill domains
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SkillRadarChart data={radarData} />
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent 3C Test Attempts</CardTitle>
            </CardHeader>
            <CardContent>
              {attempts.length === 0 ? (
                <p className="text-sm text-muted">No completed 3C tests yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {attempts.map((a) => (
                    <li key={a.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <ClipboardCheck className="h-4 w-4 text-teal shrink-0" strokeWidth={1.5} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">{a.skill.name}</p>
                          <p className="text-xs text-muted">
                            {a.submittedAt
                              ? formatDistanceToNow(a.submittedAt, { addSuffix: true })
                              : "Submitted"}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="navy">
                          {a.assignedLevel ? SKILL_LEVEL_LABELS[a.assignedLevel] : "Graded"}
                        </Badge>
                        <Link
                          href={`/dashboard/test/${a.id}`}
                          className="text-xs font-semibold text-teal hover:underline"
                        >
                          View
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Evidence &amp; Pools</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {evidences.length === 0 && poolMemberships.length === 0 ? (
                <p className="text-sm text-muted">
                  Add certificates/projects or join a Student Pool to record activity.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {evidences.map((ev) => (
                    <li key={ev.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {ev.status === "VERIFIED" ? (
                          <CheckCircle2
                            className="h-4 w-4 text-success shrink-0"
                            strokeWidth={1.5}
                          />
                        ) : (
                          <Award className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />
                        )}
                        <span className="text-sm text-ink truncate">{ev.title}</span>
                      </div>
                      <Badge variant={ev.status === "VERIFIED" ? "success" : "default"}>
                        {ev.status === "VERIFIED" ? "Verified" : "Unverified"}
                      </Badge>
                    </li>
                  ))}
                  {poolMemberships.map((pm) => (
                    <li key={pm.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Users className="h-4 w-4 text-teal shrink-0" strokeWidth={1.5} />
                        <Link
                          href={`/dashboard/pools/${pm.pool.id}`}
                          className="text-sm font-medium text-navy hover:text-teal truncate"
                        >
                          {pm.pool.title}
                        </Link>
                      </div>
                      <Badge variant="teal">
                        {SDLC_ROLE_LABELS[pm.sdlcRole] || pm.sdlcRole}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
