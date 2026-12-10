import Link from "next/link";
import { subDays, format } from "date-fns";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  AdminActivityLineChart,
  AdminRoleBarChart,
} from "@/components/charts/admin-metrics-chart";
import { requireAdminPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { ROLE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const admin = await requireAdminPage();
  const sevenDaysAgo = subDays(new Date(), 7);
  const fourteenDaysAgo = subDays(new Date(), 14);

  const [
    roleCounts,
    newRegistrations,
    pendingHRCount,
    testsTaken,
    poolMembersCount,
    poolTasksCount,
    reviewsCount,
    openContacts,
    openFeedback,
    recentTests,
    recentReviews,
  ] = await Promise.all([
    prisma.user.groupBy({
      by: ["role"],
      _count: { id: true },
    }),
    prisma.user.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.user.count({ where: { role: "HR", status: "PENDING" } }),
    prisma.testAttempt.count({ where: { submittedAt: { not: null } } }),
    prisma.poolMember.count(),
    prisma.task.count(),
    prisma.review.count(),
    prisma.contactMessage.count({ where: { status: "OPEN" } }),
    prisma.feedback.count({ where: { status: "OPEN" } }),
    prisma.testAttempt.findMany({
      where: { submittedAt: { gte: fourteenDaysAgo } },
      select: { submittedAt: true },
    }),
    prisma.review.findMany({
      where: { createdAt: { gte: fourteenDaysAgo } },
      select: { createdAt: true },
    }),
  ]);

  const roleChartData = (["STUDENT", "REVIEWER", "HR", "ADMIN"] as const).map((r) => ({
    role: ROLE_LABELS[r] || r,
    count: roleCounts.find((rc) => rc.role === r)?._count.id ?? 0,
  }));

  const totalUsers = roleChartData.reduce((acc, r) => acc + r.count, 0);

  // Build 7-day trend buckets
  const activityData = Array.from({ length: 7 }).map((_, i) => {
    const dayDate = subDays(new Date(), 6 - i);
    const key = format(dayDate, "yyyy-MM-dd");
    return {
      day: format(dayDate, "MMM d"),
      tests: recentTests.filter(
        (t) => t.submittedAt && format(t.submittedAt, "yyyy-MM-dd") === key
      ).length,
      reviews: recentReviews.filter((r) => format(r.createdAt, "yyyy-MM-dd") === key).length,
    };
  });

  return (
    <DashboardShell
      user={admin}
      title="Admin Platform Overview"
      subtitle="Monitor registrations, assessment activity, moderation queues, and audit metrics."
    >
      <div className="space-y-6">
        {/* Alert banners */}
        {(pendingHRCount > 0 || openContacts > 0 || openFeedback > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingHRCount > 0 && (
              <div className="rounded border border-warning/40 bg-warning-light p-4 flex items-center justify-between gap-3">
                <p className="text-sm text-ink">
                  <strong className="text-warning">{pendingHRCount}</strong> HR account
                  {pendingHRCount === 1 ? "" : "s"} awaiting approval.
                </p>
                <Link
                  href="/admin/users?status=PENDING"
                  className="text-xs font-semibold text-navy hover:underline shrink-0"
                >
                  Review Queue &rarr;
                </Link>
              </div>
            )}
            {(openContacts > 0 || openFeedback > 0) && (
              <div className="rounded border border-teal/30 bg-teal-light/40 p-4 flex items-center justify-between gap-3">
                <p className="text-sm text-ink">
                  <strong className="text-teal">{openContacts + openFeedback}</strong> open inbox
                  item{openContacts + openFeedback === 1 ? "" : "s"} ({openContacts} contact,{" "}
                  {openFeedback} feedback).
                </p>
                <Link
                  href="/admin/inboxes"
                  className="text-xs font-semibold text-teal hover:underline shrink-0"
                >
                  Open Inboxes &rarr;
                </Link>
              </div>
            )}
          </div>
        )}

        {/* KPI Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">Total Users</p>
              <p className="text-2xl font-bold text-navy tabular-nums mt-1">{totalUsers}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">New Registrations (7d)</p>
              <p className="text-2xl font-bold text-navy tabular-nums mt-1">{newRegistrations}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">3C Tests Taken</p>
              <p className="text-2xl font-bold text-navy tabular-nums mt-1">{testsTaken}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">Pool Activity</p>
              <p className="text-2xl font-bold text-navy tabular-nums mt-1">
                {poolMembersCount} / {poolTasksCount}
              </p>
              <p className="text-[11px] text-muted">members / tasks</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs text-muted">Peer Reviews</p>
              <p className="text-2xl font-bold text-navy tabular-nums mt-1">{reviewsCount}</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Users by Role</CardTitle>
              <CardDescription>Distribution across Students, Reviewers, HR, and Admins</CardDescription>
            </CardHeader>
            <CardContent>
              <AdminRoleBarChart data={roleChartData} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>7-Day Assessment &amp; Review Activity</CardTitle>
              <CardDescription>Daily completed 3C tests and published peer reviews</CardDescription>
            </CardHeader>
            <CardContent>
              <AdminActivityLineChart data={activityData} />
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
