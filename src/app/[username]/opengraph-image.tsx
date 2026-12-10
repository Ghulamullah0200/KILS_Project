import { ImageResponse } from "next/og";
import { prisma } from "@/lib/prisma";
import { SKILL_LEVEL_LABELS } from "@/lib/constants";
import { isReservedUsername } from "@/lib/username";

export const runtime = "nodejs";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const lower = username.toLowerCase();

  let displayName = "KILS Verified Student";
  let roleLine = "Kryzora Institute of Learning Skills";
  let topSkillText = "3C Skill Dashboard";
  let levelText = "Verified Profile";

  if (!isReservedUsername(lower)) {
    const user = await prisma.user.findUnique({
      where: { username: lower },
      select: {
        id: true,
        name: true,
        status: true,
        qualificationLevel: true,
        currentRoleTitle: true,
        userSkills: {
          where: { level: { not: "UNASSESSED" } },
          include: { skill: { select: { name: true } } },
          orderBy: { overallScore: "desc" },
          take: 1,
        },
      },
    });

    if (user && user.status !== "BLOCKED") {
      displayName = user.name;
      roleLine = `${user.currentRoleTitle} · ${user.qualificationLevel}`;
      const top = user.userSkills[0];
      if (top) {
        topSkillText = `${top.skill.name} (${top.overallScore}/100)`;
        levelText = SKILL_LEVEL_LABELS[top.level] || top.level;
      }
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F5F7FA",
          padding: "56px",
          fontFamily: "sans-serif",
          borderTop: "16px solid #0A1330",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "20px",
                fontWeight: 700,
                color: "#0E7C86",
                letterSpacing: "2px",
                textTransform: "uppercase",
              }}
            >
              Kryzora Institute of Learning Skills (KILS)
            </span>
            <span style={{ fontSize: "16px", color: "#6B7280", marginTop: "6px" }}>
              Innovate | Build | Scale
            </span>
          </div>
          <div
            style={{
              backgroundColor: "#0A1330",
              color: "#FFFFFF",
              padding: "10px 20px",
              borderRadius: "6px",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            {levelText}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#FFFFFF",
            border: "2px solid #D8DEE6",
            borderRadius: "8px",
            padding: "40px",
          }}
        >
          <span style={{ fontSize: "52px", fontWeight: 700, color: "#0A1330" }}>
            {displayName}
          </span>
          <span style={{ fontSize: "24px", color: "#6B7280", marginTop: "10px" }}>
            {roleLine}
          </span>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              marginTop: "32px",
              gap: "16px",
            }}
          >
            <div
              style={{
                backgroundColor: "#E6F4F5",
                border: "1px solid #0E7C86",
                color: "#0E7C86",
                padding: "12px 22px",
                borderRadius: "6px",
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              Top Skill: {topSkillText}
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#6B7280",
          }}
        >
          <span>Verified 3C Skill Dashboard</span>
          <span>/{lower}</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
