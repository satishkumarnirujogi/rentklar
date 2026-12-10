import { setRequestLocale } from "next-intl/server";
import { AccountTabs, type AccountTabKey } from "@/components/account/account-tabs";
import { redirect } from "@/i18n/navigation";
import type { AccountCheckSummary } from "@/lib/account/types";
import { getAuthenticatedUser } from "@/lib/auth/case-owner";
import { createAdminClient } from "@/lib/supabase/admin";

interface AccountPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
}

function parseTab(raw: string | undefined): AccountTabKey {
  if (raw === "analyses" || raw === "settings" || raw === "profile") {
    return raw;
  }
  return "profile";
}

export default async function AccountPage({ params, searchParams }: AccountPageProps) {
  const { locale } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const user = await getAuthenticatedUser();
  if (!user) {
    redirect({ href: "/auth", locale });
    return null;
  }

  const admin = createAdminClient();
  const { data: checkRows } = await admin
    .from("checks")
    .select("id, status, created_at, received_on")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const checkIds = (checkRows ?? []).map((row) => String(row.id));

  const [billsRes, findingsRes, lettersRes, outcomesRes] =
    checkIds.length > 0
      ? await Promise.all([
          admin
            .from("bills")
            .select("check_id, period_start, period_end, total_cost_eur, balance_eur")
            .in("check_id", checkIds),
          admin
            .from("findings")
            .select("check_id, status, saving_eur")
            .in("check_id", checkIds),
          admin.from("letters").select("check_id").in("check_id", checkIds),
          admin.from("outcomes").select("check_id, status").in("check_id", checkIds),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }, { data: [] }];

  const billByCheck = new Map(
    (billsRes.data ?? []).map((b) => [String(b.check_id), b]),
  );
  const outcomeByCheck = new Map(
    (outcomesRes.data ?? []).map((o) => [String(o.check_id), String(o.status)]),
  );

  const summaries: AccountCheckSummary[] = (checkRows ?? []).map((row) => {
    const id = String(row.id);
    const bill = billByCheck.get(id);
    const checkFindings = (findingsRes.data ?? []).filter(
      (f) => String(f.check_id) === id,
    );
    const likelyErrorCount = checkFindings.filter(
      (f) => f.status === "likely_error",
    ).length;
    const checkCount = checkFindings.filter((f) => f.status === "check").length;
    const potentialSavingEur = checkFindings.reduce(
      (sum, f) => sum + Number(f.saving_eur ?? 0),
      0,
    );
    const letterCount = (lettersRes.data ?? []).filter(
      (l) => String(l.check_id) === id,
    ).length;

    return {
      id,
      status: String(row.status),
      createdAt: String(row.created_at),
      receivedOn: String(row.received_on),
      periodStart: bill?.period_start ? String(bill.period_start) : null,
      periodEnd: bill?.period_end ? String(bill.period_end) : null,
      totalCostEur: bill?.total_cost_eur != null ? Number(bill.total_cost_eur) : null,
      balanceEur: bill?.balance_eur != null ? Number(bill.balance_eur) : null,
      potentialSavingEur: Math.round(potentialSavingEur * 100) / 100,
      likelyErrorCount,
      checkCount,
      letterCount,
      outcomeStatus: outcomeByCheck.get(id) ?? null,
    };
  });

  return (
    <AccountTabs
      email={user.email ?? ""}
      createdAt={user.created_at ?? new Date().toISOString()}
      checks={summaries}
      initialTab={parseTab(query.tab)}
    />
  );
}
