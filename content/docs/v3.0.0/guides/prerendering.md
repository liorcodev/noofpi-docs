---
title: Prerendering
description: Write pages as real HTML files with noofpi generate, for static hosts such as GitHub Pages and Cloudflare Pages.
---

# Prerendering

`noofpi generate` renders pages with the server renderer and writes them as HTML files, so a static
host serves real, SEO-friendly markup instead of an empty client-only shell.

```bash
noofpi generate                           # github-pages (or build.preset when it is static)
noofpi generate --preset cloudflare-pages
```

The result is `.output/public`: the client build, one `<route>/index.html` per prerendered page
(`/about` becomes `about/index.html`) and a `404.html` shell that lets the client router handle every
other path. Pages hydrate in the browser like server-rendered ones, so navigation stays client-side.
No server is left in `.output/`.

## Choosing pages

Mark pages with the `prerender` route rule:

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  routeRules: {
    "/": { prerender: true },
    "/about": { prerender: true },
    "/blog/*": { prerender: true },
  },
  // Dynamic pages that nothing links to
  prerender: { routes: ["/users/42"] },
});
```

- Pages marked with `prerender: true` and the URLs in `prerender.routes` are written.
- Pages that prerendered pages link to (`<a href="/blog/hello">`) are followed when they are marked,
  so `"/blog/*": { prerender: true }` writes every post the blog index links to. Set
  `prerender.crawlLinks: false` to turn that off.
- When nothing is marked, every static page (without params) is prerendered, and so are the pages
  they link to. `prerender: false` leaves one out.
- Pages with `ssr: false` are client-only and never prerendered. `prerender: true` on one is an error.

A page you named that fails (an error, a redirect, a `404`) stops the build. A page found by a link,
or prerendered by default, is skipped and listed at the end.

## Presets

| Preset             | What `generate` adds                                                                         |
| ------------------ | -------------------------------------------------------------------------------------------- |
| `github-pages`     | `.nojekyll`. GitHub Pages cannot set headers or redirects: those rules are skipped and listed |
| `cloudflare-pages` | `_headers` (security headers, and the `headers` and `cache` rules) and `_redirects` (the `redirect` rules). No `_worker.js` |

`noofpi build --preset github-pages` also generates when the project marks pages.
`noofpi build` with `cloudflare-pages` is unchanged: a Worker that renders on request.

## What static hosting means for your app

- There is no server, so `doofpi.fetch` must be `dfetch` (a local `server/doofpi.ts` cannot be served),
  and `pfetch` / `sfetch` are not allowed.
- Pages are rendered once, at build time, for everybody: no sessions (a guard sees an empty session),
  no per-request CSP nonces, no streaming, no server cache.
- `seo.siteUrl` is the origin pages are rendered for. Without it, and without `security.allowedHosts`,
  it is `http://localhost`.
- For a project site (`user.github.io/<repo>/`) set `vite.base` to `/<repo>/`.

Try the result locally with any static server, for example `bunx serve .output/public`.
