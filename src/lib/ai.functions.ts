import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { PRIORITIES, TONES } from "./ai-types";
import { draftEmail, planTasks, summarizeMeeting } from "./ai.server";

export const generateEmail = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        recipient: z.string().trim().min(1).max(200),
        subject: z.string().trim().max(300),
        keyPoints: z.string().trim().min(1).max(5000),
        purpose: z.string().trim().max(1000),
        tone: z.enum(TONES),
        previousBody: z.string().max(8000),
      })
      .parse(input),
  )
  .handler(async ({ data }) => draftEmail(data));

export const summarizeNotes = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z.object({ notes: z.string().trim().min(20).max(40000) }).parse(input),
  )
  .handler(async ({ data }) => summarizeMeeting(data.notes));

export const generatePlan = createServerFn({ method: "POST" })
  .inputValidator((input) =>
    z
      .object({
        today: z.string().min(1).max(60),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        hoursPerDay: z.number().min(1).max(16),
        tasks: z
          .array(
            z.object({
              title: z.string().trim().min(1).max(200),
              priority: z.enum(PRIORITIES),
              deadline: z.string().max(20),
              hours: z.number().min(0.25).max(200).nullable(),
            }),
          )
          .min(1)
          .max(30),
      })
      .parse(input),
  )
  .handler(async ({ data }) => planTasks(data));
