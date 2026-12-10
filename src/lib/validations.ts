import { z } from "zod";
import { validateUsernameFormat } from "./username";

export const usernameSchema = z
  .string()
  .trim()
  .superRefine((val, ctx) => {
    const res = validateUsernameFormat(val);
    if (!res.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: res.error || "Invalid username.",
      });
    }
  });

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(100, "Password cannot exceed 100 characters.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Full name is required (at least 2 characters).").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  username: usernameSchema,
  password: passwordSchema,
  qualificationLevel: z
    .string()
    .trim()
    .min(2, "Please select or enter your qualification level.")
    .max(80),
  currentRoleTitle: z.string().trim().min(2, "Please enter your current role or status.").max(80),
  accountType: z.enum(["STUDENT", "HR"]),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, "Invalid reset token."),
  password: passwordSchema,
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  subject: z.enum(["GENERAL", "STUDENT_SUPPORT", "HR_INQUIRY", "PARTNERSHIP", "BUG_REPORT"]),
  message: z
    .string()
    .trim()
    .min(10, "Message must be at least 10 characters.")
    .max(1000, "Message cannot exceed 1000 characters."),
  website: z.string().max(0).optional(), // honeypot
});

export const addSkillSchema = z.object({
  skillId: z.string().cuid("Please select a valid skill."),
});

const safeHttpUrl = z
  .string()
  .trim()
  .url("Please enter a valid URL starting with http:// or https://.")
  .refine(
    (val) => val.startsWith("https://") || val.startsWith("http://"),
    "URL must use http:// or https://"
  );

export const evidenceSchema = z
  .object({
    skillId: z.string().cuid("Please select a skill."),
    type: z.enum(["CERTIFICATE", "COURSE", "PROJECT"]),
    title: z.string().trim().min(3, "Title must be at least 3 characters.").max(120),
    providerOrRole: z
      .string()
      .trim()
      .min(2, "Provider or role is required.")
      .max(120),
    description: z.string().trim().max(500).optional().or(z.literal("")),
    completedAt: z.string().optional().or(z.literal("")),
    proofUrl: safeHttpUrl.optional().or(z.literal("")),
    fileUrl: safeHttpUrl.optional().or(z.literal("")),
  })
  .refine((data) => Boolean(data.proofUrl || data.fileUrl), {
    message: "Please provide either a proof URL or upload a proof file.",
    path: ["proofUrl"],
  });

export const submitTestSchema = z.object({
  attemptId: z.string().cuid(),
  answers: z
    .array(
      z.object({
        questionId: z.string().cuid(),
        selectedIndex: z.number().int().min(0).max(3),
        confidence: z.enum(["LOW", "MEDIUM", "HIGH"]),
      })
    )
    .min(1, "Please answer at least one question before submitting."),
});

export const joinPoolSchema = z.object({
  poolId: z.string().cuid(),
  sdlcRole: z.enum([
    "PROJECT_MANAGER",
    "ANALYST",
    "DESIGNER",
    "DEVELOPER",
    "TESTER",
    "DEVOPS",
    "DOCUMENTATION",
  ]),
});

export const createTaskSchema = z.object({
  poolId: z.string().cuid(),
  title: z.string().trim().min(3, "Task title is required.").max(120),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  assigneeId: z.string().cuid().optional().or(z.literal("")),
});

export const updateTaskStatusSchema = z.object({
  taskId: z.string().cuid(),
  status: z.enum(["TODO", "DOING", "DONE"]),
});

export const privacySettingsSchema = z.object({
  openToOpportunities: z.boolean(),
  shareContactWithHR: z.boolean(),
  publicSections: z.object({
    overview: z.boolean(),
    skills: z.boolean(),
    evidence: z.boolean(),
    pools: z.boolean(),
    reviews: z.boolean(),
  }),
});

export const profileSettingsSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  qualificationLevel: z.string().trim().min(2).max(80),
  currentRoleTitle: z.string().trim().min(2).max(80),
  headline: z.string().trim().max(140).optional().or(z.literal("")),
  bio: z.string().trim().max(600).optional().or(z.literal("")),
  linkedinUrl: safeHttpUrl.optional().or(z.literal("")),
  contactEmail: z.string().trim().email("Enter a valid contact email.").optional().or(z.literal("")),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required."),
  newPassword: passwordSchema,
});

export const feedbackSchema = z.object({
  category: z.string().trim().min(2, "Select a feedback category.").max(60),
  message: z
    .string()
    .trim()
    .min(10, "Feedback must be at least 10 characters.")
    .max(1000, "Feedback cannot exceed 1000 characters."),
});

export const reviewSchema = z.object({
  studentId: z.string().cuid(),
  skillId: z.string().cuid(),
  strengths: z.string().trim().min(15, "Please describe strengths (at least 15 chars).").max(800),
  gaps: z.string().trim().min(15, "Please describe growth gaps (at least 15 chars).").max(800),
  evidenceRating: z.number().int().min(1).max(5),
  depthRating: z.number().int().min(1).max(5),
  growthRating: z.number().int().min(1).max(5),
  recommendedTrack: z
    .string()
    .trim()
    .min(3, "Provide a recommended learning track.")
    .max(120),
});

export const shortlistNoteSchema = z.object({
  candidateId: z.string().cuid(),
  notes: z.string().trim().max(1000),
});

export const adminStatusChangeSchema = z.object({
  userId: z.string().cuid(),
  status: z.enum(["ACTIVE", "RESTRICTED", "BLOCKED"]),
  reason: z.string().trim().min(3, "Please provide a reason for this action.").max(300),
});

export const questionSchema = z.object({
  id: z.string().cuid().optional(),
  skillId: z.string().cuid(),
  category: z.enum(["COGNITIVE", "COMPREHENSIVE"]),
  prompt: z.string().trim().min(10, "Question prompt must be at least 10 characters.").max(600),
  options: z.array(z.string().trim().min(1, "Option cannot be empty.").max(250)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().trim().max(500).optional().or(z.literal("")),
});
