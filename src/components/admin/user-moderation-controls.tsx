"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  approveOrRejectHRAction,
  updateUserStatusAction,
  verifyEvidenceAction,
} from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FormField, Select, Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

export function HRApprovalButtons({ userId }: { userId: string }) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, setPending] = React.useState(false);

  async function handle(decision: "APPROVE" | "REJECT") {
    setPending(true);
    const res = await approveOrRejectHRAction(userId, decision);
    setPending(false);
    notify({
      title: res.success ? "HR decision recorded" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  return (
    <div className="flex items-center gap-1.5">
      <Button size="sm" variant="primary" disabled={pending} onClick={() => handle("APPROVE")}>
        Approve
      </Button>
      <Button size="sm" variant="danger" disabled={pending} onClick={() => handle("REJECT")}>
        Reject
      </Button>
    </div>
  );
}

export function UserStatusModal({
  userId,
  userName,
  currentStatus,
  disabled,
}: {
  userId: string;
  userName: string;
  currentStatus: "ACTIVE" | "PENDING" | "RESTRICTED" | "BLOCKED";
  disabled?: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [open, setOpen] = React.useState(false);
  const [status, setStatus] = React.useState<"ACTIVE" | "RESTRICTED" | "BLOCKED">(
    currentStatus === "BLOCKED"
      ? "ACTIVE"
      : currentStatus === "RESTRICTED"
        ? "ACTIVE"
        : "RESTRICTED"
  );
  const [reason, setReason] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateUserStatusAction({ userId, status, reason });
    setSaving(false);

    notify({
      title: res.success ? "User status updated" : "Validation error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });

    if (res.success) {
      setOpen(false);
      setReason("");
      router.refresh();
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="secondary" disabled={disabled}>
          Moderate
        </Button>
      </DialogTrigger>
      <DialogContent
        title={`Moderate Account: ${userName}`}
        description="Every status change requires a written reason and is recorded in the audit log."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="New Account Status" htmlFor={`status-${userId}`} required>
            <Select
              id={`status-${userId}`}
              value={status}
              onChange={(e) => setStatus(e.target.value as "ACTIVE" | "RESTRICTED" | "BLOCKED")}
            >
              <option value="ACTIVE">Active (Unblock / Unrestrict)</option>
              <option value="RESTRICTED">Restricted (Read-only)</option>
              <option value="BLOCKED">Blocked (Cannot sign in)</option>
            </Select>
          </FormField>

          <FormField
            label="Reason (Required)"
            htmlFor={`reason-${userId}`}
            required
            hint="Minimum 3 characters. Logged for audit accountability."
          >
            <Textarea
              id={`reason-${userId}`}
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Document the policy or verification reason..."
            />
          </FormField>

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant={status === "BLOCKED" ? "danger" : "primary"} disabled={saving}>
              {saving ? "Saving..." : "Apply Status"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function VerifyEvidenceButton({
  evidenceId,
  currentStatus,
}: {
  evidenceId: string;
  currentStatus: "UNVERIFIED" | "VERIFIED";
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, setPending] = React.useState(false);

  const nextStatus = currentStatus === "VERIFIED" ? "UNVERIFIED" : "VERIFIED";

  async function handleToggle() {
    setPending(true);
    const res = await verifyEvidenceAction(evidenceId, nextStatus);
    setPending(false);
    notify({
      title: res.success ? "Evidence updated" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  return (
    <Button
      size="sm"
      variant={currentStatus === "VERIFIED" ? "secondary" : "primary"}
      disabled={pending}
      onClick={handleToggle}
    >
      {currentStatus === "VERIFIED" ? "Revoke Verification" : "Verify"}
    </Button>
  );
}
