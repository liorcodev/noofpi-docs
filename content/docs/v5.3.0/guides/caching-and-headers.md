---
title: Caching, Headers and Redirects
description: Per-route cache (stale-while-revalidate), response headers, redirects and CORS with routeRules.
---

# Caching, Headers and Redirects

These `routeRules` options work on every server preset. Patterns are written like the other rules
(`/about`, `/users/*`, `/admin/**`, the most specific wins). They are server-only and never sent to
the browser.

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  routeRules: {
    "/blog/**": { cache: { maxAge: 60, swr: 600 } },
    "/docs/**": { headers: { "X-Robots-Tag": "noindex" } },
    "/old-about": { redirect: "/about" },
    "/legacy/**": { redirect: { to: "/articles/**", status: 301 } },
    "/api/**": { cors: { origin: ["https://app.example.com"], credentials: true } },
  },
});
```

To set `headers` or `cors` on a single doofpi endpoint, use
[`doofpi.rules`](/docs/guides/security#per-endpoint-rules).

## cache

Rendered pages are kept in the server's memory and `Cache-Control` is sent, so a CDN or the browser
can cache them too.

| Option   | Default  | Description                                                                                  |
| -------- | -------- | -------------------------------------------------------------------------------------------- |
| `maxAge` | required | Seconds a page is fresh: served from the cache without rendering                             |
| `swr`    | `0`      | Seconds after `maxAge` during which the stale page is served at once while a new one renders |
| `vary`   | `[]`     | Request headers that make separate entries (`["accept-language"]`)                           |
| `server` | `true`   | `false` only sends `Cache-Control` (for a CDN) and renders every request                     |

The response has `Cache-Control: public, max-age=60, stale-while-revalidate=600` and an
`X-Noofpi-Cache` header: `HIT`, `STALE` (served stale, refreshing), `MISS` or `BYPASS`. Concurrent
requests for the same page share one render. On Cloudflare the background refresh is kept alive with
`ctx.waitUntil`. The cache is per server process; use `cache: false` on a more specific rule to turn
it off.

A separate copy is kept per origin, so a page that renders the request's origin is never served to
another domain. Request headers a cached page renders, for example with
[`useRequestHeaders()`](/docs/core-concepts/request), still need to be listed in `vary`.

A cached page is shared between visitors, so it is never stored (`BYPASS`, `Cache-Control: private,
no-store`) when it sets a cookie, is not a `200`, or is requested with a [session](/docs/guides/sessions).
Pages with a CSP nonce are not cached (a nonce is per response). If a page depends on a cookie, list
it in `vary: ["cookie"]` or do not cache it. A page with `cache` is rendered whole, not streamed.

## headers

`headers` sets response headers on everything the noofpi server answers for matching paths: pages,
the doofpi API, the proxy and redirects. They override what the response had, including the
`security.headers` defaults. Rules that match the same path are merged, the most specific winning per
header. Files served from `public/` by the node and bun servers are not covered.

## redirect

`redirect: "/new"` or `{ to, status }` answers with a redirect before middleware, the API or a page
runs. `status` is `301`, `302`, `303`, `307` (default, the method is kept) or `308`. The query string
is kept when the target has none. `to` is a path or an absolute `http(s)` URL.

`"/blog/**": { redirect: "/articles/**" }` keeps the rest of the path: `/blog/2026/hi` goes to
`/articles/2026/hi`. The pattern must end in `/**` and have no other `*`.

## cors

`cors: true` allows any origin. Options:

| Option          | Default                               | Description                                                  |
| --------------- | ------------------------------------- | ------------------------------------------------------------ |
| `origin`        | `"*"`                                 | `"*"` or a list of origins. Others get no CORS headers       |
| `methods`       | `GET, HEAD, PUT, PATCH, POST, DELETE` | Methods allowed in a cross-origin request                    |
| `allowHeaders`  | what the preflight asks for           | Request headers allowed                                      |
| `exposeHeaders` | none                                  | Response headers scripts may read                            |
| `credentials`   | `false`                               | Allow cookies. The request's origin is echoed instead of `*` |
| `maxAge`        | `86400`                               | Seconds a browser may cache the preflight                    |

Preflights (`OPTIONS` with `Access-Control-Request-Method`) are answered with a `204` before middleware
runs. CORS does not relax the CSRF check of the API: add the origin to `security.csrf.allowedOrigins`
to let it write.

On static hosts only `headers`, `cache` and `redirect` can be expressed, and only for
`cloudflare-pages` (see [Prerendering](/docs/guides/prerendering)).
