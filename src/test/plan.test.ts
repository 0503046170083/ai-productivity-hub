import { describe, expect, it } from "vitest";
import { planProgress, type Plan, type PlanItem } from "@/lib/plan";

const item = (id: string, done: boolean): PlanItem => ({
  id,
  slot: "1h",
  title: id,
  category: "Low priority",
  done,
});

describe("planProgress", () => {
  it("counts completed tasks across the daily and weekly schedules", () => {
    const plan: Plan = {
      summary: "",
      createdAt: "2026-12-23T00:00:00.000Z",
      daily: [item("a", true), item("b", false)],
      weekly: [{ day: "Mon", items: [item("c", true), item("d", false)] }],
    };
    expect(planProgress(plan)).toEqual({ done: 2, total: 4, percent: 50 });
  });

  it("reports zero when there is no plan", () => {
    expect(planProgress(null)).toEqual({ done: 0, total: 0, percent: 0 });
  });
});
