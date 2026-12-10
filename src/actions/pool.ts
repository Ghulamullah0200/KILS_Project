"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireActiveUser } from "@/lib/guards";
import { canJoinPool } from "@/lib/permissions";
import {
  createTaskSchema,
  joinPoolSchema,
  updateTaskStatusSchema,
} from "@/lib/validations";
import type { ActionState } from "./auth";

export async function joinPoolAction(input: unknown): Promise<ActionState> {
  const user = await requireActiveUser();
  const perm = canJoinPool(user);
  if (!perm.allowed) {
    return { success: false, message: perm.reason || "Cannot join pool." };
  }

  const parsed = joinPoolSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Please select a valid pool and SDLC role." };
  }

  const { poolId, sdlcRole } = parsed.data;
  const pool = await prisma.pool.findUnique({ where: { id: poolId }, select: { id: true } });
  if (!pool) {
    return { success: false, message: "Student pool not found." };
  }

  const existing = await prisma.poolMember.findUnique({
    where: { poolId_userId: { poolId, userId: user.id } },
  });
  if (existing) {
    return { success: false, message: "You are already a member of this pool." };
  }

  await prisma.poolMember.create({
    data: {
      poolId,
      userId: user.id,
      sdlcRole,
    },
  });

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/pools");
  revalidatePath(`/dashboard/pools/${poolId}`);
  revalidatePath(`/${user.username}`);

  return { success: true, message: "Joined Student Pool successfully." };
}

export async function createPoolTaskAction(input: unknown): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = createTaskSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please provide a valid task title.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { poolId, title, description, assigneeId } = parsed.data;
  const membership = await prisma.poolMember.findUnique({
    where: { poolId_userId: { poolId, userId: user.id } },
  });
  if (!membership) {
    return { success: false, message: "Join this pool before creating tasks." };
  }

  await prisma.task.create({
    data: {
      poolId,
      title,
      description: description || null,
      assigneeId: assigneeId || user.id,
      createdById: user.id,
      status: "TODO",
    },
  });

  revalidatePath(`/dashboard/pools/${poolId}`);
  return { success: true, message: "Task added to pool board." };
}

export async function updatePoolTaskStatusAction(input: unknown): Promise<ActionState> {
  const user = await requireActiveUser();
  const parsed = updateTaskStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: "Invalid task status update." };
  }

  const task = await prisma.task.findUnique({
    where: { id: parsed.data.taskId },
    select: { id: true, poolId: true },
  });
  if (!task) {
    return { success: false, message: "Task not found." };
  }

  const membership = await prisma.poolMember.findUnique({
    where: { poolId_userId: { poolId: task.poolId, userId: user.id } },
  });
  if (!membership) {
    return { success: false, message: "Only pool members can update tasks." };
  }

  await prisma.task.update({
    where: { id: task.id },
    data: { status: parsed.data.status },
  });

  revalidatePath(`/dashboard/pools/${task.poolId}`);
  return { success: true, message: "Task status updated." };
}
