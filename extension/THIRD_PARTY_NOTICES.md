# Third-party notices

Markdown code-fence sizing and KaTeX annotation extraction are adapted from approaches in otaliptus/chatgpt-markdown-exporter, reviewed 2026-10-12:
https://github.com/otaliptus/chatgpt-markdown-exporter/blob/main/content.js
MIT, Copyright (c) 2026 Talip. Full license: licenses/otaliptus-MIT.txt.

JSZip is bundled locally for ZIP creation. Its version and copyright are recorded in the jszip.min.js header; license is in licenses/JSZip-LICENSE.md. marked v15.0.12 (marked.min.js, unmodified) is bundled locally to turn Markdown into the HTML export's page. MIT, Copyright (c) 2018+ MarkedJS and 2011-2018 Christopher Jeffrey. License: licenses/marked-LICENSE.md. The PDF print page (print.html) bundles the same marked release as marked.umd.js. 

Temml 0.14.0 (temml.min.js, unmodified but for one character, U+FFFF, written as its escape because Chrome refuses extension files that hold it; and its stylesheet Temml-Local.css and font Temml.woff2 in temml-assets.js, written by scripts/build-temml.cjs) reads the formulas of the HTML export and writes them as MathML. It is put into the ChatGPT tab only when an export has formulas, and the exported page holds its stylesheet (and the font when a formula uses it). MIT, Copyright (c) 2020 Ron Kok; Temml is a fork of KaTeX (MIT, Copyright (c) 2013-2020 Khan Academy and other contributors), and its font is a re-mapped KaTeX_Script (SIL Open Font License 1.1). License: licenses/Temml-LICENSE.txt.

Mermaid 11.6.1, the tiny build (@mermaid-js/tiny, mermaid.tiny.js, unmodified) draws the Mermaid diagrams of the HTML export that ChatGPT's page is not showing at the time. It is put into the ChatGPT tab only when an export has such a diagram, and the exported page holds only the drawing (an SVG), not the library. MIT, Copyright (c) 2014 - 2022 Knut Sveidqvist; the build includes its dependencies (among them d3, dagre-d3-es, DOMPurify, dayjs, lodash-es, khroma, roughjs, stylis), each under its own permissive license as named in the file. License: licenses/Mermaid-LICENSE.txt.

Card icons are the shapes of Lucide icons (lucide-static 1.48.0, 211 icons, embedded in dil-render.js by scripts/build-icons.cjs; nine more are written into html-export.js for the HTML page's buttons). ISC, Copyright (c) 2026 Lucide Icons and Contributors. License: licenses/lucide-LICENSE.txt.

The Obsidian mark on the Obsidian buttons is the Obsidian icon of Simple Icons (simple-icons 16.40.0), CC0 1.0. Obsidian is a trademark of Dynalist Inc.; it is shown only to say that the button saves to Obsidian.

No remote scripts are loaded. An exported HTML page loads only map tiles from tile.openstreetmap.org when the reader is online and the map option was on.

The exporter implementation is a new prototype. The previously installed proprietary ChatGPT Exporter has not been copied.
