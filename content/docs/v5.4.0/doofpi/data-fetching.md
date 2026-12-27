---
title: Data Fetching
description: useAsyncData, useDoofpiFetch, safeDoofpi, useDoofpiAction, the invalidate option, retry and timeout, useDoofpiImage, route loaders and shared state.
---

# Data Fetching

## useAsyncData

```vue
<script setup lang="ts">
import { useAsyncData, useDoofpi } from "noofpi/runtime";

const client = useDoofpi();
const { data, error, pending, refresh } = useAsyncData("hello", () => client.hello.read());
</script>
```

- On the server the handler runs while rendering and its result is embedded in the HTML
  (`#__noofpi_payload__`). The browser hydrates from it **without fetching again**.
- Client-side navigation runs the handler in the browser. `refresh()` always runs it again.
- `key` must be unique per piece of data. Results must be JSON-serializable. Errors become
  `{ message, status?, details? }`, where `details` holds only the
  [`key`](/docs/doofpi/error-handling#detailskey) the API sent.
- `{ server: false }` skips the server fetch and fetches in the browser only.
- `onError(error)` runs in the browser when the fetch fails. Without it the
  [global error handler](/docs/doofpi/error-handling) runs, and `errorTitle` names what failed.

### Errors on the server

An error thrown while rendering on the server ends up in the HTML, so only messages that are meant
for the user are kept:

- an error made with `createError()`
- an error from the doofpi API (`DoofpiClientError`), for example `401 Invalid credentials`. Its
  message is what your API's `onError` returned

Any other error (a bug, a network failure, a library error) becomes `Internal Server Error` and its
real message stays on the server. The `status` is kept either way. In the browser every message is
kept.

## useDoofpiFetch

`useAsyncData` with the doofpi client handed to your handler, so you skip `useDoofpi()`. Same
options and return value.

```vue
<script setup lang="ts">
// the client is typed by the `routes` export of server/doofpi.ts
const { data, error, pending, refresh } = useDoofpiFetch(
  "hello",
  (client) => client.hello.read(),
  { server: true },
);
</script>
```

## Handling Errors

To handle failed calls in one place, see [Error Handling](/docs/doofpi/error-handling).

### safeDoofpi

Runs a doofpi call and returns `{ data }` or `{ error }` instead of throwing, so you can branch
without `try`/`catch`. It is the same in every fetch mode.

```vue
<script setup lang="ts">
const client = useDoofpi();

const save = async () => {
  const result = await safeDoofpi(() => client.users.update.write({ name: "Ada" }));
  if ("error" in result) {
    console.error(result.error.status, result.error.message);
    return;
  }
  console.log(result.data);
};
</script>
```

`error` is always a `DoofpiClientError`:

- an error the API answered with passes through unchanged (`status` is the HTTP status)
- a lost connection or a timeout becomes `status: 0`
- anything else becomes `status: 500`

#### Callbacks

Pass `{ onSuccess, onError, finally }` as a second argument to react to the outcome without
checking the result. The return value is the same, so you can still use it.

```vue
<script setup lang="ts">
const client = useDoofpi();
const saving = ref(false);

const save = async () => {
  saving.value = true;
  await safeDoofpi(() => client.users.update.write({ name: "Ada" }), {
    onSuccess: (data) => console.log(data),
    onError: (error) => console.error(error.status, error.message),
    finally: () => (saving.value = false),
  });
};
</script>
```

- `onSuccess(data)` runs when the call succeeds, `onError(error)` when it fails
- without `onError` a failure goes to the [global error handler](/docs/doofpi/error-handling), with
  the `errorTitle` you pass
- `finally()` runs last, whatever happened, even if another callback throws
- every callback is optional and may be async: it is awaited before `safeDoofpi` returns

### useDoofpiAction

A call that a user starts (a button, a menu item) with its loading state, so you do not keep an
`isLoading` ref by hand. It uses `safeDoofpi`, so the errors and callbacks work the same.

```vue
<script setup lang="ts">
const client = useDoofpi();
const { add } = useToast();

const removePicture = useDoofpiAction(() => client.me.removePicture.write(), {
  onSuccess: () => navigateTo("/profile", { external: true }),
  onError: (error) => add({ title: "Failed", description: error.message, color: "error" }),
  invalidate: "profile",
});
</script>

<template>
  <NButton :loading="removePicture.pending.value" @click="removePicture.run()" />
</template>
```

| Returned  | Meaning                                                                      |
| --------- | ---------------------------------------------------------------------------- |
| `run()`   | runs the call and returns `{ data }` or `{ error }` like `safeDoofpi`         |
| `pending` | `true` while the call (and the fetching of `invalidate` data) runs            |
| `data`    | the result of the last call that succeeded                                    |
| `error`   | the error of the last call, `null` while it runs and after a success          |
| `reset()` | clears `data` and `error`                                                     |

A `run()` while one is running does nothing and returns the one in progress, so a double click
cannot send the call twice. The options are `onSuccess`, `onError`, `errorTitle`, `finally`,
`invalidate`, `retry`, `retryDelay` and `timeout`. The call takes no arguments: read the values it
needs inside it (`() => client.users.remove.write({ id: id.value })`).

For forms use `useDoofpiForm`; for a call outside a component (route middleware, a plain function)
use `safeDoofpi`.

### The invalidate option

`invalidate` on `useDoofpiAction` fetches again the data that is on screen after the call succeeds,
so a write does not leave it stale and you do not call a refresh by hand.

```ts
const create = useDoofpiAction(() => client.users.create.write(input.value), {
  invalidate: ["users", "loader"],
});
```

A key is the key of a `useAsyncData` / `useDoofpiFetch`, or `"loader"` for the current page's
`definePage` loader. It also matches the keys that continue it after a colon: `"users"` fetches
`"users"` and `"users:5"` again. `pending` stays `true` until every fetch is done. It does nothing on
the server.

### Retry and timeout

`safeDoofpi`, `useDoofpiAction`, `useAsyncData` and `useDoofpiFetch` take:

| Option       | Meaning                                                                               |
| ------------ | ------------------------------------------------------------------------------------- |
| `retry`      | extra attempts after a failure with no answer (default `0`)                           |
| `retryDelay` | wait before the first retry in ms, doubled each time (default `300`)                  |
| `timeout`    | gives an attempt up after this many ms as a `TimeoutError`, which is status `0`        |

```ts
const result = await safeDoofpi((signal) => client.users.list.read(undefined, { signal }), {
  retry: 2,
  timeout: 5000,
});
```

- only a lost connection or a timeout is retried (`classifyError` is `"network"`): an error the API
  answered with, like a `400` or `500`, never is
- a retried write can reach the API twice, so only retry writes that are safe to repeat
- the call receives an `AbortSignal` that is aborted on a timeout. Without passing it on, a timed-out
  request keeps running in the background and its answer is ignored

### classifyError

Tells what kind of failure an error is, so your own `catch` blocks apply the same rule as
`safeDoofpi`:

| Result      | Meaning                                                            |
| ----------- | ------------------------------------------------------------------ |
| `"client"`  | a `DoofpiClientError`: the API answered with an error status       |
| `"network"` | no answer: a `TypeError` (connection lost) or a `TimeoutError`     |
| `"unknown"` | anything else                                                      |

```ts
try {
  await client.users.list.read();
} catch (error) {
  if (classifyError(error) === "network") showOfflineBanner();
  else throw error;
}
```

### toDoofpiError

For `server/doofpi.ts`: turns what a call to another API threw into the `DoofpiError` to throw from
your endpoint. Import it from `noofpi/server`.

```ts [server/doofpi.ts]
import { toDoofpiError } from "noofpi/server";

create: endpointBuilder.model({ input: CreateUser.Input }).write(async ({ input, ctx }) => {
  try {
    return await ctx.client.users.create.write(input);
  } catch (error) {
    throw toDoofpiError(error, {
      messages: { 409: "This email is already registered", 403: "You are not allowed to do this" },
    });
  }
}),
```

- an error the API answered with keeps its status. The message comes from `messages` for that
  status, else from `fallback`, else from the API's message below `500` and `Unexpected error` from
  `500` on
- below `500` the API's [`issues`](/docs/doofpi/forms#server-issues) and
  [`details.key`](/docs/doofpi/error-handling#detailskey) are
  passed on, so field errors and translated messages work through your endpoint
- a lost connection or a timeout becomes `503 Service unavailable`
- anything else becomes `500 Internal error`
- the original error is kept as `cause` and is not sent to the client

::Callout{type="warning" title="Upgrading from 5.3: toDoofpiError"}
Below `500`, without `messages` or `fallback`, it now answers with the API's message instead of
`Unexpected error`. Set `fallback` if that message must not reach the client.
::

## useDoofpiImage

The URL of a doofpi `download` endpoint that serves an image, for `<img>` or `<NAvatar>`. The
browser loads it through the noofpi proxy (`pfetch`), so the session cookie applies.

```vue
<script setup lang="ts">
const user = useState<{ hasAvatar: boolean }>("user");
const { src, refresh } = useDoofpiImage("users.avatar", {
  exists: () => user.value.hasAvatar,
});
</script>

<template>
  <NAvatar :src="src" text="AB" />
</template>
```

- `src` is `undefined` while `exists` is falsy. The server then renders no image that is going to
  fail, so an avatar shows its initials right away instead of a broken image that only changes
  after hydration. Without `exists` the image is assumed to exist.
- `refresh()` changes the URL (`?v=1`, `?v=2`, ...). Call it after you replace the image, as the
  endpoint keeps its URL and the browser would show the cached one.
- The state is shared by route, so every component that calls `useDoofpiImage` with the same
  route sees the refresh.

## Route Loaders

A loader runs before the page renders. It is a module export in a plain `<script>` block next to
`<script setup>`.

```vue [app/pages/users/[id].vue]
<script lang="ts">
export const page = definePage({
  loader: async ({ params }) => {
    const client = useDoofpi(); // call it before the first `await`
    return client.users.get.read({ id: params.id });
  },
});
</script>

<script setup lang="ts">
const { data, error, pending, refresh } = useLoaderData(page); // `data` is typed by the loader
</script>
```

- The loader runs after the route middleware (a redirected or aborted navigation never runs it)
  and before the page is shown. On the first load it runs on the server and its result is
  embedded in the HTML. The browser hydrates from it **without running it again**.
  Client-side navigation runs it in the browser and waits for it.
- It receives `{ route, params, query }` of the page it loads. `useDoofpi()` works at its start
  and uses the fetch mode of that page. After an `await`, use the client you already have.
- Results must be JSON-serializable. A thrown error becomes `error` (`{ message, status?, details? }`)
  instead of failing the navigation, with the same [server-side message rules](#errors-on-the-server)
  as `useAsyncData`. `refresh()` runs the loader again.
- `definePage` also takes `onError` and `errorTitle`, see
  [Error Handling](/docs/doofpi/error-handling).
- Pass the `page` that the same file exports. In dev, `useLoaderData()` warns when it does not
  belong to the current route. Changing a loader in dev needs a page reload.

### Prefetch

Hovering, focusing or touching a link to a page (`<NoofpiLink>` or a plain `<a>`) loads the page
and runs its loader ahead of the click. The navigation reuses that result for 30 seconds.

::Callout{type="tip" title="Keep loaders side-effect free"}
Because of prefetch, loaders should have no side effects. Add `data-no-prefetch` to a link to
opt out. Nothing is prefetched in data saver mode.
::

## Shared State

```ts
const counter = useState("counter", () => 0); // Ref<number>
counter.value++;
```

- Every caller that uses the same `key` shares one reactive `ref`, kept for the lifetime of the
  app.
- It is created **per request** on the server, so unlike a module-level `ref` nothing leaks
  between users. The value is embedded in the HTML and the browser starts from it, so
  hydration matches.
- It works anywhere, not only in `setup()`: route middleware, `app/composables` and `app/utils`
  functions, event handlers, and after an `await`. It throws only when no request is being
  rendered and it is not running in the browser.
- `init` only runs when there is no value yet. Without `init` the `ref` is `undefined` until you
  set it.
- Values must be JSON-serializable (`undefined` is not transferred).
