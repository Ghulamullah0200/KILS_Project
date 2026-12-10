"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { createPoolTaskAction, updatePoolTaskStatusAction } from "@/actions/pool";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, Input, Select, Textarea } from "@/components/ui/form-field";
import { useToast } from "@/components/ui/toast";

export interface PoolTaskItem {
  id: string;
  title: string;
  description: string | null;
  status: "TODO" | "DOING" | "DONE";
  assigneeName: string | null;
}

export function PoolBoard({
  poolId,
  tasks,
  members,
  isMember,
}: {
  poolId: string;
  tasks: PoolTaskItem[];
  members: { userId: string; name: string }[];
  isMember: boolean;
}) {
  const router = useRouter();
  const { notify } = useToast();
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [assigneeId, setAssigneeId] = React.useState(members[0]?.userId || "");
  const [creating, setCreating] = React.useState(false);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreating(true);
    const res = await createPoolTaskAction({ poolId, title, description, assigneeId });
    setCreating(false);

    notify({
      title: res.success ? "Task created" : "Error",
      description: res.message,
      variant: res.success ? "success" : "error",
    });

    if (res.success) {
      setTitle("");
      setDescription("");
      router.refresh();
    }
  }

  async function handleMoveStatus(taskId: string, status: "TODO" | "DOING" | "DONE") {
    setUpdatingId(taskId);
    const res = await updatePoolTaskStatusAction({ taskId, status });
    setUpdatingId(null);

    if (!res.success) {
      notify({
        title: "Update failed",
        description: res.message,
        variant: "error",
      });
      return;
    }
    router.refresh();
  }

  const columns: { status: "TODO" | "DOING" | "DONE"; label: string }[] = [
    { status: "TODO", label: "To Do" },
    { status: "DOING", label: "Doing" },
    { status: "DONE", label: "Done" },
  ];

  return (
    <div className="space-y-6">
      {isMember && (
        <Card>
          <CardHeader>
            <CardTitle>Create Pool Task</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateTask} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <FormField label="Task Title" htmlFor="task-title" required>
                    <Input
                      id="task-title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Implement API validation tests"
                    />
                  </FormField>
                </div>
                <FormField label="Assignee" htmlFor="task-assignee">
                  <Select
                    id="task-assignee"
                    value={assigneeId}
                    onChange={(e) => setAssigneeId(e.target.value)}
                  >
                    {members.map((m) => (
                      <option key={m.userId} value={m.userId}>
                        {m.name}
                      </option>
                    ))}
                  </Select>
                </FormField>
              </div>
              <FormField label="Description" htmlFor="task-desc">
                <Textarea
                  id="task-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Acceptance criteria or scope notes"
                />
              </FormField>
              <Button type="submit" disabled={creating} size="sm">
                <Plus className="h-4 w-4" strokeWidth={1.5} />
                <span>{creating ? "Adding..." : "Add Task"}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {columns.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          return (
            <div key={col.status} className="rounded border border-line bg-white flex flex-col">
              <div className="px-4 py-3 border-b border-line bg-canvas flex items-center justify-between">
                <h3 className="font-serif text-sm font-bold text-navy">{col.label}</h3>
                <span className="text-xs font-semibold text-muted tabular-nums">
                  {colTasks.length}
                </span>
              </div>
              <div className="p-3 space-y-3 flex-1">
                {colTasks.length === 0 ? (
                  <p className="text-xs text-muted py-4 text-center">No tasks in {col.label}.</p>
                ) : (
                  colTasks.map((task) => (
                    <div
                      key={task.id}
                      className="rounded border border-line bg-white p-3 space-y-2 shadow-subtle"
                    >
                      <p className="text-sm font-semibold text-navy">{task.title}</p>
                      {task.description && (
                        <p className="text-xs text-muted">{task.description}</p>
                      )}
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-line">
                        <span className="text-[11px] text-muted truncate">
                          {task.assigneeName ? `Assigned: ${task.assigneeName}` : "Unassigned"}
                        </span>
                        {isMember && (
                          <div className="flex items-center gap-1">
                            {(["TODO", "DOING", "DONE"] as const)
                              .filter((s) => s !== task.status)
                              .map((nextStatus) => (
                                <button
                                  key={nextStatus}
                                  type="button"
                                  disabled={updatingId === task.id}
                                  onClick={() => handleMoveStatus(task.id, nextStatus)}
                                  className="rounded border border-line px-2 py-0.5 text-[11px] font-semibold text-teal hover:bg-canvas"
                                >
                                  {nextStatus === "TODO"
                                    ? "To Do"
                                    : nextStatus === "DOING"
                                      ? "Doing"
                                      : "Done"}
                                </button>
                              ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
