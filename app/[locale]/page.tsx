import { CheckCircle2 } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");

  return (
    <section className="flex flex-col gap-6">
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
            <Button type="button" disabled>
              {t("ctaLabel")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
