"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { updatePrivacyAction } from "@/actions/student";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CopyLinkButton } from "@/components/dashboard/copy-link-button";
import { useToast } from "@/components/ui/toast";
import type { PublicSectionsConfig } from "@/lib/constants";

export function PrivacyForm({
  publicUrl,
  username,
  initialOpenToOpportunities,
  initialShareContactWithHR,
  initialSections,
}: {
  publicUrl: string;
  username: string;
  initialOpenToOpportunities: boolean;
  initialShareContactWithHR: boolean;
  initialSections: PublicSectionsConfig;
}) {
  const router = useRouter();
  const { notify } = useToast();

  const [openToOpportunities, setOpenToOpportunities] = React.useState(
    initialOpenToOpportunities
  );
  const [shareContactWithHR, setShareContactWithHR] = React.useState(initialShareContactWithHR);
  const [sections, setSections] = React.useState<PublicSectionsConfig>(initialSections);
  const [saving, setSaving] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updatePrivacyAction({
      openToOpportunities,
      shareContactWithHR,
      publicSections: sections,
    });
    setSaving(false);

    notify({
      title: res.success ? "Preferences saved" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) {
      router.refresh();
    }
  }

  const sectionItems: { key: keyof PublicSectionsConfig; label: string; desc: string }[] = [
    {
      key: "overview",
      label: "Profile Overview & 3C Summary",
      desc: "Headline, qualification level, and overall 3C score metrics.",
    },
    {
      key: "skills",
      label: "Skills & 3C Breakdown",
      desc: "Assessed skills, Cognitive/Comprehensive/Confidence scores, and level badges.",
    },
    {
      key: "evidence",
      label: "Verified & Submitted Evidence",
      desc: "Certificates, courses, and projects with verification badges.",
    },
    {
      key: "pools",
      label: "Student Pool Participation",
      desc: "SDLC roles and collaborative project sprints.",
    },
    {
      key: "reviews",
      label: "Peer Reviews",
      desc: "Constructive feedback and recommended learning tracks.",
    },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Your Public Skill Dashboard URL</CardTitle>
          <CardDescription>
            Share this read-only credential link on LinkedIn, WhatsApp, or job applications.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <code className="rounded border border-line bg-canvas px-3 py-2 text-sm text-navy break-all">
            {publicUrl}
          </code>
          <div className="flex items-center gap-2 shrink-0">
            <CopyLinkButton url={publicUrl} label="Copy link" />
            <Link
              href={`/${username}`}
              className="inline-flex items-center gap-1.5 rounded border border-line bg-white px-3 py-1.5 text-sm font-semibold text-navy hover:bg-canvas"
            >
              <span>Open</span>
              <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Public Dashboard Sections</CardTitle>
          <CardDescription>
            Private sections are stripped on the server and never sent to public visitors.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-line">
          {sectionItems.map((item) => (
            <label
              key={item.key}
              className="py-3.5 flex items-start justify-between gap-4 cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-navy">{item.label}</p>
                <p className="text-xs text-muted">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={sections[item.key]}
                onChange={(e) =>
                  setSections((prev) => ({ ...prev, [item.key]: e.target.checked }))
                }
                className="h-4 w-4 mt-1 accent-teal"
              />
            </label>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>HR Discovery &amp; Contact Opt-In</CardTitle>
          <CardDescription>
            Control whether approved HR recruiters can find your profile or reveal your contact
            details.
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-line">
          <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-navy">Open to Opportunities</p>
              <p className="text-xs text-muted">
                Allow approved HR accounts to discover your profile in candidate search.
              </p>
            </div>
            <input
              type="checkbox"
              checked={openToOpportunities}
              onChange={(e) => setOpenToOpportunities(e.target.checked)}
              className="h-4 w-4 mt-1 accent-teal"
            />
          </label>

          <label className="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-navy">
                Share LinkedIn &amp; Contact Email with Approved HR
              </p>
              <p className="text-xs text-muted">
                Every HR reveal is logged in KILS audit records. Never shown on your public URL.
              </p>
            </div>
            <input
              type="checkbox"
              checked={shareContactWithHR}
              onChange={(e) => setShareContactWithHR(e.target.checked)}
              className="h-4 w-4 mt-1 accent-teal"
            />
          </label>
        </CardContent>
      </Card>

      <Button type="submit" disabled={saving}>
        {saving ? "Saving Preferences..." : "Save Privacy & Sharing Settings"}
      </Button>
    </form>
  );
}
