"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/guards";
import { MAX_WEEKLY_REVIEWS } from "@/lib/constants";
import { canPostReview } from "@/lib/permissions";
import { checkRateLimit } from "@/lib/rate-limit";
import { reviewSchema } from "@/lib/validations";
import type { ActionState } from "./auth";

export async function submitReviewAction(input: unknown): Promise<ActionState> {
  const reviewer = await requireActiveUser();

  const rl = await checkRateLimit(`review:${reviewer.id}`, 10, 60 * 60);
  if (!rl.allowed) {
    return {
      success: false,
      message: "Review rate limit reached. Please try again later.",
    };
  }

  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please complete all review fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const {
    studentId,
    skillId,
    strengths,
    gaps,
    evidenceRating,
    depthRating,
    growthRating,
    recommendedTrack,
  } = parsed.data;

  const perm = canPostReview(reviewer, studentId);
  if (!perm.allowed) {
    return { success: false, message: perm.reason || "You are not authorized to review." };
  }

  const [student, skill] = await Promise.all([
    prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, username: true, role: true, status: true },
    }),
    prisma.skill.findUnique({ where: { id: skillId }, select: { id: true } }),
  ]);

  if (!student || student.status === "BLOCKED" || (student.role !== "STUDENT" && student.role !== "REVIEWER")) {
    return { success: false, message: "Target student profile not found." };
  }

  if (!skill) {
    return { success: false, message: "Selected skill not found." };
  }

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const weeklyCount = await prisma.review.count({
    where: {
      reviewerId: reviewer.id,
      createdAt: { gte: sevenDaysAgo },
    },
  });

  if (weeklyCount >= MAX_WEEKLY_REVIEWS) {
    return {
      success: false,
      message: `Weekly limit reached (${MAX_WEEKLY_REVIEWS} reviews per 7 days).`,
    };
  }

  const duplicate = await prisma.review.findUnique({
    where: {
      reviewerId_studentId_skillId: {
        reviewerId: reviewer.id,
        studentId,
        skillId,
      },
    },
    select: { id: true },
  });

  if (duplicate) {
    return {
      success: false,
      message: "You have already reviewed this student for this skill.",
    };
  }

  await prisma.$transaction(async (tx) => {
    await tx.review.create({
      data: {
        reviewerId: reviewer.id,
        studentId,
        skillId,
        strengths,
        gaps,
        evidenceRating,
        depthRating,
        growthRating,
        recommendedTrack,
      },
    });
  });

  revalidatePath("/reviewer");
  revalidatePath("/dashboard/reviews");
  revalidatePath(`/${student.username}`);

  return { success: true, message: "Peer review published." };
}

export async function toggleHelpfulVoteAction(reviewId: string): Promise<ActionState> {
  const user = await requireActiveUser();

  const review = await prisma.review.findUnique({
    where: { id: reviewId },
    select: { id: true, studentId: true, reviewerId: true },
  });

  if (!review) {
    return { success: false, message: "Review not found." };
  }

  if (review.reviewerId === user.id) {
    return { success: false, message: "You cannot vote your own review as helpful." };
  }

  const existingVote = await prisma.reviewHelpfulVote.findUnique({
    where: { reviewId_userId: { reviewId, userId: user.id } },
  });

  await prisma.$transaction(async (tx) => {
    if (existingVote) {
      await tx.reviewHelpfulVote.delete({ where: { id: existingVote.id } });
      await tx.review.update({
        where: { id: reviewId },
        data: { helpfulCount: { decrement: 1 } },
      });
    } else {
      await tx.reviewHelpfulVote.create({
        data: { reviewId, userId: user.id },
      });
      await tx.review.update({
        where: { id: reviewId },
        data: { helpfulCount: { increment: 1 } },
      });
    }
  });

  revalidatePath("/dashboard/reviews");
  revalidatePath("/reviewer");

  return {
    success: true,
    message: existingVote ? "Helpful mark removed." : "Marked review as helpful.",
  };
}
