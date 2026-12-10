"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/guards";
import { canAccessAdmin } from "@/lib/permissions";
import { sendHRApprovalEmail } from "@/lib/email";
import { adminStatusChangeSchema, questionSchema } from "@/lib/validations";
import type { ActionState } from "./auth";

async function requireAdmin() {
  const user = await requireActiveUser();
  if (!canAccessAdmin(user)) {
    throw new Error("Administrator privileges required.");
  }
  return user;
}

export async function approveOrRejectHRAction(
  targetUserId: string,
  decision: "APPROVE" | "REJECT"
): Promise<ActionState> {
  const admin = await requireAdmin();

  const target = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true, name: true, email: true, role: true, status: true },
  });

  if (!target || target.role !== "HR") {
    return { success: false, message: "HR user not found." };
  }

  const nextStatus = decision === "APPROVE" ? "ACTIVE" : "BLOCKED";
  const reason =
    decision === "APPROVE" ? "HR account approved by admin" : "HR application rejected by admin";

  await prisma.$transaction([
    prisma.user.update({
      where: { id: target.id },
      data: { status: nextStatus, statusReason: reason },
    }),
    prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: decision === "APPROVE" ? "HR_APPROVED" : "HR_REJECTED",
        targetType: "User",
        targetId: target.id,
        metadata: { reason },
      },
    }),
  ]);

  if (decision === "APPROVE") {
    await sendHRApprovalEmail(target.email, target.name).catch((err) => {
      console.error("[HR APPROVAL EMAIL ERROR]", err);
    });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/audit");

  return {
    success: true,
    message:
      decision === "APPROVE"
        ? `Approved HR account for ${target.name}.`
        : `Rejected HR account for ${target.name}.`,
  };
}

export async function updateUserStatusAction(input: unknown): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = adminStatusChangeSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please provide a valid user, status, and reason.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { userId, status, reason } = parsed.data;
  if (userId === admin.id) {
    return { success: false, message: "You cannot change your own admin account status." };
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, username: true },
  });
  if (!target) {
    return { success: false, message: "User not found." };
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: userId },
      data: { status, statusReason: reason },
    }),
    prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: `USER_STATUS_${status}`,
        targetType: "User",
        targetId: userId,
        metadata: { reason, username: target.username },
      },
    }),
  ]);

  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/audit");
  revalidatePath(`/${target.username}`);

  return { success: true, message: `Updated ${target.name} status to ${status}.` };
}

export async function verifyEvidenceAction(
  evidenceId: string,
  status: "VERIFIED" | "UNVERIFIED"
): Promise<ActionState> {
  const admin = await requireAdmin();

  const ev = await prisma.evidence.findUnique({
    where: { id: evidenceId },
    select: { id: true, title: true, user: { select: { username: true } } },
  });
  if (!ev) {
    return { success: false, message: "Evidence record not found." };
  }

  await prisma.$transaction([
    prisma.evidence.update({
      where: { id: evidenceId },
      data: {
        status,
        verifiedById: status === "VERIFIED" ? admin.id : null,
        verifiedAt: status === "VERIFIED" ? new Date() : null,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: admin.id,
        action: status === "VERIFIED" ? "EVIDENCE_VERIFIED" : "EVIDENCE_UNVERIFIED",
        targetType: "Evidence",
        targetId: evidenceId,
        metadata: { title: ev.title },
      },
    }),
  ]);

  revalidatePath("/admin/users");
  revalidatePath("/admin/audit");
  revalidatePath("/dashboard/evidence");
  revalidatePath(`/${ev.user.username}`);

  return { success: true, message: `Evidence marked as ${status}.` };
}

export async function resolveInboxItemAction(
  type: "CONTACT" | "FEEDBACK",
  id: string
): Promise<ActionState> {
  const admin = await requireAdmin();

  if (type === "CONTACT") {
    await prisma.$transaction([
      prisma.contactMessage.update({
        where: { id },
        data: { status: "RESOLVED", resolvedById: admin.id, resolvedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "CONTACT_RESOLVED",
          targetType: "ContactMessage",
          targetId: id,
        },
      }),
    ]);
  } else {
    await prisma.$transaction([
      prisma.feedback.update({
        where: { id },
        data: { status: "RESOLVED", resolvedById: admin.id, resolvedAt: new Date() },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "FEEDBACK_RESOLVED",
          targetType: "Feedback",
          targetId: id,
        },
      }),
    ]);
  }

  revalidatePath("/admin/inboxes");
  revalidatePath("/admin/audit");

  return { success: true, message: "Inbox item marked as resolved." };
}

export async function upsertQuestionAction(input: unknown): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check all question fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { id, skillId, category, prompt, options, correctIndex, explanation } = parsed.data;

  if (id) {
    await prisma.$transaction([
      prisma.question.update({
        where: { id },
        data: {
          skillId,
          category,
          prompt,
          options,
          correctIndex,
          explanation: explanation || null,
        },
      }),
      prisma.auditLog.create({
        data: {
          actorId: admin.id,
          action: "QUESTION_UPDATED",
          targetType: "Question",
          targetId: id,
        },
      }),
    ]);
    revalidatePath("/admin/questions");
    return { success: true, message: "Question updated." };
  }

  const created = await prisma.question.create({
    data: {
      skillId,
      category,
      prompt,
      options,
      correctIndex,
      explanation: explanation || null,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: "QUESTION_CREATED",
      targetType: "Question",
      targetId: created.id,
    },
  });

  revalidatePath("/admin/questions");
  return { success: true, message: "Question added to 3C bank." };
}

export async function deleteQuestionAction(questionId: string): Promise<ActionState> {
  const admin = await requireAdmin();

  const existing = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, _count: { select: { testAnswers: true } } },
  });

  if (!existing) {
    return { success: false, message: "Question not found." };
  }

  await prisma.$transaction(async (tx) => {
    if (existing._count.testAnswers > 0) {
      await tx.question.update({
        where: { id: questionId },
        data: { isActive: false },
      });
    } else {
      await tx.question.delete({ where: { id: questionId } });
    }

    await tx.auditLog.create({
      data: {
        actorId: admin.id,
        action: "QUESTION_REMOVED",
        targetType: "Question",
        targetId: questionId,
      },
    });
  });

  revalidatePath("/admin/questions");
  return { success: true, message: "Question removed from active bank." };
}
