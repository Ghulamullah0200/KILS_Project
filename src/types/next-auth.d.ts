import type { AccountStatus, Role } from "@prisma/client";
import type { DefaultSession } from "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    id: string;
    role: Role;
    status: AccountStatus;
    username: string;
    reviewerUnlocked: boolean;
  }

  interface Session {
    user: {
      id: string;
      role: Role;
      status: AccountStatus;
      username: string;
      reviewerUnlocked: boolean;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    status: AccountStatus;
    username: string;
    reviewerUnlocked: boolean;
  }
}
