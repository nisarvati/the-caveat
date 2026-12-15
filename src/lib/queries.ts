// All posts, newest first
export const allPostsQuery = `
  *[_type == "post"] | order(publishedAt desc) {
    _id,
    title,
    slug,
    excerpt,
    coverImage,
    publishedAt,
    author->{ name, slug, photo },
    category->{ title, slug }
  }
`

// Single post by slug
export const postBySlugQuery = `
  *[_type == "post" && slug.current == $slug][0] {
    _id,
    title,
    slug,
    excerpt,
    coverImage,
    publishedAt,
    body,
    author->{ name, slug, photo, bio, linkedin },
    category->{ title, slug }
  }
`

// All categories
export const allCategoriesQuery = `
  *[_type == "category"] | order(order asc, title asc) {
    _id,
    title,
    slug,
    description,
    order,
    "postCount": count(*[_type == "post" && references(^._id)])
  }
`

// Posts filtered by category
export const postsByCategoryQuery = `
  *[_type == "post" && category->slug.current == $slug] | order(publishedAt desc) {
    _id,
    title,
    slug,
    excerpt,
    coverImage,
    publishedAt,
    author->{ name, slug, photo },
    category->{ title, slug }
  }
`

// All authors
export const allAuthorsQuery = `
  *[_type == "author"] | order(name asc) {
    _id,
    name,
    slug,
    photo,
    bio,
    linkedin
  }
`

// Posts filtered by author
export const postsByAuthorQuery = `
  *[_type == "post" && author->slug.current == $slug] | order(publishedAt desc) {
    _id,
    title,
    slug,
    excerpt,
    coverImage,
    publishedAt,
    author->{ name, slug, photo },
    category->{ title, slug }
  }
`

// Latest N posts (for homepage)
export const latestPostsQuery = `
  *[_type == "post"] | order(publishedAt desc) [0...$limit] {
    _id,
    title,
    slug,
    excerpt,
    coverImage,
    publishedAt,
    author->{ name, slug, photo },
    category->{ title, slug }
  }
`

// Site settings singleton
export const siteSettingsQuery = `
  *[_type == "siteSettings" && _id == "siteSettings"][0] {
    heroLines,
    heroHighlight,
    intro,
    editorsNote,
    writersNote,
    latestHeading,
    latestIntro,
    aboutMission,
    aboutProcess,
    contactEmail,
    socials,
    "editorsPickId": editorsPick._ref
  }
`

// Editor's pick (null when none is set; callers fall back to the latest post)
export const editorsPickQuery = `
  *[_type == "siteSettings" && _id == "siteSettings"][0].editorsPick-> {
    _id,
    title,
    slug,
    excerpt,
    coverImage,
    publishedAt,
    body,
    author->{ name, slug, photo },
    category->{ title, slug }
  }
`

// Posts in the same category, excluding one (for "More in {topic}")
export const morePostsInCategoryQuery = `
  *[_type == "post" && category->slug.current == $category && slug.current != $slug] | order(publishedAt desc) [0...3] {
    _id,
    title,
    slug,
    excerpt,
    coverImage,
    publishedAt,
    author->{ name, slug, photo },
    category->{ title, slug }
  }
`

// Homepage bookshelf: every category with its essay count and two latest essays
export const shelfQuery = `
  *[_type == "category"] | order(coalesce(order, 9999) asc, title asc) {
    _id,
    title,
    slug,
    description,
    "postCount": count(*[_type == "post" && category._ref == ^._id]),
    "latest": *[_type == "post" && category._ref == ^._id] | order(publishedAt desc) [0...2] { title, slug, publishedAt }
  }
`
