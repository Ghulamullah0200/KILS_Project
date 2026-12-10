"use client";

import React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Clock, PlayCircle, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  startThreeCTestAction,
  submitThreeCTestAction,
  type SanitizedQuestion,
} from "@/actions/test";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { SKILL_LEVEL_LABELS } from "@/lib/constants";

export interface SkillTestSummary {
  id: string;
  name: string;
  description: string;
  questionCount: number;
  currentLevel: string;
  overallScore: number;
  canRetake: boolean;
  nextRetakeLabel: string | null;
  hasOpenAttempt: boolean;
}

type ConfidenceValue = "LOW" | "MEDIUM" | "HIGH";

interface AnswerState {
  confidence?: ConfidenceValue;
  selectedIndex?: number;
}

export function ThreeCRunner({
  skills,
  pastAttempts,
}: {
  skills: SkillTestSummary[];
  pastAttempts: {
    id: string;
    skillName: string;
    overallScore: number | null;
    assignedLevel: string | null;
    timedOut: boolean;
    submittedAt: string;
  }[];
}) {
  const router = useRouter();
  const { notify } = useToast();

  const [activeAttempt, setActiveAttempt] = React.useState<{
    id: string;
    skillId: string;
    skillName: string;
    startedAt: string;
    expiresAt: string;
    questions: SanitizedQuestion[];
  } | null>(null);

  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<string, AnswerState>>({});
  const [secondsLeft, setSecondsLeft] = React.useState<number>(0);
  const [startingId, setStartingId] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    if (!activeAttempt) return;

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(activeAttempt.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [activeAttempt]);

  async function handleStart(skillId: string) {
    setStartingId(skillId);
    const res = await startThreeCTestAction(skillId);
    setStartingId(null);

    if (!res.success || !res.attempt) {
      notify({
        title: "Cannot start test",
        description: res.message || "Unable to start 3C test.",
        variant: "error",
      });
      return;
    }

    setActiveAttempt(res.attempt);
    setCurrentIndex(0);
    setAnswers({});
  }

  async function handleSubmit() {
    if (!activeAttempt) return;

    const formatted = activeAttempt.questions
      .map((q) => {
        const entry = answers[q.id];
        if (entry?.confidence && typeof entry.selectedIndex === "number") {
          return {
            questionId: q.id,
            confidence: entry.confidence,
            selectedIndex: entry.selectedIndex,
          };
        }
        return null;
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    if (formatted.length === 0) {
      notify({
        title: "Incomplete test",
        description: "Rate your confidence and select an answer for at least one question.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    const res = await submitThreeCTestAction({
      attemptId: activeAttempt.id,
      answers: formatted,
    });
    setSubmitting(false);

    if (!res.success || !res.attemptId) {
      notify({
        title: "Submission rejected",
        description: res.message,
        variant: "error",
      });
      setActiveAttempt(null);
      router.refresh();
      return;
    }

    notify({
      title: "3C Test graded",
      description: "Redirecting to your score breakdown.",
      variant: "success",
    });
    router.push(`/dashboard/test/${res.attemptId}`);
    router.refresh();
  }

  if (activeAttempt) {
    const q = activeAttempt.questions[currentIndex];
    if (!q) return null;
    const currentAnswer = answers[q.id] || {};
    const answeredCount = activeAttempt.questions.filter(
      (item) =>
        answers[item.id]?.confidence && typeof answers[item.id]?.selectedIndex === "number"
    ).length;

    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    const timeFormatted = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;

    return (
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Badge variant="navy">{activeAttempt.skillName}</Badge>
              <Badge variant="teal">
                {q.category === "COGNITIVE" ? "Cognitive" : "Comprehensive"}
              </Badge>
            </div>
            <CardTitle className="mt-2">
              Question {currentIndex + 1} of {activeAttempt.questions.length}
            </CardTitle>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 text-sm font-bold tabular-nums ${
              secondsLeft <= 120
                ? "border-danger bg-danger-light text-danger"
                : "border-line bg-canvas text-navy"
            }`}
          >
            <Clock className="h-4 w-4" strokeWidth={1.5} />
            <span>{timeFormatted}</span>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Progress bar */}
          <div className="space-y-1">
            <div className="h-2 w-full rounded bg-canvas border border-line overflow-hidden">
              <div
                className="h-full bg-teal transition-all"
                style={{
                  width: `${Math.round(((currentIndex + 1) / activeAttempt.questions.length) * 100)}%`,
                }}
              />
            </div>
            <p className="text-xs text-muted">
              Completed {answeredCount} of {activeAttempt.questions.length} questions
            </p>
          </div>

          {/* Prompt */}
          <p className="text-base font-medium text-navy leading-relaxed">{q.prompt}</p>

          {/* Step 1: Confidence rating BEFORE selecting answer */}
          <div className="rounded border border-line bg-canvas p-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-navy">
              1. Rate your confidence before answering
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { val: "LOW", label: "Low Confidence" },
                  { val: "MEDIUM", label: "Medium Confidence" },
                  { val: "HIGH", label: "High Confidence" },
                ] as const
              ).map((c) => {
                const selected = currentAnswer.confidence === c.val;
                return (
                  <button
                    key={c.val}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: { ...prev[q.id], confidence: c.val },
                      }))
                    }
                    className={`rounded border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-teal bg-teal text-white"
                        : "border-line bg-white text-ink hover:bg-navy-50"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Answer choices */}
          <fieldset className="space-y-2.5" disabled={!currentAnswer.confidence}>
            <legend className="text-xs font-semibold uppercase tracking-wider text-navy mb-2">
              2. Select the best answer{" "}
              {!currentAnswer.confidence && (
                <span className="text-muted font-normal normal-case">
                  (Choose confidence level above first)
                </span>
              )}
            </legend>
            {q.options.map((opt, idx) => {
              const selected = currentAnswer.selectedIndex === idx;
              return (
                <label
                  key={idx}
                  className={`flex items-start gap-3 rounded border p-3.5 text-sm cursor-pointer transition-colors ${
                    !currentAnswer.confidence
                      ? "border-line bg-canvas/60 text-muted cursor-not-allowed"
                      : selected
                        ? "border-teal bg-teal-light/40 text-navy font-medium"
                        : "border-line bg-white text-ink hover:bg-canvas"
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${q.id}`}
                    checked={selected}
                    disabled={!currentAnswer.confidence}
                    onChange={() =>
                      setAnswers((prev) => ({
                        ...prev,
                        [q.id]: { ...prev[q.id], selectedIndex: idx },
                      }))
                    }
                    className="mt-0.5 accent-teal"
                  />
                  <span>{opt}</span>
                </label>
              );
            })}
          </fieldset>

          {/* Navigation */}
          <div className="flex items-center justify-between border-t border-line pt-4">
            <Button
              variant="secondary"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            >
              Previous
            </Button>

            <div className="flex items-center gap-3">
              {currentIndex < activeAttempt.questions.length - 1 ? (
                <Button
                  variant="navy"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(activeAttempt.questions.length - 1, i + 1))
                  }
                >
                  Next Question
                </Button>
              ) : (
                <Button variant="primary" disabled={submitting} onClick={handleSubmit}>
                  {submitting ? "Grading on Server..." : "Submit 3C Test"}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {skills.map((skill) => (
          <Card key={skill.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{skill.name}</CardTitle>
                <Badge variant={skill.currentLevel === "UNASSESSED" ? "default" : "teal"}>
                  {SKILL_LEVEL_LABELS[skill.currentLevel] || skill.currentLevel}
                </Badge>
              </div>
              <CardDescription>{skill.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between text-xs text-muted border-b border-line pb-3">
                <span>Active Bank: {skill.questionCount} questions</span>
                <span>Current Score: {skill.overallScore} / 100</span>
              </div>

              {skill.questionCount < 4 ? (
                <p className="text-xs text-muted">
                  Assessment questions for this skill track are being finalized.
                </p>
              ) : skill.hasOpenAttempt ? (
                <Button
                  onClick={() => handleStart(skill.id)}
                  disabled={startingId === skill.id}
                  className="w-full"
                >
                  <PlayCircle className="h-4 w-4" strokeWidth={1.5} />
                  <span>Resume Active Attempt</span>
                </Button>
              ) : skill.canRetake ? (
                <Button
                  onClick={() => handleStart(skill.id)}
                  disabled={startingId === skill.id}
                  className="w-full"
                >
                  <PlayCircle className="h-4 w-4" strokeWidth={1.5} />
                  <span>
                    {startingId === skill.id ? "Preparing Test..." : "Start 15-Minute 3C Test"}
                  </span>
                </Button>
              ) : (
                <div className="rounded border border-warning/40 bg-warning-light p-3 text-xs text-ink flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>
                    7-day retake cooldown active. Next eligible attempt:{" "}
                    <strong>{skill.nextRetakeLabel}</strong>.
                  </span>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Attempt History</CardTitle>
        </CardHeader>
        <CardContent>
          {pastAttempts.length === 0 ? (
            <p className="text-sm text-muted">No completed 3C test attempts yet.</p>
          ) : (
            <div className="divide-y divide-line">
              {pastAttempts.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-navy">{a.skillName}</p>
                    <p className="text-xs text-muted">
                      Submitted {new Date(a.submittedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    {a.timedOut ? (
                      <Badge variant="danger">Timed Out</Badge>
                    ) : (
                      <>
                        <span className="text-sm font-bold text-navy tabular-nums">
                          {a.overallScore ?? 0}/100
                        </span>
                        <Badge variant="teal">
                          {a.assignedLevel ? SKILL_LEVEL_LABELS[a.assignedLevel] : "Graded"}
                        </Badge>
                        <Link
                          href={`/dashboard/test/${a.id}`}
                          className="text-xs font-semibold text-teal hover:underline flex items-center gap-1"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Breakdown
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
