import type { AccountStatus, Role } from "@prisma/client";

export interface PermissionSubject {
  id: string;
  role: Role;
  status: AccountStatus;
  reviewerUnlocked: boolean;
}

export function isAccountBlocked(status: AccountStatus): boolean {
  return status === "BLOCKED";
}

export function isAccountRestricted(status: AccountStatus): boolean {
  return status === "RESTRICTED" || status === "BLOCKED" || status === "PENDING";
}

export function canAccessReviewer(user: PermissionSubject): boolean {
  if (user.status === "BLOCKED") return false;
  if (user.role === "ADMIN" || user.role === "REVIEWER") return true;
  return user.role === "STUDENT" && user.reviewerUnlocked;
}

export function canPostReview(user: PermissionSubject, targetStudentId: string): {
  allowed: boolean;
  reason?: string;
} {
  if (user.status !== "ACTIVE") {
    return { allowed: false, reason: "Your account status does not allow posting reviews." };
  }
  if (!canAccessReviewer(user)) {
    return {
      allowed: false,
      reason: "Reach Intermediate or higher in at least one 3C Test to unlock Reviewer mode.",
    };
  }
  if (user.id === targetStudentId) {
    return { allowed: false, reason: "You cannot review your own profile." };
  }
  return { allowed: true };
}

export function canJoinPool(user: Pick<PermissionSubject, "role" | "status">): {
  allowed: boolean;
  reason?: string;
} {
  if (user.status !== "ACTIVE") {
    return {
      allowed: false,
      reason: "Restricted or pending accounts cannot join Student Pools.",
    };
  }
  if (user.role === "HR") {
    return { allowed: false, reason: "HR accounts cannot join Student Pools." };
  }
  return { allowed: true };
}

export function canAccessHR(user: Pick<PermissionSubject, "role" | "status">): boolean {
  return user.role === "HR" && user.status === "ACTIVE";
}

export function canAccessAdmin(user: Pick<PermissionSubject, "role" | "status">): boolean {
  return user.role === "ADMIN" && user.status === "ACTIVE";
}

export function canAppearInHRSearch(
  status: AccountStatus,
  role: Role,
  openToOpportunities: boolean
): boolean {
  return (
    status === "ACTIVE" &&
    (role === "STUDENT" || role === "REVIEWER") &&
    openToOpportunities
  );
}
