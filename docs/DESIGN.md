# codertype design guide

One product: dark, monospace (JetBrains Mono via `next/font`), minimalist, one accent (`vscode-blue`). Reuse the primitives below. Don't restyle them per page.

## tokens (`app/globals.css`, `.dark`)

| token | value | use |
| --- | --- | --- |
| `background` | `#1E1E1E` | page |
| `card` | `#1a1919` | inputs, pills, table rows, stat cards, secondary buttons |
| `muted` / `border` / `input` | `#2D2D2D` | hover fills, dividers, borders |
| `foreground` | `#D4D4D4` | body text |
| `muted-foreground` | `#8A8A8A` | labels, subtitles, icons at rest (AA contrast) |
| `faint` | `#4D4D4D` | decoration only, never for readable text |
| `primary` | `#D4D4D4` on `#1E1E1E` | primary button fill (light grey, **not** blue) |
| `vscode-blue` | `#007ACC` | accent (see rules) |
| `destructive` | red-400 | errors |

Radii: `rounded-lg` (10px) for buttons, inputs, cards, menus. `rounded-md` for pills. `rounded` for icon buttons.

## rules

- **lowercase copy** everywhere, including errors (`couldn’t save your result. try again.`). Use `…`, not `...`. Brand is `codertype`.
- **accent** marks the active or important thing only: page h1, active pill/tab/nav icon, big result numbers, wpm columns, caret, link hover, focus ring. Never use it as a button fill or as body text.
- **languages**: show `LABELS[lang]` / `languageLabel()` from `@/lib/languages` (lowercase: `c++`, `c#`), never raw ids.
- **numbers**: `formatWpm`, `formatAccuracy`, `resultMode`, `formatDate` from `@/lib/format`. Add `tabular-nums` to numbers.
- **spacing**: horizontal `px-4 sm:px-6 md:px-8` (built into `PageShell`), page `py-8 sm:py-10`, section gap `8`, form gap `4`, label→input `1.5`, heading→subtitle `1`.
- **focus**: a global `:focus-visible` rule draws a 2px `vscode-blue` outline with offset. Don't override it on controls.
- **typing area exception**: `CodeTypingArea` (container `[data-typing-area]` and its hidden textarea) must show **no** outline, ring or border highlight when focused or while typing. `globals.css` and the component's `outline-none focus-visible:outline-none focus-visible:ring-0` classes enforce this. Keep it when you touch the typing area.
- **motion**: framer-motion opacity fades of 0.1–0.15s. Pills use a spring layout (stiffness 300, damping 30). No large movement.
- **icons**: `lucide-react`, `strokeWidth={1.5}`, `size-5` in controls, `size-6` in the navbar. Icon-only controls need `aria-label` and a `Tooltip`.
- **status**: muted centered `text-sm` lines with `role="status"`. Errors use `text-destructive` with `role="alert"`. Use the state primitives below.
- **metadata**: every route sets `export const metadata = { title: "leaderboard" }` (the root template adds `| codertype`). Client pages export it from a sibling `layout.tsx`.

## primitives (`components/ui/`)

