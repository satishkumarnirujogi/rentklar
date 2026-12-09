"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Mail } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/** Passwordless Sign In / Sign Up form sending a magic link via email. */
export function AuthForm() {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          locale: locale === "de" ? "de" : "en",
        }),
      });
      if (!res.ok) {
        setErrorMsg(t("error"));
        return;
      }
      setSent(true);
    } catch {
      setErrorMsg(t("error"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
          <span>{t("title")}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sent ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[#1E8E5A]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span className="text-base font-semibold text-[#1A1A1A]">
                {t("sentTitle")}
              </span>
            </div>
            <p className="text-base text-[#6B6B6B]">
              {t("sentBody", { email })}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <p className="text-base text-[#6B6B6B]">{t("subtitle")}</p>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-[#1A1A1A]">
              <span>{t("emailLabel")}</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("emailPlaceholder")}
                className="h-11 rounded-[8px] border border-[#E5E5E0] bg-white px-3 text-base focus:border-[#1F4FD8] focus:outline-none"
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

            <div className="flex justify-end">
              <Button type="submit" disabled={!email.trim() || submitting}>
                {submitting ? t("sending") : t("submit")}
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
