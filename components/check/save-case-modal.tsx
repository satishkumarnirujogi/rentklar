"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Mail } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

interface SaveCaseModalProps {
  checkId: string;
  open: boolean;
  onClose: () => void;
  onSavedImmediately?: () => void;
}

/** Screen 6 modal: captures email + retention consent and sends magic login link. */
export function SaveCaseModal({
  checkId,
  open,
  onClose,
  onSavedImmediately,
}: SaveCaseModalProps) {
  const t = useTranslations("saveModal");
  const locale = useLocale();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [remindersEnabled, setRemindersEnabled] = useState(true);
  const [consentStore, setConsentStore] = useState(false);
  const [keepDocuments, setKeepDocuments] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !consentStore || submitting) return;

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/checks/${checkId}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          remindersEnabled,
          consentStore: true,
          keepDocuments,
          locale: locale === "de" ? "de" : "en",
        }),
      });
      if (!res.ok) {
        setErrorMsg(t("error"));
        return;
      }
      const data = (await res.json()) as { savedImmediately?: boolean };
      if (data.savedImmediately) {
        onSavedImmediately?.();
        onClose();
        router.push(`/case/${checkId}`);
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
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1A1A]/40 p-4"
    >
      <div className="w-full max-w-[460px] rounded-[12px] border border-[#E5E5E0] bg-white p-6">
        {sent ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#1E8E5A]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{t("sentTitle")}</h2>
            </div>
            <p className="text-base text-[#6B6B6B]">{t("sentBody", { email })}</p>
            <div className="flex justify-end">
              <Button type="button" variant="secondary" onClick={onClose}>
                {t("close")}
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-[#1F4FD8]" aria-hidden="true" />
              <h2 className="text-[18px] font-semibold text-[#1A1A1A]">{t("title")}</h2>
            </div>
            <p className="text-sm text-[#6B6B6B]">{t("subtitle")}</p>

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

            <label className="inline-flex items-start gap-2 text-sm text-[#1A1A1A] cursor-pointer">
              <input
                type="checkbox"
                checked={remindersEnabled}
                onChange={(e) => setRemindersEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#1F4FD8]"
              />
              <span>{t("remindersLabel")}</span>
            </label>

            <label className="inline-flex items-start gap-2 text-sm text-[#1A1A1A] cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consentStore}
                onChange={(e) => setConsentStore(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#1F4FD8]"
              />
              <span>{t("consentLabel")}</span>
            </label>

            <label className="inline-flex items-start gap-2 text-sm text-[#6B6B6B] cursor-pointer">
              <input
                type="checkbox"
                checked={keepDocuments}
                onChange={(e) => setKeepDocuments(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#1F4FD8]"
              />
              <span>{t("keepDocsLabel")}</span>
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

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                {t("close")}
              </Button>
              <Button type="submit" disabled={!consentStore || !email.trim() || submitting}>
                {submitting ? t("sending") : t("submit")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
