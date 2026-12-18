self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL("/", self.location.origin);
  url.hash = event.notification.data?.route || "formularios";
  event.waitUntil(
    (async () => {
      const tabs = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const app = tabs.find((tab) => new URL(tab.url).origin === url.origin);
      if (!app) return self.clients.openWindow(url.href);
      await app.focus();
      app.postMessage({ route: url.hash });
    })(),
  );
});
