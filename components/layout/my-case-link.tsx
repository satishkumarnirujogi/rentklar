"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";

/** Header link shown only when the user has an active saved-case session. */
export function MyCaseLink() {
  const t = useTranslations("header");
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

  if (!signedIn) return null;

  return (
    <Link
      href="/case"
      className="text-sm font-medium text-[#1F4FD8] hover:underline"
    >
      {t("myCase")}
    </Link>
  );
}
