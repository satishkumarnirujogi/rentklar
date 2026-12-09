import { getTranslations, setRequestLocale } from "next-intl/server";
import { OutcomeForm } from "@/components/case/outcome-form";
import { redirect } from "@/i18n/navigation";
import { requireCaseOwner } from "@/lib/auth/case-owner";
import { verifyEmailToken } from "@/lib/auth/email-token";

interface OutcomePageProps {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ token?: string }>;
}

export default async function OutcomePage({
  params,
  searchParams,
}: OutcomePageProps) {
  const { locale, id } = await params;
  const { token } = await searchParams;
  setRequestLocale(locale);

  const secret = process.env.APP_SECRET ?? "";
  const validToken =
    Boolean(token && secret) &&
    verifyEmailToken(token, "outcome", secret) === id;

  if (!validToken) {
    try {
      await requireCaseOwner(id);
    } catch {
      redirect({ href: "/", locale });
      return null;
    }
  }

  const t = await getTranslations("outcome");

  return (
    <section className="mx-auto flex max-w-[720px] flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>
        <p className="text-base text-[#6B6B6B]">{t("subtitle")}</p>
      </div>
      <OutcomeForm caseId={id} token={validToken ? token : undefined} />
    </section>
  );
}
