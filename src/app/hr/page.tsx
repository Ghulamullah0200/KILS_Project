import Link from "next/link";
import { ExternalLink, Briefcase } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { CandidateActions } from "@/components/hr/candidate-actions";
import { requireApprovedHRPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { SDLC_ROLE_LABELS, SKILL_LEVEL_LABELS } from "@/lib/constants";
import type { Prisma, SDLCRole, SkillLevel } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function HRCandidateSearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    skill?: string;
    level?: string;
    minScore?: string;
    maxScore?: string;
    sdlcRole?: string;
    openOnly?: string;
    page?: string;
  }>;
}) {
  const hrUser = await requireApprovedHRPage();
  const params = await searchParams;

  const page = Math.max(1, Number(params.page || "1") || 1);
  const pageSize = 8;

  const skillFilter = params.skill || "";
  const levelFilter = (params.level || "") as SkillLevel | "";
  const minScore = params.minScore ? Number(params.minScore) : undefined;
  const maxScore = params.maxScore ? Number(params.maxScore) : undefined;
  const sdlcRole = (params.sdlcRole || "") as SDLCRole | "";
  const openOnly = params.openOnly !== "false"; // default true to show open candidates, toggleable

  const userSkillCriteria: Prisma.UserSkillWhereInput = {
    ...(skillFilter ? { skillId: skillFilter } : {}),
    ...(levelFilter ? { level: levelFilter } : {}),
    ...(minScore !== undefined && !Number.isNaN(minScore) ? { overallScore: { gte: minScore } } : {}),
    ...(maxScore !== undefined && !Number.isNaN(maxScore) ? { overallScore: { lte: maxScore } } : {}),
  };

  if (
    minScore !== undefined &&
    !Number.isNaN(minScore) &&
    maxScore !== undefined &&
    !Number.isNaN(maxScore)
  ) {
    userSkillCriteria.overallScore = { gte: minScore, lte: maxScore };
  }

  const whereClause: Prisma.UserWhereInput = {
    role: { in: ["STUDENT", "REVIEWER"] },
    status: "ACTIVE",
    ...(openOnly ? { profile: { is: { openToOpportunities: true } } } : {}),
    ...(Object.keys(userSkillCriteria).length > 0
      ? { userSkills: { some: userSkillCriteria } }
      : {}),
    ...(sdlcRole ? { poolMemberships: { some: { sdlcRole } } } : {}),
  };

  const [skills, totalCandidates, candidates, myShortlists] = await Promise.all([
    prisma.skill.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.user.count({ where: whereClause }),
    prisma.user.findMany({
      where: whereClause,
      select: {
        id: true,
        name: true,
        username: true,
        qualificationLevel: true,
        currentRoleTitle: true,
        profile: {
          select: {
            headline: true,
            openToOpportunities: true,
            shareContactWithHR: true,
          },
        },
        userSkills: {
          include: { skill: { select: { name: true } } },
          orderBy: { overallScore: "desc" },
        },
        poolMemberships: {
          select: { sdlcRole: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.hRShortlist.findMany({
      where: { hrUserId: hrUser.id },
      select: { candidateId: true },
    }),
  ]);

  const shortlistedIds = new Set(myShortlists.map((s) => s.candidateId));
  const totalPages = Math.max(1, Math.ceil(totalCandidates / pageSize));

  return (
    <DashboardShell
      user={hrUser}
      title="HR Candidate Search"
      subtitle="Search verified student profiles by 3C score, skill level, and SDLC experience."
    >
      <div className="space-y-6">
        <Card>
          <CardContent className="p-4">
            <form method="GET" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
              <div>
                <label htmlFor="skill" className="block text-xs font-semibold text-ink mb-1">
                  Skill
                </label>
                <select
                  id="skill"
                  name="skill"
                  defaultValue={skillFilter}
                  className="w-full rounded border border-line bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="">Any Skill</option>
                  {skills.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="level" className="block text-xs font-semibold text-ink mb-1">
                  Level
                </label>
                <select
                  id="level"
                  name="level"
                  defaultValue={levelFilter}
                  className="w-full rounded border border-line bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="">Any Level</option>
                  {(["BEGINNER", "INTERMEDIATE", "ADVANCED", "PROFESSIONAL"] as const).map(
                    (lvl) => (
                      <option key={lvl} value={lvl}>
                        {SKILL_LEVEL_LABELS[lvl]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label htmlFor="sdlcRole" className="block text-xs font-semibold text-ink mb-1">
                  SDLC Role
                </label>
                <select
                  id="sdlcRole"
                  name="sdlcRole"
                  defaultValue={sdlcRole}
                  className="w-full rounded border border-line bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="">Any SDLC Role</option>
                  {Object.entries(SDLC_ROLE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="minScore" className="block text-xs font-semibold text-ink mb-1">
                  3C Score Range
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    id="minScore"
                    name="minScore"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Min"
                    defaultValue={params.minScore || ""}
                    className="w-full rounded border border-line bg-white px-2 py-1.5 text-sm"
                  />
                  <span className="text-muted text-xs">–</span>
                  <input
                    aria-label="Max 3C Score"
                    name="maxScore"
                    type="number"
                    min={0}
                    max={100}
                    placeholder="Max"
                    defaultValue={params.maxScore || ""}
                    className="w-full rounded border border-line bg-white px-2 py-1.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="openOnly" className="block text-xs font-semibold text-ink mb-1">
                  Availability
                </label>
                <select
                  id="openOnly"
                  name="openOnly"
                  defaultValue={openOnly ? "true" : "false"}
                  className="w-full rounded border border-line bg-white px-2.5 py-1.5 text-sm"
                >
                  <option value="true">Open to opportunities</option>
                  <option value="false">All active students</option>
                </select>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 rounded bg-teal px-3 py-1.5 text-sm font-semibold text-white hover:bg-teal-hover"
                >
                  Search
                </button>
                <Link
                  href="/hr"
                  className="rounded border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink hover:bg-canvas"
                >
                  Reset
                </Link>
              </div>
            </form>
          </CardContent>
        </Card>

        {candidates.length === 0 ? (
          <EmptyState
            icon={<Briefcase className="h-5 w-5" strokeWidth={1.5} />}
            title="No candidates match these criteria"
            description="Broaden the 3C score range or toggle availability filters."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {candidates.map((cand) => {
              const canReveal = Boolean(
                cand.profile?.openToOpportunities && cand.profile?.shareContactWithHR
              );
              const distinctSdlc = Array.from(
                new Set(cand.poolMemberships.map((pm) => pm.sdlcRole))
              );
              return (
                <Card key={cand.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle>{cand.name}</CardTitle>
                        {cand.profile?.openToOpportunities && (
                          <Badge variant="success">Open</Badge>
                        )}
                      </div>
                      <CardDescription>
                        {cand.currentRoleTitle} &middot; {cand.qualificationLevel}
                      </CardDescription>
                    </div>
                    <Link
                      href={`/${cand.username}`}
                      className="inline-flex items-center gap-1 rounded border border-line bg-white px-2.5 py-1 text-xs font-semibold text-navy hover:bg-canvas shrink-0"
                    >
                      <span>View dashboard</span>
                      <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </Link>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {cand.profile?.headline && (
                      <p className="text-sm text-ink">{cand.profile.headline}</p>
                    )}

                    <div className="flex flex-wrap gap-2">
                      {cand.userSkills.map((us) => (
                        <Badge key={us.id} variant="teal">
                          {us.skill.name}: {us.overallScore}/100 ({SKILL_LEVEL_LABELS[us.level]})
                        </Badge>
                      ))}
                      {distinctSdlc.map((role) => (
                        <Badge key={role} variant="navy">
                          SDLC: {SDLC_ROLE_LABELS[role]}
                        </Badge>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-line">
                      <CandidateActions
                        candidateId={cand.id}
                        isShortlisted={shortlistedIds.has(cand.id)}
                        canRevealContact={canReveal}
                      />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}

        <Pagination
          currentPage={page}
          totalPages={totalPages}
          buildHref={(p) => {
            const sp = new URLSearchParams();
            if (skillFilter) sp.set("skill", skillFilter);
            if (levelFilter) sp.set("level", levelFilter);
            if (params.minScore) sp.set("minScore", params.minScore);
            if (params.maxScore) sp.set("maxScore", params.maxScore);
            if (sdlcRole) sp.set("sdlcRole", sdlcRole);
            sp.set("openOnly", openOnly ? "true" : "false");
            sp.set("page", String(p));
            return `/hr?${sp.toString()}`;
          }}
        />
      </div>
    </DashboardShell>
  );
}
