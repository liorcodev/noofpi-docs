---
title: Comparison with Nuxt
description: What noofpi keeps from Nuxt, and what it adds: a typed doofpi backend, sessions, loaders and security built in.
---

# Comparison with Nuxt

noofpi is inspired by [Nuxt](https://nuxt.com), so the folders, file-based routes, auto-imports and
most composables are the ones you know. What differs is the core: your pages and your
[doofpi](https://www.npmjs.com/package/doofpi) API run as one typed `(Request) => Response`
function, and the things Nuxt leaves to modules ship in the box.

## At a Glance

| Need                 | Nuxt                                    | noofpi                                                          |
| -------------------- | --------------------------------------- | --------------------------------------------------------------- |
| Config               | `nuxt.config.ts`                        | `noofpi.config.ts` with `defineNoofpiConfig`                    |
| Runtime config       | `runtimeConfig`, `useRuntimeConfig`     | `envConfig`, `useEnvConfig`, see [Environment Config](/docs/core-concepts/env-config) |
| Server layer         | Nitro (`server/api`, `server/routes`)   | `server/doofpi.ts`, a doofpi instance                           |
| Server middleware    | `server/middleware`                     | `server/middleware` with `defineServerMiddleware`               |
| Route middleware     | `defineNuxtRouteMiddleware`             | `defineRouteMiddleware`                                         |
| Layout and middleware | `definePageMeta`                       | `useLayout("name")` and `useMiddleware("name")`                 |
| Page data            | `useFetch`, `useAsyncData`              | `useDoofpiFetch`, `useAsyncData`, and [route loaders](/docs/doofpi/data-fetching#route-loaders) |
| Components           | `<NuxtLayout>`, `<NuxtPage>`, `<NuxtLink>`, `<NuxtImg>` | `<NoofpiLayout>`, `<NoofpiPage>`, `<NoofpiLink>`, `<NoofpiImage>` |
| Navigation and errors | `navigateTo`, `createError`, `showError`, `clearError`, `useError` | the same names                       |
| State and head       | `useState`, `useCookie`, `useHead`, `useSeoMeta` | the same names                                         |
| Request              | `useRequestURL`, `useRequestHeaders`    | the same names, see [Request](/docs/core-concepts/request)      |
| Loading bar          | `useLoadingIndicator`, `<NuxtLoadingIndicator>` | [`useLoadingIndicator`](/docs/core-concepts/loading-indicator) with your own bar or `NLoadingIndicator` of noofpi-ui |
| Plugins              | `defineNuxtPlugin`                      | `defineNoofpiPlugin`, see [Plugins](/docs/guides/plugins)       |
| Deploy targets       | Nitro presets                           | `build.preset`, see [Presets](/docs/deployment/presets)         |
| Static generation    | `nuxt generate`                         | `noofpi generate`, see [Prerendering](/docs/guides/prerendering) |
| Auth sessions        | `nuxt-auth-utils` module                | built in, see [Sessions](/docs/guides/sessions)                 |
| Images and fonts     | `@nuxt/image`, `@nuxt/fonts`            | built in, see [Images](/docs/guides/images) and [Fonts](/docs/guides/fonts) |
| i18n                 | `@nuxtjs/i18n`                          | built in, typed, see [i18n](/docs/guides/i18n)                  |
| Sitemap and robots   | `@nuxtjs/sitemap`, `@nuxtjs/robots`     | the `seo` option, see [SEO](/docs/guides/seo)                   |
| Devtools             | Nuxt Devtools                           | the [devtools overlay](/docs/guides/devtools)                   |

noofpi has no module system: extend the build with `vite.plugins` and the app with
[plugins](/docs/guides/plugins).

## What noofpi Adds

### One fetch function, the whole app

Pages, the typed API, the proxy, server middleware, cookies and security all run inside a single
web-standard handler. Presets only wrap it, so there is no server framework or runtime shim between
your code and the platform.

- **One Worker:** `cloudflare-worker` bundles SSR, the API and your dependencies into one Worker
- **Bindings everywhere:** the platform `env` reaches your doofpi endpoints and server middleware
- **Seven presets:** `node`, `bun`, `docker-node`, `docker-bun`, `cloudflare-worker`,
  `cloudflare-pages` and `github-pages`

### Typed end to end from one `routes` export

`useDoofpi()` and `useDoofpiFetch()` are typed by your `routes`, with Zod validation on the server.
The same source types the rest of the app:

- **Forms:** `useDoofpiForm` reuses the endpoint's Zod schema and maps server errors to fields
- **Navigation:** `navigateTo("/users/:id", { params })` is checked against your pages
- **i18n:** message keys and `{placeholders}` come from your default locale
- **Cookies:** typed values through codecs, on the server and in the app
- **Endpoint rules:** the keys of [`doofpi.rules`](/docs/guides/security#per-endpoint-rules) are
  checked against your endpoints

Types are generated by `dev`, `build` or `noofpi prepare`. There is no schema file to keep in sync.
See [Typed Routes](/docs/doofpi/typed-routes).

### A backend-for-frontend, built in

Putting a Vue app in front of an existing doofpi API takes no hand-written proxy routes. Four fetch
modes decide who reaches the API, and they can differ per route.

- **`pfetch`:** the browser calls your noofpi server, which forwards to the API and keeps cookies
- **`sfetch`:** only the server calls the API, the browser is blocked from it
- **`dfetch`:** the browser calls the API directly
- **`lfetch`:** an in-process call to your own `server/doofpi.ts`, no HTTP

The API origin is only sent to the browser with `dfetch`. See [Fetch Modes](/docs/doofpi/fetch-modes).

### Sessions and route guards

Encrypted or signed cookie sessions are part of the framework. `server/proxy.ts` adds the token to
calls to the remote API, so it never reaches the browser.

- **Expose:** `session.expose` lists the dot paths `useSession()` may see, the rest stays on the
  server
- **Guards:** `sessionGuard()` protects pages, the API and the proxy on the server. `routeGuard()`
  does the same for client-side navigation
- **Sign-out on 401:** `session.clearOn` ends the session when your API rejects the token, and can
  redirect
- **Rotation:** move the old secret to `NOOFPI_SESSION_SECRET_PREVIOUS` and old cookies keep working

See [Sessions](/docs/guides/sessions).

### Route loaders with prefetch

`definePage({ loader })` runs before a page renders and its result is typed through
`useLoaderData`. On the first load it runs on the server and the browser hydrates without running it
again. Hovering, focusing or touching a link prefetches the page and its loader, with `data-no-prefetch`
to opt out. See [Data Fetching](/docs/doofpi/data-fetching).

### Errors you can branch on

- **`safeDoofpi`:** returns `{ data }` or `{ error }` instead of throwing, the same in every fetch mode,
  with `onSuccess` / `onError` / `finally` callbacks and `retry` / `timeout`
- **`useDoofpiAction`:** a user-started call with `pending`, `data` and `error`, and `invalidate` to
  fetch the data it changed again
- **`defineAuth`:** `useAuth()` with `user`, `signIn` and `signOut` over your own endpoints
- **`noofpi/test`:** a mock doofpi client and `withNoofpi()` to test composables without a server
- **`classifyError`:** tells `client`, `network` and `unknown` failures apart
- **`toDoofpiError`:** turns what another API threw into the `DoofpiError` your endpoint answers
  with, with per-status messages
- **Safe server messages:** only `createError()` and API error messages reach the HTML, anything else
  becomes `Internal Server Error`

### Secure by default

Security runs in the server handler itself, so it covers every page and API call without
configuration, and each option can be overridden per route with `routeRules`.

- **CSRF:** cross-site writes to the API and proxy get a `403`
- **Body limit:** oversized requests get a `413`, counting streamed bytes
- **Headers:** `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and, over https,
  `Strict-Transport-Security`
- **Hosts and CSP:** opt in to `allowedHosts` and a per-request CSP nonce

See [Security](/docs/guides/security).

### Rendering and delivery controls in `routeRules`

- **Streaming:** `streaming: true` or `stream` per route sends the shell before data is ready, see
  [Streaming SSR](/docs/guides/streaming)
- **Cache:** per-route `cache` with `swr`, plus `headers`, `redirect` and `cors`, see
  [Caching & Headers](/docs/guides/caching-and-headers)
- **Prerender:** write real HTML for static hosts, with `_headers` and `_redirects` for Cloudflare
  Pages

### Everything in one package

Fonts, images, i18n, cookies, forms, sessions, security, SEO files and Tailwind CSS v4 ship in one
package and one config file, so there are no modules to pick and no compatibility matrix. A fresh
project with `noofpi`, `vue`, `doofpi` and `zod` installs about **93 packages** with Bun, against
about **450** for `nuxt`, `vue` and `vue-router`. Tailwind and sharp are optional peers you add when
you use them.

### Devtools for the full request path

The dev overlay lists every doofpi request, from the server render and from the browser, with fetch
mode, transport, status and timing. It also shows the matched route, the middleware chain, what the
server transferred to the browser and CSP violations. Server, Vue and browser errors are collected in
one tab. See [Devtools](/docs/guides/devtools).

## Choose noofpi When

- you build with **doofpi** and want a Vue app that serves, types and deploys it together with your
  pages
- you run a **doofpi API** elsewhere and want a frontend with a built-in backend-for-frontend,
  sessions included
- you want the API, forms, navigation and translations to stay in sync through **types**
- you like **Nuxt's conventions** on a lighter core with security, sessions, images and i18n included

::Callout{type="tip" title="Migrating a Nuxt app"}
Folders and most composable names carry over. Move `server/api` handlers into doofpi endpoints,
replace `definePageMeta` with `useLayout` and `useMiddleware`, replace `useFetch` with
`useDoofpiFetch`, and swap auth modules for [Sessions](/docs/guides/sessions).
::
