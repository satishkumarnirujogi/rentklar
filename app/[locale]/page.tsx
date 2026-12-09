import { getTranslations, setRequestLocale } from "next-intl/server";
import { HeroPreview } from "@/components/landing/hero-preview";
import { LandingSections } from "@/components/landing/landing-sections";
import { Link } from "@/i18n/navigation";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");

  return (
    <div className="flex flex-col gap-12">
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="flex flex-col items-start gap-5 lg:col-span-6">
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-[#1A1A1A]">
            {t("title")}
          </h1>
          <p className="text-[18px] text-[#6B6B6B]">{t("subtitle")}</p>
          <Link
            href="/check/upload"
            className="inline-flex h-12 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-6 text-base font-medium text-white hover:bg-[#183FA8] fade-transition"
          >
            {t("ctaLabel")}
          </Link>
        </div>

        <div className="lg:col-span-6">
          <HeroPreview />
        </div>
      </section>

      <LandingSections />
    </div>
  );
}
