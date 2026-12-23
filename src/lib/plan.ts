import type { Category } from "./ai-types";

export type PlanItem = { id: string; slot: string; title: string; category: Category; done: boolean };
export type Plan = {
  summary: string;
  createdAt: string;
  daily: PlanItem[];
  weekly: { day: string; items: PlanItem[] }[];
};

/** Counts completed and total tasks across the daily and weekly schedules. */
export function planProgress(plan: Plan | null): { done: number; total: number; percent: number } {
  if (!plan) return { done: 0, total: 0, percent: 0 };
  const items = [...plan.daily, ...plan.weekly.flatMap((day) => day.items)];
  const done = items.filter((item) => item.done).length;
  const total = items.length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}

export function planToText(plan: Plan): string {
  const line = (item: PlanItem) =>
    `${item.done ? "[x]" : "[ ]"} ${item.slot} — ${item.title} (${item.category})`;
  return [
    plan.summary,
    "",
    "TODAY",
    ...plan.daily.map(line),
    "",
    "THIS WEEK",
    ...plan.weekly.flatMap((day) => [day.day, ...day.items.map(line), ""]),
  ]
    .join("\n")
    .trim();
}
