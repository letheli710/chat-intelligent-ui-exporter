# Export formats in detail

[← Back to the README](../README.md)

Every format is made on your computer from the conversation as ChatGPT's website returns it. The extension does not scroll the page or take screenshots of it, and calls no AI service.

- [Markdown text only (.md)](#markdown-text-only)
- [Markdown package (.zip)](#markdown-package)
- [Intelligent UI cards](#intelligent-ui-cards)
- [HTML page](#html-page)
- [PDF (print)](#pdf)
- [Obsidian](#obsidian)
- [Markdown and Obsidian settings](#markdown-and-obsidian-settings)
- [Not supported yet](#not-supported-yet)

## Markdown text only

The answer text as editable Markdown, with tables, code blocks, formulas and source links.

- The document title is `#`, and each message is a `##` section (**You** / **ChatGPT**, or names of your own). Headings inside an answer start at `###` whatever level the answer used, so the outline stays tidy.
- One answer split into several messages by ChatGPT (a note before a tool call, the tool output, the final answer) stays in one *ChatGPT* section.
- `utm_source=chatgpt.com`, which ChatGPT adds to links, is removed.
- Text on cards is written as it is: `*`, `` ` ``, `<`, `&`, `#` and `$` are escaped so they do not turn into bold, code, HTML, tags or formulas.
- With **YAML properties** on (the default; for Obsidian, **Note properties**), the file starts with YAML: title, source, time, model, and `format`, which says which Markdown it is (`Markdown` or `Obsidian Markdown`, the same words in every language).

## Markdown package

The Markdown plus every file it refers to. Keep `conversation.md` next to `assets/`, or the images will not show.

```text
<chat title> - <date>/
├── conversation.md    the text
├── assets/            original images, card pictures, embedded-app previews
└── files/             attachments and files from the code interpreter (CSV, …)
```

What could not be saved in full is listed at the end of `conversation.md`. With *Settings → Advanced → Markdown: include data files* on, the ZIP also holds `manifest.json` (version, settings, timings, how each card was written) and, in `ui/`, the raw data (JSON) of each interactive card; saving to Obsidian then also writes that JSON (no `manifest.json`).

- **Attachments**: PDFs, spreadsheets and other files you uploaded go to `files/`, linked above your question as *Attachment: name*.
- **Images**: uploaded, generated and search-result images are saved. With *Keep originals* off (the default), large ones are made smaller: web pictures to 1024 pixels, images ChatGPT generated to a JPEG of at most 1600 pixels, and a very large PNG becomes WebP; turned on, every picture keeps its own size. A row of search images becomes one thumbnail strip, with the originals listed below. In Obsidian's Markdown, images ChatGPT generated stand side by side, up to three to a row.
- **Galleries** (ChatGPT shows the first few pictures, usually 3, and the rest after a click), set in *Galleries*: **Shown only** (the default) keeps the shown ones as one picture and leaves the rest out, which the end of `conversation.md` says; **Rest in a box** puts the rest in a box under them (not in Basic, which has no boxes); **All in one picture** puts every one in the picture.
- **Mermaid diagrams** are saved as an SVG picture, with their code in a box under it titled *Mermaid code*, so every app shows the diagram. One the extension cannot draw (a mind map, a Sankey diagram) stays code. A single .md file has no pictures: there the code is written as it was, for the app to draw.
- **Writing blocks** (an e-mail or a letter on a card) are plain text, with their subject in bold on top.
- In HTML, generated images are shown at the width ChatGPT gives them; two or more from one reply show as one large image with a column of small ones to switch between, and print one after another.
- **Code interpreter**: charts and generated files are downloaded, and links in the answer point to the local copies. Files that only appear on a card (a download card, for example) are downloaded too and listed at the end of the answer as *Files made by code*. A scrollable DataFrame is saved as a full CSV, with the first 10 rows shown in the text.
- **Maps**: the map ChatGPT drew (with its rating pins) is captured from the page, followed by a list of places: name (linked to the website or Yelp), category, rating, address, map link and description. Capturing needs the tab in front; otherwise only the list is kept. In Obsidian's Markdown the list is folded under the map, titled with the number of places.
- **Embedded apps** (AppBlock: WebGL, canvas, animations): run for about a second, captured as a preview picture, with a link to open the original.
- **ChatGPT native demos** (ready-made interactive visualizations by OpenAI, such as Ohm's law or Hooke's law, that some answers show): they run only in ChatGPT and the extension cannot read or copy them, so it saves a picture taken from the page, with one line under it: *🎞 ChatGPT native demo: name* and a link chosen in *Settings → ChatGPT native demos*:
  - **Shared**: a shared link made in your ChatGPT account for that native demo, the same as its share button in ChatGPT. Anyone with the link sees only the native demo, not your chat. By default a card asks each time (*When exporting native demos*); if nobody answers within 8 seconds of the pictures being searched for, none is made and the place in the chat is linked instead; the links are listed in ChatGPT under *Settings → Data controls → Shared links*.
  - **In the chat**: the address of your own conversation. Opened in Chrome with the extension, it scrolls to the native demo, even after many more turns. Only you can use it; nothing is created in ChatGPT.
  - **None**: just the picture and the name.

  Taking the pictures needs the ChatGPT tab in front while exporting. A native demo whose picture cannot be taken gets a placeholder picture with its name where the picture would be (or only its name in the text, with *No picture: Name only*), and the end of `conversation.md` says which ones; *Pictures: Placeholder* takes no pictures at all: native demos and ChatGPT’s own widgets (scores, stock charts and the like) all get the placeholder with their name, the native demo’s name and link following it. The HTML page shows the same picture and link, with an ⓘ that explains the *In the chat* link. With *Pictures: Placeholder*, a widget inside a card shows its name there instead of a placeholder.

## Intelligent UI cards

- **Image-and-text list cards** (one picture with a block of text, repeated) become a Markdown table: thumbnail on the left (click for the original), editable text on the right.
- **All other cards** are drawn as a picture in the extension's sandbox page, with the search images inside them. In a ZIP the picture is a JPEG at 1.5 times the size it is shown at, and says to show it at half, so it stays sharp and about half the size of a PNG. With *Card text* on (the default), the card's words follow in a part titled *Card text*, so they can be copied and searched; off, the picture stands alone.
- **In Obsidian's Markdown**, with *Cards as HTML* on, every card that only shows something (no button, input, slider and the like) is written as HTML instead, see [below](#markdown-and-obsidian-settings). One that cannot be is a table or picture, as here.
- If a step fails (an image that did not download, a picture that cannot be decoded), the card falls back to a PNG, and if there is no PNG either, to text only. With *Markdown: include data files* on, `manifest.json` records which way each card was written and why.
- If a card cannot be drawn at all (its program fails), the answer keeps ChatGPT's own fallback text. What that text leaves out, such as quiz questions or search images, follows in a collapsible note, and a note at the end of `conversation.md` gives the reason.
- ChatGPT adds new card components from time to time. When a card uses one the extension does not know yet, its text is still kept, but the card may be laid out differently from ChatGPT; the end of `conversation.md` names the components.
- Text that a card only shows in another state (another tab, an opened section, something that appears after ticking a box) is listed at the end of the answer, under *Card content in other states*.

## HTML page

A page that looks like ChatGPT (its own styles, no OpenAI CSS, fonts or logo), complete and ready to open.

- **Text**: headings, lists, tables, quotes and images, with ChatGPT's own sizes and spacing; task lists with round marks. Your questions appear as speech bubbles, attachments as file cards.
- **Code blocks** are titled with the language's name and have two buttons, *Wrap lines* and *Copy*. Python, JavaScript / TypeScript, JSON, C / C++, Rust, the other curly-brace languages (Java, C#, Go, Kotlin, Swift, PHP…), shell, SQL and diffs are coloured as on ChatGPT; other languages stay one colour. A long block scrolls inside itself (about a third of the window's height, as on ChatGPT); printed, it is whole and its lines wrap.
- **Charts the code interpreter drew** sit in a card under their title.
- **What the model says before it starts working** (ChatGPT folds it under "Worked for 9s") is folded the same way, closed; a click opens it. In Markdown, and in the PDF made from it, it is a note titled the same (`> [!note] Worked for 9s`), not folded.
- **Long code blocks** keep to a height and scroll unless *Settings → HTML page → Long code blocks scroll* is turned off; then every block is shown in full.
- **Formulas** are read by Temml (a KaTeX fork that writes MathML) and drawn by the browser with the computer's own math font, with the LaTeX source kept inside, so copy and search find it. The page carries no formula fonts: formulas add about 6 KB of styles and about half a KB each (and a 9 KB font when one uses script letters or primes). They read the same LaTeX as on ChatGPT; the letter shapes are the computer's (Cambria Math on Windows, STIX Two Math on a Mac), not ChatGPT's. A formula Temml cannot read is drawn by the cards' own reader, or shown as its source.
- **Mermaid diagrams** show as the diagram ChatGPT drew, when it is on ChatGPT's page at the moment of the export (ChatGPT keeps only the turns near the screen on the page, so scroll to the diagram first). *⋯* over the diagram gives *Show source*, *Copy as code* and *Download image* (an SVG), the arrows show it large, and *Preview* in the code goes back to the diagram. When the diagram cannot be taken from the page (it is not there, or ChatGPT shows its source), the extension draws it with the Mermaid it carries, in colors close to ChatGPT’s; one it cannot draw keeps its code block.
- **Cards run again.** Each card runs its program in a sandboxed frame, starting where you left it on ChatGPT (ChatGPT keeps what you set in a card; one you never touched starts from its default state). Tabs, sliders, menus, date pickers, radio buttons, checkboxes, sections and buttons all work, carousels scroll sideways, and cards in the same answer share their state. *Copy* buttons copy; buttons that would send a new message in ChatGPT show what they would have sent. Charts can show their data as a table. A static copy of each card is kept in the page for printing, or if scripts are off.
- **Embedded apps** run as they are in a sandboxed frame that grows with its content; *Open in a new window* shows one alone. When printed, the preview picture is shown. An app that loads things from the web goes online as usual.
- **Export settings**, beside the export time at the top, opens a small table of what the settings did to this file: web images (only the three shown of each group, compressed or not), generated images (original, full size as WebP, or compressed), tags in an answer that work here and are plain text on ChatGPT, and the online map button. Only what the conversation has is listed; the ⓘ of each row says where to change it. When printed, every row but the map's is shown.
- **What a card holds**: a card that works in the file carries what it needs to, as you left it. That includes what you typed into a form, such as a name or an e-mail address, even where the card now only says it was sent. Keep this in mind before you share the file.
- **Maps** open offline, showing the picture captured at export and the list of places. With the setting *Online map button in the HTML* on (the default), the reader can click *Open the draggable map online* to load OpenStreetMap tiles, with pins, drag and zoom (Ctrl + wheel, or + −). If no tile loads within 4 seconds, or tiles keep failing, it goes back to the picture. The map loads no scripts from the web. Pictures in the text and apps that load web resources are not affected by this setting.
- **HTML written inside answers** is filtered when kept: anything that could run code is removed, and a box says what and why. See [What the HTML export removes, and why](html-filter.md).

### One file or ZIP

Both open and work the same, even with a double-click from your disk (`file://`): card programs and data are inside the page, and frames use `srcdoc`.

| | One HTML file (default) | ZIP |
| --- | --- | --- |
| What you get | `<title> - <date>.html` | `<title> - <date>.html.zip` with `conversation.html`, `assets/`, `files/` (and `manifest.json` with *Advanced → HTML (ZIP): include manifest.json* on; the page never reads it) |
| Good | One file, easy to forward and store | Small page that opens fast; originals can be taken out |
| Watch out | About a third larger than the pictures in it | Unzip and keep the folders together |

When the selected messages carry more than 10 pictures and files, the line under *Export* (sidebar) and the info line (toolbar panel) become **⚠ Large file: switch to ZIP →**. One click switches; the panel does not move. A ZIP chosen before version 0.11.37 stays ZIP.

### File size

- A chat without cards carries no card program; one HTML file is usually a few tens of KB.
- A chat with cards carries one copy of the card program (the exporter's own code, the same in every file). By default it is gzip-compressed inside the file and unpacked when the page opens; browsers older than 2023 use the unpacking code the page brings with it. Each card's own code and data (`export-data`) are compressed too. A short English comment at the top of the file says what is compressed and how to export without compression.
- If the card program is missing or cannot be unpacked, the cards stay as still pictures.
- With *Settings → Advanced → HTML: compress the card program and data* off, nothing in the file is compressed.

## PDF

**PDF (print)** lays the chat out and opens the print dialog right on the ChatGPT page; choose **Save as PDF**. The PDF is a still copy of what the chat shows when opened.

- **Real text**: built from text and layout, not stitched screenshots, so you can select, search and click links. It contains what the Markdown package does (text, original images, card pictures, app previews, map pictures), on A4 pages. No page reading, no network, no AI.
- **Cards** are drawn as you left them on ChatGPT. A card taller than a page is cut at a blank line and continues on the next. Image-and-text list cards become a list with the picture on the left and selectable text on the right. The card's text sits invisibly behind its picture, in reading order, so search and copy still find it.
- **Collapsed blocks are open**: card text, original-image lists, other card states.
- **Left out**, as on the ChatGPT page: the thinking process, and the code the interpreter ran with its intermediate output. Generated charts and files stay in the text (files by name).
- **Layout**: A4 portrait with page numbers. Long code wraps. Wide tables first break long strings and use a smaller font, then get a landscape page of their own. Formulas become readable text (super- and subscripts, fractions, Greek letters); matrices and multi-line formulas are approximate. HTML written in answers shows as text, as on ChatGPT.
- **Fonts** are your system's, embedded by Chrome. On Windows: Microsoft YaHei, Segoe UI, Cascadia Mono, Cambria Math. macOS should use PingFang; not yet tested there.
- The default file name is the chat's title. Chrome's own header and footer (date, title, address) do not appear even if the option is ticked.

Known limits: joined emoji (👨‍👩‍👧‍👦) and the joined letters of Devanagari and Malayalam display correctly, but Chrome leaves them out of the text layer, so copy and search miss them; Arabic copies in display order. Images that failed to download show as *[Image not downloaded: …]*.

## Obsidian

Choose **Obsidian** as the format. *Export* becomes **Save | Open**:

- The first time, a page opens where you pick your notes folder (Chrome asks for permission once). Notes go to `<folder>/<chat title>/` with their `assets/` and `files/`, as in the ZIP.
- **Open** opens the note saved last from this chat in Obsidian (`obsidian://open`).
- Change the folder under *Settings → Obsidian → Notes folder*.
- A note saved to Obsidian is always in Obsidian's Markdown. *Settings → Obsidian → Cards as HTML* (on) writes cards as HTML; off, the note has no HTML at all and cards are pictures. *Markdown style* and *Collapsible blocks, etc.* do not count here.
- With *Settings → Obsidian → Save to → Download*, nothing is written into a folder: the note's folder (`<chat title>/<chat title>.md` with its `assets/` and `files/`) is downloaded as a ZIP, to unzip into your vault. *Export* then stays one button, and *Choose where to save on every export* applies.

## Markdown and Obsidian settings

The Markdown file and package, and Obsidian, each have their own group in the settings, so a note can be set up for Obsidian without changing the Markdown you send elsewhere. The pictures of both (galleries, originals, card text) are set once, in *Markdown & Obsidian pictures*. The text is the same everywhere; what differs is where the things ChatGPT keeps tucked away go (a card's text, the rest of a gallery, the note before "Worked for"), and how large pictures are. The `format` line at the top says which Markdown a file is.

| | Markdown, Basic | Markdown, GitHub style (default) | Obsidian |
| --- | --- | --- | --- |
| Extras | A small heading and plain paragraphs | A note box (`> [!NOTE]`) | A box folded under its title (`> [!note]-`) |
| Pictures | As they are | As they are | With a width (`![…\|480](…)`), about as on ChatGPT; uploads and generated images side by side |
| PDF files | A link | A link | A link, and the PDF folded under it |
| Cards | Picture | Picture | HTML or picture (*Cards as HTML*) |
| HTML written in answers (`<svg>`, `<details>`) | *Collapsible blocks, etc.*: as text (default) or kept | the same | Kept with *Cards as HTML* on, as text with it off |
| Properties (title, source, time, model) | *YAML properties*, on | the same | *Note properties*, on |
| Shows well in | Any app | GitHub, Typora (turn on its GitHub Style Alert), Obsidian | Obsidian |

An app that does not know a box shows it as a plain quote with a few marks at the start; nothing is lost. *As text* is for apps that may strip HTML (GitHub, Notion import, plain editors).

With *Cards as HTML* on, a card is HTML that follows the theme (light and dark), with live links, formulas as MathML, and pictures that open on a click; cards with controls stay pictures. A card's HTML is one line with inline styles only. It has no scripts, no outside pictures and only the tags on a short list; a card that does not pass that check falls back to a table or picture.

Code blocks, inline code, formulas and autolinks are the same in every style. With *Markdown: include data files* on, `manifest.json` records the choices in `exportProfile`, and how long each step took in `run`.

## Not supported yet

- Other answers you regenerated: only the one shown on the page is exported.
- Combined card states: cards start where you left them; other states are listed as text.
