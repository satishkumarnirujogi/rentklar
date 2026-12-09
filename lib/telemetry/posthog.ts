/** Safe client-side analytics stub; no-ops until NEXT_PUBLIC_POSTHOG_KEY is configured. */
export function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean>,
): void {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  if (!key || typeof window === "undefined") {
    return;
  }
  void eventName;
  void properties;
}
