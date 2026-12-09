import { getTranslations, setRequestLocale } from "next-intl/server";
import { HeroPreview } from "@/components/landing/hero-preview";
import { LandingSections } from "@/components/landing/landing-sections";
import { Badge } from "@/components/ui/badge";
import { Link } from "@/i18n/navigation";
import { createAdminClient } from "@/lib/supabase/admin";

export const revalidate = 3600;

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

async function getTotalSavedEur(): Promise<number> {
  try {
    const admin = createAdminClient();
    const { data } = await admin.from("stats_daily").select("total_saved_eur");
    return (data ?? []).reduce((sum, r) => sum + Number(r.total_saved_eur ?? 0), 0);
  } catch {
    return 0;
  }
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, totalSaved] = await Promise.all([
    getTranslations("home"),
    getTotalSavedEur(),
  ]);

  return (
    <div className="flex flex-col gap-12">
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="flex flex-col items-start gap-5 lg:col-span-6">
          {totalSaved > 0 && (
            <Badge variant="fine">
              <span>{t("savedCounter", { amount: totalSaved.toFixed(0) })}</span>
            </Badge>
          )}
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-[#1A1A1A]">
            {t("title")}
          </h1>
          <p className="text-[18px] text-[#6B6B6B]">{t("subtitle")}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/check/upload"
              className="inline-flex h-12 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-6 text-base font-medium text-white hover:bg-[#183FA8] fade-transition"
            >
              {t("ctaLabel")}
            </Link>
            <Link
              href="/auth"
              className="inline-flex h-12 items-center justify-center rounded-[8px] border border-[#E5E5E0] bg-white px-5 text-base font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition"
            >
              {t("signInCta")}
            </Link>
          </div>
          <p className="text-sm text-[#6B6B6B]">{t("retentionNote")}</p>
        </div>

        <div className="lg:col-span-6">
          <HeroPreview />
        </div>
      </section>

      <LandingSections />
    </div>
  );
}
