import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { headers } from "next/headers";
import { authConfig } from "./auth.config";
import { prisma } from "./prisma";
import { loginSchema } from "./validations";
import { checkRateLimit } from "./rate-limit";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const headerList = await headers();
        const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
        const rl = await checkRateLimit(`login:${ip}:${parsed.data.email}`, 10, 60 * 15);
        if (!rl.allowed) {
          throw new Error("RATE_LIMITED");
        }

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
          select: {
            id: true,
            name: true,
            email: true,
            username: true,
            passwordHash: true,
            role: true,
            status: true,
            reviewerUnlocked: true,
          },
        });

        if (!user) {
          return null;
        }

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) {
          return null;
        }

        if (user.status === "BLOCKED") {
          throw new Error("ACCOUNT_BLOCKED");
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          username: user.username,
          role: user.role,
          status: user.status,
          reviewerUnlocked: user.reviewerUnlocked,
        };
      },
    }),
  ],
});
