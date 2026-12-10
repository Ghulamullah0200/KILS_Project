import Link from "next/link";
import { ExternalLink, Award, UserCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { ReviewModal } from "@/components/reviewer/review-modal";
import { requireReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { MAX_WEEKLY_REVIEWS, SKILL_LEVEL_LABELS } from "@/lib/constants";
import type { SkillLevel } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function ReviewerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ skill?: string; level?: string; page?: string }>;
}) {
  const reviewer = await requireReviewerPage();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || "1") || 1);
  const pageSize = 8;

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [skills, weeklyReviewsCount, reputationAgg, givenReviews] = await Promise.all([
    prisma.skill.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.review.count({
      where: { reviewerId: reviewer.id, createdAt: { gte: sevenDaysAgo } },
    }),
    prisma.review.aggregate({
      where: { reviewerId: reviewer.id },
      _sum: { helpfulCount: true },
      _count: { id: true },
    }),
    prisma.review.findMany({
      where: { reviewerId: reviewer.id },
      include: {
        student: { select: { name: true, username: true } },
        skill: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  const skillFilter = params.skill || "";
  const levelFilter = (params.level || "") as SkillLevel | "";

  const whereClause = {
    id: { not: reviewer.id },
    role: { in: ["STUDENT" as const, "REVIEWER" as const] },
    status: "ACTIVE" as const,
    ...(skillFilter || levelFilter
      ? {
          userSkills: {
            some: {
              ...(skillFilter ? { skillId: skillFilter } : {}),
              ...(levelFilter ? { level: levelFilter } : {}),
            },
          },
        }
      : {}),
  };

  const [totalStudents, students] = await Promise.all([
    prisma.user.count({ where: whereClause }),
    prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        username: true,
        qualificationLevel: true,
        currentRoleTitle: true,
        userSkills: {
          include: { skill: { select: { id: true, name: true } } },
          orderBy: { overallScore: "desc" },
        },
        _count: { select: { evidences: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalStudents / pageSize));
  const reputationScore = reputationAgg._sum.helpfulCount ?? 0;
  const quotaRemaining = Math.max(0, MAX_WEEKLY_REVIEWS - weeklyReviewsCount);

  return (
    <DashboardShell
      user={reviewer}
      title="Reviewer Workspace"
      subtitle="Evaluate peer dashboards, highlight strengths, and recommend structured tracks."
    >
      <div className="space-y-6">
        {/* Reviewer stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted">Reviewer Reputation</p>
                <p className="text-2xl font-bold text-navy tabular-nums mt-0.5">
                  {reputationScore} helpful votes
                </p>
              </div>
              <Award className="h-5 w-5 text-teal" strokeWidth={1.5} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs text-muted">Weekly Review Quota</p>
                <p className="text-2xl font-bold text-navy tabular-nums mt-0.5">
                  {weeklyReviewsCount} / {MAX_WEEKLY_REVIEWS} used
                </p>
              </div>
              <UserCheck className="h-5 w-5 text-navy" strokeWidth={1.5} />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">Total Reviews Published</p>
              <p className="text-2xl font-bold text-navy tabular-nums mt-0.5">
                {reputationAgg._count.id}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Filter bar */}
        <Card>
          <CardContent className="p-4">
            <form method="GET" className="flex flex-wrap items-end gap-3">
              <div>
                <label htmlFor="skill" className="block text-xs font-semibold text-ink mb-1">
                  Skill Track
                </label>
                <select
                  id="skill"
                  name="skill"
                  defaultValue={skillFilter}
                  className="rounded border border-line bg-white px-3 py-1.5 text-sm text-ink"
                >
                  <option value="">All Skills</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="level" className="block text-xs font-semibold text-ink mb-1">
                  3C Level
                </label>
                <select
                  id="level"
                  name="level"
                  defaultValue={levelFilter}
                  className="rounded border border-line bg-white px-3 py-1.5 text-sm text-ink"
                >
                  <option value="">All Levels</option>
                  {(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"] as const).map(
                    (lvl) => (
                      <option key={lvl} value={lvl}>
                        {SKILL_LEVEL_LABELS[lvl]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <button
                type="submit"
                className="rounded bg-navy px-4 py-1.5 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Filter
              </button>
              <Link
                href="/reviewer"
                className="rounded border border-line bg-white px-4 py-1.5 text-sm font-semibold text-ink hover:bg-canvas"
              >
                Reset
              </Link>
            </form>
          </CardContent>
        </Card>

        {/* Student list */}
        {students.length === 0 ? (
          <EmptyState
            title="No matching students found"
            description="Adjust the skill or level filters to browse other public dashboards."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {students.map((st) => (
              <Card key={st.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle>{st.name}</CardTitle>
                    <CardDescription>
                      @{st.username} &middot; {st.currentRoleTitle}
                    </CardDescription>
                  </div>
                  <Link
                    href={`/${st.username}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
                  >
                    <span>Public Profile</span>
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {st.userSkills.length === 0 ? (
                      <span className="text-xs text-muted">No skills listed yet</span>
                    ) : (
                      st.userSkills.map((us) => (
                        <Badge key={us.id} variant="teal">
                          {us.skill.name}: {SKILL_LEVEL_LABELS[us.level]} ({us.overallScore})
                        </Badge>
                      ))
                    )}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-line">
                    <span className="text-xs text-muted">
                      {st._count.evidences} evidence items
                    </span>
                    <ReviewModal
                      studentId={st.id}
                      studentName={st.name}
                      skills={skills}
                      disabled={quotaRemaining === 0 || reviewer.status !== "ACTIVE"}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          buildHref={(p) => {
            const sp = new URLSearchParams();
            if (skillFilter) sp.set("skill", skillFilter);
            if (levelFilter) sp.set("level", levelFilter);
            sp.set("page", String(p));
            return `/reviewer?${sp.toString()}`;
          }}
        />

        {/* Recent reviews by me */}
        {givenReviews.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Your Recent Reviews</CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-line">
              {givenReviews.map((r) => (
                <div key={r.id} className="py-3 flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-semibold text-navy">
                      {r.student.name} &middot; {r.skill.name}
                    </p>
                    <p className="text-xs text-muted">Track: {r.recommendedTrack}</p>
                  </div>
                  <Badge variant="default">{r.helpfulCount} helpful</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}
