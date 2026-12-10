export const RESERVED_USERNAMES = [
  "admin",
  "login",
  "register",
  "dashboard",
  "api",
  "hr",
  "reviewer",
  "contact",
  "about",
  "settings",
  "3c-test",
  "privacy",
  "terms",
  "forgot-password",
  "reset-password",
  "pools",
  "skills",
  "evidence",
  "reviews",
  "student",
] as const;

export const ROLE_LABELS: Record<string, string> = {
  STUDENT: "Student",
  REVIEWER: "Reviewer",
  HR: "HR / Recruiter",
  ADMIN: "Administrator",
};

export const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  PENDING: "Pending Approval",
  RESTRICTED: "Restricted",
  BLOCKED: "Blocked",
};

export const SKILL_LEVEL_LABELS: Record<string, string> = {
  UNASSESSED: "Unassessed",
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  PROFESSIONAL: "Professional",
};

export const SDLC_ROLE_LABELS: Record<string, string> = {
  PROJECT_MANAGER: "Project Manager",
  ANALYST: "Analyst",
  DESIGNER: "Designer",
  DEVELOPER: "Developer",
  TESTER: "Tester",
  DEVOPS: "DevOps",
  DOCUMENTATION: "Documentation",
};

export const CONTACT_SUBJECT_LABELS: Record<string, string> = {
  GENERAL: "General",
  STUDENT_SUPPORT: "Student support",
  HR_INQUIRY: "HR/recruiter inquiry",
  PARTNERSHIP: "Partnership",
  BUG_REPORT: "Bug report",
};

export const DEFAULT_PUBLIC_SECTIONS = {
  overview: true,
  skills: true,
  evidence: true,
  pools: true,
  reviews: true,
} as const;

export type PublicSectionsConfig = {
  overview: boolean;
  skills: boolean;
  evidence: boolean;
  pools: boolean;
  reviews: boolean;
};

export function parsePublicSections(raw: unknown): PublicSectionsConfig {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_PUBLIC_SECTIONS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    overview: typeof obj.overview === "boolean" ? obj.overview : true,
    skills: typeof obj.skills === "boolean" ? obj.skills : true,
    evidence: typeof obj.evidence === "boolean" ? obj.evidence : true,
    pools: typeof obj.pools === "boolean" ? obj.pools : true,
    reviews: typeof obj.reviews === "boolean" ? obj.reviews : true,
  };
}

export const TEST_DURATION_MINUTES = 15;
export const TEST_RETAKE_COOLDOWN_DAYS = 7;
export const MAX_WEEKLY_REVIEWS = 5;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ALLOWED_UPLOAD_TYPES = ["application/pdf", "image/png", "image/jpeg"] as const;
