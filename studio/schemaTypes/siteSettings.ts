import { defineType, defineField } from 'sanity'

export default defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  fields: [
    defineField({
      name: 'heroLines',
      title: 'Homepage headline (one line per row)',
      type: 'array',
      of: [{ type: 'string' }],
      validation: (rule) => rule.min(2).max(4),
    }),
    defineField({
      name: 'heroHighlight',
      title: 'Highlighted headline line',
      description: 'Must match one of the headline lines exactly. It gets the gold band.',
      type: 'string',
      validation: (rule) =>
        rule.custom((value, context) => {
          const lines = ((context.document as any)?.heroLines ?? []) as string[]
          if (!value) return true
          return lines.some((l) => l?.trim().toLowerCase() === value.trim().toLowerCase())
            ? true
            : 'Must match one of the headline lines'
        }),
    }),
    defineField({
      name: 'intro',
      title: 'Intro paragraph',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.max(220),
    }),
    defineField({
      name: 'editorsPick',
      title: "Editor's pick",
      description: 'Leave empty to feature the latest post.',
      type: 'reference',
      to: [{ type: 'post' }],
    }),
    defineField({
      name: 'editorsNote',
      title: "Editor's note",
      description: 'One line on why this essay was picked.',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.max(160),
    }),
    defineField({
      name: 'latestHeading',
      title: 'Latest essays: heading',
      type: 'string',
      initialValue: 'Latest essays',
    }),
    defineField({
      name: 'latestIntro',
      title: 'Latest essays: intro',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.max(160),
    }),
    defineField({
      name: 'writersNote',
      title: 'Why we started (above the writers)',
      type: 'string',
    }),
    defineField({
      name: 'aboutMission',
      title: 'About: mission',
      type: 'array',
      of: [{ type: 'block', styles: [{ title: 'Normal', value: 'normal' }], lists: [] }],
    }),
    defineField({
      name: 'aboutProcess',
      title: 'About: how we work',
      type: 'array',
      of: [{ type: 'block', styles: [{ title: 'Normal', value: 'normal' }], lists: [] }],
    }),
    defineField({
      name: 'contactEmail',
      title: 'Contact email',
      type: 'string',
    }),
    defineField({
      name: 'socials',
      title: 'Social links',
      type: 'object',
      fields: [
        { name: 'linkedin', title: 'LinkedIn URL', type: 'url' },
        { name: 'x', title: 'X URL', type: 'url' },
        { name: 'instagram', title: 'Instagram URL', type: 'url' },
      ],
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
})
