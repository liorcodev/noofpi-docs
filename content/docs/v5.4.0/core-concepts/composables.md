---
title: Composables
description: Every noofpi composable in one place, with a link to its docs.
---

# Composables

Every noofpi composable in one place. They are all [auto-imported](/docs/core-concepts/auto-imports).

## Data and State

| Composable         | What it does                        | Docs                                                      |
| ------------------ | ----------------------------------- | --------------------------------------------------------- |
| `useAsyncData`     | Loads async data on server and browser | [Data Fetching](/docs/doofpi/data-fetching#useasyncdata) |
| `useState`         | State shared by server and browser  | [Shared State](/docs/doofpi/data-fetching#shared-state)   |
| `useLoaderData`    | Reads the data of a route loader    | [Route Loaders](/docs/doofpi/data-fetching#route-loaders) |

## doofpi

| Composable        | What it does                        | Docs                                                        |
| ----------------- | ----------------------------------- | ----------------------------------------------------------- |
| `useDoofpi`       | The doofpi client                   | [Fetch Modes](/docs/doofpi/fetch-modes)                     |
| `useDoofpiFetch`  | Loads data with a doofpi call       | [Data Fetching](/docs/doofpi/data-fetching#usedoofpifetch)  |
| `useDoofpiAction` | Runs a call with pending and error state | [Data Fetching](/docs/doofpi/data-fetching#usedoofpiaction) |
| `useDoofpiImage`  | Shows an image from an API route    | [Data Fetching](/docs/doofpi/data-fetching#usedoofpiimage)  |

## Forms and Errors

| Composable              | What it does                         | Docs                                                           |
| ----------------------- | ------------------------------------ | -------------------------------------------------------------- |
| `useDoofpiForm`         | Form values, validation and submit   | [Forms](/docs/doofpi/forms)                                    |
| `useScrollToFirstError` | Scrolls to the first invalid field   | [Forms](/docs/doofpi/forms#scroll-to-the-first-error)          |
| `useErrorMessage`       | The text to show for an error        | [Error Handling](/docs/doofpi/error-handling#useerrormessage)  |
| `useError`              | The error shown by the error page    | [Error Pages](/docs/core-concepts/error-pages#api)             |

## Sessions and Cookies

| Composable   | What it does                              | Docs                                                     |
| ------------ | ----------------------------------------- | -------------------------------------------------------- |
| `useAuth`    | Signed-in user, `signIn` and `signOut`. You create it with `defineAuth` | [Sessions](/docs/guides/sessions#signing-in-and-out) |
| `useSession` | The exposed session data                  | [Sessions](/docs/guides/sessions#in-components)          |
| `useCookie`  | One cookie as a ref                       | [Cookies](/docs/guides/cookies#app-cookies)              |
| `useCookies` | The cookie jar                            | [Cookies](/docs/guides/cookies#app-cookies)              |

## Pages and Routing

| Composable            | What it does                    | Docs                                                      |
| --------------------- | ------------------------------- | --------------------------------------------------------- |
| `useLayout`           | Chooses the page layout         | [Layouts](/docs/core-concepts/layouts#choosing-a-layout)  |
| `useMiddleware`       | Runs named route middleware     | [Middleware](/docs/guides/middleware#route-middleware)    |
| `useRouteQuery`       | A query parameter as a ref      | [Query Parameters](/docs/core-concepts/route-query)       |
| `useBreadcrumb`       | Breadcrumb of the current route | [Breadcrumb](/docs/core-concepts/breadcrumb)              |
| `useLoadingIndicator` | Loading progress                | [Loading Indicator](/docs/core-concepts/loading-indicator) |

## Head and SEO

| Composable   | What it does                              | Docs                                            |
| ------------ | ----------------------------------------- | ----------------------------------------------- |
| `useHead`    | Title and head tags                       | [Head](/docs/core-concepts/head#per-page)       |
| `useSeoMeta` | Description, Open Graph and Twitter tags  | [Head](/docs/core-concepts/head#useseometa)     |

## Request and Config

| Composable          | What it does                  | Docs                                                        |
| ------------------- | ----------------------------- | ----------------------------------------------------------- |
| `useRequestURL`     | URL of the current request    | [Request](/docs/core-concepts/request#userequesturl)        |
| `useRequestHeaders` | Headers of the request        | [Request](/docs/core-concepts/request#userequestheaders)    |
| `useRequest`        | The incoming `Request` on the server | [Request](/docs/core-concepts/request#userequest)    |
| `useEnvConfig`      | Values from `envConfig`       | [Environment Config](/docs/core-concepts/env-config)        |

## i18n

| Composable            | What it does                   | Docs                                              |
| --------------------- | ------------------------------ | ------------------------------------------------- |
| `useI18n`             | Translates and sets the locale | [i18n](/docs/guides/i18n#using-messages)          |
| `useTranslatedSchema` | Translates validation messages | [i18n](/docs/guides/i18n#validation-messages)     |
