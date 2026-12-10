import { DashboardShell } from "@/components/layout/dashboard-shell";
import { QuestionBankManager } from "@/components/admin/question-manager";
import { requireAdminPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  const admin = await requireAdminPage();

  const [skills, questions] = await Promise.all([
    prisma.skill.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.question.findMany({
      where: { isActive: true },
      include: { skill: { select: { name: true } } },
      orderBy: [{ skill: { name: "asc" } }, { category: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const rows = questions.map((q) => ({
    id: q.id,
    skillId: q.skillId,
    skillName: q.skill.name,
    category: q.category,
    prompt: q.prompt,
    options: q.options as string[],
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));

  return (
    <DashboardShell
      user={admin}
      title="3C Question Bank Manager"
      subtitle="Add, edit, or deactivate Cognitive and Comprehensive questions for each skill."
    >
      <QuestionBankManager skills={skills} questions={rows} />
    </DashboardShell>
  );
}
