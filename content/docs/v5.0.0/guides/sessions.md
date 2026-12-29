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
| `clearOn` | off              | End the session when a doofpi call answers with `status` (default `[401]`); see below |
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

## Typing the session

Declare the shape of the session once and the session APIs use it without a type argument. Add it to
the `Register` interface (the same one that types your doofpi routes), for example in `env.d.ts`:

```ts [env.d.ts]
declare module "noofpi/runtime" {
  interface Register {
    // The data on the server: `getSession()`, `sessionGuard()`, a server middleware's `session`
    session: { user: { id: string; role: "admin" | "member" }; token: string };
    // What `session.expose` lets the browser see: `useSession()`, `routeGuard()`. Default: `session`
    exposedSession: { user: { id: string; role: "admin" | "member" } };
  }
}
```

```ts
const session = getSession(request); // typed with `session`, `token` included
const { data } = useSession(); // typed with `exposedSession`, no `token`
```

A type argument (`getSession<Other>()`) still overrides it. Without a declaration the session is
`SessionData`.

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
| `setMaxAge(s)`  | Expire this session `s` seconds from now  |

`setMaxAge(seconds)` overrides `maxAge` for one session, e.g. to end it together with the token it
holds. Later saves keep that expiry instead of renewing it, until `clear()`:

```ts
const res = await ctx.client.auth.signIn.write(input);
const session = getSession(req);
session.update({ user: res.user, token: res.token });
session.setMaxAge(res.expiresIn); // the cookie ends with the token
```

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
| `redirect`      | Browsers asking for a page go here with `?redirect=<page>`. A path or an absolute `http(s)` URL. Others, and without it, get a `401` |
| `redirectParam` | Name of that query parameter. Default `redirect`                                                 |
| `role`          | `(session) => string \| undefined`. The session's role, which `roles` is checked against        |
| `roles`         | Roles a session needs per path pattern (see below). Needs `role`                                 |
| `forbidden`     | Browsers asking for a page go here when their role is not enough. Default: `authenticated`. Others get a `403` |
| `authenticated` | Where such a page request goes when `forbidden` is not set. Without either, it gets a `403` |

`redirect`, `forbidden` and `authenticated` take a path starting with a single `/` or an absolute
`http(s)` URL, which sends the browser to another site or to a server-rendered path of your own site.
`//host` and other schemes are refused.

### `forbidden` and `authenticated` do the same here

In `sessionGuard()`, both set the page a signed-in browser is sent to when its role is not enough.
`forbidden: "/app"` and `authenticated: "/app"` behave the same, so you only need one. If you set
both, `forbidden` is used.

