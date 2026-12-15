// Idempotent seed for The Caveat. Never deletes anything.
//
//   npm run seed:prod -- --dry-run     show what would change
//   npm run seed:prod                  real content only
//   npm run seed:dev                   real content plus [Sample] content
//
// Needs SANITY_API_WRITE_TOKEN in studio/.env.local.
import { readFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { getCliClient } from 'sanity/cli'

const args = process.argv.slice(2)
const dataset = args[args.indexOf('--dataset') + 1]
const dryRun = args.includes('--dry-run')
if (!args.includes('--dataset') || !['production', 'development'].includes(dataset)) {
  throw new Error('Pass --dataset production or --dataset development')
}
const isDev = dataset === 'development'

const readToken = () => {
  if (process.env.SANITY_API_WRITE_TOKEN) return process.env.SANITY_API_WRITE_TOKEN
  const line = readFileSync('.env.local', 'utf8')
    .split('\n')
    .find((l) => l.startsWith('SANITY_API_WRITE_TOKEN='))
  return line?.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')
}
const token = readToken()
if (!token) throw new Error('SANITY_API_WRITE_TOKEN is missing from studio/.env.local')

const base = getCliClient({ apiVersion: '2024-01-01' }).withConfig({ token, useCdn: false, perspective: 'raw' })
const client = base.withConfig({ dataset })
const source = base.withConfig({ dataset: 'production' })

// ---------- real content ----------

const block = (key: string, text: string, style = 'normal') => ({
  _type: 'block',
  _key: key,
  style,
  markDefs: [],
  children: [{ _type: 'span', _key: `${key}s`, text, marks: [] }],
})

const RBI_SLUG = 'why-rbi-s-latest-rate-cut-matters-more-than-you-think'
const CATEGORY_ORDER: Record<string, number> = { 'constitutional-law': 1, 'current-affairs': 2, finance: 3 }

const SETTINGS: Record<string, any> = {
  heroLines: ['Law should be', 'understood by the people', 'it governs'],
  heroHighlight: 'it governs',
  intro:
    'Research and commentary on Indian law and policy, written in plain language by three law students. Free to read, no sponsors.',
  latestHeading: 'Latest essays',
  latestIntro: 'New research and commentary on the laws and policies shaping everyday life in India.',
  editorsNote: 'A routine-looking rate cut, read in context.',
  aboutMission: [
    block(
      'm1',
      'Too much good legal analysis sits behind journal paywalls or in language built to exclude. The Caveat exists to explain the laws and policies that shape everyday life in India clearly, carefully and in public.'
    ),
  ],
  aboutProcess: [
    block(
      'p1',
      "Every essay is researched and drafted by one of us, reviewed by the other two, and published under the author's own name. We take no commissions and no sponsorship. We don't claim to be neutral, but we always show our working."
    ),
  ],
}

// Bold-only paragraphs that are really section headings
const fakeHeadings = (body: any[] = []) =>
  body.filter(
    (b) =>
      b._type === 'block' &&
      b.style === 'normal' &&
      !b.listItem &&
      b.children?.length === 1 &&
      b.children[0]._type === 'span' &&
      b.children[0].marks?.length === 1 &&
      b.children[0].marks[0] === 'strong'
  )

// ---------- reporting ----------

const report = { create: [] as string[], patch: [] as string[], skip: [] as string[], warn: [] as string[] }
const isEmpty = (v: any) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)

async function loadExisting(): Promise<{ docs: any[]; missing: boolean }> {
  try {
    return { docs: await client.fetch('*[_type in ["siteSettings", "category", "author", "post"]]'), missing: false }
  } catch (err: any) {
    if (/dataset.*not found/i.test(err.message)) return { docs: [], missing: true }
    throw err
  }
}

const isDraft = (id: string) => id.startsWith('drafts.') || id.startsWith('versions.')
const findDoc = (docs: any[], type: string, id: string, slug?: string) =>
  docs.find((d) => d._type === type && !isDraft(d._id) && (d._id === id || (slug && d.slug?.current === slug)))
const hasDraft = (docs: any[], id: string) => docs.some((d) => isDraft(d._id) && d._id.endsWith(`.${id}`))

async function create(doc: any, label: string, extra?: () => Promise<Record<string, any>>) {
  if (!isDev && doc._id.startsWith('sample-')) throw new Error('Refusing to write sample content to production')
  report.create.push(label)
  if (dryRun) return
  await client.createIfNotExists({ ...doc, ...(extra ? await extra() : {}) })
}

// ---------- production: real content only ----------

