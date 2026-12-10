"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/guards";
import { TEST_DURATION_MINUTES } from "@/lib/constants";
import {
  calculateThreeCScores,
  canRetakeTest,
  getNextRetakeDate,
  qualifiesForReviewer,
} from "@/lib/scoring";
import { submitTestSchema } from "@/lib/validations";
import type { QuestionCategory } from "@prisma/client";

export interface SanitizedQuestion {
  id: string;
  category: QuestionCategory;
  prompt: string;
  options: string[];
}

export interface StartTestResult {
  success: boolean;
  message?: string;
  attempt?: {
    id: string;
    skillId: string;
    skillName: string;
    startedAt: string;
    expiresAt: string;
    questions: SanitizedQuestion[];
  };
}

export async function startThreeCTestAction(skillId: string): Promise<StartTestResult> {
  const user = await requireActiveUser();

  const skill = await prisma.skill.findUnique({
    where: { id: skillId },
    select: { id: true, name: true },
  });
  if (!skill) {
    return { success: false, message: "Skill not found." };
  }

  // Check if there is an active, unsubmitted attempt
  const now = new Date();
  const existingOpenAttempt = await prisma.testAttempt.findFirst({
    where: {
      userId: user.id,
      skillId,
      submittedAt: null,
      expiresAt: { gt: now },
    },
    orderBy: { createdAt: "desc" },
  });

  if (existingOpenAttempt) {
    const qIds = existingOpenAttempt.questionIds as string[];
    const questions = await prisma.question.findMany({
      where: { id: { in: qIds } },
      select: { id: true, category: true, prompt: true, options: true },
    });

    const ordered = qIds
      .map((id) => questions.find((q) => q.id === id))
      .filter((q): q is NonNullable<typeof q> => Boolean(q))
      .map((q) => ({
        id: q.id,
        category: q.category,
        prompt: q.prompt,
        options: q.options as string[],
      }));

    return {
      success: true,
      attempt: {
        id: existingOpenAttempt.id,
        skillId: skill.id,
        skillName: skill.name,
        startedAt: existingOpenAttempt.startedAt.toISOString(),
        expiresAt: existingOpenAttempt.expiresAt.toISOString(),
        questions: ordered,
      },
    };
  }

  // Enforce 7-day retake cooldown against the server clock
  const lastSubmitted = await prisma.testAttempt.findFirst({
    where: {
      userId: user.id,
      skillId,
      submittedAt: { not: null },
      timedOut: false,
    },
    orderBy: { submittedAt: "desc" },
    select: { submittedAt: true },
  });

  if (lastSubmitted?.submittedAt && !canRetakeTest(lastSubmitted.submittedAt, now)) {
    const nextDate = getNextRetakeDate(lastSubmitted.submittedAt);
    return {
      success: false,
      message: `Retake cooldown active. You can retake the ${skill.name} 3C Test on ${nextDate.toLocaleDateString()}.`,
    };
  }

  const [cognitivePool, comprehensivePool] = await Promise.all([
    prisma.question.findMany({
      where: { skillId, category: "COGNITIVE", isActive: true },
      select: { id: true, category: true, prompt: true, options: true },
      take: 10,
      orderBy: { createdAt: "asc" },
    }),
    prisma.question.findMany({
      where: { skillId, category: "COMPREHENSIVE", isActive: true },
      select: { id: true, category: true, prompt: true, options: true },
      take: 10,
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const combined = [...cognitivePool, ...comprehensivePool];
  if (combined.length < 4) {
    return {
      success: false,
      message: "This skill does not have enough active questions in the bank yet.",
    };
  }

  const expiresAt = new Date(now.getTime() + TEST_DURATION_MINUTES * 60 * 1000);

  const attempt = await prisma.$transaction(async (tx) => {
    await tx.userSkill.upsert({
      where: { userId_skillId: { userId: user.id, skillId } },
      update: {},
      create: { userId: user.id, skillId, level: "UNASSESSED" },
    });

    return tx.testAttempt.create({
      data: {
        userId: user.id,
        skillId,
        questionIds: combined.map((q) => q.id),
        startedAt: now,
        expiresAt,
      },
    });
  });

  return {
    success: true,
    attempt: {
      id: attempt.id,
      skillId: skill.id,
      skillName: skill.name,
      startedAt: attempt.startedAt.toISOString(),
      expiresAt: attempt.expiresAt.toISOString(),
      questions: combined.map((q) => ({
        id: q.id,
        category: q.category,
        prompt: q.prompt,
        options: q.options as string[],
      })),
    },
  };
}

export async function submitThreeCTestAction(input: unknown): Promise<{
  success: boolean;
  message: string;
  attemptId?: string;
}> {
  const user = await requireActiveUser();
  const parsed = submitTestSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Invalid test submission payload.",
    };
  }

  const { attemptId, answers } = parsed.data;
  const attempt = await prisma.testAttempt.findUnique({
    where: { id: attemptId },
    select: {
      id: true,
      userId: true,
      skillId: true,
      questionIds: true,
      startedAt: true,
      expiresAt: true,
      submittedAt: true,
    },
  });

  if (!attempt || attempt.userId !== user.id) {
    return { success: false, message: "Test attempt not found." };
  }

  if (attempt.submittedAt) {
    return { success: false, message: "This test attempt has already been submitted." };
  }

  const now = new Date();
  const graceMs = 15 * 1000;
  if (now.getTime() > attempt.expiresAt.getTime() + graceMs) {
    await prisma.testAttempt.update({
      where: { id: attempt.id },
      data: {
        submittedAt: now,
        timedOut: true,
      },
    });
    return {
      success: false,
      message: "Time limit exceeded. Late submissions are rejected by the server.",
    };
  }

  const allowedQuestionIds = new Set(attempt.questionIds as string[]);
  const dbQuestions = await prisma.question.findMany({
    where: { id: { in: Array.from(allowedQuestionIds) } },
    select: { id: true, category: true, correctIndex: true },
  });
  const questionMap = new Map(dbQuestions.map((q) => [q.id, q]));

  const evaluatedAnswers = answers
    .filter((a) => allowedQuestionIds.has(a.questionId))
    .map((a) => {
      const q = questionMap.get(a.questionId);
      const isCorrect = q ? a.selectedIndex === q.correctIndex : false;
      return {
        questionId: a.questionId,
        selectedIndex: a.selectedIndex,
        confidence: a.confidence,
        category: q?.category ?? ("COGNITIVE" as QuestionCategory),
        isCorrect,
      };
    });

  if (evaluatedAnswers.length === 0) {
    return { success: false, message: "No valid answers were submitted." };
  }

  const scores = calculateThreeCScores(evaluatedAnswers);

  await prisma.$transaction(async (tx) => {
    await tx.testAnswer.createMany({
      data: evaluatedAnswers.map((a) => ({
        attemptId: attempt.id,
        questionId: a.questionId,
        selectedIndex: a.selectedIndex,
        confidence: a.confidence,
        isCorrect: a.isCorrect,
      })),
    });

    await tx.testAttempt.update({
      where: { id: attempt.id },
      data: {
        submittedAt: now,
        timedOut: false,
        cognitiveScore: scores.cognitiveScore,
        comprehensiveScore: scores.comprehensiveScore,
        confidenceScore: scores.confidenceScore,
        overallScore: scores.overallScore,
        assignedLevel: scores.assignedLevel,
      },
    });

    await tx.userSkill.upsert({
      where: { userId_skillId: { userId: user.id, skillId: attempt.skillId } },
      update: {
        level: scores.assignedLevel,
        cognitiveScore: scores.cognitiveScore,
        comprehensiveScore: scores.comprehensiveScore,
        confidenceScore: scores.confidenceScore,
        overallScore: scores.overallScore,
        lastTestedAt: now,
      },
      create: {
        userId: user.id,
        skillId: attempt.skillId,
        level: scores.assignedLevel,
        cognitiveScore: scores.cognitiveScore,
        comprehensiveScore: scores.comprehensiveScore,
        confidenceScore: scores.confidenceScore,
        overallScore: scores.overallScore,
        lastTestedAt: now,
      },
    });

    if (qualifiesForReviewer(scores.assignedLevel)) {
      await tx.user.update({
        where: { id: user.id },
        data: { reviewerUnlocked: true },
      });
    }
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/skills");
  revalidatePath("/dashboard/test");
  revalidatePath(`/${user.username}`);

  return {
    success: true,
    message: "3C Test graded and recorded.",
    attemptId: attempt.id,
  };
}
