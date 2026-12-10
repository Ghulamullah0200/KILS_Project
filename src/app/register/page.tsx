"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { registerSchema } from "@/lib/validations";
import { registerAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FormField, Input, Select } from "@/components/ui/form-field";

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverMsg, setServerMsg] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      username: "",
      password: "",
      qualificationLevel: "Undergraduate Student",
      currentRoleTitle: "Student Learner",
      accountType: "STUDENT",
    },
  });

  async function onSubmit(data: RegisterValues) {
    setServerMsg(null);
    const res = await registerAction(data);
    if (!res.success) {
      setServerMsg({ type: "error", text: res.message });
      if (res.fieldErrors) {
        for (const [field, messages] of Object.entries(res.fieldErrors)) {
          if (messages && messages[0]) {
            setError(field as keyof RegisterValues, { message: messages[0] });
          }
        }
      }
      return;
    }

    setServerMsg({ type: "success", text: res.message });
    if (data.accountType === "STUDENT") {
      setTimeout(() => {
        router.push("/login");
      }, 1200);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-6 text-center">
        <span className="font-serif text-2xl font-bold text-navy block">
          Kryzora Institute of Learning Skills
        </span>
        <span className="text-xs uppercase tracking-widest text-muted">
          Innovate | Build | Scale
        </span>
      </Link>

      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle>Create Your KILS Account</CardTitle>
          <CardDescription>
            Student accounts activate immediately. HR accounts require administrator approval.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {serverMsg && (
              <div
                role={serverMsg.type === "error" ? "alert" : "status"}
                className={
                  serverMsg.type === "success"
                    ? "rounded border border-success/40 bg-success-light px-3 py-2.5 text-sm text-success font-medium"
                    : "rounded border border-danger/40 bg-danger-light px-3 py-2.5 text-sm text-danger font-medium"
                }
              >
                {serverMsg.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Full Name" htmlFor="name" required error={errors.name?.message}>
                <Input
                  id="name"
                  placeholder="Aarav Mehta"
                  aria-invalid={Boolean(errors.name)}
                  {...register("name")}
                />
              </FormField>

              <FormField
                label="Account Type"
                htmlFor="accountType"
                required
                error={errors.accountType?.message}
              >
                <Select id="accountType" {...register("accountType")}>
                  <option value="STUDENT">Student</option>
                  <option value="HR">HR / Recruiter</option>
                </Select>
              </FormField>
            </div>

            <FormField label="Email Address" htmlFor="email" required error={errors.email?.message}>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />
            </FormField>

            <FormField
              label="Public Username"
              htmlFor="username"
              required
              hint="3–20 lowercase letters, numbers, or hyphens. Used for your public /{username} URL."
              error={errors.username?.message}
            >
              <Input
                id="username"
                placeholder="aarav-mehta"
                aria-invalid={Boolean(errors.username)}
                {...register("username")}
              />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Qualification Level"
                htmlFor="qualificationLevel"
                required
                error={errors.qualificationLevel?.message}
              >
                <Input
                  id="qualificationLevel"
                  placeholder="B.Tech / Undergraduate / Bootcamp"
                  aria-invalid={Boolean(errors.qualificationLevel)}
                  {...register("qualificationLevel")}
                />
              </FormField>

              <FormField
                label="Current Role"
                htmlFor="currentRoleTitle"
                required
                error={errors.currentRoleTitle?.message}
              >
                <Input
                  id="currentRoleTitle"
                  placeholder="CS Student / Junior Dev / Recruiter"
                  aria-invalid={Boolean(errors.currentRoleTitle)}
                  {...register("currentRoleTitle")}
                />
              </FormField>
            </div>

            <FormField
              label="Password"
              htmlFor="password"
              required
              hint="Minimum 8 characters with uppercase, lowercase, and a number."
              error={errors.password?.message}
            >
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                {...register("password")}
              />
            </FormField>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Creating Account..." : "Register Account"}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-muted">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-teal hover:underline">
              Sign In
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
