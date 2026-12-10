"use client";

import React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { contactSchema } from "@/lib/validations";
import { submitContactAction } from "@/actions/contact";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { CONTACT_SUBJECT_LABELS } from "@/lib/constants";

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const [serverStatus, setServerStatus] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "GENERAL",
      message: "",
      website: "",
    },
  });

  const messageValue = watch("message") || "";

  async function onSubmit(data: ContactFormValues) {
    setServerStatus(null);
    const res = await submitContactAction(data);
    if (res.success) {
      setServerStatus({ type: "success", text: res.message });
      reset();
    } else {
      setServerStatus({ type: "error", text: res.message });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {serverStatus && (
        <div
          role={serverStatus.type === "error" ? "alert" : "status"}
          className={
            serverStatus.type === "success"
              ? "rounded border border-success/40 bg-success-light px-4 py-3 text-sm text-success font-medium"
              : "rounded border border-danger/40 bg-danger-light px-4 py-3 text-sm text-danger font-medium"
          }
        >
          {serverStatus.text}
        </div>
      )}

      {/* Honeypot field to catch automated spam */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          {...register("website")}
        />
      </div>

      <FormField label="Full Name" htmlFor="name" required error={errors.name?.message}>
        <Input
          id="name"
          placeholder="Your full name"
          aria-invalid={Boolean(errors.name)}
          {...register("name")}
        />
      </FormField>

      <FormField label="Email Address" htmlFor="email" required error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          placeholder="you@example.com"
          aria-invalid={Boolean(errors.email)}
          {...register("email")}
        />
      </FormField>

      <FormField label="Subject" htmlFor="subject" required error={errors.subject?.message}>
        <Select id="subject" aria-invalid={Boolean(errors.subject)} {...register("subject")}>
          {Object.entries(CONTACT_SUBJECT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Message"
        htmlFor="message"
        required
        error={errors.message?.message}
        hint={`${messageValue.length} / 1000 characters`}
      >
        <Textarea
          id="message"
          rows={5}
          maxLength={1000}
          placeholder="How can our academic or technical team help you?"
          aria-invalid={Boolean(errors.message)}
          {...register("message")}
        />
      </FormField>

      <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
        {isSubmitting ? "Sending Message..." : "Send Message"}
      </Button>
    </form>
  );
}
