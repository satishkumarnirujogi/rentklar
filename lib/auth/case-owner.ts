import "server-only";
import type { User } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export class UnauthorizedCaseError extends Error {
  constructor() {
    super("Unauthorized case access");
  }
}

/** Returns the currently authenticated Supabase user, or null for guests. */
export async function getAuthenticatedUser(): Promise<User | null> {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user ?? null;
  } catch {
    return null;
  }
}

/** Verifies the caller is authenticated and owns the specified saved check/case. */
export async function requireCaseOwner(caseId: string): Promise<User> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new UnauthorizedCaseError();
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("checks")
    .select("user_id")
    .eq("id", caseId)
    .maybeSingle();

  if (!data || data.user_id !== user.id) {
    throw new UnauthorizedCaseError();
  }

  return user;
}
