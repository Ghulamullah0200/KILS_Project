import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const session = req.auth;

  const isDashboard = pathname.startsWith("/dashboard");
  const isReviewer = pathname.startsWith("/reviewer");
  const isHR = pathname.startsWith("/hr");
  const isAdmin = pathname.startsWith("/admin");

  if (!isDashboard && !isReviewer && !isHR && !isAdmin) {
    return NextResponse.next();
  }

  if (!session?.user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const { role, status, reviewerUnlocked } = session.user;

  if (status === "BLOCKED") {
    return NextResponse.redirect(new URL("/login?error=blocked", req.url));
  }

  if (isAdmin && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (isHR) {
    if (role !== "HR" && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }
    if (role === "HR" && status === "PENDING" && pathname !== "/hr/pending") {
      return NextResponse.redirect(new URL("/hr/pending", req.url));
    }
  }

  if (isReviewer) {
    const allowed = role === "ADMIN" || role === "REVIEWER" || (role === "STUDENT" && reviewerUnlocked);
    if (!allowed) {
      return NextResponse.redirect(new URL("/dashboard?notice=reviewer-locked", req.url));
    }
  }

  if (isDashboard && role === "HR") {
    return NextResponse.redirect(new URL(status === "PENDING" ? "/hr/pending" : "/hr", req.url));
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/dashboard/:path*", "/reviewer/:path*", "/hr/:path*", "/admin/:path*"],
};
