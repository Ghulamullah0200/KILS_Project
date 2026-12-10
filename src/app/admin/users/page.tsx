import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import {
  HRApprovalButtons,
  UserStatusModal,
  VerifyEvidenceButton,
} from "@/components/admin/user-moderation-controls";
import { requireAdminPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { ROLE_LABELS, STATUS_LABELS } from "@/lib/constants";
import type { AccountStatus, Prisma, Role } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminUsersEvidencePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; page?: string }>;
}) {
  const admin = await requireAdminPage();
  const params = await searchParams;
  const page = Math.max(1, Number(params.page || "1") || 1);
  const pageSize = 10;

  const q = params.q?.trim() || "";
  const roleFilter = (params.role || "") as Role | "";
  const statusFilter = (params.status || "") as AccountStatus | "";

  const whereClause: Prisma.UserWhereInput = {
    ...(roleFilter ? { role: roleFilter } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
            { username: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [totalUsers, users, evidences] = await Promise.all([
    prisma.user.count({ where: whereClause }),
    prisma.user.findMany({
      where: whereClause,
      // Explicitly omit passwordHash
      select: {
        id: true,
        name: true,
        email: true,
        username: true,
        role: true,
        status: true,
        statusReason: true,
        createdAt: true,
        _count: {
          select: { userSkills: true, evidences: true, testAttempts: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.evidence.findMany({
      include: {
        user: { select: { name: true, username: true } },
        skill: { select: { name: true } },
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 20,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalUsers / pageSize));

  return (
    <DashboardShell
      user={admin}
      title="Users & Evidence Verification"
      subtitle="Approve HR applications, moderate account statuses, and verify student evidence."
    >
      <div className="space-y-8">
        {/* Search & Filters */}
        <Card>
          <CardContent className="p-4">
            <form method="GET" className="flex flex-wrap items-end gap-3">
              <div className="flex-1 min-w-[200px]">
                <label htmlFor="q" className="block text-xs font-semibold text-ink mb-1">
                  Search Users
                </label>
                <input
                  id="q"
                  name="q"
                  defaultValue={q}
                  placeholder="Name, email, or username..."
                  className="w-full rounded border border-line bg-white px-3 py-1.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="role" className="block text-xs font-semibold text-ink mb-1">
                  Role
                </label>
                <select
                  id="role"
                  name="role"
                  defaultValue={roleFilter}
                  className="rounded border border-line bg-white px-3 py-1.5 text-sm"
                >
                  <option value="">All Roles</option>
                  {(["STUDENT", "REVIEWER", "HR", "ADMIN"] as const).map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="status" className="block text-xs font-semibold text-ink mb-1">
                  Status
                </label>
                <select
                  id="status"
                  name="status"
                  defaultValue={statusFilter}
                  className="rounded border border-line bg-white px-3 py-1.5 text-sm"
                >
                  <option value="">All Statuses</option>
                  {(["ACTIVE", "PENDING", "RESTRICTED", "BLOCKED"] as const).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="rounded bg-navy px-4 py-1.5 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Apply
              </button>
              <Link
                href="/admin/users"
                className="rounded border border-line bg-white px-4 py-1.5 text-sm font-semibold text-ink hover:bg-canvas"
              >
                Reset
              </Link>
            </form>
          </CardContent>
        </Card>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>Platform Users ({totalUsers})</CardTitle>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs uppercase text-muted">
                  <th className="px-4 py-3 font-semibold">User</th>
                  <th className="px-4 py-3 font-semibold">Role</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Record</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-canvas/50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy">{u.name}</p>
                      <p className="text-xs text-muted">
                        @{u.username} &middot; {u.email}
                      </p>
                      {u.statusReason && (
                        <p className="text-xs text-warning mt-0.5">Reason: {u.statusReason}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="navy">{ROLE_LABELS[u.role]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          u.status === "ACTIVE"
                            ? "success"
                            : u.status === "PENDING"
                              ? "warning"
                              : u.status === "RESTRICTED"
                                ? "warning"
                                : "danger"
                        }
                      >
                        {STATUS_LABELS[u.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {u._count.userSkills} skills &middot; {u._count.testAttempts} tests &middot;{" "}
                      {u._count.evidences} evidence
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {(u.role === "STUDENT" || u.role === "REVIEWER") && (
                          <Link
                            href={`/${u.username}`}
                            className="inline-flex items-center gap-1 rounded border border-line bg-white px-2.5 py-1 text-xs font-semibold text-teal hover:bg-canvas"
                          >
                            <span>Profile</span>
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                          </Link>
                        )}
                        {u.role === "HR" && u.status === "PENDING" ? (
                          <HRApprovalButtons userId={u.id} />
                        ) : (
                          <UserStatusModal
                            userId={u.id}
                            userName={u.name}
                            currentStatus={u.status}
                            disabled={u.id === admin.id}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
          <div className="px-4 pb-4">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              buildHref={(p) => {
                const sp = new URLSearchParams();
                if (q) sp.set("q", q);
                if (roleFilter) sp.set("role", roleFilter);
                if (statusFilter) sp.set("status", statusFilter);
                sp.set("page", String(p));
                return `/admin/users?${sp.toString()}`;
              }}
            />
          </div>
        </Card>

        {/* Evidence Verification Queue */}
        <Card>
          <CardHeader>
            <CardTitle>Evidence Verification Queue</CardTitle>
            <CardDescription>
              Inspect submitted certificates, courses, and projects before marking them Verified.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-line bg-canvas text-xs uppercase text-muted">
                  <th className="px-4 py-3 font-semibold">Student</th>
                  <th className="px-4 py-3 font-semibold">Evidence</th>
                  <th className="px-4 py-3 font-semibold">Proof</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {evidences.map((ev) => {
                  const link = ev.proofUrl || ev.fileUrl;
                  return (
                    <tr key={ev.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-navy">{ev.user.name}</p>
                        <p className="text-xs text-muted">@{ev.user.username}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{ev.title}</p>
                        <p className="text-xs text-muted">
                          {ev.skill.name} &middot; {ev.type} &middot; {ev.providerOrRole}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        {link ? (
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-teal hover:underline"
                          >
                            <span>Open Proof</span>
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                          </a>
                        ) : (
                          <span className="text-xs text-muted">None</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={ev.status === "VERIFIED" ? "success" : "default"}>
                          {ev.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <VerifyEvidenceButton evidenceId={ev.id} currentStatus={ev.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
