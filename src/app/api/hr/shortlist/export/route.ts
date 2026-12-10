import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/guards";
import { canAccessHR } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { serializeToCsv } from "@/lib/sanitize";
import { SKILL_LEVEL_LABELS } from "@/lib/constants";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  let user;
  try {
    user = await requireApiUser();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!canAccessHR(user)) {
    return NextResponse.json({ error: "Approved HR role required." }, { status: 403 });
  }

  const items = await prisma.hRShortlist.findMany({
    where: { hrUserId: user.id },
    include: {
      candidate: {
        select: {
          name: true,
          username: true,
          currentRoleTitle: true,
          qualificationLevel: true,
          profile: {
            select: {
              openToOpportunities: true,
              shareContactWithHR: true,
              contactEmail: true,
              linkedinUrl: true,
            },
          },
          userSkills: {
            include: { skill: { select: { name: true } } },
            orderBy: { overallScore: "desc" },
            take: 1,
          },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const rows = items.map((item) => {
    const c = item.candidate;
    const topSkill = c.userSkills[0];
    const optedIn = Boolean(c.profile?.openToOpportunities && c.profile?.shareContactWithHR);
    return {
      Name: c.name,
      Username: c.username,
      Role: c.currentRoleTitle,
      Qualification: c.qualificationLevel,
      TopSkill: topSkill ? topSkill.skill.name : "Unassessed",
      Level: topSkill ? SKILL_LEVEL_LABELS[topSkill.level] || topSkill.level : "Unassessed",
      OverallScore: topSkill ? topSkill.overallScore : 0,
      ContactEmail: optedIn ? c.profile?.contactEmail || "" : "Private",
      LinkedIn: optedIn ? c.profile?.linkedinUrl || "" : "Private",
      Notes: item.notes,
    };
  });

  const csv = serializeToCsv(rows);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="kils-shortlist.csv"',
    },
  });
}
