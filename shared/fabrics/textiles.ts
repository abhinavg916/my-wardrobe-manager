/**
 * The list of textiles (how the cloth is made), on its own so the closet's URL schema can validate
 * a fabric filter without loading the whole taxonomy at startup. Their traits live in taxonomy.ts.
 */
export const TEXTILES = [
  'poplin',
  'oxford',
  'linen',
  'seersucker',
  'dobby',
  'fluid',
  'satin',
  'flannel',
  'twill',
  'denim',
  'corduroy',
  'suiting',
  'canvas',
  'shell',
  'leather',
  'suede',
  'jersey',
  'pique',
  'rib',
  'waffle',
  'fine-knit',
  'heavy-knit',
  'open-knit',
  'fleece',
  'performance',
] as const
export type Textile = (typeof TEXTILES)[number]
