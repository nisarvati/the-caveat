# The Caveat

Independent legal policy blog. Astro (static) + Sanity. Plain CSS, no Tailwind.

## Develop

```sh
npm install
npm run dev            # site on http://localhost:4321
cd studio && npm install && npm run dev   # Studio on http://localhost:3333
```

Requires Node 22.12 or newer (Astro 6). Astro 7 needs Node 22.23.4+.

## Environment

Copy `.env.example` to `.env` and set `PUBLIC_SITE_URL` to the deployed URL (canonical links, sitemap, RSS and OG tags). The Sanity dataset is public, so no token is needed.

## First-time content setup

Seed the editable site copy once (never overwrites an existing document):

```sh
cd studio
npx sanity exec scripts/seed-settings.mjs --with-user-token
```

Then edit everything under **Site settings** in the Studio: headline, intro, editor's pick, About copy, contact email and socials. Writers, topics and essays are separate documents. Topic order is set with the optional `order` field on each category.

## Publishing (static site, rebuild on change)

The site is static, so a publish in Sanity must trigger a rebuild:

1. In Vercel: Project, Settings, Git, Deploy Hooks. Create a hook and copy its URL.
2. In Sanity (manage.sanity.io): project, API, Webhooks, Create webhook.
   - URL: the Vercel Deploy Hook URL
   - Dataset: `production`
   - Trigger on: Create, Update, Delete
   - Filter: `_type in ["post", "author", "category", "siteSettings"]`
   - Projection: leave empty, HTTP method POST

## Writing tips

Use Heading 2 for section titles in an essay body, not bold text.
