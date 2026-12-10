"use client";

import React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { loginSchema } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/form-field";

type LoginValues = z.infer<typeof loginSchema>;

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const blockedParam = searchParams.get("error") === "blocked";
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [errorMsg, setErrorMsg] = React.useState<string | null>(
    blockedParam ? "This account has been blocked by an administrator." : null
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(data: LoginValues) {
    setErrorMsg(null);
    const res = await signIn("credentials", {
      email: data.email,
      password: data.password,
      redirect: false,
    });

    if (res?.error) {
      if (res.error.includes("ACCOUNT_BLOCKED") || res.code === "ACCOUNT_BLOCKED") {
        setErrorMsg("Your account is blocked and cannot sign in.");
      } else if (res.error.includes("RATE_LIMITED") || res.code === "RATE_LIMITED") {
        setErrorMsg("Too many login attempts. Please wait 15 minutes and try again.");
      } else {
        setErrorMsg("Invalid email address or password.");
      }
      return;
    }

    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Sign In to KILS</CardTitle>
        <CardDescription>Access your student, reviewer, HR, or admin workspace.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="rounded border border-danger/40 bg-danger-light px-3 py-2.5 text-sm text-danger font-medium"
            >
              {errorMsg}
            </div>
          )}

          <FormField label="Email Address" htmlFor="email" required error={errors.email?.message}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="student@kils.test"
              aria-invalid={Boolean(errors.email)}
              {...register("email")}
            />
          </FormField>

          <FormField label="Password" htmlFor="password" required error={errors.password?.message}>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              {...register("password")}
            />
          </FormField>

          <div className="flex items-center justify-between text-xs">
            <Link href="/forgot-password" className="font-medium text-teal hover:underline">
              Forgot your password?
            </Link>
          </div>

          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? "Signing In..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-muted">
          New to KILS?{" "}
          <Link href="/register" className="font-semibold text-teal hover:underline">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-4">
      <Link href="/" className="mb-6 text-center">
        <span className="font-serif text-2xl font-bold text-navy block">
          Kryzora Institute of Learning Skills
        </span>
        <span className="text-xs uppercase tracking-widest text-muted">
          Innovate | Build | Scale
        </span>
      </Link>
      <React.Suspense
        fallback={
          <div className="w-full max-w-md rounded border border-line bg-white p-8 text-center text-sm text-muted">
            Loading sign-in form...
          </div>
        }
      >
        <LoginFormInner />
      </React.Suspense>
    </div>
  );
}
