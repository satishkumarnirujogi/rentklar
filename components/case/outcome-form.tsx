"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type OutcomeChoice = "corrected" | "waiting" | "refused";

interface OutcomeFormProps {
  caseId: string;
  token?: string;
}

/** Screen 10 outcome check-in: 3 clear status buttons, savings input, and community counter. */
export function OutcomeForm({ caseId, token }: OutcomeFormProps) {
  const t = useTranslations("outcome");
  const [choice, setChoice] = useState<OutcomeChoice | null>(null);
  const [savedEur, setSavedEur] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [doneTotal, setDoneTotal] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function submitOutcome(nextChoice: OutcomeChoice, amount: string) {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/cases/${caseId}/outcome`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          result: nextChoice,
          savedEur: nextChoice === "corrected" && amount ? Number.parseFloat(amount) : null,
          token,
        }),
      });
      const data = (await res.json()) as { totalSavedAllUsersEur?: number };
      if (!res.ok) {
        setErrorMsg(t("error"));
        return;
      }
      setDoneTotal(data.totalSavedAllUsersEur ?? 0);
    } catch {
      setErrorMsg(t("error"));
    } finally {
      setSubmitting(false);
    }
  }

  if (doneTotal !== null) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#1E8E5A]">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>{t("thankYouTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <p className="text-base text-[#1A1A1A]">{t("thankYouBody")}</p>
          <p className="rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7] p-4 text-base font-semibold text-[#1A1A1A] tabular-nums">
            {t("totalSavedBanner", { amount: doneTotal.toFixed(0) })}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("question")}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => setChoice("corrected")}
            className={cn(
              "flex flex-col items-center gap-2 rounded-[12px] border p-5 text-center fade-transition cursor-pointer",
              choice === "corrected" ? "border-[#1E8E5A] bg-[#EDF7F2]" : "border-[#E5E5E0] bg-white hover:bg-[#FAFAF7]",
            )}
          >
            <CheckCircle2 className="h-6 w-6 text-[#1E8E5A]" aria-hidden="true" />
            <span className="text-base font-medium text-[#1A1A1A]">{t("corrected")}</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setChoice("waiting");
              void submitOutcome("waiting", "");
            }}
            className={cn(
              "flex flex-col items-center gap-2 rounded-[12px] border p-5 text-center fade-transition cursor-pointer",
              choice === "waiting" ? "border-[#C98A00] bg-[#FDF6E6]" : "border-[#E5E5E0] bg-white hover:bg-[#FAFAF7]",
            )}
          >
            <Clock className="h-6 w-6 text-[#C98A00]" aria-hidden="true" />
            <span className="text-base font-medium text-[#1A1A1A]">{t("waiting")}</span>
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => {
              setChoice("refused");
              void submitOutcome("refused", "");
            }}
            className={cn(
              "flex flex-col items-center gap-2 rounded-[12px] border p-5 text-center fade-transition cursor-pointer",
              choice === "refused" ? "border-[#C93B3B] bg-[#FDEEEE]" : "border-[#E5E5E0] bg-white hover:bg-[#FAFAF7]",
            )}
          >
            <XCircle className="h-6 w-6 text-[#C93B3B]" aria-hidden="true" />
            <span className="text-base font-medium text-[#1A1A1A]">{t("refused")}</span>
          </button>
        </div>

        {choice === "corrected" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitOutcome("corrected", savedEur);
            }}
            className="flex flex-col gap-3 rounded-[12px] border border-[#E5E5E0] bg-[#FAFAF7] p-4"
          >
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
              <span>{t("howMuchLabel")}</span>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={savedEur}
                onChange={(e) => setSavedEur(e.target.value)}
                placeholder={t("howMuchPlaceholder")}
                className="h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base tabular-nums"
              />
            </label>
            <div className="flex justify-end">
              <Button type="submit" disabled={submitting}>
                {submitting ? t("saving") : t("submit")}
              </Button>
            </div>
          </form>
        )}

        {errorMsg && (
          <div role="alert" className="flex items-center gap-2 text-sm text-[#C93B3B]">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
