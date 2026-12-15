import { urlFor } from './sanity'

export function formatDate(iso: string, style: 'short' | 'long' = 'short') {
  return new Date(iso).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: style === 'long' ? 'long' : 'short',
    day: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

// Words across every body block (text and image captions). The one source of reading time.
export function readingTime(body: any[] | null | undefined) {
  const words = (body ?? [])
    .map((b) => (b.children ? b.children.map((c: any) => c.text ?? '').join('') : (b.caption ?? '')))
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length
  return Math.max(1, Math.ceil(words / 200))
}

// Never zero-padded in running text
export const countLabel = (n: number) => (n === 0 ? 'No essays yet' : n === 1 ? '1 essay' : `${n} essays`)
export const soFar = (n: number) => (n === 0 ? 'No essays yet.' : `${countLabel(n)} so far.`)

export const cleanTitle = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim()

export const img = (src: any, w: number, h: number) =>
  src ? urlFor(src).width(w).height(h).format('webp').url() : null

export const pad = (n: number) => String(n).padStart(2, '0')
