# Coding standards

## General

- **No comments in frontend code**: none in `src/` (TS, TSX and CSS), `vite.config.ts`,
  `tsconfig.app.json` or `index.html`. Never add any, including JSX comments and
  eslint-disable/ts-expect-error directives. Make the code self-explanatory with names instead.
  ESLint's `local/no-comments` rule enforces this for TS/TSX, and inline ESLint directives are
  turned off there. (The generated `src/routeTree.gen.ts` is exempt.) Comments in `server/` and
  `shared/` are fine and should explain _why_.
- **Server and shared code run as TypeScript in Node (type stripping).** In `server/` and
  `shared/`: relative imports end in `.ts`, shared code is imported as `#shared/…` (Node subpath
  imports from package.json), types use `import type`, and only erasable syntax is allowed (no
  enums, namespaces or constructor parameter properties).
- In `src/`, import app code via `@/…` and shared code via `#shared/<folder>/<file>.ts` (e.g.
  `#shared/stylist/week-plan.ts`); within a feature or within `src/common/`, use relative paths.
- A feature imports only from `@/common`, `@/components` and `@/lib`, never from another feature;
  when a second page needs something, move it to `src/common/`. `src/common/` never imports a
  feature.
- ESLint enforces the boundaries: feature code can't import `@base-ui/react`, browser code can't
  import `server/`, features can't import each other, `src/common/` can't import features, and
  `shared/` can't import `node:*`, React or server libraries.
- Pure, deterministic logic (stats, dates, stylist) lives in `shared/` so client and server agree.
- Prettier: no semicolons, single quotes, 100 columns.

## Look and styling

- **shadcn/ui, neutral (decision 52).** The base-nova style on Base UI with the neutral base
  colour: black and white, aesthetic only, no brand assets. Red is reserved for errors and
  destructive actions; item colours show only in swatches and photos. The one exception is the
  brand cores' colour coding (`--color-core-*`, decision 50), shown as small swatches and tile
  edges beside their word, never as text colour.
- **Rounded corners and subtle shadows**, as shadcn draws them: controls `rounded-lg`, cards
  `rounded-xl` with a `ring-1 ring-foreground/10` edge, popups `shadow-md`, sheets and toasts
  `shadow-lg`. The radius scale comes from `--radius`.
- Type is Geist (`@fontsource-variable/geist`), in sentence case: no `uppercase` or wide tracking
  (hex codes are the one exception). Labels, tabs and buttons are `text-sm font-medium`, small
  labels `text-xs`, page titles `text-lg font-semibold tracking-tight`. Filled elements
  (`bg-primary text-primary-foreground`) are primary buttons and pressed chips. Dark mode follows
  the system setting (`prefers-color-scheme`, Tailwind's default `dark:`); there is no toggle.
- Colours come only from the theme tokens in `src/styles.css` (Tailwind's default palette is
  turned off). Use shadcn's: `background`, `foreground`, `card`, `popover`, `primary`,
  `secondary`, `muted` (+ `-foreground`), `accent` (a light hover grey, not black), `destructive`,
  `border`, `input`, `ring`. The older names are aliases of them until the pages are polished:
  `canvas`, `surface`, `surface-2/3`, `elevated`, `fg`, `fg-muted`, `fg-subtle`, `line`,
  `line-strong`, `danger`/`success`/`info`/`warning` (+ `-soft`).
- Style Base UI states through data attributes with Tailwind variants (`data-open:`,
  `data-checked:`…; `shadcn/tailwind.css` defines them). Design tokens are CSS variables in
  `:root`, mapped in `@theme inline`.
- **Desktop only.** No breakpoints (`sm:`/`md:`/`lg:`), no phone layouts, no safe-area or touch
  handling. The shell is a fixed top bar + content (min width 960px); the window never scrolls,
  only each page's content does (see architecture.md, App shell).
- Charts are plain HTML/CSS bars in `fg` on `surface-2` tracks.
- Everything clickable shows the pointer cursor (links, nav, buttons, tabs, chips, filters, menu
  and select options, switches): a base rule in `styles.css` sets it, so don't add
  `cursor-default` to clickable elements.

## Calm by default: space and text

The owner wants screens that feel clear and calm, not crowded. Decide for every piece of text
whether it earns its place, when it should appear and how much of it.

- **Say it once, where it's needed.** No subtitles that restate the page ("Track what you wear"),
  no rows that repeat the header or a tile above, no "Optional" on form labels (validation marks
  the required fields).
- **Hide empty values.** Show a count, a date or a status only when there is one: no "Not worn
  yet" on every card, "Unused", "None owned" or "—" tiles. When a whole area has nothing yet (no
  wears logged), replace it with one quiet sentence instead of a set of empty panels, and hide
  empty sections.
- **Show the strongest few, the rest on demand.** Lists of reasons, gaps or details show the
  first three or four that matter, with a quiet "All …" toggle; per-row actions appear on hover
  or focus; card captions are one or two short lines.
