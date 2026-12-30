'use client';

/**
 * Fires a GA4 event via window.gtag if gtag is available,
 * the current route is not /admin, and the vv_internal opt-out flag is not set.
 * Never pass personal data (names, emails, phone numbers) in params.
 */
export function trackEvent(
  name: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;

  try {
    if (localStorage.getItem('vv_internal') === '1') return;
  } catch {
    // Ignore storage access errors
  }

  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  if (typeof gtag !== 'function') return;

  try {
    gtag('event', name, params || {});
  } catch {
    // Ignore gtag dispatch errors
  }
}
