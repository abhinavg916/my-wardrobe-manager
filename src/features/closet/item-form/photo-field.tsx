import { ImagePlus, Star, X } from 'lucide-react'
import type { DragEvent } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Spinner } from '@/components/ui/display'
import { toast } from '@/components/ui/toast'
import { errorMessage, thumbnailUrl, uploadImage } from '@/lib/api/client'
import { cn } from '@/lib/utils'

type PendingUpload = { key: string; preview: string }

type PhotoFieldProps = {
  value: readonly string[]
  onChange: (ids: string[]) => void
  onUploadingChange: (uploading: boolean) => void
}

const tileClass = 'relative aspect-[2/3] overflow-hidden rounded-lg border bg-muted'

export function PhotoField({ value, onChange, onUploadingChange }: PhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const idsRef = useRef<string[]>([...value])
  const [pending, setPending] = useState<PendingUpload[]>([])
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    idsRef.current = [...value]
  }, [value])

  useEffect(() => {
    onUploadingChange(pending.length > 0)
  }, [pending.length, onUploadingChange])

  const commit = (ids: string[]) => {
    idsRef.current = ids
    onChange(ids)
  }

  const upload = (files: Iterable<File>) => {
    for (const file of files) {
      if (!file.type.startsWith('image/')) continue
      const entry = { key: crypto.randomUUID(), preview: URL.createObjectURL(file) }
      setPending((current) => [...current, entry])
      uploadImage(file)
        .then((id) => commit([...idsRef.current, id]))
        .catch((error: unknown) =>
          toast.error(`Could not upload ${file.name}`, { description: errorMessage(error) }),
        )
        .finally(() => {
          URL.revokeObjectURL(entry.preview)
          setPending((current) => current.filter((item) => item.key !== entry.key))
        })
    }
  }

  const uploadRef = useRef(upload)
  useEffect(() => {
    uploadRef.current = upload
  })

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const images = [...(event.clipboardData?.files ?? [])].filter((file) =>
        file.type.startsWith('image/'),
      )
      if (images.length === 0) return
      event.preventDefault()
      uploadRef.current(images)
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [])

  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    setDragging(false)
    upload(event.dataTransfer.files)
  }

  const makeCover = (id: string) => commit([id, ...idsRef.current.filter((other) => other !== id)])
  const removePhoto = (id: string) => commit(idsRef.current.filter((other) => other !== id))

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        'grid grid-cols-5 gap-2.5 rounded-xl p-1 transition-colors',
        dragging && 'bg-muted ring-2 ring-ring',
      )}
    >
      {value.map((id, index) => (
        <div key={id} className={cn(tileClass, 'group')}>
          <img src={thumbnailUrl(id)} alt="" className="size-full object-cover" />
          {index === 0 && (
            <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-medium text-white">
              Cover
            </span>
          )}
          <div className="absolute inset-0 flex items-start justify-end gap-1 bg-black/0 p-1.5 opacity-0 transition group-hover:bg-black/20 group-hover:opacity-100">
            {index > 0 && (
              <button
                type="button"
                title="Make cover"
                aria-label="Make cover photo"
                onClick={() => makeCover(id)}
                className="grid size-6 place-items-center rounded-md bg-white/90 text-black shadow-sm hover:bg-white"
              >
                <Star size={13} />
              </button>
            )}
            <button
              type="button"
              title="Remove"
              aria-label="Remove photo"
              onClick={() => removePhoto(id)}
              className="grid size-6 place-items-center rounded-md bg-white/90 text-black shadow-sm hover:bg-white"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      ))}
      {pending.map((entry) => (
        <div key={entry.key} className={tileClass}>
          <img src={entry.preview} alt="" className="size-full object-cover opacity-50" />
          <Spinner className="absolute inset-0 m-auto text-foreground" />
        </div>
      ))}
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className={cn(
          tileClass,
          'flex flex-col items-center justify-center gap-1.5 border-dashed border-muted-foreground/40 bg-transparent text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
        )}
      >
        <ImagePlus size={20} />
        {value.length === 0 ? 'Add photos' : 'Add more'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(event) => {
          if (event.target.files) upload(event.target.files)
          event.target.value = ''
        }}
      />
      {value.length === 0 && pending.length === 0 && (
        <p className="col-span-4 self-center pl-2 text-sm text-muted-foreground">
          Drop, paste or browse. The first is the cover.
        </p>
      )}
    </div>
  )
}
