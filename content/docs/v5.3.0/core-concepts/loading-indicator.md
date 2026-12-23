---
title: Loading Indicator
description: Show a loading bar while a navigation and its data are under way with useLoadingIndicator.
---

# Loading Indicator

`useLoadingIndicator()` tells you when the app is busy, so a loading bar needs no
`router.beforeEach` / `afterEach` / `onError` hooks of your own. Call it in a layout or in
`app.vue`.

With [noofpi-ui](https://liorcodev.github.io/noofpi-ui-docs/), bind it to `NLoadingIndicator`:

```vue [app/layouts/default.vue]
<script setup lang="ts">
const { isLoading } = useLoadingIndicator();
</script>

<template>
  <NLoadingIndicator :loading="isLoading" />
  <slot />
</template>
```

Or drive a bar of your own with `progress`:

```vue
<script setup lang="ts">
const { isLoading, progress } = useLoadingIndicator({ duration: 3000 });
</script>

<template>
  <div v-show="isLoading" class="bar" :style="{ width: `${progress}%` }" />
</template>
```

## What Counts

- a client-side navigation, with its middleware and loader
- the `useAsyncData` / `useDoofpiFetch` fetches the new page starts

The first page load does not count, and neither does a fetch started later (`refresh()`, a button).

## Returned

| Property    | Meaning                                                                               |
| ----------- | ------------------------------------------------------------------------------------- |
| `isLoading` | `true` while the work is under way, `false` the moment it is done                     |
| `progress`  | Simulated: `0` when the work starts, creeps toward `90`, then `100` when it is done    |
| `start()`   | Starts the indicator by hand                                                          |
| `finish()`  | Ends what `start()` began                                                             |

## Options

| Option     | Default | Meaning                                              |
| ---------- | ------- | ---------------------------------------------------- |
| `duration` | `2000`  | Milliseconds `progress` takes to get close to `90`    |

The indicator is shared by the whole app, and the options of the first call are used. Call it inside
`setup()`. Nothing is loading while a page renders on the server.
