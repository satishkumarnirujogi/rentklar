"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Circle, Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ReadingProgressProps {
  checkId: string;
}

/** Screen 3 calm 3-step reading checklist with educational tip card while OCR runs. */
export function ReadingProgress({ checkId }: ReadingProgressProps) {
  const t = useTranslations("reading");
  const router = useRouter();
  const startedRef = useRef(false);

  const [completedStep, setCompletedStep] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [failureKind, setFailureKind] = useState<"not_a_bill" | "error" | null>(
    null,
  );

  const tips = [t("tip1"), t("tip2"), t("tip3"), t("tip4")];
  const steps = [t("step1"), t("step2"), t("step3")];

  const runExtraction = useCallback(async () => {
    setFailureKind(null);
    setCompletedStep(0);

    const t1 = window.setTimeout(() => setCompletedStep(1), 2500);
    const t2 = window.setTimeout(() => setCompletedStep(2), 7000);

    try {
      const res = await fetch(`/api/checks/${checkId}/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      window.clearTimeout(t1);
      window.clearTimeout(t2);

      if (res.status === 422) {
        const body = (await res.json()) as { error?: string };
        if (body.error === "not_a_bill") {
          setFailureKind("not_a_bill");
          return;
        }
      }

      if (!res.ok) {
        setFailureKind("error");
        return;
      }

      setCompletedStep(3);
      router.replace(`/check/${checkId}/confirm`);
    } catch {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      setFailureKind("error");
    }
  }, [checkId, router]);

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    void runExtraction();
  }, [runExtraction]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTipIndex((prev) => (prev + 1) % 4);
    }, 6000);
    return () => window.clearInterval(interval);
  }, []);

  if (failureKind === "not_a_bill") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#C93B3B]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t("notABillTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p className="text-base text-[#6B6B6B]">{t("notABillBody")}</p>
          <div className="flex justify-end">
            <Link
              href="/check/upload"
              className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-5 py-2.5 text-base font-medium text-white hover:bg-[#183FA8] fade-transition"
            >
              {t("backToUpload")}
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (failureKind === "error") {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#C93B3B]">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t("errorTitle")}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p className="text-base text-[#6B6B6B]">{t("errorBody")}</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/check/upload"
              className="text-base font-medium text-[#6B6B6B] hover:text-[#1A1A1A]"
            >
              {t("backToUpload")}
            </Link>
            <Button type="button" onClick={() => void runExtraction()}>
              {t("retry")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("title")}</CardTitle>
          <p className="text-base text-[#6B6B6B]">{t("subtitle")}</p>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-4">
            {steps.map((label, index) => {
              const done = index < completedStep;
              const active = index === completedStep;
              return (
                <li key={label} className="flex items-center gap-3">
                  {done ? (
                    <CheckCircle2
                      className="h-5 w-5 shrink-0 text-[#1E8E5A]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className={cn(
                        "h-5 w-5 shrink-0",
                        active ? "text-[#1F4FD8]" : "text-[#E5E5E0]",
                      )}
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={cn(
                      "text-base fade-transition",
                      done || active
                        ? "font-medium text-[#1A1A1A]"
                        : "text-[#6B6B6B]",
                    )}
                  >
                    {label}
                  </span>
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex items-start gap-3">
          <Info
            className="mt-0.5 h-5 w-5 shrink-0 text-[#1F4FD8]"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-1">
            <span className="text-sm font-medium text-[#1F4FD8]">
              {t("tipLabel")}
            </span>
            <p className="text-base text-[#1A1A1A] fade-transition">
              {tips[tipIndex]}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
