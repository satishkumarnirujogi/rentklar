import { setRequestLocale } from "next-intl/server";
import { ConfirmHashClient } from "@/components/auth/confirm-hash-client";

interface ConfirmPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ConfirmPage({ params }: ConfirmPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <section className="mx-auto max-w-[480px] py-4">
      <ConfirmHashClient />
    </section>
  );
}
