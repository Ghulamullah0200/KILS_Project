import { redirect } from "next/navigation";
import { auth } from "./auth";
import { prisma } from "./prisma";
import { canAccessAdmin, canAccessHR, canAccessReviewer } from "./permissions";
import type { AccountStatus, Role } from "@prisma/client";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  username: string;
  role: Role;
  status: AccountStatus;
  statusReason: string | null;
  qualificationLevel: string;
  currentRoleTitle: string;
  reviewerUnlocked: boolean;
}

/**
 * Fetches the authenticated user directly from PostgreSQL so role, status,
 * and reviewerUnlocked are never trusted solely from JWT cookies.
 */
export async function getCurrentDbUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      username: true,
      role: true,
      status: true,
      statusReason: true,
      qualificationLevel: true,
      currentRoleTitle: true,
      reviewerUnlocked: true,
    },
  });

  if (!user || user.status === "BLOCKED") {
    return null;
  }

  return user;
}

export async function requireUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentDbUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireActiveUser(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (user.status !== "ACTIVE") {
    throw new Error("Your account status does not permit this action.");
  }
  return user;
}

export async function requireStudentOrReviewerPage(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (user.role === "HR") {
    redirect("/hr");
  }
  if (user.role === "ADMIN") {
    redirect("/admin");
  }
  return user;
}

export async function requireReviewerPage(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (!canAccessReviewer(user)) {
    redirect("/dashboard?notice=reviewer-locked");
  }
  return user;
}

export async function requireApprovedHRPage(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (user.role !== "HR") {
    redirect("/dashboard");
  }
  if (user.status === "PENDING") {
    redirect("/hr/pending");
  }
  if (!canAccessHR(user)) {
    redirect("/login");
  }
  return user;
}

export async function requireAdminPage(): Promise<AuthenticatedUser> {
  const user = await requireUser();
  if (!canAccessAdmin(user)) {
    redirect("/dashboard");
  }
  return user;
}

export async function requireApiUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentDbUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
