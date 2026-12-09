import { setRequestLocale } from "next-intl/server";
import { ReadingProgress } from "@/components/check/reading-progress";
import { Stepper } from "@/components/check/stepper";

interface ReadingPageProps {
  params: Promise<{ locale: string; id: string }>;
}

export default async function ReadingPage({ params }: ReadingPageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <Stepper current="upload" />
      <ReadingProgress checkId={id} />
    </section>
  );
}
