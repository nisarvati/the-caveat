// Fallback copy used when a siteSettings field is empty. Keep in sync with studio/scripts/seed-settings.mjs.
export const SITE_NAME = 'The Caveat'
export const TAGLINE = 'Law should be understood by the people it governs.'
export const DEFAULT_DESCRIPTION =
  'Research and commentary on Indian law and policy, written in plain language by law students. Free to read, no sponsors.'

export const defaults = {
  heroLines: ['Law should be', 'understood by the people', 'it governs'],
  heroHighlight: 'it governs',
  editorsNote: '',
  latestHeading: 'Latest essays',
  latestIntro:
    'New research and commentary on the laws and policies shaping everyday life in India.',
  aboutMission:
    'Too much good legal analysis sits behind journal paywalls or in language built to exclude. The Caveat exists to explain the laws and policies that shape everyday life in India clearly, carefully and in public.',
  aboutProcess:
    "Every essay is researched and drafted by one of us, reviewed by the other two, and published under the author's own name. We take no commissions and no sponsorship. We don't claim to be neutral, but we always show our working.",
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
export const countWord = (n: number) => NUMBER_WORDS[n] ?? String(n)

// Intro default with the writer count computed from Sanity, never hardcoded.
export function defaultIntro(authorCount: number) {
  const who =
    authorCount === 1 ? 'a law student' : authorCount > 1 ? `${countWord(authorCount)} law students` : 'law students'
  return `Research and commentary on Indian law and policy, written in plain language by ${who}. Free to read, no sponsors.`
}
