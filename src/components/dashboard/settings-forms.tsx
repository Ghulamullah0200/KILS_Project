"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  changePasswordSchema,
  feedbackSchema,
  profileSettingsSchema,
} from "@/lib/validations";
import {
  changePasswordAction,
  submitFeedbackAction,
  updateProfileAction,
} from "@/actions/student";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

type ProfileValues = z.infer<typeof profileSettingsSchema>;
type PasswordValues = z.infer<typeof changePasswordSchema>;
type FeedbackValues = z.infer<typeof feedbackSchema>;

export function SettingsForms({
  initialProfile,
}: {
  initialProfile: ProfileValues;
}) {
  const router = useRouter();
  const { notify } = useToast();

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: initialProfile,
  });

  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });

  const feedbackForm = useForm<FeedbackValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: { category: "Platform Experience", message: "" },
  });

  async function onProfileSubmit(data: ProfileValues) {
    const res = await updateProfileAction(data);
    notify({
      title: res.success ? "Profile updated" : "Update failed",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  async function onPasswordSubmit(data: PasswordValues) {
    const res = await changePasswordAction(data);
    notify({
      title: res.success ? "Password updated" : "Password error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) passwordForm.reset();
  }

  async function onFeedbackSubmit(data: FeedbackValues) {
    const res = await submitFeedbackAction(data);
    notify({
      title: res.success ? "Feedback sent" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) feedbackForm.reset({ category: "Platform Experience", message: "" });
  }

  return (
    <div className="space-y-6">
      {/* Profile Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Details</CardTitle>
          <CardDescription>
            Update your academic identity and optional HR contact links.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Full Name"
                htmlFor="name"
                required
                error={profileForm.formState.errors.name?.message}
              >
                <Input id="name" {...profileForm.register("name")} />
              </FormField>

              <FormField
                label="Qualification Level"
                htmlFor="qualificationLevel"
                required
                error={profileForm.formState.errors.qualificationLevel?.message}
              >
                <Input id="qualificationLevel" {...profileForm.register("qualificationLevel")} />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="Current Role"
                htmlFor="currentRoleTitle"
                required
                error={profileForm.formState.errors.currentRoleTitle?.message}
              >
                <Input id="currentRoleTitle" {...profileForm.register("currentRoleTitle")} />
              </FormField>

              <FormField
                label="Headline"
                htmlFor="headline"
                error={profileForm.formState.errors.headline?.message}
              >
                <Input
                  id="headline"
                  placeholder="Aspiring full-stack developer"
                  {...profileForm.register("headline")}
                />
              </FormField>
            </div>

            <FormField
              label="Bio"
              htmlFor="bio"
              error={profileForm.formState.errors.bio?.message}
            >
              <Textarea id="bio" rows={3} {...profileForm.register("bio")} />
            </FormField>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                label="LinkedIn URL (HR opt-in only)"
                htmlFor="linkedinUrl"
                error={profileForm.formState.errors.linkedinUrl?.message}
              >
                <Input
                  id="linkedinUrl"
                  type="url"
                  placeholder="https://www.linkedin.com/in/username"
                  {...profileForm.register("linkedinUrl")}
                />
              </FormField>

              <FormField
                label="Contact Email for HR (HR opt-in only)"
                htmlFor="contactEmail"
                error={profileForm.formState.errors.contactEmail?.message}
              >
                <Input
                  id="contactEmail"
                  type="email"
                  placeholder="contact@example.com"
                  {...profileForm.register("contactEmail")}
                />
              </FormField>
            </div>

            <Button type="submit" disabled={profileForm.formState.isSubmitting}>
              {profileForm.formState.isSubmitting ? "Saving..." : "Save Profile"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Password */}
      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4 max-w-md">
            <FormField
              label="Current Password"
              htmlFor="currentPassword"
              required
              error={passwordForm.formState.errors.currentPassword?.message}
            >
              <Input
                id="currentPassword"
                type="password"
                {...passwordForm.register("currentPassword")}
              />
            </FormField>
            <FormField
              label="New Password"
              htmlFor="newPassword"
              required
              error={passwordForm.formState.errors.newPassword?.message}
            >
              <Input id="newPassword" type="password" {...passwordForm.register("newPassword")} />
            </FormField>
            <Button type="submit" variant="navy" disabled={passwordForm.formState.isSubmitting}>
              {passwordForm.formState.isSubmitting ? "Updating..." : "Update Password"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Send Feedback */}
      <Card>
        <CardHeader>
          <CardTitle>Send Feedback to KILS</CardTitle>
          <CardDescription>
            Share suggestions or report friction directly to the KILS Admin Inbox.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={feedbackForm.handleSubmit(onFeedbackSubmit)} className="space-y-4">
            <FormField
              label="Category"
              htmlFor="category"
              required
              error={feedbackForm.formState.errors.category?.message}
            >
              <Select id="category" {...feedbackForm.register("category")}>
                <option value="Platform Experience">Platform Experience</option>
                <option value="3C Test Experience">3C Test Experience</option>
                <option value="Student Pools">Student Pools</option>
                <option value="Feature Request">Feature Request</option>
              </Select>
            </FormField>

            <FormField
              label="Feedback Message"
              htmlFor="feedbackMessage"
              required
              error={feedbackForm.formState.errors.message?.message}
            >
              <Textarea
                id="feedbackMessage"
                rows={4}
                placeholder="Tell us what works well or what we should improve..."
                {...feedbackForm.register("message")}
              />
            </FormField>

            <Button type="submit" disabled={feedbackForm.formState.isSubmitting}>
              {feedbackForm.formState.isSubmitting ? "Sending..." : "Send Feedback"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