Both exist because of [`routeGuard()`](#in-route-middleware), where `authenticated` has a second job:
it is also where a signed-in visitor goes when opening a `guestOnly` page such as `/login`.
`sessionGuard()` has no `guestOnly`, but accepts `authenticated` so you can write the same option in
both guards. A refresh, checked on the server, then ends on the same page as a client-side
navigation.

### Roles

`roles` maps path patterns to the role (or roles) that may open them. A signed-in session whose role
is not listed gets a `403`, or, for a page request, a redirect to `forbidden` (else `authenticated`):

```ts [server/middleware/00-guard.ts]
export default sessionGuard({
  match: ["/app/**"],
  redirect: "/login",
  role: (session) => session.user.role,
  roles: { "/app/admin/**": "admin", "/app/reports/**": ["admin", "editor"] },
  forbidden: "/app",
});
```

Set `forbidden` or `authenticated` so a refresh or a direct visit is redirected like a client-side
navigation of [`routeGuard()`](#in-route-middleware); without either, a page request gets the `403`
JSON answer too.

A path that matches several patterns needs a role they all list, and a session without a role opens
none of them. Only paths the guard checks (`match`, `exclude`) are looked at, and only for a session
that `allow`s; a visitor without a session still gets the `401` or the `redirect`. `roles` without
`role` throws. With [typed sessions](#typing-the-session), `session` in `role` is typed.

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
  onSession: ({ session }) => {
    useState("user").value = session.user;
  },
});
```

`routeGuard()` returns the middleware, so it is called once at the top level of the file, as above.

| Option          | Description                                                                                                        |
| --------------- | ------------------------------------------------------------------------------------------------------------------ |
| `match`         | Patterns (like `routeRules`) that need a session. Default: every path                                              |
| `exclude`       | Patterns left open                                                                                                 |
| `guestOnly`     | Pages for visitors without a session. Visitors with one are sent to `authenticated`                                |
| `allow`         | `(session) => boolean`. Default: the session has data                                                              |
| `redirect`      | Where visitors without a session go, with the page they wanted in `?redirect=`. Required (see [External targets](#external-targets)) |
| `redirectParam` | Name of that query parameter. Default `redirect`                                                                   |
| `authenticated` | Where a signed-in visitor leaves a `guestOnly` page for, unless `?redirect=` names a local path. Default `/` (see [External targets](#external-targets)) |
| `role`          | `(session) => string \| undefined`. The session's role, which `roles` is checked against. It has to be in `session.expose` |
| `roles`         | Roles a visitor needs per path pattern, like `sessionGuard()`'s. Needs `role`                                      |
| `forbidden`     | Where a visitor whose role is not enough is sent. Default: `authenticated`, then `/` (see [External targets](#external-targets)) |
| `onSession`     | `(context) => void`. Called each time the guard has read the session (see below). May be async                     |

The `redirect` page itself is never guarded, so it cannot redirect to itself.

### External targets

`redirect`, `authenticated` and `forbidden` normally name a page of the app, which the router
navigates to. To leave the app instead, give an absolute `http(s)` URL, or `{ to, external: true }`
for a path that is not a page of the app (a server-rendered path of your own site):

```ts [app/middleware/auth.global.ts]
export default routeGuard({
  match: ["/app/**"],
  redirect: "https://accounts.example.com/login",
  forbidden: { to: "/billing", external: true },
});
```

The page is loaded as a whole, like an `<a href>`: the browser leaves the app, and a first page
request gets a real `302`. The `?redirect=` value stays the path the visitor wanted, also on an
absolute URL. `//host` and other schemes throw.

### Roles

`roles` keeps visitors out of pages their role does not open, in the browser, with the same options as
`sessionGuard()`. A signed-in visitor whose role is not listed is sent to `forbidden` (default:
`authenticated`, then `/`):

```ts [app/middleware/auth.global.ts]
export default routeGuard({
  match: ["/app/**"],
  guestOnly: ["/login"],
  redirect: "/login",
  authenticated: "/app",
  role: (session) => session.user.role,
  roles: { "/app/admin/**": "admin", "/app/reports/**": ["admin", "editor"] },
  forbidden: "/app",
});
```

A page that matches several patterns needs a role they all list. The role is read from the exposed
session, so it has to be in `session.expose` (`"user.role"`): a session without a role opens none of
the listed pages. Use the same `roles` object in `sessionGuard()` to enforce it on the server too,
where the browser cannot skip it. With [typed sessions](#typing-the-session), `session` in `role` is
typed. `roles` without `role` throws.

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

It receives one object:

| Field      | Description                                                                                                 |
| ---------- | ----------------------------------------------------------------------------------------------------------- |
| `session`  | The exposed session data                                                                                    |
| `to`       | The page being navigated to                                                                                 |
| `from`     | The page being left. On the first load it is the router's start location, so check `first`                  |
| `first`    | `true` on the first page load (server render and hydration), `false` on later navigations                   |
| `redirect` | `redirect(path)` ends the navigation and sends the visitor to a local path (a real `302` on the first load) |

`redirect(path)` takes precedence over `allow`, `redirect` and `guestOnly`, and throws unless `path`
starts with a single `/` (or is an absolute `http(s)` URL). `redirect(path, { external: true })` loads
the path as a whole page instead of navigating inside the app, like the
[external targets](#external-targets) above.

```ts
onSession: ({ session, to, redirect }) => {
  if (session.user && !session.user.onboarded && to.path !== "/onboarding") redirect("/onboarding");
},
```

`onSession` (and `allow`) run with the app context, so composables such as `useDoofpi()` or
`useCookies()` work inside them, also after the guard has fetched the session.

The context only covers the start of the callback. Vue clears it at the first `await`, so a
composable called after an `await` of your own throws `must be called inside setup() or
app.runWithContext()`. Call every composable you need before the first `await`:

```ts
onSession: async ({ session }) => {
  const profile = useState("profile"); // before the await
  const doofpi = useDoofpi();

  if (session.user && !profile.value) profile.value = await doofpi.account.read();
},
```

To write the checks yourself instead, `useSession()` works in any route middleware. In Vue Router the
first load is the one where `from === START_LOCATION`; `refresh()` does nothing on the server.

::Callout{type="warning" title="Upgrading from v3: onSession"}
`onSession` now receives one object instead of the session. Change `onSession: (session) => ...`
to `onSession: ({ session }) => ...`.
::

## Signing in and out

`defineAuth` describes how your app signs users in and out once, and returns the `useAuth()` composable.
Put it in `app/composables/useAuth.ts`, which is auto-imported:

```ts [app/composables/useAuth.ts]
export const useAuth = defineAuth({
  key: "me", // where the user is stored: useState("me")
  mode: "lfetch", // signIn and signOut are endpoints of your own server/doofpi.ts
  user: (client) => client.v1.me.getMeSession.read(), // userMode unset: the page's fetch mode
  signIn: (client, credentials: { username: string; password: string }) =>
    client.auth.signIn.write(credentials),
  signOut: (client) => client.auth.signOut.write(),
  afterSignIn: "/dashboard",
  afterSignOut: "/signin",
});
```

Then use it in any page or layout, with no arguments:

```vue
<script setup lang="ts">
const { user, signIn, signOut, pending, error } = useAuth();

const submit = (credentials: { username: string; password: string }) =>
  signIn(credentials, { onError: (e) => console.error(e.message) });
</script>
```

| Returned                  | Meaning                                                                          |
| ------------------------- | -------------------------------------------------------------------------------- |
| `user`                    | the signed-in user, `null` when signed out. Shared by every `useAuth()`          |
| `pending`, `error`        | the state of the last `signIn` / `signOut`                                       |
| `refresh(o?)`             | loads `user` again, e.g. in route middleware. It is `null` when the call fails. `o` takes the same callbacks and retry options |
| `signIn(credentials, o?)` | signs in, loads `user`, then goes to `?redirect=` or `afterSignIn`               |
| `signOut(o?)`             | signs out, clears `user`, then goes to `afterSignOut`. Works as `@click="signOut"` |

- `o` takes `onSuccess`, `onError` and `finally` like `safeDoofpi`, `redirect` to go somewhere else for
  one call (or `false` to stay), `external` to load the target as a whole page or not for one call
  (the config's `external` is the default), and `retry`, `retryDelay` and `timeout` for that call. Set `retry`,
  `retryDelay` and `timeout` in `defineAuth` to give every call a default; `refresh()` takes them too
- `?redirect=` is only followed when it is a path of your app (`/dashboard`), never `//host` or a URL
- `external: true` in the config loads the target as a whole page, see `navigateTo`
- `key` names the state that holds the user (default `"noofpi:auth:user"`), so an app can have several
  `defineAuth`, e.g. `key: "admin"`, or share the state your own `useState("me")` uses
- `mode` is the fetch mode of `signIn` and `signOut`, `userMode` the one of `user`; each defaults to the
  page's mode
- the returned `user` can be renamed where you use it: `const { user: me } = useAuth()`
- it does not store or check users: the calls you give it do. A `401` that ends the session is still
  handled by `clearOn` below

## Ending the session on a 401

A token can be rejected while the cookie is still valid (expired, revoked). `clearOn` ends the session
when a doofpi call answers with one of its statuses, so the guards see a signed-out visitor:

```ts [noofpi.config.ts]
session: { clearOn: { status: [401], exclude: ["auth.signIn"], redirect: "/signin" } },
```

`clearOn: true` is the same without `exclude` and `redirect`. `exclude` lists endpoints that never end
the session: a wrong password at sign-in answers 401 too. A group name (`"auth"`) covers all its
endpoints. Add `403` to `status` to also end it for a disabled account; by default a 403 (signed in,
not allowed) keeps the session.

`redirect` sends the visitor to that page once the session has ended, with the page they were on in
`?redirect=`: a real `302` while a page renders (also when the failing call is in a layout or `app.vue`),
a navigation in the browser. Without it the call just fails. The redirect page itself is never
redirected away from. A page that is already streaming cannot be redirected.

| Fetch mode          | Who ends the session                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| `pfetch`, `lfetch`  | The server, on the response. Also for calls made while rendering (not for an already streaming page) |
| `dfetch`, `sfetch`  | The client reports the response with `POST /_noofpi/session`, and the server clears the cookie        |

## Caching

A request with a session is never served from, or stored in, a `cache` route rule
([Caching](/docs/guides/caching-and-headers)). Pages rendered by `noofpi generate` have no session.

A page rendered with a session is sent with `Cache-Control: private, no-store` unless a route rule
sets its own, so the browser never shows a stored copy with an old session on back/forward.
