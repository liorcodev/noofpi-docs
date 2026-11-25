---
title: Devtools
description: The dev-only overlay for routes, payload, errors, doofpi requests and CSP violations.
---

# Devtools

`noofpi dev` shows a small `noofpi` button in the corner of every page. It opens a panel with
tabs:

| Tab         | Shows                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Route**   | The current route: matched pattern, layout, rendering mode and doofpi fetch mode. The middleware chain (global first, then named; unknown names are flagged) and the matched `routeRules` |
| **Routes**  | Every page with its rendering, fetch mode, layout and named middleware. Click a static route to navigate to it           |
| **Payload** | What the server transferred to the browser for the first render, with the size of each entry                             |
| **doofpi**  | The doofpi requests (the request inspector), with a _Clear_ button                                                       |
| **CSP**     | The CSP violations the browser reported                                                                                  |
| **Errors**  | The errors of the page, see [Errors](#errors). Only shown while there are errors                                         |

## Payload

The Payload tab lists what the server embedded in the HTML for the first render:

- the data of `useAsyncData` and route loaders
- `useState` values
- errors, and the error page's error
- the locale

Each entry expands to its JSON and shows its size, so you can spot a loader that sends more than
the page needs. Client-side navigations fetch fresh data and are not listed.

## Request Inspector

The doofpi tab lists every doofpi request, the ones made while rendering on the server and the
ones made in the browser. Each entry shows the fetch mode, the transport, the status and the time
until the response arrived. The transport is `in-process` for SSR `lfetch` and `pfetch`, which
never touch the network, or `http`. _Clear_ empties the list.

## Errors

noofpi dev collects the errors of the page and lists them, newest first, in the **Errors** tab.
The tab opens by itself on a new error, and the button counts the errors. Each entry has its
source, name, message, the lifecycle hook for errors in Vue components, and an expandable stack
trace:

| Source    | Error                                                                    |
| --------- | ------------------------------------------------------------------------ |
| `server`  | The server render failed (also when `app/error.vue` handled the error)   |
| `vue`     | An uncaught error of a Vue component or an event handler                 |
| `window`  | A `window` error                                                         |
| `promise` | An unhandled promise rejection                                           |
| `router`  | A failed navigation                                                      |

A page that fails to render on the server and has no `app/error.vue` shows a page with the error
and its stack trace instead of a bare "Internal Server Error". With an `app/error.vue`, that page
is shown as usual and the error is in the tab. See [Error Pages](/docs/core-concepts/error-pages).

## Moving the Button

The `noofpi` button is draggable, so you can move it off anything it covers. Its position is
remembered in `localStorage` and the panel opens next to it.

## Turning It Off

The overlay and the error page are never part of production builds. Turn the overlay off in
development with:

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  devtools: false,
});
```
