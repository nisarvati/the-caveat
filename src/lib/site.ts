import { client } from './sanity'
import { siteSettingsQuery, allCategoriesQuery, allAuthorsQuery } from './queries'

// Memoised for the duration of a build so layout-level data is fetched once.
let cache: Promise<{ settings: any; categories: any[]; authors: any[] }> | null = null

export function getSiteData() {
  cache ??= Promise.all([
    client.fetch(siteSettingsQuery),
    client.fetch(allCategoriesQuery),
    client.fetch(allAuthorsQuery),
  ]).then(([settings, categories, authors]) => ({ settings: settings ?? {}, categories, authors }))
  return cache
}
