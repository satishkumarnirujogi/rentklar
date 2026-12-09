import "server-only";
import type { User } from "@supabase/supabase-js";
import { getAuthenticatedUser } from "./case-owner";

/** Returns the current user if their email is listed in ADMIN_EMAILS, otherwise null. */
export async function requireAdminUser(): Promise<User | null> {
  const user = await getAuthenticatedUser();
  const email = user?.email?.toLowerCase().trim();
  if (!user || !email) return null;

  const allowed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(email) ? user : null;
}
