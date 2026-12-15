import rss from '@astrojs/rss'
import { client } from '../lib/sanity'
import { allPostsQuery } from '../lib/queries'
import { SITE_NAME, DEFAULT_DESCRIPTION } from '../lib/defaults'
import { cleanTitle } from '../lib/utils'

export async function GET(context: any) {
  const posts = await client.fetch(allPostsQuery)

  return rss({
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    site: context.site,
    items: posts.map((post: any) => ({
      title: cleanTitle(post.title),
      pubDate: new Date(post.publishedAt),
      description: post.excerpt || '',
      link: `/blog/${post.slug.current}/`,
    })),
  })
}
