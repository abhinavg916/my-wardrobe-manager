import { useNavigate } from '@tanstack/react-router'
import { FileText, Image as ImageIcon, Receipt, Upload, X } from 'lucide-react'
import type { DragEvent } from 'react'
import { useRef, useState } from 'react'
import { Button, IconButton } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from '@/components/ui/item'
import { useUploadBill } from '@/lib/api/queries'
import { cn } from '@/lib/utils'

const MAX_FILES = 10

const isBillFile = (file: File) => file.type === 'application/pdf' || file.type.startsWith('image/')

const sizeText = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`

function DropZone({ onFiles }: { onFiles: (files: FileList | null) => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(event: DragEvent) => {
          if (!event.dataTransfer.types.includes('Files')) return
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event: DragEvent) => {
          if (!event.dataTransfer.types.includes('Files')) return
          event.preventDefault()
          setDragging(false)
          onFiles(event.dataTransfer.files)
        }}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-muted-foreground/40 px-6 py-10 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
          dragging && 'bg-muted text-foreground',
        )}
      >
        <Upload size={22} />
        <span className="font-medium text-foreground">Drop the bill here, or browse</span>
        <span>A PDF, or photos of a paper bill</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/*"
        multiple
        hidden
        onChange={(event) => {
          onFiles(event.target.files)
          event.target.value = ''
        }}
      />
    </>
  )
}

export function BillUploadDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const navigate = useNavigate()
  const upload = useUploadBill()
  const [files, setFiles] = useState<File[]>([])
  const [refused, setRefused] = useState(false)

  const close = () => {
    setFiles([])
    setRefused(false)
    onOpenChange(false)
  }

  const addFiles = (incoming: FileList | null) => {
    const all = [...(incoming ?? [])]
    const accepted = all.filter(isBillFile)
    setRefused(accepted.length < all.length)
    setFiles((current) => [...current, ...accepted].slice(0, MAX_FILES))
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent
        title="Add from a bill"
        description="Claude reads the bill and finds each piece online for you to review. The bill itself isn't kept."
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              type="submit"
              form="bill-form"
              variant="primary"
              icon={Receipt}
              disabled={files.length === 0 || upload.isPending}
            >
              {upload.isPending ? 'Uploading…' : 'Read the bill'}
            </Button>
          </>
        }
      >
        <form
          id="bill-form"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (files.length === 0 || upload.isPending) return
            upload.mutate(files, {
              onSuccess: (bill) => {
                close()
                void navigate({ to: '/bills/$billId', params: { billId: bill.id } })
              },
            })
          }}
        >
          <DropZone onFiles={addFiles} />
          {refused && <p className="text-sm text-destructive">Only PDFs and photos can be read.</p>}
          {files.length > 0 && (
            <ItemGroup>
              {files.map((file, index) => (
                <Item key={`${file.name}-${index}`} variant="outline" size="sm">
                  <ItemMedia variant="icon">
                    {file.type === 'application/pdf' ? <FileText /> : <ImageIcon />}
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle className="truncate">{file.name}</ItemTitle>
                    <ItemDescription>{sizeText(file.size)}</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <IconButton
                      icon={X}
                      label="Remove"
                      onClick={() => setFiles((current) => current.filter((_, at) => at !== index))}
                    />
                  </ItemActions>
                </Item>
              ))}
            </ItemGroup>
          )}
        </form>
      </DialogContent>
    </Dialog>
  )
}
