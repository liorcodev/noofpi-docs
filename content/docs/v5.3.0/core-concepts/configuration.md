---
title: Configuration
description: Every noofpi.config.ts option, with defaults.
---

# Configuration

Configure noofpi in `noofpi.config.ts` at the project root with `defineNoofpiConfig`.

```ts [noofpi.config.ts]
import { defineNoofpiConfig } from "noofpi";

export default defineNoofpiConfig({
  ssr: true,
  routeRules: { "/admin/**": { ssr: false } },
  head: { title: "%s | My site" },
  tailwind: true,
  autoImports: true,
  css: [],
  fonts: { families: [] },
  images: { formats: ["avif", "webp"], widths: [640, 1024, 1920], quality: 75 },
  security: { csp: { directives: { "script-src": ["'self'", "'nonce'"] } } },
  i18n: { locales: ["en", "he"], defaultLocale: "en" },
  seo: { siteUrl: "https://example.com", exclude: ["/admin/**"] },
  envConfig: { apiKey: "", public: { gaId: "" } },
  doofpi: {
    fetch: "lfetch",
    url: "https://api.example.com",
    root: "/doofpi",
    rules: {},
  },
  devServer: { port: 3000, host: "localhost" },
  build: { preset: "node", docker: { image: "node:22-alpine", healthcheck: "/" } },
  devtools: true,
  vite: {},
});
```

## Options

| Option                     | Default                  | Description                                                                              |
| -------------------------- | ------------------------ | ---------------------------------------------------------------------------------------- |
| `ssr`                      | `true`                   | Render pages on the server. `false` ships a client-only SPA                               |
| `streaming`                | `false`                  | Stream server-rendered pages, see [Streaming SSR](/docs/guides/streaming)                |
| `routeRules`               | `{}`                     | Per-route overrides (`ssr`, `fetch`, `security`, `prerender`, `stream`, `cache`, `headers`, `redirect`, `cors`, `layout`), see [Rendering](/docs/core-concepts/rendering) and [Caching & Headers](/docs/guides/caching-and-headers) |
| `prerender`                | `{}`                     | Extra `routes` and `crawlLinks` for `noofpi generate`, see [Prerendering](/docs/guides/prerendering) |
| `session`                  | off                      | Encrypted or signed cookie sessions, see [Sessions](/docs/guides/sessions)               |
| `head`                     | `{}`                     | Default `<head>` of every page, see [Head](/docs/core-concepts/head)                     |
| `tailwind`                 | `false`                  | Built-in Tailwind CSS v4. Creates the CSS entry if you have none. Needs `tailwindcss` and `@tailwindcss/vite` installed |
| `autoImports`              | `true`                   | Nuxt-style auto-imports, see [Auto-imports](/docs/core-concepts/auto-imports)            |
| `css`                      | `app/assets/main.css`    | CSS files relative to the project root. Default applies when the file exists             |
| `fonts`                    | none                     | Google and local fonts, see [Fonts](/docs/guides/fonts)                                  |
| `images`                   | see example above        | Image pipeline, see [Images](/docs/guides/images). Needs `sharp` installed               |
| `security`                 | on by default            | CSP, headers, CSRF, body limit, allowed hosts, request headers, see [Security](/docs/guides/security) |
| `i18n`                     | off                      | Typed messages and locale detection, see [i18n](/docs/guides/i18n)                       |
| `seo`                      | `robots.txt` only        | `sitemap.xml` and `robots.txt` generated at build time, see [SEO](/docs/guides/seo)      |
| `envConfig`                | `{}`                     | Values read at request time with `useEnvConfig()`, see [Environment Config](/docs/core-concepts/env-config) |
| `doofpi.fetch`             | `lfetch`                 | `dfetch`, `pfetch`, `lfetch` or `sfetch`, see [Fetch Modes](/docs/doofpi/fetch-modes)    |
| `doofpi.url`               | none                     | Remote API origin. Required for any mode other than `lfetch`. [`NOOFPI_DOOFPI_URL`](/docs/core-concepts/env-config#noofpi_doofpi_url) replaces it at request time |
| `doofpi.root`              | `/doofpi`                | Root path of the API. Must start with a slash and not end with one                       |
| `doofpi.rules`             | `{}`                     | `security`, `headers` and `cors` for single endpoints, see [Security](/docs/guides/security#per-endpoint-rules) |
| `devServer.port`           | `3000`                   | Dev server port                                                                          |
| `devServer.host`           | `localhost`              | Dev server host                                                                          |
| `build.preset`             | `node`                   | Deploy target, see [Presets](/docs/deployment/presets)                                   |
| `build.docker.image`       | `node:22-alpine`         | Base image of the Dockerfile of `docker-node` and `docker-bun` (`oven/bun:1` for `docker-bun`) |
| `build.docker.healthcheck` | `/`                      | Path the Dockerfile's `HEALTHCHECK` requests. `false` for none                           |
| `devtools`                 | `true`                   | Dev-only overlay, see [Devtools](/docs/guides/devtools)                                  |
| `vite`                     | `{}`                     | Extra Vite options, merged into the generated config                                     |

## Optional packages

`tailwindcss`, `@tailwindcss/vite`, `sharp` and `securegeer` are optional peer dependencies. noofpi does not
install them, so a project that skips Tailwind, images and sessions does not either. Install them when you
use the feature:

| You set                              | Install                                  |
| ------------------------------------ | ---------------------------------------- |
| `tailwind: true`                     | `tailwindcss` and `@tailwindcss/vite`    |
| `?image` imports (`<NoofpiImage>`)   | `sharp`                                  |
| `session`                            | `securegeer`                             |

A missing package is reported with the names to install.

::InstallTabs{package="tailwindcss @tailwindcss/vite"}
::

## Validation

noofpi checks the config at startup and fails with a clear message when:

- `doofpi.fetch` is not one of the four modes
- `sfetch` is used with `ssr: false`
- `doofpi.url` is missing while a mode other than `lfetch` is used, by default or in a route rule
- `doofpi.url` is not an absolute http or https URL
- `doofpi.root` does not start with a slash or ends with one
- a `doofpi.rules` key is not an endpoint path, a rule has another option than `security`, `headers` and `cors`, or `routeRules` has an entry for the same path
- an `envConfig` value is not a string, or its key is invalid, see [Environment Config](/docs/core-concepts/env-config#variable-names)
- `seo.siteUrl` is not an absolute http or https URL, `seo.sitemap` is `true` without a `siteUrl`, or an `seo.exclude` pattern does not start with `/`
- a `routeRules` option is invalid: `prerender`, `stream` or `cache` on a page that is not server-rendered, a negative `cache.maxAge`, an invalid header name, a `redirect` that is not a path or an `http(s)` URL, bad `cors` origins
- `streaming: true` with `ssr: false`, a `prerender.routes` entry that is not a URL path, or an invalid `session` option

## Public Config

Only a subset of the config reaches the browser: `ssr`, `routeRules` (only `ssr` and `fetch` of each),
`head`, `doofpi`, `envConfig.public`, whether `session` is on, and `devtools`. `doofpi.url` is only sent
when `dfetch` is used somewhere. Security options are server-only, and so are the session secret, the
other `envConfig` keys, `doofpi.rules` and the `cache`, `headers`, `redirect`, `cors`, `prerender` and
`stream` rules.
