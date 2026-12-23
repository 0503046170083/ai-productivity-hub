import { useMutation } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Mail, RefreshCw, Sparkles } from "lucide-react";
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
import { TONES, type EmailDraft, type Tone } from "@/lib/ai-types";
import { generateEmail } from "@/lib/ai.functions";
import { KEYS, logActivity, useStored } from "@/lib/storage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/email")({
  head: () => ({
    meta: [
      { title: "Smart Email Generator — AI Workplace Productivity Assistant" },
      {
        name: "description",
        content:
          "Generate professional, context-specific emails in a formal, friendly or persuasive tone.",
      },
      { property: "og:title", content: "Smart Email Generator" },
      {
        property: "og:description",
        content:
          "Generate professional, context-specific emails in a formal, friendly or persuasive tone.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EmailPage,
});

function EmailPage() {
  const [recipient, setRecipient] = useState("");
  const [subject, setSubject] = useState("");
  const [purpose, setPurpose] = useState("");
  const [keyPoints, setKeyPoints] = useState("");
  const [tone, setTone] = useStored<Tone>(KEYS.tone, "Formal");
  const [draft, setDraft] = useState<EmailDraft | null>(null);

  const callGenerate = useServerFn(generateEmail);
  const mutation = useMutation({
    mutationFn: (previousBody: string) =>
      unwrap(callGenerate({ data: { recipient, subject, purpose, keyPoints, tone, previousBody } })),
    onSuccess: (result) => {
      setDraft(result);
      logActivity("email", result.subject || `Email to ${recipient}`);
    },
  });

  const canSubmit = recipient.trim().length > 0 && keyPoints.trim().length > 0;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (canSubmit) mutation.mutate("");
  };

  return (
    <>
      <PageHeader
        title="Smart Email Generator"
        description="Describe who you're writing to and what you need to say. The AI writes a complete email you can edit before sending."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Email details">
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="recipient">Recipient</Label>
              <Input
                id="recipient"
                value={recipient}
                onChange={(event) => setRecipient(event.target.value)}
                placeholder="e.g. Priya Shah, Head of Procurement"
                maxLength={200}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="subject">Subject</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                placeholder="e.g. Q1 supplier review"
                maxLength={300}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="purpose">Purpose</Label>
              <Input
                id="purpose"
                value={purpose}
                onChange={(event) => setPurpose(event.target.value)}
                placeholder="e.g. Request a meeting to review contract terms"
                maxLength={1000}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="keyPoints">Key points</Label>
              <Textarea
                id="keyPoints"
                value={keyPoints}
                onChange={(event) => setKeyPoints(event.target.value)}
                placeholder={"One point per line, e.g.\n- Contract renews 1 March\n- Want to discuss volume pricing\n- Available Tue or Thu next week"}
                rows={7}
                maxLength={5000}
                required
              />
            </div>
            <fieldset className="space-y-1.5">
              <legend className="text-sm font-medium">Tone</legend>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                {TONES.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={tone === option}
                    onClick={() => setTone(option)}
                    className={cn(
                      "rounded-md px-2 py-1.5 text-sm font-medium transition-colors",
                      tone === option
                        ? "bg-card text-foreground shadow-card"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </fieldset>
            <Button type="submit" className="w-full" disabled={!canSubmit || mutation.isPending}>
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {mutation.isPending ? "Writing…" : "Generate email"}
            </Button>
          </form>
        </Panel>

        <Panel
          title="Your email"
          description={draft ? "Edit anything before you copy it." : undefined}
          actions={
            draft && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={mutation.isPending || !canSubmit}
                  onClick={() => mutation.mutate(draft.body)}
                >
                  <RefreshCw className={cn(mutation.isPending && "animate-spin")} />
                  Regenerate
                </Button>
                <CopyButton getText={() => `Subject: ${draft.subject}\n\n${draft.body}`} />
              </>
            )
          }
        >
          <div className="space-y-4">
            {mutation.isError && (
              <ErrorNotice
                message={mutation.error.message}
                onRetry={() => mutation.mutate(draft?.body ?? "")}
              />
            )}
            {mutation.isPending ? (
              <LoadingResult label="Writing your email…" />
            ) : draft ? (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="draftSubject">Subject line</Label>
                  <Input
                    id="draftSubject"
                    value={draft.subject}
                    onChange={(event) => setDraft({ ...draft, subject: event.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="draftBody">Message</Label>
                  <Textarea
                    id="draftBody"
                    value={draft.body}
                    onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                    rows={16}
                    className="leading-relaxed"
                  />
                </div>
              </>
            ) : (
              !mutation.isError && (
                <EmptyResult
                  icon={<Mail />}
                  text="Your generated email will appear here, ready to edit and copy."
                />
              )
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}
