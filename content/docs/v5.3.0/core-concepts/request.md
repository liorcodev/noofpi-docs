---
title: Request
description: Read the incoming request during server rendering with useRequestURL, useRequestHeaders and useRequest.
---

# Request

These composables give you the request while a page renders on the server. They are auto-imported.

| Composable            | On the server                                     | In the browser          |
| --------------------- | ------------------------------------------------- | ----------------------- |
| `useRequestURL()`     | the URL of the request                            | the current location    |
| `useRequestHeaders()` | the request headers, filtered                     | `{}`                    |
| `useRequest()`        | the incoming `Request`, unfiltered                | `undefined`             |

Call them inside `setup()` or `app.runWithContext()`.

The browser does not have the server's answer, so keep what you render in `useState`. It is embedded
in the HTML and the browser hydrates from it.

```vue
<script setup lang="ts">
const userAgent = useState("user-agent", () => useRequestHeaders("user-agent"));
</script>
```

## useRequestURL

Returns a `URL`.

```ts
const url = useRequestURL();
url.origin; // "https://example.com"
```

## useRequestHeaders

```ts
const headers = useRequestHeaders(); // all the headers it may return
const language = useRequestHeaders("accept-language"); // one of them, or `undefined`
```

`cookie` and `authorization` are hidden by default. Choose what it returns with
[`security.requestHeaders`](/docs/guides/security#request-headers).

## useRequest

```ts
const request = useRequest(); // `Request | undefined`
const authorization = request?.headers.get("authorization");
```

Nothing is filtered. This is the way to read `cookie` or `authorization` on purpose.

::Callout{type="warning" title="Do not leak secrets"}
Do not put a cookie or a token in `useState` or `useAsyncData`: both reach the browser.
::

## Cached Pages

A page with [`cache`](/docs/guides/caching-and-headers#cache) is shared between visitors. List every
request header it renders in `cache.vary`.
