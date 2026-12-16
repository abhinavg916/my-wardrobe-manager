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
- **Helpers come from es-toolkit** (decision 67): `sum` / `sumBy`, `mean` / `meanBy`, `maxBy` /
  `minBy` and `countBy` rather than a hand-written `reduce` or sorting a list to take its first
  item. Import them from `'es-toolkit'` itself, never `es-toolkit/compat` or a subpath; lodash,
  ramda and the like aren't allowed. ESLint flags `reduce` with a `0` or no start value,
  `sort(…)[0]` and `sort(…).at(…)`. `maxBy` / `minBy` keep the first on a tie, like a stable sort,
  and return `undefined` for an empty list (a non-empty tuple type returns the item itself).
- **Keyboard shortcuts use `useShortcut(keys, run, options)`** from `@/lib/shortcuts`
  (react-hotkeys-hook matching the key pressed: `'n'`, `'/'`, `'escape'`, `'arrowleft'`,
  `['meta+k', 'ctrl+k']`; modifiers must match exactly). A shortcut is ignored while typing in a
  field unless `inFields` is set, `outsideDialogs` also ignores it while a dialog is open, and edit
  shortcuts pass `enabled: !readOnly`. Don't add keydown listeners to `window` or `document`
  (ESLint flags them); a field's own `onKeyDown` (Escape or ⌘Enter in a textarea) is fine.
- Pure, deterministic logic (stats, dates, stylist) lives in `shared/` so client and server agree.
- Prettier: no semicolons, single quotes, 100 columns.

## Look and styling

- **shadcn/ui, neutral, as it ships (decisions 52 and 53).** The base-nova style on Base UI with
  the neutral base colour: black and white, aesthetic only, no brand assets. **Use shadcn's
  components with their default look**: don't restyle them, and build a screen from them (Card,
  Table, Item, Badge, Alert, Empty, Progress, Tabs, ToggleGroup…) rather than from hand-made
  boxes; pass classes only for layout (width, grid placement, spacing). Red is reserved for errors and
  destructive actions; item colours show only in swatches and photos (and the Stats colour bars).
- **Colour carries meaning, never decoration (decision 54).** The surfaces stay neutral and
  primary buttons stay black; colour marks what something _is_, always beside its word or number:
  - Badge tones `success` (green), `info` (blue), `warning` (amber), `serious` (orange) and
    `violet` are tinted like shadcn's destructive badge; `overlay` puts a badge on a photo with a
    solid backing. `toneText` / `toneFill` give the same colours to text and marks.
  - Scores (`scoreTone` in `common/tones.tsx`): green from 8, amber from 6, orange below, on the
    number and the breakdown bars.
  - Item status (`statusTones`): wishlist violet, laundry blue, stored grey, retired outline;
    Active shows no badge.
  - Brand tiers (`rankTones`): S green, A+ and A blue, B+ and B grey, C amber, D orange, E muted. The brand
    cores keep their own colours (`--color-core-*`, decision 50) as swatches beside their word.
  - Seasons (`SeasonDot`, `--color-season-*`): spring aqua, summer yellow, monsoon blue, autumn
    orange, winter violet, as a dot before the season's name.
  - Wardrobe gaps: must amber, should blue, could outline. Distance to a target (My profile):
    on target green, within 10 % amber, further orange. Gains (+1.0) green.
  - Charts: one series is `chart-1` blue; bars of item colours use the colour itself, outlined
    when very light; a table of counts can be a `chart-1` heat map.
    New hues are checked with the dataviz palette validator in light and dark mode.
- **Rounded corners and subtle shadows**, as shadcn draws them: controls `rounded-lg`, cards
  `rounded-xl` with a `ring-1 ring-foreground/10` edge, popups `shadow-md`, sheets and toasts
  `shadow-lg`. The radius scale comes from `--radius`. Photos inside a Card sit flush at its top
  (`pt-0` on the card, `rounded-none` on the photo).
