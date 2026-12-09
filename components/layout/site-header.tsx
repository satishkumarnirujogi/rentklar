import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LanguageSwitch } from "./language-switch";
import { MyCaseLink } from "./my-case-link";

/** Fixed header: logo top-left, My case + EN/DE switch top-right. */
export function SiteHeader() {
  const brand = useTranslations("brand");
  const header = useTranslations("header");

  return (
    <header className="border-b border-[#E5E5E0] bg-white">
      <div className="mx-auto flex h-16 max-w-[1040px] items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          aria-label={header("homeAria")}
          className="text-[18px] font-semibold tracking-tight text-[#1A1A1A] hover:text-[#1F4FD8] fade-transition"
        >
          {brand("name")}
        </Link>
        <div className="flex items-center gap-4">
          <MyCaseLink />
          <LanguageSwitch />
        </div>
      </div>
    </header>
  );
}
