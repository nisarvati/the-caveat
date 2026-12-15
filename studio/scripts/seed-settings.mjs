// Seeds the siteSettings singleton with default copy. Safe to re-run: it never overwrites an existing document.
// Run from /studio:  npx sanity exec scripts/seed-settings.mjs --with-user-token
import { getCliClient } from 'sanity/cli'

const client = getCliClient({ apiVersion: '2024-01-01' })

const para = (key, text) => ({
  _type: 'block',
  _key: key,
  style: 'normal',
  markDefs: [],
  children: [{ _type: 'span', _key: `${key}s`, text, marks: [] }],
})

const doc = {
  _id: 'siteSettings',
  _type: 'siteSettings',
  heroLines: ['Law should be', 'understood by the people', 'it governs'],
  heroHighlight: 'it governs',
  editorsNote: 'A routine-looking rate cut, read in context.',
  latestHeading: 'Latest essays',
  latestIntro: 'New research and commentary on the laws and policies shaping everyday life in India.',
  aboutMission: [
    para(
      'm1',
      'Too much good legal analysis sits behind journal paywalls or in language built to exclude. The Caveat exists to explain the laws and policies that shape everyday life in India clearly, carefully and in public.'
    ),
  ],
  aboutProcess: [
    para(
      'p1',
      "Every essay is researched and drafted by one of us, reviewed by the other two, and published under the author's own name. We take no commissions and no sponsorship. We don't claim to be neutral, but we always show our working."
    ),
  ],
}

const result = await client.createIfNotExists(doc)
// An older settings document may predate these fields. Fill them only if empty.
await client
  .patch('siteSettings')
  .setIfMissing({ latestHeading: doc.latestHeading, latestIntro: doc.latestIntro })
  .commit()
console.log('siteSettings ready:', result._id)
