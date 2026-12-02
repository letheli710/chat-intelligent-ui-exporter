# Changelog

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
