import type { CostCategory } from "@/lib/categories";

export interface CategoryBenchmark {
  lowEurPerM2Month: number;
  highEurPerM2Month: number;
  flagAboveEurPerM2Month: number;
}

/**
 * Standard typical ranges (€/m²/month) derived from the German Tenants' Association
 * (Deutscher Mieterbund) Betriebskostenspiegel.
 */
export const OVERALL_BENCHMARK_RANGE = {
  lowEurPerM2Month: 2.2,
  averageEurPerM2Month: 2.88,
  highEurPerM2Month: 3.6,
} as const;

export const CATEGORY_BENCHMARKS: Partial<Record<CostCategory, CategoryBenchmark>> = {
  heating: { lowEurPerM2Month: 0.75, highEurPerM2Month: 1.65, flagAboveEurPerM2Month: 2.4 },
  hot_water: { lowEurPerM2Month: 0.2, highEurPerM2Month: 0.5, flagAboveEurPerM2Month: 0.75 },
  cold_water_sewage: { lowEurPerM2Month: 0.25, highEurPerM2Month: 0.55, flagAboveEurPerM2Month: 0.85 },
  waste: { lowEurPerM2Month: 0.1, highEurPerM2Month: 0.28, flagAboveEurPerM2Month: 0.45 },
  street_cleaning: { lowEurPerM2Month: 0.02, highEurPerM2Month: 0.1, flagAboveEurPerM2Month: 0.2 },
  building_cleaning: { lowEurPerM2Month: 0.08, highEurPerM2Month: 0.26, flagAboveEurPerM2Month: 0.45 },
  caretaker: { lowEurPerM2Month: 0.1, highEurPerM2Month: 0.35, flagAboveEurPerM2Month: 0.6 },
  garden: { lowEurPerM2Month: 0.04, highEurPerM2Month: 0.18, flagAboveEurPerM2Month: 0.35 },
  lighting: { lowEurPerM2Month: 0.03, highEurPerM2Month: 0.1, flagAboveEurPerM2Month: 0.2 },
  chimney: { lowEurPerM2Month: 0.02, highEurPerM2Month: 0.08, flagAboveEurPerM2Month: 0.15 },
  insurance: { lowEurPerM2Month: 0.12, highEurPerM2Month: 0.35, flagAboveEurPerM2Month: 0.55 },
  property_tax: { lowEurPerM2Month: 0.1, highEurPerM2Month: 0.32, flagAboveEurPerM2Month: 0.55 },
  elevator: { lowEurPerM2Month: 0.08, highEurPerM2Month: 0.28, flagAboveEurPerM2Month: 0.5 },
  cable_tv: { lowEurPerM2Month: 0.05, highEurPerM2Month: 0.16, flagAboveEurPerM2Month: 0.28 },
};
