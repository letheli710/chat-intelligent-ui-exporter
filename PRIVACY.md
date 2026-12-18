# Privacy Policy

Chat & Intelligent UI Exporter for ChatGPT · Last updated: 2026-12-16

[中文版见下方](#隐私政策)

## Summary

The extension exports your ChatGPT conversations to files on your own computer. It does not collect your data, has no servers of its own, contains no analytics or advertising, and never sends your conversations to the developer or to any third party. If you choose shared links for ChatGPT native demos, they are made in your own ChatGPT account, and anyone with such a link can open that native demo (see below).

## What the extension reads, and why

The extension works only on chatgpt.com and chat.openai.com tabs. There, to show its export panel and to export, it reads:

- **The conversation open in that tab**: its messages, attachments, images, generated files and interface-card data, fetched from ChatGPT's own website, in the same way the ChatGPT page loads them.
- **A temporary sign-in token from that ChatGPT page**: used only to send those requests to ChatGPT. It stays in memory for the duration of the request; it is never saved, exported, or sent anywhere else.
- **Pictures from search results on images.openai.com**: downloaded without cookies, so they can be put into the export.

## ChatGPT native demos and their links

Some ChatGPT answers show native demos: ready-made interactive visualizations by OpenAI that run only in ChatGPT. The extension cannot read or copy them, so it exports a picture of each one and can put a link under it. The settings under "ChatGPT native demos" decide which link:

- **Shared**: for each native demo, the extension asks ChatGPT to make a shared link in your ChatGPT account, the same as clicking the share button on it in ChatGPT. Anyone with such a link can open it. It shows only that native demo, not your questions or the rest of the conversation. The links are listed in ChatGPT under Settings → Data controls → Shared links, where you can delete them.
- **In the chat**: the link is the address of your own conversation. It works only for you, signed in to ChatGPT, in Chrome with this extension, which reads the conversation again to scroll to the native demo. Nothing is created in your ChatGPT account, and no one else can open your conversation.
- **None**: only the picture and the native demo's name.

By default ("When exporting native demos: Ask each time"), a card asks you on every export whether to make shared links. If you don't answer within 8 seconds (or 15 seconds, or “Keep waiting”, as you set), no shared link is made; with the link set to “Shared”, the native demos link to their place in your chat instead. Shared links are made only when you click "Make links" on the card, or when you have set the extension to export directly with "Shared" (for example by ticking "Remember my choice" after making links).

These requests go only to chatgpt.com, like the requests that read the conversation. Nothing goes to the developer or to third parties.

## Where data is kept

Your exported files and the extension's settings stay on your computer:

- **Exported files** (Markdown, ZIP, HTML, PDF) go to the folder you choose, through Chrome's normal downloads or print dialog.
- **Settings** (export kind, file names, language and similar) are stored in the extension's own storage (`chrome.storage.local`).
- **Obsidian**: if you use "Save to Obsidian", the note folder you pick is remembered in the extension's own storage (IndexedDB) so Chrome can ask once for permission, and the link to the note saved for each chat is kept in `chrome.storage.local` so the "Open" button can open it again. Notes are written only inside the folder you picked.
- **Pictures of native demos, and ChatGPT's own widgets**: to take what is not on the screen without scrolling your chat (the pictures of native demos, and the charts, maps and widgets ChatGPT draws itself), the extension may load the same chat once more inside the page, where you do not see it, and remove it when the pictures are taken. ChatGPT's page then makes its own requests to chatgpt.com, the same as if you opened that chat in another tab. The extension keeps the times of these loads in `chrome.storage.local` (times only, nothing about the chat), to slow this down: by default, 8 times in 10 minutes, counted over your tabs (a normal and an incognito window that export at the same time can go over). The 10 minutes start at the first of these loads; once they are over, the times no longer count and are removed the next time one is recorded. The settings show how many are left. If you turn on "No limit on no-scroll pictures" in the settings (off by default; the settings ask you to confirm), no new times are recorded while it is on.
- **Incognito windows**: Chrome keeps one `chrome.storage.local` for normal and incognito windows, so the settings and the times above are the same in both. From an incognito window the extension does not keep the links to notes saved to Obsidian or the name of the note folder; the folder has to be picked again once the incognito windows are closed.

The developer never receives any of this.

## Network requests

- The extension itself contacts only chatgpt.com / chat.openai.com and images.openai.com, as described above (including making shared links for ChatGPT native demos, when you choose that).
- **Feedback** opens a Google Form in a new tab, with the extension version, language, Chrome version and operating system filled in. These are part of the form's address, so Google gets them when the form opens. The developer gets your feedback only if you submit the form yourself; if you are signed in to Google, Google may save what you have filled in before that. The form is handled by Google under its own privacy policy.
- **Exported HTML pages and previews behave like ordinary web pages.** If the conversation or a generated component refers to resources on the web (pictures, embedded apps that load libraries or data, links), your browser requests them from those websites when you preview or open the export, which shows those sites your IP address, like any page visit. The map in an exported HTML page shows a picture taken at export; only if you click "view the online map" does it load map tiles from OpenStreetMap.

## How to delete your data

- Exported files: delete them like any other file.
- Settings, the remembered Obsidian folder and saved note links: removing the extension deletes all of them. Settings alone can be reset on the extension's settings page.

## Chrome Web Store User Data Policy

The use of information received by this extension adheres to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/), including the [Limited Use](https://developer.chrome.com/docs/webstore/program-policies/limited-use) requirements. The conversation and the sign-in token are used only to show the export panel, to preview and export the conversation, to find a native demo in your chat when you open its link, and to make shared links for its native demos when you choose that. They are not sold, not used for advertising or to judge creditworthiness, not read by any person, and not passed to anyone except ChatGPT, as described above.

## Changes and contact

Changes to this policy are published in this file in the public repository, https://github.com/letheli710/chat-intelligent-ui-exporter. Questions: open an issue there, or write to letheli710@gmail.com.

The extension is not affiliated with OpenAI.

---

# 隐私政策

Chat & Intelligent UI Exporter for ChatGPT · 最后更新：2026-12-16

## 概要

本扩展把你的 ChatGPT 对话导出为你电脑上的文件。它不收集你的数据，没有自己的服务器，不含统计或广告，也从不把你的对话发给开发者或任何第三方。如果你为 ChatGPT 原生演示选择了分享链接，链接是在你自己的 ChatGPT 账号里生成的，拿到链接的人都能打开那个原生演示（见下文）。

## 扩展读取什么、为什么

扩展只在 chatgpt.com 和 chat.openai.com 标签页上工作。为了显示导出面板和完成导出，它会读取：

- **该标签页里打开的对话**：消息、附件、图片、生成的文件和界面卡片数据，从 ChatGPT 自己的网站读取，方式和 ChatGPT 页面加载它们一样。
- **该 ChatGPT 页面的临时登录凭据**：只用来向 ChatGPT 发送上述请求，只在请求期间留在内存里，不会被保存、导出或发往别处。
- **images.openai.com 上的搜索结果图片**：下载时不带 cookie，用来放进导出文件。

## ChatGPT 原生演示和它们的链接

有些 ChatGPT 回答里有原生演示：OpenAI 事先做好的互动演示，只能在 ChatGPT 里运行。扩展读不到也复制不了它们，所以导出时截一张图，并可以在下面放一个链接。放哪种链接由设置「ChatGPT 原生演示」下的选项决定：

- **分享链接**：扩展会请 ChatGPT 在你的 ChatGPT 账号里为每个原生演示生成一个分享链接，和你在 ChatGPT 里点它的分享按钮一样。拿到链接的人都能打开，打开后只有这一个原生演示，看不到你的提问和对话的其他内容。这些链接列在 ChatGPT 的 设置 → 数据控制 → 共享链接 里，可以随时删除。
- **回到原对话**：链接是你自己对话的地址，只有你登录自己的 ChatGPT、在装了本扩展的 Chrome 里才能用，打开时扩展会再读一次这条对话，以便滚到那个原生演示。不会在你的 ChatGPT 账号里创建任何东西，别人也打不开你的对话。
- **不添加**：只有截图和原生演示名称。

默认（「导出原生演示时：每次询问」）每次导出都会弹出卡片，问你是否生成分享链接。8 秒内没有操作（可改为 15 秒或「一直等待」），就不生成分享链接；链接设为「分享链接」时，改放「回到原对话」链接。只有你在卡片上点「生成链接」，或者把扩展设成用「分享链接」直接导出（比如生成链接时勾选了「记住选择」），才会生成分享链接。

这些请求只发给 chatgpt.com，和读取对话的请求一样，不经过开发者，也不发给第三方。

## 数据保存在哪里

导出文件和扩展的设置都留在你的电脑上：

- **导出文件**（Markdown、ZIP、HTML、PDF）通过 Chrome 的下载或打印对话框保存到你选择的位置。
- **设置**（导出方式、文件名、语言等）保存在扩展自己的存储（`chrome.storage.local`）里。
- **Obsidian**：使用“保存到 Obsidian”时，你选的笔记文件夹记在扩展自己的存储（IndexedDB）里，这样 Chrome 只需请求一次授权；每段对话保存的笔记链接记在 `chrome.storage.local` 里，供“打开”按钮再次打开。笔记只会写进你选的那个文件夹。
- **原生演示的截图，以及 ChatGPT 自带的组件**：为了不滚动你正在看的对话，就拿到不在屏幕上的内容（原生演示的截图，以及 ChatGPT 自己画的图表、地图和组件），扩展可能在页面里把同一条对话再加载一次（你看不到它），截完就移除。这时 ChatGPT 的页面会向 chatgpt.com 发出它自己的请求，和你在另一个标签页打开这条对话一样。扩展把这种加载的时间记在 `chrome.storage.local` 里（只有时间，没有对话的任何内容），用来限速：默认 10 分钟内 8 次，所有标签页合起来算（普通窗口和无痕窗口同时导出时可能超过）。这 10 分钟从第一次这样加载时算起；到点之后这些时间不再计数，下一次记录时会被清掉。设置里会显示还剩几次。如果你在设置里打开「免滚动截图不限次数」（默认关闭，打开前会再问一次），打开期间不再记录新的时间。
- **无痕窗口**：Chrome 让普通窗口和无痕窗口共用同一份 `chrome.storage.local`，所以设置和上面这些时间在两边是同一份。在无痕窗口里，扩展不保存「保存到 Obsidian」的笔记链接，也不保存笔记文件夹的名字；关闭所有无痕窗口后，文件夹要重新选择。

开发者收不到以上任何内容。

## 联网请求

- 扩展自己只会访问 chatgpt.com / chat.openai.com 和 images.openai.com，用途如上（包括你选择时，为 ChatGPT 原生演示生成分享链接）。
- **反馈**会在新标签页打开一个 Google 表单，并预先填好扩展版本、语言、Chrome 版本和操作系统。这几项写在表单的网址里，打开表单时 Google 就会收到。你自己提交后，开发者才会收到反馈；如果你登录了 Google，提交前 Google 可能会保存填写进度。表单由 Google 按其隐私政策处理。
- **导出的 HTML 页面和预览就像普通网页。** 如果对话或生成的组件引用了网上的资源（图片、会加载库或数据的嵌入应用、链接），预览或打开导出文件时，浏览器会向这些网站请求它们，和访问任何网页一样，对方会看到你的 IP 地址。导出 HTML 里的地图显示导出时截取的画面；只有你点“联网查看可拖动地图”时，才会从 OpenStreetMap 加载地图图块。

## 如何删除数据

- 导出文件：像删除普通文件一样删除即可。
- 设置、记住的 Obsidian 文件夹和笔记链接：卸载扩展会把它们全部删除。只想清设置的话，可以在扩展的设置页里恢复默认。

## Chrome 应用商店用户数据政策

本扩展对所获信息的使用遵守 [Chrome 应用商店用户数据政策](https://developer.chrome.com/docs/webstore/program-policies/)，包括其中的 [Limited Use（有限使用）](https://developer.chrome.com/docs/webstore/program-policies/limited-use)要求。对话内容和登录凭据只用来显示导出面板、预览和导出对话、在你打开「回到原对话」链接时定位原生演示，以及在你选择时为其中的原生演示生成分享链接；不会被出售，不会用于广告或评估信用，不会被任何人阅读，除上文所述发给 ChatGPT 外不会交给任何人。

## 变更与联系

本政策的变更会发布在公开仓库的这个文件里：https://github.com/letheli710/chat-intelligent-ui-exporter 。有问题请在那里提 issue，或写信到 letheli710@gmail.com。

本扩展与 OpenAI 无关。
