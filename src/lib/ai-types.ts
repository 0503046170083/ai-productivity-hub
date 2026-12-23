export const TONES = ["Formal", "Friendly", "Persuasive"] as const;
export type Tone = (typeof TONES)[number];

export const PRIORITIES = ["High", "Medium", "Low"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const CATEGORIES = [
  "Urgent & important",
  "Important, not urgent",
  "Urgent, less important",
  "Low priority",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type EmailDraft = { subject: string; body: string };

export type ActionItem = { task: string; owner: string; deadline: string };
export type MeetingSummary = {
  overview: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
};

export type GeneratedPlanItem = { slot: string; title: string; category: Category };
export type GeneratedPlan = {
  summary: string;
  daily: GeneratedPlanItem[];
  weekly: { day: string; items: GeneratedPlanItem[] }[];
};

export type AiResult<T> = { ok: true; data: T } | { ok: false; error: string };
