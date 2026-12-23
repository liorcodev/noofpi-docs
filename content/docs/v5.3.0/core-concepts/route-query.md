---
title: Query Parameters
description: A query parameter of the URL as a typed ref with useRouteQuery, for filters and pagination.
---

# Query Parameters

`useRouteQuery(name, options?)` is a query parameter of the URL as a typed ref, for filters and
pagination. It follows the URL (links, Back / Forward), and assigning it navigates.

```vue [app/pages/products.vue]
<script setup lang="ts">
const page = useRouteQuery("page", { default: 1 }); // Ref<number>
const q = useRouteQuery("q", { default: "" }); // Ref<string>

// several changes at once make one navigation
const search = (value: string) => {
  q.value = value;
  page.value = 1;
};
</script>

<template>
  <input :value="q" @input="search(($event.target as HTMLInputElement).value)" />
  <button @click="page++">Next</button>
</template>
```

## Types

The type comes from `default` or from `codec`.

| Options                  | Type                  |
| ------------------------ | --------------------- |
| none                     | `string \| undefined` |
| `default: "new"`         | `string`              |
| `default: 1`             | `number`              |
| `default: false`         | `boolean`             |
| `default: [] as string[]` | `string[]`           |
| `codec`                  | the codec's type      |

The codecs (`stringCodec`, `numberCodec`, `booleanCodec`, `enumCodec`, `jsonCodec`) are the
[cookie codecs](/docs/guides/cookies). Import them from `noofpi/runtime`.

```ts
import { enumCodec } from "noofpi/runtime";

const sort = useRouteQuery("sort", {
  codec: enumCodec(["new", "old"]),
  default: "new",
});
```

## Options

| Option    | Default     | Meaning                                                              |
| --------- | ----------- | -------------------------------------------------------------------- |
| `default` | `undefined` | The value when the parameter is not set                              |
| `codec`   | from `default` | How the value is written to and read from the URL                 |
| `history` | `"replace"` | `"push"` adds a history entry that the Back button returns to        |

## Behavior

- The default is not written to the URL.
- Assigning `undefined` or `null` removes the parameter.
- A value the codec cannot decode counts as not set.
- Assign a new value instead of mutating one in place (`tags.value = [...tags.value, "sale"]`).
- On the server it only reads.
- Call it inside `setup()`.

## Loading Data

A page with a [loader](/docs/doofpi/data-fetching#route-loaders) runs it again when the query
changes. `useAsyncData` and `useDoofpiFetch` do not, so watch the ref and call `refresh()`:

```ts
const page = useRouteQuery("page", { default: 1 });
const { data, refresh } = useDoofpiFetch("users", (client) =>
  client.users.list.read({ page: page.value }),
);

watch(page, () => refresh());
```
