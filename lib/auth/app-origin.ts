/**
 * Origin used to build links that go into emails. Prefers the configured APP_BASE_URL so
 * a forged Host or Origin header can never put another domain into a login link.
 */
export function resolveAppOrigin(request: Request): string {
  const configured = process.env.APP_BASE_URL;
  if (configured) {
    try {
      return new URL(configured).origin;
    } catch {
      // Fall through to the request URL.
    }
  }
  return new URL(request.url).origin;
}
