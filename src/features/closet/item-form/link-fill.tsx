import { maxBy } from 'es-toolkit'
import { Link2 } from 'lucide-react'
import { useState } from 'react'
import type { Brand, ColorFamily } from '#shared/model/schema.ts'
import { COLOR_FAMILIES } from '#shared/model/schema.ts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/field'
import { toast } from '@/components/ui/toast'
import { api, errorMessage } from '@/lib/api/client'
import { colorFamilyLabels } from '@/common/labels'

export type ProductDraft = {
  link: string
  productName?: string
  brand?: string
  articleNo?: string
  price?: number
  color?: string
  materials: string[]
  imageIds: string[]
}

export function matchBrand(name: string | undefined, brands: readonly Brand[]) {
  if (!name) return undefined
  const wanted = name.toLowerCase()
  return maxBy(
    brands.filter((brand) => wanted.includes(brand.name.toLowerCase())),
    (brand) => brand.name.length,
  )
}

export function matchFamily(color: string | undefined): ColorFamily | undefined {
  if (!color) return undefined
  const wanted = color.toLowerCase()
  return COLOR_FAMILIES.find((family) => wanted.includes(colorFamilyLabels[family].toLowerCase()))
}

export function LinkFill({ onFill }: { onFill: (draft: ProductDraft) => void }) {
  const [url, setUrl] = useState('')
  const [reading, setReading] = useState(false)

  const read = async () => {
    if (!url.trim()) return
    setReading(true)
    try {
      onFill(await api.post<ProductDraft>('/imports/product', { url: url.trim() }))
      setUrl('')
    } catch (error) {
      toast.error('Couldn’t fill from that link', { description: errorMessage(error) })
    } finally {
      setReading(false)
    }
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex-1">
        <Input
          icon={Link2}
          value={url}
          onValueChange={setUrl}
          placeholder="Paste a product link to fill this in"
          aria-label="Product link"
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              void read()
            }
          }}
        />
      </div>
      <Button disabled={!url.trim() || reading} onClick={() => void read()}>
        {reading ? 'Reading…' : 'Fill'}
      </Button>
    </div>
  )
}
