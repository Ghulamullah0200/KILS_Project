"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { updateShortlistNotesAction, toggleShortlistAction } from "@/actions/hr";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

export function ShortlistNotes({
  candidateId,
  initialNotes,
}: {
  candidateId: string;
  initialNotes: string;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [notes, setNotes] = React.useState(initialNotes);
  const [saving, setSaving] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateShortlistNotesAction({ candidateId, notes });
    setSaving(false);
    notify({
      title: res.success ? "Saved" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  async function handleRemove() {
    const res = await toggleShortlistAction(candidateId);
    notify({
      title: res.success ? "Removed" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  return (
    <form onSubmit={handleSave} className="space-y-2">
      <label htmlFor={`notes-${candidateId}`} className="block text-xs font-semibold text-ink">
        Recruiter Notes
      </label>
      <Textarea
        id={`notes-${candidateId}`}
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Interview notes, role fit, or follow-up timing..."
      />
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Saving..." : "Save Note"}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={handleRemove}>
          Remove
        </Button>
      </div>
    </form>
  );
}
