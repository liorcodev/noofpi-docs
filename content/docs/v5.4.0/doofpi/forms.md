---
title: Forms
description: Validate forms with one Zod schema shared by the browser and the server.
---

# Forms

Define the Zod schema once in a file that both `server/` and `app/` import. Use it as the
endpoint's `input` and as the form's schema. The browser validates before sending, and the
[`issues`](#server-issues) of a `4xx` answer from the server are mapped onto the same `errors`.

```ts [shared/schemas.ts]
import { z } from "zod";

export const createUser = z.object({ email: z.string().email() });
```

```ts [server/doofpi.ts]
create: d.endpointBuilder.model({ input: createUser }).write(({ input }) => save(input)),
```

```vue [app/pages/signup.vue]
<script setup lang="ts">
import { createUser } from "../../shared/schemas";

const client = useDoofpi();
const form = useDoofpiForm(createUser, {
  initial: { email: "" },
  onSubmit: (data) => client.create.write(data),
});
</script>

<template>
  <form @submit.prevent="form.submit()">
    <input v-model="form.values.email" />
    <p v-if="form.errors.value.email">{{ form.errors.value.email[0] }}</p>
    <p v-if="form.failure.value">{{ form.failure.value }}</p>
  </form>
</template>
```

## Options

| Option           | Description                                                                |
| ---------------- | -------------------------------------------------------------------------- |
| `initial`        | The starting values                                                        |
| `onSubmit(data)` | Gets the parsed data once it passes the schema                             |
| `onError(error)` | Runs when `onSubmit` throws, with a `DoofpiClientError`                    |
| `errorTitle`     | Title for the global error handler. With it, field errors are reported too |
| `scrollToError`  | `true` [scrolls to the first invalid field](#scroll-to-the-first-error)    |

Without `onError`, a failure that is not a field error goes to the
[global error handler](/docs/doofpi/error-handling#forms).

## Return Value

| Property                 | Description                                                              |
| ------------------------ | ------------------------------------------------------------------------ |
| `values`                 | Reactive form values                                                     |
| `errors`                 | Keyed by dotted path (`"user.email"`, `"tags.0"`)                        |
| `failure`                | Message of non-validation errors (network, 5xx)                          |
| `submitting`             | `true` while `onSubmit` runs                                             |
| `submit()`               | Validate, then call `onSubmit`                                           |
| `validate()`, `reset()`  | Validate on demand, restore `initial`                                    |

Issues about the whole value use `FORM_ERROR_KEY` (the empty string).

## Scroll to the First Error

In a long form the invalid field can be off screen. With `scrollToError`, a submit with field
errors, from the schema or from the server, scrolls to the first one:

```ts
const form = useDoofpiForm(createUser, {
  initial: { email: "" },
  onSubmit: (data) => client.create.write(data),
  scrollToError: true,
});
```

For any other form, call the function `useScrollToFirstError()` returns once the errors are set:

```vue
<script setup lang="ts">
const scrollToFirstError = useScrollToFirstError();
</script>

<template>
  <NForm :schema="createUser" :state="state" @error="scrollToFirstError">
    <!-- fields -->
  </NForm>
</template>
```

The invalid field is the first element of the page with `data-invalid` (other than a `<form>`) or
`aria-invalid="true"`, so give your own inputs one of them.

## Server Issues

`issues` is the list of field errors the server sends back. Each one says which field is wrong
(`path`) and why (`message`), in the format of Zod:

```json
{
  "message": "Validation Error",
  "status": 400,
  "issues": [{ "code": "too_small", "path": ["password"], "message": "Too short" }]
}
```

The form shows each message under its field, so this one is in `form.errors.value.password`. A
nested path is joined with dots: `["user", "email"]` is `"user.email"`.

The server sends them in two cases:

- **Automatically:** the data fails the endpoint's `input` schema, and doofpi answers `400`.
- **From your code:** for a check a schema cannot do, such as an email that is already taken:

```ts [server/doofpi.ts]
import { DoofpiError } from "doofpi";

throw new DoofpiError({
  message: "This email is already registered",
  status: 409,
  issues: [{ code: "custom", path: ["email"], message: "Already registered" }],
});
```

Add `params: { rule: "taken" }` to an issue to
[translate it](/docs/guides/i18n#validation-messages) with `validation.email.taken`.

## Translated Messages

With [`i18n`](/docs/guides/i18n#validation-messages), `useDoofpiForm` translates the messages of the
schema and of the server's `issues`.

## Helpers

`validate`, `issuesToErrors` and `errorsFromFailure` are exported from `noofpi/runtime` and
`noofpi/server`. Use them for custom forms or to map errors in `d.onError`. `errorsFromFailure`
returns the field errors of a failure with a `4xx` status and `issues`, else `undefined`.
