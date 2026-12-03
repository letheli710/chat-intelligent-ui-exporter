# Changelog

## 1.5.0 - 2026-12-02

### Added
- Visual editing for DIL cards with a component tree, property editing and path-scoped overrides that remain compatible with later DIL source edits.
- Inline editing of exported prose in the live preview; image editing for alt text, captions, width, alignment, replacement, aspect-ratio crop presets and 90-degree rotation.
- AppBlock title and source editing, with refreshed live previews and standalone HTML output.
- Light and dark preview themes, saved with the local draft and synchronized to HTML and PDF exports.
- Interactive conversation.html companion in Markdown ZIP exports so edited DIL cards and AppBlocks are not lost.
- Reuse the same native-demo link decision for the Markdown ZIP and its HTML companion, avoiding duplicate prompts and share requests.
- Localized editor and image controls across all 10 supported languages.

### Changed
- Use one **Select & Export** entry, then **Edit & Export**, with the final format chosen in the workbench.
- Keep the selection sidebar focused on messages; retain loading, error and large-file notices.

### Fixed
- Keep the ChatGPT composer controls clear when the input is empty.
- Synchronize the message list, editor and preview without forcing the editor open.
- Allow cross-paragraph edits and in-place removal of UI blocks without reloading the preview or jumping its scroll position.
- Apply dark styling consistently to preview and exported surfaces.
- Re-render edited DIL and AppBlock content before export instead of reusing stale UI snapshots.
- Preserve nested DIL components when changing text and keep visual overrides scoped to the edited component path.
- Keep image metadata and transformed assets intact across undo/redo and local draft recovery.
- Handle image assets across browser realms when building standalone HTML and previews.

### Preserved
- Existing conversation collection, message selection, Markdown, HTML, PDF and Obsidian export flows.
- Existing interactive DIL and AppBlock runtime, image capture and asset archiving.
- Upstream MIT license and attribution.

## 1.4.0 — 2026-12-02

### Added
- Pre-export editing workbench for selected messages.
- Edit Markdown, code, tables and image references; add, remove and reorder blocks; reorder or remove messages.
- Live HTML preview, undo/redo, per-message restore and local draft recovery through IndexedDB.
- Export edited content to Markdown, Markdown ZIP, interactive HTML, PDF or Obsidian.
- Localized editor interface across all 10 supported languages.

### Fixed
- Keep standalone downward flow arrows centered without changing regular horizontal layouts.
- Synchronize message list, editor and preview by message ID and preserve the reading position after preview refresh.
- Open the editing workbench before every normal export; raw diagnostic export remains separate.
- Prevent long messages with 100+ blocks from collapsing: message rows and editor blocks keep their intrinsic height inside independently scrollable columns.
- Keep undo/redo availability synchronized with typing and prevent an older asynchronous preview from replacing a newer edit.
- Strip internal AppBlock control tokens from plain Markdown exports.

### Preserved
- Existing ChatGPT collection, asset capture, Markdown, HTML, PDF and Obsidian export paths.
- Intelligent UI cards remain intact and interactive in HTML exports; embedded AppBlock code is preserved.
- Upstream MIT license and attribution.
