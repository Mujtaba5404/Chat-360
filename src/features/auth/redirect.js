/**
 * Where to go after signing in, from `?redirect=`. Only paths inside this app count,
 * so a crafted link can't send someone to another site.
 */
export const safeRedirect = (value) =>
  value && /^\/(?![/\\])/.test(value) ? value : null;

/** The login page, coming back to `redirect` afterwards. */
export const loginPath = (redirect) =>
  redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login";
