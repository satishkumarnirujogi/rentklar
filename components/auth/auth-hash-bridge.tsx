"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Handles implicit-flow hash fragments (#access_token=...) or active sessions
 * on the /auth page and redirects confirmed users straight to /account.
 */
export function AuthHashBridge() {
  const router = useRouter();

  useEffect(() => {
    let active = true;
    try {
      const supabase = createClient();

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (!active) return;
        if (session && (event === "SIGNED_IN" || event === "INITIAL_SESSION")) {
          router.replace("/account");
          router.refresh();
        }
      });

      void supabase.auth.getSession().then(({ data }) => {
        if (active && data.session) {
          router.replace("/account");
          router.refresh();
        }
      });

      return () => {
        active = false;
        subscription.unsubscribe();
      };
    } catch {
      return undefined;
    }
  }, [router]);

  return null;
}
