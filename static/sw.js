self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate" || new URL(event.request.url).pathname !== "/") return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>DUDE&#39;S DSA offline</title><main style="font:18px system-ui;padding:2rem"><h1>DUDE&#39;S DSA is offline</h1><p>Reconnect to your private network and check that the host computer is awake.</p><a href="/">Try again</a></main></html>',
    {headers: {"Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store"}}
  )));
});
