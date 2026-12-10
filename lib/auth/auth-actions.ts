import { createClient } from "@/lib/supabase/client";
import type { AuthMode } from "@/components/auth/auth-mode-tabs";

export type AuthSubmitOutcome =
  | { kind: "signed_in" }
  | { kind: "confirm_email" }
  | { kind: "reset_sent" }
  | {
      kind: "error";
      code:
        | "passwordTooShort"
        | "passwordMismatch"
        | "emailNotConfirmed"
        | "invalidCredentials"
        | "emailAlreadyExists"
        | "signUpError"
        | "resetError"
        | "rateLimitError"
        | "genericError";
    };

/** Executes Supabase browser Sign In, Sign Up, or Password Reset and returns a typed outcome. */
export async function submitAuthAction(params: {
  mode: AuthMode;
  email: string;
  password: string;
  confirmPassword: string;
  locale: "en" | "de";
  origin: string;
}): Promise<AuthSubmitOutcome> {
  const { mode, email, password, confirmPassword, locale, origin } = params;

  if (mode === "signup") {
    if (password.length < 8) return { kind: "error", code: "passwordTooShort" };
    if (password !== confirmPassword) return { kind: "error", code: "passwordMismatch" };
  }

  try {
    const supabase = createClient();
    const callbackUrl = `${origin}/auth/callback?locale=${locale}`;

    if (mode === "signin") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        return {
          kind: "error",
          code: error.message.toLowerCase().includes("confirm")
            ? "emailNotConfirmed"
            : "invalidCredentials",
        };
      }
      return { kind: "signed_in" };
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callbackUrl },
      });
      if (error) {
        const msg = error.message.toLowerCase();
        return {
          kind: "error",
          code:
            msg.includes("rate limit") || error.status === 429
              ? "rateLimitError"
              : msg.includes("already")
                ? "emailAlreadyExists"
                : "signUpError",
        };
      }
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return { kind: "error", code: "emailAlreadyExists" };
      }
      return data.session ? { kind: "signed_in" } : { kind: "confirm_email" };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/${locale}/auth/reset`,
    });
    if (error) {
      const msg = error.message.toLowerCase();
      return {
        kind: "error",
        code:
          msg.includes("rate limit") || error.status === 429
            ? "rateLimitError"
            : "resetError",
      };
    }
    return { kind: "reset_sent" };
  } catch {
    return { kind: "error", code: "genericError" };
  }
}
