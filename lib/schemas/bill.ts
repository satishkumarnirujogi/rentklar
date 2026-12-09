import { z } from "zod";

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const isoDateSchema = z.string().regex(isoDateRegex, "Expected YYYY-MM-DD date");

export const DistributionKeySchema = z.enum([
  "area",
  "persons",
  "units",
  "consumption",
  "mixed",
  "other",
  "unknown",
]);

export const HeatingTypeSchema = z.enum([
  "gas",
  "oil",
  "district",
  "heat_pump",
  "electric",
  "other",
  "unknown",
]);

export const BillItemSchema = z.object({
  nameDe: z.string().min(1),
  buildingTotalEur: z.number().nullable(),
  distributionKey: DistributionKeySchema,
  keyDetail: z.string().nullable(),
  tenantShareEur: z.number(),
  estimated: z.boolean(),
  confidence: z.number().min(0).max(1),
  sourcePage: z.number().int().min(1),
});

export const BillSchema = z.object({
  periodStart: isoDateSchema,
  periodEnd: isoDateSchema,
  billDate: isoDateSchema.nullable(),
  flatSizeM2: z.number().positive().max(2000).nullable().optional(),
  totalCostEur: z.number(),
  advancesPaidEur: z.number(),
  balanceEur: z.number(),
  heatingType: HeatingTypeSchema,
  heating: z.object({
    totalEur: z.number().nullable(),
    consumptionSharePct: z.number().nullable(),
    areaSharePct: z.number().nullable(),
    co2InfoPresent: z.boolean(),
  }),
  items: z.array(BillItemSchema).min(1),
  fieldConfidence: z.record(z.string(), z.number().min(0).max(1)),
});

export type DistributionKey = z.infer<typeof DistributionKeySchema>;
export type HeatingType = z.infer<typeof HeatingTypeSchema>;
export type BillItem = z.infer<typeof BillItemSchema>;
export type Bill = z.infer<typeof BillSchema>;
