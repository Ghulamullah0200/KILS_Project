"use client";

import React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { forgotPasswordSchema } from "@/lib/validations";
import { forgotPasswordAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/form-field";

type ForgotValues = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [statusMsg, setStatusMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(data: ForgotValues) {
    setStatusMsg(null);
    const res = await forgotPasswordAction(data);
    setStatusMsg({ type: res.success ? "success" : "error", text: res.message });
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Forgot Password</CardTitle>
          <CardDescription>
            Enter your account email to receive a 30-minute password reset link.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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

            <FormField label="Email Address" htmlFor="email" required error={errors.email?.message}>
              <Input id="email" type="email" {...register("email")} />
            </FormField>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Sending Link..." : "Send Reset Link"}
            </Button>
          </form>

          <p className="mt-4 text-center text-sm">
            <Link href="/login" className="font-semibold text-teal hover:underline">
              Back to Sign In
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
