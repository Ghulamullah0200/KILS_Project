import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ExternalLink, Award, Users, MessageSquareText } from "lucide-react";
import { PublicHeader } from "@/components/layout/public-header";
import { PublicFooter } from "@/components/layout/public-footer";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CopyLinkButton } from "@/components/dashboard/copy-link-button";
import { prisma } from "@/lib/prisma";
import { getCurrentDbUser } from "@/lib/guards";
import {
  parsePublicSections,
  SDLC_ROLE_LABELS,
  SKILL_LEVEL_LABELS,
} from "@/lib/constants";
import { isReservedUsername } from "@/lib/username";

export const dynamic = "force-dynamic";

async function getPublicProfileData(username: string) {
  const lower = username.toLowerCase();
  if (isReservedUsername(lower)) return null;

  const user = await prisma.user.findUnique({
    where: { username: lower },
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      status: true,
      qualificationLevel: true,
      currentRoleTitle: true,
      reviewerUnlocked: true,
      profile: {
        select: {
          headline: true,
          bio: true,
          openToOpportunities: true,
          publicSections: true,
        },
      },
    },
  });

  if (!user || user.status === "BLOCKED" || (user.role !== "STUDENT" && user.role !== "REVIEWER")) {
    return null;
  }

  return user;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const student = await getPublicProfileData(username);
  if (!student) {
    return { title: "Profile Not Found" };
  }

  const topSkill = await prisma.userSkill.findFirst({
    where: { userId: student.id, level: { not: "UNASSESSED" } },
    include: { skill: { select: { name: true } } },
    orderBy: { overallScore: "desc" },
  });

  const skillSummary = topSkill
    ? `${topSkill.skill.name} (${SKILL_LEVEL_LABELS[topSkill.level]})`
    : "Verified Skill Record";

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const canonicalUrl = `${appUrl}/${student.username}`;

  return {
    title: `${student.name} (@${student.username}) — KILS Skill Dashboard`,
    description: `${student.name} · ${skillSummary} · ${student.qualificationLevel}`,
    openGraph: {
      title: `${student.name} — ${skillSummary}`,
      description:
        student.profile?.headline ||
        `Verified 3C skill record and SDLC pool profile on Kryzora Institute of Learning Skills (KILS).`,
      url: canonicalUrl,
      type: "profile",
    },
    twitter: {
      card: "summary_large_image",
      title: `${student.name} — ${skillSummary}`,
      description: student.profile?.headline || "Verified skill dashboard on KILS.",
    },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const student = await getPublicProfileData(username);
  if (!student) {
    notFound();
  }

  const viewer = await getCurrentDbUser();
  const isOwner = viewer?.id === student.id;
  const sections = parsePublicSections(student.profile?.publicSections);

  // Fetch only sections the student allowed to be public
  const [skills, evidences, pools, reviews] = await Promise.all([
    sections.skills || sections.overview
      ? prisma.userSkill.findMany({
          where: { userId: student.id },
          include: { skill: { select: { name: true } } },
          orderBy: { overallScore: "desc" },
        })
      : Promise.resolve([]),
    sections.evidence
      ? prisma.evidence.findMany({
          where: { userId: student.id },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            type: true,
            title: true,
            providerOrRole: true,
            description: true,
            proofUrl: true,
            fileUrl: true,
            status: true,
            skill: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
    sections.pools
      ? prisma.poolMember.findMany({
          where: { userId: student.id },
          include: {
            pool: {
              select: {
                id: true,
                title: true,
                skill: { select: { name: true } },
              },
            },
          },
          orderBy: { joinedAt: "desc" },
        })
      : Promise.resolve([]),
    sections.reviews
      ? prisma.review.findMany({
          where: { studentId: student.id },
          include: {
            skill: { select: { name: true } },
            reviewer: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ]);

  const topSkill = skills.find((s) => s.level !== "UNASSESSED") ?? null;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const publicUrl = `${appUrl}/${student.username}`;

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicHeader user={viewer ? { name: viewer.name, role: viewer.role } : null} />

      <main className="flex-1 mx-auto max-w-5xl w-full px-4 sm:px-6 py-10 space-y-6">
        {/* Identity Header */}
        <Card>
          <CardContent className="p-6 sm:p-8 flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-2xl sm:text-3xl font-bold text-navy">
                  {student.name}
                </h1>
                <span className="text-sm text-muted">@{student.username}</span>
                {topSkill && (
                  <Badge variant="teal">
                    {topSkill.skill.name}: {SKILL_LEVEL_LABELS[topSkill.level]}
                  </Badge>
                )}
                {student.reviewerUnlocked && <Badge variant="navy">Verified Reviewer</Badge>}
                {student.profile?.openToOpportunities && (
                  <Badge variant="success">Open to Opportunities</Badge>
                )}
              </div>

              <p className="text-sm font-medium text-ink">
                {student.currentRoleTitle} &middot; {student.qualificationLevel}
              </p>

              {sections.overview && student.profile?.headline && (
                <p className="text-base text-navy font-medium pt-1">{student.profile.headline}</p>
              )}
              {sections.overview && student.profile?.bio && (
                <p className="text-sm text-muted max-w-2xl leading-relaxed">
                  {student.profile.bio}
                </p>
              )}
            </div>

            {isOwner && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <CopyLinkButton url={publicUrl} label="Copy link" />
                <Link
                  href="/dashboard/privacy"
                  className="rounded border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy hover:bg-canvas"
                >
                  Edit Visibility
                </Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Skills & 3C Scores */}
        {sections.skills && (
          <Card>
            <CardHeader>
              <CardTitle>Verified 3C Skill Record</CardTitle>
              <CardDescription>
                Server-timed assessments across Cognitive, Comprehensive, and Confidence calibration.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {skills.length === 0 ? (
                <p className="text-sm text-muted">No skills published yet.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {skills.map((us) => (
                    <div key={us.id} className="rounded border border-line bg-canvas p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-serif text-base font-bold text-navy">
                          {us.skill.name}
                        </h3>
                        <Badge variant={us.level === "UNASSESSED" ? "default" : "teal"}>
                          {SKILL_LEVEL_LABELS[us.level]}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-center">
                        <div className="rounded bg-white border border-line p-2">
                          <p className="text-[11px] text-muted">Overall</p>
                          <p className="text-sm font-bold text-navy tabular-nums">
                            {us.overallScore}
                          </p>
                        </div>
                        <div className="rounded bg-white border border-line p-2">
                          <p className="text-[11px] text-muted">Cognitive</p>
                          <p className="text-sm font-bold text-navy tabular-nums">
                            {us.cognitiveScore}
                          </p>
                        </div>
                        <div className="rounded bg-white border border-line p-2">
                          <p className="text-[11px] text-muted">Compreh.</p>
                          <p className="text-sm font-bold text-navy tabular-nums">
                            {us.comprehensiveScore}
                          </p>
                        </div>
                        <div className="rounded bg-white border border-line p-2">
                          <p className="text-[11px] text-muted">Confidence</p>
                          <p className="text-sm font-bold text-navy tabular-nums">
                            {us.confidenceScore}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Evidence */}
        {sections.evidence && (
          <Card>
            <CardHeader>
              <CardTitle>Learning Evidence &amp; Projects</CardTitle>
            </CardHeader>
            <CardContent>
              {evidences.length === 0 ? (
                <p className="text-sm text-muted">No public evidence records.</p>
              ) : (
                <div className="divide-y divide-line">
                  {evidences.map((ev) => {
                    const link = ev.proofUrl || ev.fileUrl;
                    return (
                      <div
                        key={ev.id}
                        className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {ev.status === "VERIFIED" ? (
                              <CheckCircle2
                                className="h-4 w-4 text-success shrink-0"
                                strokeWidth={1.5}
                              />
                            ) : (
                              <Award className="h-4 w-4 text-muted shrink-0" strokeWidth={1.5} />
                            )}
                            <span className="font-semibold text-navy">{ev.title}</span>
                            <Badge variant="navy">{ev.type}</Badge>
                            <Badge variant={ev.status === "VERIFIED" ? "success" : "default"}>
                              {ev.status === "VERIFIED" ? "Verified by admin" : "Unverified"}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted">
                            {ev.skill.name} &middot; {ev.providerOrRole}
                          </p>
                          {ev.description && <p className="text-sm text-ink">{ev.description}</p>}
                        </div>
                        {link && (
                          <a
                            href={link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded border border-line bg-white px-3 py-1.5 text-xs font-semibold text-teal hover:bg-canvas shrink-0"
                          >
                            <span>Proof</span>
                            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.5} />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Pools */}
        {sections.pools && (
          <Card>
            <CardHeader>
              <CardTitle>SDLC Student Pool Participation</CardTitle>
            </CardHeader>
            <CardContent>
              {pools.length === 0 ? (
                <p className="text-sm text-muted">No Student Pool memberships published.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {pools.map((pm) => (
                    <div
                      key={pm.id}
                      className="rounded border border-line bg-canvas p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Users className="h-4 w-4 text-teal shrink-0" strokeWidth={1.5} />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-navy truncate">{pm.pool.title}</p>
                          <p className="text-xs text-muted">{pm.pool.skill.name}</p>
                        </div>
                      </div>
                      <Badge variant="teal">
                        {SDLC_ROLE_LABELS[pm.sdlcRole] || pm.sdlcRole}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Reviews */}
        {sections.reviews && (
          <Card>
            <CardHeader>
              <CardTitle>Peer Reviewer Evaluations</CardTitle>
            </CardHeader>
            <CardContent>
              {reviews.length === 0 ? (
                <p className="text-sm text-muted">No peer reviews published yet.</p>
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="rounded border border-line bg-canvas p-4 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MessageSquareText className="h-4 w-4 text-teal" strokeWidth={1.5} />
                          <span className="font-semibold text-navy">{rev.skill.name}</span>
                          <span className="text-xs text-muted">by {rev.reviewer.name}</span>
                        </div>
                        <Badge variant="navy">
                          Avg{" "}
                          {(
                            (rev.evidenceRating + rev.depthRating + rev.growthRating) /
                            3
                          ).toFixed(1)}{" "}
                          / 5
                        </Badge>
                      </div>
                      <p className="text-sm text-ink">
                        <strong>Strengths:</strong> {rev.strengths}
                      </p>
                      <p className="text-sm text-ink">
                        <strong>Growth Gaps:</strong> {rev.gaps}
                      </p>
                      <p className="text-xs text-teal font-semibold">
                        Recommended Track: {rev.recommendedTrack}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
