"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { upload } from "@vercel/blob/client";
import { Trash2, ExternalLink, Upload } from "lucide-react";
import { evidenceSchema } from "@/lib/validations";
import { addEvidenceAction, deleteEvidenceAction } from "@/actions/student";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

type EvidenceValues = z.infer<typeof evidenceSchema>;

export interface EvidenceRow {
  id: string;
  skillName: string;
  type: "CERTIFICATE" | "COURSE" | "PROJECT";
  title: string;
  providerOrRole: string;
  description: string | null;
  proofUrl: string | null;
  fileUrl: string | null;
  status: "UNVERIFIED" | "VERIFIED";
}

export function EvidenceManager({
  skills,
  items,
  blobEnabled,
}: {
  skills: { id: string; name: string }[];
  items: EvidenceRow[];
  blobEnabled: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [uploading, setUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<EvidenceValues>({
    resolver: zodResolver(evidenceSchema),
    defaultValues: {
      skillId: skills[0]?.id || "",
      type: "CERTIFICATE",
      title: "",
      providerOrRole: "",
      description: "",
      completedAt: "",
      proofUrl: "",
      fileUrl: "",
    },
  });

  const currentType = watch("type");
  const uploadedFileUrl = watch("fileUrl");

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!(ALLOWED_UPLOAD_TYPES as readonly string[]).includes(file.type)) {
      setUploadError("Only PDF, PNG, or JPG files are allowed.");
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError("File exceeds the 4 MB maximum size limit.");
      return;
    }

    setUploading(true);
    try {
      const blob = await upload(`evidence/${Date.now()}-${file.name}`, file, {
        access: "public",
        handleUploadUrl: "/api/upload",
      });
      setValue("fileUrl", blob.url, { shouldValidate: true });
      notify({
        title: "File uploaded",
        description: file.name,
        variant: "success",
      });
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : "File upload failed. Please provide a Proof URL instead."
      );
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(data: EvidenceValues) {
    const res = await addEvidenceAction(data);
    notify({
      title: res.success ? "Evidence added" : "Submission error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });

    if (res.success) {
      reset({
        skillId: skills[0]?.id || "",
        type: "CERTIFICATE",
        title: "",
        providerOrRole: "",
        description: "",
        completedAt: "",
        proofUrl: "",
        fileUrl: "",
      });
      router.refresh();
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    const res = await deleteEvidenceAction(id);
    setDeletingId(null);
    notify({
      title: res.success ? "Evidence removed" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) {
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add Learning Evidence</CardTitle>
          <CardDescription>
            Record a certificate, completed course, or project. Supply a public Proof URL or upload
            a file (PDF/PNG/JPG, max 4 MB).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Skill Track" htmlFor="skillId" required error={errors.skillId?.message}>
                <Select id="skillId" {...register("skillId")}>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Evidence Type" htmlFor="type" required error={errors.type?.message}>
                <Select id="type" {...register("type")}>
                  <option value="CERTIFICATE">Certificate</option>
                  <option value="COURSE">Course</option>
                  <option value="PROJECT">Project</option>
                </Select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Title" htmlFor="title" required error={errors.title?.message}>
                <Input
                  id="title"
                  placeholder={
                    currentType === "PROJECT"
                      ? "Student Scheduling API"
                      : "Full-Stack Web Certificate"
                  }
                  {...register("title")}
                />
              </FormField>

              <FormField
                label={currentType === "PROJECT" ? "Your Role" : "Provider / Institution"}
                htmlFor="providerOrRole"
                required
                error={errors.providerOrRole?.message}
              >
                <Input
                  id="providerOrRole"
                  placeholder={currentType === "PROJECT" ? "Backend Developer" : "edX / Coursera"}
                  {...register("providerOrRole")}
                />
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Completion Date" htmlFor="completedAt" error={errors.completedAt?.message}>
                <Input id="completedAt" type="date" {...register("completedAt")} />
              </FormField>

              <FormField
                label="Proof URL"
                htmlFor="proofUrl"
                hint="Link to certificate verification, repository, or live project."
                error={errors.proofUrl?.message}
              >
                <Input
                  id="proofUrl"
                  type="url"
                  placeholder="https://example.org/certificate/123"
                  {...register("proofUrl")}
                />
              </FormField>
            </div>

            <FormField
              label="Description"
              htmlFor="description"
              error={errors.description?.message}
            >
              <Textarea
                id="description"
                rows={3}
                placeholder="Summarize what you learned or built."
                {...register("description")}
              />
            </FormField>

            <div className="rounded border border-line bg-canvas p-4 space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Upload Proof Document (Optional if Proof URL provided)
                  </p>
                  <p className="text-xs text-muted">
                    PDF, PNG, or JPG up to 4 MB.
                    {!blobEnabled &&
                      " File storage token is not configured locally — use Proof URL above."}
                  </p>
                </div>
                {blobEnabled && (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-canvas">
                    <Upload className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{uploading ? "Uploading..." : "Choose File"}</span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                      onChange={handleFileChange}
                      disabled={uploading}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
              {uploadError && <p className="text-xs text-danger font-medium">{uploadError}</p>}
              {uploadedFileUrl && (
                <p className="text-xs text-success font-medium">
                  Uploaded file attached: {uploadedFileUrl}
                </p>
              )}
            </div>

            <Button type="submit" disabled={isSubmitting || uploading}>
              {isSubmitting ? "Saving Evidence..." : "Submit Evidence"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Submitted Evidence ({items.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-muted">
              No evidence recorded yet. Add your first certificate, course, or project above.
            </p>
          ) : (
            <div className="divide-y divide-line">
              {items.map((item) => {
                const link = item.proofUrl || item.fileUrl;
                return (
                  <div
                    key={item.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy">{item.title}</span>
                        <Badge variant="navy">{item.type}</Badge>
                        <Badge variant={item.status === "VERIFIED" ? "success" : "default"}>
                          {item.status === "VERIFIED" ? "Verified by admin" : "Unverified"}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted">
                        {item.skillName} &middot; {item.providerOrRole}
                      </p>
                      {item.description && (
                        <p className="text-sm text-ink">{item.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {link && (
                        <a
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-line bg-white px-3 py-1.5 text-xs font-semibold text-teal hover:bg-canvas"
                        >
                          <span>View Proof</span>
                          <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </a>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={deletingId === item.id}
                        onClick={() => handleDelete(item.id)}
                        aria-label={`Delete ${item.title}`}
                        className="text-danger hover:bg-danger-light"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
