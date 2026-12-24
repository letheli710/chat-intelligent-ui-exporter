<p align="center">
  <img src="extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  Save ChatGPT conversations, including their interactive <b>Intelligent UI</b> cards,<br>
  as Markdown, HTML, PDF or straight into Obsidian. Everything happens on your computer.
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 languages" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="No tracking" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <b>English</b> ·
  <a href="docs/readme/README.zh-CN.md">简体中文</a> ·
  <a href="docs/readme/README.zh-TW.md">繁體中文</a> ·
  <a href="docs/readme/README.ja.md">日本語</a> ·
  <a href="docs/readme/README.ko.md">한국어</a> ·
  <a href="docs/readme/README.es.md">Español</a> ·
  <a href="docs/readme/README.pt-BR.md">Português</a> ·
  <a href="docs/readme/README.fr.md">Français</a> ·
  <a href="docs/readme/README.de.md">Deutsch</a> ·
  <a href="docs/readme/README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#settings">Settings</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="PRIVACY.md">Privacy</a> ·
  <a href="#feedback-and-contributing">Feedback</a>
</p>

<p align="center">
  <img src="docs/images/sidebar.png" width="860" alt="The export sidebar open beside a ChatGPT conversation, with every message ticked and HTML page chosen as the format">
</p>

