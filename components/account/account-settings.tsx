"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "@/i18n/navigation";

interface AccountSettingsProps {
  checksCount: number;
}

/** Settings panel offering explicit "Delete my data" and "Delete my profile" controls. */
export function AccountSettings({ checksCount }: AccountSettingsProps) {
  const t = useTranslations("account");
  const router = useRouter();

  const [confirmScope, setConfirmScope] = useState<"data" | "account" | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleDelete(scope: "data" | "account") {
    setBusy(true);
    setErrorMsg(null);
    setStatusMessage(null);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scope }),
      });
      if (!res.ok) {
        setErrorMsg(t("deleteError"));
        return;
      }
      setConfirmScope(null);
      if (scope === "account") {
        router.push("/");
        router.refresh();
        return;
      }
      setStatusMessage(t("dataDeletedNotice"));
      router.refresh();
    } catch {
      setErrorMsg(t("deleteError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>{t("retentionTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 text-sm text-[#6B6B6B]">
          <p>{t("retentionBody1")}</p>
          <p>{t("retentionBody2")}</p>
        </CardContent>
      </Card>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[8px] border border-[#1E8E5A]/30 bg-[#EAF6F0] px-4 py-3 text-sm font-medium text-[#1E8E5A]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-4 py-3 text-sm text-[#C93B3B]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("deleteDataTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-[#6B6B6B]">{t("deleteDataBody")}</p>
          {confirmScope === "data" ? (
            <div className="flex flex-wrap items-center gap-3 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] p-3">
              <span className="text-sm font-medium text-[#C93B3B]">
                {t("deleteDataConfirm")}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmScope(null)}
                >
                  {t("cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleDelete("data")}
                  className="bg-[#C93B3B] text-white hover:bg-[#A62E2E]"
                >
                  {busy ? t("deleting") : t("confirmDeleteData")}
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <Button
                type="button"
                variant="secondary"
                disabled={checksCount === 0 || busy}
                onClick={() => setConfirmScope("data")}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t("deleteDataButton")}</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-[#C93B3B]">{t("deleteProfileTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <p className="text-sm text-[#6B6B6B]">{t("deleteProfileBody")}</p>
          {confirmScope === "account" ? (
            <div className="flex flex-wrap items-center gap-3 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] p-3">
              <span className="text-sm font-medium text-[#C93B3B]">
                {t("deleteProfileConfirm")}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmScope(null)}
                >
                  {t("cancel")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={() => void handleDelete("account")}
                  className="bg-[#C93B3B] text-white hover:bg-[#A62E2E]"
                >
                  {busy ? t("deleting") : t("confirmDeleteProfile")}
                </Button>
              </div>
            </div>
          ) : (
            <div>
              <Button
                type="button"
                disabled={busy}
                onClick={() => setConfirmScope("account")}
                className="bg-[#C93B3B] text-white hover:bg-[#A62E2E]"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t("deleteProfileButton")}</span>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
