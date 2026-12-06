---
title: Sessions
description: Encrypted or signed cookie sessions with getSession(), useSession() and sessionGuard().
---

# Sessions

A session is a small piece of data kept in a cookie that only the server can read or change: an
encrypted (default) or signed cookie, built on the [cookies](/docs/guides/cookies) and
[securegeer](https://www.npmjs.com/package/securegeer). It pairs well with the `sfetch` and `pfetch`
[fetch modes](/docs/doofpi/fetch-modes): noofpi sits in front of your API and keeps the token on the
server.

Install `securegeer` to use sessions; a missing package is reported with the name to install.

::InstallTabs{package="securegeer"}
::

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  session: { expose: ["session.id", "user.id"] },
});
```

```bash [.env]
# at least 32 characters, e.g. from: openssl rand -base64 32
NOOFPI_SESSION_SECRET=...
```

## Options

| Option   | Default           | Description                                                                     |
| -------- | ----------------- | ------------------------------------------------------------------------------- |
| `name`   | `noofpi_session`  | Cookie name                                                                     |
| `maxAge` | `604800` (7 days) | Lifetime in seconds, renewed each time the session is saved                     |
| `mode`   | `"encrypted"`     | `"signed"`: the browser can read the data but not change it                     |
| `expose` | `[]`              | Data keys or dot paths (`"user.id"`) the browser may see through `useSession()` |
| `cookie` | lax, `/`          | `sameSite`, `secure` (default: on over https), `domain` and `path`              |

The cookie is `HttpOnly`. Cookies are limited to 4 KB: keep the session small (an id, not a profile).

## Exposing data to the browser

Everything in the session stays on the server unless `expose` lists it. An entry is a data key
(`"user"`, the whole value) or a dot path into nested objects (`"user.id"`, only that value). The
browser gets the same nesting, without the siblings:

```ts
// session data on the server
{ session: { id: "s1", secret: "x" }, user: { id: "u1", email: "a@b.c" }, token: "t" }

// useSession().data in the browser, with expose: ["session.id", "user.id"]
{ session: { id: "s1" }, user: { id: "u1" } }
```

Prefer dot paths over exposing a whole object: fields added to `user` later stay private until you
list them. A path that does not exist is skipped, and `__proto__`, `constructor` and `prototype`
segments are ignored.

List either the parent or its children, not both: `["user", "user.id"]` exposes all of `user`, so
the child entry adds nothing.

## The secret

The secret is read at runtime, never from the config, so it stays out of the build:
`NOOFPI_SESSION_SECRET` from `process.env` or a Cloudflare binding. In production a missing secret
fails every request. In development a random one is used (sessions reset on restart) and a warning
is printed.

To rotate, set the new secret and move the old one to `NOOFPI_SESSION_SECRET_PREVIOUS` (space or
comma separated for several). Old cookies still open and are re-written with the new secret the
next time the session changes.

## On the server

`getSession(request)` from `noofpi/server` returns the session of the request you were given: a
server middleware's `request`, a doofpi endpoint's `req` or the `server/proxy.ts` hook's `request`.

```ts [server/middleware/login.ts]
import { defineServerMiddleware, getSession } from "noofpi/server";

export default defineServerMiddleware(async ({ request, url }, next) => {
  if (url.pathname !== "/api/login") return next();
  const { id } = await request.json();
  // `token` is not in session.expose, so it stays on the server
  getSession(request).update({ user: { id }, token: crypto.randomUUID() });
  return Response.json({ ok: true });
});
```

| Member          | Description                               |
| --------------- | ----------------------------------------- |
| `data`          | The data. Assign to it or call `update()` |
| `update(patch)` | Merge `patch` into the data               |
| `clear()`       | End the session and remove the cookie     |
| `isEmpty`       | `true` while there is no data             |

Changes are saved with the response. Server middleware also gets `session` in its context, and the
`server/proxy.ts` hook can use it to add a token to calls to the remote API (the session cookie itself
is never forwarded):

```ts [server/proxy.ts]
import type { ProxyHook } from "noofpi/server";

export default (({ headers, session }) => {
  if (session?.data.token) headers.set("Authorization", `Bearer ${session.data.token}`);
}) satisfies ProxyHook;
```

## Guarding routes

`sessionGuard()` is a ready-made server middleware. It runs around every request, so it protects
pages, the doofpi API and the proxy.

```ts [server/middleware/00-guard.ts]
import { sessionGuard } from "noofpi/server";

