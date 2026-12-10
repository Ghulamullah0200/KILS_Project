"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Mail } from "lucide-react";
import { revealCandidateContactAction, toggleShortlistAction } from "@/actions/hr";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function CandidateActions({
  candidateId,
  isShortlisted,
  canRevealContact,
}: {
  candidateId: string;
  isShortlisted: boolean;
  canRevealContact: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [shortlisting, setShortlisting] = React.useState(false);
  const [revealing, setRevealing] = React.useState(false);
  const [revealed, setRevealed] = React.useState<{
    linkedinUrl: string | null;
    contactEmail: string | null;
  } | null>(null);

  async function handleShortlist() {
    setShortlisting(true);
    const res = await toggleShortlistAction(candidateId);
    setShortlisting(false);
    notify({
      title: res.success ? "Shortlist updated" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  async function handleReveal() {
    setRevealing(true);
    const res = await revealCandidateContactAction(candidateId);
    setRevealing(false);
    if (!res.success || !res.contact) {
      notify({
        title: "Contact unavailable",
        description: res.message,
        variant: "error",
      });
      return;
    }
    setRevealed(res.contact);
    notify({
      title: "Contact revealed",
      description: "This reveal has been recorded in the audit log.",
      variant: "info",
    });
  }

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={isShortlisted ? "navy" : "secondary"}
          disabled={shortlisting}
          onClick={handleShortlist}
        >
          <Bookmark className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{isShortlisted ? "Shortlisted" : "Shortlist"}</span>
        </Button>

        {canRevealContact ? (
          <Button size="sm" variant="primary" disabled={revealing} onClick={handleReveal}>
            <Mail className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{revealing ? "Revealing..." : "Reveal Contact"}</span>
          </Button>
        ) : (
          <span className="text-xs text-muted">Contact private</span>
        )}
      </div>

      {revealed && (
        <div className="rounded border border-teal/30 bg-teal-light/40 p-2.5 text-xs space-y-1">
          <p className="font-semibold text-navy">Opted-In Contact Details (Logged):</p>
          <p>
            Email:{" "}
            <span className="font-medium text-ink">
              {revealed.contactEmail || "Not provided"}
            </span>
          </p>
          {revealed.linkedinUrl && (
            <p>
              LinkedIn:{" "}
              <a
                href={revealed.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal font-semibold hover:underline break-all"
              >
                {revealed.linkedinUrl}
              </a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
