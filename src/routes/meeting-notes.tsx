import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { FileText, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ActionItem } from "@/lib/ai-types";
import { summarizeNotes } from "@/lib/ai.functions";
import { logActivity } from "@/lib/storage";

export const Route = createFileRoute("/meeting-notes")({
  head: () => ({
    meta: [
      { title: "Meeting Notes Summarizer — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Summarise long meeting notes into key points, decisions and action items with owners and deadlines.",
      },
      { property: "og:title", content: "Meeting Notes Summarizer" },
      {
        property: "og:description",
        content:
          "Summarise long meeting notes into key points, decisions and action items with owners and deadlines.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MeetingNotesPage,
});

/** Lists are edited as one item per line. */
type EditableSummary = {
  overview: string;
  keyPoints: string;
  decisions: string;
  actionItems: ActionItem[];
};

const MIN_NOTES = 20;

function bullets(text: string) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `- ${line}`)
    .join("\n");
}

function summaryToText(summary: EditableSummary) {
  return [
    "SUMMARY",
    summary.overview,
    "",
    "KEY DISCUSSION POINTS",
    bullets(summary.keyPoints) || "- None recorded",
    "",
    "DECISIONS",
    bullets(summary.decisions) || "- None recorded",
    "",
    "ACTION ITEMS",
    summary.actionItems.length
      ? summary.actionItems
          .map((item) => `- ${item.task} — Owner: ${item.owner} — Deadline: ${item.deadline}`)
          .join("\n")
      : "- None recorded",
  ].join("\n");
}

function MeetingNotesPage() {
  const [notes, setNotes] = useState("");
  const [summary, setSummary] = useState<EditableSummary | null>(null);

  const callSummarize = useServerFn(summarizeNotes);
  const mutation = useMutation({
    mutationFn: () => unwrap(callSummarize({ data: { notes } })),
    onSuccess: (result) => {
      setSummary({
        overview: result.overview,
        keyPoints: result.keyPoints.join("\n"),
        decisions: result.decisions.join("\n"),
        actionItems: result.actionItems,
      });
      logActivity("meeting", result.overview);
    },
  });

  const canSubmit = notes.trim().length >= MIN_NOTES;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSubmit) mutation.mutate();
  };

  const updateItem = (index: number, patch: Partial<ActionItem>) =>
    setSummary((current) =>
      current
        ? {
            ...current,
            actionItems: current.actionItems.map((item, position) =>
              position === index ? { ...item, ...patch } : item,
            ),
          }
        : current,
    );

  return (
    <>
      <PageHeader
        title="Meeting Notes Summarizer"
        description="Paste your raw notes or transcript. The AI extracts what was discussed, what was decided and who does what by when."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Meeting notes">
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes or transcript</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Paste your meeting notes here…"
                rows={18}
                maxLength={40000}
                className="leading-relaxed"
              />
              <p className="text-xs text-muted-foreground">
                {notes.length.toLocaleString()} / 40,000 characters
              </p>
            </div>
            <Button type="submit" className="w-full" disabled={!canSubmit || mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {mutation.isPending ? "Summarising…" : "Summarise notes"}
            </Button>
          </form>
        </Panel>

        <Panel
          title="Summary"
          description={summary ? "Edit anything before you copy it." : undefined}
          actions={summary && <CopyButton getText={() => summaryToText(summary)} />}
        >
          <div className="space-y-5">
            {mutation.isError && (
              <ErrorNotice message={mutation.error.message} onRetry={() => mutation.mutate()} />
            )}
            {mutation.isPending ? (
              <LoadingResult label="Reading your notes…" />
            ) : summary ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="overview">Overview</Label>
                  <Textarea
                    id="overview"
                    rows={4}
                    value={summary.overview}
                    onChange={(event) => setSummary({ ...summary, overview: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="keyPoints">Key discussion points</Label>
                  <Textarea
                    id="keyPoints"
                    rows={6}
                    value={summary.keyPoints}
                    onChange={(event) => setSummary({ ...summary, keyPoints: event.target.value })}
                  />
                  <p className="text-xs text-muted-foreground">One point per line.</p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="decisions">Decisions</Label>
                  <Textarea
                    id="decisions"
                    rows={4}
                    value={summary.decisions}
                    placeholder="No decisions were recorded in the notes."
                    onChange={(event) => setSummary({ ...summary, decisions: event.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">Action items</p>
                  {summary.actionItems.length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      No action items were found in the notes.
                    </p>
                  )}
                  <ul className="space-y-3">
                    {summary.actionItems.map((item, index) => (
                      <li key={index} className="space-y-2 rounded-lg border p-3">
                        <div className="flex gap-2">
                          <Input
                            aria-label={`Action item ${index + 1}`}
                            value={item.task}
                            onChange={(event) => updateItem(index, { task: event.target.value })}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Remove action item ${index + 1}`}
                            onClick={() =>
                              setSummary({
                                ...summary,
                                actionItems: summary.actionItems.filter(
                                  (_, position) => position !== index,
                                ),
                              })
                            }
                          >
                            <Trash2 />
                          </Button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-2">
                          <div className="space-y-1">
                            <Label htmlFor={`owner-${index}`} className="text-xs text-muted-foreground">
                              Responsible
                            </Label>
                            <Input
                              id={`owner-${index}`}
                              value={item.owner}
                              onChange={(event) => updateItem(index, { owner: event.target.value })}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label
                              htmlFor={`deadline-${index}`}
                              className="text-xs text-muted-foreground"
                            >
                              Deadline
                            </Label>
                            <Input
                              id={`deadline-${index}`}
                              value={item.deadline}
                              onChange={(event) =>
                                updateItem(index, { deadline: event.target.value })
                              }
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
                    onClick={() =>
                      setSummary({
                        ...summary,
                        actionItems: [
                          ...summary.actionItems,
                          { task: "", owner: "Not specified", deadline: "Not specified" },
                        ],
                      })
                    }
                  >
                    <Plus />
                    Add action item
                  </Button>
                </div>
              </>
            ) : (
              !mutation.isError && (
                <EmptyResult
                  icon={<FileText />}
                  text="Your summary, decisions and action items will appear here."
                />
              )
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
