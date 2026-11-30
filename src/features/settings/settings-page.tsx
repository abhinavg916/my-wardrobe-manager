import { useNavigate, useSearch } from '@tanstack/react-router'
import * as z from 'zod'
import { Page } from '@/components/layout/page'
import { Tab, Tabs, TabsList, TabsPanel } from '@/components/ui/choice'
import { useClosetData } from '../items/use-closet-data'
import { CategorySettings } from './category-settings'
import { OccasionSettings } from './occasion-settings'

const SETTINGS_TABS = ['categories', 'occasions'] as const
type SettingsTab = (typeof SETTINGS_TABS)[number]

export const settingsSearchSchema = z.object({
  tab: z.enum(SETTINGS_TABS).optional().catch(undefined),
})

export function SettingsPage() {
  const data = useClosetData()
  const { tab = 'categories' } = useSearch({ from: '/settings' })
  const navigate = useNavigate({ from: '/settings' })

  return (
    <Page bare title="Settings" subtitle="The lists your pieces and outfits are sorted into">
      <Tabs
        value={tab}
        onValueChange={(next: SettingsTab) =>
          void navigate({
            search: { tab: next === 'categories' ? undefined : next },
            replace: true,
          })
        }
      >
        <TabsList className="mb-8">
          <Tab value="categories">Categories · {data.categories.length}</Tab>
          <Tab value="occasions">Occasions · {data.occasions.length}</Tab>
        </TabsList>
        <TabsPanel value="categories" className="pt-0">
          <CategorySettings data={data} />
        </TabsPanel>
        <TabsPanel value="occasions" className="pt-0">
          <OccasionSettings data={data} />
        </TabsPanel>
      </Tabs>
    </Page>
  )
}
