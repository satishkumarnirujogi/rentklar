import { redirect } from "@/i18n/navigation";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";

interface CaseIndexPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CaseIndexPage({ params }: CaseIndexPageProps) {
  const { locale } = await params;
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect({ href: "/auth", locale });
    return null;
  }

  redirect({ href: "/account", locale });
  return null;
}
