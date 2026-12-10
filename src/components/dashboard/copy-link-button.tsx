"use client";

import React from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";

export function CopyLinkButton({
  url,
  label = "Copy public link",
}: {
  url: string;
  label?: string;
}) {
  const [copied, setCopied] = React.useState(false);
  const { notify } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify({
        title: "Link copied",
        description: url,
        variant: "success",
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify({
        title: "Copy failed",
        description: "Please copy the URL manually from your browser address bar.",
        variant: "error",
      });
    }
  }

  return (
    <Button type="button" variant="secondary" size="sm" onClick={handleCopy}>
      {copied ? (
        <Check className="h-4 w-4 text-success" strokeWidth={1.5} />
      ) : (
        <Copy className="h-4 w-4" strokeWidth={1.5} />
      )}
      <span>{copied ? "Copied" : label}</span>
    </Button>
  );
}
