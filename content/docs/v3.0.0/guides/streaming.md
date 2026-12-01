---
title: Streaming SSR
description: Send the page while data is still loading, with the stream option.
---

# Streaming SSR

By default the server renders the whole page, then sends it. With streaming it sends the HTML shell
as soon as the route is resolved and the page markup while `useAsyncData` is still fetching, so the
browser starts loading CSS and JavaScript (and shows the parts of the page that are ready) earlier.

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  streaming: true, // every page, or per route:
  routeRules: { "/dashboard/**": { stream: true }, "/about": { stream: false } },
});
```

`routeRules[...].stream` overrides the global `streaming`. Nothing changes in your components.

## How it works

1. Middleware, redirects and route loaders run first, so the status code is known.
2. The shell up to the app's markup is sent at once, with the head known at that point (config
   defaults, `i18n`).
3. The markup streams out. A component with data to fetch holds back what follows it until its
   `useAsyncData` is done.
4. The rest of the document follows, with the payload: `useAsyncData` results, `useState` values
   and errors. The browser hydrates from it like with a normal page.

## Things to know

- **Head.** `useHead()` calls made by components cannot be in the first bytes. The browser applies
  them right after hydration. Crawlers and link previewers (recognised by their `User-Agent`) do not
  run scripts, so they get the complete page at once, as before.
- **Errors.** A failure before the first bytes renders `app/error.vue` with its status, like without
  streaming. After that the status is sent already: the error is reported on the server and the
  browser shows the error page.
- **Not streamed:** pages with a `cache` rule, `HEAD` requests, prerendered pages and pages with
  `ssr: false`.
- Behind nginx, `X-Accel-Buffering: no` is sent so the proxy does not buffer the response.
