import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

interface ConfirmFieldProps {
  label: string;
  flagged?: boolean;
  children: React.ReactNode;
}

/** Form field wrapper showing an amber outline, icon, and "Please check" badge when uncertain. */
export function ConfirmField({ label, flagged, children }: ConfirmFieldProps) {
  const t = useTranslations("confirm");

  return (
    <div
      className={cn(
        "flex flex-col gap-1.5 rounded-[8px] p-2 -m-2",
        flagged && "bg-[#FDF6E6] ring-1 ring-[#C98A00]",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-[#1A1A1A]">{label}</span>
        {flagged && (
          <span className="inline-flex items-center gap-1 text-sm font-medium text-[#C98A00]">
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            <span>{t("pleaseCheck")}</span>
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
