import { DashboardShell } from "@/components/layout/dashboard-shell";
import { SettingsForms } from "@/components/dashboard/settings-forms";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireStudentOrReviewerPage();

  const profile = await prisma.profile.findUnique({
    where: { userId: user.id },
    select: {
      headline: true,
      bio: true,
      linkedinUrl: true,
      contactEmail: true,
    },
  });

  return (
    <DashboardShell
      user={user}
      title="Account Settings"
      subtitle="Manage your profile information, password, HR contact preferences, and feedback."
    >
      <SettingsForms
        initialProfile={{
          name: user.name,
          qualificationLevel: user.qualificationLevel,
          currentRoleTitle: user.currentRoleTitle,
          headline: profile?.headline || "",
          bio: profile?.bio || "",
          linkedinUrl: profile?.linkedinUrl || "",
          contactEmail: profile?.contactEmail || "",
        }}
      />
    </DashboardShell>
  );
}
