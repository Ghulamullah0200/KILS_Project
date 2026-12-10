"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ThumbsUp } from "lucide-react";
import { toggleHelpfulVoteAction } from "@/actions/reviewer";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function HelpfulVoteButton({
  reviewId,
  initialVoted,
  helpfulCount,
}: {
  reviewId: string;
  initialVoted: boolean;
  helpfulCount: number;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [pending, setPending] = React.useState(false);

  async function handleToggle() {
    setPending(true);
    const res = await toggleHelpfulVoteAction(reviewId);
    setPending(false);
    notify({
      title: res.success ? "Updated" : "Action failed",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) {
      router.refresh();
    }
  }

  return (
    <Button
      type="button"
      variant={initialVoted ? "primary" : "secondary"}
      size="sm"
      disabled={pending}
      onClick={handleToggle}
    >
      <ThumbsUp className="h-3.5 w-3.5" strokeWidth={1.5} />
      <span>
        {initialVoted ? "Helpful" : "Mark Helpful"} ({helpfulCount})
      </span>
    </Button>
  );
}
