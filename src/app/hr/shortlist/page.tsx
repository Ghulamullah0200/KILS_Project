import Link from "next/link";
import { Download, ExternalLink, Bookmark } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ShortlistNotes } from "@/components/hr/shortlist-notes";
import { requireApprovedHRPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { SKILL_LEVEL_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HRShortlistPage() {
  const hrUser = await requireApprovedHRPage();

  const shortlist = await prisma.hRShortlist.findMany({
    where: { hrUserId: hrUser.id },
    include: {
      candidate: {
        select: {
          id: true,
          name: true,
          username: true,
          currentRoleTitle: true,
          qualificationLevel: true,
          userSkills: {
            include: { skill: { select: { name: true } } },
            orderBy: { overallScore: "desc" },
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <DashboardShell
      user={hrUser}
      title="HR Shortlist & Notes"
      subtitle="Review bookmarked candidates, record notes, and export your shortlist as CSV."
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted">
            {shortlist.length} shortlisted candidate{shortlist.length === 1 ? "" : "s"}
          </p>
          {shortlist.length > 0 && (
            <a
              href="/api/hr/shortlist/export"
              download="kils-shortlist.csv"
              className="inline-flex items-center gap-2 rounded bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-hover"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>Export Shortlist CSV</span>
            </a>
          )}
        </div>

        {shortlist.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" strokeWidth={1.5} />}
            title="Your shortlist is empty"
            description="Search verified candidates and click Shortlist to track them here."
            action={
              <Link
                href="/hr"
                className="rounded bg-teal px-4 py-2 text-sm font-semibold text-white hover:bg-teal-hover"
              >
                Browse Candidates
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {shortlist.map((item) => (
              <Card key={item.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div>
                    <CardTitle>{item.candidate.name}</CardTitle>
                    <CardDescription>
                      @{item.candidate.username} &middot; {item.candidate.currentRoleTitle} &middot;{" "}
                      {item.candidate.qualificationLevel}
                    </CardDescription>
                  </div>
                  <Link
                    href={`/${item.candidate.username}`}
                    className="inline-flex items-center gap-1 rounded border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-canvas"
                  >
                    <span>View Dashboard</span>
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Link>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {item.candidate.userSkills.map((us) => (
                      <Badge key={us.id} variant="teal">
                        {us.skill.name}: {us.overallScore}/100 ({SKILL_LEVEL_LABELS[us.level]})
                      </Badge>
                    ))}
                  </div>
                  <ShortlistNotes candidateId={item.candidate.id} initialNotes={item.notes} />
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
