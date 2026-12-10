import Link from "next/link";
import { BookOpen, CheckCircle2, ClipboardCheck } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { AddSkillForm } from "@/components/dashboard/add-skill-form";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { SKILL_LEVEL_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

interface RoadmapStep {
  step: number;
  title: string;
  targetLevel: string;
}

const LEVEL_RANK: Record<string, number> = {
  UNASSESSED: 0,
  BEGINNER: 1,
  INTERMEDIATE: 2,
  ADVANCED: 3,
  PROFESSIONAL: 4,
};

export default async function MySkillsPage() {
  const user = await requireStudentOrReviewerPage();

  const [allSkills, userSkills, evidences] = await Promise.all([
    prisma.skill.findMany({ orderBy: { name: "asc" } }),
    prisma.userSkill.findMany({
      where: { userId: user.id },
      include: { skill: true },
      orderBy: { overallScore: "desc" },
    }),
    prisma.evidence.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const addedIds = new Set(userSkills.map((us) => us.skillId));
  const availableSkills = allSkills
    .filter((s) => !addedIds.has(s.id))
    .map((s) => ({ id: s.id, name: s.name }));

  return (
    <DashboardShell
      user={user}
      title="My Skills"
      subtitle="Manage your skill tracks, 3C levels, supporting evidence, and learning roadmaps."
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Add a Skill Track</CardTitle>
            <CardDescription>
              Select a domain to track evidence, follow its learning roadmap, and take its 3C Test.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AddSkillForm availableSkills={availableSkills} />
          </CardContent>
        </Card>

        {userSkills.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" strokeWidth={1.5} />}
            title="No skills added yet"
            description="Add a skill track above to view its roadmap and begin recording evidence."
          />
        ) : (
          <div className="space-y-5">
            {userSkills.map((us) => {
              const skillEvidences = evidences.filter((e) => e.skillId === us.skillId);
              const roadmap = (Array.isArray(us.skill.roadmap)
                ? us.skill.roadmap
                : []) as unknown as RoadmapStep[];
              const currentRank = LEVEL_RANK[us.level] ?? 0;

              return (
                <Card key={us.id}>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CardTitle>{us.skill.name}</CardTitle>
                        <Badge variant={us.level === "UNASSESSED" ? "default" : "teal"}>
                          {SKILL_LEVEL_LABELS[us.level] || us.level}
                        </Badge>
                      </div>
                      <CardDescription>{us.skill.description}</CardDescription>
                    </div>
                    <Link
                      href="/dashboard/test"
                      className="inline-flex items-center gap-1.5 rounded bg-teal px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-hover shrink-0"
                    >
                      <ClipboardCheck className="h-4 w-4" strokeWidth={1.5} />
                      <span>{us.level === "UNASSESSED" ? "Take 3C Test" : "View 3C Status"}</span>
                    </Link>
                  </CardHeader>

                  <CardContent className="space-y-6">
                    {/* 3C Scores */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                      <div className="rounded border border-line bg-canvas p-3">
                        <p className="text-xs text-muted">Overall 3C</p>
                        <p className="text-xl font-bold text-navy tabular-nums mt-0.5">
                          {us.overallScore}
                        </p>
                      </div>
                      <div className="rounded border border-line bg-canvas p-3">
                        <p className="text-xs text-muted">Cognitive</p>
                        <p className="text-xl font-bold text-navy tabular-nums mt-0.5">
                          {us.cognitiveScore}
                        </p>
                      </div>
                      <div className="rounded border border-line bg-canvas p-3">
                        <p className="text-xs text-muted">Comprehensive</p>
                        <p className="text-xl font-bold text-navy tabular-nums mt-0.5">
                          {us.comprehensiveScore}
                        </p>
                      </div>
                      <div className="rounded border border-line bg-canvas p-3">
                        <p className="text-xs text-muted">Confidence</p>
                        <p className="text-xl font-bold text-navy tabular-nums mt-0.5">
                          {us.confidenceScore}
                        </p>
                      </div>
                    </div>

                    {/* Learning Roadmap */}
                    <div>
                      <h3 className="font-serif text-sm font-semibold text-navy mb-2.5">
                        Learning Roadmap
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {roadmap.map((step) => {
                          const targetRank = LEVEL_RANK[step.targetLevel] ?? 1;
                          const achieved = currentRank >= targetRank;
                          return (
                            <div
                              key={step.step}
                              className={`rounded border p-3 text-xs ${
                                achieved
                                  ? "border-success/40 bg-success-light/40"
                                  : "border-line bg-white"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="font-semibold text-teal">
                                  Stage {step.step}
                                </span>
                                {achieved && (
                                  <CheckCircle2
                                    className="h-3.5 w-3.5 text-success"
                                    strokeWidth={1.5}
                                  />
                                )}
                              </div>
                              <p className="font-medium text-ink">{step.title}</p>
                              <p className="text-muted mt-1">
                                Target: {SKILL_LEVEL_LABELS[step.targetLevel] || step.targetLevel}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Linked Evidence */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="font-serif text-sm font-semibold text-navy">
                          Evidence ({skillEvidences.length})
                        </h3>
                        <Link
                          href="/dashboard/evidence"
                          className="text-xs font-semibold text-teal hover:underline"
                        >
                          Manage Evidence
                        </Link>
                      </div>
                      {skillEvidences.length === 0 ? (
                        <p className="text-xs text-muted">
                          No certificates, courses, or projects linked to this skill yet.
                        </p>
                      ) : (
                        <ul className="divide-y divide-line border border-line rounded">
                          {skillEvidences.map((ev) => (
                            <li
                              key={ev.id}
                              className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                            >
                              <div className="min-w-0">
                                <p className="font-medium text-ink truncate">{ev.title}</p>
                                <p className="text-xs text-muted truncate">
                                  {ev.type} &middot; {ev.providerOrRole}
                                </p>
                              </div>
                              <Badge variant={ev.status === "VERIFIED" ? "success" : "default"}>
                                {ev.status === "VERIFIED" ? "Verified by admin" : "Unverified"}
                              </Badge>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