- Type is Geist (`@fontsource-variable/geist`), in sentence case: no `uppercase` or wide tracking
  (hex codes are the one exception). Labels, tabs and buttons are `text-sm font-medium`, small
  labels `text-xs`, section headings `font-heading text-base font-medium` (like shadcn's card and
  dialog titles), page titles `text-lg font-semibold tracking-tight`. Pressed chips and toggles
  take shadcn's muted state; only primary buttons are filled. Dark mode follows
  the system setting (`prefers-color-scheme`, Tailwind's default `dark:`); there is no toggle.
- Colours come only from the theme tokens in `src/styles.css` (Tailwind's default palette is
  turned off). Use shadcn's: `background`, `foreground`, `card`, `popover`, `primary`,
  `secondary`, `muted` (+ `-foreground`), `accent` (a light hover grey, not black), `destructive`,
  `border`, `input`, `ring`, plus the semantic tones (`success`, `info`, `warning`, `serious`,
  `violet`, `chart-1`), the seasons (`season-*`), the brand cores (`core-*`) and `--figure-fill`
  (the body figures on My profile). For a line stronger than `border` (dashed drop zones, dotted
  underlines) use `muted-foreground/40`.
- Style Base UI states through data attributes with Tailwind variants (`data-open:`,
  `data-checked:`…; `shadcn/tailwind.css` defines them). Design tokens are CSS variables in
  `:root`, mapped in `@theme inline`.
- **Desktop only.** No breakpoints (`sm:`/`md:`/`lg:`), no phone layouts, no safe-area or touch
  handling. The shell is a fixed top bar + content (min width 960px); the window never scrolls,
  only each page's content does (see architecture.md, App shell).
- Charts are plain bars drawn with the `Progress` wrapper (the bar lists on Stats, score
  breakdowns), which takes a `color`; don't hand-draw bars.
- **Motion**: shadcn's components keep their own open and close animations (`tw-animate-css`).
  Motion added beyond them comes from Transitions.dev (the `transitions-dev` skill in
  `.claude/skills/`, decision 79). Its snippets are adapted rather than pasted: no comments, its
  variables in `:root` in `styles.css` and its classes under `@layer components`, state from React
  or Base UI's data attributes instead of its JavaScript, and its `prefers-reduced-motion` guard
  kept. In use: the accordion expand behind `Reveal`.
- Everything clickable shows the pointer cursor (links, nav, buttons, tabs, chips, filters, menu
  and select options, switches): a base rule in `styles.css` sets it, so don't add
  `cursor-default` to clickable elements.

## Calm by default: space and text

The owner wants screens that feel clear and calm, not crowded, and every element intentional,
purposeful, actionable, productive, simple and lean. Decide for every piece of text and every
control whether it earns its place (what does the owner _do_ with it?), when it should appear
and how much of it. Copy is direct and crisp; prefer removing or reorganising to adding.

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
- **Buttons are shadcn's variants as they are**: primary is filled (`default`), secondary is
  `outline`, soft is `secondary`, ghost is `ghost` (icon buttons in toolbars and on cards) and
  danger is `destructive`. Decision 27's extra borders went with decision 53.
- **Room to breathe.** Pages start with generous top space (`Page`), sections are separated by
  `gap-12`–`gap-20`, card grids by `gap-3` / `gap-4` / `gap-6` (compact, default, comfortable
  density), and the headline stat figures sit on the page without boxes (the panels below them
  are Cards).

## UI kit (src/components/ui)

- shadcn's components live in `src/components/shadcn/`, as its CLI writes them (`npx shadcn add
<name>`, configured by `components.json`), with only the comments, `"use client"` and breakpoint
  classes taken out. The wrappers in `src/components/ui` are built on them and are what the app
  imports: ESLint keeps `@base-ui/react` and `@/components/shadcn` out of everything else. Merge
  classes with `cn` (`@/lib/utils`) where a later class must win.
- Wrappers: `Button`/`IconButton` (variants primary, secondary, soft, ghost, danger),
  `Dialog`/`DialogContent` (title, description, footer: shadcn's header, close button and footer
  around a scrolling body; a form whose buttons live in the footer gives them `form="<id>"`),
  `Sheet`/`SheetContent` (right-side panel), `Menu`, `Popover`, `HoverCard` (a preview that opens
  on hover or focus after a short delay; `trigger` is the link it previews), `Tooltip`, `toast`, `Field`/`Input`/`Textarea`/`FormGrid`, `Select`
  (supports option `group`s), `Combobox` (single, optional `onCreate`), `MultiCombobox` (chips,
  optional `onCreate`), `NumberField`, `Checkbox`, `Switch`, `SegmentedControl` (`iconOnly`
  shows icons with the label as tooltip), `ChipGroup` (multi), `ChoiceChips` (single,
  deselectable), `Chip` (a single chip button, optionally `pressed`), `Tabs`, `Separator`, `Badge`
  (tones neutral, accent, outline, success, info, warning, danger), shadcn's `Card` parts
  (`CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter`),
  `Alert`, `Progress`, `Table` parts (`ui/table`), `Item` parts (`ui/item`), `Empty` parts
  (`ui/empty`; `EmptyState` in `components/layout` is built on it), `Skeleton`, `Spinner`, `RatingInput`/`Stars` (1–5, clearable), `Slider` (one value, with a label and formatted value), `Reveal`/`RevealToggle` (`ui/reveal`: the rest of a list on demand, behind an "All …" toggle, growing open with Transitions.dev's accordion), `CommandPalette` (`ui/command`: a
  search dialog of grouped `Command`s, each with a label, icon, hint, keywords and `run`). Options (`Option`) can carry a
  `count`, shown after the label in `SegmentedControl` and the chip groups, and a `hint`, which
  the chip groups (`ChipGroup`, `ChoiceChips`) show in a tooltip on hover, and be `nested`, which
  `FacetFilter` indents under the option before it (a category's segments). See them all at `/kit`, and keep
  that page up to date when adding wrappers.
- Icons: import static icons by their bare names from `lucide-react` (`Plus`, `Trash2`), and
  animated ones by their `…Icon` names from `@/components/icons/animated-icons` (`PlusIcon`). To
  add an animated icon, copy its drawing and variants from lucide-animated into that file with
  `animatedIcon(name, { draw })` (`start` / `stop` only when it doesn't play the `animate` and
  `normal` variants), drawing with `m.path`, `m.svg`… from `motion/react-m` rather than
  `motion.*` (the features load lazily and strict mode throws on `motion.*`). Pass static icons via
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
