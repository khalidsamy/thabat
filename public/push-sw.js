/*
 * Tapping a reminder should land on the dashboard, not on a dismissed bubble.
 *
 * This file is pulled into the generated Workbox service worker (see
 * `workbox.importScripts` in vite.config.js). It only handles the click: the
 * app itself decides when a notification is shown.
 */
self.addEventListener('notificationclick', (event) => {
  const url = event.notification?.data?.url || '/dashboard';
  event.notification?.close();
  event.waitUntil(
    (async () => {
      const target = new URL(url, self.location.origin).href;
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin)) {
          await client.focus();
          if ('navigate' in client) {
            try {
              await client.navigate(target);
            } catch {
              /* focusing the tab is enough */
            }
          }
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
