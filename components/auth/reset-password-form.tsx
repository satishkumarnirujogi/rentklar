"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";

const INPUT_CLASS =
  "h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base focus:border-[#1F4FD8] focus:outline-none";

/** Handles Supabase recovery links (hash, code, or token_hash), updates password, and redirects to Sign In. */
export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const locale = useLocale();

  const [ready, setReady] = useState(false);
  const [linkInvalid, setLinkInvalid] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function initRecovery() {
      try {
        const supabase = createClient();
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        const tokenHash = url.searchParams.get("token_hash");
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token");

        if (code) {
          await supabase.auth.exchangeCodeForSession(code);
        } else if (tokenHash) {
          await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
        } else if (accessToken && refreshToken) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        }

        // getUser asks the Auth server, so an expired local session shows "link invalid".
        const { data } = await supabase.auth.getUser();
        if (!active) return;
        if (data.user) {
          setReady(true);
        } else {
          setLinkInvalid(true);
        }
      } catch {
        if (active) setLinkInvalid(true);
      }
    }

    void initRecovery();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 8) {
      setErrorMsg(t("passwordTooShort"));
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg(t("passwordMismatch"));
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(t("resetUpdateError"));
        return;
      }
      try {
        await supabase.auth.signOut();
        await fetch("/api/auth/logout", { method: "POST" });
      } catch {
        // Proceed to sign-in even if session cleanup throws.
      }
      window.location.assign(`/${locale === "de" ? "de" : "en"}/auth?reset=success`);
    } catch {
      setErrorMsg(t("resetUpdateError"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
          <span>{t("resetPageTitle")}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!ready && !linkInvalid && (
          <div className="flex items-center gap-2 py-4 text-sm text-[#6B6B6B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#1F4FD8]" aria-hidden="true" />
            <span>{t("verifyingLink")}</span>
          </div>
        )}

        {linkInvalid && (
          <div className="flex flex-col gap-4">
            <div
              role="alert"
              className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-3 py-2 text-sm text-[#C93B3B]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("confirmationFailed")}</span>
            </div>
            <div>
              <Link
                href="/auth"
                className="inline-flex h-10 items-center justify-center rounded-[8px] bg-[#1F4FD8] px-4 text-sm font-medium text-white hover:bg-[#183FA8] fade-transition"
              >
                {t("backToSignIn")}
              </Link>
            </div>
          </div>
        )}

        {ready && (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <p className="text-sm text-[#6B6B6B]">{t("resetPageSubtitle")}</p>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
              <span>{t("newPasswordLabel")}</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t("passwordPlaceholder")}
                className={INPUT_CLASS}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
              <span>{t("confirmPasswordLabel")}</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder={t("confirmPasswordPlaceholder")}
                className={INPUT_CLASS}
              />
            </label>
            {errorMsg && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-[8px] border border-[#C93B3B]/30 bg-[#FDEEEE] px-3 py-2 text-sm text-[#C93B3B]"
              >
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}
            <div className="flex items-center justify-end gap-3 pt-1">
              <Button type="submit" disabled={submitting || !password || !confirmPassword}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{submitting ? t("submitting") : t("resetPasswordButton")}</span>
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
