import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

/** Fixed footer with legal links and mandatory non-legal-advice notice. */
export function SiteFooter() {
  const t = useTranslations("footer");

  return (
    <footer className="mt-12 border-t border-[#E5E5E0] bg-white">
      <div className="mx-auto flex max-w-[1040px] flex-col gap-3 px-4 py-6 text-sm text-[#6B6B6B] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>{t("disclaimer")}</p>
        <nav className="flex shrink-0 items-center gap-6">
          <Link href="/legal/privacy" className="hover:text-[#1A1A1A] hover:underline">
            {t("privacy")}
          </Link>
          <Link href="/legal/impressum" className="hover:text-[#1A1A1A] hover:underline">
            {t("impressum")}
          </Link>
          <Link href="/legal/terms" className="hover:text-[#1A1A1A] hover:underline">
            {t("terms")}
          </Link>
        </nav>
      </div>
    </footer>
  );
}
