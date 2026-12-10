import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, XCircle, ArrowLeft } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { SKILL_LEVEL_LABELS } from "@/lib/constants";
import { qualifiesForReviewer } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function TestAttemptResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await requireStudentOrReviewerPage();
  const { attemptId } = await params;

  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    include: {
      skill: { select: { name: true } },
      answers: {
        include: {
          question: {
            select: {
              id: true,
              category: true,
              prompt: true,
              options: true,
              correctIndex: true,
              explanation: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!attempt || attempt.userId !== user.id || !attempt.submittedAt) {
    notFound();
  }

  const unlockedReviewer =
    attempt.assignedLevel && qualifiesForReviewer(attempt.assignedLevel);

  return (
    <DashboardShell
      user={user}
      title={`${attempt.skill.name} — 3C Results`}
      subtitle={`Submitted on ${attempt.submittedAt.toLocaleString()}`}
    >
      <div className="space-y-6">
        <div>
          <Link
            href="/dashboard/test"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            Back to 3C Test Center
          </Link>
        </div>

        {unlockedReviewer && (
          <div className="rounded border border-success/40 bg-success-light px-4 py-3 text-sm text-success font-medium">
            Reviewer Mode unlocked! Because you achieved{" "}
            <strong>{SKILL_LEVEL_LABELS[attempt.assignedLevel!]}</strong>, you can now evaluate peer
            student profiles in the Reviewer Workspace.
          </div>
        )}

        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Score Breakdown</CardTitle>
              <CardDescription>
                Weighted overall score: 40% Cognitive, 40% Comprehensive, 20% Confidence calibration.
              </CardDescription>
            </div>
            <Badge variant="teal" className="text-sm px-3 py-1">
              Assigned Level:{" "}
              {attempt.assignedLevel ? SKILL_LEVEL_LABELS[attempt.assignedLevel] : "Graded"}
            </Badge>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded border border-line bg-canvas p-4">
              <p className="text-xs text-muted">Overall Score</p>
              <p className="text-3xl font-bold text-navy tabular-nums mt-1">
                {attempt.overallScore ?? 0}
              </p>
            </div>
            <div className="rounded border border-line bg-canvas p-4">
              <p className="text-xs text-muted">Cognitive</p>
              <p className="text-3xl font-bold text-navy tabular-nums mt-1">
                {attempt.cognitiveScore ?? 0}%
              </p>
            </div>
            <div className="rounded border border-line bg-canvas p-4">
              <p className="text-xs text-muted">Comprehensive</p>
              <p className="text-3xl font-bold text-navy tabular-nums mt-1">
                {attempt.comprehensiveScore ?? 0}%
              </p>
            </div>
            <div className="rounded border border-line bg-canvas p-4">
              <p className="text-xs text-muted">Confidence Calibration</p>
              <p className="text-3xl font-bold text-navy tabular-nums mt-1">
                {attempt.confidenceScore ?? 0}%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Question &amp; Calibration Review</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-line">
            {attempt.answers.map((ans, idx) => {
              const options = ans.question.options as string[];
              return (
                <div key={ans.id} className="py-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase text-teal">
                      Q{idx + 1} &middot; {ans.question.category}
                    </span>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">Confidence: {ans.confidence}</Badge>
                      {ans.isCorrect ? (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" strokeWidth={1.5} />
                          Correct
                        </Badge>
                      ) : (
                        <Badge variant="danger">
                          <XCircle className="h-3.5 w-3.5 mr-1" strokeWidth={1.5} />
                          Incorrect
                        </Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-navy">{ans.question.prompt}</p>
                  <p className="text-xs text-ink">
                    Your answer: <strong>{options[ans.selectedIndex] ?? "—"}</strong>
                  </p>
                  {!ans.isCorrect && (
                    <p className="text-xs text-success">
                      Correct answer: <strong>{options[ans.question.correctIndex]}</strong>
                    </p>
                  )}
                  {ans.question.explanation && (
                    <p className="text-xs text-muted bg-canvas rounded p-2.5 border border-line">
                      {ans.question.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
