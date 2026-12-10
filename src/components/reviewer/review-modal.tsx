"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { reviewSchema } from "@/lib/validations";
import { submitReviewAction } from "@/actions/reviewer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

type ReviewValues = z.infer<typeof reviewSchema>;

export function ReviewModal({
  studentId,
  studentName,
  skills,
  disabled,
}: {
  studentId: string;
  studentName: string;
  skills: { id: string; name: string }[];
  disabled?: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [open, setOpen] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: {
      studentId,
      skillId: skills[0]?.id || "",
      strengths: "",
      gaps: "",
      evidenceRating: 4,
      depthRating: 4,
      growthRating: 4,
      recommendedTrack: "",
    },
  });

  async function onSubmit(data: ReviewValues) {
    const res = await submitReviewAction(data);
    notify({
      title: res.success ? "Review submitted" : "Unable to submit",
      description: res.message,
      variant: res.success ? "success" : "error",
    });

    if (res.success) {
      setOpen(false);
      reset();
      router.refresh();
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={disabled || skills.length === 0}>
          Review Student
        </Button>
      </DialogTrigger>
      <DialogContent
        title={`Peer Review: ${studentName}`}
        description="Provide constructive, evidence-grounded feedback."
        className="max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <input type="hidden" {...register("studentId")} />

          <FormField label="Skill Evaluated" htmlFor={`skill-${studentId}`} required>
            <Select id={`skill-${studentId}`} {...register("skillId")}>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Strengths"
            htmlFor={`strengths-${studentId}`}
            required
            error={errors.strengths?.message}
          >
            <Textarea
              id={`strengths-${studentId}`}
              rows={3}
              placeholder="Highlight verified evidence, clear architecture, or strong calibration..."
              {...register("strengths")}
            />
          </FormField>

          <FormField
            label="Growth Gaps"
            htmlFor={`gaps-${studentId}`}
            required
            error={errors.gaps?.message}
          >
            <Textarea
              id={`gaps-${studentId}`}
              rows={3}
              placeholder="Suggest concrete technical or testing areas to strengthen next..."
              {...register("gaps")}
            />
          </FormField>

          <div className="grid grid-cols-3 gap-3">
            <FormField
              label="Evidence (1–5)"
              htmlFor={`ev-${studentId}`}
              error={errors.evidenceRating?.message}
            >
              <Input
                id={`ev-${studentId}`}
                type="number"
                min={1}
                max={5}
                {...register("evidenceRating", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              label="Skill Depth (1–5)"
              htmlFor={`depth-${studentId}`}
              error={errors.depthRating?.message}
            >
              <Input
                id={`depth-${studentId}`}
                type="number"
                min={1}
                max={5}
                {...register("depthRating", { valueAsNumber: true })}
              />
            </FormField>
            <FormField
              label="Growth (1–5)"
              htmlFor={`growth-${studentId}`}
              error={errors.growthRating?.message}
            >
              <Input
                id={`growth-${studentId}`}
                type="number"
                min={1}
                max={5}
                {...register("growthRating", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <FormField
            label="Recommended Learning Track"
            htmlFor={`track-${studentId}`}
            required
            error={errors.recommendedTrack?.message}
          >
            <Input
              id={`track-${studentId}`}
              placeholder="e.g. Automated Testing & API Security"
              {...register("recommendedTrack")}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Submitting..." : "Publish Review"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
