/**
 * GameGear Cloudflare Worker.
 * Serves the Angular SPA from static assets and proxies /api/* to Render.
 * Set BACKEND_URL in the Worker environment to the Render service origin,
 * e.g. https://gamegear-api-<suffix>.onrender.com (no trailing slash needed).
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      if (!env.BACKEND_URL) {
        return new Response("GameGear API is not configured yet.", {
          status: 503,
          headers: { "content-type": "text/plain; charset=utf-8" },
        });
      }

      let backend;
      try {
        backend = new URL(env.BACKEND_URL);
      } catch {
        return new Response("Invalid BACKEND_URL Worker setting.", { status: 500 });
      }

      if (backend.protocol !== "https:") {
        return new Response("BACKEND_URL must use HTTPS.", { status: 500 });
      }

      const target = new URL(url.pathname + url.search, backend);
      const initial = new Request(target, request);
      const headers = new Headers(initial.headers);

      // The browser talks to this Worker on the same origin. Remove Origin
      // before forwarding so the backend's existing CORS allowlist does not
      // reject a request that is now being proxied server-to-server.
      headers.delete("Origin");
      headers.delete("Access-Control-Request-Method");
      headers.delete("Access-Control-Request-Headers");

      return fetch(new Request(initial, { headers }));
    }

    return env.ASSETS.fetch(request);
  },
};
