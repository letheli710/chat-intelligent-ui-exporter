<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  ChatGPT 대화를 조작할 수 있는 <b>Intelligent UI</b> 카드까지 함께<br>
  Markdown, HTML, PDF로 저장하거나 Obsidian에 바로 저장합니다. 모든 처리는 내 컴퓨터에서 이루어집니다.
</p>

<p align="center">
  <img alt="버전" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10개 언어" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="데이터는 로컬에만" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="MIT 라이선스" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <b>한국어</b> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.pt-BR.md">Português</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#설치">설치</a> ·
  <a href="#빠른-시작">빠른 시작</a> ·
  <a href="#기능">기능</a> ·
  <a href="#설정">설정</a> ·
  <a href="#자주-묻는-질문">자주 묻는 질문</a> ·
  <a href="../../PRIVACY.md">개인정보</a> ·
  <a href="#의견-보내기와-기여">의견 보내기</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="ChatGPT 대화 옆에 열린 내보내기 사이드바. 모든 메시지가 체크되어 있고 형식은 HTML 웹페이지">
</p>

> 애니메이션과 스크린샷은 영어 화면입니다. 확장 프로그램은 브라우저 언어를 따릅니다.

> [!NOTE]
> **1.6.0의 새 기능** · [릴리스 노트](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **읽는 곳에 맞춘 Markdown**: "Markdown 방식"이 GitHub 스타일(기본값)이면 카드 텍스트 같은 부가 내용을 노트 상자에 넣고, 기본은 어느 앱에서나 깔끔하게 보입니다. Obsidian에 저장하는 노트는 부가 내용을 접고 이미지를 ChatGPT와 비슷한 크기로 보여 주며, "카드를 HTML로"가 켜져 있으면 카드를 테마를 따르는 HTML로 씁니다. 갤러리, 원본 이미지, 카드 텍스트는 "Markdown 및 Obsidian 이미지"에서 한 번에 정합니다.
> - **카드 안의 Mermaid 다이어그램**: Markdown에서 카드 그림 아래에 놓여 Obsidian과 GitHub에서 바로 그려집니다. 접힌 카드 텍스트 안에 숨지 않습니다([#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)).
> - **버튼이 작아지고 오른쪽 아래로 옮겨졌습니다.** 입력창 오른쪽의 둥근 아이콘 두 개이며, 자리가 없으면(Work의 오른쪽 패널을 열었을 때 등) 입력창 위로 옮겨 갑니다. 설정의 ‘버튼 위치’에서 ChatGPT 상단 바의 대화 제목 뒤나 ‘공유’ 버튼 옆으로 바꿀 수 있습니다. 크게 연 이미지를 더는 가리지 않으며, 대화가 다 불러와지기 전에는 아무것도 나타나지 않습니다.

## 만든 이유

ChatGPT의 답변은 이제 글자만이 아닙니다. 표, 수식, 생성된 이미지, 코드 인터프리터가 만든 파일, 그리고 탭과 슬라이더, 버튼이 있는 **인터랙티브 카드**(Intelligent UI)가 점점 늘고 있습니다. 복사해 붙여 넣으면 대부분이 사라지고, ChatGPT 자체 데이터 내보내기는 원시 JSON일 뿐입니다.

이 확장 프로그램은 ChatGPT 페이지처럼 대화를 읽어 빠짐없이 저장합니다.

<table>
  <tr>
    <td width="33%" valign="top">
      <b>잃는 것이 없습니다</b><br><br>
      본문은 편집할 수 있는 그대로, 원본 이미지와 파일은 내려받습니다. 카드는 이미지와 텍스트로 <i>함께</i> 남아 검색도 됩니다.
    </td>
    <td width="33%" valign="top">
      <b>카드가 그대로 동작합니다</b><br><br>
      HTML 내보내기에서는 카드가 다시 실행됩니다. 탭을 바꾸고 슬라이더를 움직이면 숫자가 바뀝니다.
    </td>
    <td width="33%" valign="top">
      <b>처음부터 개인정보 보호</b><br><br>
      서버 없음, 계정 없음, 분석 없음, AI 호출 없음. 자세한 내용은 <a href="../../PRIVACY.md">PRIVACY.md</a>(영어·중국어).
    </td>
  </tr>
</table>

## 설치

**[Chrome 웹 스토어에서 추가하기](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)**. 그다음 [chatgpt.com](https://chatgpt.com)에서 대화를 열면 오른쪽 아래 입력창 옆에 둥근 버튼 두 개가 나타납니다.

스토어 버전은 Google의 검토를 거친 뒤 업데이트되므로, 여기의 최신 릴리스보다 며칠 늦을 수 있습니다.

<details>
<summary><b>GitHub에서 설치하기</b></summary>
<br>

1. [최신 릴리스](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest)에서 `chat-intelligent-ui-exporter-<version>.zip`을 내려받아 압축을 풉니다. (또는 이 저장소를 내려받아 `extension` 폴더를 써도 됩니다.)
2. `chrome://extensions`를 열고 오른쪽 위의 **개발자 모드**를 켭니다.
3. **압축해제된 확장 프로그램을 로드합니다**를 누르고 압축을 푼 폴더를 고릅니다.

</details>

**브라우저.** **Google Chrome**용으로 만들고 Chrome에서 테스트했습니다. **Microsoft Edge**, **Brave**, **Opera**, **Vivaldi**는 Chromium 기반이고 Manifest V3 확장 프로그램을 지원하므로 여기서도 동작할 것이지만, 테스트하지는 않았습니다. Firefox와 Safari는 지원하지 않습니다.

## 빠른 시작

[chatgpt.com](https://chatgpt.com)에서 대화를 엽니다. 오른쪽 아래 입력창 옆에 둥근 버튼 두 개가 나타납니다. **선택**(목록 아이콘)과 내보내기 버튼이며, 내보내기 버튼의 아이콘이 현재 형식을 나타냅니다(마우스를 올리면 이름이 보입니다). 내보내기 버튼의 작은 화살표로 형식을 바꿉니다. 설정의 ‘버튼 위치’에서 ChatGPT 상단 바의 대화 제목 뒤나 ‘공유’ 버튼 옆으로 옮길 수 있습니다.

<p align="center">
  <img src="../images/buttons.png" width="680" alt="ChatGPT 입력창 옆의 둥근 버튼 두 개: 선택, 그리고 작은 화살표가 있는 내보내기 버튼">
</p>

### 대화 전체 내보내기

1. **먼저 형식을 고릅니다.** 내보내기 버튼 옆의 화살표를 누르고 Markdown 텍스트만, Markdown 패키지, HTML 웹페이지, PDF, Obsidian 중에서 고릅니다. 고른 형식은 기억되고, 버튼에 그 형식의 아이콘이 표시됩니다.
2. **내보내기 버튼을 누릅니다.** 대화가 바로 그 형식으로 내보내집니다. 일부 메시지만 체크해 두지 않았다면 모든 메시지가 들어갑니다(아래 참고). 형식을 한 번도 고르지 않았다면 Markdown 패키지(`.zip`)로 내보냅니다.

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="내보내기 버튼 옆의 화살표를 누르고 HTML 웹페이지를 고른 뒤 HTML 아이콘으로 바뀐 버튼을 누르면, HTML을 내보냈다는 메시지가 나옴">
</p>

### 일부 메시지만 내보내기

1. **선택**을 누릅니다(또는 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>). 모든 메시지가 체크된 상태로 사이드바가 열립니다.
2. 원하지 않는 메시지의 체크를 해제합니다. 위쪽 버튼(전체 / 질문만 / 답변만)으로 모든 메시지, 내 질문만, 또는 답변만 체크할 수 있습니다.
3. 사이드바 아래쪽의 **내보내기**를 누릅니다. 형식 메뉴도 거기에 있습니다.

버튼을 ChatGPT 상단 바에 두면 사이드바 없이도 빠르게 고를 수 있습니다. **선택** 옆의 화살표에서 *모든 메시지*, *질문만*, *답변만* 중 하나를 고른 뒤, 내보내기 버튼을 누르세요.

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="선택을 누르고 사이드바에서 메시지 두 개의 체크를 해제한 뒤, 사이드바 아래쪽의 내보내기를 누름">
</p>

### 도구 모음에서

<img src="../images/popup.png" width="300" align="right" alt="도구 모음 패널: 현재 대화, 내보내기 형식, 'HTML 내보내기' 버튼, 아래에 설정">

Chrome 도구 모음에서 확장 프로그램 아이콘을 누릅니다. 패널에는 지금 보고 있는 대화와 그 형식, **내보내기** 버튼, 그리고 사이드바를 여는 **선택…** 버튼이 있습니다. 설정은 그 아래에 있습니다.

<br clear="right">

### 파일 저장 위치

- 파일은 **다운로드** 폴더에 저장됩니다. 매번 폴더를 고르려면 **내보낼 때마다 저장 위치 선택**을 켜세요("설정 → 일반"에 있습니다).
- **Obsidian:** 형식 메뉴에서 *Obsidian*을 고릅니다. 처음에는 노트 폴더를 고르는 페이지가 열립니다(Chrome이 권한을 한 번 묻습니다). 그다음부터 **저장**은 그 폴더에 노트를 쓰고, **열기**는 노트를 Obsidian에서 엽니다. 폴더는 *설정 → Obsidian → 노트 폴더*에서 바꿀 수 있습니다. ZIP으로 받으려면 "설정 → Obsidian → 저장 위치"를 **다운로드**로 바꾸세요.

## 기능

### 내보내기 형식

| 형식 | 파일 | 알맞은 용도 |
| --- | --- | --- |
| **Markdown 텍스트만** | `.md` | 노트 앱, 빠른 복사. 표, 코드, 수식, 출처 링크가 있는 Markdown. |
| **Markdown 패키지** | `.zip` | 모두 보관: Markdown에 원본 이미지, 카드 이미지, 첨부 및 생성 파일까지. |
| **HTML 웹페이지** | `.html`(또는 `.html.zip`) | 읽기와 공유. ChatGPT와 비슷한 모습에 카드도 조작할 수 있습니다. |
| **PDF(인쇄)** | 인쇄 대화상자로 | 인쇄와 제출. 선택하고 검색할 수 있는 진짜 텍스트, A4 레이아웃. |
| **Obsidian** | 보관함의 노트 하나(`assets/`, `files/` 포함) | Obsidian에 대화 보관. Markdown 패키지와 같은 내용을 고른 노트 폴더에 바로 저장합니다. ZIP으로 내려받을 수도 있습니다. |

**Obsidian 노트는 이렇게 생겼습니다.** Obsidian이 그대로 읽는 Markdown입니다. 맨 위에 속성(제목, 출처, 시간, 모델)이 있고, 보여 주기만 하는 카드는 테마를 따라가는 HTML로, 버튼이나 슬라이더가 있는 카드는 그림으로 들어가고 그림 다음에 접힌 콜아웃(`> [!note]-`)으로 카드의 텍스트가 이어집니다. 이미지는 노트 옆 `assets/`에 들어갑니다. ChatGPT가 답변 안에 쓴 HTML(`<details>` 블록이나 작은 `<svg>` 그림 등)은 기본적으로 효과가 유지되어, 블록이 열리고 닫히며 그림도 보입니다. ‘카드를 HTML로’를 끄면 노트에 HTML이 없고 모든 카드가 그림이 됩니다. 이 항목과 속성은 설정에서 Markdown과 따로 Obsidian 전용 그룹에서 정합니다. Markdown에서는 기본적으로 ChatGPT에서처럼 텍스트로 보여서 어느 앱에서나 똑같이 읽힙니다. 자세한 내용은 [Markdown과 Obsidian 설정](../export-formats.md#markdown-and-obsidian-settings)(영어)을 보세요.

대화 전체나 체크한 메시지만 내보낼 수 있고, 저장된 대화(`/c/…`)와 공유 링크(`/share/…`) 모두 됩니다. 긴 대화도 보통 1초 정도면 끝나며, 탭이 뒤에 있어도 됩니다. 형식별 자세한 내용은 [docs/export-formats.md](../export-formats.md)(영어)를 보세요.

### Intelligent UI 카드를 두 가지로 보관

**Intelligent UI란?** 점점 더 많은 ChatGPT 답변에 일반 텍스트 대신 인터랙티브 카드가 들어갑니다. 버튼과 슬라이더로 조정하는 예산, 탭이 있는 차트, 퀴즈, 장소 목록 같은 것입니다. 이런 카드는 ChatGPT가 답변 안에서 실행하는 작은 프로그램입니다. 답변을 복사하면 카드는 사라지고, ChatGPT 자체 데이터 내보내기에는 카드의 원시 데이터만 있습니다. 이 확장 프로그램은 각 카드를 두 가지 방식으로 빠짐없이 보관합니다.

<table>
  <tr>
    <td width="50%" valign="top">
      <b>HTML 웹페이지: 카드가 그대로 동작</b><br><br>
      <i>1. ChatGPT에서 HTML 웹페이지를 고르고 내보내기를 누릅니다.</i><br>
      <img src="../images/export-html.gif" alt="ChatGPT에서: 내보내기 버튼 옆 메뉴에서 HTML 웹페이지를 고른 뒤 버튼을 누름"><br><br>
      <i>2. 내보낸 <code>.html</code> 파일을 Chrome에서 오프라인으로 엽니다. 카드가 다시 실행됩니다. Budget / Comfort / Luxury와 일수 슬라이더로 합계가 바뀝니다.</i><br>
      <img src="../images/html-card.gif" alt="Chrome에서 연 내보낸 HTML 파일: Budget, Comfort, Luxury를 바꾸고 일수 슬라이더를 움직이면 합계가 바뀜">
    </td>
    <td width="50%" valign="top">
      <b>Markdown: 이미지와 검색되는 텍스트</b><br><br>
      <i>Markdown 패키지에 든 카드 이미지 <code>assets/card-a2-1.jpg</code>. 카드의 기본 상태를 찍은 정지 이미지라서, 안의 어떤 것도 클릭할 수 없습니다.</i><br>
      <img src="../images/markdown-card.jpg" alt="Markdown 내보내기를 위해 정지 이미지로 그린 카드"><br><br>
      <i><code>conversation.md</code>에서는 이미지 다음에 카드 텍스트가 노트 상자로 이어지므로, 검색하고 복사할 수 있습니다:</i>
<pre lang="markdown">![인터랙티브 카드](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **카드 텍스트**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; 옵션: Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- 다른 상태에서만 보이는 텍스트(다른 탭, 펼친 섹션)는 "카드의 다른 상태 내용"에 모아 두므로 클릭 뒤에 숨지 않습니다.
- HTML 웹페이지에서는 카드 안의 양식을 제출할 수 있고, 삽입된 앱이 카드의 조작을 따라가며, 누적 막대의 각 칸이 ChatGPT처럼 나란히 놓입니다.

### ChatGPT 네이티브 데모

일부 ChatGPT 답변에는 네이티브 데모가 들어 있습니다. 옴의 법칙이나 훅의 법칙처럼 OpenAI가 미리 만들어 둔 인터랙티브 시각화입니다. ChatGPT 안에서만 실행되므로, 내보낼 때는 그 **캡처 이미지**와 **이름**, **링크**를 남깁니다.

**캡처: 먼저 대화를 스크롤하지 않고**

<p align="center">
  <img src="../images/no-scroll.en.gif" width="640" alt="왼쪽: 보이지 않는 대화 사본을 불러와 거기서 캡처하는 동안 보고 있는 대화는 움직이지 않음. 오른쪽: 대체 방식으로, 대화를 스크롤했다가 원래 위치로 돌아감">
</p>

- 화면에 이미 보이는 네이티브 데모는 바로 캡처합니다. 나머지는 같은 대화의 보이지 않는 사본을 페이지 안에 불러와 거기서 캡처하므로, 읽고 있는 대화는 움직이지 않습니다.
- 이 방법으로 놓친 것은 이전처럼 대화를 스크롤해서 찾고, 끝나면 대화가 원래 보던 위치로 돌아갑니다.
- 스크롤 없는 캡처는 기본값으로 10분에 8번까지입니다. 그 이유와 바꾸는 방법은 [자주 묻는 질문](#자주-묻는-질문)을 보세요.

**링크: 먼저 물어본 뒤에**

<p align="center">
  <img src="../images/ask-card.en.gif" width="640" alt="오른쪽 아래의 작은 카드: 링크 만들기, 만들지 않기 또는 8초 기다리기, 내 선택 기억, 건너뛰기">
</p>

| 링크 | 누가 열 수 있나 | 무엇이 보이나 |
| --- | --- | --- |
| **공유** | 링크가 있는 누구나 | 그 네이티브 데모만, 내 대화는 보이지 않음 |
| **대화 속** | 나만: 내 ChatGPT에 로그인하고, 이 확장 프로그램이 있는 Chrome에서 | 내 대화 속의 네이티브 데모 |
| **없음** | 링크 없음 | — |

- 기본적으로 내보낼 때마다 작은 카드가 공유 링크를 만들지 묻습니다. 캡처를 찾은 뒤 8초 안에 답하지 않으면 공유 링크를 만들지 않고, 대신 네이티브 데모가 내 대화 속 위치로 연결됩니다.
- 공유 링크는 내 ChatGPT 계정에서 만들어집니다. ChatGPT의 설정 → 데이터 제어 → 공유 링크에서 삭제할 수 있습니다.
- 캡처를 찾는 데 2초보다 오래 걸리면 **건너뛰기**를 누를 수 있습니다. 캡처하지 못한 이미지는 네이티브 데모 이름을 적은 대체 이미지가 됩니다.

### 시크릿 창

내보내기, 도구 모음 패널, 설정, **Obsidian에 저장**은 시크릿 창에서도 동작합니다. 먼저 확장 프로그램 세부정보에서 **시크릿 모드에서 허용**을 켜세요. 시크릿 창을 모두 닫으면 Obsidian 폴더를 다시 골라야 합니다.

## 동작 방식

```mermaid
flowchart LR
    A["ChatGPT 탭<br/><small>로그인된 세션</small>"] -->|페이지처럼 대화를 읽음| B["확장 프로그램<br/><small>브라우저 안에서 실행</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("내 컴퓨터")]
```

- 확장 프로그램은 브라우저가 이미 가진 로그인 상태로 ChatGPT 사이트에서 대화를 읽습니다. 대화를 읽을 때는 페이지를 스크롤하지 않습니다.
- 카드는 확장 프로그램 안의 격리된 샌드박스 페이지에서 카드 프로그램을 실행해 그리므로, ChatGPT에서 보이는 것과 같습니다.
- ChatGPT 네이티브 데모는 ChatGPT 페이지에서만 실행되므로, [위에서](#chatgpt-네이티브-데모) 설명한 대로 캡처를 그 페이지에서 가져옵니다.
- 우리 서버로 보내는 일은 없습니다. 서버가 아예 없습니다.

## 설정

사이드바의 톱니바퀴, 도구 모음 패널, 확장 프로그램의 옵션 페이지에서 엽니다. 항목 옆 ⓘ에 설명이 있고, 상당수는 예시와 짧은 애니메이션이 있는 설명 페이지도 엽니다. 그 페이지 맨 위에는 그룹별 목차가 있습니다. 설정은 형식별로 묶여 있습니다. 먼저 "일반", 그다음 HTML 웹페이지, Markdown, Obsidian이 각각 한 그룹입니다.

<details>
<summary><b>설정 페이지 보기</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="형식별로 묶인 설정 페이지: 일반, HTML 웹페이지, Markdown, Obsidian, Markdown 및 Obsidian 이미지, ChatGPT 네이티브 데모, 파일 이름, 페이지의 버튼, 고급">
</details>

| 그룹 | 들어 있는 것 |
| --- | --- |
| **일반** | 기본 내보내기 형식, **내보낼 때마다 저장 위치 선택**("다운로드" 대신), 내보낸 뒤 사이드바 닫기, 역할 이름, 언어(브라우저를 따르거나 10개 언어 중 선택). |
| **HTML 웹페이지** | **웹페이지 형식**: 파일 하나(기본, 보내기 쉬움) 또는 폴더가 있는 ZIP(이미지가 많을 때 적합). 웹 이미지와 생성 이미지를 그대로 둘지 줄일지, 온라인 지도 버튼, 긴 코드 블록 스크롤. [자세히](../export-formats.md#html-page) |
| **Markdown** | 텍스트와 패키지에 적용. **Markdown 방식**: GitHub 스타일(기본값)은 카드 텍스트, 갤러리의 나머지 이미지 같은 부가 내용을 노트 상자에 넣고, GitHub, Typora, Obsidian이 보여 줍니다. 기본은 어느 앱에서나 깔끔하게 보입니다. **접기 블록 등 특수 태그**: ChatGPT가 답변에 쓴 HTML을 텍스트로(어느 앱에서나 똑같이 보임) 또는 효과 유지. HTML 웹페이지도 이 설정을 따릅니다. YAML 속성(제목, 출처, 시간, 모델), 메시지 시간. |
| **Obsidian** | **저장 위치**: 노트 폴더(기본) 또는 **다운로드**로 ZIP을 받아 보관함에 압축 해제. **카드를 HTML로**(켜짐): 카드는 테마를 따르는 HTML, 답변의 HTML도 유지합니다. 끄면 노트에 HTML이 없고 카드는 이미지입니다. 노트 속성, 모델 이름, 메시지 시간은 Markdown과 따로 정합니다. [자세히](../export-formats.md#obsidian) |
| **Markdown 및 Obsidian 이미지** | **갤러리**: ChatGPT가 처음 보여 주는 이미지만(기본값), 나머지는 상자에, 또는 모두 한 장으로. **원본 이미지 보관**(기본값 꺼짐): 꺼져 있으면 큰 이미지를 줄여 ZIP이 작아집니다. **카드 텍스트**: 카드의 글자를 이미지 아래에 붙여 복사하고 검색할 수 있습니다. |
| **ChatGPT 네이티브 데모** | 매번 묻기 또는 바로 내보내기, 카드가 기다리는 시간, 링크(공유 / 대화 속 / 없음), **이미지**: 캡처 또는 대체 이미지(캡처하지 못했을 때는 대체 이미지 또는 이름만), 스크롤 없는 캡처 횟수 제한 없음. [ChatGPT 네이티브 데모](#chatgpt-네이티브-데모) 참고. |
| **파일 이름** | 제목, 제목과 날짜, 날짜와 제목, 또는 직접 정한 접두사. 끝에 버전을 붙일 수도 있습니다. |
| **페이지의 버튼** | 페이지의 버튼(대화 제목 뒤, ‘공유’ 버튼 옆 또는 오른쪽 아래)과 사이드바 단축키. |
| **고급** | 문제 확인용 데이터 파일, HTML 압축, 원본 JSON 내보내기, 기본값 복원. |

## 개인정보와 권한

이 확장 프로그램은 대화를 어디에도 보내지 않습니다. 전체 정책은 [PRIVACY.md](../../PRIVACY.md)에 있습니다. 요약하면:

| 권한 | 필요한 이유 |
| --- | --- |
| `chatgpt.com`, `chat.openai.com` | 버튼을 표시하고, 보고 있는 대화를 읽고, 사용자가 선택했을 때만 네이티브 데모의 공유 링크를 만들기 위해. |
| `images.openai.com` | 검색 결과 이미지를 쿠키 없이 내려받기 위해. |
| `scripting` | 확장 프로그램을 설치하거나 업데이트할 때 이미 열린 ChatGPT 탭에 패널을 넣기 위해. |
| `downloads` | 내보낸 파일을 저장하기 위해. |
| `storage` | 설정을 내 컴퓨터에만 기억하기 위해. |

> [!TIP]
> 내보낸 HTML 페이지는 일반 웹페이지와 같습니다. 대화 자체가 웹의 이미지나 앱을 가리키면, 파일을 열 때 브라우저가 불러옵니다. 지도는 "끌어 볼 수 있는 지도를 온라인으로 열기"를 누르기 전에는 오프라인입니다.

## 자주 묻는 질문

<details>
<summary><b>단축키가 동작하지 않거나, 사이드바 대신 도구 모음 패널이 열립니다.</b></summary>

Chrome은 처음 설치할 때만 추천 키 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>를 지정하며, 다른 확장 프로그램이 이미 그 키를 쓰면 지정하지 않습니다. `chrome://extensions/shortcuts`를 열고 "내보내기 사이드바 열기 / 닫기" 행에 키를 지정하세요. Chrome 기본 제공인 다른 행은 도구 모음 패널을 엽니다. 지금 지정된 키는 확장 프로그램 설정에 표시됩니다.
</details>

<details>
<summary><b>파일 하나와 ZIP 중 무엇을 고를까요?</b></summary>

둘 다 모양과 동작이 같습니다. 파일 하나는 보내기 쉽지만 안의 이미지보다 약 3분의 1 커집니다. 이미지가 많으면 ZIP이 더 빨리 열리고 원본도 꺼낼 수 있습니다. 이미지와 첨부 파일이 10개를 넘으면 확장 프로그램이 ZIP을 권하며, 한 번 클릭으로 바꿀 수 있습니다.
</details>

<details>
<summary><b>HTML 페이지 일부가 "Removed" 상자로 바뀌어 있습니다.</b></summary>

ChatGPT가 답변에 쓴 HTML을 유지할 때, 코드를 실행할 수 있는 부분(삽입된 페이지, 플레이어, 양식, 스크립트 링크)은 파일에 넣기 전에 제거됩니다. 상자에 무엇을 제거했는지 적혀 있고, 이유를 설명한 [docs/html-filter.md](../html-filter.md)(영어)로 연결됩니다.
</details>

<details>
<summary><b>다시 생성한 다른 답변도 내보내나요?</b></summary>

아직은 아닙니다. 페이지에 보이는 답변만 내보냅니다. ChatGPT는 클릭한 상태를 저장하지 않으므로 카드는 기본 상태로 내보내고, 다른 상태는 텍스트로 적습니다.
</details>

<details>
<summary><b>Markdown 앱에서 이미지가 보이지 않습니다.</b></summary>

`conversation.md`와 `assets/` 폴더를 같은 곳에 두세요. 이미지는 상대 경로로 연결됩니다. 이미지가 필요하면 **Markdown 패키지**(.zip)를 쓰세요. **Markdown 텍스트만**은 Markdown만 씁니다.
</details>

<details>
<summary><b>공유 링크나 무료 요금제에서도 되나요?</b></summary>

됩니다. 저장된 대화와 공유 링크 모두, 어떤 요금제에서도 됩니다. 내 대화는 로그인이 필요하고, 공유 링크는 ChatGPT가 보여 주는 한 로그인 없이도 됩니다.
</details>

<details>
<summary><b>네이티브 데모 캡처가 어떤 때는 스크롤 없이 되고, 어떤 때는 대화를 스크롤해서 찾는 이유는 무엇인가요?</b></summary>

화면에 없는 ChatGPT 네이티브 데모는 먼저 같은 대화의 보이지 않는 사본을 페이지 안에 불러와 거기서 캡처합니다. 보고 있는 대화는 움직이지 않습니다. ChatGPT 입장에서는 브라우저가 그 대화를 한 번 더 연 것과 같습니다. 확장 프로그램은 이 방법을 기본값으로 10분에 최대 8번(모든 탭 합산, 일반 창과 시크릿 창에서 동시에 내보내면 넘을 수 있음)까지만 쓰고, 그 뒤에는 이전 방식대로 대화를 스크롤해서 찾습니다. 이 방식은 더 느리고 탭이 앞에 있어야 합니다. 어느 방식이든 내보내는 내용은 같습니다.

이 제한은 확장 프로그램이 조심하는 차원에서 둔 것이며, OpenAI가 정한 할당량이 아닙니다. 짧은 시간에 많은 대화를 열면 계정이 느려지거나 제한되거나 정지된다는 증거도 없고, 그렇지 않다는 증거도 없습니다. 두 숫자는 `extension/settings.js` (`FRAME_LIMIT`, `FRAME_WINDOW`)에 있습니다. 직접 받은 사본에서 이 값을 올린다면 그 위험은 본인이 지게 됩니다. 이 제한은 설정에서 끌 수도 있습니다(‘스크롤 없는 캡처 횟수 제한 없음’, 기본값은 끔). 켜기 전에 설정이 한 번 더 묻고, 위험은 마찬가지로 본인이 집니다.
</details>

<details>
<summary><b>일부 네이티브 데모에 캡처가 없고 이름만 있습니다.</b></summary>

내보내는 동안 ChatGPT 탭을 앞에 두세요. 뒤에 있는 탭에서는 페이지에 이미 그려진 네이티브 데모만 캡처할 수 있습니다. 그래도 캡처하지 못했거나 건너뛴 네이티브 데모는 이름을 적은 대체 이미지가 되고, **캡처하지 못했을 때**를 *이름만*으로 설정했다면 이름만 남습니다.
</details>

<details>
<summary><b>OpenAI나 개발자에게 무언가 보내지나요?</b></summary>

확장 프로그램은 내보내려는 대화를 읽기 위해(페이지 자체가 하는 일과 같습니다), 그리고 사용자가 선택했을 때 네이티브 데모의 공유 링크를 만들기 위해서만 ChatGPT 사이트와 통신합니다. 개발자에게는 아무것도 보내지 않습니다. "문제 신고" 링크는 버전, 언어, Chrome, 운영체제가 미리 입력된 Google 설문지를 엽니다(이 값은 열 때 Google에 전달됩니다). 작성한 내용은 제출해야만 개발자에게 전달되며, Google에 로그인한 상태라면 제출 전에 Google이 임시 저장할 수 있습니다.
</details>

## 문서

- [내보내기 형식 자세히](../export-formats.md)(영어): 형식별 내용, ZIP 구조, 카드·지도·삽입 앱·PDF 페이지 처리 방식.
- [HTML 내보내기에서 제거되는 것과 그 이유](../html-filter.md)(영어)
- [개인정보처리방침](../../PRIVACY.md)(영어·중국어)
- [개발 가이드](../DEVELOPMENT.md)(영어): 빌드, 테스트와 검사, 위 스크린샷을 만드는 방법.
- [릴리스 노트](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [제3자 고지](../../extension/THIRD_PARTY_NOTICES.md)

## 의견 보내기와 기여

- 문제가 있거나 개선 아이디어가 있나요? 도구 모음 패널 아래쪽의 **문제 신고**를 누르면, 버전과 브라우저가 채워진 [짧은 설문지](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform)가 열립니다.
- GitHub가 편하다면 [이슈를 등록](https://github.com/letheli710/chat-intelligent-ui-exporter/issues)하세요. 실제 대화, HAR 파일, 쿠키는 첨부하지 마세요.
- Pull Request를 환영합니다. 먼저 [개발 가이드](../DEVELOPMENT.md)를 보세요.

## 감사의 말

**기여자.** 카드의 누적 막대 문제를 신고하고 고쳐 주신 [@cancel-cloud](https://github.com/cancel-cloud)님([#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15), [#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)), 그리고 문제를 신고하거나 수정을 시도해 주신 모든 분께 감사드립니다.

**오픈 소스.** [marked](https://github.com/markedjs/marked)(Markdown → HTML), [JSZip](https://stuk.github.io/jszip/)(압축), [Lucide](https://lucide.dev)(카드 아이콘)를 사용합니다. 코드 블록 펜스 길이와 KaTeX 주석 추출은 [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter)의 방식을 참고했습니다. 라이선스는 [extension/licenses](../../extension/licenses)에 있습니다.

## 라이선스

[MIT](../../LICENSE). 이 프로젝트는 OpenAI와 관련이 없으며, OpenAI의 승인이나 후원을 받지 않았습니다. ChatGPT는 OpenAI의 상표입니다.
