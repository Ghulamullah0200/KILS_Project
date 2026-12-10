import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { requireAdminPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const admin = await requireAdminPage();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || "1") || 1);
  const pageSize = 20;

  const [totalLogs, logs, reveals] = await Promise.all([
    prisma.auditLog.count(),
    prisma.auditLog.findMany({
      include: {
        actor: { select: { name: true, username: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.contactReveal.findMany({
      include: {
        hrUser: { select: { name: true, email: true } },
        candidate: { select: { name: true, username: true } },
      },
      orderBy: { revealedAt: "desc" },
      take: 15,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalLogs / pageSize));

  return (
    <DashboardShell
      user={admin}
      title="Audit Log & HR Contact Reveals"
      subtitle="Immutable trail of administrative moderation and HR candidate contact access."
    >
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Recent HR Contact Reveals</CardTitle>
            <CardDescription>
              Every time an approved HR user reveals opted-in student contact details
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {reveals.length === 0 ? (
              <p className="p-6 text-sm text-muted">No HR contact reveals recorded yet.</p>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line bg-canvas text-xs uppercase text-muted">
                    <th className="px-4 py-2.5 font-semibold">HR User</th>
                    <th className="px-4 py-2.5 font-semibold">Candidate</th>
                    <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {reveals.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-2.5">
                        {r.hrUser.name} <span className="text-xs text-muted">({r.hrUser.email})</span>
                      </td>
                      <td className="px-4 py-2.5">
                        {r.candidate.name}{" "}
                        <span className="text-xs text-muted">@{r.candidate.username}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted">
                        {r.revealedAt.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>System Audit Log ({totalLogs})</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            {logs.length === 0 ? (
              <p className="p-6 text-sm text-muted">No audit events logged yet.</p>
            ) : (
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="border-b border-line bg-canvas text-xs uppercase text-muted">
                    <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                    <th className="px-4 py-2.5 font-semibold">Actor</th>
                    <th className="px-4 py-2.5 font-semibold">Action</th>
                    <th className="px-4 py-2.5 font-semibold">Target</th>
                    <th className="px-4 py-2.5 font-semibold">Metadata</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-4 py-2.5 text-xs text-muted whitespace-nowrap">
                        {log.createdAt.toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="font-medium text-navy">{log.actor.name}</span>{" "}
                        <Badge variant="navy">{log.actor.role}</Badge>
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant="teal">{log.action}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-ink">
                        {log.targetType} ({log.targetId.slice(0, 8)}...)
                      </td>
                      <td className="px-4 py-2.5 text-xs text-muted">
                        {log.metadata ? JSON.stringify(log.metadata) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
          <div className="px-4 pb-4">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              buildHref={(p) => `/admin/audit?page=${p}`}
            />
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
