import { redirect } from "@/i18n/navigation";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";
import { createAdminClient } from "@/lib/supabase/admin";

interface CaseIndexPageProps {
  params: Promise<{ locale: string }>;
}

export default async function CaseIndexPage({ params }: CaseIndexPageProps) {
  const { locale } = await params;
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect({ href: "/", locale });
    return null;
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("checks")
    .select("id")
    .eq("user_id", user.id)
    .order("saved_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (data?.id) {
    redirect({ href: `/case/${data.id}`, locale });
    return null;
  }

  redirect({ href: "/check/upload", locale });
  return null;
}
