"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, Mail } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { AuthModeTabs, type AuthMode } from "@/components/auth/auth-mode-tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useRouter } from "@/i18n/navigation";
import { submitAuthAction } from "@/lib/auth/auth-actions";

interface AuthFormProps {
  initialMode?: "signin" | "signup";
  initialError?: string | null;
  resetSuccess?: boolean;
}

const INPUT_CLASS =
  "h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base focus:border-[#1F4FD8] focus:outline-none";

/** Email + password Sign In, Sign Up, and password reset form backed by Supabase Auth. */
export function AuthForm({
  initialMode = "signin",
  initialError = null,
  resetSuccess = false,
}: AuthFormProps) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const router = useRouter();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    initialError === "confirmation_failed" ? t("confirmationFailed") : null,
  );

  function switchMode(next: AuthMode) {
    setMode(next);
    setErrorMsg(null);
    setNotice(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || submitting) return;
    setErrorMsg(null);
    setNotice(null);
    setSubmitting(true);

    const outcome = await submitAuthAction({
      mode,
      email: cleanEmail,
      password,
      confirmPassword,
      locale: locale === "de" ? "de" : "en",
      origin: window.location.origin,
    });
    setSubmitting(false);

    if (outcome.kind === "signed_in") {
      router.push("/account");
      router.refresh();
    } else if (outcome.kind === "confirm_email") {
      setNotice({ title: t("confirmTitle"), body: t("confirmBody", { email: cleanEmail }) });
    } else if (outcome.kind === "reset_sent") {
      setNotice({ title: t("resetSentTitle"), body: t("resetSentBody", { email: cleanEmail }) });
    } else {
      setErrorMsg(t(outcome.code));
    }
  }

  return (
    <Card>
      <CardHeader className="gap-4">
        <AuthModeTabs
          mode={mode}
          signInLabel={t("signInTab")}
          signUpLabel={t("signUpTab")}
          onSelect={switchMode}
        />
        <CardTitle className="flex items-center gap-2">
          {mode === "reset" ? (
            <Mail className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
          ) : (
            <Lock className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
          )}
          <span>
            {mode === "signin"
              ? t("signInTitle")
              : mode === "signup"
                ? t("signUpTitle")
                : t("resetTitle")}
          </span>
        </CardTitle>
      </CardHeader>

      <CardContent>
        {notice ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[#1E8E5A]">
              <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-base font-semibold text-[#1A1A1A]">{notice.title}</span>
            </div>
            <p className="text-base text-[#6B6B6B]">{notice.body}</p>
            <div className="pt-2">
              <Button type="button" variant="secondary" onClick={() => switchMode("signin")}>
                {t("backToSignIn")}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {resetSuccess && mode === "signin" && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-[8px] border border-[#1E8E5A]/30 bg-[#EAF6F0] px-3 py-2 text-sm font-medium text-[#1E8E5A]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t("resetSuccessBanner")}</span>
              </div>
            )}
            <p className="text-sm text-[#6B6B6B]">
              {mode === "signin"
                ? t("signInSubtitle")
                : mode === "signup"
                  ? t("signUpSubtitle")
                  : t("resetSubtitle")}
            </p>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
              <span>{t("emailLabel")}</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                className={INPUT_CLASS}
              />
            </label>
            {mode !== "reset" && (
              <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
                <span>{t("passwordLabel")}</span>
                <input
                  type="password"
                  required
                  minLength={mode === "signup" ? 8 : 1}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("passwordPlaceholder")}
                  className={INPUT_CLASS}
                />
              </label>
            )}
            {mode === "signup" && (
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
            <div className="flex items-center justify-between gap-3 pt-1">
              {mode === "signin" ? (
                <button
                  type="button"
                  onClick={() => switchMode("reset")}
                  className="text-sm font-medium text-[#1F4FD8] hover:underline cursor-pointer"
                >
                  {t("forgotPassword")}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="text-sm font-medium text-[#6B6B6B] hover:text-[#1A1A1A] cursor-pointer"
                >
                  {t("backToSignIn")}
                </button>
              )}
              <Button type="submit" disabled={!email.trim() || submitting}>
                {submitting
                  ? t("submitting")
                  : mode === "signin"
                    ? t("signInSubmit")
                    : mode === "signup"
                      ? t("signUpSubmit")
                      : t("resetSubmit")}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
