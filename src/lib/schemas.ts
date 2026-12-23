import { z } from "zod";
import {
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
  REQUIREMENT_CATEGORIES,
} from "./constants";

export const CategorySchema = z.enum(REQUIREMENT_CATEGORIES);

export const AnalyzeRequestSchema = z.object({
  request: z
    .string({ required_error: "Please enter a project request to analyse." })
    .transform((val) => val.replace(/\r\n/g, "\n").trim())
    .refine((val) => val.length > 0, {
      message: "Project request cannot be empty or whitespace only.",
    })
    .refine((val) => val.length >= MIN_REQUEST_LENGTH, {
      message: `Please provide at least ${MIN_REQUEST_LENGTH} characters so there is enough text to analyse.`,
    })
    .refine((val) => val.length <= MAX_REQUEST_LENGTH, {
      message: `Project request must be ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`,
    }),
  mode: z.enum(["ai", "demo"]).optional().default("ai"),
});

export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;

const RawConfirmedSchema = z.object({
  id: z.string().min(1).optional(),
  requirement: z.string().trim().min(2).max(400),
  category: CategorySchema,
  evidence: z.string().trim().min(1).max(600),
  additionalEvidence: z.array(z.string().trim().min(1).max(600)).max(6).optional(),
  status: z.literal("CONFIRMED"),
});

const RawUnclearSchema = z.object({
  id: z.string().min(1).optional(),
  requirement: z.string().trim().min(2).max(400),
  category: CategorySchema,
  evidence: z.string().trim().min(1).max(600),
  additionalEvidence: z.array(z.string().trim().min(1).max(600)).max(6).optional(),
  reason: z.string().trim().min(5).max(600),
  clarification: z.string().trim().min(5).max(400),
  status: z.literal("UNCLEAR"),
});

const RawMissingSchema = z.object({
  id: z.string().min(1).optional(),
  requirement: z.string().trim().min(2).max(400),
  category: CategorySchema,
  evidence: z.union([z.null(), z.string()]).optional(),
  reason: z.string().trim().min(5).max(600),
  clarification: z.string().trim().min(5).max(400),
  status: z.literal("MISSING"),
});

const RawConflictSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(5).max(500),
  evidenceA: z.string().trim().min(2).max(400),
  evidenceB: z.string().trim().min(2).max(400),
  clarification: z.string().trim().min(5).max(400),
});

export const RawAnalysisPayloadSchema = z.object({
  confirmed: z.array(RawConfirmedSchema).max(60).default([]),
  unclear: z.array(RawUnclearSchema).max(60).default([]),
  missing: z.array(RawMissingSchema).max(60).default([]),
  conflicts: z.array(RawConflictSchema).max(20).optional().default([]),
});

export const ConfirmedRequirementSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().trim().min(2),
  category: CategorySchema,
  evidence: z.string().min(1),
  additionalEvidence: z.array(z.string().min(1)).optional(),
  status: z.literal("CONFIRMED"),
  sourceStart: z.number().int().nonnegative().optional(),
  sourceEnd: z.number().int().nonnegative().optional(),
  manuallyReviewed: z.boolean().optional(),
});

export const UnclearRequirementSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().trim().min(2),
  category: CategorySchema,
  evidence: z.string().min(1),
  additionalEvidence: z.array(z.string().min(1)).optional(),
  reason: z.string().trim().min(5),
  clarification: z.string().trim().min(5),
  status: z.literal("UNCLEAR"),
  sourceStart: z.number().int().nonnegative().optional(),
  sourceEnd: z.number().int().nonnegative().optional(),
  manuallyReviewed: z.boolean().optional(),
});

export const MissingRequirementSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().trim().min(2),
  category: CategorySchema,
  evidence: z.null(),
  reason: z.string().trim().min(5),
  clarification: z.string().trim().min(5),
  status: z.literal("MISSING"),
  manuallyReviewed: z.boolean().optional(),
});

export const ConflictItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(3),
  description: z.string().trim().min(5),
  evidenceA: z.string().min(2),
  evidenceB: z.string().min(2),
  clarification: z.string().trim().min(5),
});

export const AnalysisResultSchema = z.object({
  originalRequest: z.string().min(1),
  confirmed: z.array(ConfirmedRequirementSchema),
  unclear: z.array(UnclearRequirementSchema),
  missing: z.array(MissingRequirementSchema),
  conflicts: z.array(ConflictItemSchema),
  summary: z.object({
    confirmedCount: z.number().int().nonnegative(),
    unclearCount: z.number().int().nonnegative(),
    missingCount: z.number().int().nonnegative(),
    conflictsCount: z.number().int().nonnegative(),
    totalCount: z.number().int().nonnegative(),
    droppedUnverifiedCount: z.number().int().nonnegative(),
    deterministicFlagsAdded: z.number().int().nonnegative(),
  }),
  source: z.enum(["ai", "deterministic-demo"]),
  provider: z.string().min(1),
  model: z.string().nullable(),
  warnings: z.array(z.string()),
  analyzedAt: z.string().min(1),
});
