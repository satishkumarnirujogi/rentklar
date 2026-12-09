import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface TermsPageProps {
  params: Promise<{ locale: string }>;
}

export default async function TermsPage({ params }: TermsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal.terms");

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>

      <Card>
        <CardHeader>
          <CardTitle>{t("notAdviceTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-base text-[#6B6B6B]">
          <p className="font-medium text-[#1A1A1A]">{t("notAdviceBody")}</p>
          <p>{t("scopeBody")}</p>
          <p>{t("fairUseBody")}</p>
        </CardContent>
      </Card>
    </section>
  );
}
