---
title: Breadcrumb
description: Build a breadcrumb from the current route with useBreadcrumb and name its crumbs from a page.
---

# Breadcrumb

`useBreadcrumb()` turns the current route into a list of crumbs, one per path segment. Call it in the
layout that shows the breadcrumb, and pass `items` to any breadcrumb component.

```vue [app/layouts/dashboard.vue]
<script setup lang="ts">
const { items } = useBreadcrumb({
  home: { label: "Home", icon: "i-lucide-house", to: "/dashboard" },
  skip: 1,
});
</script>

<template>
  <MyBreadcrumb :items="items" />
  <slot />
</template>
```

On `/dashboard/users/42` this gives `Home`, `Users` (linked to `/dashboard/users`) and `42`. `skip: 1` drops
`dashboard`, which `home` already points to.

Each item is `{ label, to?, icon? }`.

## Links

A crumb gets `to` only when a page exists at exactly its path. A folder that only holds pages, like `/dashboard/admin`
when there is no `admin/index.vue`, shows its label without a link, so it is never a dead 404 link. The last crumb, the
current page, has no `to` either.

## Labels

The label of a crumb is the first of these:

1. what a page set with `setLabel`
2. the `labels` option for its path
3. the value of the route param, for a dynamic segment such as `42` in `/users/:id`
4. the segment in title case: `user-roles` becomes `User roles`

```ts
useBreadcrumb({ labels: { "/dashboard/admin": "Administration" } });
```

## Naming a crumb from a page

`setLabel` is returned next to `items`. Call it in a page with a string, a ref or a getter:

```vue [app/pages/dashboard/users/[id].vue]
<script setup lang="ts">
const { data: user } = useLoaderData(page);
const { setLabel } = useBreadcrumb();

setLabel(() => user.value?.name); // the current page's crumb
setLabel("/dashboard/users", "Team"); // any crumb, by its path
</script>
```

- `setLabel(label)` names the crumb of the current page. It follows the route, so a page that stays mounted while
  the id changes moves its label along.
- `setLabel(path, label)` names the crumb of `path`, which has to be the current route or one of its parents. In
  development noofpi warns when it is not.
- an empty or `undefined` label falls back to the automatic one
- the label is removed when the page unmounts

Labels are kept with `useState`, so they are rendered on the server and picked up by the browser.

## Options

| Option   | Meaning                                                                                       |
| -------- | --------------------------------------------------------------------------------------------- |
| `home`   | The first crumb, before the ones of the path                                                  |
| `skip`   | Number of leading path segments to leave out                                                  |
| `labels` | Labels by path, used instead of the one made from the segment                                 |

## With noofpi-ui

noofpi has no breadcrumb component of its own. `useBreadcrumb()` returns plain data, so it works with any UI library.

[noofpi-ui](https://liorcodev.github.io/noofpi-ui-docs/) ships a matching `NBreadcrumb`. Its `items` are the same
`{ label, to?, icon? }` objects, so pass `items` straight in. Set `link-as` to `NoofpiLink` so the links navigate
client-side:

```vue [app/layouts/dashboard.vue]
<script setup lang="ts">
import { NoofpiLink } from "noofpi/runtime";

const { items } = useBreadcrumb({
  home: { label: "Home", icon: "i-lucide-house", to: "/dashboard" },
  skip: 1,
});
</script>

<template>
  <NBreadcrumb :link-as="NoofpiLink" :items="items" />
  <slot />
</template>
```

`NBreadcrumb` renders the last item as the current page, without a link.
