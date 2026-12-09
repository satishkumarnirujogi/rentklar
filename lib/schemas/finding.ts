import { z } from "zod";

export const RuleIdSchema = z.enum(["R1", "R2", "R3", "R4", "R5", "R6", "R7", "R8"]);
export const FindingStatusSchema = z.enum(["fine", "check", "likely_error"]);

export const FindingSchema = z.object({
  ruleId: RuleIdSchema,
  status: FindingStatusSchema,
  amountAtRiskEur: z.number().min(0),
  itemsAffected: z.array(z.number().int().min(0)),
  summaryKey: z.string().min(1),
  explanationKey: z.string().min(1),
  values: z.record(z.string(), z.union([z.string(), z.number()])),
  legalRef: z.string().min(1),
});

export type RuleId = z.infer<typeof RuleIdSchema>;
export type FindingStatus = z.infer<typeof FindingStatusSchema>;
export type Finding = z.infer<typeof FindingSchema>;
