<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  ChatGPT の会話を、操作できる <b>Intelligent UI</b> カードごと<br>
  Markdown・HTML・PDF に保存したり、Obsidian にそのまま保存したりできます。処理はすべてあなたのパソコンの中です。
</p>

<p align="center">
  <img alt="バージョン" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 言語" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="データはローカルのみ" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="MIT ライセンス" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <b>日本語</b> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.pt-BR.md">Português</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#インストール">インストール</a> ·
  <a href="#使い方">使い方</a> ·
  <a href="#機能">機能</a> ·
  <a href="#設定">設定</a> ·
  <a href="#よくある質問">よくある質問</a> ·
  <a href="../../PRIVACY.md">プライバシー</a> ·
  <a href="#フィードバックと貢献">フィードバック</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="ChatGPT の会話の横に開いたエクスポート用サイドバー。すべてのメッセージにチェックが入り、形式は HTML ページ">
</p>

> アニメーションとスクリーンショットは英語の画面です。拡張機能はブラウザの言語に合わせて表示されます。

> [!NOTE]
> **1.6.0 の新機能** · [リリースノート](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **読む場所に合わせた Markdown**：「Markdown の書き方」が GitHub 風（既定）なら、カードのテキストなどの付加内容をノートボックスに入れます。基本はどのアプリでも整って見えます。Obsidian に保存するノートは付加内容を折りたたみ、画像を ChatGPT とほぼ同じ大きさにし、「カードを HTML で」がオンならカードをテーマに合わせた HTML で書きます。ギャラリー、元画像、カードのテキストは「Markdown と Obsidian の画像」でまとめて設定します。
> - **カード内の Mermaid 図**：Markdown ではカードの画像の下に置くようになり、Obsidian や GitHub でそのまま描画されます。折りたたまれたカードのテキストに隠れなくなりました（[#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)）。
> - **ボタンが小さくなり、右下に移りました。** 入力欄の右に並ぶ丸いアイコン 2 つで、場所がないとき（Work の右側パネルを開いたときなど）は入力欄の上に移ります。設定の「ボタンの位置」で ChatGPT の上部バー（チャットのタイトルの後、または「共有」ボタンの横）にも置けます。大きく開いた画像に重ならなくなり、チャットが読み込まれるまでは何も表示されません。

## なぜ作ったか

ChatGPT の回答は、もう文字だけではありません。表、数式、生成された画像、コードインタープリターが作ったファイル、そしてタブやスライダー、ボタンのある**インタラクティブなカード**（Intelligent UI）が増えています。コピー＆ペーストではその多くが失われ、ChatGPT 標準のデータエクスポートは生の JSON です。

この拡張機能は ChatGPT のページと同じように会話を読み込み、まるごと書き出します。

<table>
  <tr>
    <td width="33%" valign="top">
      <b>何も失われません</b><br><br>
      本文は編集できるまま、元の画像やファイルはダウンロードされます。カードは画像と文字の<i>両方</i>で残るので、検索もできます。
    </td>
    <td width="33%" valign="top">
      <b>カードがそのまま動きます</b><br><br>
      HTML エクスポートではカードがもう一度動きます。タブを切り替えたり、スライダーを動かしたりすると数字が変わります。
    </td>
    <td width="33%" valign="top">
      <b>最初からプライバシー重視</b><br><br>
      サーバーなし、アカウント不要、分析なし、AI の呼び出しなし。詳しくは <a href="../../PRIVACY.md">PRIVACY.md</a>（英語・中国語）。
    </td>
  </tr>
</table>

## インストール

**[Chrome ウェブストアから追加](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)**。その後 [chatgpt.com](https://chatgpt.com) で会話を開くと、右下の入力欄の横に丸いボタンが 2 つ現れます。

ストア版は Google の審査を経てから更新されるため、ここにある最新リリースより数日遅れることがあります。

<details>
<summary><b>GitHub からインストールする場合</b></summary>
<br>

1. [最新リリース](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest)から `chat-intelligent-ui-exporter-<version>.zip` をダウンロードして展開します。（このリポジトリをダウンロードして、その `extension` フォルダを使うこともできます。）
2. `chrome://extensions` を開き、右上の**デベロッパー モード**をオンにします。
3. **パッケージ化されていない拡張機能を読み込む**を押し、展開したフォルダを選びます。

</details>

**ブラウザ。** **Google Chrome** 向けに作り、Chrome でテストしています。**Microsoft Edge**、**Brave**、**Opera**、**Vivaldi** は Chromium ベースで Manifest V3 の拡張機能に対応しているので動くはずですが、テストはしていません。Firefox と Safari には対応していません。

## 使い方

[chatgpt.com](https://chatgpt.com) で会話を開くと、右下の入力欄の横に丸いボタンが 2 つ現れます。**選択**（リストのアイコン）とエクスポートボタンで、エクスポートボタンのアイコンが今の形式を表します（マウスを重ねると名前が出ます）。エクスポートボタンの小さな矢印で形式を変えられます。設定の「ボタンの位置」で ChatGPT の上部バー（チャットのタイトルの後、または「共有」ボタンの横）に移せます。

<p align="center">
  <img src="../images/buttons.png" width="680" alt="ChatGPT の入力欄の横にある 2 つの丸いボタン：「選択」と、小さな矢印の付いたエクスポートボタン">
</p>

### 会話全体をエクスポート

1. **先に形式を選びます。** エクスポートボタンの横の矢印を押し、Markdown（テキストのみ）、Markdown パッケージ、HTML ページ、PDF、Obsidian から選びます。選んだ形式は記憶され、ボタンにその形式のアイコンが表示されます。
2. **エクスポートボタンを押します。** その形式ですぐに書き出されます。一部のメッセージだけにチェックを入れた場合（下記参照）を除き、すべてのメッセージが対象です。一度も形式を選んでいなければ、Markdown パッケージ（`.zip`）になります。

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="エクスポートボタンの横の矢印を押して HTML ページを選び、HTML のアイコンに変わったボタンを押す。HTML をエクスポートしたというメッセージが出る">
</p>

### 一部のメッセージだけをエクスポート

1. **選択**を押します（または <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>）。サイドバーが開き、すべてのメッセージにチェックが入っています。
2. 不要なもののチェックを外します。上部のボタン（「すべて」「質問のみ」「回答のみ」）で、すべてのメッセージ、自分の質問だけ、回答だけにまとめてチェックを入れられます。
3. サイドバー下部の**エクスポート**を押します。形式のメニューもそこにあります。

ボタンを ChatGPT の上部バーに置いているときは、サイドバーを開かずに手早く選べます。**選択**の横の矢印から*すべてのメッセージ*、*質問のみ*、*回答のみ*のどれかを選び、エクスポートボタンを押します。

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="「選択」を押し、サイドバーで 2 つのメッセージのチェックを外し、サイドバー下部の「エクスポート」を押す">
</p>

### ツールバーから

<img src="../images/popup.png" width="300" align="right" alt="ツールバーのパネル：開いている会話、エクスポート形式、「HTML をエクスポート」ボタン、その下に設定">

Chrome のツールバーにある拡張機能のアイコンを押します。パネルには開いている会話とその形式、**エクスポート**ボタン、そしてサイドバーを開く **選択…** が表示されます。設定はその下にあります。

<br clear="right">

### ファイルの保存先

- ファイルは**ダウンロード**フォルダに保存されます。毎回保存先を選ぶには、**エクスポートのたびに保存先を選ぶ**をオンにします（「設定 → 全般」にあります）。
- **Obsidian：** 形式のメニューで *Obsidian* を選びます。初回はノートフォルダを選ぶページが開きます（Chrome が一度だけ権限を求めます）。その後は、**保存**でそのフォルダにノートを書き込み、**開く**でそのノートを Obsidian で開きます。フォルダは「設定 → Obsidian → ノートフォルダ」で変更できます。ZIP で受け取りたいときは、「設定 → Obsidian → 保存先」を**ダウンロード**にします。

## 機能

### エクスポート形式

| 形式 | ファイル | 向いている用途 |
| --- | --- | --- |
| **Markdown（テキストのみ）** | `.md` | ノートアプリ、手早いコピー。表・コード・数式・出典リンク付きの Markdown。 |
| **Markdown パッケージ** | `.zip` | すべて残す：Markdown に元画像、カード画像、添付や生成されたファイル。 |
| **HTML ページ** | `.html`（または `.html.zip`） | 読む・共有する。ChatGPT に近い見た目で、カードも操作できます。 |
| **PDF（印刷）** | 印刷ダイアログから | 印刷・提出。選択・検索できる本物の文字、A4 レイアウト。 |
| **Obsidian** | 保管庫の 1 つのノート（`assets/` と `files/` 付き） | Obsidian に会話を残す。Markdown パッケージと同じ内容を、選んだノートフォルダに直接保存します。ZIP でダウンロードすることもできます。 |

**Obsidian のノートの見た目。** Obsidian がそのまま読める Markdown です。先頭にプロパティ（タイトル、出典、日時、モデル）があり、表示だけのカードはテーマに合わせて変わる HTML に、ボタンやスライダーのあるカードは画像になり、画像のあとに折りたたまれたコールアウト（`> [!note]-`）でカードのテキストが続きます。画像はノートの横の `assets/` に入ります。ChatGPT が回答の中に書いた HTML（`<details>` ブロックや小さな `<svg>` の図など）は、既定では効果を残します。ブロックは開閉でき、図も表示されます。「カードを HTML で」をオフにすると、ノートに HTML は入らず、カードはすべて画像になります。これとプロパティは、設定の中で Markdown とは別の Obsidian 用のグループで決めます。Markdown では既定で ChatGPT と同じように文字として表示されるので、どのアプリでも同じように読めます。詳しくは[Markdown と Obsidian の設定](../export-formats.md#markdown-and-obsidian-settings)（英語）を参照してください。

会話全体でも、チェックしたメッセージだけでもエクスポートできます。保存済みの会話（`/c/…`）も共有リンク（`/share/…`）も対象です。長い会話でもたいてい 1 秒ほどで終わり、タブが裏にあっても動きます。各形式の詳細は [docs/export-formats.md](../export-formats.md)（英語）へ。

### Intelligent UI カードを 2 通りで保存

**Intelligent UI とは？** ChatGPT の回答には、ただの文字ではなくインタラクティブなカードが含まれることが増えています。ボタンとスライダーで調整する予算、タブ付きのグラフ、クイズ、場所のリストなどです。これらのカードは、ChatGPT が回答の中で動かす小さなプログラムです。回答をコピーするとカードは失われ、ChatGPT 標準のデータエクスポートにはその生データしかありません。この拡張機能は、各カードを 2 通りの方法でまるごと残します。

<table>
  <tr>
    <td width="50%" valign="top">
      <b>HTML ページ：カードはそのまま動く</b><br><br>
      <i>1. ChatGPT で HTML ページを選び、エクスポートを押します。</i><br>
      <img src="../images/export-html.gif" alt="ChatGPT で、エクスポートボタンの横のメニューから HTML ページを選び、ボタンを押す"><br><br>
      <i>2. エクスポートした <code>.html</code> ファイルを Chrome でオフラインのまま開きます。カードがもう一度動き、Budget / Comfort / Luxury と日数のスライダーで合計が変わります。</i><br>
      <img src="../images/html-card.gif" alt="エクスポートした HTML ファイルを Chrome で開いたところ。Budget・Comfort・Luxury を切り替えたり日数のスライダーを動かしたりすると、合計が変わる">
    </td>
    <td width="50%" valign="top">
      <b>Markdown：画像と検索できる文字</b><br><br>
      <i>Markdown パッケージに入っているカード画像 <code>assets/card-a2-1.jpg</code>。カードの既定の状態を写した静止画で、クリックできるところはありません。</i><br>
      <img src="../images/markdown-card.jpg" alt="Markdown エクスポート用に静止画として描いたカード"><br><br>
      <i><code>conversation.md</code> では、画像のあとに注記の枠でカードのテキストが続くので、検索やコピーができます：</i>
<pre lang="markdown">![インタラクティブなカード](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **カードのテキスト**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; 選択肢：Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- 別の状態でだけ表示される文字（別のタブ、開いたセクション）は「カードの別の状態での内容」にまとめられ、クリックの向こうに隠れたりしません。
- HTML ページでは、カードのフォームを送信でき、埋め込みアプリはカードの操作に合わせて変わり、積み上げバーも ChatGPT と同じように横に並びます。

### ChatGPT ネイティブデモ

ChatGPT の回答には、ネイティブデモが含まれることがあります。OpenAI があらかじめ用意したインタラクティブな可視化で、オームの法則やフックの法則などです。ChatGPT の中でしか動かないため、エクスポートではその**画像**、**名前**、**リンク**を残します。

**画像：まず会話をスクロールせずに撮る**

<p align="center">
  <img src="../images/no-scroll.en.gif" width="640" alt="左：会話の見えないコピーを読み込んでそこで画像を撮り、あなたの会話は動かない。右：予備の方法で、会話をスクロールしてから元に戻る">
</p>

- すでに画面に出ているネイティブデモはそのまま撮ります。それ以外は、同じ会話の見えないコピーをページ内に読み込み、そこで撮るので、読んでいる会話は動きません。
- それで撮れなかったものは、これまでどおり会話をスクロールして探し、会話は元の位置に戻ります。
- スクロールなしの撮影は、既定で 10 分間に 8 回までです。理由と変更方法は[よくある質問](#よくある質問)をご覧ください。

**リンク：先に確認してから**

<p align="center">
  <img src="../images/ask-card.en.gif" width="640" alt="右下の小さなカード：「リンクを作成」、「作成しない」または 8 秒待つ、「選択を記憶し、次から確認しない」、「スキップ」">
</p>

| リンク | 開ける人 | 見えるもの |
| --- | --- | --- |
| **共有** | リンクを知っている人なら誰でも | そのネイティブデモだけ。あなたの会話は見えません |
| **会話内** | あなただけ：自分の ChatGPT にログインし、この拡張機能を入れた Chrome で | 自分の会話の中のネイティブデモ |
| **なし** | リンクなし | — |

- 既定では、エクスポートのたびに小さなカードが共有リンクを作るかどうか確認します。画像が見つかってから 8 秒以内に応答がなければ共有リンクは作らず、代わりにネイティブデモには会話内の位置へのリンクが付きます。
- 共有リンクはあなた自身の ChatGPT アカウントに作られます。ChatGPT の 設定 → データコントロール → 共有リンク から削除できます。
- 画像を探すのに 2 秒以上かかるときは、**スキップ**を押せます。撮れなかった画像は、ネイティブデモの名前を書いた代わりの画像になります。

### シークレットウィンドウ

エクスポート、ツールバーのパネル、設定、**Obsidian に保存**は、シークレットウィンドウでも使えます。先に拡張機能の詳細で**シークレット モードでの実行を許可する**をオンにしてください。シークレットウィンドウをすべて閉じると、Obsidian のフォルダを選び直す必要があります。

## しくみ

```mermaid
flowchart LR
    A["ChatGPT のタブ<br/><small>ログイン中のセッション</small>"] -->|ページと同じように会話を読む| B["拡張機能<br/><small>ブラウザ内で動作</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("あなたのパソコン")]
```

- 拡張機能は、ブラウザがすでに持っているログイン状態で ChatGPT のサイトから会話を読み込みます。会話を読み込むときにページをスクロールすることはありません。
- カードは、拡張機能の中の隔離されたサンドボックスページでカードのプログラムを動かして描くので、ChatGPT で見えるものと同じになります。
- ChatGPT のネイティブデモは ChatGPT のページでしか動かないため、画像はそこから写し取ります。詳しくは[上記](#chatgpt-ネイティブデモ)のとおりです。
- 私たちのサーバーに送られることはありません。そもそもサーバーがありません。

## 設定

サイドバーの歯車、ツールバーのパネル、または拡張機能の設定ページから開きます。各項目の ⓘ に説明があり、多くは例や短いアニメーションつきの説明ページも開きます。そのページの先頭にはグループごとの目次があります。設定は形式ごとに分かれています。まず「全般」、次に HTML ページ、Markdown、Obsidian がそれぞれ 1 グループです。

<details>
<summary><b>設定ページを見る</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="形式ごとに分かれた設定ページ：全般、HTML ページ、Markdown、Obsidian、Markdown と Obsidian の画像、ChatGPT ネイティブデモ、ファイル名、ページ上のボタン、詳細">
</details>

| グループ | 中身 |
| --- | --- |
| **全般** | 既定の形式、**エクスポートのたびに保存先を選ぶ**（「ダウンロード」の代わりに）、エクスポート後にサイドバーを閉じる、ロール名、言語（ブラウザに合わせるか、10 言語から選ぶ）。 |
| **HTML ページ** | **ページの形式**：1 ファイル（既定、送りやすい）か、フォルダ付きの ZIP（画像が多いときに向く）。ウェブ画像と生成画像をそのまま残すか小さくするか、オンライン地図ボタン、長いコードブロックのスクロール表示。[詳しく](../export-formats.md#html-page) |
| **Markdown** | テキストのみとパッケージ用。**Markdown の書き方**：GitHub 風（既定）はカードのテキストやギャラリーの残りの画像などをノートボックスに入れ、GitHub、Typora、Obsidian で表示されます。基本はどのアプリでも整って見えます。**折りたたみ等のタグ**：ChatGPT が回答に書いた HTML を文字にする（どのアプリでも同じに見える）か、効果を残すか。HTML ページもこれに従います。YAML プロパティ（タイトル、出典、日時、モデル）、メッセージの日時。 |
| **Obsidian** | **保存先**：ノートフォルダ（既定）か、**ダウンロード**で ZIP を受け取り保管庫に展開。**カードを HTML で**（オン）：カードはテーマに合わせて色が変わる HTML、回答の HTML も残します。オフならノートに HTML を入れず、カードは画像です。ノートのプロパティ、モデル名、メッセージの日時は Markdown とは別に設定します。[詳しく](../export-formats.md#obsidian) |
| **Markdown と Obsidian の画像** | **ギャラリー**：ChatGPT が最初に見せる画像だけ（既定）、残りをボックスに、またはすべてを 1 枚に。**元画像を残す**（既定はオフ）：オフなら大きな画像を縮小し、ZIP が小さくなります。**カードのテキスト**：カードの文字を画像の下に付け、コピーや検索ができます。 |
| **ChatGPT ネイティブデモ** | 毎回確認かそのままエクスポート、カードの待ち時間、リンク（共有 / 会話内 / なし）、**画像**：キャプチャか代わりの画像（画像が撮れないときは代わりの画像か名前だけ）、スクロールなしの撮影を無制限に。[ChatGPT ネイティブデモ](#chatgpt-ネイティブデモ)を参照。 |
| **ファイル名** | タイトル、タイトルと日付、日付とタイトル、または自分の接頭辞。末尾にバージョンも付けられます。 |
| **ページ上のボタン** | ページ上のボタン（チャットのタイトルの後ろ、「共有」ボタンの横、右下のどれか）と、サイドバーのショートカット。 |
| **詳細** | 問題を調べるためのデータファイル、HTML の圧縮、元の JSON のエクスポート、既定に戻す。 |

## プライバシーと権限

この拡張機能が会話をどこかへ送ることはありません。詳しいポリシーは [PRIVACY.md](../../PRIVACY.md) にあります。要点は次のとおりです。

| 権限 | 必要な理由 |
| --- | --- |
| `chatgpt.com`、`chat.openai.com` | ボタンを表示し、見ている会話を読み込むため。また、あなたが選んだときだけ、ネイティブデモの共有リンクを作るため。 |
| `images.openai.com` | 検索結果の画像を Cookie なしでダウンロードするため。 |
| `scripting` | 拡張機能のインストールや更新のときに、すでに開いている ChatGPT のタブへパネルを追加するため。 |
| `downloads` | エクスポートしたファイルを保存するため。 |
| `storage` | 設定をあなたのパソコンにだけ記憶するため。 |

> [!TIP]
> エクスポートした HTML ページはふつうのウェブページと同じで、会話そのものがウェブ上の画像やアプリを参照していれば、ファイルを開いたときにブラウザが読み込みます。地図は「ドラッグできる地図をオンラインで開く」を押さない限りオフラインのままです。

## よくある質問

<details>
<summary><b>ショートカットが効かない、またはサイドバーではなくツールバーのパネルが開く。</b></summary>

Chrome が推奨キー <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> を割り当てるのは初めてインストールしたときだけで、ほかの拡張機能がそのキーを使っている場合も割り当てません。`chrome://extensions/shortcuts` を開き、「エクスポート用サイドバーの開閉」の行にキーを設定してください。もう一方の Chrome 標準の行はツールバーのパネルを開きます。いま設定されているキーは拡張機能の設定に表示されます。
</details>

<details>
<summary><b>1 ファイルと ZIP、どちらにする？</b></summary>

どちらも見た目と操作は同じです。1 ファイルは送りやすい反面、中の画像より 3 分の 1 ほど大きくなります。画像が多いなら ZIP のほうが速く開き、元の画像も取り出せます。画像と添付ファイルが 10 個を超えると、拡張機能が ZIP を提案します（ワンクリックで切り替え）。
</details>

<details>
<summary><b>HTML ページの一部が「Removed」の枠になっている。</b></summary>

ChatGPT が回答に書いた HTML を残す設定のとき、コードを動かせるもの（埋め込みページ、プレーヤー、フォーム、スクリプトのリンク）はファイルに入れる前に取り除かれます。枠には何を取り除いたかが書かれ、理由を説明した [docs/html-filter.md](../html-filter.md)（英語）にリンクしています。
</details>

<details>
<summary><b>再生成したほかの回答もエクスポートされる？</b></summary>

まだです。ページに表示されている回答だけが対象です。ChatGPT はクリックした状態を保存しないので、カードは既定の状態でエクスポートされ、ほかの状態は文字で書き出されます。
</details>

<details>
<summary><b>Markdown アプリで画像が表示されない。</b></summary>

`conversation.md` と `assets/` フォルダを同じ場所に置いてください。画像は相対パスで参照しています。画像が必要なら **Markdown パッケージ（.zip）** を使ってください。**Markdown（テキストのみ）** は Markdown だけです。
</details>

<details>
<summary><b>共有リンクや無料プランでも使える？</b></summary>

使えます。保存済みの会話も共有リンクも、どのプランでも対象です。自分の会話にはログインが必要ですが、共有リンクは ChatGPT が表示できるならログインなしでも動きます。
</details>

<details>
<summary><b>ネイティブデモの画像が、スクロールなしで取れるときと、会話をスクロールして取るときがあるのはなぜですか？</b></summary>

画面に出ていない ChatGPT のネイティブデモは、まず同じ会話の見えないコピーをページ内に読み込み、そこから画像を取ります。見ている会話は動きません。ChatGPT から見ると、あなたのブラウザーがその会話をもう一度開いたのと同じです。拡張機能がこれを行うのは既定で 10 分間に 8 回まで（すべてのタブの合計。通常ウィンドウとシークレットウィンドウで同時に書き出すと超えることがあります）で、それを超えると以前の方法に戻り、会話をスクロールして探します。こちらは遅く、タブを前面にしておく必要があります。どちらの方法でも書き出される内容は同じです。

この上限は拡張機能が念のために設けたもので、OpenAI が定めた割り当てではありません。短時間に多くの会話を開くとアカウントが遅くされる、制限される、停止されるという証拠はなく、そうならないという証拠もありません。2 つの数値は `extension/settings.js`（`FRAME_LIMIT`、`FRAME_WINDOW`）にあります。ご自分のコピーで値を大きくする場合は、自己責任でお願いします。この制限は設定でなくすこともできます（「スクロールなしの撮影を無制限に」、既定はオフ）。オンにする前に設定がもう一度確認します。リスクは同じくご自身で負ってください。
</details>

<details>
<summary><b>画像がなく、名前だけのネイティブデモがある。</b></summary>

エクスポート中は ChatGPT のタブを前面にしておいてください。タブが裏にあると、ページ上にすでに描かれているネイティブデモしか撮れません。それでも撮れなかったネイティブデモや、スキップしたものには、名前を書いた代わりの画像が入ります。**画像が撮れないとき**を*名前だけ*にしている場合は、名前だけになります。
</details>

<details>
<summary><b>OpenAI や開発者に何か送られる？</b></summary>

拡張機能が通信するのは ChatGPT のサイトだけです。エクスポートしたい会話を読むため（ページ自体がしていることと同じです）と、あなたが選んだときにネイティブデモの共有リンクを作るためです。開発者には何も送られません。「不具合を報告」のリンクは Google フォームを開きます。バージョン、言語、Chrome、OS が入力済みで、これらは開いた時点で Google に届きます。書いた内容が開発者に届くのは送信したときだけです。Google にログインしている場合、送信前に Google が下書きを保存することがあります。
</details>

## ドキュメント

- [エクスポート形式の詳細](../export-formats.md)（英語）：各形式の中身、ZIP の構成、カード・地図・埋め込みアプリ・PDF ページの扱い。
- [HTML エクスポートで取り除かれるものと理由](../html-filter.md)（英語）
- [プライバシーポリシー](../../PRIVACY.md)（英語・中国語）
- [開発ガイド](../DEVELOPMENT.md)（英語）：ビルド、テストとチェック、上のスクリーンショットの作り方。
- [リリースノート](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [サードパーティに関する通知](../../extension/THIRD_PARTY_NOTICES.md)

## フィードバックと貢献

- 不具合や改善案は、ツールバーのパネル下部の**不具合を報告**から。バージョンとブラウザが入力済みの[短いフォーム](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform)が開きます。
- GitHub がよければ [issue を作成](https://github.com/letheli710/chat-intelligent-ui-exporter/issues)してください。実際の会話、HAR ファイル、Cookie は添付しないでください。
- プルリクエスト歓迎です。まず[開発ガイド](../DEVELOPMENT.md)をどうぞ。

## 謝辞

**コントリビューター。** カードの積み上げバーの問題を報告し、修正してくれた [@cancel-cloud](https://github.com/cancel-cloud) さん（[#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15)、[#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)）、そして問題を報告したり修正を試したりしてくれたすべての方に感謝します。

**オープンソース。** [marked](https://github.com/markedjs/marked)（Markdown から HTML へ）、[JSZip](https://stuk.github.io/jszip/)（アーカイブ）、[Lucide](https://lucide.dev)（カードのアイコン）を使っています。コードフェンスの長さの決め方と KaTeX の注釈の取り出し方は [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter) を参考にしました。ライセンスは [extension/licenses](../../extension/licenses) にあります。

## ライセンス

[MIT](../../LICENSE)。本プロジェクトは OpenAI とは関係がなく、OpenAI の承認や後援も受けていません。ChatGPT は OpenAI の商標です。
