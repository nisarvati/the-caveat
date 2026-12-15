import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { visionTool } from '@sanity/vision'
import { schemaTypes } from './schemaTypes'

const SINGLETON_TYPES = ['siteSettings']

const shared = {
  projectId: 'gskqeg2x',

  schema: {
    types: schemaTypes,
    templates: (templates: any[]) => templates.filter(({ schemaType }) => !SINGLETON_TYPES.includes(schemaType)),
  },

  document: {
    actions: (input: any[], context: { schemaType: string }) =>
      SINGLETON_TYPES.includes(context.schemaType)
        ? input.filter(({ action }) => action && !['unpublish', 'delete', 'duplicate'].includes(action))
        : input,
  },
}

const plugins = (listTitle: string) => [
    structureTool({
      structure: (S) =>
        S.list()
          .title(listTitle)
          .items([
            S.listItem()
              .title('Site settings')
              .id('siteSettings')
              .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
            S.divider(),
            ...S.documentTypeListItems().filter(
              (item) => !SINGLETON_TYPES.includes(item.getId() ?? '')
            ),
          ]),
    }),
    visionTool(),
]

export default defineConfig([
  {
    ...shared,
    name: 'the-caveat',
    title: 'The Caveat',
    basePath: '/production',
    dataset: 'production',
    plugins: plugins('Content'),
  },
  {
    ...shared,
    name: 'the-caveat-development',
    title: 'The Caveat (development)',
    subtitle: 'Sample content only. Do not publish real essays here.',
    basePath: '/development',
    dataset: 'development',
    plugins: plugins('DEVELOPMENT: sample content'),
  },
])
