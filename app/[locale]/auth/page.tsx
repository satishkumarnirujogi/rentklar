import { setRequestLocale } from "next-intl/server";
import { AuthForm } from "@/components/auth/auth-form";
import { redirect } from "@/i18n/navigation";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";

interface AuthPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AuthPage({ params }: AuthPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getAuthenticatedUser();
  if (user) {
    redirect({ href: "/case", locale });
    return null;
  }

  return (
    <section className="mx-auto max-w-[480px] py-4">
      <AuthForm />
    </section>
  );
}