- **Prefer what's distinctive.** Skip a line every item shares (e.g. a reason all looks have).
- **Every button has a border**, so it reads as a button: primary is filled, secondary has a
  border (shadcn's `outline`), and `ghost`, `soft` and icon buttons a light one (`Select quiet`
  too). Only links,
  tabs and the cards-per-row switch (`SegmentedControl iconOnly`) are borderless.
- **Room to breathe.** Pages start with generous top space (`Page`), sections are separated by
  `gap-12`–`gap-20`, card grids by `gap-x-6 gap-y-12` (default density), and stat figures sit on
  the page without boxes.

## UI kit (src/components/ui)

- shadcn's components live in `src/components/shadcn/`, as its CLI writes them (`npx shadcn add
<name>`, configured by `components.json`), with only the comments, `"use client"` and breakpoint
  classes taken out. The wrappers in `src/components/ui` are built on them and are what the app
  imports: ESLint keeps `@base-ui/react` and `@/components/shadcn` out of everything else. Merge
  classes with `cn` (`@/lib/utils`) where a later class must win.
- Wrappers: `Button`/`IconButton` (variants primary, secondary, soft, ghost, danger),
  `Dialog`/`DialogContent` (title, description, footer), `Sheet`/`SheetContent` (right-side
  panel), `Menu`, `Popover`, `Tooltip`, `toast`, `Field`/`Input`/`Textarea`/`FormGrid`, `Select`
  (supports option `group`s), `Combobox` (single, optional `onCreate`), `MultiCombobox` (chips,
  optional `onCreate`), `NumberField`, `Checkbox`, `Switch`, `SegmentedControl` (`iconOnly`
  shows icons with the label as tooltip), `ChipGroup` (multi), `ChoiceChips` (single,
  deselectable), `Chip` (a single chip button, optionally `pressed`), `Select` (`quiet`: a
  lighter trigger for toolbars), `Tabs`, `Separator`, `Badge`, `Card`,
  `Skeleton`, `Spinner`, `RatingInput`/`Stars` (1–5, clearable), `Slider` (one value, with a label and formatted value). Options (`Option`) can carry a
  `count`, shown after the label in `SegmentedControl` and the chip groups, and a `hint`, which
  the chip groups (`ChipGroup`, `ChoiceChips`) show in a tooltip on hover. See them all at `/kit`, and keep
  that page up to date when adding wrappers.
- Icons: import static icons by their bare names from `lucide-react` (`Plus`, `Trash2`), and
  animated ones by their `…Icon` names from `lucide-animated` (`PlusIcon`). Pass static icons via
  `icon={…}`, and animated ones via `animatedIcon={…}`, which plays when the whole button/link is
  hovered (`useIconHover`).
- Comboboxes keep their value on Escape (Base UI would clear it), and Escape still closes the
  surrounding dialog.

## Forms

- React Hook Form + `zodResolver` with the schemas from `shared/model/schema.ts`.
- One `Controller` per field, rendering `<Field label {...fieldStateProps(fieldState)}>` around
  the control. Wire `value`/`onValueChange`, `onBlur` and the ref (`ref`, or `inputRef` for
  `Select`/`Switch`/`Checkbox`). `Select` takes its label through its own `label` prop.
- Prices are in ₹: `NumberField` with
  `format={{ style: 'currency', currency: 'INR', maximumFractionDigits: 0 }} locale="en-IN"`.
- Month-only dates (purchases) use a `Select` of months grouped by year, not a date input
  (browser month inputs aren't reliable in Safari or Firefox).

## Destructive and reversible actions

- Destructive actions use `toast.undoable({ title, onCommit, onUndo })`: hide the thing at once
  and send the DELETE in `onCommit`, which runs only when the toast closes without Undo (pending
  commits are flushed on `pagehide`). Deleted image files can't be restored, hence the delay.
- For outfits, wear logs, brands, categories and occasions use `useUndoableDelete()`
  (`lib/undoable-delete.ts`): it adds the id to `pendingDeletes` (`lib/pending-deletes.ts`) and
  invalidates the given query keys after the DELETE (include `queryKeys.trips` when deleting
  outfits).
- Deleting an item: `useItemActions().remove`. Items used by outfits/wear logs can only be
  retired; on the wishlist that action is labelled "Remove from wishlist".
- Creating something reversible (logging a wear) uses `toast.undoable({ tone: 'success', onUndo })`
  with no `onCommit`.

## Read-only copy

- **Every edit control must be hidden with `!readOnly`** (`@/lib/read-only`): buttons, menus,
  keyboard shortcuts, links to editing pages, and copy that tells the user to edit something.
- Build image URLs with `imageUrl()`/`thumbnailUrl()` from `lib/api/client.ts`, never a
  hard-coded `/images/…` path (the static copy lives under a base path).
