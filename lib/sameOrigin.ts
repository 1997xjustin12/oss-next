/**
 * Did this POST come from one of our own pages?
 *
 * For admin Route Handlers that change something. They have no built-in CSRF
 * check (Server Actions do), and the admin cookie being SameSite=Lax already
 * keeps another site's form from posting with it; this is the second guard.
 *
 * A request without an Origin header passes: same-origin form posts from some
 * older browsers omit it, and the cookie is the guard there.
 */
export function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
