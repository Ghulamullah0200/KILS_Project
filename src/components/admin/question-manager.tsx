"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { deleteQuestionAction, upsertQuestionAction } from "@/actions/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

export interface QuestionRow {
  id: string;
  skillId: string;
  skillName: string;
  category: "COGNITIVE" | "COMPREHENSIVE";
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string | null;
}

function QuestionFormModal({
  skills,
  existing,
}: {
  skills: { id: string; name: string }[];
  existing?: QuestionRow;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [open, setOpen] = React.useState(false);

  const [skillId, setSkillId] = React.useState(existing?.skillId || skills[0]?.id || "");
  const [category, setCategory] = React.useState<"COGNITIVE" | "COMPREHENSIVE">(
    existing?.category || "COGNITIVE"
  );
  const [prompt, setPrompt] = React.useState(existing?.prompt || "");
  const [opt0, setOpt0] = React.useState(existing?.options[0] || "");
  const [opt1, setOpt1] = React.useState(existing?.options[1] || "");
  const [opt2, setOpt2] = React.useState(existing?.options[2] || "");
  const [opt3, setOpt3] = React.useState(existing?.options[3] || "");
  const [correctIndex, setCorrectIndex] = React.useState(existing?.correctIndex ?? 0);
  const [explanation, setExplanation] = React.useState(existing?.explanation || "");
  const [saving, setSaving] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await upsertQuestionAction({
      id: existing?.id,
      skillId,
      category,
      prompt,
      options: [opt0, opt1, opt2, opt3],
      correctIndex: Number(correctIndex),
      explanation,
    });
    setSaving(false);

    notify({
      title: res.success ? "Saved" : "Validation error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });

    if (res.success) {
      setOpen(false);
      router.refresh();
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {existing ? (
          <Button size="sm" variant="secondary">
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Edit</span>
          </Button>
        ) : (
          <Button size="sm" variant="primary">
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            <span>Add Question</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent
        title={existing ? "Edit 3C Question" : "Add 3C Question"}
        className="max-h-[90vh] overflow-y-auto"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Skill" htmlFor="q-skill" required>
              <Select id="q-skill" value={skillId} onChange={(e) => setSkillId(e.target.value)}>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Category" htmlFor="q-cat" required>
              <Select
                id="q-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as "COGNITIVE" | "COMPREHENSIVE")}
              >
                <option value="COGNITIVE">Cognitive</option>
                <option value="COMPREHENSIVE">Comprehensive</option>
              </Select>
            </FormField>
          </div>

          <FormField label="Question Prompt" htmlFor="q-prompt" required>
            <Textarea
              id="q-prompt"
              rows={3}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </FormField>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink">Answer Options (select correct index below)</p>
            <Input value={opt0} onChange={(e) => setOpt0(e.target.value)} placeholder="Option A" required />
            <Input value={opt1} onChange={(e) => setOpt1(e.target.value)} placeholder="Option B" required />
            <Input value={opt2} onChange={(e) => setOpt2(e.target.value)} placeholder="Option C" required />
            <Input value={opt3} onChange={(e) => setOpt3(e.target.value)} placeholder="Option D" required />
          </div>

          <FormField label="Correct Option" htmlFor="q-correct" required>
            <Select
              id="q-correct"
              value={correctIndex}
              onChange={(e) => setCorrectIndex(Number(e.target.value))}
            >
              <option value={0}>Option A (Index 0)</option>
              <option value={1}>Option B (Index 1)</option>
              <option value={2}>Option C (Index 2)</option>
              <option value={3}>Option D (Index 3)</option>
            </Select>
          </FormField>

          <FormField label="Explanation (shown after submission)" htmlFor="q-exp">
            <Textarea
              id="q-exp"
              rows={2}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Question"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function QuestionBankManager({
  skills,
  questions,
}: {
  skills: { id: string; name: string }[];
  questions: QuestionRow[];
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [deletingId, setDeletingId] = React.useState<string | null>(null);

  async function handleDelete(id: string) {
    setDeletingId(id);
    const res = await deleteQuestionAction(id);
    setDeletingId(null);
    notify({
      title: res.success ? "Removed" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });
    if (res.success) router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{questions.length} active questions</p>
        <QuestionFormModal skills={skills} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Question Bank</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-line">
          {questions.map((q) => (
            <div
              key={q.id}
              className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="navy">{q.skillName}</Badge>
                  <Badge variant="teal">{q.category}</Badge>
                </div>
                <p className="text-sm font-semibold text-navy">{q.prompt}</p>
                <p className="text-xs text-success">
                  Correct: {q.options[q.correctIndex]}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <QuestionFormModal skills={skills} existing={q} />
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={deletingId === q.id}
                  onClick={() => handleDelete(q.id)}
                  className="text-danger hover:bg-danger-light"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
