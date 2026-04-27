"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  formatMonthTitle,
  getCalendarGrid,
  monthRangeYmd,
  toYmd,
} from "@/lib/dates";
import type { Task } from "@/types/task";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function groupTasksByDate(list: Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const t of list) {
    const arr = map.get(t.taskDate) ?? [];
    arr.push(t);
    map.set(t.taskDate, arr);
  }
  for (const [, arr] of map) {
    arr.sort((a, b) => {
      if (a.taskTime && b.taskTime) return a.taskTime.localeCompare(b.taskTime);
      if (a.taskTime) return -1;
      if (b.taskTime) return 1;
      return a.createdAt.localeCompare(b.createdAt);
    });
  }
  return map;
}

export function MonthCalendar() {
  const now = useMemo(() => new Date(), []);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedYmd, setSelectedYmd] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftTime, setDraftTime] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { from, to } = monthRangeYmd(year, month);
    try {
      const res = await fetch(
        `/api/tasks?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Could not load tasks",
        );
      }
      setTasks(data.tasks ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load tasks");
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  const byDate = useMemo(() => groupTasksByDate(tasks), [tasks]);
  const grid = useMemo(() => getCalendarGrid(year, month), [year, month]);
  const title = useMemo(() => formatMonthTitle(year, month), [year, month]);

  const goPrev = () => {
    if (month <= 1) {
      setYear((y) => y - 1);
      setMonth(12);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNext = () => {
    if (month >= 12) {
      setYear((y) => y + 1);
      setMonth(1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
  };

  const openDay = (d: Date) => {
    setSelectedYmd(toYmd(d));
    setDraftTitle("");
    setDraftTime("");
  };

  const closePanel = () => {
    setSelectedYmd(null);
    setDraftTitle("");
    setDraftTime("");
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedYmd || !draftTitle.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draftTitle.trim(),
          taskDate: selectedYmd,
          taskTime: draftTime || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          typeof data.error === "string" ? data.error : "Save failed",
        );
      }
      setDraftTitle("");
      setDraftTime("");
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const removeTask = async (id: string) => {
    try {
      const res = await fetch(`/api/tasks/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok && res.status !== 204) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          typeof data.error === "string" ? data.error : "Delete failed",
        );
      }
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const selectedTasks = selectedYmd ? (byDate.get(selectedYmd) ?? []) : [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 px-3 py-4 sm:px-6 sm:py-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--heading)] sm:text-2xl">
            Calendar
          </h1>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            Tap a day to add tasks and optional times.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={goToday}
            className="touch-target rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--heading)] shadow-sm transition hover:bg-[var(--surface-hover)]"
          >
            Today
          </button>
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 shadow-sm">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous month"
              className="touch-target flex h-10 w-10 items-center justify-center rounded-lg text-lg text-[var(--heading)] transition hover:bg-[var(--surface-hover)]"
            >
              ‹
            </button>
            <span className="min-w-[10.5rem] text-center text-sm font-semibold tabular-nums text-[var(--heading)] sm:min-w-[12rem] sm:text-base">
              {title}
            </span>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next month"
              className="touch-target flex h-10 w-10 items-center justify-center rounded-lg text-lg text-[var(--heading)] transition hover:bg-[var(--surface-hover)]"
            >
              ›
            </button>
          </div>
        </div>
      </header>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-100"
        >
          {error}
        </div>
      ) : null}

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {loading ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface)]/80 backdrop-blur-[2px]">
            <span className="text-sm text-[var(--muted)]">Loading…</span>
          </div>
        ) : null}

        <div className="grid grid-cols-7 border-b border-[var(--border)] bg-[var(--accent-soft)]">
          {WEEKDAYS.map((d) => (
            <div
              key={d}
              className="px-1 py-2 text-center text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)] sm:text-xs"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid flex-1 grid-cols-7 grid-rows-6 gap-px bg-[var(--border)] p-px sm:min-h-[28rem]">
          {grid.map((d) => {
            const ymd = toYmd(d);
            const inMonth = d.getMonth() + 1 === month && d.getFullYear() === year;
            const dayTasks = byDate.get(ymd) ?? [];
            const isTodayCell =
              d.getDate() === now.getDate() &&
              d.getMonth() === now.getMonth() &&
              d.getFullYear() === now.getFullYear();

            return (
              <button
                key={ymd + d.getTime()}
                type="button"
                onClick={() => openDay(d)}
                className={[
                  "flex min-h-[4.25rem] flex-col gap-0.5 bg-[var(--surface)] p-1 text-left transition sm:min-h-[5.5rem] sm:p-1.5",
                  "hover:bg-[var(--surface-hover)] focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)]",
                  !inMonth ? "opacity-40" : "",
                  isTodayCell ? "ring-1 ring-inset ring-[var(--accent)]" : "",
                ].join(" ")}
              >
                <span
                  className={[
                    "text-[11px] font-semibold tabular-nums sm:text-xs",
                    inMonth ? "text-[var(--heading)]" : "text-[var(--muted)]",
                  ].join(" ")}
                >
                  {d.getDate()}
                </span>
                <ul className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden">
                  {dayTasks.slice(0, 3).map((t) => (
                    <li
                      key={t.id}
                      className="truncate rounded bg-[var(--accent-soft)] px-1 py-0.5 text-[10px] font-medium text-[var(--accent-strong)] sm:text-[11px]"
                    >
                      {t.taskTime ? `${t.taskTime} ` : ""}
                      {t.title}
                    </li>
                  ))}
                  {dayTasks.length > 3 ? (
                    <li className="text-[9px] font-medium text-[var(--muted)] sm:text-[10px]">
                      +{dayTasks.length - 3} more
                    </li>
                  ) : null}
                </ul>
              </button>
            );
          })}
        </div>
      </div>

      {selectedYmd ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
          role="presentation"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) closePanel();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="day-panel-title"
            className="flex max-h-[88vh] w-full max-w-lg flex-col rounded-t-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:max-h-[85vh] sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3 sm:px-5">
              <div>
                <h2
                  id="day-panel-title"
                  className="text-base font-semibold text-[var(--heading)]"
                >
                  {selectedYmd}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {selectedTasks.length} task
                  {selectedTasks.length === 1 ? "" : "s"}
                </p>
              </div>
              <button
                type="button"
                onClick={closePanel}
                aria-label="Close"
                className="touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl leading-none text-[var(--muted)] transition hover:bg-[var(--surface-hover)] hover:text-[var(--heading)]"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 sm:px-5">
              <ul className="flex flex-col gap-2">
                {selectedTasks.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-[var(--heading)]">
                        {t.title}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {t.taskTime ? `Time: ${t.taskTime}` : "No time set"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeTask(t.id)}
                      className="touch-target shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    >
                      Delete
                    </button>
                  </li>
                ))}
                {selectedTasks.length === 0 ? (
                  <li className="rounded-xl border border-dashed border-[var(--border)] px-3 py-6 text-center text-sm text-[var(--muted)]">
                    No tasks yet. Add one below.
                  </li>
                ) : null}
              </ul>
            </div>

            <form
              onSubmit={addTask}
              className="border-t border-[var(--border)] bg-[var(--accent-soft)] px-4 py-3 sm:px-5 sm:py-4"
            >
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                New task
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-[var(--muted)]">
                  Title
                  <input
                    required
                    value={draftTitle}
                    onChange={(e) => setDraftTitle(e.target.value)}
                    placeholder="e.g. Team standup"
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--heading)] shadow-inner outline-none ring-0 transition focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                  />
                </label>
                <label className="flex w-full flex-col gap-1 text-xs font-medium text-[var(--muted)] sm:w-36">
                  Time
                  <input
                    type="time"
                    value={draftTime}
                    onChange={(e) => setDraftTime(e.target.value)}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--heading)] outline-none focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/25"
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving || !draftTitle.trim()}
                  className="touch-target shrink-0 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving…" : "Add"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
