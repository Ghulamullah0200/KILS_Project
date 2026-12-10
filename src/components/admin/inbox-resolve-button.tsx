"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { resolveInboxItemAction } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function InboxResolveButton({
  type,
  id,
}: {
  type: "CONTACT" | "FEEDBACK";
  id: string;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, setPending] = React.useState(false);

  async function handleResolve() {
    setPending(true);
    const res = await resolveInboxItemAction(type, id);
    setPending(false);
    notify({
      title: res.success ? "Resolved" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  return (
    <Button size="sm" variant="primary" disabled={pending} onClick={handleResolve}>
      <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
      <span>{pending ? "Saving..." : "Mark Resolved"}</span>
    </Button>
  );
}
