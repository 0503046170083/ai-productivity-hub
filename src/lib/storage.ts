import { useCallback, useEffect, useState } from "react";

export type ToolId = "email" | "meeting" | "planner";
export type Activity = { id: string; tool: ToolId; title: string; at: string };
export type Stats = Record<ToolId, number>;

export const KEYS = {
  activity: "awpa.activity",
  stats: "awpa.stats",
  tone: "awpa.pref.tone",
  planner: "awpa.pref.planner",
  plan: "awpa.plan",
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); the app still works for this session.
  }
}

/** State kept in this browser. `ready` turns true once the saved value has loaded. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setValue(read(key, initial));
    setReady(true);
    // Load once per key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = useCallback(
    (next: T | ((previous: T) => T)) => {
      setValue((previous) => {
        const resolved =
          typeof next === "function" ? (next as (previous: T) => T)(previous) : next;
        write(key, resolved);
        return resolved;
      });
    },
    [key],
  );

  return [value, update, ready] as const;
}

export const EMPTY_STATS: Stats = { email: 0, meeting: 0, planner: 0 };

export function logActivity(tool: ToolId, title: string) {
  const entry: Activity = {
    id: crypto.randomUUID(),
    tool,
    title: title.trim().slice(0, 120) || "Untitled",
    at: new Date().toISOString(),
  };
  write(KEYS.activity, [entry, ...read<Activity[]>(KEYS.activity, [])].slice(0, 30));
  const stats = { ...EMPTY_STATS, ...read<Partial<Stats>>(KEYS.stats, {}) };
  write(KEYS.stats, { ...stats, [tool]: stats[tool] + 1 });
}
