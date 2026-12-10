"use client";

import { useState } from "react";
import { FileText, Settings, User } from "lucide-react";
import { useTranslations } from "next-intl";
import { AccountSettings } from "@/components/account/account-settings";
import { BillAnalysisList } from "@/components/account/bill-analysis-list";
import { PasswordCard } from "@/components/account/password-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import type { AccountCheckSummary } from "@/lib/account/types";

export type AccountTabKey = "profile" | "analyses" | "settings";

interface AccountTabsProps {
  email: string;
  createdAt: string;
  checks: AccountCheckSummary[];
  initialTab?: AccountTabKey;
}

/** Tabbed My Account dashboard containing Profile, Your bill analysis, and Settings. */
export function AccountTabs({
  email,
  createdAt,
  checks,
  initialTab = "profile",
}: AccountTabsProps) {
  const t = useTranslations("account");
  const [activeTab, setActiveTab] = useState<AccountTabKey>(initialTab);

  const totalFlagged = checks.reduce((sum, item) => sum + item.potentialSavingEur, 0);

  const tabs: Array<{ key: AccountTabKey; label: string; icon: typeof User }> = [
    { key: "profile", label: t("tabProfile"), icon: User },
    { key: "analyses", label: t("tabAnalyses"), icon: FileText },
    { key: "settings", label: t("tabSettings"), icon: Settings },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-[#1A1A1A]">
            {t("title")}
          </h1>
          <p className="text-sm text-[#6B6B6B]">{email}</p>
        </div>
        <Link
          href="/check/upload"
          className="inline-flex h-11 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-5 text-sm font-medium text-white hover:bg-[#183FA8] fade-transition"
        >
          {t("checkNewBill")}
        </Link>
      </div>

      <div
        role="tablist"
        aria-label={t("title")}
        className="flex flex-wrap gap-2 border-b border-[#E5E5E0] pb-3"
      >
        {tabs.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(key)}
              className={`inline-flex h-10 items-center gap-2 rounded-[8px] px-4 text-sm font-medium fade-transition cursor-pointer ${
                isActive
                  ? "bg-[#1F4FD8] text-white"
                  : "border border-[#E5E5E0] bg-white text-[#1A1A1A] hover:bg-[#FAFAF7]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === "profile" && (
        <Card>
          <CardHeader>
            <CardTitle>{t("profileCardTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7] p-4">
                <p className="text-xs text-[#6B6B6B]">{t("emailLabel")}</p>
                <p className="mt-1 truncate text-sm font-semibold text-[#1A1A1A]">{email}</p>
              </div>
              <div className="rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7] p-4">
                <p className="text-xs text-[#6B6B6B]">{t("memberSinceLabel")}</p>
                <p className="mt-1 text-sm font-semibold text-[#1A1A1A]">
                  {createdAt.slice(0, 10)}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7] p-4">
                <p className="text-xs text-[#6B6B6B]">{t("billsCheckedLabel")}</p>
                <p className="mt-1 text-sm font-semibold tabular-nums text-[#1A1A1A]">
                  {checks.length}
                </p>
              </div>
            </div>

            {totalFlagged > 0 && (
              <p className="text-sm text-[#6B6B6B]">
                {t("totalSavingsSummary", { amount: totalFlagged.toFixed(2) })}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("analyses")}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] bg-[#1F4FD8] px-4 text-sm font-medium text-white hover:bg-[#183FA8] fade-transition cursor-pointer"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>{t("tabAnalyses")}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("settings")}
                className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#E5E5E0] bg-white px-4 text-sm font-medium text-[#1A1A1A] hover:bg-[#FAFAF7] fade-transition cursor-pointer"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
                <span>{t("tabSettings")}</span>
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "analyses" && <BillAnalysisList checks={checks} />}

      {activeTab === "settings" && (
        <div className="flex flex-col gap-5">
          <PasswordCard />
          <AccountSettings checksCount={checks.length} />
        </div>
      )}
    </div>
  );
}
