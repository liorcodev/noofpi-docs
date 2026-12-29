// List versions newest-first; the first entry is treated as "latest".
export const DOCS_VERSIONS = [
  'v5.5.0',
  'v5.4.1',
  'v5.4.0',
  'v5.3.1',
  'v5.3.0',
  'v5.2.0',
  'v5.1.0',
  'v5.0.0',
  'v4.3.0',
  'v4.2.2',
  'v4.2.1',
  'v4.2.0',
  'v4.1.0',
  'v4.0.0',
  'v3.2.2',
  'v3.2.1',
  'v3.2.0',
  'v3.1.0',
  'v3.0.0',
  'v2.0.1',
  'v2.0.0',
  'v1.2.0',
  'v1.1.2',
  'v1.1.1',
  'v1.1.0',
  'v1.0.0'
] as const;
export type DocsVersion = (typeof DOCS_VERSIONS)[number];
export const LATEST_VERSION: DocsVersion = DOCS_VERSIONS[0]!;

/**
 * Returns the versions that should be checked as fallbacks for `version`,
 * ordered from the requested version down to the oldest.
 */
export function getFallbackChain(version: string): string[] {
  const idx = (DOCS_VERSIONS as readonly string[]).indexOf(version);
  if (idx === -1) return [...DOCS_VERSIONS];
  return (DOCS_VERSIONS as readonly string[]).slice(idx);
}

/** Whether `version` includes a page added in `since` (versions are listed newest-first). */
export function hasPageSince(version: string, since?: string): boolean {
  if (!since) return true;
  const versions = DOCS_VERSIONS as readonly string[];
  const current = versions.indexOf(version);
  return current !== -1 && current <= versions.indexOf(since);
}

export function useDocsVersion() {
  const route = useRoute();

  const currentVersion = computed<DocsVersion>(() => {
    const segments = route.path.split('/').filter(Boolean);
    const v = segments[1];
    return (DOCS_VERSIONS as readonly string[]).includes(v ?? '')
      ? (v as DocsVersion)
      : LATEST_VERSION;
  });

  function versionedPath(slug: string, version?: string): string {
    const v = version ?? currentVersion.value;
    return `/docs/${v}/${slug}`;
  }

  return {
    currentVersion,
    versions: DOCS_VERSIONS,
    latestVersion: LATEST_VERSION,
    versionedPath
  };
}
