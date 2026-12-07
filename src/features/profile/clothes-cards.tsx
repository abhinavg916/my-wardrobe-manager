import type { Control } from 'react-hook-form'
import type { ClothingSizes, GarmentFit } from '#shared/model/schema.ts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/display'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ProfileValues } from './form-values'
import { Measure, RowLabel, SizeInput } from './measure-fields'

type ClothesRow = {
  label: string
  unit?: string
  fit?: keyof GarmentFit
  size?: keyof ClothingSizes
}

const CLOTHES_GROUPS: readonly { title: string; rows: readonly ClothesRow[] }[] = [
  {
    title: 'Tops',
    rows: [
      { label: 'Size', size: 'top' },
      { label: 'Chest', unit: 'in', fit: 'chestIn' },
      { label: 'Shoulder', unit: 'in', fit: 'shoulderIn' },
      { label: 'Length', unit: 'in', fit: 'lengthIn' },
      { label: 'Sleeve', unit: 'in', fit: 'sleeveIn' },
    ],
  },
  {
    title: 'Trousers',
    rows: [
      { label: 'Size', unit: 'UK', size: 'waistIn' },
      { label: 'Waist', unit: 'in', fit: 'waistIn' },
      { label: 'Waist, up to', unit: 'in', fit: 'waistMaxIn' },
      { label: 'Hip', unit: 'in', fit: 'hipIn' },
      { label: 'Inseam', unit: 'in', size: 'inseamIn' },
    ],
  },
  {
    title: 'Shoes',
    rows: [
      { label: 'Size', unit: 'UK', size: 'shoeUk' },
      { label: 'Foot length', unit: 'cm', size: 'footCm' },
    ],
  },
]

function ClothesCell({
  control,
  row,
  target,
  locked,
}: {
  control: Control<ProfileValues>
  row: ClothesRow
  target: boolean
  locked: boolean
}) {
  if (row.fit) {
    return (
      <Measure
        control={control}
        name={`${target ? 'targetGarmentFit' : 'garmentFit'}.${row.fit}`}
        step={0.25}
        locked={target && locked}
      />
    )
  }
  if (row.size) {
    return (
      <SizeInput
        control={control}
        name={`${target ? 'targetSizes' : 'sizes'}.${row.size}`}
        kind={row.size}
        locked={target && locked}
      />
    )
  }
  return null
}

export function ClothesCards({
  control,
  locked,
}: {
  control: Control<ProfileValues>
  locked: boolean
}) {
  return (
    <div className="grid grid-cols-2 items-start gap-6">
      {CLOTHES_GROUPS.map((group) => (
        <Card key={group.title}>
          <CardHeader>
            <CardTitle>{group.title}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table className="table-fixed">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead />
                  <TableHead className="w-36">Now</TableHead>
                  <TableHead className="w-36">Target</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {group.rows.map((row) => (
                  <TableRow key={row.label}>
                    <TableCell className="whitespace-normal">
                      <RowLabel label={row.label} unit={row.unit} />
                    </TableCell>
                    <TableCell>
                      <ClothesCell control={control} row={row} target={false} locked={locked} />
                    </TableCell>
                    <TableCell>
                      <ClothesCell control={control} row={row} target locked={locked} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
