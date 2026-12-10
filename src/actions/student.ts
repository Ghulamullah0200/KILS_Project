"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser, requireUser } from "@/lib/guards";
import {
  addSkillSchema,
  changePasswordSchema,
  evidenceSchema,
  feedbackSchema,
  privacySettingsSchema,
  profileSettingsSchema,
} from "@/lib/validations";
import type { ActionState } from "./auth";

export async function addSkillAction(input: unknown): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = addSkillSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please select a valid skill." };
  }

  const skill = await prisma.skill.findUnique({
    where: { id: parsed.data.skillId },
    select: { id: true, name: true },
  });
  if (!skill) {
    return { success: false, message: "Selected skill does not exist." };
  }

  const existing = await prisma.userSkill.findUnique({
    where: { userId_skillId: { userId: user.id, skillId: skill.id } },
  });
  if (existing) {
    return { success: false, message: `${skill.name} is already on your skill record.` };
  }

  await prisma.userSkill.create({
    data: {
      userId: user.id,
      skillId: skill.id,
      level: "UNASSESSED",
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/skills");
  revalidatePath(`/${user.username}`);

  return { success: true, message: `${skill.name} added to your skills.` };
}

export async function addEvidenceAction(input: unknown): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = evidenceSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check the evidence form fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { skillId, type, title, providerOrRole, description, completedAt, proofUrl, fileUrl } =
    parsed.data;

  const skill = await prisma.skill.findUnique({ where: { id: skillId }, select: { id: true } });
  if (!skill) {
    return { success: false, message: "Selected skill not found." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.userSkill.upsert({
      where: { userId_skillId: { userId: user.id, skillId } },
      update: {},
      create: { userId: user.id, skillId, level: "UNASSESSED" },
    });

    await tx.evidence.create({
      data: {
        userId: user.id,
        skillId,
        type,
        title,
        providerOrRole,
        description: description || null,
        completedAt: completedAt ? new Date(completedAt) : null,
        proofUrl: proofUrl || null,
        fileUrl: fileUrl || null,
        status: "UNVERIFIED",
      },
    });
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/evidence");
  revalidatePath("/dashboard/skills");
  revalidatePath(`/${user.username}`);

  return { success: true, message: "Evidence submitted for verification." };
}

export async function deleteEvidenceAction(evidenceId: string): Promise<ActionState> {
  const user = await requireActiveUser();
  const item = await prisma.evidence.findUnique({
    where: { id: evidenceId },
    select: { id: true, userId: true },
  });

  if (!item || item.userId !== user.id) {
    return { success: false, message: "Evidence item not found." };
  }

  await prisma.evidence.delete({ where: { id: evidenceId } });

  revalidatePath("/dashboard/evidence");
  revalidatePath("/dashboard/skills");
  revalidatePath(`/${user.username}`);

  return { success: true, message: "Evidence removed." };
}

export async function updatePrivacyAction(input: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = privacySettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid privacy settings." };
  }

  await prisma.profile.upsert({
    where: { userId: user.id },
    update: {
      openToOpportunities: parsed.data.openToOpportunities,
      shareContactWithHR: parsed.data.shareContactWithHR,
      publicSections: parsed.data.publicSections,
    },
    create: {
      userId: user.id,
      openToOpportunities: parsed.data.openToOpportunities,
      shareContactWithHR: parsed.data.shareContactWithHR,
      publicSections: parsed.data.publicSections,
    },
  });

  revalidatePath("/dashboard/privacy");
  revalidatePath(`/${user.username}`);

  return { success: true, message: "Privacy and sharing preferences saved." };
}

export async function updateProfileAction(input: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review your profile details.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { name, qualificationLevel, currentRoleTitle, headline, bio, linkedinUrl, contactEmail } =
    parsed.data;

  await prisma.$transaction([
    prisma.user.update({
      where: { id: user.id },
      data: { name, qualificationLevel, currentRoleTitle },
    }),
    prisma.profile.upsert({
      where: { userId: user.id },
      update: {
        headline: headline || null,
        bio: bio || null,
        linkedinUrl: linkedinUrl || null,
        contactEmail: contactEmail || null,
      },
      create: {
        userId: user.id,
        headline: headline || null,
        bio: bio || null,
        linkedinUrl: linkedinUrl || null,
        contactEmail: contactEmail || null,
      },
    }),
  ]);

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/settings");
  revalidatePath(`/${user.username}`);

  return { success: true, message: "Profile settings updated." };
}

export async function changePasswordAction(input: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check your password fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });

  if (!dbUser) {
    return { success: false, message: "Account not found." };
  }

  const valid = await bcrypt.compare(parsed.data.currentPassword, dbUser.passwordHash);
  if (!valid) {
    return {
      success: false,
      message: "Your current password is incorrect.",
      fieldErrors: { currentPassword: ["Incorrect current password."] },
    };
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: newHash },
  });

  return { success: true, message: "Password changed successfully." };
}

export async function submitFeedbackAction(input: unknown): Promise<ActionState> {
  const user = await requireUser();
  const parsed = feedbackSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please fill out both category and message.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  await prisma.feedback.create({
    data: {
      userId: user.id,
      category: parsed.data.category,
      message: parsed.data.message,
    },
  });

  revalidatePath("/admin/inboxes");
  return { success: true, message: "Thank you. Your feedback has been sent to the KILS team." };
}
