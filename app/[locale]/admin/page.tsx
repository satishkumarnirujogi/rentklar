import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { redirect } from "@/i18n/navigation";
import { requireAdminUser } from "@/lib/auth/admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

interface AdminPageProps {
  params: Promise<{ locale: string }>;
}

export default async function AdminPage({ params }: AdminPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const adminUser = await requireAdminUser();
  if (!adminUser) {
    redirect({ href: "/", locale });
    return null;
  }

  const t = await getTranslations("admin");
  const admin = createAdminClient();

  const [
    { count: uploads },
    { count: extracted },
    { count: confirmed },
    { count: saved },
    { count: letters },
    { count: lettersSent },
    { data: outcomes },
    { data: statsRows },
    { data: feedbackRows },
    { data: recentChecks },
  ] = await Promise.all([
    admin.from("checks").select("id", { count: "exact", head: true }),
    admin
      .from("checks")
      .select("id", { count: "exact", head: true })
      .in("status", ["extracted", "confirmed", "checked", "letter_sent", "replied", "resolved"]),
    admin
      .from("checks")
      .select("id", { count: "exact", head: true })
      .in("status", ["confirmed", "checked", "letter_sent", "replied", "resolved"]),
    admin
      .from("checks")
      .select("id", { count: "exact", head: true })
      .not("saved_at", "is", null),
    admin.from("letters").select("id", { count: "exact", head: true }),
    admin
      .from("letters")
      .select("id", { count: "exact", head: true })
      .not("sent_on", "is", null),
    admin.from("outcomes").select("result, saved_eur"),
    admin.from("stats_daily").select("total_saved_eur"),
    admin
      .from("feedback")
      .select("helpful, findings(rule_id)")
      .order("created_at", { ascending: false })
      .limit(500),
    admin
      .from("checks")
      .select("id, status, created_at, saved_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  const totalSavedEur = (statsRows ?? []).reduce(
    (sum, r) => sum + Number(r.total_saved_eur ?? 0),
    0,
  );

  const feedbackByRule = new Map<string, { up: number; down: number }>();
  for (const row of feedbackRows ?? []) {
    const findingRel = row.findings as unknown as
      | { rule_id?: string }
      | Array<{ rule_id?: string }>
      | null;
    const ruleId = Array.isArray(findingRel)
      ? findingRel[0]?.rule_id
      : findingRel?.rule_id;
    const key = ruleId ?? "unknown";
    const cur = feedbackByRule.get(key) ?? { up: 0, down: 0 };
    if (row.helpful) cur.up += 1;
    else cur.down += 1;
    feedbackByRule.set(key, cur);
  }

  const funnel = [
    { label: t("funnelUploads"), value: uploads ?? 0 },
    { label: t("funnelExtracted"), value: extracted ?? 0 },
    { label: t("funnelConfirmed"), value: confirmed ?? 0 },
    { label: t("funnelSaved"), value: saved ?? 0 },
    { label: t("funnelLetters"), value: letters ?? 0 },
    { label: t("funnelSent"), value: lettersSent ?? 0 },
    { label: t("funnelOutcomes"), value: (outcomes ?? []).length },
    { label: t("funnelTotalSaved"), value: `${totalSavedEur.toFixed(0)} €` },
  ];

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-[24px] font-semibold text-[#1A1A1A]">{t("title")}</h1>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {funnel.map((metric) => (
          <Card key={metric.label}>
            <CardContent className="flex flex-col gap-1">
              <span className="text-sm text-[#6B6B6B]">{metric.label}</span>
              <span className="text-[24px] font-semibold text-[#1A1A1A] tabular-nums">
                {metric.value}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("feedbackTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {feedbackByRule.size === 0 ? (
            <p className="text-sm text-[#6B6B6B]">{t("noFeedback")}</p>
          ) : (
            <div className="divide-y divide-[#E5E5E0]">
              {Array.from(feedbackByRule.entries()).map(([ruleId, counts]) => (
                <div
                  key={ruleId}
                  className="flex items-center justify-between py-2 text-sm"
                >
                  <span className="font-medium text-[#1A1A1A]">{ruleId}</span>
                  <span className="tabular-nums text-[#6B6B6B]">
                    +{counts.up} / -{counts.down}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("recentTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-[#E5E5E0]">
            {(recentChecks ?? []).map((row) => (
              <div
                key={String(row.id)}
                className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm"
              >
                <span className="font-mono text-[#1A1A1A]">
                  {String(row.id).slice(0, 8)}
                </span>
                <span className="text-[#6B6B6B]">{String(row.status)}</span>
                <span className="text-[#6B6B6B]">
                  {row.saved_at ? t("savedYes") : t("savedNo")}
                </span>
                <span className="tabular-nums text-[#6B6B6B]">
                  {String(row.created_at).slice(0, 10)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
