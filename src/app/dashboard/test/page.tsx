import { DashboardShell } from "@/components/layout/dashboard-shell";
import { ThreeCRunner } from "@/components/test/three-c-runner";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { canRetakeTest, getNextRetakeDate } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function ThreeCTestPage() {
  const user = await requireStudentOrReviewerPage();
  const now = new Date();

  const [skills, userSkills, attempts] = await Promise.all([
    prisma.skill.findMany({
      include: {
        _count: {
          select: { questions: { where: { isActive: true } } },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.userSkill.findMany({
      where: { userId: user.id },
    }),
    prisma.testAttempt.findMany({
      where: { userId: user.id },
      include: { skill: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const userSkillMap = new Map(userSkills.map((us) => [us.skillId, us]));

  const skillSummaries = skills.map((skill) => {
    const us = userSkillMap.get(skill.id);
    const lastCompleted = attempts.find(
      (a) => a.skillId === skill.id && a.submittedAt && !a.timedOut
    );
    const openAttempt = attempts.find(
      (a) => a.skillId === skill.id && !a.submittedAt && a.expiresAt > now
    );

    const retakeAllowed = canRetakeTest(lastCompleted?.submittedAt ?? null, now);
    const nextDate = lastCompleted?.submittedAt
      ? getNextRetakeDate(lastCompleted.submittedAt).toLocaleDateString()
      : null;

    return {
      id: skill.id,
      name: skill.name,
      description: skill.description,
      questionCount: skill._count.questions,
      currentLevel: us?.level || "UNASSESSED",
      overallScore: us?.overallScore || 0,
      canRetake: retakeAllowed,
      nextRetakeLabel: nextDate,
      hasOpenAttempt: Boolean(openAttempt),
    };
  });

  const pastAttempts = attempts
    .filter((a) => a.submittedAt !== null)
    .map((a) => ({
      id: a.id,
      skillName: a.skill.name,
      overallScore: a.overallScore,
      assignedLevel: a.assignedLevel,
      timedOut: a.timedOut,
      submittedAt: a.submittedAt!.toISOString(),
    }));

  return (
    <DashboardShell
      user={user}
      title="3C Skill Assessment"
      subtitle="Timed evaluation across Cognitive logic, Comprehensive depth, and Confidence calibration."
    >
      <ThreeCRunner skills={skillSummaries} pastAttempts={pastAttempts} />
    </DashboardShell>
  );
}
