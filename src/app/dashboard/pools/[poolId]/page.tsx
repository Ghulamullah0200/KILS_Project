import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Circle } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PoolBoard } from "@/components/pools/pool-board";
import { JoinPoolForm } from "@/components/pools/join-pool-form";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { SDLC_ROLE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

interface Milestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export default async function PoolDetailPage({
  params,
}: {
  params: Promise<{ poolId: string }>;
}) {
  const user = await requireStudentOrReviewerPage();
  const { poolId } = await params;

  const pool = await prisma.pool.findUnique({
    where: { id: poolId },
    include: {
      skill: { select: { name: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, username: true } },
        },
        orderBy: { joinedAt: "asc" },
      },
      tasks: {
        include: {
          assignee: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!pool) {
    notFound();
  }

  const isMember = pool.members.some((m) => m.userId === user.id);
  const milestones = (Array.isArray(pool.milestones)
    ? pool.milestones
    : []) as unknown as Milestone[];

  return (
    <DashboardShell
      user={user}
      title={pool.title}
      subtitle={`${pool.skill.name} SDLC Project Pool`}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/dashboard/pools"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal hover:underline"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            Back to All Pools
          </Link>
          {!isMember && <JoinPoolForm poolId={pool.id} disabled={user.status !== "ACTIVE"} />}
        </div>

        {/* Project Brief & Milestones */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Project Brief</CardTitle>
              <CardDescription>Shared cohort specification and delivery scope</CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <p className="text-sm text-ink leading-relaxed">{pool.projectBrief}</p>

              <div>
                <h3 className="font-serif text-sm font-semibold text-navy mb-2.5">Milestones</h3>
                <ul className="divide-y divide-line border border-line rounded">
                  {milestones.map((m) => (
                    <li
                      key={m.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2">
                        {m.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-success shrink-0" strokeWidth={1.5} />
                        ) : (
                          <Circle className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />
                        )}
                        <span className={m.completed ? "text-ink font-medium" : "text-muted"}>
                          {m.title}
                        </span>
                      </div>
                      <Badge variant={m.completed ? "success" : "default"}>{m.dueDate}</Badge>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Teammates ({pool.members.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-line">
                {pool.members.map((m) => (
                  <li key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                    <Link
                      href={`/${m.user.username}`}
                      className="text-sm font-medium text-navy hover:text-teal truncate"
                    >
                      {m.user.name}
                    </Link>
                    <Badge variant="teal">{SDLC_ROLE_LABELS[m.sdlcRole]}</Badge>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Task Board */}
        <PoolBoard
          poolId={pool.id}
          isMember={isMember && user.status === "ACTIVE"}
          members={pool.members.map((m) => ({ userId: m.user.id, name: m.user.name }))}
          tasks={pool.tasks.map((t) => ({
            id: t.id,
            title: t.title,
            description: t.description,
            status: t.status,
            assigneeName: t.assignee?.name ?? null,
          }))}
        />
      </div>
    </DashboardShell>
  );
}
