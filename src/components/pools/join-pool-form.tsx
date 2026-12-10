"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { joinPoolAction } from "@/actions/pool";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";
import { SDLC_ROLE_LABELS } from "@/lib/constants";

export function JoinPoolForm({
  poolId,
  disabled,
}: {
  poolId: string;
  disabled?: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [sdlcRole, setSdlcRole] = React.useState("DEVELOPER");
  const [pending, setPending] = React.useState(false);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    const res = await joinPoolAction({ poolId, sdlcRole });
    setPending(false);

    notify({
      title: res.success ? "Joined Pool" : "Unable to join",
      description: res.message,
      variant: res.success ? "success" : "error",
    });

    if (res.success) {
      router.push(`/dashboard/pools/${poolId}`);
      router.refresh();
    }
  }

  return (
    <form onSubmit={handleJoin} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
      <label htmlFor={`role-${poolId}`} className="sr-only">
        Choose SDLC Role
      </label>
      <Select
        id={`role-${poolId}`}
        value={sdlcRole}
        onChange={(e) => setSdlcRole(e.target.value)}
        disabled={disabled}
        className="sm:w-48"
      >
        {Object.entries(SDLC_ROLE_LABELS).map(([val, label]) => (
          <option key={val} value={val}>
            {label}
          </option>
        ))}
      </Select>
      <Button type="submit" disabled={pending || disabled} size="sm">
        {pending ? "Joining..." : "Join Pool"}
      </Button>
    </form>
  );
}
