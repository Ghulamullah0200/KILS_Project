"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { addSkillAction } from "@/actions/student";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

export function AddSkillForm({
  availableSkills,
}: {
  availableSkills: { id: string; name: string }[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [skillId, setSkillId] = React.useState(availableSkills[0]?.id || "");
  const [pending, setPending] = React.useState(false);

  if (availableSkills.length === 0) {
    return (
      <p className="text-sm text-muted">
        All available platform skills have been added to your record.
      </p>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!skillId) return;
    setPending(true);
    const res = await addSkillAction({ skillId });
    setPending(false);

    notify({
      title: res.success ? "Skill added" : "Unable to add skill",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) {
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <label htmlFor="add-skill-select" className="sr-only">
        Select a skill to add
      </label>
      <Select
        id="add-skill-select"
        value={skillId}
        onChange={(e) => setSkillId(e.target.value)}
        className="sm:max-w-xs"
      >
        {availableSkills.map((skill) => (
          <option key={skill.id} value={skill.id}>
            {skill.name}
          </option>
        ))}
      </Select>
      <Button type="submit" disabled={pending}>
        <Plus className="h-4 w-4" strokeWidth={1.5} />
        <span>{pending ? "Adding..." : "Add Skill"}</span>
      </Button>
    </form>
  );
}
