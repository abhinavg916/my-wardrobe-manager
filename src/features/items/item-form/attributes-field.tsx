import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { Button, IconButton } from '@/components/ui/button'
import { Input } from '@/components/ui/field'

type Row = { key: string; name: string; value: string }

type AttributesFieldProps = {
  value: Readonly<Record<string, string>>
  onChange: (attributes: Record<string, string>) => void
}

export function AttributesField({ value, onChange }: AttributesFieldProps) {
  const [rows, setRows] = useState<Row[]>(() =>
    Object.entries(value).map(([name, text]) => ({ key: crypto.randomUUID(), name, value: text })),
  )

  const commit = (next: Row[]) => {
    setRows(next)
    onChange(
      Object.fromEntries(
        next.filter((row) => row.name.trim()).map((row) => [row.name.trim(), row.value]),
      ),
    )
  }

  const edit = (key: string, patch: Partial<Row>) =>
    commit(rows.map((row) => (row.key === key ? { ...row, ...patch } : row)))

  return (
    <div className="flex flex-col gap-2">
      {rows.map((row) => (
        <div key={row.key} className="grid grid-cols-[12rem_1fr_auto] gap-2">
          <Input
            value={row.name}
            onValueChange={(name) => edit(row.key, { name })}
            placeholder="e.g. Fabric weight"
            aria-label="Detail name"
          />
          <Input
            value={row.value}
            onValueChange={(text) => edit(row.key, { value: text })}
            placeholder="e.g. 220 GSM"
            aria-label="Detail value"
          />
          <IconButton
            icon={X}
            label="Remove detail"
            onClick={() => commit(rows.filter((other) => other.key !== row.key))}
          />
        </div>
      ))}
      <div>
        <Button
          size="sm"
          variant="ghost"
          icon={Plus}
          onClick={() => setRows([...rows, { key: crypto.randomUUID(), name: '', value: '' }])}
        >
          Add a detail
        </Button>
      </div>
    </div>
  )
}
