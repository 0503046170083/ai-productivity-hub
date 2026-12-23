import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CalendarCheck, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import {
  CopyButton,
  EmptyResult,
  ErrorNotice,
  LoadingResult,
  PageHeader,
  Panel,
  unwrap,
} from "@/components/tool-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PRIORITIES, type GeneratedPlanItem, type Priority } from "@/lib/ai-types";
import { generatePlan } from "@/lib/ai.functions";
import { planProgress, planToText, type Plan, type PlanItem } from "@/lib/plan";
import { KEYS, logActivity, useStored } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/task-planner")({
  head: () => ({
    meta: [
      { title: "AI Task Planner — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Enter your tasks, priorities and deadlines to get a daily and weekly schedule ordered by urgency and importance.",
      },
      { property: "og:title", content: "AI Task Planner" },
      {
        property: "og:description",
        content:
          "Enter your tasks, priorities and deadlines to get a daily and weekly schedule ordered by urgency and importance.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TaskPlannerPage,
});

type TaskDraft = { id: string; title: string; priority: Priority; deadline: string; hours: string };
type PlannerPrefs = { startTime: string; hoursPerDay: string };

let taskCounter = 0;
const newTask = (): TaskDraft => ({
  id: `task-${++taskCounter}`,
  title: "",
  priority: "Medium",
  deadline: "",
  hours: "",
});

const withIds = (items: GeneratedPlanItem[]): PlanItem[] =>
  items.map((item) => ({ ...item, id: crypto.randomUUID(), done: false }));

function TaskPlannerPage() {
  const [tasks, setTasks] = useState<TaskDraft[]>(() => [newTask()]);
  const [prefs, setPrefs] = useStored<PlannerPrefs>(KEYS.planner, {
    startTime: "09:00",
    hoursPerDay: "8",
  });
  const [plan, setPlan, planReady] = useStored<Plan | null>(KEYS.plan, null);

  const filledTasks = tasks.filter((task) => task.title.trim().length > 0);
  const hoursPerDay = Number(prefs.hoursPerDay);
  const hoursValid = Number.isFinite(hoursPerDay) && hoursPerDay >= 1 && hoursPerDay <= 16;
  const canSubmit = filledTasks.length > 0 && hoursValid && /^\d{2}:\d{2}$/.test(prefs.startTime);

  const callPlan = useServerFn(generatePlan);
  const mutation = useMutation({
    mutationFn: () =>
      unwrap(
        callPlan({
          data: {
            today: new Intl.DateTimeFormat("en-GB", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            }).format(new Date()),
            startTime: prefs.startTime,
            hoursPerDay,
            tasks: filledTasks.map((task) => {
              const hours = Number(task.hours);
              return {
                title: task.title,
                priority: task.priority,
                deadline: task.deadline,
                hours: task.hours.trim() && Number.isFinite(hours) && hours > 0 ? hours : null,
              };
            }),
          },
        }),
      ),
    onSuccess: (result) => {
      setPlan({
        summary: result.summary,
        createdAt: new Date().toISOString(),
        daily: withIds(result.daily),
        weekly: result.weekly.map((day) => ({ day: day.day, items: withIds(day.items) })),
      });
      logActivity(
        "planner",
        `Plan for ${filledTasks.length} ${filledTasks.length === 1 ? "task" : "tasks"}`,
      );
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSubmit) mutation.mutate();
  };

  const updateTask = (id: string, patch: Partial<TaskDraft>) =>
    setTasks((current) => current.map((task) => (task.id === id ? { ...task, ...patch } : task)));

  const updateItem = (id: string, patch: Partial<PlanItem>) =>
    setPlan((current) => {
      if (!current) return current;
      const apply = (items: PlanItem[]) =>
        items.map((item) => (item.id === id ? { ...item, ...patch } : item));
      return {
        ...current,
        daily: apply(current.daily),
        weekly: current.weekly.map((day) => ({ ...day, items: apply(day.items) })),
      };
    });

  const progress = planProgress(plan);

  return (
    <>
      <PageHeader
        title="AI Task Planner"
        description="List what you need to get done. The AI builds a realistic schedule for today and the week, ordered by urgency and importance."
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <Panel title="Your tasks">
          <form onSubmit={submit} className="space-y-5">
            <ul className="space-y-3">
              {tasks.map((task, index) => (
                <li key={task.id} className="space-y-2 rounded-lg border p-3">
                  <div className="flex gap-2">
                    <Input
                      aria-label={`Task ${index + 1}`}
                      value={task.title}
                      onChange={(event) => updateTask(task.id, { title: event.target.value })}
                      placeholder="e.g. Prepare quarterly budget report"
                      maxLength={200}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove task ${index + 1}`}
                      disabled={tasks.length === 1}
                      onClick={() =>
                        setTasks((current) => current.filter((entry) => entry.id !== task.id))
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground" htmlFor={`priority-${task.id}`}>
                        Priority
                      </Label>
                      <Select
                        value={task.priority}
                        onValueChange={(value) => {
                          const priority = PRIORITIES.find((option) => option === value);
                          if (priority) updateTask(task.id, { priority });
                        }}
                      >
                        <SelectTrigger id={`priority-${task.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PRIORITIES.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground" htmlFor={`deadline-${task.id}`}>
                        Deadline
                      </Label>
                      <Input
                        id={`deadline-${task.id}`}
                        type="date"
                        value={task.deadline}
                        onChange={(event) => updateTask(task.id, { deadline: event.target.value })}
                      />
                    </div>
                    <div className="col-span-2 space-y-1 sm:col-span-1">
                      <Label className="text-xs text-muted-foreground" htmlFor={`hours-${task.id}`}>
                        Est. hours (optional)
                      </Label>
                      <Input
                        id={`hours-${task.id}`}
                        type="number"
                        inputMode="decimal"
                        min={0.25}
                        max={200}
                        step={0.25}
                        value={task.hours}
                        onChange={(event) => updateTask(task.id, { hours: event.target.value })}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={tasks.length >= 30}
              onClick={() => setTasks((current) => [...current, newTask()])}
            >
              <Plus />
              Add task
            </Button>

            <div className="grid grid-cols-2 gap-3 border-t pt-5">
              <div className="space-y-1.5">
                <Label htmlFor="startTime">Day starts at</Label>
                <Input
                  id="startTime"
                  type="time"
                  value={prefs.startTime}
                  onChange={(event) => setPrefs({ ...prefs, startTime: event.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="hoursPerDay">Working hours per day</Label>
                <Input
                  id="hoursPerDay"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={16}
                  step={0.5}
                  value={prefs.hoursPerDay}
                  onChange={(event) => setPrefs({ ...prefs, hoursPerDay: event.target.value })}
                />
              </div>
            </div>
            {!hoursValid && (
              <p className="text-xs text-destructive">Enter between 1 and 16 working hours.</p>
            )}
            <Button type="submit" className="w-full" disabled={!canSubmit || mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {mutation.isPending ? "Planning…" : plan ? "Generate new plan" : "Generate plan"}
            </Button>
          </form>
        </Panel>

        <Panel
          title="Your schedule"
          description={plan ? "Edit any entry and tick tasks off as you finish them." : undefined}
          actions={plan && <CopyButton getText={() => planToText(plan)} />}
        >
          <div className="space-y-5">
            {mutation.isError && (
              <ErrorNotice message={mutation.error.message} onRetry={() => mutation.mutate()} />
            )}
            {mutation.isPending ? (
              <LoadingResult label="Building your schedule…" />
            ) : plan ? (
              <>
                <p className="text-sm leading-relaxed text-muted-foreground">{plan.summary}</p>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span className="tabular-nums">
                      {progress.done} of {progress.total} completed
                    </span>
                  </div>
                  <Progress value={progress.percent} className="h-1.5" />
                </div>
                <Tabs defaultValue="daily">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="daily">Today</TabsTrigger>
                    <TabsTrigger value="weekly">This week</TabsTrigger>
                  </TabsList>
                  <TabsContent value="daily" className="mt-4">
                    <PlanList items={plan.daily} onChange={updateItem} slotLabel="Time" />
                  </TabsContent>
                  <TabsContent value="weekly" className="mt-4 space-y-5">
                    {plan.weekly.map((day) => (
                      <div key={day.day} className="space-y-2">
                        <h3 className="text-sm font-semibold">{day.day}</h3>
                        <PlanList items={day.items} onChange={updateItem} slotLabel="Duration" />
                      </div>
                    ))}
                  </TabsContent>
                </Tabs>
              </>
            ) : (
              !mutation.isError &&
              planReady && (
                <EmptyResult
                  icon={<CalendarCheck />}
                  text="Your daily and weekly schedule will appear here."
                />
              )
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}

function PlanList({
  items,
  onChange,
  slotLabel,
}: {
  items: PlanItem[];
  onChange: (id: string, patch: Partial<PlanItem>) => void;
  slotLabel: string;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing scheduled.</p>;
  }
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.id} className={cn("rounded-lg border p-3", item.done && "bg-muted/60")}>
          <div className="flex items-center gap-3">
            <Checkbox
              checked={item.done}
              onCheckedChange={(checked) => onChange(item.id, { done: checked === true })}
              aria-label={`Mark "${item.title}" as completed`}
            />
            <Input
              aria-label="Task"
              value={item.title}
              onChange={(event) => onChange(item.id, { title: event.target.value })}
              className={cn("h-8 min-w-0 flex-1", item.done && "text-muted-foreground line-through")}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 pl-7">
            <Input
              aria-label={slotLabel}
              value={item.slot}
              onChange={(event) => onChange(item.id, { slot: event.target.value })}
              className="h-7 w-32 text-xs tabular-nums"
            />
            <Badge
              variant={item.category === "Urgent & important" ? "default" : "secondary"}
              className="font-normal"
            >
              {item.category}
            </Badge>
          </div>
        </li>
      ))}
    </ul>
  );
}
