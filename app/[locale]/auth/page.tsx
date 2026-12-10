import { setRequestLocale } from "next-intl/server";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthHashBridge } from "@/components/auth/auth-hash-bridge";
import { redirect } from "@/i18n/navigation";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";

interface AuthPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ mode?: string; error?: string; reset?: string }>;
}

export default async function AuthPage({ params, searchParams }: AuthPageProps) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const user = await getAuthenticatedUser();
  if (user) {
    redirect({ href: "/account", locale });
    return null;
  }

  const initialMode = query.mode === "signup" ? "signup" : "signin";

  return (
    <section className="mx-auto max-w-[480px] py-4">
      <AuthHashBridge />
      <AuthForm
        initialMode={initialMode}
        initialError={query.error ?? null}
        resetSuccess={query.reset === "success"}
      />
    </section>
  );
}
