# AGENTS.md

Media Convert Board: a Next.js dashboard that compresses and converts images and short videos **entirely in the browser**. No file ever leaves the client. User-facing docs, measurements and format trade-offs are in `README.md` (Korean).

## Commands

```bash
npm ci
npm run dev                                    # Turbopack, http://localhost:3000
npm run typecheck
npm test                                       # vitest run (jsdom)
npx vitest run lib/media/resize.test.ts        # one file
npx vitest run -t "part of the test name"      # by name
npm run build                                  # webpack, not Turbopack
```

There is no lint script or ESLint config.

Next.js, React, Tailwind, TypeScript and Vitest are on recent majors whose APIs may be newer than what you know. Read `node_modules/next/dist/docs/` before touching Next.js APIs. Tailwind 4 still reads its theme from `tailwind.config.mts` through `@config` in `app/globals.css`. Keep `@types/node` on the major of the Node.js runtime in use, not on the latest.

Run `features/media/media-workspace.test.tsx` as a whole file. Some of its tests rely on `URL` stubs installed by the first `describe`, so they fail when isolated with `-t`.

## Data flow

`app/page.tsx` only renders `features/media/media-workspace.tsx`, which orchestrates everything:

1. `FileUploader` → `validateMediaFile` → one `addItems` call with every chosen file. Metadata is read afterwards, one item at a time, by an effect in `MediaWorkspace`; until then `item.metadata` is undefined. Adding files one by one makes the folders jump on every file. Unsupported files are still added, as `failed` items with error code `unsupported_file_type`, and are excluded from counts and conversion.
2. `processMediaItem` converts checked items **one at a time**, and skips any whose result was made with the current settings (`result.options`). Changing settings keeps the old result downloadable until the item is converted again.
   - Image: `lib/image/process-image.ts` decodes and resizes on the main thread (the decoder fallback needs the DOM), then `encode-client.ts` sends `ImageData` to `workers/image.worker.ts`.
   - Video: `getBrowserVideoDecision` enforces size/duration limits, then `lib/ffmpeg/client.ts` runs a lazily loaded FFmpeg.wasm singleton. It uses fixed virtual filenames, so runs must not overlap.
3. Both return a `ProcessResult`. One result downloads as a file, several as a ZIP that keeps folder paths.

## State

- `stores/media-store.ts` (Zustand) holds the items, the conversion options and the naming templates. Options are global per media type, not per item.
- `selectedId` (store) is the item being previewed. `checkedIds` (local state in `MediaWorkspace`) is the set to convert or download. They are independent.
- The store revokes object URLs in `removeItem`, `clearItems` and `setResult`. Remove items only through those actions, or URLs leak.
- `hooks/use-saved-session.ts` saves the files, results and settings of each tab to IndexedDB and restores them after a refresh. File contents are written once; only a small record is rewritten afterwards. A new field on `UploadedMedia` is saved automatically if it is structured-cloneable, so exclude it in `lib/media/saved-session.ts` if it must not survive a refresh. `checkedIds` and collapsed folders are not saved.
- Folder grouping lives in non-enumerable properties defined on the `File` object (`lib/media/folders.ts`). Copying a `File` loses its group; carry it over with `getFolderIdentity` and `applyFolderIdentity`. Subfolder sections inside a group come from the relative path (`groupItemsBySubfolder`), sorted by name.

`types/media.ts` is the shared domain model; defaults, supported formats and limits are in `constants/media.ts`. Pure logic goes in `lib/`, and `features/*` panels other than `MediaWorkspace` take props rather than reading the store.

## Constraints that are easy to break

- **Worker fallback:** `workers/image.worker.ts` and `encodeOnMainThread` in `lib/image/encode-client.ts` implement the same logic. Change both together.
- **COOP/COEP:** `next.config.mjs` sends `require-corp`, so any new cross-origin resource must send CORP/CORS headers. The only one today is the FFmpeg core from unpkg.
- **Video formats:** output is MP4/H.264 only. WEBM output crashes and H.265 is unusably slow in FFmpeg.wasm, and the multithreaded core crashes in this bundle. See README section 7 and the comment in `lib/ffmpeg/client.ts` before retrying any of them.
- **No-gain rule:** `shouldKeepOriginal` returns the original bytes when format and resolution are unchanged and the output is not smaller.
- **Hydration:** read `localStorage`, cookies and browser feature support in an effect after mount, never during render.
- **First paint:** a stored value that changes the layout must also be applied before the first paint, or the page jumps on every refresh. The inline script in `app/layout.tsx` sets the theme, the list width and `data-restoring`; while that attribute is on, `restoring:` styles hold the list's place and `canAnimate()` returns false.
- **Stubs:** every `app/api/*` route returns 501 through `lib/server/adapters.ts`, and `workers/video.worker.ts` is unused.

## UI conventions

- Use the tokens in `app/globals.css` (exposed by `tailwind.config.mts`), not raw colors. Dark tokens sit on `:root`; light overrides them with `:root.light`. The theme follows the system until the user picks the other one; `THEME_INIT_SCRIPT` in `lib/theme.ts` repeats the `resolveTheme` rule as a string, so change both. Design rules are in README section 5.
- The look is Toss-inspired but home-made. Do not add `@toss/tds-*` packages, TDS token values, Toss icons or Toss fonts: their licence allows them only inside Apps in Toss mini-apps.
- Icons come from `components/ui/icons.tsx` and illustrations from `components/ui/graphics.tsx`, not `lucide-react` (only the unused `metadata-*-panel.tsx` files still import it). `BrandMark` and `app/icon.svg` are the same drawing; change both.
- `components/ui/` is hand-maintained. `Select`, `Switch` and `Checkbox` are plain elements, not Radix. `zod`, `react-hook-form` and several `@radix-ui/*` packages are installed but not imported anywhere.
- Destructive bulk actions go through `ConfirmDialog`. Every dialog or sheet uses `hooks/use-modal.ts` for focus, Escape and scroll lock.
- The layout switches at `md` (768px) and `xl` (1280px). Below `md` the list scrolls with the page, the action bar is fixed, and preview and settings are bottom sheets; from `md` up the panels scroll on their own. Touch targets are at least 44px below `xl`.
- One primary (blue) button per screen: the next thing to do.
- No layout shift: selecting or converting must not move or resize anything around it. Reserve space for values that appear later, and let container width (`@container` variants), not content length, decide wrapping. The preview panes take the height that is left, whatever the shape of the image, and notices that appear after conversion use the space kept under the panes, so the table below stays fully visible. The fixed mobile bar's height is repeated in `pb-[208px]` (`media-workspace.tsx`), `scroll-padding-bottom` (`globals.css`) and `FIXED_BAR_HEIGHT` (`batch-file-list.tsx`).
- Folders are collapsed until the user opens them: `BatchFileList` keeps only the folders the user touched. A row inside a collapsed folder is not in the DOM, so scroll to a file through its `revealItem` handle.
- Top-level folder colors and the tree lines are computed in `lib/media/folder-appearance.ts`; `.folder-tint` recolors every `bg-secondary` inside the group.
- Animate `transform` and `opacity` only. List rows move through `ListMotion`, keyed by `data-motion-key`; it uses the Web Animations API, which ignores the CSS reduced-motion rule, so go through `canAnimate()`. When several folders open or close at once, every row must move the same distance in the same direction. Counts that change during conversion use `SlotNumber`.
- UI copy, `aria-label`s, comments and newer test names (`~해야 한다`) are Korean. Tests query those labels and assert some Tailwind classes, so copy and layout edits can break them.
