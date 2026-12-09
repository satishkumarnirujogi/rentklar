import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PrivacyPageProps {
  params: Promise<{ locale: string }>;
}

export default async function PrivacyPage({ params }: PrivacyPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal.privacy");

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>

      <Card>
        <CardHeader>
          <CardTitle>{t("overviewTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-base text-[#6B6B6B]">
          <p>{t("overviewBody")}</p>
          <p>{t("aiBody")}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("retentionTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm text-[#6B6B6B]">
          <p>{t("ret1")}</p>
          <p>{t("ret2")}</p>
          <p>{t("ret3")}</p>
          <p>{t("ret4")}</p>
          <p>{t("ret5")}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("processorsTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm text-[#6B6B6B]">
          <p>{t("procSupabase")}</p>
          <p>{t("procVercel")}</p>
          <p>{t("procOpenRouter")}</p>
          <p>{t("procResend")}</p>
          <p>{t("procUpstash")}</p>
          <p>{t("procTelemetry")}</p>
          <p className="pt-2">{t("rightsBody")}</p>
        </CardContent>
      </Card>
    </section>
  );
}
