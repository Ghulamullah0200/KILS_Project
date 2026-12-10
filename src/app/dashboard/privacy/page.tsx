import { DashboardShell } from "@/components/layout/dashboard-shell";
import { PrivacyForm } from "@/components/dashboard/privacy-form";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { parsePublicSections } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function PrivacySharingPage() {
  const user = await requireStudentOrReviewerPage();

  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: {
      openToOpportunities: true,
      shareContactWithHR: true,
      publicSections: true,
    },
  });

  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/${user.username}`;

  return (
    <DashboardShell
      user={user}
      title="Privacy & Sharing"
      subtitle="Decide what appears on your public dashboard and how HR recruiters can reach you."
    >
      <PrivacyForm
        publicUrl={publicUrl}
        username={user.username}
        initialOpenToOpportunities={profile?.openToOpportunities ?? false}
        initialShareContactWithHR={profile?.shareContactWithHR ?? false}
        initialSections={parsePublicSections(profile?.publicSections)}
      />
    </DashboardShell>
  );
}
