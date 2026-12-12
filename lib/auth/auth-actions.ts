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
        | "weakPassword"
        | "genericError";
    };

type ErrorCode = Extract<AuthSubmitOutcome, { kind: "error" }>["code"];

/** Maps Supabase auth errors by their stable `code`, not by message text. */
export function mapAuthError(
  mode: AuthMode,
  error: { code?: string; status?: number },
): ErrorCode {
  if (error.status === 429 || error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") {
    return "rateLimitError";
  }
  if (mode === "signin") {
    if (error.code === "email_not_confirmed") return "emailNotConfirmed";
    if (error.code === "invalid_credentials") return "invalidCredentials";
    return "genericError";
  }
  if (mode === "signup") {
    if (error.code === "user_already_exists" || error.code === "email_exists") return "emailAlreadyExists";
    if (error.code === "weak_password") return "weakPassword";
    return "signUpError";
  }
  return "resetError";
}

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
      if (error) return { kind: "error", code: mapAuthError(mode, error) };
      return { kind: "signed_in" };
    }

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: callbackUrl },
      });
      if (error) return { kind: "error", code: mapAuthError(mode, error) };
      // With email confirmation on, Supabase answers an existing email with a user that has
      // no identities. Telling the user reveals that the address is registered: a deliberate
      // UX trade-off for this app.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return { kind: "error", code: "emailAlreadyExists" };
      }
      return data.session ? { kind: "signed_in" } : { kind: "confirm_email" };
    }

    // Goes through /auth/callback (already in the Supabase redirect allow-list), which
    // verifies the link server-side and then opens the new-password form.
    const resetUrl = new URL(callbackUrl);
    resetUrl.searchParams.set("next", `/${locale}/auth/reset`);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: resetUrl.toString(),
    });
    if (error) return { kind: "error", code: mapAuthError(mode, error) };
    return { kind: "reset_sent" };
  } catch {
    return { kind: "error", code: "genericError" };
  }
}
