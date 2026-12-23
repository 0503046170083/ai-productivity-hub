import { createFileRoute, Link } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { ArrowRight, CalendarCheck, FileText, History, Mail } from "lucide-react";
import { Panel } from "@/components/tool-ui";
import { Progress } from "@/components/ui/progress";
import { planProgress, type Plan } from "@/lib/plan";
import { EMPTY_STATS, KEYS, useStored, type Activity, type Stats, type ToolId } from "@/lib/storage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Your AI workspace for drafting emails, summarising meeting notes and planning your day and week.",
      },
      { property: "og:title", content: "AI Workplace Productivity Assistant" },
      {
        property: "og:description",
        content:
          "Your AI workspace for drafting emails, summarising meeting notes and planning your day and week.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

const TOOLS = [
  {
    id: "email",
    to: "/email",
    icon: Mail,
    title: "Smart Email Generator",
    text: "Turn a few key points into a polished email in the tone you choose.",
    action: "Write an email",
  },
  {
    id: "meeting",
    to: "/meeting-notes",
    icon: FileText,
    title: "Meeting Notes Summarizer",
    text: "Pull out key points, decisions and action items with owners and deadlines.",
    action: "Summarise notes",
  },
  {
    id: "planner",
    to: "/task-planner",
    icon: CalendarCheck,
    title: "AI Task Planner",
    text: "Get a daily and weekly schedule ordered by urgency and importance.",
    action: "Plan my work",
  },
] as const satisfies readonly { id: ToolId; [key: string]: unknown }[];

const TOOL_LABEL: Record<ToolId, string> = {
  email: "Email drafted",
  meeting: "Meeting summarised",
  planner: "Plan created",
};

function Dashboard() {
  const [stats] = useStored<Stats>(KEYS.stats, EMPTY_STATS);
  const [activity] = useStored<Activity[]>(KEYS.activity, []);
  const [plan] = useStored<Plan | null>(KEYS.plan, null);
  const progress = planProgress(plan);

  const overview = [
    { label: "Emails drafted", value: stats.email },
    { label: "Meetings summarised", value: stats.meeting },
    { label: "Plans created", value: stats.planner },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-xl border bg-card p-6 shadow-card sm:p-8">
        <p className="text-sm text-muted-foreground">
          {new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long" }).format(
            new Date(),
          )}
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Welcome to your workspace
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground sm:text-base">
          Write emails, make sense of meetings and plan your week with AI. Pick a tool below to get
          started.
        </p>
      </section>

      <section aria-label="Productivity overview" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overview.map((item) => (
          <div key={item.label} className="rounded-xl border bg-card p-5 shadow-card">
            <p className="text-xs font-medium text-muted-foreground">{item.label}</p>
            <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">{item.value}</p>
          </div>
        ))}
        <div className="rounded-xl border bg-card p-5 shadow-card">
          <p className="text-xs font-medium text-muted-foreground">Planned tasks completed</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
            {progress.done}
            <span className="text-base font-normal text-muted-foreground"> / {progress.total}</span>
          </p>
          <Progress value={progress.percent} className="mt-3 h-1.5" />
        </div>
      </section>

      <section aria-label="Tools" className="grid gap-4 md:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link
            key={tool.id}
            to={tool.to}
            className="group flex flex-col rounded-xl border bg-card p-5 shadow-card transition-colors hover:border-foreground/30 focus-visible:outline-2 focus-visible:outline-ring"
          >
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <tool.icon className="size-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold">{tool.title}</h2>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{tool.text}</p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium">
              {tool.action}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
      </section>

      <Panel title="Recent activity" description="Saved in this browser only.">
        {activity.length === 0 ? (
          <div className="flex items-center gap-3 py-4 text-sm text-muted-foreground">
            <History className="size-4 shrink-0" />
            Nothing yet. Your generated emails, summaries and plans will show up here.
          </div>
        ) : (
          <ul className="divide-y">
            {activity.slice(0, 8).map((entry) => (
              <li key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{entry.title}</p>
                  <p className="text-xs text-muted-foreground">{TOOL_LABEL[entry.tool]}</p>
                </div>
                <p className="shrink-0 text-xs text-muted-foreground">
                  {formatDistanceToNow(new Date(entry.at), { addSuffix: true })}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
