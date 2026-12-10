import { DashboardShell } from "@/components/layout/dashboard-shell";
import { EvidenceManager } from "@/components/dashboard/evidence-manager";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function EvidencePage() {
  const user = await requireStudentOrReviewerPage();

  const [skills, evidences] = await Promise.all([
    prisma.skill.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
    prisma.evidence.findMany({
      where: { userId: user.id },
      include: { skill: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const rows = evidences.map((ev) => ({
    id: ev.id,
    skillName: ev.skill.name,
    type: ev.type,
    title: ev.title,
    providerOrRole: ev.providerOrRole,
    description: ev.description,
    proofUrl: ev.proofUrl,
    fileUrl: ev.fileUrl,
    status: ev.status,
  }));

  return (
    <DashboardShell
      user={user}
      title="Evidence Locker"
      subtitle="Submit certificates, courses, and projects for admin verification."
    >
      <EvidenceManager
        skills={skills}
        items={rows}
        blobEnabled={Boolean(process.env.BLOB_READ_WRITE_TOKEN)}
      />
    </DashboardShell>
  );
}
