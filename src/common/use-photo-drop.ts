import type { DragEvent } from 'react'
import { useState } from 'react'
import type { Item } from '#shared/model/schema.ts'
import { toast } from '@/components/ui/toast'
import { errorMessage, uploadImage } from '@/lib/api/client'
import { usePatchItem } from '@/lib/api/queries'
import { plural } from '@/lib/format'
import { readOnly } from '@/lib/read-only'

const imagesOf = (files: FileList | readonly File[] | null | undefined) =>
  [...(files ?? [])].filter((file) => file.type.startsWith('image/'))

const carriesFiles = (event: DragEvent) => event.dataTransfer.types.includes('Files')

export function usePhotoDrop(item: Item) {
  const patchItem = usePatchItem()
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)

  const addPhotos = async (files: FileList | readonly File[] | null | undefined) => {
    const images = imagesOf(files)
    if (images.length === 0 || readOnly) return
    setUploading(true)
    try {
      const ids = await Promise.all(images.map((file) => uploadImage(file)))
      patchItem.mutate(
        { id: item.id, patch: { imageIds: [...item.imageIds, ...ids] } },
        {
          onSuccess: () => toast.success(`Added ${plural(ids.length, 'photo')} to “${item.name}”`),
        },
      )
    } catch (error) {
      toast.error('Could not add the photo', { description: errorMessage(error) })
    } finally {
      setUploading(false)
    }
  }

  const dropProps = readOnly
    ? {}
    : {
        onDragOver: (event: DragEvent) => {
          if (!carriesFiles(event)) return
          event.preventDefault()
          setDragging(true)
        },
        onDragLeave: () => setDragging(false),
        onDrop: (event: DragEvent) => {
          if (!carriesFiles(event)) return
          event.preventDefault()
          setDragging(false)
          void addPhotos(event.dataTransfer.files)
        },
      }

  return { dragging, uploading, dropProps, addPhotos }
}
