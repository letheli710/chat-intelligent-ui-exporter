<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  把 ChatGPT 对话连同其中可交互的 <b>Intelligent UI</b> 卡片，<br>
  保存为 Markdown、HTML、PDF，或直接存进 Obsidian。全程在你的电脑上完成。
</p>

<p align="center">
  <img alt="版本" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 种语言" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="数据留在本地" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="MIT 许可证" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <b>简体中文</b> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.pt-BR.md">Português</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#安装">安装</a> ·
  <a href="#快速上手">快速上手</a> ·
  <a href="#功能">功能</a> ·
  <a href="#设置">设置</a> ·
  <a href="#常见问题">常见问题</a> ·
  <a href="../../PRIVACY.md">隐私</a> ·
  <a href="#反馈与贡献">反馈</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="ChatGPT 对话旁打开的导出侧边栏，所有消息都已勾选，格式选为 HTML 网页">
</p>

> ChatGPT 原生演示部分的两段动图是中文界面，其他动图和截图是英文界面；扩展会跟随浏览器语言，中文浏览器里显示的就是中文。

> [!NOTE]
> **1.6.0 新增** · [发布说明](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **Markdown 按你看笔记的地方写**：「Markdown 写法」选 GitHub 风格（默认）时，卡片文字这类附加内容放进提示框；选基础在哪里都显示得整齐。存到 Obsidian 的笔记把附加内容折叠起来，图片大小和 ChatGPT 上差不多；开着「卡片用 HTML」时，卡片写成跟着主题变色的 HTML。图集、原图和卡片文字在「Markdown 和 Obsidian 的图片」里统一设。
> - **卡片里的 Mermaid 图**：Markdown 里放到卡片图片下面，Obsidian 和 GitHub 能直接画出来，不再藏在折叠的卡片文字里（[#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)）。
> - **按钮更小，放在右下角**：输入框右边的两个圆形图标；那里放不下时（比如打开了 Work 的右侧面板），移到输入框上方。在设置的「按钮位置」里可以换到 ChatGPT 顶栏，放在对话标题后面或「分享」按钮旁。放大图片时按钮不再盖在上面；对话加载完之前也不会显示任何东西。

## 为什么做这个

ChatGPT 的回答早就不只是文字了：表格、公式、生成的图片、代码解释器产出的文件，还有越来越多带标签页、滑块和按钮的**交互卡片**（Intelligent UI）。复制粘贴会丢掉大半，ChatGPT 自带的数据导出给你的只是原始 JSON。

这个扩展像 ChatGPT 页面那样读取对话，再完整地写出来：

<table>
  <tr>
    <td width="33%" valign="top">
      <b>一点不丢</b><br><br>
      正文保持可编辑，原图和文件都下载下来；每张卡片既保存成图片，<i>又</i>保留文字，照样能搜索。
    </td>
    <td width="33%" valign="top">
      <b>卡片还能用</b><br><br>
      在 HTML 导出里，卡片会重新运行：切标签页、拖滑块，数字跟着变。
    </td>
    <td width="33%" valign="top">
      <b>从设计上就保护隐私</b><br><br>
      没有服务器、不用注册、没有统计、不调用 AI。详见 <a href="../../PRIVACY.md">PRIVACY.md</a>。
    </td>
  </tr>
</table>

## 安装

**[从 Chrome 应用商店添加](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)**，然后在 [chatgpt.com](https://chatgpt.com) 打开一段对话，右下角输入框旁会出现两个圆形按钮。

应用商店的版本要等 Google 审核后才更新，可能比这里的最新版本晚几天。

<details>
<summary><b>改从 GitHub 安装</b></summary>
<br>

1. 从[最新发布](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest)下载 `chat-intelligent-ui-exporter-<version>.zip` 并解压。（也可以下载本仓库，用其中的 `extension` 文件夹。）
2. 打开 `chrome://extensions`，打开右上角的**开发者模式**。
3. 点**加载已解压的扩展程序**，选择解压出来的文件夹。

</details>

**浏览器。** 为 **Google Chrome** 打造，并在 Chrome 上测试。**Microsoft Edge**、**Brave**、**Opera** 和 **Vivaldi** 基于 Chromium，支持 Manifest V3 扩展，所以应该也能用，但没有测试过。不支持 Firefox 和 Safari。

## 快速上手

在 [chatgpt.com](https://chatgpt.com) 打开一段对话，右下角输入框旁会出现两个圆形按钮：**选择**（列表图标）和导出按钮，导出按钮的图标就是当前格式，鼠标停在上面能看到名称。点导出按钮上的小箭头可以换格式。在设置的「按钮位置」里可以把它们换到 ChatGPT 顶栏，放在对话标题后面或「分享」按钮旁。

<p align="center">
  <img src="../images/buttons.png" width="680" alt="ChatGPT 输入框旁的两个圆形按钮：「选择」，和带小箭头的导出按钮">
</p>

### 导出整段对话

1. **先选格式。** 点导出按钮旁的箭头，选择 Markdown 纯文字、Markdown 压缩包、HTML 网页、PDF 或 Obsidian。选过会记住，按钮上会显示这个格式的图标。
2. **点导出按钮。** 对话会立刻按这个格式导出：所有消息都导出，除非你只勾选了其中一部分（见下文）。如果从没选过格式，就是 Markdown 压缩包（`.zip`）。

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="点导出按钮旁的箭头，选 HTML 网页，再点图标变成 HTML 的按钮；提示 HTML 已导出">
</p>

### 只导出部分消息

1. 点**选择**（或按 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>）。侧边栏会打开，所有消息都已勾选。
2. 取消勾选不要的消息。顶部的按钮（「全部」「只选提问」「只选回答」）可以一次勾选全部消息、只勾选你的提问或只勾选回答。
3. 点侧边栏底部的**导出**。格式菜单也在那里。

按钮放在 ChatGPT 顶栏时，不打开侧边栏也能快速选择：点**选择**旁的箭头，选*全部消息*、*只选提问*或*只选回答*，再点导出按钮。

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="点「选择」，在侧边栏里取消勾选两条消息，再点侧边栏底部的「导出」">
</p>

### 从工具栏

<img src="../images/popup.png" width="300" align="right" alt="工具栏面板：当前对话、导出格式和「导出 HTML」按钮，下面是设置">

点 Chrome 工具栏上的扩展图标。面板会显示当前对话、它的格式和一个**导出**按钮，还有**选择消息…**，点它会打开侧边栏。设置在下面。

<br clear="right">

### 文件存到哪里

- 文件存到**下载**文件夹。想每次自己选位置，请打开**每次导出时选择保存位置**（在「设置 → 通用」里）。
- **Obsidian：** 在格式菜单里选 *Obsidian*。第一次会打开一个页面，让你选笔记文件夹（Chrome 会请求一次权限）。之后，**保存**会把笔记写进这个文件夹，**打开**会在 Obsidian 里打开它。笔记文件夹可以在「设置 → Obsidian → 笔记文件夹」里更改。想要一个 ZIP，就把「设置 → Obsidian → 保存到」改成**直接下载**。

## 功能

### 导出格式

| 格式 | 文件 | 适合 |
| --- | --- | --- |
| **Markdown 纯文字** | `.md` | 笔记软件、快速复制。带表格、代码、公式和来源链接的 Markdown。 |
| **Markdown 压缩包** | `.zip` | 什么都留着：Markdown 加原图、卡片图、上传的和生成的文件。 |
| **HTML 网页** | `.html`（或 `.html.zip`） | 阅读和分享。外观接近 ChatGPT，卡片可以操作。 |
| **PDF（打印）** | 通过打印对话框 | 打印、提交。文字能选中、能搜索，A4 排版。 |
| **Obsidian** | 你笔记库里的一篇笔记，附带 `assets/` 和 `files/` | 把对话存进 Obsidian。内容和 Markdown 压缩包一样，直接存进你选的笔记文件夹。也可以直接下载成 ZIP。 |

**Obsidian 笔记是什么样的。** 它是 Obsidian 能直接读的 Markdown：顶部是属性（标题、来源、时间和模型）；只展示内容的卡片写成跟着主题变色的 HTML；带按钮、滑块的卡片是一张图，后面跟着一个折叠的标注框（callout，`> [!note]-`），里面是卡片的文字；图片放在笔记旁边的 `assets/` 里。ChatGPT 写在回答里的 HTML，比如 `<details>` 折叠块或小的 `<svg>` 图，默认保留效果：折叠块能展开和收起，图会显示出来。关掉「卡片用 HTML」，笔记里就没有 HTML，卡片全是图片。这一项和属性在设置里有 Obsidian 自己的一组，和 Markdown 分开设；Markdown 默认像在 ChatGPT 上一样把这些 HTML 显示成文字，换什么软件看都一样。见[Markdown 和 Obsidian 的设置](../export-formats.md#markdown-and-obsidian-settings)（英文）。

可以导出整段对话，也可以只导出勾选的消息；已保存的对话（`/c/…`）和分享链接（`/share/…`）都行。长对话通常一秒左右导完，标签页在后台也可以。各格式的细节见 [docs/export-formats.md](../export-formats.md)（英文）。

### Intelligent UI 卡片，两种方式保存

**什么是 Intelligent UI？** 越来越多的 ChatGPT 回答里带的不是纯文字，而是一张交互卡片：用按钮和滑块调整的预算、带标签页的图表、小测验、地点列表。这些卡片是 ChatGPT 在回答里运行的小程序。复制回答会把它们丢掉，ChatGPT 自带的数据导出里也只有它们的原始数据。这个扩展用两种方式把每张卡片完整保存下来：

<table>
  <tr>
    <td width="50%" valign="top">
      <b>HTML 网页：卡片照样能用</b><br><br>
      <i>1. 在 ChatGPT 里选 HTML 网页，点导出。</i><br>
      <img src="../images/export-html.gif" alt="在 ChatGPT 里：在导出按钮旁的菜单中选 HTML 网页，再点这个按钮"><br><br>
      <i>2. 在 Chrome 里离线打开导出的 <code>.html</code> 文件。卡片会重新运行：Budget / Comfort / Luxury 和天数滑块会改变总价。</i><br>
      <img src="../images/html-card.gif" alt="在 Chrome 里打开导出的 HTML 文件：在 Budget、Comfort、Luxury 之间切换，拖动天数滑块，总价跟着变">
    </td>
    <td width="50%" valign="top">
      <b>Markdown：一张图加可搜索的文字</b><br><br>
      <i>Markdown 压缩包里的卡片图 <code>assets/card-a2-1.jpg</code>。它是卡片默认状态的静态图片，里面什么都点不了。</i><br>
      <img src="../images/markdown-card.jpg" alt="为 Markdown 导出画成静态图片的卡片"><br><br>
      <i>在 <code>conversation.md</code> 里，图片后面跟着一个提示框，里面是卡片的文字，可以搜索和复制：</i>
<pre lang="markdown">![交互卡片](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **卡片文字**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; 选项：Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- 卡片只在其他状态下才显示的文字（别的标签页、展开后的折叠区），列在「卡片在其他状态下的内容」里，不会藏在一次点击后面。
- 在 HTML 网页里，卡片中的表单可以提交，嵌入的应用会跟着卡片的控件变化，堆叠条也像在 ChatGPT 里一样横着排。

### ChatGPT 原生演示

有些 ChatGPT 回答里带有原生演示：OpenAI 事先做好的交互式可视化，比如欧姆定律、胡克定律。它只能在 ChatGPT 里运行，所以导出时保留它的**截图**、**名称**和一个**链接**。

**截图：先不滚动你的对话**

<p align="center">
  <img src="../images/no-scroll.zh-CN.gif" width="640" alt="左：加载一份看不见的对话副本，在那里截图，你的对话保持不动。右：备用办法，滚动你的对话，再回到原处">
</p>

- 已经在屏幕上的原生演示直接截图。其他的，扩展会在页面里加载同一条对话的一份看不见的副本，从那里截图，你正在看的对话不会动。
- 这样截不到的，像以前一样滚动对话去找，之后对话回到你原来的位置。
- 免滚动截图默认 10 分钟内最多 8 次。原因和修改方法见[常见问题](#常见问题)。

**链接：先问你**

<p align="center">
  <img src="../images/ask-card.zh-CN.gif" width="640" alt="右下角的小卡片：「生成链接」、「不生成」或等待 8 秒、「记住选择，以后不再询问」，以及「跳过」">
</p>

| 链接 | 谁能打开 | 打开后看到什么 |
| --- | --- | --- |
| **分享链接** | 拿到链接的任何人 | 只有这个原生演示，看不到你的对话 |
| **回到原对话** | 只有你自己：登录你的 ChatGPT，并在装了本扩展的 Chrome 里打开 | 你自己对话里的这个原生演示 |
| **不添加** | 没有链接 | — |

- 默认每次导出时，一张小卡片会问你要不要生成分享链接。找完截图后 8 秒内没有回答，就不生成分享链接，原生演示改为链接到它在你对话里的位置。
- 分享链接建在你自己的 ChatGPT 账号里，可以在 ChatGPT 的「设置 → 数据控制 → 共享链接」里删除。
- 找截图超过 2 秒时，可以点**跳过**。截不到的图换成写着原生演示名称的占位图。

### 无痕窗口

导出、工具栏面板、设置和**保存到 Obsidian** 在无痕窗口里也能用。请先在扩展详情里打开**在无痕模式下启用**。所有无痕窗口都关闭后，要重新选择 Obsidian 文件夹。

## 工作原理

```mermaid
flowchart LR
    A["ChatGPT 标签页<br/><small>你已登录的会话</small>"] -->|像页面那样读取对话| B["扩展<br/><small>在你的浏览器里运行</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("你的电脑")]
```

- 扩展用浏览器已有的登录状态，向 ChatGPT 自己的网站读取对话。读取对话时不会滚动页面。
- 卡片是在扩展内部一个隔离的沙箱页面里运行卡片程序画出来的，所以和 ChatGPT 上看到的一样。
- ChatGPT 原生演示只能在 ChatGPT 页面上运行，所以它们的截图是从那里复制的，见[上文](#chatgpt-原生演示)。
- 不会发到我们的服务器，因为根本没有服务器。

## 设置

从侧边栏的齿轮、工具栏面板或扩展的设置页打开。每项旁边的 ⓘ 有说明，很多还会打开带示例和小动画的说明页，页首有按设置分组的目录。设置按格式分组：先是「通用」，然后 HTML 网页、Markdown、Obsidian 各一组。

<details>
<summary><b>看看设置页</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="设置页，按格式分组：通用、HTML 网页、Markdown、Obsidian、Markdown 和 Obsidian 的图片、ChatGPT 原生演示、文件名、页面上的按钮、高级">
</details>

| 分组 | 里面有什么 |
| --- | --- |
| **通用** | 默认导出格式；**每次导出时选择保存位置**（而不是直接放进「下载」）；导出后自动关闭侧边栏；角色名称；语言（跟随浏览器，或在 10 种语言里选）。 |
| **HTML 网页** | **网页的形式**：单文件（默认，方便发送）或带文件夹的 ZIP（图片多时更合适）。网络图片和生成图片保留原样还是压缩；联网地图按钮；长代码块限高滚动。[详情](../export-formats.md#html-page) |
| **Markdown** | 管纯文字和压缩包。**Markdown 写法**：GitHub 风格（默认）把卡片文字、图集里其余的图这类附加内容放进提示框，GitHub、Typora、Obsidian 都认；基础在哪里都显示得整齐。**折叠块等特殊标签**：ChatGPT 写在回答里的 HTML 转成文字（换什么软件看都一样）或保留效果，HTML 网页也按这一项；YAML 属性（标题、来源、时间、模型）；消息时间戳。 |
| **Obsidian** | **保存到**：笔记文件夹（默认），或**直接下载**一个 ZIP，解压到库里。**卡片用 HTML**（开）：卡片用 HTML、跟着主题变色，回答里的 HTML 保留；关掉后笔记里没有 HTML，卡片是图片。笔记属性、模型名称、消息时间戳和 Markdown 分开设。[详情](../export-formats.md#obsidian) |
| **Markdown 和 Obsidian 的图片** | **图集**：只留 ChatGPT 先显示的几张（默认），其余放提示框，或全部拼成一张。**保留原图**关着时（默认）大图会缩小，ZIP 更小。**卡片文字**：截图下面附上卡片里的字，可以复制和搜索。 |
| **ChatGPT 原生演示** | 每次询问或直接导出；卡片等待多久；链接（分享链接 / 回到原对话 / 不添加）；**图片**：截图或显示占位图；截图失败时显示占位图或仅留名称；免滚动截图不限次数。见 [ChatGPT 原生演示](#chatgpt-原生演示)。 |
| **文件名** | 标题、标题加日期、日期加标题，或自定义前缀；可以在末尾加版本号。 |
| **页面上的按钮** | 页面上的按钮（放在对话标题后面、「分享」按钮旁或右下角）；侧边栏快捷键。 |
| **高级** | 排查问题用的数据文件、HTML 的压缩、导出原始 JSON、恢复默认设置。 |

## 隐私和权限

扩展从不把你的对话发到任何地方。完整政策见 [PRIVACY.md](../../PRIVACY.md)，简单说：

| 权限 | 为什么需要 |
| --- | --- |
| `chatgpt.com`、`chat.openai.com` | 显示按钮，读取你正在看的对话；只在你选择时，为原生演示生成分享链接。 |
| `images.openai.com` | 下载搜索结果里的图片，不带 cookie。 |
| `scripting` | 安装或更新扩展时，把面板加到已经打开的 ChatGPT 标签页里。 |
| `downloads` | 保存导出的文件。 |
| `storage` | 记住你的设置，只存在你的电脑上。 |

> [!TIP]
> 导出的 HTML 页面和普通网页一样：如果对话本身引用了网上的图片或应用，打开文件时浏览器会去加载它们。地图默认不联网，除非你点「联网查看可拖动地图」。

## 常见问题

<details>
<summary><b>快捷键没反应，或者打开的是工具栏面板而不是侧边栏。</b></summary>

Chrome 只在第一次安装扩展时分配建议的 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>，如果这组按键已被别的扩展占用也不会分配。打开 `chrome://extensions/shortcuts`，给「打开 / 关闭导出侧边栏」这一行设置按键；另一行是 Chrome 自带的，打开的是工具栏面板。扩展设置里会显示当前实际绑定的按键。
</details>

<details>
<summary><b>选单文件还是 ZIP？</b></summary>

两种打开后效果和交互完全一样。单文件最方便发送，但比里面的图片大约多三分之一；图片很多时，ZIP 打开更快，原图也能单独拿出来用。对话里图片和附件超过 10 个时，扩展会建议你改用 ZIP，点一下就行。
</details>

<details>
<summary><b>HTML 页面里有些地方变成了「Removed」框。</b></summary>

保留 ChatGPT 写在回答里的 HTML 时，凡是可能运行代码的部分（嵌入页面、播放器、表单、脚本链接）都会在写进文件前去掉。框里写着去掉了什么，并链接到 [docs/html-filter.md](../html-filter.md)（英文），逐项说明原因。
</details>

<details>
<summary><b>会导出我重新生成的其他回答吗？</b></summary>

暂时不会：只导出页面上当前显示的那一个回答。卡片按默认状态导出，因为 ChatGPT 不保存你点过的状态；其他状态会以文字列出。
</details>

<details>
<summary><b>在 Markdown 软件里看不到图片。</b></summary>

让 `conversation.md` 和它的 `assets/` 文件夹放在一起，图片用的是相对路径。要图片请用 **Markdown 压缩包（.zip）**；**Markdown 纯文字**只写 Markdown。
</details>

<details>
<summary><b>分享链接和免费版能用吗？</b></summary>

能。已保存的对话和分享链接都可以，什么套餐都行。导出自己的对话需要登录；分享链接只要 ChatGPT 能显示，不登录也能导出。
</details>

<details>
<summary><b>为什么原生演示的截图有时不用滚动就能截到，有时要滚动对话？</b></summary>

不在屏幕上的 ChatGPT 原生演示，扩展会先在页面里加载同一条对话的一份看不见的副本，从那里截图，你正在看的对话不会动。在 ChatGPT 看来，这相当于你的浏览器又打开了一次这条对话。扩展默认 10 分钟内最多这样做 8 次，所有标签页合起来算（普通窗口和无痕窗口同时导出时可能超过）；超过之后改回原来的办法，滚动对话去找，速度慢一些，并且标签页要在前台。两种办法导出的内容一样。

这个限制是扩展自己出于谨慎加的，不是 OpenAI 给的额度。没有证据表明短时间内打开很多对话会让账号被降速、限流或封禁，也没有证据表明不会。两个数字在 `extension/settings.js`（`FRAME_LIMIT`、`FRAME_WINDOW`）。如果你在自己的副本里把它们调大，风险由你自己承担。也可以在设置里关掉这个限制（「免滚动截图不限次数」，默认关闭）。打开前设置会再请你确认一次，风险同样由你自己承担。
</details>

<details>
<summary><b>有些原生演示没有截图，只有名称。</b></summary>

导出时请让 ChatGPT 标签页留在前台。标签页在后台时，只能截到页面上已经画出来的原生演示。仍然截不到的，或者你跳过的原生演示，会换成写着名称的占位图；如果把**截图失败时**设为*仅留名称*，就只留名称。
</details>

<details>
<summary><b>会把东西发给 OpenAI 或你吗？</b></summary>

扩展只会和 ChatGPT 的网站通信：读取你要导出的那段对话，和页面本身做的一样；以及在你选择时，为原生演示生成分享链接。不会发给开发者。「问题反馈」链接打开的是一个 Google 表单，已填好版本、语言、Chrome 和系统（打开时 Google 就会收到）；你写的内容要提交后开发者才会收到；如果登录了 Google，提交前 Google 可能会保存草稿。
</details>

## 文档

- [各导出格式详解](../export-formats.md)（英文）：每种格式里有什么、ZIP 的结构、卡片 / 地图 / 嵌入应用 / PDF 页面怎么处理。
- [HTML 导出会去掉什么，为什么](../html-filter.md)（英文）
- [隐私政策](../../PRIVACY.md)（中英双语）
- [开发指南](../DEVELOPMENT.md)（英文）：构建、测试和检查，上面的截图是怎么生成的。
- [发布说明](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [第三方声明](../../extension/THIRD_PARTY_NOTICES.md)

## 反馈与贡献

- 遇到问题或有建议？点工具栏面板底部的**问题反馈**，会打开一个[简短的表单](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform)，并自动填好你的版本和浏览器。
- 习惯用 GitHub？[提一个 issue](https://github.com/letheli710/chat-intelligent-ui-exporter/issues)。请不要附上真实对话、HAR 文件或 cookie。
- 欢迎提 Pull Request，先看看[开发指南](../DEVELOPMENT.md)。

## 致谢

**贡献者。** 感谢 [@cancel-cloud](https://github.com/cancel-cloud) 报告并修好了卡片里的堆叠条（[#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15)、[#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)），也感谢每一位报告问题或尝试修复的人。

**开源项目。** 使用了 [marked](https://github.com/markedjs/marked)（Markdown 转 HTML）、[JSZip](https://stuk.github.io/jszip/)（打包）和 [Lucide](https://lucide.dev)（卡片图标）。代码块围栏长度和 KaTeX 标注提取参考了 [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter) 的做法。许可证见 [extension/licenses](../../extension/licenses)。

## 许可证

[MIT](../../LICENSE)。本项目与 OpenAI 无关，未获其认可或赞助。ChatGPT 是 OpenAI 的商标。
