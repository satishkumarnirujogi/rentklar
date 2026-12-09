import { CheckCircle2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <div className="flex flex-col gap-4">
        <div>
          <Badge variant="fine">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span>{t("badge")}</span>
          </Badge>
        </div>
        <h1 className="text-[32px] font-semibold leading-tight tracking-tight text-[#1A1A1A]">
          {t("title")}
        </h1>
        <p className="text-[18px] text-[#6B6B6B]">{t("subtitle")}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("statusTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p className="text-base text-[#6B6B6B]">{t("statusBody")}</p>
          <div className="flex justify-end">
            <Link
              href="/check/upload"
              className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-5 py-2.5 text-base font-medium text-white hover:bg-[#183FA8] fade-transition"
            >
              {t("ctaLabel")}
            </Link>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
