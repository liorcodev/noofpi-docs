---
title: CLI
description: The noofpi commands (dev, build, generate, start, preview, prepare, typecheck) and their options.
---

# CLI

noofpi ships one binary with seven commands.

```bash
noofpi dev        # vite dev server with live reload
noofpi build      # -> .output/ (public/ + server/)
noofpi generate   # prerender pages -> static files in .output/public
noofpi start      # run the build
noofpi preview    # build, then run it
noofpi prepare    # generate .noofpi/ without starting a server
noofpi typecheck  # prepare, then vue-tsc --noEmit
```

In a scaffolded project these are wired to `bun dev`, `bun run build` and `bun run start`.

## Commands

| Command           | Description                                                                          |
| ----------------- | ------------------------------------------------------------------------------------ |
| `noofpi dev`      | Start the dev server with live reload                                                |
| `noofpi build`    | Build for production into `.output/`                                                 |
| `noofpi generate` | Prerender pages into static HTML files in `.output/public`, for `github-pages` or `cloudflare-pages`, see [Prerendering](/docs/guides/prerendering) |
| `noofpi start`    | Run the production build (run `noofpi build` first)                                  |
| `noofpi preview`  | Build, then run the production build. Only for the `node`, `bun`, `docker-node` and `docker-bun` presets |
| `noofpi prepare`  | Generate the `.noofpi/` type declarations, without starting a server                 |
| `noofpi typecheck`| Run `prepare`, then `vue-tsc --noEmit`. Arguments after `--` go to vue-tsc           |

`preview` is what you want to try the production build locally. With another preset it fails and
names the presets it can run (see [Deploy Presets](/docs/deployment/presets)).

### prepare and typecheck

`.noofpi/` is written by `dev` and `build`, so a fresh clone has no types until one of them ran.
Run `prepare` from a `postinstall` script so the editor and `vue-tsc` work right after the install:

```json [package.json]
{
  "scripts": {
    "postinstall": "noofpi prepare",
    "typecheck": "noofpi typecheck"
  }
}
```

`typecheck` needs `vue-tsc` and `typescript` in your project (`bun add -d vue-tsc typescript`). Pass
options to vue-tsc after `--`:

```bash
noofpi typecheck -- --incremental
```

## Options

| Option              | Applies to                  | Description                                                                |
| ------------------- | --------------------------- | -------------------------------------------------------------------------- |
| `--root <dir>`      | all commands                | Project root. Default: the current directory                               |
| `--port <port>`     | `dev`, `start`, `preview`   | Server port, an integer between 0 and 65535                                |
| `--host <host>`     | `dev`, `start`, `preview`   | Server host                                                                |
| `--open`            | `dev`, `start`, `preview`   | Open the browser once the server is ready                                  |
| `--preset <name>`   | `build`, `preview`, `generate` | Build target. Default: `build.preset` from the config, or `node`. `generate` needs `github-pages` or `cloudflare-pages` (default: `build.preset` when static, else `github-pages`) |
| `-h`, `--help`      |                             | Print the usage and exit                                                   |
| `-v`, `--version`   |                             | Print the noofpi version and exit                                          |

Options take a value after a space or an equals sign (`--port 4000`, `--port=4000`).

```bash
noofpi dev --port 4000 --open
noofpi build --preset bun
noofpi preview --preset node
noofpi start --root ./apps/web --host 127.0.0.1
```

A missing option value, an unknown option, an invalid `--port` or an unknown command prints the
reason and exits with code 1. `noofpi --help` exits with code 0. Run `noofpi` without a command to
print the usage.

## Environment variables

`noofpi start` and `noofpi preview` read `PORT` and `HOST`:

| Setting | Order of precedence                                              |
| ------- | ---------------------------------------------------------------- |
| Port    | `--port`, then `PORT`, then `devServer.port` (default `3000`)    |
| Host    | `--host`, then `HOST`, then `0.0.0.0`                            |

The standalone servers produced by the `node`, `bun`, `docker-node` and `docker-bun` presets also read `PORT` and `HOST`.

The CLI loads your `.env*` files into `process.env` before reading the config (using the `development` mode for `dev`, `prepare` and `typecheck`, and `production` otherwise). Variables already set in the shell win.

## Presets

`noofpi build --preset <name>` accepts `node`, `bun`, `docker-node`, `docker-bun`, `cloudflare-worker`, `cloudflare-pages` and `github-pages`. The flag wins over `build.preset`. See [Deploy Presets](/docs/deployment/presets).

::Callout{type="note"}
Every build starts from an empty `.output/` folder.
::
