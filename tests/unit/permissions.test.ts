import { describe, expect, it } from "vitest";
import {
  canAccessAdmin,
  canAccessHR,
  canAccessReviewer,
  canAppearInHRSearch,
  canJoinPool,
  canPostReview,
} from "@/lib/permissions";

describe("Role and Account Status Permissions", () => {
  it("blocks self-reviews and restricted accounts from posting reviews", () => {
    const activeReviewer = {
      id: "u1",
      role: "STUDENT" as const,
      status: "ACTIVE" as const,
      reviewerUnlocked: true,
    };

    expect(canPostReview(activeReviewer, "u1").allowed).toBe(false);
    expect(canPostReview(activeReviewer, "u2").allowed).toBe(true);

    expect(
      canPostReview({ ...activeReviewer, status: "RESTRICTED" }, "u2").allowed
    ).toBe(false);
    expect(
      canPostReview({ ...activeReviewer, reviewerUnlocked: false }, "u2").allowed
    ).toBe(false);
  });

  it("prevents restricted or pending users from joining pools or appearing in HR search", () => {
    expect(canJoinPool({ role: "STUDENT", status: "ACTIVE" }).allowed).toBe(true);
    expect(canJoinPool({ role: "STUDENT", status: "RESTRICTED" }).allowed).toBe(false);
    expect(canJoinPool({ role: "HR", status: "ACTIVE" }).allowed).toBe(false);

    expect(canAppearInHRSearch("ACTIVE", "STUDENT", true)).toBe(true);
    expect(canAppearInHRSearch("RESTRICTED", "STUDENT", true)).toBe(false);
    expect(canAppearInHRSearch("BLOCKED", "STUDENT", true)).toBe(false);
    expect(canAppearInHRSearch("ACTIVE", "STUDENT", false)).toBe(false);
  });

  it("enforces approved HR and active Admin access", () => {
    expect(canAccessHR({ role: "HR", status: "PENDING" })).toBe(false);
    expect(canAccessHR({ role: "HR", status: "ACTIVE" })).toBe(true);
    expect(canAccessHR({ role: "STUDENT", status: "ACTIVE" })).toBe(false);

    expect(canAccessAdmin({ role: "ADMIN", status: "ACTIVE" })).toBe(true);
    expect(canAccessAdmin({ role: "ADMIN", status: "BLOCKED" })).toBe(false);
    expect(canAccessReviewer({ id: "a", role: "ADMIN", status: "ACTIVE", reviewerUnlocked: false })).toBe(true);
  });
});
