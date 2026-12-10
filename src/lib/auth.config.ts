import type { NextAuthConfig } from "next-auth";
import type { AccountStatus, Role } from "@prisma/client";

const useSecureCookies = process.env.NODE_ENV === "production";

export const authConfig: NextAuthConfig = {
  trustHost: true,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  cookies: {
    sessionToken: {
      name: useSecureCookies ? "__Secure-authjs.session-token" : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: useSecureCookies,
      },
    },
  },
  providers: [],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        if (user.id) token.id = user.id;
        token.role = user.role;
        token.status = user.status;
        token.username = user.username;
        token.reviewerUnlocked = user.reviewerUnlocked;
      }
      if (trigger === "update" && session) {
        if (session.role) token.role = session.role as Role;
        if (session.status) token.status = session.status as AccountStatus;
        if (typeof session.reviewerUnlocked === "boolean") {
          token.reviewerUnlocked = session.reviewerUnlocked;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.status = token.status as AccountStatus;
        session.user.username = token.username as string;
        session.user.reviewerUnlocked = Boolean(token.reviewerUnlocked);
      }
      return session;
    },
  },
};
