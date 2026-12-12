"use client";

import { useEffect } from "react";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";

/**
 * Handles implicit-flow links that land on /auth with #access_token=... in the URL.
 * The Supabase browser client consumes the hash on load; once the session is verified
 * with the Auth server, the user is sent to /account. Without a hash it does nothing,
 * because the server page already redirects users with a valid session.
 */
export function AuthHashBridge() {
  const router = useRouter();

  useEffect(() => {
    if (!window.location.hash.includes("access_token=")) return;

    let active = true;
    try {
      const supabase = createClient();
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        // The hash may be consumed before this subscribes, which arrives as INITIAL_SESSION.
        if (!session || (event !== "SIGNED_IN" && event !== "INITIAL_SESSION")) return;
        // getUser asks the Auth server, so a stale or forged local session never redirects.
        void supabase.auth.getUser().then(({ data }) => {
          if (active && data.user) {
            router.replace("/account");
            router.refresh();
          }
        });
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
