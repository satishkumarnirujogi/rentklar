import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface ImpressumPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ImpressumPage({ params }: ImpressumPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal.impressum");

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>
      <Card>
        <CardHeader>
          <CardTitle>{t("providerTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-base text-[#1A1A1A]">
          <p className="whitespace-pre-line">{t("providerBody")}</p>
          <p className="text-sm text-[#6B6B6B]">{t("contactBody")}</p>
          <p className="text-sm text-[#6B6B6B]">{t("disclaimerBody")}</p>
        </CardContent>
      </Card>
    </section>
  );
}
