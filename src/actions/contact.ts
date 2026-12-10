"use server";

import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validations";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendContactNotificationEmail } from "@/lib/email";
import { CONTACT_SUBJECT_LABELS } from "@/lib/constants";
import type { ActionState } from "./auth";

export async function submitContactAction(input: unknown): Promise<ActionState> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

  const rl = await checkRateLimit(`contact:${ip}`, 5, 60 * 15);
  if (!rl.allowed) {
    return {
      success: false,
      message: "You have sent several messages recently. Please wait 15 minutes before trying again.",
    };
  }

  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    // If honeypot triggered, silently report success to deter bots
    if (parsed.error.flatten().fieldErrors.website) {
      return {
        success: true,
        message: "Thank you. Your message has been received.",
      };
    }
    return {
      success: false,
      message: "Please review the fields below.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { name, email, subject, message } = parsed.data;

  await prisma.contactMessage.create({
    data: {
      name,
      email,
      subject,
      message,
    },
  });

  await sendContactNotificationEmail({
    senderName: name,
    senderEmail: email,
    subjectLabel: CONTACT_SUBJECT_LABELS[subject] || subject,
    message,
  }).catch((err) => {
    console.error("[KILS CONTACT EMAIL ERROR]", err);
  });

  return {
    success: true,
    message: "Thank you for contacting KILS. Your message has been logged for our team.",
  };
}
