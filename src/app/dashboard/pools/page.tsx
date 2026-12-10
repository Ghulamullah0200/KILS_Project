import Link from "next/link";
import { Users, ArrowRight } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { JoinPoolForm } from "@/components/pools/join-pool-form";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { SDLC_ROLE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function StudentPoolsPage() {
  const user = await requireStudentOrReviewerPage();

  const pools = await prisma.pool.findMany({
    include: {
      skill: { select: { name: true } },
      members: {
        where: { userId: user.id },
        select: { sdlcRole: true },
      },
      _count: {
        select: { members: true, tasks: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const isRestricted = user.status !== "ACTIVE";

  return (
    <DashboardShell
      user={user}
      title="Student Pools"
      subtitle="Join a skill track cohort, take an SDLC role, and collaborate on real project deliverables."
    >
      {pools.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" strokeWidth={1.5} />}
          title="No active Student Pools"
          description="Check back soon for new cohort sprints."
        />
      ) : (
        <div className="space-y-5">
          {pools.map((pool) => {
            const myMembership = pool.members[0];
            return (
              <Card key={pool.id}>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CardTitle>{pool.title}</CardTitle>
                      <Badge variant="navy">{pool.skill.name}</Badge>
                      {myMembership && (
                        <Badge variant="teal">
                          Your Role: {SDLC_ROLE_LABELS[myMembership.sdlcRole]}
                        </Badge>
                      )}
                    </div>
                    <CardDescription>
                      {pool._count.members} teammates &middot; {pool._count.tasks} tasks
                    </CardDescription>
                  </div>

                  {myMembership ? (
                    <Link
                      href={`/dashboard/pools/${pool.id}`}
                      className="inline-flex items-center gap-1.5 rounded bg-teal px-4 py-2 text-xs font-semibold text-white hover:bg-teal-hover shrink-0"
                    >
                      <span>Open Pool Board</span>
                      <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                    </Link>
                  ) : (
                    <JoinPoolForm poolId={pool.id} disabled={isRestricted} />
                  )}
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-ink leading-relaxed">{pool.projectBrief}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}