async function seedProduction(docs: any[]) {
  const post = docs.find((d) => d._type === 'post' && !isDraft(d._id) && d.slug?.current === RBI_SLUG)

  const settings = findDoc(docs, 'siteSettings', 'siteSettings')
  const wanted = { ...SETTINGS, ...(post && { editorsPick: { _type: 'reference', _ref: post._id } }) }
  if (!post) report.warn.push('RBI post not found, so no Editor’s pick will be set')
  if (hasDraft(docs, 'siteSettings')) {
    report.warn.push('siteSettings has an unpublished draft: left alone. Publish or discard it, then re-run.')
  } else if (!settings) {
    await create({ _id: 'siteSettings', _type: 'siteSettings', ...wanted }, `siteSettings (${Object.keys(wanted).join(', ')})`)
  } else {
    const empty = Object.fromEntries(Object.entries(wanted).filter(([k]) => isEmpty(settings[k])))
    if (Object.keys(empty).length === 0) report.skip.push('siteSettings: every field already filled')
    else {
      report.patch.push(`siteSettings: fill empty fields ${Object.keys(empty).join(', ')}`)
      if (!dryRun) await client.patch(settings._id).ifRevisionId(settings._rev).set(empty).commit()
    }
  }

  for (const [slug, order] of Object.entries(CATEGORY_ORDER)) {
    const cat = docs.find((d) => d._type === 'category' && !isDraft(d._id) && d.slug?.current === slug)
    if (!cat) report.warn.push(`category ${slug} not found`)
    else if (hasDraft(docs, cat._id)) report.warn.push(`category ${slug} has an unpublished draft: left alone`)
    else if (!isEmpty(cat.order)) report.skip.push(`category ${slug}: order is already ${cat.order}`)
    else {
      report.patch.push(`category ${slug}: order → ${order}`)
      if (!dryRun) await client.patch(cat._id).ifRevisionId(cat._rev).set({ order }).commit()
    }
  }

  if (!post) return
  const headings = fakeHeadings(post.body)
  if (hasDraft(docs, post._id)) report.warn.push('RBI post has an unpublished draft: headings left alone')
  else if (headings.length === 0) report.skip.push('RBI post: no fake headings left')
  else {
    report.patch.push(
      [
        `RBI post body (only if still at revision ${post._rev}):`,
        ...headings.map(
          (b) =>
            `        "${b.children[0].text}"\n          before: style=normal, marks=[strong]\n          after:  style=h2, marks=[]`
        ),
      ].join('\n')
    )
    if (!dryRun) {
      const set = Object.fromEntries(
        headings.flatMap((b) => [
          [`body[_key=="${b._key}"].style`, 'h2'],
          [`body[_key=="${b._key}"].children[_key=="${b.children[0]._key}"].marks`, []],
        ])
      )
      await client.patch(post._id).ifRevisionId(post._rev).set(set).commit()
    }
  }
}

// ---------- development: copies of the real documents, then samples ----------

async function copyImage(field: any) {
  const ref: string | undefined = field?.asset?._ref
  if (!ref) return field
  const [, id, dims, ext] = ref.split('-')
  const { projectId } = source.config()
  const res = await fetch(`https://cdn.sanity.io/images/${projectId}/production/${id}-${dims}.${ext}`)
  if (!res.ok) throw new Error(`Could not download ${ref}: ${res.status}`)
  const asset = await client.assets.upload('image', Buffer.from(await res.arrayBuffer()), {
    filename: `${id}.${ext}`,
  })
  return { ...field, asset: { _type: 'reference', _ref: asset._id } }
}

async function copyReal(docs: any[]) {
  const real: any[] = await source.fetch(
    '*[!(_id in path("drafts.**")) && !(_id in path("versions.**")) && _type in ["siteSettings", "category", "author", "post"]]'
  )
  const pick = [
    ...real.filter((d) => d._type === 'category' && d.slug.current in CATEGORY_ORDER),
    ...real.filter((d) => d._type === 'author' && d.slug.current === 'vati-nisar'),
    ...real.filter((d) => d._type === 'post' && d.slug.current === RBI_SLUG),
  ]
  const rbi = pick.find((d) => d._type === 'post')
  // Same result whether or not production has been seeded yet
  const settings = {
    _id: 'siteSettings',
    _type: 'siteSettings',
    ...SETTINGS,
    ...(rbi && { editorsPick: { _type: 'reference', _ref: rbi._id } }),
    ...real.find((d) => d._id === 'siteSettings'),
  }

  for (const original of [...pick, settings]) {
    const { _rev, _createdAt, _updatedAt, _system, ...doc } = original
    const label = `${doc._type} ${doc.slug?.current ?? ''} (copy of the real one)`
    if (findDoc(docs, doc._type, doc._id, doc.slug?.current)) {
      report.skip.push(`${doc._type} ${doc.slug?.current ?? ''}: already there`)
      continue
    }
    if (doc._type === 'category') doc.order ??= CATEGORY_ORDER[doc.slug.current]
    if (doc._type === 'post') {
      const fake = new Set(fakeHeadings(doc.body).map((b) => b._key))
      doc.body = doc.body.map((b: any) =>
        fake.has(b._key) ? { ...b, style: 'h2', children: [{ ...b.children[0], marks: [] }] } : b
      )
    }
    await create(doc, label, async () => ({
      ...(doc.coverImage && { coverImage: await copyImage(doc.coverImage) }),
      ...(doc.photo && { photo: await copyImage(doc.photo) }),
    }))
  }

  return {
    rbiAuthor: pick.find((d) => d._type === 'author')?._id,
    categoryIds: Object.fromEntries(pick.filter((d) => d._type === 'category').map((d) => [d.slug.current, d._id])),
  }
}

