---
title: Quick Start
description: Scaffold a noofpi app, add a doofpi endpoint and a page, then build and start it.
---

# Quick Start

Get a noofpi app with a doofpi endpoint and a server-rendered page running in a few minutes.

## Scaffold a project

```bash
bun create noofpi my-app
cd my-app
bun install
bun dev
```

Use `.` as the name to write into the current directory.

## Add to an existing project

::InstallTabs{package="noofpi vue doofpi"}
::

`tailwindcss`, `@tailwindcss/vite`, `sharp` and `securegeer` are optional. Add `tailwindcss` and
`@tailwindcss/vite` when you set `tailwind: true`, `sharp` when you import images with
`?image`, and `securegeer` when you set `session`:

::InstallTabs{package="tailwindcss @tailwindcss/vite"}
::

Then add the scripts to your `package.json`:

```json [package.json]
{
  "type": "module",
  "scripts": {
    "postinstall": "noofpi prepare",
    "dev": "noofpi dev",
    "build": "noofpi build",
    "start": "noofpi start",
    "typecheck": "noofpi typecheck"
  }
}
```

`postinstall` generates the `.noofpi/` types without starting a server, and `typecheck` runs
`vue-tsc` on top of them. See [CLI](/docs/cli).

Create `noofpi.config.ts` in the project root:

```ts [noofpi.config.ts]
import { defineNoofpiConfig } from "noofpi";

export default defineNoofpiConfig({
  ssr: true,
  tailwind: true,
  head: { title: "%s | My app" },
  doofpi: { fetch: "lfetch", root: "/doofpi" },
});
```

::Callout{type="note" title="Upgrading from 2.x"}
noofpi 3.0.0 replaces the `docker` preset with `docker-node` and `docker-bun`. Change
`build.preset` (or `--preset`) from `docker` to `docker-node` for the same Node image, or to
`docker-bun` for a Bun image and the `Bun.serve` server. The Dockerfile no longer switches to Bun
when `bun.lock` exists, so a bun project that relied on that should use `docker-bun`. See
[Deploy Presets](/docs/deployment/presets#docker).
::

::Callout{type="note" title="Upgrading from 1.x"}
noofpi 2.0.0 has one breaking change: `tailwindcss`, `@tailwindcss/vite` and `sharp` are optional
peer dependencies instead of dependencies. Add `tailwindcss` and `@tailwindcss/vite` if you set
`tailwind: true`, and `sharp` if you import images with `?image`. A missing package is reported
with the names to install.

The `docker` preset's image now installs `dependencies` only, so move what your server needs at
runtime out of `devDependencies`, see [Deploy Presets](/docs/deployment/presets#docker). The
`cloudflare-worker` preset pins `compatibility_date` to `2026-01-01`, see
[Cloudflare](/docs/deployment/presets#cloudflare).
::

## Step 1: Create the doofpi server

`server/doofpi.ts` default-exports your doofpi instance. Export `routes` too, so the clients are typed.

```ts [server/doofpi.ts]
import Doofpi from "doofpi";
import { z } from "zod";

const d = new Doofpi({ root: "/doofpi" });

export const routes = d.routes({
  hello: d.endpointBuilder
    .model({ output: z.object({ message: z.string() }) })
    .read(() => ({ message: "Hello from doofpi" })),
});

d.register(routes);

export default d;
```

::Callout{type="note"}
`new Doofpi({ root })` must use the same value as `doofpi.root` in the config (default `/doofpi`) when you use `lfetch`. The scaffold already includes `zod`; add it with `bun add zod` if you set up the project by hand.
::

## Step 2: Create a page

Every file in `app/pages` is a route. `useDoofpiFetch` and `useHead` are auto-imported.

```vue [app/pages/index.vue]
<script setup lang="ts">
useHead({ title: "Home" });

const { data, error, pending, refresh } = useDoofpiFetch("hello", (client) =>
  client.hello.read(),
);
</script>

<template>
  <main>
    <p v-if="pending">Loading...</p>
    <p v-else-if="error">{{ error.message }}</p>
    <p v-else>{{ data?.message }}</p>
    <button @click="refresh()">Reload</button>
  </main>
</template>
```

On the server the endpoint is called in-process while the page renders, and the result is embedded in the HTML. The browser hydrates without fetching again.

## Step 3: Build and start

```bash
bun run build
bun run start
```

`noofpi build` writes `.output/` (`public/` and `server/`). `noofpi start` runs it, reading `PORT` and `HOST` from the environment or `--port` and `--host` from the command line. `noofpi preview` does both in one step.

## What's Next?

- [Project Structure](/docs/project-structure) - where everything goes
- [CLI](/docs/cli) - all commands and options
- [Configuration](/docs/core-concepts/configuration) - the full config reference
- [Fetch Modes](/docs/doofpi/fetch-modes) - `dfetch`, `pfetch`, `lfetch` and `sfetch`
- [Data Fetching](/docs/doofpi/data-fetching) - loaders, `useAsyncData` and `useState`
- [Deploy Presets](/docs/deployment/presets) - choose a deploy target
- [SEO](/docs/guides/seo) - `sitemap.xml` and `robots.txt`