> [!NOTE]
> **New in 1.6.0** · [Release notes](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **Markdown that suits where you read it.** *Markdown style*: GitHub style (the default) puts extras such as a card’s text in note boxes; Basic shows well anywhere. Notes saved to Obsidian fold the extras away, size pictures about as on ChatGPT and, with *Cards as HTML* on, write cards as HTML that follows your theme. Galleries, original pictures and card text are set once, in *Markdown & Obsidian pictures*.
> - **Mermaid diagrams inside a card** now stand below the card’s picture in Markdown, where Obsidian and GitHub draw them, instead of hidden in the folded card text ([#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)).
> - **Smaller buttons in the bottom right corner**: two round icons beside the input box, or just above it when there is no room, such as with a Work chat’s side panel open. *Button position* in the settings moves them to ChatGPT’s top bar, after the chat’s title or beside Share. They no longer lie over a picture opened large, and nothing shows until the chat has loaded.

## Why this exists

ChatGPT answers are no longer just text. They hold tables, formulas, generated images, files from the code interpreter and, more and more often, **interactive cards** (Intelligent UI) with tabs, sliders and buttons. Copy-paste loses most of that, and ChatGPT's own data export gives you raw JSON.

This extension reads the conversation the way the ChatGPT page does and writes it out completely:

<table>
  <tr>
    <td width="33%" valign="top">
      <b>Nothing is lost</b><br><br>
      Text stays editable, original images and files are downloaded, and every card is kept as a picture <i>plus</i> its text, so it is still searchable.
    </td>
    <td width="33%" valign="top">
      <b>Cards keep working</b><br><br>
      In the HTML export, cards run again: switch tabs, move sliders, see the numbers change.
    </td>
    <td width="33%" valign="top">
      <b>Private by design</b><br><br>
      No server, no account, no analytics, no AI calls. See <a href="PRIVACY.md">PRIVACY.md</a>.
    </td>
  </tr>
</table>

## Install

**[Add it from the Chrome Web Store](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)**, then open a conversation on [chatgpt.com](https://chatgpt.com). Two round buttons appear in the bottom right corner, beside the input box.

The store version updates after Google's review, so it can be a few days behind the newest release here.

<details>
<summary><b>Install from GitHub instead</b></summary>
<br>

1. Download `chat-intelligent-ui-exporter-<version>.zip` from the [latest release](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest) and unzip it. (Or download this repository and use its `extension` folder.)
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder.

</details>

**Browsers.** Made for and tested in **Google Chrome**. **Microsoft Edge**, **Brave**, **Opera** and **Vivaldi** are built on Chromium and support Manifest V3 extensions, so it should work there too, but they are not tested. Firefox and Safari are not supported.

## Quick start

Open a conversation on [chatgpt.com](https://chatgpt.com). Two round buttons appear in the bottom right corner, beside the input box: **Select** (the list icon) and the export button, whose icon shows the current format (point at it to read the name). The small arrow on the export button changes the format. *Button position* in the settings moves them to ChatGPT’s top bar, after the chat’s title or beside Share.

<p align="center">
  <img src="docs/images/buttons.png" width="680" alt="The two round buttons beside ChatGPT’s input box: Select, and the export button with a small arrow for its menu">
</p>

### Export the whole chat

1. **Pick the format first.** Click the arrow next to the export button and choose Markdown text only, Markdown package, HTML page, PDF or Obsidian. The choice is remembered, and the button shows it.
2. **Click the export button.** The chat is exported at once in that format: every message, unless you ticked only some (see below). If you never picked a format, it is the Markdown package (`.zip`).

<p align="center">
  <img src="docs/images/export-html.gif" width="860" alt="Clicking the arrow next to the export button, choosing HTML page, then clicking the button, which now shows the HTML icon; a message says the HTML was exported">
</p>

### Export only some messages

1. Click **Select** (or press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>). The sidebar opens with every message ticked.
2. Untick what you don't want. The buttons at the top tick all messages, only your questions or only the answers.
3. Click **Export** at the bottom of the sidebar. The format menu is there too.

With the buttons in ChatGPT’s top bar, there is also a quick choice without the sidebar: the arrow next to **Select** has *All messages*, *Questions only* and *Answers only*. Then click the export button.

<p align="center">
  <img src="docs/images/export-flow.gif" width="860" alt="Clicking Select, unticking two messages in the sidebar, then clicking Export at the bottom of it">
</p>

### From the toolbar

<img src="docs/images/popup.png" width="300" align="right" alt="The toolbar panel: the current chat, its export format and the Export HTML button, with settings below">

Click the extension's icon in Chrome's toolbar. The panel shows the chat you are on, its format and an **Export** button, plus **Select…**, which opens the sidebar. The settings are below.

<br clear="right">

### Where the file goes

- Files go to your **Downloads** folder. To pick a folder each time, turn on **Choose where to save on every export** (in *Settings → General*).
- **Obsidian:** choose *Obsidian* in the format menu. The first time, a page opens where you pick your notes folder (Chrome asks for permission once). After that, **Save** writes the note into that folder and **Open** opens it in Obsidian. Change the folder under *Settings → Obsidian → Notes folder*. To get a ZIP instead, set *Settings → Obsidian → Save to* to **Download**.

## Features

### Export formats

| Format | File | Best for |
| --- | --- | --- |
| **Markdown text only** | `.md` | Notes apps, quick copies. Markdown with tables, code, formulas and source links. |
| **Markdown package** | `.zip` | Keeping everything: Markdown plus original images, card pictures, attached and generated files. |
| **HTML page** | `.html` (or `.html.zip`) | Reading and sharing. Looks like ChatGPT, and the cards are interactive. |
| **PDF (print)** | via the print dialog | Printing and handing in. Real text you can select and search, A4 layout. |
| **Obsidian** | a note, with `assets/` and `files/`, in your vault | Keeping chats in Obsidian. Same content as the Markdown package, saved straight into a notes folder you pick, or downloaded as a ZIP. |

**What the Obsidian note looks like.** It is Markdown that Obsidian reads natively: properties at the top (title, source, time and model), cards that only show something as HTML that follows your theme, cards with buttons or sliders as a picture followed by their text in a collapsed callout (`> [!note]-`), and the images next to the note in `assets/`. HTML that ChatGPT wrote inside an answer, such as a `<details>` block or a small `<svg>` drawing, is kept working by default: the block opens and closes, the drawing appears. With *Cards as HTML* off, the note holds no HTML and every card is a picture. Obsidian has its own group in the settings for this and for the properties, apart from Markdown's, where the same HTML is shown as text by default, as on ChatGPT, so the file reads the same in any app. See [Markdown and Obsidian settings](docs/export-formats.md#markdown-and-obsidian-settings).

You can export a whole conversation or only the messages you tick, from saved chats (`/c/…`) and shared links (`/share/…`). Long conversations usually finish in about a second, even with the tab in the background. The details of every format are in [docs/export-formats.md](docs/export-formats.md).

### Intelligent UI cards, kept two ways

**What is Intelligent UI?** More and more ChatGPT answers include an interactive card instead of plain text: a budget you adjust with buttons and a slider, a chart with tabs, a quiz, a list of places. These cards are small programs that ChatGPT runs inside the answer. Copying the answer loses them, and ChatGPT's own data export only has their raw data. This extension keeps each card completely, in two ways:

<table>
  <tr>
    <td width="50%" valign="top">
      <b>HTML page: the card still works</b><br><br>
      <i>1. In ChatGPT, choose HTML page and click Export.</i><br>
      <img src="docs/images/export-html.gif" alt="In ChatGPT: choosing HTML page in the menu next to the export button, then clicking it"><br><br>
      <i>2. Open the exported <code>.html</code> file in Chrome, offline. The card runs again: Budget / Comfort / Luxury and the days slider change the totals.</i><br>
      <img src="docs/images/html-card.gif" alt="The exported HTML file opened in Chrome: switching between Budget, Comfort and Luxury and moving the days slider changes the totals">
    </td>
    <td width="50%" valign="top">
      <b>Markdown: a picture plus searchable text</b><br><br>
      <i>The card picture <code>assets/card-a2-1.jpg</code> from the Markdown package. It is a still picture of the card's default state: nothing in it can be clicked.</i><br>
      <img src="docs/images/markdown-card.jpg" alt="The card drawn as a still picture for the Markdown export"><br><br>
      <i>In <code>conversation.md</code>, the picture is followed by the card's text in a note box, so you can search and copy it:</i>
<pre lang="markdown">![Interactive card](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **Card text**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; Options: Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- Text that a card only shows in another state (another tab, an opened section) is listed under *Card content in other states*, so nothing hides behind a click.
- In the HTML page, forms in cards can be submitted, embedded apps follow the card's controls, and the parts of a stacked bar sit side by side, as in ChatGPT.

### ChatGPT native demos

Some ChatGPT answers include a native demo: a ready-made interactive visualization by OpenAI, such as Ohm's law or Hooke's law. It runs only inside ChatGPT, so the export keeps a **picture** of it, its **name** and a **link**.

**Pictures, without scrolling your chat first**

<p align="center">
  <img src="docs/images/no-scroll.en.gif" width="640" alt="Left: a hidden copy of the chat is loaded and the pictures are taken there while your chat stays still. Right: the fallback, which scrolls your chat and goes back">
</p>

- Native demos already on the screen are taken directly. For the others, the extension loads a hidden copy of the same chat inside the page and takes the pictures there, so the chat you are reading stays still.
- What that misses is found by scrolling the chat, as before, and the chat goes back to where you were.
- No-scroll pictures are limited to 8 times in 10 minutes by default. See the [FAQ](#faq) for why, and how to change it.

**Links, after asking you**

<p align="center">
  <img src="docs/images/ask-card.en.gif" width="640" alt="The small card at the bottom right: Make links, Don't make or wait 8 seconds, Remember my choice, and Skip">
</p>

| Link | Who can open it | What they see |
| --- | --- | --- |
| **Shared** | Anyone with the link | Only that native demo, not your chat |
| **In the chat** | Only you: signed in to your ChatGPT, in Chrome with this extension | The native demo in your own chat |
| **None** | No link | — |

- By default a small card asks on every export whether to make shared links. If you don't answer within 8 seconds after the pictures are found, no shared link is made and the native demos link to their place in your chat instead.
- Shared links are made in your own ChatGPT account. You can delete them in ChatGPT under Settings → Data controls → Shared links.
- If finding the pictures takes longer than 2 seconds, you can click **Skip**. A picture that can't be taken becomes a placeholder with the native demo's name.

### Incognito windows

Export, the toolbar panel, the settings and **Save to Obsidian** also work in incognito windows. Turn on **Allow in Incognito** in the extension's details first. Once all incognito windows are closed, the Obsidian folder has to be picked again.

## How it works

```mermaid
flowchart LR
    A["ChatGPT tab<br/><small>your signed-in session</small>"] -->|reads the chat, like the page does| B["Extension<br/><small>runs in your browser</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("Your computer")]
```

- The extension asks ChatGPT's own website for the conversation, with the sign-in your browser already has. Reading the chat does not scroll the page.
- Cards are drawn by running the card's program in an isolated sandbox page inside the extension, so the picture matches what ChatGPT shows.
- ChatGPT's native demos run only on the ChatGPT page, so their pictures are copied from there, as described [above](#chatgpt-native-demos).
- Nothing goes to a server of ours, because there is none.

## Settings

Open them from the gear in the sidebar, the toolbar panel, or the extension's options page. The ⓘ next to a setting explains it; many also open an explanation page with examples and small animations, with a contents list by group at the top. They are grouped by format: General first, then one group each for the HTML page, Markdown and Obsidian.

<details>
<summary><b>See the settings page</b></summary>
<br>
<img src="docs/images/settings.png" width="560" alt="The settings page, grouped by format: General, HTML page, Markdown, Obsidian, Markdown & Obsidian pictures, ChatGPT native demos, File name, Buttons on the page, Advanced">
</details>

| Group | What is in it |
| --- | --- |
| **General** | Default format; **Choose where to save on every export** (instead of Downloads); close the sidebar after exporting; role names; language (follows your browser, or one of 10). |
| **HTML page** | **Page form**: one file (the default, easy to send) or a ZIP with folders (better for many pictures). Web images and generated images: kept whole or made smaller. The online map button, and long code blocks that scroll. [More](docs/export-formats.md#html-page) |
| **Markdown** | For the text file and the package. **Markdown style**: GitHub style (the default) puts extras, such as a card's text or the rest of a gallery, in note boxes that GitHub, Typora and Obsidian draw; Basic shows well anywhere. **Collapsible blocks, etc.**: HTML that ChatGPT wrote in an answer, shown as text (the default) or kept working; the HTML page follows this too. YAML properties (title, source, time, model) and message times. [More](docs/export-formats.md#markdown-and-obsidian-settings) |
| **Obsidian** | **Save to**: your notes folder (the default), or **Download** a ZIP to unzip into your vault. **Cards as HTML** (on): cards as HTML that follows your theme, HTML in answers kept; off, no HTML in the note and cards are pictures. Note properties, model name and message times, set apart from Markdown's. [More](docs/export-formats.md#obsidian) |
| **Markdown & Obsidian pictures** | **Galleries**: only the pictures ChatGPT shows first (the default), the rest in a box, or all in one picture. **Keep originals** off (the default): large pictures are made smaller, for a smaller ZIP. **Card text**: a card's words under its picture, to copy and search. |
| **ChatGPT native demos** | Ask each time or export directly; how long the card waits; the link (Shared / In the chat / None); **Pictures**: a screenshot or a placeholder; when no picture can be taken, a placeholder or the name only; no limit on no-scroll pictures. See [ChatGPT native demos](#chatgpt-native-demos). |
| **File name** | Title, title and date, date and title, or a prefix of your own; the version at the end if you like. |
| **Buttons on the page** | The buttons on the page (after the chat’s title, beside Share or in the bottom right corner) and the sidebar's keyboard shortcut. |
| **Advanced** | Data files for looking into a problem, the HTML's compression, raw JSON, and restoring the defaults. |

## Privacy and permissions

The extension never sends your conversations anywhere. The full policy is in [PRIVACY.md](PRIVACY.md); in short:

| Permission | Why it is needed |
| --- | --- |
| `chatgpt.com`, `chat.openai.com` | To show the buttons, read the conversation you are looking at and, only when you choose, make shared links for native demos. |
| `images.openai.com` | To download the pictures from search results, without cookies. |
| `scripting` | To add the panel to ChatGPT tabs that were already open when the extension was installed or updated. |
| `downloads` | To save the exported file. |
| `storage` | To remember your settings, on your computer only. |

> [!TIP]
> An exported HTML page behaves like any web page: if the chat itself points to pictures or apps on the web, your browser loads them when you open the file. The map stays offline unless you click *Open the draggable map online*.

## FAQ

<details>
<summary><b>The keyboard shortcut does nothing, or opens the toolbar panel instead of the sidebar.</b></summary>

Chrome only assigns the suggested <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> when the extension is first installed, and not if another extension already uses those keys. Open `chrome://extensions/shortcuts` and set the row **Open / close the export sidebar**. The other row, Chrome's own, opens the toolbar panel. The extension's settings show which key is set right now.
</details>

<details>
<summary><b>One HTML file or ZIP?</b></summary>

Both look and work the same. One file is easiest to send but is about a third larger than the pictures in it. With many pictures, ZIP opens faster and lets you take the originals out. When a chat has more than 10 pictures and files, the extension suggests ZIP for you, one click away.
</details>

<details>
<summary><b>Some parts of an answer are replaced by a "Removed" box in the HTML page.</b></summary>

When HTML that ChatGPT wrote is kept, anything that could run code (embedded pages, players, forms, script links) is removed before it goes into your file. The box says what was removed and links to [docs/html-filter.md](docs/html-filter.md), which explains each case.
</details>

<details>
<summary><b>Does it export the other answers I regenerated?</b></summary>

Not yet: only the answer currently shown on the page. Cards are exported in their default state, because ChatGPT does not save what you clicked; other states are listed as text.
</details>

<details>
<summary><b>The images are missing in my Markdown app.</b></summary>

Keep `conversation.md` next to its `assets/` folder; the images are linked relatively. Use **Markdown package (.zip)** to get the images; **Markdown text only** writes just the Markdown.
</details>

<details>
<summary><b>Does it work with shared links and the free plan?</b></summary>

Yes. Saved chats and shared links both work, on any plan. You need to be signed in for your own chats; shared links work signed out as long as ChatGPT shows them.
</details>

<details>
<summary><b>Why are native demo pictures sometimes found without scrolling, and sometimes by scrolling the chat?</b></summary>

Pictures of ChatGPT's native demos that are not on the screen are first copied from a hidden copy of the same chat, loaded inside the page, so your chat does not move. To ChatGPT this is your browser opening that chat once more. The extension does this up to 8 times in 10 minutes by default, counted across your tabs (a normal and an incognito window that export at the same time can go over); after that it finds the pictures the earlier way, by scrolling the chat, which is slower and needs the tab in front. The export is the same either way.

This limit is the extension's own caution, not a quota from OpenAI. We have no evidence that opening many chats quickly gets an account slowed down, limited or closed, and no evidence that it does not. The two numbers are in `extension/settings.js` (`FRAME_LIMIT`, `FRAME_WINDOW`). If you raise them in your own copy, the risk is yours. The limit can also be turned off in the settings ("No limit on no-scroll pictures", off by default). The settings ask you to confirm before it goes on, and the same risk applies.
</details>

<details>
<summary><b>Some native demos have no picture, only their name.</b></summary>

Keep the ChatGPT tab in front while exporting. In a background tab, only the native demos already drawn on the page can be taken. A native demo that still can't be taken, or that you skipped, gets a placeholder with its name, or only its name if you set **No picture** to *Name only*.
</details>

<details>
<summary><b>Is anything sent to OpenAI or to you?</b></summary>

The extension only talks to ChatGPT's website to read the conversation you asked to export, as the page itself does, and to make shared links for native demos when you choose that. Nothing is sent to the developer. The *Report a problem* link opens a Google Form with your version, language, Chrome and system filled in (Google gets these when it opens); the developer gets what you write only if you submit it, and if you are signed in to Google, Google may save a draft before that.
</details>

## Documentation

- [Export formats in detail](docs/export-formats.md): what each format contains, the ZIP layout, how cards, maps, embedded apps and PDF pages are handled.
- [What the HTML export removes, and why](docs/html-filter.md)
- [Privacy policy](PRIVACY.md)
- [Development guide](docs/DEVELOPMENT.md): building, tests and checks, how the screenshots above are made.
- [Release notes](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [Third-party notices](extension/THIRD_PARTY_NOTICES.md)

## Feedback and contributing

- Something broke or could be better? Use **Report a problem** at the bottom of the toolbar panel. It opens a [short form](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform) with your version and browser filled in.
- Prefer GitHub? [Open an issue](https://github.com/letheli710/chat-intelligent-ui-exporter/issues). Please do not attach real conversations, HAR files or cookies.
- Pull requests are welcome; start with the [development guide](docs/DEVELOPMENT.md).

## Acknowledgements

**Contributors.** Thank you [@cancel-cloud](https://github.com/cancel-cloud) for reporting and fixing stacked bars in cards ([#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15), [#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)), and everyone who reported a problem or tried a fix.

**Open source.** Built with [marked](https://github.com/markedjs/marked) (Markdown to HTML), [JSZip](https://stuk.github.io/jszip/) (archives) and [Lucide](https://lucide.dev) (card icons). Code-fence sizing and KaTeX annotation extraction are adapted from [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter). Licenses are in [extension/licenses](extension/licenses).

## License

[MIT](LICENSE). This project is not affiliated with, endorsed by or sponsored by OpenAI. ChatGPT is a trademark of OpenAI.
