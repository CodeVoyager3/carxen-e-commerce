export const AUTH_NEXT_COOKIE = 'cx_auth_next';

/**
 * Sanitizes a post-login redirect path to prevent open redirects or login loops.
 * Only allows safe same-origin relative paths starting with "/".
 */
export function sanitizeAuthRedirect(raw?: string | null, fallback: string = '/account'): string {
  const value = (raw || '').trim();
  if (!value) return fallback;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return fallback;
  }
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/auth/')) {
    return fallback;
  }
  return value;
}

export function setAuthNextCookie(path: string): void {
  if (typeof document === 'undefined') return;
  const safe = sanitizeAuthRedirect(path, '');
  if (!safe) return;
  document.cookie = `${AUTH_NEXT_COOKIE}=${encodeURIComponent(safe)}; path=/; max-age=600; SameSite=Lax`;
}

export function readAuthNextCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${AUTH_NEXT_COOKIE}=`));
  if (!match) return null;
  try {
    const decoded = decodeURIComponent(match.slice(AUTH_NEXT_COOKIE.length + 1));
    return sanitizeAuthRedirect(decoded, '') || null;
  } catch {
    return null;
  }
}

export function clearAuthNextCookie(): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${AUTH_NEXT_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}
