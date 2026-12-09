"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

/** Fixed top-right EN / DE locale switcher. */
export function LanguageSwitch() {
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations("header");

  function switchLocale(nextLocale: AppLocale) {
    if (nextLocale === locale) return;
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <div
      role="group"
      aria-label={t("languageLabel")}
      className="inline-flex items-center rounded-[8px] border border-[#E5E5E0] bg-white p-0.5"
    >
      {(["en", "de"] as const).map((code) => {
        const active = locale === code;
        return (
          <button
            key={code}
            type="button"
            onClick={() => switchLocale(code)}
            aria-pressed={active}
            className={cn(
              "rounded-[6px] px-2.5 py-1 text-sm font-medium fade-transition cursor-pointer",
              active
                ? "bg-[#1F4FD8] text-white"
                : "text-[#6B6B6B] hover:text-[#1A1A1A]",
            )}
          >
            {t(code)}
          </button>
        );
      })}
    </div>
  );
}
