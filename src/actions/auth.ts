"use server";

import crypto from "crypto";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  registerSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendPasswordResetEmail } from "@/lib/email";

export interface ActionState {
  success: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

async function getClientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

export async function registerAction(input: unknown): Promise<ActionState> {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`register:${ip}`, 8, 60 * 15);
  if (!rl.allowed) {
    return {
      success: false,
      message: "Too many registration attempts. Please wait 15 minutes and try again.",
    };
  }

  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please correct the highlighted fields.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const {
    name,
    email,
    username,
    password,
    qualificationLevel,
    currentRoleTitle,
    accountType,
  } = parsed.data;

  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { username }],
    },
    select: { email: true, username: true },
  });

  if (existing) {
    if (existing.email === email) {
      return {
        success: false,
        message: "An account with this email address already exists.",
        fieldErrors: { email: ["This email is already registered."] },
      };
    }
    return {
      success: false,
      message: "This username is already taken.",
      fieldErrors: { username: ["This username is already taken."] },
    };
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const role = accountType === "HR" ? "HR" : "STUDENT";
  const status = accountType === "HR" ? "PENDING" : "ACTIVE";

  await prisma.user.create({
    data: {
      name,
      email,
      username,
      passwordHash,
      role,
      status,
      qualificationLevel,
      currentRoleTitle,
      profile: {
        create: {
          headline: `${currentRoleTitle} · ${qualificationLevel}`,
          openToOpportunities: accountType === "STUDENT",
        },
      },
    },
  });

  if (accountType === "HR") {
    return {
      success: true,
      message:
        "Your HR account has been created and is pending administrator approval. You will be notified once approved.",
    };
  }

  return {
    success: true,
    message: "Account created successfully. You can now sign in.",
  };
}

export async function forgotPasswordAction(input: unknown): Promise<ActionState> {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`forgot:${ip}`, 6, 60 * 15);
  if (!rl.allowed) {
    return {
      success: false,
      message: "Too many password reset requests. Please try again in 15 minutes.",
    };
  }

  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please enter a valid email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, email: true, status: true },
  });

  if (user && user.status !== "BLOCKED") {
    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt,
      },
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetUrl = `${appUrl}/reset-password?token=${rawToken}`;
    await sendPasswordResetEmail(user.email, resetUrl);
  }

  return {
    success: true,
    message:
      "If an active account matches that email, a password reset link (valid for 30 minutes) has been sent.",
  };
}

export async function resetPasswordAction(input: unknown): Promise<ActionState> {
  const ip = await getClientIp();
  const rl = await checkRateLimit(`reset:${ip}`, 8, 60 * 15);
  if (!rl.allowed) {
    return {
      success: false,
      message: "Too many attempts. Please try again later.",
    };
  }

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check your reset token and password requirements.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex");
  const tokenRecord = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true, usedAt: true },
  });

  if (!tokenRecord || tokenRecord.usedAt || tokenRecord.expiresAt.getTime() < Date.now()) {
    return {
      success: false,
      message: "This password reset link is invalid or has expired.",
    };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: tokenRecord.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return {
    success: true,
    message: "Your password has been updated. You can now sign in with your new password.",
  };
}
