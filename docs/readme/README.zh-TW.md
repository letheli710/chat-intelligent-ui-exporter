<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  把 ChatGPT 對話連同其中可互動的 <b>Intelligent UI</b> 卡片，<br>
  儲存為 Markdown、HTML、PDF，或直接存進 Obsidian。全程在你的電腦上完成。
</p>

<p align="center">
  <img alt="版本" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 種語言" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="資料留在本機" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="MIT 授權" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <b>繁體中文</b> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.pt-BR.md">Português</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#安裝">安裝</a> ·
  <a href="#快速上手">快速上手</a> ·
  <a href="#功能">功能</a> ·
  <a href="#設定">設定</a> ·
  <a href="#常見問題">常見問題</a> ·
  <a href="../../PRIVACY.md">隱私</a> ·
  <a href="#意見回饋與貢獻">意見回饋</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="ChatGPT 對話旁開啟的匯出側邊欄，所有訊息都已勾選，格式選為 HTML 網頁">
</p>

> 動畫和截圖是英文介面；擴充功能會跟隨瀏覽器語言，中文瀏覽器裡顯示的就是中文。

> [!NOTE]
> **1.6.0 新增** · [版本資訊](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **Markdown 按你看筆記的地方寫**：「Markdown 寫法」選 GitHub 風格（預設）時，卡片文字這類附加內容放進提示框；選基礎在哪裡都顯示得整齊。存到 Obsidian 的筆記把附加內容摺疊起來，圖片大小和 ChatGPT 上差不多；開著「卡片用 HTML」時，卡片寫成跟著主題變色的 HTML。圖集、原圖和卡片文字在「Markdown 和 Obsidian 的圖片」裡統一設定。
> - **卡片裡的 Mermaid 圖**：Markdown 裡放到卡片圖片下面，Obsidian 和 GitHub 能直接畫出來，不再藏在摺疊的卡片文字裡（[#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)）。
> - **按鈕更小，放在右下角**：輸入框右邊的兩個圓形圖示；那裡放不下時（例如開啟了 Work 的右側面板），移到輸入框上方。在設定的「按鈕位置」裡可以換到 ChatGPT 頂端列，放在對話標題後面或「分享」按鈕旁。放大圖片時按鈕不再蓋在上面；對話載入完之前也不會顯示任何東西。

## 為什麼做這個

ChatGPT 的回答早就不只是文字了：表格、公式、生成的圖片、程式碼解譯器產出的檔案，還有越來越多帶分頁、滑桿和按鈕的**互動卡片**（Intelligent UI）。複製貼上會丟掉大半，ChatGPT 內建的資料匯出給你的只是原始 JSON。

這個擴充功能像 ChatGPT 頁面那樣讀取對話，再完整地寫出來：

<table>
  <tr>
    <td width="33%" valign="top">
      <b>一點不漏</b><br><br>
      內文保持可編輯，原圖和檔案都下載下來；每張卡片既存成圖片，<i>又</i>保留文字，照樣能搜尋。
    </td>
    <td width="33%" valign="top">
      <b>卡片還能用</b><br><br>
      在 HTML 匯出裡，卡片會重新執行：切換分頁、拖動滑桿，數字跟著變。
    </td>
    <td width="33%" valign="top">
      <b>從設計上就保護隱私</b><br><br>
      沒有伺服器、不用註冊、沒有統計、不呼叫 AI。詳見 <a href="../../PRIVACY.md">PRIVACY.md</a>。
    </td>
  </tr>
</table>

## 安裝

**[從 Chrome 線上應用程式商店新增](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)**，然後在 [chatgpt.com](https://chatgpt.com) 開啟一段對話，右下角輸入框旁會出現兩個圓形按鈕。

商店版本要等 Google 審核後才會更新，可能比這裡的最新版本晚幾天。

<details>
<summary><b>改從 GitHub 安裝</b></summary>
<br>

1. 從[最新發行版本](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest)下載 `chat-intelligent-ui-exporter-<version>.zip` 並解壓縮。（也可以下載本儲存庫，使用其中的 `extension` 資料夾。）
2. 開啟 `chrome://extensions`，開啟右上角的**開發人員模式**。
3. 按**載入未封裝項目**，選擇解壓縮出來的資料夾。

</details>

**瀏覽器。** 為 **Google Chrome** 打造，並在 Chrome 上測試。**Microsoft Edge**、**Brave**、**Opera** 和 **Vivaldi** 以 Chromium 為基礎，支援 Manifest V3 擴充功能，所以應該也能用，但沒有測試過。不支援 Firefox 和 Safari。

## 快速上手

在 [chatgpt.com](https://chatgpt.com) 開啟一段對話，右下角輸入框旁會出現兩個圓形按鈕：**選擇**（清單圖示）和匯出按鈕，匯出按鈕的圖示就是目前格式，滑鼠停在上面能看到名稱。按匯出按鈕上的小箭頭可以換格式。在設定的「按鈕位置」裡可以把它們換到 ChatGPT 頂端列，放在對話標題後面或「分享」按鈕旁。

<p align="center">
  <img src="../images/buttons.png" width="680" alt="ChatGPT 輸入框旁的兩個圓形按鈕：「選擇」，和帶小箭頭的匯出按鈕">
</p>

### 匯出整段對話

1. **先選格式。** 按匯出按鈕旁的箭頭，選擇 Markdown 純文字、Markdown 壓縮檔、HTML 網頁、PDF 或 Obsidian。選過會記住，按鈕上會顯示這個格式的圖示。
2. **按匯出按鈕。** 對話會立刻以這個格式匯出：所有訊息都會匯出，除非你只勾選了其中一部分（見下文）。如果從沒選過格式，就是 Markdown 壓縮檔（`.zip`）。

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="按匯出按鈕旁的箭頭，選 HTML 網頁，再按圖示變成 HTML 的按鈕；提示 HTML 已匯出">
</p>

### 只匯出部分訊息

1. 按**選擇**（或按 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>）。側邊欄會開啟，所有訊息都已勾選。
2. 取消勾選不要的訊息。頂端的按鈕（「全部」「只選提問」「只選回答」）可以一次勾選全部訊息、只勾選你的提問或只勾選回答。
3. 按側邊欄底部的**匯出**。格式選單也在那裡。

按鈕放在 ChatGPT 頂端列時，不開啟側邊欄也能快速選擇：按**選擇**旁的箭頭，選*全部訊息*、*只選提問*或*只選回答*，再按匯出按鈕。

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="按「選擇」，在側邊欄裡取消勾選兩則訊息，再按側邊欄底部的「匯出」">
</p>

### 從工具列

<img src="../images/popup.png" width="300" align="right" alt="工具列面板：目前的對話、匯出格式和「匯出 HTML」按鈕，下面是設定">

按 Chrome 工具列上的擴充功能圖示。面板會顯示目前的對話、它的格式和一個**匯出**按鈕，還有**選擇訊息…**，按下去會開啟側邊欄。設定在下面。

<br clear="right">

### 檔案存到哪裡

- 檔案存到**下載**資料夾。想每次自己選位置，請開啟**每次匯出時選擇儲存位置**（在「設定 → 一般」裡）。
- **Obsidian：** 在格式選單裡選 *Obsidian*。第一次會開啟一個頁面，讓你選筆記資料夾（Chrome 會要求一次權限）。之後，**儲存**會把筆記寫進這個資料夾，**開啟**會在 Obsidian 裡開啟它。筆記資料夾可以在「設定 → Obsidian → 筆記資料夾」裡變更。想要一個 ZIP，就把「設定 → Obsidian → 儲存到」改成**直接下載**。

## 功能

### 匯出格式

| 格式 | 檔案 | 適合 |
| --- | --- | --- |
| **Markdown 純文字** | `.md` | 筆記軟體、快速複製。帶表格、程式碼、公式和來源連結的 Markdown。 |
| **Markdown 壓縮檔** | `.zip` | 什麼都留著：Markdown 加原圖、卡片圖、上傳的和生成的檔案。 |
| **HTML 網頁** | `.html`（或 `.html.zip`） | 閱讀和分享。外觀接近 ChatGPT，卡片可以操作。 |
| **PDF（列印）** | 透過列印對話框 | 列印、繳交。文字能選取、能搜尋，A4 排版。 |
| **Obsidian** | 你筆記庫裡的一篇筆記，附帶 `assets/` 和 `files/` | 把對話存進 Obsidian。內容和 Markdown 壓縮檔一樣，直接存進你選的筆記資料夾。也可以直接下載成 ZIP。 |

**Obsidian 筆記是什麼樣的。** 它是 Obsidian 能直接讀的 Markdown：頂端是屬性（標題、來源、時間和模型）；只展示內容的卡片寫成跟著主題變色的 HTML；帶按鈕、滑桿的卡片是一張圖，後面跟著一個摺疊的標註框（callout，`> [!note]-`），裡面是卡片的文字；圖片放在筆記旁邊的 `assets/` 裡。ChatGPT 寫在回答裡的 HTML，例如 `<details>` 摺疊區塊或小的 `<svg>` 圖，預設保留效果：摺疊區塊能展開和收起，圖會顯示出來。關掉「卡片用 HTML」，筆記裡就沒有 HTML，卡片全是圖片。這一項和屬性在設定裡有 Obsidian 自己的一組，和 Markdown 分開設定；Markdown 預設像在 ChatGPT 上一樣把這些 HTML 顯示成文字，換什麼軟體看都一樣。見[Markdown 和 Obsidian 的設定](../export-formats.md#markdown-and-obsidian-settings)（英文）。

可以匯出整段對話，也可以只匯出勾選的訊息；已儲存的對話（`/c/…`）和分享連結（`/share/…`）都行。長對話通常一秒左右就匯出完，分頁在背景也可以。各格式的細節見 [docs/export-formats.md](../export-formats.md)（英文）。

### Intelligent UI 卡片，兩種方式保存

**什麼是 Intelligent UI？** 越來越多 ChatGPT 回答裡帶的不是純文字，而是一張互動卡片：用按鈕和滑桿調整的預算、帶分頁的圖表、小測驗、地點清單。這些卡片是 ChatGPT 在回答裡執行的小程式。複製回答會把它們丟掉，ChatGPT 內建的資料匯出也只有它們的原始資料。這個擴充功能用兩種方式完整保存每張卡片：

<table>
  <tr>
    <td width="50%" valign="top">
      <b>HTML 網頁：卡片照樣能用</b><br><br>
      <i>1. 在 ChatGPT 裡選 HTML 網頁，按匯出。</i><br>
      <img src="../images/export-html.gif" alt="在 ChatGPT 裡：在匯出按鈕旁的選單中選 HTML 網頁，再按這個按鈕"><br><br>
      <i>2. 在 Chrome 裡離線開啟匯出的 <code>.html</code> 檔案。卡片會重新執行：Budget / Comfort / Luxury 和天數滑桿會改變總價。</i><br>
      <img src="../images/html-card.gif" alt="在 Chrome 裡開啟匯出的 HTML 檔案：在 Budget、Comfort、Luxury 之間切換，拖動天數滑桿，總價跟著變">
    </td>
    <td width="50%" valign="top">
      <b>Markdown：一張圖加可搜尋的文字</b><br><br>
      <i>Markdown 壓縮檔裡的卡片圖 <code>assets/card-a2-1.jpg</code>。它是卡片預設狀態的靜態圖片，裡面什麼都不能點。</i><br>
      <img src="../images/markdown-card.jpg" alt="為 Markdown 匯出畫成靜態圖片的卡片"><br><br>
      <i>在 <code>conversation.md</code> 裡，圖片後面跟著一個提示框，裡面是卡片的文字，可以搜尋和複製：</i>
<pre lang="markdown">![互動卡片](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **卡片文字**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; 選項：Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- 卡片只在其他狀態下才顯示的文字（其他分頁、展開後的折疊區），列在「卡片在其他狀態下的內容」裡，不會藏在一次點擊後面。
- 在 HTML 網頁裡，卡片中的表單可以送出，嵌入的應用會跟著卡片的控制項變化，堆疊長條也像在 ChatGPT 裡一樣橫向並排。

### ChatGPT 原生演示

有些 ChatGPT 回答裡帶有原生演示：OpenAI 事先做好的互動式視覺化，例如歐姆定律、虎克定律。它只能在 ChatGPT 裡執行，所以匯出時保留它的**截圖**、**名稱**和一個**連結**。

**截圖：先不捲動你的對話**

<p align="center">
  <img src="../images/no-scroll.en.gif" width="640" alt="左：載入一份看不見的對話副本，在那裡截圖，你的對話保持不動。右：備用做法，捲動你的對話，再回到原處">
</p>

- 已經在螢幕上的原生演示直接截圖。其他的，擴充功能會在頁面裡載入同一則對話的一份看不見的副本，從那裡截圖，你正在看的對話不會動。
- 這樣截不到的，像以前一樣捲動對話去找，之後對話回到你原來的位置。
- 免捲動截圖預設 10 分鐘內最多 8 次。原因和修改方法見[常見問題](#常見問題)。

**連結：先問你**

<p align="center">
  <img src="../images/ask-card.en.gif" width="640" alt="右下角的小卡片：「產生連結」、「不產生」或等待 8 秒、「記住選擇，以後不再詢問」，以及「略過」">
</p>

| 連結 | 誰能開啟 | 開啟後看到什麼 |
| --- | --- | --- |
| **分享連結** | 拿到連結的任何人 | 只有這個原生演示，看不到你的對話 |
| **回到原對話** | 只有你自己：登入你的 ChatGPT，並在裝了本擴充功能的 Chrome 裡開啟 | 你自己對話裡的這個原生演示 |
| **不添加** | 沒有連結 | — |

- 預設每次匯出時，一張小卡片會問你要不要產生分享連結。找完截圖後 8 秒內沒有回答，就不產生分享連結，原生演示改為連結到它在你對話裡的位置。
- 分享連結建在你自己的 ChatGPT 帳號裡，可以在 ChatGPT 的「設定 → 資料控制 → 共用連結」裡刪除。
- 找截圖超過 2 秒時，可以按**略過**。截不到的圖換成寫著原生演示名稱的佔位圖。

### 無痕視窗

匯出、工具列面板、設定和**儲存到 Obsidian** 在無痕視窗裡也能用。請先在擴充功能的詳細資料裡開啟**允許在無痕模式中執行**。所有無痕視窗都關閉後，要重新選擇 Obsidian 資料夾。

## 運作方式

```mermaid
flowchart LR
    A["ChatGPT 分頁<br/><small>你已登入的工作階段</small>"] -->|像頁面那樣讀取對話| B["擴充功能<br/><small>在你的瀏覽器裡執行</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("你的電腦")]
```

- 擴充功能用瀏覽器已有的登入狀態，向 ChatGPT 自己的網站讀取對話。讀取對話時不會捲動頁面。
- 卡片是在擴充功能內部一個隔離的沙箱頁面裡執行卡片程式畫出來的，所以和 ChatGPT 上看到的一樣。
- ChatGPT 原生演示只能在 ChatGPT 頁面上執行，所以它們的截圖是從那裡複製的，見[上文](#chatgpt-原生演示)。
- 不會傳到我們的伺服器，因為根本沒有伺服器。

## 設定

從側邊欄的齒輪、工具列面板或擴充功能的設定頁開啟。每項旁邊的 ⓘ 有說明，很多還會開啟帶範例和小動畫的說明頁，頁首有按設定分組的目錄。設定按格式分組：先是「一般」，然後 HTML 網頁、Markdown、Obsidian 各一組。

<details>
<summary><b>看看設定頁</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="設定頁，按格式分組：一般、HTML 網頁、Markdown、Obsidian、Markdown 和 Obsidian 的圖片、ChatGPT 原生演示、檔名、頁面上的按鈕、進階">
</details>

| 分組 | 裡面有什麼 |
| --- | --- |
| **一般** | 預設匯出格式；**每次匯出時選擇儲存位置**（而不是直接放進「下載」）；匯出後自動關閉側邊欄；角色名稱；語言（跟隨瀏覽器，或在 10 種語言裡選）。 |
| **HTML 網頁** | **網頁的形式**：單一檔案（預設，方便傳送）或帶資料夾的 ZIP（圖片多時更合適）。網路圖片和生成圖片保留原樣還是壓縮；連網地圖按鈕；長程式碼區塊限高捲動。[詳情](../export-formats.md#html-page) |
| **Markdown** | 管純文字和壓縮檔。**Markdown 寫法**：GitHub 風格（預設）把卡片文字、圖集裡其餘的圖這類附加內容放進提示框，GitHub、Typora、Obsidian 都認得；基礎在哪裡都顯示得整齊。**摺疊區塊等特殊標籤**：ChatGPT 寫在回答裡的 HTML 轉成文字（換什麼軟體看都一樣）或保留效果，HTML 網頁也按這一項；YAML 屬性（標題、來源、時間、模型）；訊息時間戳記。 |
| **Obsidian** | **儲存到**：筆記資料夾（預設），或**直接下載**一個 ZIP，解壓到儲存庫裡。**卡片用 HTML**（開）：卡片用 HTML、跟著主題變色，回答裡的 HTML 保留；關掉後筆記裡沒有 HTML，卡片是圖片。筆記屬性、模型名稱、訊息時間戳記和 Markdown 分開設定。[詳情](../export-formats.md#obsidian) |
| **Markdown 和 Obsidian 的圖片** | **圖集**：只留 ChatGPT 先顯示的幾張（預設），其餘放提示框，或全部拼成一張。**保留原圖**關著時（預設）大圖會縮小，ZIP 更小。**卡片文字**：截圖下面附上卡片裡的字，可以複製和搜尋。 |
| **ChatGPT 原生演示** | 每次詢問或直接匯出；卡片等待多久；連結（分享連結 / 回到原對話 / 不添加）；**圖片**：截圖或顯示佔位圖；截圖失敗時顯示佔位圖或僅留名稱；免捲動截圖不限次數。見 [ChatGPT 原生演示](#chatgpt-原生演示)。 |
| **檔名** | 標題、標題加日期、日期加標題，或自訂前綴；可以在結尾加版本號。 |
| **頁面上的按鈕** | 頁面上的按鈕（放在對話標題後面、「分享」按鈕旁或右下角）；側邊欄快速鍵。 |
| **進階** | 排查問題用的資料檔、HTML 的壓縮、匯出原始 JSON、恢復預設設定。 |

## 隱私和權限

擴充功能從不把你的對話傳到任何地方。完整政策見 [PRIVACY.md](../../PRIVACY.md)，簡單說：

| 權限 | 為什麼需要 |
| --- | --- |
| `chatgpt.com`、`chat.openai.com` | 顯示按鈕，讀取你正在看的對話；只在你選擇時，為原生演示產生分享連結。 |
| `images.openai.com` | 下載搜尋結果裡的圖片，不帶 cookie。 |
| `scripting` | 安裝或更新擴充功能時，把面板加到已經開啟的 ChatGPT 分頁裡。 |
| `downloads` | 儲存匯出的檔案。 |
| `storage` | 記住你的設定，只存在你的電腦上。 |

> [!TIP]
> 匯出的 HTML 頁面和一般網頁一樣：如果對話本身引用了網路上的圖片或應用，開啟檔案時瀏覽器會去載入它們。地圖預設不連網，除非你按「連網查看可拖曳的地圖」。

## 常見問題

<details>
<summary><b>快速鍵沒反應，或者開啟的是工具列面板而不是側邊欄。</b></summary>

Chrome 只在第一次安裝擴充功能時指派建議的 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>，如果這組按鍵已被其他擴充功能占用也不會指派。開啟 `chrome://extensions/shortcuts`，在「開啟 / 關閉匯出側邊欄」這一列設定按鍵；另一列是 Chrome 內建的，開啟的是工具列面板。擴充功能設定裡會顯示目前實際綁定的按鍵。
</details>

<details>
<summary><b>選單一檔案還是 ZIP？</b></summary>

兩種開啟後效果和互動完全一樣。單一檔案最方便傳送，但比裡面的圖片大約多三分之一；圖片很多時，ZIP 開啟更快，原圖也能單獨取出來用。對話裡圖片和附件超過 10 個時，擴充功能會建議你改用 ZIP，按一下就行。
</details>

<details>
<summary><b>HTML 頁面裡有些地方變成了「Removed」框。</b></summary>

保留 ChatGPT 寫在回答裡的 HTML 時，凡是可能執行程式碼的部分（嵌入頁面、播放器、表單、指令碼連結）都會在寫進檔案前去掉。框裡寫著去掉了什麼，並連結到 [docs/html-filter.md](../html-filter.md)（英文），逐項說明原因。
</details>

<details>
<summary><b>會匯出我重新產生的其他回答嗎？</b></summary>

暫時不會：只匯出頁面上目前顯示的那一個回答。卡片按預設狀態匯出，因為 ChatGPT 不儲存你點過的狀態；其他狀態會以文字列出。
</details>

<details>
<summary><b>在 Markdown 軟體裡看不到圖片。</b></summary>

讓 `conversation.md` 和它的 `assets/` 資料夾放在一起，圖片用的是相對路徑。要圖片請用 **Markdown 壓縮檔（.zip）**；**Markdown 純文字**只寫 Markdown。
</details>

<details>
<summary><b>分享連結和免費版能用嗎？</b></summary>

能。已儲存的對話和分享連結都可以，什麼方案都行。匯出自己的對話需要登入；分享連結只要 ChatGPT 能顯示，不登入也能匯出。
</details>

<details>
<summary><b>為什麼原生演示的截圖有時不用捲動就能截到，有時要捲動對話？</b></summary>

不在螢幕上的 ChatGPT 原生演示，擴充功能會先在頁面裡載入同一則對話的一份看不見的副本，從那裡截圖，你正在看的對話不會動。在 ChatGPT 看來，這相當於你的瀏覽器又開啟了一次這則對話。擴充功能預設 10 分鐘內最多這樣做 8 次，所有分頁合起來算（一般視窗和無痕視窗同時匯出時可能超過）；超過之後改回原來的做法，捲動對話去找，速度慢一些，而且分頁要在前景。兩種做法匯出的內容一樣。

這個限制是擴充功能自己出於謹慎加的，不是 OpenAI 給的額度。沒有證據顯示短時間內開啟很多對話會讓帳號被降速、限流或停權，也沒有證據顯示不會。兩個數字在 `extension/settings.js`（`FRAME_LIMIT`、`FRAME_WINDOW`）。如果你在自己的副本裡把它們調大，風險由你自己承擔。也可以在設定裡關掉這個限制（「免捲動截圖不限次數」，預設關閉）。開啟前設定會再請你確認一次，風險同樣由你自己承擔。
</details>

<details>
<summary><b>有些原生演示沒有截圖，只有名稱。</b></summary>

匯出時請讓 ChatGPT 分頁留在前景。分頁在背景時，只能截到頁面上已經畫出來的原生演示。仍然截不到的，或者你略過的原生演示，會換成寫著名稱的佔位圖；如果把**截圖失敗時**設為*僅留名稱*，就只留名稱。
</details>

<details>
<summary><b>會把東西傳給 OpenAI 或你嗎？</b></summary>

擴充功能只會和 ChatGPT 的網站通訊：讀取你要匯出的那段對話，和頁面本身做的一樣；以及在你選擇時，為原生演示產生分享連結。不會傳給開發者。「問題回報」連結開啟的是一個 Google 表單，已填好版本、語言、Chrome 和系統（開啟時 Google 就會收到）；你寫的內容要送出後開發者才會收到；如果登入了 Google，送出前 Google 可能會儲存草稿。
</details>

## 文件

- [各匯出格式詳解](../export-formats.md)（英文）：每種格式裡有什麼、ZIP 的結構、卡片 / 地圖 / 嵌入應用 / PDF 頁面怎麼處理。
- [HTML 匯出會去掉什麼，為什麼](../html-filter.md)（英文）
- [隱私權政策](../../PRIVACY.md)（英文與簡體中文）
- [開發指南](../DEVELOPMENT.md)（英文）：建置、測試和檢查，上面的截圖是怎麼產生的。
- [版本資訊](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [第三方聲明](../../extension/THIRD_PARTY_NOTICES.md)

## 意見回饋與貢獻

- 遇到問題或有建議？按工具列面板底部的**問題回報**，會開啟一個[簡短的表單](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform)，並自動填好你的版本和瀏覽器。
- 習慣用 GitHub？[提一個 issue](https://github.com/letheli710/chat-intelligent-ui-exporter/issues)。請不要附上真實對話、HAR 檔案或 cookie。
- 歡迎提 Pull Request，先看看[開發指南](../DEVELOPMENT.md)。

## 致謝

**貢獻者。** 感謝 [@cancel-cloud](https://github.com/cancel-cloud) 回報並修好了卡片裡的堆疊長條（[#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15)、[#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)），也感謝每一位回報問題或嘗試修正的人。

**開源專案。** 使用了 [marked](https://github.com/markedjs/marked)（Markdown 轉 HTML）、[JSZip](https://stuk.github.io/jszip/)（打包）和 [Lucide](https://lucide.dev)（卡片圖示）。程式碼區塊圍欄長度和 KaTeX 標註擷取參考了 [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter) 的做法。授權見 [extension/licenses](../../extension/licenses)。

## 授權

[MIT](../../LICENSE)。本專案與 OpenAI 無關，未獲其認可或贊助。ChatGPT 是 OpenAI 的商標。
