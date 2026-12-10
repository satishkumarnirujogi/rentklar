"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";

const INPUT_CLASS =
  "h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base focus:border-[#1F4FD8] focus:outline-none";

/** Allows signed-in users (including magic-link or password-reset users) to set or update their password. */
export function PasswordCard() {
  const t = useTranslations("account");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleUpdate(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSaved(false);

    if (password.length < 8) {
      setErrorMsg(t("passwordTooShort"));
      return;
    }
    if (password !== confirm) {
      setErrorMsg(t("passwordMismatch"));
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(t("passwordUpdateError"));
        return;
      }
      setPassword("");
      setConfirm("");
      setSaved(true);
    } catch {
      setErrorMsg(t("passwordUpdateError"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
          <span>{t("passwordTitle")}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleUpdate} className="flex flex-col gap-4">
          <p className="text-sm text-[#6B6B6B]">{t("passwordBody")}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
              <span>{t("newPasswordLabel")}</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
              <span>{t("confirmNewPasswordLabel")}</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className={INPUT_CLASS}
              />
            </label>
          </div>
          {saved && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[8px] border border-[#1E8E5A]/30 bg-[#EAF6F0] px-3 py-2 text-sm font-medium text-[#1E8E5A]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("passwordSaved")}</span>
            </div>
          )}
          {errorMsg && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-3 py-2 text-sm text-[#C93B3B]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}
          <div>
            <Button type="submit" disabled={saving || !password || !confirm}>
              {saving ? t("savingPassword") : t("savePasswordButton")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