| file | exports | notes |
| --- | --- | --- |
| `page-shell.tsx` | `PageShell({ width: "narrow" \| "default" \| "wide", center })`, `PageHeader({ title, subtitle, actions })`, `Section({ title, description, actions, id })`, `SectionHeading` | `narrow` = auth (`max-w-sm`), `default` = content pages: about, settings, account, leaderboard (`max-w-4xl`; keep prose inside it at `max-w-2xl`), `wide` = test (`max-w-360`). One `PageHeader` (h1) per page. |
| `button.tsx` | `Button({ variant: primary \| secondary \| ghost \| link \| destructive, size: default \| sm \| icon \| inline, asChild })` | defaults to `type="button"`, so pass `type="submit"` in forms |
| `text-field.tsx` | `TextField({ label, hint, error, ...input })`, `Input` | wires up the label, `aria-invalid` and `aria-describedby` |
| `divider.tsx` | `Divider({ label? })` | the `or` divider |
| `text-link.tsx` | `TextLink({ subtle })` | underlined; accent on hover |
| `segmented-control.tsx` | `SegmentedControl<T>({ label, options, value, onChange })`, `PillGroup`, `PillOption` | the only pill style; active item = accent text |
| `tabs.tsx` | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` | radix tabs styled as pills |
| `table.tsx` | `Table({ caption })`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell({ numeric })`, `TableCell({ numeric })` | bg-card rows, right-aligned numeric cells |
| `stat-card.tsx` | `StatCard({ label, value, sub, accent })`, `StatGrid` | label above value |
| `skeleton.tsx` | `Skeleton`, `SkeletonRows({ rows })` | loading placeholders |
| `states.tsx` | `LoadingState`, `EmptyState({ title, description, action })`, `ErrorState({ message, onRetry })` | |
| `toggle.tsx` | `Toggle` (radix switch: `checked`, `onCheckedChange`) | |
| `slider.tsx` | `Slider` (radix slider) | |
| `select.tsx` | `Select<T>({ label, options, value, onChange, placeholder })` | |
| `tooltip.tsx` | `Tooltip({ content, side })` | `TooltipProvider` is already mounted in the layout |
| `kbd.tsx` | `Kbd` | key chips for shortcut hints |
| `toast.tsx` | `toast(msg)`, `toast.success`, `toast.error`, `Toaster` | callable from any client code; `Toaster` is mounted in the layout |
| `motion.tsx` | `MotionProvider` | framer-motion honours `prefers-reduced-motion`; globals.css stops CSS animations too |

## app shell

- `app/layout.tsx` mounts `SettingsProvider` → `TestActivityProvider` → `TooltipProvider`, then renders `Navbar`, the page and `Footer`. Don't render a navbar or footer in pages.
- `components/Navbar.tsx` has the logo, test/leaderboard/settings icons and account (or sign in) plus sign out. Add new routes as another `NavIcon`. The active route gets the accent and `aria-current`.
- `app/layout.tsx` also mounts `Toaster`, `CommandPalette` (esc or ctrl/cmd+shift+p; add entries to its `commands` list) and `PendingResultSaver` (saves a guest result after sign-in).
- Typing-page keys live in `hooks/useTestShortcuts.ts` (quick restart, enter for next test, any key to focus, caps lock). Other code can restart the test with `dispatchTestCommand("restart" | "repeat")`. Shortcuts are ignored while a `role="dialog"` is open.
- Result math (consistency, afk, character breakdown, invalid reasons, personal bests, share text) is pure code in `lib/results.ts`, tested in `tests/results.test.mjs`.
- `lib/test-activity.tsx`: call `useReportTestRunning(running)` from a page with a live test, and read it with `useTestRunning()`. The navbar and footer dim while a test runs.

## settings (`lib/settings/`)

- `schema.ts` holds `SETTINGS_SCHEMA` (key → `{ default, parse }`, built with `oneOf`, `boolean` and `numberInRange`), `Settings`, `DEFAULT_SETTINGS`, the option lists (`THEME_NAMES`, `MODE_OPTIONS`, `TIME_OPTIONS`, `LENGTH_OPTIONS`) and `parseSettings`/`loadSettings`/`serializeSettings`.
- Storage key `codertype:settings` holds `{ version, settings }`. On load, unknown keys are dropped and invalid values fall back to their defaults. Legacy `codertype:preferences` is migrated on first read.
- `useSettings()` returns `{ settings, get, set, update, reset, hydrated }`. `useSetting("language")` returns `[value, setValue]`. `reset()` resets all keys; `reset(["theme"])` resets only those.
- **adding a key**: add one entry to `SETTINGS_SCHEMA` and a test in `tests/settings.test.mjs`. Bump `SETTINGS_VERSION` and add a `MIGRATIONS[n]` entry only when you rename or reshape an existing key.
- Values are client-only, so server renders use the defaults. Use `hydrated` before you show anything that would flash.
