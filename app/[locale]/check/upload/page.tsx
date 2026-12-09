import { getTranslations, setRequestLocale } from "next-intl/server";
import { Stepper } from "@/components/check/stepper";
import { UploadForm } from "@/components/check/upload-form";

interface UploadPageProps {
  params: Promise<{ locale: string }>;
}

export default async function UploadPage({ params }: UploadPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("upload");

  return (
    <section className="mx-auto flex max-w-[960px] flex-col gap-6">
      <Stepper current="upload" />
      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-semibold leading-tight text-[#1A1A1A]">
          {t("title")}
        </h1>
        <p className="text-base text-[#6B6B6B]">{t("subtitle")}</p>
      </div>
      <UploadForm />
    </section>
  );
}
