---
title: Testing
description: Test composables and components that use doofpi, state and sessions without a server, with noofpi/test.
---

# Testing

`noofpi/test` runs code that calls `useDoofpi()`, `useState()`, `useSession()`, `useAsyncData()`,
`useDoofpiAction()` or `useAuth()` without a server or a browser. It works with any test runner.

A test runner has no noofpi build, so it cannot import `noofpi/runtime`. Import the composables a test
runs from `noofpi/test` too: `defineAuth`, `useDoofpi`, `useDoofpiAction`, `useDoofpiFetch`,
`useDoofpiForm`, `useAsyncData`, `useSession`, `useState`, `safeDoofpi` and `classifyError`.

## mockDoofpi

A doofpi client that answers from handlers. A key is the endpoint path and the method:

```ts
import { mockDoofpi, mockError } from "noofpi/test";

const { client, calls } = mockDoofpi({
  "users.list.read": () => [{ id: 1, name: "Ada" }],
  "users.remove.write": () => {
    throw mockError(403, "Not allowed");
  },
});
```

- a handler returns the result (or a promise), or throws an error. `mockError(status, message)`
  makes the error a doofpi API answers with
- `calls` lists every call in order: `{ path: "users.list", method: "read", args: [] }`
- a call without a handler fails, so a test cannot depend on something it did not set up

## withNoofpi

Runs a function the way a component's `setup()` runs inside a noofpi app:

```ts
import { withNoofpi } from "noofpi/test";

const { result: remove, unmount } = withNoofpi(
  () => useDoofpiAction(() => useDoofpi().users.remove.write({ id: 1 })),
  { client },
);

const outcome = await remove.run();
expect("error" in outcome && outcome.error.status).toBe(403);
unmount();
```

| Option    | Meaning                                                                    |
| --------- | -------------------------------------------------------------------------- |
| `client`  | what `useDoofpi()` returns, usually `mockDoofpi(...).client`               |
| `session` | the browser-visible session `useSession()` reads                           |
| `state`   | values of `useState` by key, as if the server had rendered them            |
| `router`  | for `useRoute()` and `navigateTo()`: a router with `createMemoryHistory()` |

`unmount()` stops what `setup` started (like the `useAsyncData` registrations the `invalidate` option refreshes) and
resets what the app set globally. Call it after each test.
