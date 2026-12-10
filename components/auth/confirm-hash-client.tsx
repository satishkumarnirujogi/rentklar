"use client";

import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";

/** Client-side bridge that consumes #access_token hash fragments and routes to /account or /auth/reset. */
export function ConfirmHashClient() {
  const t = useTranslations("auth");
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function finalize() {
      try {
        const supabase = createClient();
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const accessToken = hashParams.get("access_token");
        const refreshToken = hashParams.get("refresh_token");
        const hashType = hashParams.get("type");

        if (accessToken && refreshToken) {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        }

        const { data } = await supabase.auth.getSession();
        if (!active) return;

        if (data.session) {
          if (hashType === "recovery") {
            router.replace("/auth/reset");
          } else {
            router.replace("/account");
          }
          router.refresh();
          return;
        }
        router.replace("/auth?error=confirmation_failed");
      } catch {
        if (active) router.replace("/auth?error=confirmation_failed");
      }
    }

    void finalize();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#6B6B6B]">
      <Loader2 className="h-4 w-4 animate-spin text-[#1F4FD8]" aria-hidden="true" />
      <span>{t("verifyingLink")}</span>
    </div>
  );
}
