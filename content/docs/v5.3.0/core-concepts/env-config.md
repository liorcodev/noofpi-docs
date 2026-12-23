---
title: Environment Config
description: Settings the server reads at request time with envConfig and useEnvConfig, and NOOFPI_DOOFPI_URL.
---

# Environment Config

`envConfig` holds settings the server reads **at request time**, so you change them with an
environment variable, without a rebuild.

```ts [noofpi.config.ts]
export default defineNoofpiConfig({
  envConfig: {
    apiKey: "", // server only
    public: { gaId: "" }, // also sent to the browser
  },
});
```

```bash [.env]
NOOFPI_API_KEY=secret
NOOFPI_PUBLIC_GA_ID=G-123456
```

```vue
<script setup lang="ts">
const config = useEnvConfig(); // auto-imported

config.public.gaId; // the same on the server and in the browser
config.apiKey; // `undefined` in the browser
</script>
```

The keys are typed from the config.

## Variable Names

The values in the config are the defaults. A variable replaces one when it is set and not empty.

| Config key            | Environment variable    |
| --------------------- | ----------------------- |
| `envConfig.apiKey`    | `NOOFPI_API_KEY`        |
| `envConfig.apiURL`    | `NOOFPI_API_URL`        |
| `envConfig.public.gaId` | `NOOFPI_PUBLIC_GA_ID` |

On Cloudflare a Workers binding is read first, then `process.env`. The CLI loads your `.env*` files,
see [CLI](/docs/cli). Restart to apply a change to them.

noofpi fails at startup when:

- a value is not a string
- a key does not start with a letter, or holds anything but letters, digits and `_`
- two keys would be read from the same variable
- a key would be read from a variable noofpi reserves, such as `NOOFPI_DOOFPI_URL`, or a server-only
  key would be read from a `NOOFPI_PUBLIC_*` one

## Server-only Values

Only `public` is sent to the browser. The other keys are `undefined` there.

::Callout{type="warning" title="Do not leak secrets"}
Do not render a server-only value and do not put it in `useState` or `useAsyncData`, which reach the
browser. Keep the default of a secret empty in the config, because defaults are part of the server
build.
::

`useEnvConfig()` is a composable of the app: call it inside `setup()` or `app.runWithContext()`. In
`server/doofpi.ts` and server middleware, read `env` or `process.env` yourself.

## Static Builds

A static build has no server, so it keeps the values it was generated with.

## NOOFPI_DOOFPI_URL

`NOOFPI_DOOFPI_URL` replaces [`doofpi.url`](/docs/core-concepts/configuration) at request time for
`pfetch`, `sfetch` and `dfetch`, so one build can talk to another API.

```bash [.env]
NOOFPI_DOOFPI_URL=https://staging-api.example.com
```

It must be an absolute http or https URL, and only its origin is used. `doofpi.url` stays required in
the config, as the default.
