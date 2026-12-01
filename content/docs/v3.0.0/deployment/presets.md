---
title: Presets
description: Build for Node, Bun, Docker, Cloudflare or GitHub Pages with one command.
---

# Deploy Presets

Pick the target with `build.preset` in the config or `noofpi build --preset <name>`. The flag
wins. Every build starts from an empty `.output/`.

| Preset              | Output                                                                                       | Run or deploy                                     |
| ------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `node` (default)    | `public/` and `server/` (`index.mjs`, standalone `start.mjs`)                                | `noofpi start` or `node .output/server/start.mjs` |
| `bun`               | same, `start.mjs` serves with `Bun.serve`                                                    | `bun .output/server/start.mjs`                    |
| `docker-node`       | the `node` output plus `.output/Dockerfile` (Node image)                                     | `docker build -f .output/Dockerfile -t my-app .`  |
| `docker-bun`        | the `bun` output plus `.output/Dockerfile` (Bun image)                                       | `docker build -f .output/Dockerfile -t my-app .`  |
| `cloudflare-worker` | `public/` (static assets), one bundled Worker `server/index.mjs` and `wrangler.json`         | `wrangler deploy -c .output/wrangler.json`        |
| `cloudflare-pages`  | `public/` with a bundled `_worker.js` and `_routes.json`                                     | `wrangler pages deploy .output/public`            |
| `github-pages`      | static files in `public/` (`index.html`, `404.html` fallback, `.nojekyll`), no server: a client-only SPA, or real HTML for the pages `noofpi generate` prerenders | publish `.output/public`                       |

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  build: { preset: "node" },
});
```

Every preset also writes `sitemap.xml` and `robots.txt` into `public/`, see [SEO](/docs/guides/seo).
`noofpi preview` builds and runs the `node`, `bun`, `docker-node` and `docker-bun` presets locally.

## Node, Bun and Docker

`PORT` and `HOST` configure the `node`, `bun`, `docker-node` and `docker-bun` servers. Defaults are
`devServer.port` and `0.0.0.0`.

### Static files

`noofpi build` writes a `.br` and a `.gz` file next to each compressible file of
`.output/public` (`.html`, `.js`, `.mjs`, `.css`, `.json`, `.svg`, `.txt`, `.xml`, `.map`, `.ico`;
1 KB and up, and only when the result is smaller). The static server answers `Accept-Encoding`
with the best variant the client accepts (`br`, then `gzip`) and sends `Vary: Accept-Encoding`.

Static files also carry `ETag`, `Last-Modified` and `Accept-Ranges`:

- Conditional requests (`If-None-Match`, `If-Modified-Since`) are answered with `304`.
- Single byte ranges (`Range`, `If-Range`) are answered with `206`, or `416` when unsatisfiable. A
  range request is never served from a compressed variant.
- Files under `/assets/` are cached for a year (`immutable`), everything else is `no-cache` and
  revalidated with the `ETag`.

### Docker

`docker-node` builds the `node` output and `docker-bun` the `bun` output (served with `Bun.serve`).
Both write the same kind of Dockerfile. The only differences are the runtime and the base image:
`docker-node` uses `node:22-alpine` and `npm ci --omit=dev`, `docker-bun` uses `oven/bun:1` and
`bun install --production`. Which one you pick no longer depends on a lock file in the project.

The Dockerfile has two stages. The first installs the production dependencies. The final image only
holds those, `package.json` and `.output`, runs as the `node` (or `bun`) user and declares a
`HEALTHCHECK`. Dev dependencies and the package manager cache never reach the image.

::Callout{type="warning" title="Runtime dependencies"}
The image installs `dependencies` only. Keep what your server needs at runtime in `dependencies`,
not `devDependencies`. Keep a lock file next to `package.json`, so installs are reproducible.
::

The build also writes `.output/Dockerfile.dockerignore`, which BuildKit reads before your own
`.dockerignore`. The build context is only `.output` and the dependency files (`package.json` and
the lock file), so build with the project root as the context.

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  build: {
    preset: "docker-node",
    docker: { image: "node:22-slim", healthcheck: "/health" },
  },
});
```

