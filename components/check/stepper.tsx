import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export type CheckStep = "upload" | "confirm" | "result" | "letter";

const STEPS: CheckStep[] = ["upload", "confirm", "result", "letter"];

interface StepperProps {
  current: CheckStep;
}

/** Fixed top-center 4-step progress indicator shared across check and letter screens. */
export function Stepper({ current }: StepperProps) {
  const t = useTranslations("stepper");
  const activeIndex = STEPS.indexOf(current);

  return (
    <nav aria-label={t("ariaLabel")} className="mb-8 flex justify-center">
      <ol className="flex w-full max-w-[720px] items-center justify-between gap-2">
        {STEPS.map((step, index) => {
          const isDone = index < activeIndex;
          const isActive = index === activeIndex;
          return (
            <li key={step} className="flex flex-1 items-center gap-2">
              <div className="flex items-center gap-2">
                <span
                  aria-current={isActive ? "step" : undefined}
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-medium fade-transition",
                    isDone && "border-[#1E8E5A] bg-[#1E8E5A] text-white",
                    isActive && "border-[#1F4FD8] bg-[#1F4FD8] text-white",
                    !isDone &&
                      !isActive &&
                      "border-[#E5E5E0] bg-white text-[#6B6B6B]",
                  )}
                >
                  {isDone ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={cn(
                    "text-sm font-medium",
                    isActive ? "text-[#1A1A1A]" : "text-[#6B6B6B]",
                  )}
                >
                  {t(step)}
                </span>
              </div>
              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    "hidden h-px flex-1 sm:block",
                    isDone ? "bg-[#1E8E5A]" : "bg-[#E5E5E0]",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
