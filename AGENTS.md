# SlugSmith contributor guide

SlugSmith turns data into an interactive page that travels in a single link. A template defines what people can create, how they edit it, and how someone else can explore it. Brand Kit, Metro Designer and Generative Bonsai are examples. New templates can serve entirely different purposes.

## Design the experience first

Start with a concrete exchange. What does the creator make? Why would they send it? What can the recipient do as soon as the link opens? Use the answers to decide which controls belong in the editor and which interactions belong in the presentation.

For example, someone could share a recipe that a friend can scale for dinner.

| Action | Where the result belongs |
| --- | --- |
| The author enters ingredients, quantities and base servings. | Store these in the snapshot. |
| A reader adjusts servings to see scaled quantities. | Keep the serving selection local and calculate quantities at render time. |
| The reader clicks Edit and changes the base recipe. | Submit a new snapshot. The original link still opens the original recipe. |

Use the same distinction for every template. If reopening the link would lose part of the creation, store that information. If it only changes how someone looks at the creation, keep it local. Store seeds and parameters for procedural output so the same link reproduces the same result.

## Design conventions

- **Gallery.** Show an appealing, representative finished example. Opening the tile starts a fresh editor with minimal, valid defaults. Make the first useful action obvious even on an empty canvas.
- **Editor.** Give the creation most of the space. Use the existing dark shell, compact controls, restrained accents and clear typography. Let the creation have its own visual identity. Show changes immediately.
- **Presentation.** Open shared links with the whole creation in view. Hide authoring controls. Keep exploration available without changing the URL. The shared Edit button reveals the editor with the snapshot loaded.
- **Copy.** Use short labels and practical instructions. Avoid marketing copy. Keep the homepage and editor footer free of explanatory sharing text. The existing help dialog covers sharing. Keep the README focused on the app's purpose.
- **Desktop.** Target current Chrome, Edge, Firefox and Safari on macOS. Label controls, provide visible keyboard focus and respect reduced motion. Clean up animation loops, event listeners and graphics resources on unmount.

## Add a template

The project lives in `src/SlugSmith/`. Paths below are relative to that directory. Templates are trusted modules bundled with the static app. Adding one requires a new deployment.

1. **Define the data in [src/model.ts](src/SlugSmith/src/model.ts).** Choose a stable lowercase URL ID. Define a strict Zod schema, export its inferred type, add it to the `Data` union and register `{ title, schema, initial }` in `templates`. The registry supplies `Id`, `ids` and gallery order. Bound text, arrays, numbers and rendering costs. Validate references between records. Make sure the defaults pass the schema.
2. **Build the editor in `src/<Name>.tsx`.** Default-export a React component accepting `Props<YourType>`. Render the controls in an `<aside>` when `edit` is true and the creation in a `<section className="stage ...">` in both modes. Reuse `Slider` and `Color` from `src/ui.tsx` where appropriate. Scope template styles under a specific class in `src/style.css`.
3. **Register the editor in [src/main.tsx](src/SlugSmith/src/main.tsx).** Add a lazy import to `editors` and a brief, functional tile description to `description`. Use the same ID as the schema. Keep heavy dependencies inside the lazy module. The worker imports the model, so keep it independent of the DOM and renderer.
4. **Add an explicit case to [src/covers.tsx](src/SlugSmith/src/covers.tsx).** The current fallback renders the bonsai image. Use lightweight SVG or a local preview. Check the center crop at the gallery's 1.16 aspect ratio and check wrapping beyond the first three tiles. Resolve public assets with `import.meta.env.BASE_URL` for the `/slug-smith/` project path.

Use [Brand.tsx](src/SlugSmith/src/Brand.tsx) for form controls and SVG, [Metro.tsx](src/SlugSmith/src/Metro.tsx) for direct manipulation and [Bonsai.tsx](src/SlugSmith/src/Bonsai.tsx) for seeded 3D rendering.

## Respect the editor contract

`data` is the current accepted snapshot. Call `update(next)` with a complete immutable replacement. Never mutate nested arrays or objects in place. Earlier snapshots are also used by undo and redo.

```tsx
// Example inside a recipe editor. Clear the draft only after acceptance.
const next = { ...data, ingredients: [...data.ingredients, ingredient] };
if (update(next)) setDraft("");
```

A rejected edit returns `false`. Keep the previous creation and link intact. Keep unfinished input and drag previews local when appropriate. Commit a drag once on release so one undo reverses it. Render from the latest props so undo, redo and opening a snapshot all work.

The shared studio owns navigation, history, validation, compression, link length, copying and errors. Use its controls. Templates should work entirely in the browser without accounts, storage, network services or a separate save flow.

## Preserve shared links

- The format is `/slug-smith/#/{templateId}/1/{payload}`. The worker encodes compact UTF-8 JSON with Brotli quality 11 and unpadded Base64URL. Keep the existing codec for v1.
- The router, URL writer and worker currently assume a single version. Preserve published IDs, field meanings, indexed options and generator behavior. For an incompatible change, extend version dispatch across those components and retain a tested path for old links. Changing the version string alone breaks existing creations.
- Measure the **full URL**. Above 2,000 characters, warn and allow sharing. The hard limit is **256 KiB of uncompressed UTF-8 JSON**. The app checks it before accepting edits and during decompression. Prefer compact inputs over generated geometry, image bytes or duplicated results.
- Treat links as untrusted and readable by anyone who has them. Render strings as text. Never execute payload content, use it to import code, log fragments or send snapshots to analytics.

## Verify the change

Run commands from `src/SlugSmith/` with Node.js 24 and npm. Use `npm ci` for a fresh checkout, `npm run dev` for local work, and `npm test` plus `npm run build` before handoff.

- Vitest runs tests under `src/`. [snapshot.test.ts](src/SlugSmith/src/snapshot.test.ts) already round-trips every registered default. Add a realistic edited example, invalid input and tests for the template's distinctive behavior. Compare decoded values rather than compressed bytes. Keep compatibility fixtures for published links.
- Check the gallery, fresh editor, undo, redo and Preview. Copy immediately after an edit and open in a fresh session. Verify the latest creation appears, exploration leaves the URL unchanged, and editing a copy preserves the original link. Check refresh, Back and Forward. Report untested browsers or interactions.
- GitHub Actions tests, builds and publishes pushes to `main`. Keep the workflow at the repository root. A normal template change needs no Pages configuration changes.

## File hygiene

Detect each existing text file's line endings before editing. Preserve LF or CRLF exactly, including inserted lines. Avoid mixed endings and normalization. Run `git diff --check` and inspect the diff for line-ending-only changes.
