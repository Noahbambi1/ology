import { registerSW } from 'virtual:pwa-register';

/**
 * Automatic updates for the installed web app. The service worker checks for a new build
 * when the app opens, when it comes back to the foreground, and every half hour while it
 * stays open. A new build activates by itself; the page reloads only when the player is
 * not in the middle of a puzzle (`canReload`), otherwise on the next launch.
 */
export function startUpdates(canReload: () => boolean): void {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  const update = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (canReload()) void update(true);
    },
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      const check = () => { void reg.update(); };
      setInterval(check, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
    },
  });
}
