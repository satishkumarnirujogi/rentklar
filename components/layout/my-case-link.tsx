"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";

/** Header navigation showing My case + Sign out when logged in, or Sign in when logged out. */
export function MyCaseLink() {
  const t = useTranslations("header");
  const router = useRouter();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    try {
      const supabase = createClient();
      void supabase.auth.getSession().then(({ data }) => {
        if (active) setSignedIn(Boolean(data.session));
      });
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) setSignedIn(Boolean(session));
      });
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch {
      return undefined;
    }
  }, []);

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSignedIn(false);
    router.push("/");
    router.refresh();
  }

  if (!signedIn) {
    return (
      <Link
        href="/auth"
        className="text-sm font-medium text-[#1F4FD8] hover:underline"
      >
        {t("signIn")}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Link
        href="/case"
        className="text-sm font-medium text-[#1F4FD8] hover:underline"
      >
        {t("myCase")}
      </Link>
      <button
        type="button"
        onClick={() => void handleSignOut()}
        className="text-sm font-medium text-[#6B6B6B] hover:text-[#1A1A1A] cursor-pointer"
      >
        {t("signOut")}
      </button>
    </div>
  );
}