export default sessionGuard({
  match: ["/account/**", "/api/me"],
  exclude: ["/account/help"],
  redirect: "/login",
});
```

| Option          | Description                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `match`         | Patterns (like `routeRules`) the guard protects. Default: every path                             |
| `exclude`       | Patterns left open                                                                               |
| `allow`         | `(session) => boolean`. Default: the session has data                                            |
| `redirect`      | Browsers asking for a page go here with `?redirect=<page>`. Others, and without it, get a `401` |
| `redirectParam` | Name of that query parameter. Default `redirect`                                                 |

## In components

`useSession()` returns what `session.expose` lists, the same on the server and after hydration:

```vue [app/pages/account.vue]
<script setup lang="ts">
const { data: session, refresh } = useSession<{ user?: { id: string } }>();
</script>

<template>
  <p v-if="session.user">Signed in as {{ session.user.id }}</p>
</template>
```

`data` is read-only. After logging in or out through your API, call `await refresh()` to fetch it
again (from `/_noofpi/session`).

## In route middleware

`sessionGuard()` only sees full page requests, so client-side navigations (router links,
back/forward) are not checked by it. `routeGuard()` is its counterpart for route middleware
(`app/middleware`, auto-imported). A guard in the browser is only a convenience: protect data on the
server too.

```ts [app/middleware/auth.global.ts]
export default routeGuard<{ user?: { id: string } }>({
  match: ["/dashboard/**"],
  guestOnly: ["/login"],
  redirect: "/login",
  authenticated: "/dashboard",
  onSession: (session) => {
    useState("user").value = session.user;
  },
});
```

`routeGuard()` returns the middleware, so it is called once at the top level of the file, as above.
In v3.2.0 that call failed with `TypeError: isPath is not a function`; update `noofpi` to v3.2.1.
In v3.2.1 and earlier, composables such as `useDoofpi()` threw inside `onSession` (see below); update to v3.2.2.

| Option          | Description                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| `match`         | Patterns (like `routeRules`) that need a session. Default: every path                                             |
| `exclude`       | Patterns left open                                                                                                |
| `guestOnly`     | Pages for visitors without a session. Visitors with one are sent to `authenticated`                               |
| `allow`         | `(session) => boolean`. Default: the session has data                                                             |
| `redirect`      | Where visitors without a session go, with the page they wanted in `?redirect=`. Required, a path starting with `/` |
| `redirectParam` | Name of that query parameter. Default `redirect`                                                                  |
| `authenticated` | Where a signed-in visitor leaves a `guestOnly` page for, unless `?redirect=` names a local path. Default `/`      |
| `onSession`     | `(session) => void`. Called each time the guard has read the session (see below). May be async                    |

The `redirect` page itself is never guarded, so it cannot redirect to itself.

**First load or navigation.** On the first page load (also after a refresh) the session is already
filled, on the server and in the browser, so the guard reads it directly; a redirect there becomes a
real `302`. On a client-side navigation it calls `await useSession().refresh()` first, so the check
uses the current session. If that request fails the navigation goes through.

**`onSession`.** It runs on the first load for every page, on the server too, and on each
navigation to a page the guard checks (`match` or `guestOnly`). Use it to copy the session into your
own state, like `user` above. Because it also runs while the server renders, the HTML and the
hydrated page agree. Filling state only in the browser would leave the server HTML without the
value and cause a hydration mismatch. Navigations to pages the guard does not check do not fetch the
session, so `onSession` does not run for them.

`onSession` (and `allow`) run with the app context, so composables such as `useDoofpi()` or
`useCookies()` work inside them, also after the guard has fetched the session. Before v3.2.2 they
threw `must be called inside setup() or app.runWithContext()` there.

The context only covers the start of the callback. Vue clears it at the first `await`, so a
composable called after an `await` of your own throws the same error. This includes a call in a
`catch` block, where the `await` above it has already run. Call every composable you need before
the first `await` and use the stored results afterwards:

```ts
onSession: async (session) => {
  // Resolve composables first: the context is gone after the first await
  const profile = useState("profile");
  const doofpi = useDoofpi();
  const authClient = useDoofpi({ mode: "lfetch" });
  const { refresh } = useSession();

  if (session.user && !profile.value) {
    try {
      profile.value = await doofpi.account.read();
    } catch {
      await authClient.signOut.write(); // fine: the client was created before the await
      await refresh();
    }
  }
},
```

To write the checks yourself instead, `useSession()` works in any route middleware. In Vue Router the
first load is the one where `from === START_LOCATION`; `refresh()` does nothing on the server.

## Caching

A request with a session is never served from, or stored in, a `cache` route rule
([Caching](/docs/guides/caching-and-headers)). Pages rendered by `noofpi generate` have no session.