| Option                     | Default                                                | Description                                                                     |
| -------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------- |
| `build.docker.image`       | `node:22-alpine` (`oven/bun:1` for `docker-bun`)       | Base image of both stages                                                       |
| `build.docker.healthcheck` | `/`                                                    | Path the `HEALTHCHECK` requests, any status below 500 is healthy. `false` for none |

## Cloudflare

The Cloudflare presets bundle all dependencies into the Worker and set the `nodejs_compat` flag.
Bindings reach your doofpi server as `env` (`doofpi.fetch(request, env)`) and server middleware as
`env`. To type `env`, see [Server env and context](/docs/doofpi/typed-routes#server-env-and-context).

### wrangler.json

For `cloudflare-worker`, noofpi merges your own `wrangler.json` or `wrangler.jsonc` (bindings,
vars, routes, `compatibility_date`, extra `compatibility_flags`...) into `.output/wrangler.json`,
so there is nothing to copy by hand.

- `main` and `assets.directory` stay the build's own, and `nodejs_compat` stays on.
- `$schema`, `build` and `pages_build_output_dir` are not copied.
- A `wrangler.toml` is not read for the build, and the build warns about it. Use `wrangler.json`
  or `wrangler.jsonc`.
- `compatibility_date` is pinned to `2026-01-01`, so a build does not pick up the runtime changes
  of the day it runs on. Set `compatibility_date` in your `wrangler.json` to use a newer one.

### Dev bindings

`noofpi dev` emulates the bindings locally (vars, KV, D1, R2, ...) with Wrangler's
`getPlatformProxy`. It reads `wrangler.json`, `wrangler.jsonc` or `wrangler.toml` from the project
root and needs `wrangler` as a dependency. Local data is kept in `.wrangler/state`. Without
`wrangler` installed, dev starts with a warning and `env` is `undefined`.

For Pages, set the `nodejs_compat` compatibility flag in the project settings.

### Static files and API calls on Pages

The `cloudflare-pages` Worker hands a `GET` or `HEAD` request for a path that ends in a file
extension (`/logo.svg`) to the `ASSETS` binding. API and proxy paths also end in the endpoint name,
for example `/_noofpi/proxy/doofpi.me.getMe`, which looks like an extension. Paths under
`/_noofpi/` and the `doofpi` root (`doofpi.root`, with a `.` or `/` after it) are therefore never
treated as static files and always reach your app.

## GitHub Pages

`github-pages` is a client-only SPA by default (`ssr` is forced to `false`), because GitHub Pages only
serves files. To publish real HTML for your pages, mark them with `routeRules[...].prerender` and run
`noofpi generate` (or `noofpi build --preset github-pages`), see [Prerendering](/docs/guides/prerendering).
`cloudflare-pages` takes `noofpi generate` too: static files plus `_headers` and `_redirects`, without a Worker.

::Callout{type="warning" title="Static hosting limits"}
There is no server, so `doofpi.fetch` must be `dfetch`. `pfetch` and `sfetch` are not allowed, also in
`routeRules`, and neither is `lfetch` when the project has a `server/doofpi.ts`. `security` headers and
`csp` are not sent, nor are the `headers`, `redirect` and `cors` rules.
::

Unknown paths are served `404.html` (a copy of `index.html`), so deep links reach the client
router. For a project site (`user.github.io/<repo>/`) set the base path. The router uses it too.

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  build: { preset: "github-pages" },
  doofpi: { fetch: "dfetch", url: "https://api.example.com" },
  vite: { base: "/<repo>/" },
});
```

### GitHub Actions

```yaml [.github/workflows/deploy.yml]
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: oven-sh/setup-bun@v2
      - run: bun install
      - run: bun run build --preset github-pages
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .output/public

  deploy:
    runs-on: ubuntu-latest
    needs: build
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```