// A minimal PNG of flat colour blocks, so no image library is needed
function cover(n: number) {
  const palette = ['090D15', 'EACC85', 'E4DFD4', 'D6D3CE', 'EAC088', '564839'].map((h) => Buffer.from(h, 'hex'))
  const [w, h] = n % 3 === 2 ? [1200, 900] : [900, 1200]
  const colour = (i: number) => palette[(n + i) % palette.length]
  const rects = [
    [0, 0, 1, 1, 0],
    [0.08 + (n % 3) * 0.06, 0.1, 0.5, 0.42, 2],
    [0.46, 0.38 + (n % 4) * 0.05, 0.42, 0.44, 3],
    [0.14, 0.72, 0.3 + (n % 5) * 0.08, 0.14, 1],
  ]
  const rows = Buffer.alloc((w * 3 + 1) * h)
  for (const [x, y, rw, rh, c] of rects) {
    for (let py = Math.floor(y * h); py < Math.min(h, Math.floor((y + rh) * h)); py++) {
      const start = py * (w * 3 + 1) + 1
      rows.fill(colour(c), start + Math.floor(x * w) * 3, start + Math.min(w, Math.floor((x + rw) * w)) * 3)
    }
  }
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(rows)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const SAMPLE_CATEGORIES = [
  ['criminal-justice', 'Criminal Justice', 'Police powers, bail, trials and prisons.', 4],
  ['environment', 'Environment', 'Forests, air, water and the law that is meant to protect them.', 5],
  ['tech-privacy', 'Tech & Privacy', 'Data, platforms, surveillance and digital rights.', 6],
  ['human-rights', 'Human Rights', 'Dignity, equality and the institutions that enforce them.', 7],
] as const

const SAMPLE_AUTHORS = [
  ['writer-two', '[Sample] Writer Two', 'Sample writer for layout testing. Interested in courts and digital rights.'],
  ['writer-three', '[Sample] Writer Three', 'Sample writer for layout testing. Follows environmental and criminal law.'],
] as const

// [slug, title, category, author (0 = real writer), publishedAt, excerpt]
const SAMPLE_POSTS: [string, string, string, number, string, string][] = [
  ['basic-structure', 'What the basic structure doctrine actually protects', 'constitutional-law', 0, '2026-12-02', 'Parliament can amend the Constitution, but not without limit. A plain guide to where that limit sits and why it matters.'],
  ['dpdp-consent', 'Consent under the data protection law: what you are agreeing to', 'tech-privacy', 1, '2026-10-21', 'Every app asks for permission. We look at what the law expects that request to say, and what you can take back.'],
  ['default-bail', 'Default bail: the right that runs on a clock', 'criminal-justice', 2, '2026-09-08', 'When an investigation overruns its time limit, an accused person may be entitled to release. The details decide everything.'],
  ['article-21', 'How Article 21 grew from a few words into many rights', 'constitutional-law', 1, '2026-07-19', 'Life and personal liberty now reach privacy, health and more. How courts read so much into one short sentence.'],
  ['forest-clearance', 'Who decides when a forest can be cleared?', 'environment', 2, '2026-05-30', 'A project on forest land passes through several approvals. We map who signs what, and where local voices come in.'],
  ['intermediary-rules', 'Takedown notices and the limits of safe harbour', 'tech-privacy', 0, '2026-03-14', 'Platforms are shielded from liability only on conditions. What happens to a post when a notice arrives.'],
  ['governor-assent', 'Can a Governor sit on a bill indefinitely?', 'constitutional-law', 2, '2026-01-26', 'State legislatures pass bills, but they become law only with assent. The constitutional text and the friction around it.'],
  ['internet-shutdowns', 'Internet shutdowns and the test of proportionality', 'tech-privacy', 1, '2025-12-05', 'Cutting off a region is a drastic step. The questions an order has to answer before it can be justified.'],
  ['clean-air', 'Is clean air something you can claim in court?', 'environment', 0, '2025-10-11', 'Smog returns every winter. We look at how a right to a healthy environment has been argued, and what it can deliver.'],
  ['anti-defection', 'The anti-defection law, forty years on', 'constitutional-law', 2, '2025-08-23', 'It was meant to stop legislators switching sides for gain. Whether it does, and what it costs independent judgment.'],
  ['aadhaar-limits', 'Where Aadhaar can be demanded, and where it cannot', 'tech-privacy', 1, '2025-06-28', 'A number meant for welfare delivery turns up everywhere. A short guide to when you may say no.'],
]

const sampleBody = (title: string, excerpt: string) => [
  block('a', `This is sample text for testing layouts, not legal analysis. ${excerpt}`),
  block('b', 'The question sounds technical, but it reaches ordinary life quickly. A rule written for officials often decides what a tenant, a worker or a student can actually do on a given day.'),
  block('c', 'Where the law stands', 'h2'),
  block('d', `Any account of "${title.toLowerCase()}" starts with the text of the statute, then turns to how courts and departments have applied it. The two do not always match.`),
  block('e', 'A sample pull quote: a right that is hard to use is only half a right.', 'blockquote'),
  block('f', 'For readers, the practical step is to find the authority that decides, the time limit that applies and the record you are entitled to see. The rest of this placeholder exists to give the page a realistic length.'),
]

async function seedSamples(docs: any[], real: { rbiAuthor?: string; categoryIds: Record<string, string> }) {
  if (!isDev) throw new Error('Samples belong in development only')
  const categoryIds = { ...real.categoryIds }
  const authorIds = [real.rbiAuthor]

  for (const [slug, title, description, order] of SAMPLE_CATEGORIES) {
    const id = `sample-category-${slug}`
    const found = findDoc(docs, 'category', id, slug)
    categoryIds[slug] = found?._id ?? id
    if (found) report.skip.push(`category ${slug}: already there`)
    else
      await create(
        { _id: id, _type: 'category', title: `[Sample] ${title}`, slug: { _type: 'slug', current: slug }, description, order },
        `category [Sample] ${title} (order ${order})`
      )
  }

  for (const [slug, name, bio] of SAMPLE_AUTHORS) {
    const id = `sample-author-${slug}`
    const found = findDoc(docs, 'author', id, slug)
    authorIds.push(found?._id ?? id)
    if (found) report.skip.push(`author ${slug}: already there`)
    else await create({ _id: id, _type: 'author', name, bio, slug: { _type: 'slug', current: slug } }, `author ${name}`)
  }

  for (const [i, [slug, title, category, author, date, excerpt]] of SAMPLE_POSTS.entries()) {
    const id = `sample-post-${slug}`
    if (findDoc(docs, 'post', id, `sample-${slug}`)) {
      report.skip.push(`post ${slug}: already there`)
      continue
    }
    await create(
      {
        _id: id,
        _type: 'post',
        title: `[Sample] ${title}`,
        slug: { _type: 'slug', current: `sample-${slug}` },
        excerpt,
        publishedAt: `${date}T09:00:00.000Z`,
        author: { _type: 'reference', _ref: authorIds[author] },
        category: { _type: 'reference', _ref: categoryIds[category] },
        body: sampleBody(title, excerpt),
      },
      `post [Sample] ${title}  [${category}, ${date}]`,
      async () => {
        const asset = await client.assets.upload('image', cover(i), { filename: `${id}.png` })
        return {
          coverImage: {
            _type: 'image',
            asset: { _type: 'reference', _ref: asset._id },
            hotspot: { _type: 'sanity.imageHotspot', x: 0.35 + (i % 3) * 0.15, y: 0.4, width: 0.4, height: 0.4 },
            crop: { _type: 'sanity.imageCrop', top: 0, bottom: 0, left: 0, right: 0 },
          },
        }
      }
    )
  }
}

async function main() {
  const { docs, missing } = await loadExisting()
  if (missing && !dryRun) {
    throw new Error('Create the dataset first: npx sanity dataset create development --visibility public')
  }
  if (isDev) await seedSamples(docs, await copyReal(docs))
  else await seedProduction(docs)

  console.log(`\n${dryRun ? 'DRY RUN, nothing written' : 'DONE'}: dataset "${dataset}"`)
  if (missing) console.log('  The dataset does not exist yet and must be created (public).')
  for (const [name, list] of Object.entries(report)) {
    console.log(`  ${name.toUpperCase()} (${list.length})`)
    for (const line of list) console.log(`    - ${line}`)
  }
}

main().catch((err) => {
  console.error(String(err.message ?? err).replaceAll(token, '***'))
  process.exit(1)
})
