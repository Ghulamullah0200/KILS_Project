import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { InboxResolveButton } from "@/components/admin/inbox-resolve-button";
import { requireAdminPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { CONTACT_SUBJECT_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function AdminInboxesPage() {
  const admin = await requireAdminPage();

  const [contacts, feedbacks] = await Promise.all([
    prisma.contactMessage.findMany({
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 50,
    }),
    prisma.feedback.findMany({
      include: { user: { select: { name: true, username: true } } },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 50,
    }),
  ]);

  return (
    <DashboardShell
      user={admin}
      title="Admin Inboxes"
      subtitle="Manage public Contact Us inquiries and student platform feedback."
    >
      <Tabs defaultValue="contact">
        <TabsList>
          <TabsTrigger value="contact">Contact Messages ({contacts.length})</TabsTrigger>
          <TabsTrigger value="feedback">Student Feedback ({feedbacks.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="contact">
          <div className="space-y-3">
            {contacts.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-muted">
                  No contact messages received yet.
                </CardContent>
              </Card>
            ) : (
              contacts.map((msg) => (
                <Card key={msg.id}>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy">{msg.name}</span>
                        <span className="text-xs text-muted">({msg.email})</span>
                        <Badge variant="navy">
                          {CONTACT_SUBJECT_LABELS[msg.subject] || msg.subject}
                        </Badge>
                        <Badge variant={msg.status === "OPEN" ? "warning" : "success"}>
                          {msg.status === "OPEN" ? "Open" : "Resolved"}
                        </Badge>
                      </div>
                      <p className="text-sm text-ink whitespace-pre-wrap">{msg.message}</p>
                      <p className="text-xs text-muted">{msg.createdAt.toLocaleString()}</p>
                    </div>
                    {msg.status === "OPEN" && <InboxResolveButton type="CONTACT" id={msg.id} />}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="feedback">
          <div className="space-y-3">
            {feedbacks.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-muted">
                  No student feedback submitted yet.
                </CardContent>
              </Card>
            ) : (
              feedbacks.map((fb) => (
                <Card key={fb.id}>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-navy">{fb.user.name}</span>
                        <span className="text-xs text-muted">@{fb.user.username}</span>
                        <Badge variant="teal">{fb.category}</Badge>
                        <Badge variant={fb.status === "OPEN" ? "warning" : "success"}>
                          {fb.status === "OPEN" ? "Open" : "Resolved"}
                        </Badge>
                      </div>
                      <p className="text-sm text-ink whitespace-pre-wrap">{fb.message}</p>
                      <p className="text-xs text-muted">{fb.createdAt.toLocaleString()}</p>
                    </div>
                    {fb.status === "OPEN" && <InboxResolveButton type="FEEDBACK" id={fb.id} />}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </DashboardShell>
  );
}
