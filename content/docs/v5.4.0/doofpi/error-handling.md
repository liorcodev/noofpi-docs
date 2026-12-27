---
title: Error Handling
description: One global handler for failed calls, errorTitle, translated API errors with useErrorMessage and details.key.
---

# Error Handling

Set one handler for failed calls, so you do not write the same `onError` on every one. Nothing
changes until you set it.

## defineErrorPlugin

Add a plugin that says how an error is shown. This one uses the toast of
[noofpi-ui](https://liorcodev.github.io/noofpi-ui-docs/), which needs `<NToaster />` mounted once,
for example in `app.vue`:

```ts [app/plugins/errors.ts]
import { toast } from "noofpi-ui";

export default defineErrorPlugin(({ title, description }) => toast.error(title, description));
```

Your function gets two arguments:

| Argument                 | Meaning                                                               |
| ------------------------ | --------------------------------------------------------------------- |
| `{ title, description }` | the text to show, see [errorTitle](#errortitle)                       |
| `error`                  | `{ message, status?, details? }`, to branch on the status for example |

It handles the failures of:

- `safeDoofpi` and `useDoofpiAction`
- `useDoofpiForm`, see [Forms](#forms)
- `defineAuth`: `signIn`, `signOut` and `refresh`
- `useAsyncData`, `useDoofpiFetch` and `definePage` loaders

It only runs in the browser. An error of the server render is reported after the page has rendered,
so hydration still matches.

## Handling one call yourself

A call with its own `onError` never reaches the global handler. All the calls above take it.

```ts
await safeDoofpi(() => client.posts.remove.write({ id }), {
  onError: (error) => console.error(error.status, error.message),
});
```

Pass an empty one to keep a call quiet. For example, `refresh()` of `defineAuth` fails for a
signed-out visitor, which is not something to show:

```ts
const { refresh } = useAuth();

await refresh({ onError: () => {} });
```

`signIn` does not report a user that cannot be loaded after the sign-in worked.

## errorTitle

`errorTitle` names what failed. It is plain text, or a message key with [`i18n`](/docs/guides/i18n).

```ts
const publish = useDoofpiAction(() => client.posts.publish.write({ id }), {
  errorTitle: "Could not publish the post",
});
```

| The call            | `title`           | `description`     |
| ------------------- | ----------------- | ----------------- |
| has `errorTitle`    | the `errorTitle`  | the error message |
| has no `errorTitle` | the error message | `undefined`       |

On a loader, set it next to `loader`:

```ts
export const page = definePage({
  errorTitle: "Could not load the post",
  loader: ({ params }) => useDoofpi().posts.get.read({ id: params.id }),
});
```

## Forms

`useDoofpiForm` takes `onError` and `errorTitle` too. [Field errors](/docs/doofpi/forms) already
show under their fields, so they reach the handler only when you set an `errorTitle`. An `onError`
of the form runs for every error `onSubmit` throws, field errors included. A value the schema rejects
in the browser is never reported.

## Translated messages

With [`i18n`](/docs/guides/i18n), the error message is the first of these that exists:

1. the message of the `details.key` the API sent
2. `errors.status.<status>`, where a lost connection or a timeout is status `0`
3. `errors.generic`
4. the error's own message

```ts [app/locales/en.ts]
export default defineMessages({
  errors: {
    emailTaken: "This email is already registered",
    generic: "Something went wrong",
    status: {
      "0": "The server could not be reached",
      "401": "Please sign in",
      "403": "You are not allowed to do this",
    },
  },
});
```

Without `i18n` it is always the error's own message.

### details.key

The API names the message to show in `details.key`:

```ts [server/doofpi.ts]
import { DoofpiError } from "doofpi";

throw new DoofpiError({
  message: "This email is already registered",
  status: 409,
  details: { key: "errors.emailTaken" },
});
```

If your API has its own `onError`, return `details` (and
[`issues`](/docs/doofpi/forms#server-issues)) from it too. When your endpoint calls another API, [`toDoofpiError`](/docs/doofpi/data-fetching#todoofpierror) passes the key on.

## useErrorMessage

The same message for a place where you show the error yourself. Call it in `setup()`.

```vue
<script setup lang="ts">
const errorMessage = useErrorMessage();
const { data, error } = useDoofpiFetch("posts", (client) => client.posts.list.read(), {
  onError: () => {},
});
</script>

<template>
  <p v-if="error">{{ errorMessage(error) }}</p>
</template>
```

## onDoofpiError

`defineErrorPlugin` is built on `onDoofpiError`, which sets the handler directly and returns a
function that removes it. It gets the raw error and the call's `errorTitle`, with no text built for
you. There is one handler: setting another replaces it.

```ts
const remove = onDoofpiError((error, errorTitle) => {
  console.error(errorTitle, error.status, error.message);
});
```
