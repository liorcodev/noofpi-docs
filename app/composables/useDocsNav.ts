export interface DocsNavItem {
  title: string;
  slug: string;
  /** First version that has the page. Older versions hide it from the navigation. */
  since?: string;
}

export interface DocsNavGroup {
  group: string;
  items: DocsNavItem[];
}

export const DOCS_NAV: DocsNavGroup[] = [
  {
    group: 'Getting Started',
    items: [
      { title: 'Introduction', slug: 'introduction' },
      { title: 'Quick Start', slug: 'quick-start' },
      { title: 'Project Structure', slug: 'project-structure' },
      { title: 'CLI', slug: 'cli' }
    ]
  },
  {
    group: 'Core Concepts',
    items: [
      { title: 'Configuration', slug: 'core-concepts/configuration' },
      { title: 'Layouts', slug: 'core-concepts/layouts' },
      { title: 'Breadcrumb', slug: 'core-concepts/breadcrumb', since: 'v5.1.0' },
      { title: 'Environment Config', slug: 'core-concepts/env-config', since: 'v5.3.0' },
      { title: 'Request', slug: 'core-concepts/request', since: 'v5.3.0' },
      { title: 'Query Parameters', slug: 'core-concepts/route-query', since: 'v5.3.0' },
      { title: 'Loading Indicator', slug: 'core-concepts/loading-indicator', since: 'v5.3.0' },
      { title: 'Rendering & Route Rules', slug: 'core-concepts/rendering' },
      { title: 'Composables', slug: 'core-concepts/composables', since: 'v5.4.0' },
      { title: 'Auto-imports', slug: 'core-concepts/auto-imports' },
      { title: 'Head', slug: 'core-concepts/head' },
      { title: 'Error Pages', slug: 'core-concepts/error-pages' }
    ]
  },
  {
    group: 'doofpi',
    items: [
      { title: 'Fetch Modes', slug: 'doofpi/fetch-modes' },
      { title: 'Typed Routes', slug: 'doofpi/typed-routes' },
      { title: 'Data Fetching', slug: 'doofpi/data-fetching' },
      { title: 'Forms', slug: 'doofpi/forms' },
      { title: 'Error Handling', slug: 'doofpi/error-handling', since: 'v5.4.0' }
    ]
  },
  {
    group: 'Guides',
    items: [
      { title: 'Middleware', slug: 'guides/middleware' },
      { title: 'Plugins', slug: 'guides/plugins' },
      { title: 'Cookies', slug: 'guides/cookies' },
      { title: 'i18n', slug: 'guides/i18n' },
      { title: 'Security', slug: 'guides/security' },
      { title: 'Fonts', slug: 'guides/fonts' },
      { title: 'Images', slug: 'guides/images' },
      { title: 'SEO', slug: 'guides/seo', since: 'v2.0.0' },
      { title: 'Prerendering', slug: 'guides/prerendering', since: 'v3.0.0' },
      { title: 'Caching & Headers', slug: 'guides/caching-and-headers', since: 'v3.0.0' },
      { title: 'Streaming SSR', slug: 'guides/streaming', since: 'v3.0.0' },
      { title: 'Sessions', slug: 'guides/sessions', since: 'v3.0.0' },
      { title: 'Testing', slug: 'guides/testing', since: 'v5.0.0' },
      { title: 'Devtools', slug: 'guides/devtools' }
    ]
  },
  {
    group: 'Deployment',
    items: [{ title: 'Presets', slug: 'deployment/presets' }]
  },
  {
    group: 'More',
    items: [{ title: 'Comparison with Nuxt', slug: 'comparison' }]
  }
];
