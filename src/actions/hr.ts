"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/guards";
import { canAccessHR } from "@/lib/permissions";
import { shortlistNoteSchema } from "@/lib/validations";
import type { ActionState } from "./auth";

async function requireApprovedHR() {
  const user = await requireActiveUser();
  if (!canAccessHR(user)) {
    throw new Error("Approved HR access required.");
  }
  return user;
}

export async function toggleShortlistAction(candidateId: string): Promise<ActionState> {
  const hrUser = await requireApprovedHR();

  const candidate = await prisma.user.findUnique({
    where: { id: candidateId },
    select: { id: true, role: true, status: true },
  });

  if (!candidate || candidate.status !== "ACTIVE") {
    return { success: false, message: "Candidate is unavailable." };
  }

  const existing = await prisma.hRShortlist.findUnique({
    where: { hrUserId_candidateId: { hrUserId: hrUser.id, candidateId } },
  });

  if (existing) {
    await prisma.hRShortlist.delete({ where: { id: existing.id } });
    revalidatePath("/hr");
    revalidatePath("/hr/shortlist");
    return { success: true, message: "Candidate removed from shortlist." };
  }

  await prisma.hRShortlist.create({
    data: {
      hrUserId: hrUser.id,
      candidateId,
      notes: "",
    },
  });

  revalidatePath("/hr");
  revalidatePath("/hr/shortlist");
  return { success: true, message: "Candidate added to shortlist." };
}

export async function updateShortlistNotesAction(input: unknown): Promise<ActionState> {
  const hrUser = await requireApprovedHR();
  const parsed = shortlistNoteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Notes cannot exceed 1000 characters." };
  }

  const { candidateId, notes } = parsed.data;
  await prisma.hRShortlist.upsert({
    where: { hrUserId_candidateId: { hrUserId: hrUser.id, candidateId } },
    update: { notes },
    create: { hrUserId: hrUser.id, candidateId, notes },
  });

  revalidatePath("/hr/shortlist");
  return { success: true, message: "Candidate notes saved." };
}

export async function revealCandidateContactAction(candidateId: string): Promise<{
  success: boolean;
  message: string;
  contact?: {
    linkedinUrl: string | null;
    contactEmail: string | null;
  };
}> {
  const hrUser = await requireApprovedHR();

  const candidate = await prisma.user.findUnique({
    where: { id: candidateId },
    select: {
      id: true,
      name: true,
      username: true,
      status: true,
      role: true,
      profile: {
        select: {
          openToOpportunities: true,
          shareContactWithHR: true,
          linkedinUrl: true,
          contactEmail: true,
        },
      },
    },
  });

  if (
    !candidate ||
    candidate.status !== "ACTIVE" ||
    !candidate.profile?.openToOpportunities ||
    !candidate.profile?.shareContactWithHR
  ) {
    return {
      success: false,
      message: "This candidate has not opted in to sharing contact details with HR.",
    };
  }

  await prisma.$transaction([
    prisma.contactReveal.create({
      data: {
        hrUserId: hrUser.id,
        candidateId: candidate.id,
      },
    }),
    prisma.auditLog.create({
      data: {
        actorId: hrUser.id,
        action: "HR_CONTACT_REVEAL",
        targetType: "User",
        targetId: candidate.id,
        metadata: { candidateUsername: candidate.username },
      },
    }),
  ]);

  revalidatePath("/admin/audit");
  revalidatePath("/hr");

  return {
    success: true,
    message: "Contact details revealed and logged.",
    contact: {
      linkedinUrl: candidate.profile.linkedinUrl,
      contactEmail: candidate.profile.contactEmail,
    },
  };
}
