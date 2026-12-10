"use client";

import React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { resetPasswordSchema } from "@/lib/validations";
import { resetPasswordAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/form-field";

type ResetValues = z.infer<typeof resetPasswordSchema>;

function ResetFormInner() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [statusMsg, setStatusMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token, password: "" },
  });

  async function onSubmit(data: ResetValues) {
    setStatusMsg(null);
    const res = await resetPasswordAction(data);
    setStatusMsg({ type: res.success ? "success" : "error", text: res.message });
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Set New Password</CardTitle>
        <CardDescription>Choose a strong new password for your KILS account.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <input type="hidden" {...register("token")} />
          {statusMsg && (
            <div
              role={statusMsg.type === "error" ? "alert" : "status"}
              className={
                statusMsg.type === "success"
                  ? "rounded border border-success/40 bg-success-light px-3 py-2.5 text-sm text-success font-medium"
                  : "rounded border border-danger/40 bg-danger-light px-3 py-2.5 text-sm text-danger font-medium"
              }
            >
              {statusMsg.text}
            </div>
          )}

          <FormField
            label="New Password"
            htmlFor="password"
            required
            hint="At least 8 characters with uppercase, lowercase, and a number."
            error={errors.password?.message}
          >
            <Input id="password" type="password" {...register("password")} />
          </FormField>

          <Button type="submit" disabled={isSubmitting || !token} className="w-full">
            {isSubmitting ? "Updating..." : "Update Password"}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="font-semibold text-teal hover:underline">
            Return to Sign In
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-4">
      <React.Suspense
        fallback={
          <div className="w-full max-w-md rounded border border-line bg-white p-8 text-center text-sm text-muted">
            Loading reset form...
          </div>
        }
      >
        <ResetFormInner />
      </React.Suspense>
    </div>
  );
}
