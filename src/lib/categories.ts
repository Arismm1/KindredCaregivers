export interface Category {
  slug: string
  name: string
  blurb: string
  prompt: string
}

export const CATEGORIES: readonly Category[] = [
  {
    slug: 'vent-support',
    name: 'Vent & Support',
    blurb: 'A safe place to let it out. No fixing, just listening.',
    prompt: 'Had a rough day? Say it here.',
  },
  {
    slug: 'healthcare-navigation',
    name: 'Healthcare Navigation',
    blurb: 'Paperwork, appointments, insurance, and how to find your way through the system.',
    prompt: 'Share how you worked through the system (not medical advice).',
  },
  {
    slug: 'shared-experiences',
    name: 'Shared Experiences',
    blurb: 'Stories, small wins, and what daily caregiving life really looks like.',
    prompt: 'Tell us what your day-to-day looks like.',
  },
  {
    slug: 'respite-volunteers',
    name: 'Respite & Volunteers',
    blurb: 'Finding breaks, backup, and people who can lend a hand.',
    prompt: 'Ask about respite, or offer a bit of your time.',
  },
] as const

export function getCategory(slug: string): Category | undefined {
  return CATEGORIES.find((c) => c.slug === slug)
}

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug)
