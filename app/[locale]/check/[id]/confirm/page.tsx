import { getTranslations, setRequestLocale } from "next-intl/server";
import { ConfirmForm } from "@/components/check/confirm-form";
import { Stepper } from "@/components/check/stepper";

interface ConfirmPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function ConfirmPage({ params }: ConfirmPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("confirm");

  return (
    <section className="flex flex-col gap-6">
      <Stepper current="confirm" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-semibold leading-tight text-[#1A1A1A]">
          {t("title")}
        </h1>
        <p className="text-base text-[#6B6B6B]">{t("subtitle")}</p>
      </div>
      <ConfirmForm checkId={id} />
    </section>
  );
}
