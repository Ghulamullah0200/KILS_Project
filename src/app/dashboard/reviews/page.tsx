import { MessageSquareText } from "lucide-react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { HelpfulVoteButton } from "@/components/dashboard/helpful-vote-button";
import { requireStudentOrReviewerPage } from "@/lib/guards";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ReviewsReceivedPage() {
  const user = await requireStudentOrReviewerPage();

  const reviews = await prisma.review.findMany({
    where: { studentId: user.id },
    include: {
      reviewer: { select: { name: true, username: true } },
      skill: { select: { name: true } },
      helpfulVotes: {
        where: { userId: user.id },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <DashboardShell
      user={user}
      title="Reviews Received"
      subtitle="Structured peer feedback and recommended learning tracks from qualified reviewers."
    >
      {reviews.length === 0 ? (
        <EmptyState
          icon={<MessageSquareText className="h-5 w-5" strokeWidth={1.5} />}
          title="No peer reviews yet"
          description="Make your skills and evidence public so qualified reviewers can evaluate your profile."
        />
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <Card key={review.id}>
              <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CardTitle>{review.skill.name}</CardTitle>
                    <Badge variant="navy">Reviewer: {review.reviewer.name}</Badge>
                  </div>
                  <CardDescription>
                    Submitted {review.createdAt.toLocaleDateString()} &middot; Recommended Track:{" "}
                    <strong className="text-ink">{review.recommendedTrack}</strong>
                  </CardDescription>
                </div>
                <HelpfulVoteButton
                  reviewId={review.id}
                  initialVoted={review.helpfulVotes.length > 0}
                  helpfulCount={review.helpfulCount}
                />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="rounded border border-line bg-canvas p-2.5">
                    <p className="text-xs text-muted">Evidence Quality</p>
                    <p className="text-lg font-bold text-navy tabular-nums">
                      {review.evidenceRating} / 5
                    </p>
                  </div>
                  <div className="rounded border border-line bg-canvas p-2.5">
                    <p className="text-xs text-muted">Skill Depth</p>
                    <p className="text-lg font-bold text-navy tabular-nums">
                      {review.depthRating} / 5
                    </p>
                  </div>
                  <div className="rounded border border-line bg-canvas p-2.5">
                    <p className="text-xs text-muted">Growth Trajectory</p>
                    <p className="text-lg font-bold text-navy tabular-nums">
                      {review.growthRating} / 5
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div className="rounded border border-line bg-white p-3.5">
                    <p className="text-xs font-semibold uppercase text-success mb-1">Strengths</p>
                    <p className="text-ink leading-relaxed">{review.strengths}</p>
                  </div>
                  <div className="rounded border border-line bg-white p-3.5">
                    <p className="text-xs font-semibold uppercase text-warning mb-1">
                      Growth Gaps
                    </p>
                    <p className="text-ink leading-relaxed">{review.gaps}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
