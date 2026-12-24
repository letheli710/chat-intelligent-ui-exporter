<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  Speichere ChatGPT-Gespräche samt ihren interaktiven <b>Intelligent-UI</b>-Karten<br>
  als Markdown, HTML, PDF oder direkt in Obsidian. Alles passiert auf deinem Computer.
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 Sprachen" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="Daten bleiben lokal" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="MIT-Lizenz" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.pt-BR.md">Português</a> ·
  <a href="README.fr.md">Français</a> ·
  <b>Deutsch</b> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#installation">Installation</a> ·
  <a href="#schnellstart">Schnellstart</a> ·
  <a href="#funktionen">Funktionen</a> ·
  <a href="#einstellungen">Einstellungen</a> ·
  <a href="#häufige-fragen">Häufige Fragen</a> ·
  <a href="../../PRIVACY.md">Datenschutz</a> ·
  <a href="#feedback-und-mitwirken">Feedback</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="Die Export-Seitenleiste neben einem ChatGPT-Gespräch, alle Nachrichten angehakt und HTML-Seite als Format gewählt">
</p>

> Die Animationen und Screenshots zeigen die englische Oberfläche; die Erweiterung folgt der Sprache deines Browsers.

> [!NOTE]
> **Neu in 1.6.0** · [Versionshinweise](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **Markdown passend zum Ort, an dem du liest.** *Markdown-Stil*: Der GitHub-Stil (Standard) setzt Zusätze wie den Text einer Karte in Hinweiskästen; Einfach sieht überall ordentlich aus. In Obsidian gespeicherte Notizen klappen Zusätze ein, zeigen Bilder etwa so groß wie auf ChatGPT und schreiben Karten mit *Karten als HTML* als HTML, das deinem Design folgt. Galerien, Originalbilder und Text der Karte stellst du einmal ein, unter *Bilder in Markdown und Obsidian*.
> - **Mermaid-Diagramme in einer Karte** stehen im Markdown jetzt unter dem Bild der Karte, wo Obsidian und GitHub sie zeichnen, statt im eingeklappten Kartentext ([#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)).
> - **Kleinere Buttons unten rechts**: zwei runde Symbole neben dem Eingabefeld oder, wenn dort kein Platz ist (etwa bei geöffnetem Seitenpanel von Work), direkt darüber. *Position der Buttons* in den Einstellungen setzt sie in die obere Leiste von ChatGPT, hinter den Chat-Titel oder neben Teilen. Sie liegen nicht mehr über einem groß geöffneten Bild, und nichts erscheint, bevor der Chat geladen ist.

## Warum es das gibt

ChatGPT-Antworten sind längst nicht mehr nur Text. Sie enthalten Tabellen, Formeln, erzeugte Bilder, Dateien aus dem Code-Interpreter und immer öfter **interaktive Karten** (Intelligent UI) mit Tabs, Schiebereglern und Schaltflächen. Kopieren und Einfügen verliert das meiste davon, und der Datenexport von ChatGPT liefert rohes JSON.

Diese Erweiterung liest das Gespräch so, wie die ChatGPT-Seite es tut, und schreibt es vollständig heraus:

<table>
  <tr>
    <td width="33%" valign="top">
      <b>Nichts geht verloren</b><br><br>
      Der Text bleibt bearbeitbar, Originalbilder und Dateien werden heruntergeladen, und jede Karte wird als Bild <i>und</i> als Text gespeichert, also durchsuchbar.
    </td>
    <td width="33%" valign="top">
      <b>Karten funktionieren weiter</b><br><br>
      Im HTML-Export laufen sie erneut: Tab wechseln, Regler verschieben, die Zahlen ändern sich.
    </td>
    <td width="33%" valign="top">
      <b>Privat von Grund auf</b><br><br>
      Kein Server, kein Konto, keine Statistik, keine KI-Aufrufe. Siehe <a href="../../PRIVACY.md">PRIVACY.md</a> (Englisch und Chinesisch).
    </td>
  </tr>
</table>

## Installation

**[Füge sie aus dem Chrome Web Store hinzu](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)** und öffne dann ein Gespräch auf [chatgpt.com](https://chatgpt.com). Unten rechts neben dem Eingabefeld erscheinen zwei runde Schaltflächen.

Die Store-Version wird erst nach der Prüfung durch Google aktualisiert und kann daher ein paar Tage hinter der neuesten Version hier liegen.

<details>
<summary><b>Stattdessen von GitHub installieren</b></summary>
<br>

1. Lade `chat-intelligent-ui-exporter-<version>.zip` aus der [neuesten Version](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest) herunter und entpacke es. (Oder lade dieses Repository herunter und nimm seinen Ordner `extension`.)
2. Öffne `chrome://extensions` und schalte oben rechts den **Entwicklermodus** ein.
3. Klicke auf **Entpackte Erweiterung laden** und wähle den entpackten Ordner.

</details>

**Browser.** Für **Google Chrome** gemacht und darin getestet. **Microsoft Edge**, **Brave**, **Opera** und **Vivaldi** basieren auf Chromium und unterstützen Manifest-V3-Erweiterungen, daher sollte sie dort auch funktionieren, sie sind aber nicht getestet. Firefox und Safari werden nicht unterstützt.

## Schnellstart

Öffne ein Gespräch auf [chatgpt.com](https://chatgpt.com). Unten rechts neben dem Eingabefeld erscheinen zwei runde Schaltflächen: **Auswählen** (das Listensymbol) und die Export-Schaltfläche, deren Symbol das aktuelle Format zeigt (der Name erscheint, wenn du mit der Maus darauf zeigst). Der kleine Pfeil an der Export-Schaltfläche wechselt das Format. Unter *Position der Buttons* in den Einstellungen lassen sie sich in die obere Leiste von ChatGPT setzen, hinter den Chat-Titel oder neben Teilen.

<p align="center">
  <img src="../images/buttons.png" width="680" alt="Die zwei runden Schaltflächen neben dem Eingabefeld von ChatGPT: Auswählen und die Export-Schaltfläche mit einem kleinen Pfeil für ihr Menü">
</p>

### Den ganzen Chat exportieren

1. **Wähle zuerst das Format.** Klicke auf den Pfeil neben der Export-Schaltfläche und wähle Markdown nur Text, Markdown-Paket, HTML-Seite, PDF oder Obsidian. Die Wahl wird gemerkt, und die Schaltfläche zeigt es an.
2. **Klicke auf die Export-Schaltfläche.** Der Chat wird sofort in diesem Format exportiert: alle Nachrichten, außer du hast nur einige angehakt (siehe unten). Hast du nie ein Format gewählt, ist es das Markdown-Paket (`.zip`).

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="Klick auf den Pfeil neben der Export-Schaltfläche, HTML-Seite wählen, dann Klick auf die Schaltfläche, die jetzt das HTML-Symbol zeigt; eine Meldung sagt, dass das HTML exportiert wurde">
</p>

### Nur einige Nachrichten exportieren

1. Klicke auf **Auswählen** (oder drücke <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>). Die Seitenleiste öffnet sich, und alle Nachrichten sind angehakt.
2. Entferne die Haken bei allem, was du nicht willst. Die Schaltflächen oben haken alle Nachrichten, nur deine Fragen oder nur die Antworten an.
3. Klicke unten in der Seitenleiste auf **Exportieren**. Das Formatmenü gibt es dort auch.

Sitzen die Schaltflächen in der oberen Leiste von ChatGPT, geht eine schnelle Auswahl auch ohne Seitenleiste: Der Pfeil neben **Auswählen** bietet *Alle Nachrichten*, *Nur Fragen* und *Nur Antworten*. Klicke dann auf die Export-Schaltfläche.

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="Klick auf Auswählen, bei zwei Nachrichten in der Seitenleiste den Haken entfernen, dann unten in der Seitenleiste Klick auf Exportieren">
</p>

### Aus der Symbolleiste

<img src="../images/popup.png" width="300" align="right" alt="Das Symbolleisten-Fenster: der aktuelle Chat, sein Exportformat und die Schaltfläche HTML exportieren, darunter die Einstellungen">

Klicke auf das Symbol der Erweiterung in der Chrome-Symbolleiste. Das Fenster zeigt den Chat, in dem du gerade bist, sein Format und eine Schaltfläche **Exportieren**, dazu **Auswählen…**, das die Seitenleiste öffnet. Darunter stehen die Einstellungen.

<br clear="right">

### Wo die Datei landet

- Dateien landen in deinem **Downloads**-Ordner. Um jedes Mal einen Ordner zu wählen, schalte **Bei jedem Export Speicherort wählen** ein (unter *Einstellungen → Allgemein*).
- **Obsidian:** Wähle *Obsidian* im Formatmenü. Beim ersten Mal öffnet sich eine Seite, auf der du deinen Notizordner wählst (Chrome fragt einmal nach der Berechtigung). Danach schreibt **Speichern** die Notiz in diesen Ordner und **Öffnen** öffnet sie in Obsidian. Den Ordner änderst du unter *Einstellungen → Obsidian → Notizordner*. Für eine ZIP stell *Einstellungen → Obsidian → Speichern in* auf **Herunterladen**.

## Funktionen

### Exportformate

| Format | Datei | Gut für |
| --- | --- | --- |
| **Markdown nur Text** | `.md` | Notiz-Apps, schnelle Kopien. Markdown mit Tabellen, Code, Formeln und Quellenlinks. |
| **Markdown-Paket** | `.zip` | Alles behalten: Markdown plus Originalbilder, Kartenbilder, angehängte und erzeugte Dateien. |
| **HTML-Seite** | `.html` (oder `.html.zip`) | Lesen und teilen. Sieht aus wie ChatGPT, und die Karten sind interaktiv. |
| **PDF (Drucken)** | über den Druckdialog | Drucken und abgeben. Echter Text zum Markieren und Durchsuchen, A4-Layout. |
| **Obsidian** | eine Notiz mit `assets/` und `files/` in deinem Vault | Chats in Obsidian aufbewahren. Gleicher Inhalt wie das Markdown-Paket, direkt in einen Notizordner deiner Wahl gespeichert. Oder als ZIP heruntergeladen. |

**So sieht die Obsidian-Notiz aus.** Es ist Markdown, das Obsidian direkt liest: oben Eigenschaften (Titel, Quelle, Zeit und Modell), Karten, die nur etwas anzeigen, als HTML, das deinem Theme folgt, Karten mit Knöpfen oder Reglern als Bild, gefolgt von ihrem Text in einem eingeklappten Callout (`> [!note]-`), und die Bilder neben der Notiz in `assets/`. HTML, das ChatGPT in eine Antwort schreibt, etwa ein `<details>`-Block oder eine kleine `<svg>`-Zeichnung, bleibt standardmäßig funktionsfähig: Der Block klappt auf und zu, die Zeichnung erscheint. Ist *Karten als HTML* aus, enthält die Notiz kein HTML und jede Karte ist ein Bild. Obsidian hat dafür und für die Eigenschaften eine eigene Gruppe in den Einstellungen, getrennt von Markdown, wo dasselbe HTML standardmäßig als Text erscheint, wie auf ChatGPT, damit die Datei überall gleich aussieht. Siehe [Markdown and Obsidian settings](../export-formats.md#markdown-and-obsidian-settings) (auf Englisch).

Du kannst ein ganzes Gespräch exportieren oder nur angehakte Nachrichten, aus gespeicherten Chats (`/c/…`) und aus geteilten Links (`/share/…`). Lange Gespräche dauern meist etwa eine Sekunde, auch wenn der Tab im Hintergrund ist. Die Einzelheiten jedes Formats stehen in [docs/export-formats.md](../export-formats.md) (Englisch).

### Intelligent-UI-Karten, auf zwei Arten gesichert

**Was ist Intelligent UI?** Immer mehr ChatGPT-Antworten enthalten statt reinem Text eine interaktive Karte: ein Budget, das du mit Schaltflächen und einem Regler anpasst, ein Diagramm mit Tabs, ein Quiz, eine Liste von Orten. Diese Karten sind kleine Programme, die ChatGPT in der Antwort ausführt. Beim Kopieren der Antwort gehen sie verloren, und der Datenexport von ChatGPT enthält nur ihre Rohdaten. Diese Erweiterung bewahrt jede Karte vollständig, auf zwei Arten:

<table>
  <tr>
    <td width="50%" valign="top">
      <b>HTML-Seite: die Karte funktioniert noch</b><br><br>
      <i>1. Wähle in ChatGPT HTML-Seite und klicke auf Exportieren.</i><br>
      <img src="../images/export-html.gif" alt="In ChatGPT: HTML-Seite im Menü neben der Export-Schaltfläche wählen, dann auf die Schaltfläche klicken"><br><br>
      <i>2. Öffne die exportierte <code>.html</code>-Datei offline in Chrome. Die Karte läuft wieder: Budget / Comfort / Luxury und der Tage-Regler ändern die Summen.</i><br>
      <img src="../images/html-card.gif" alt="Die exportierte HTML-Datei in Chrome geöffnet: Umschalten zwischen Budget, Comfort und Luxury und Verschieben des Tage-Reglers ändert die Summen">
    </td>
    <td width="50%" valign="top">
      <b>Markdown: ein Bild plus durchsuchbarer Text</b><br><br>
      <i>Das Kartenbild <code>assets/card-a2-1.jpg</code> aus dem Markdown-Paket. Es ist ein Standbild der Karte in ihrem Standardzustand: Darin lässt sich nichts anklicken.</i><br>
      <img src="../images/markdown-card.jpg" alt="Die Karte als Standbild für den Markdown-Export"><br><br>
      <i>In <code>conversation.md</code> folgt auf das Bild der Text der Karte in einem Hinweiskasten, damit du ihn durchsuchen und kopieren kannst:</i>
<pre lang="markdown">![Interaktive Karte](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **Text der Karte**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; Optionen: Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- Text, den eine Karte nur in einem anderen Zustand zeigt (ein anderer Tab, ein geöffneter Abschnitt), steht unter *Karteninhalt in anderen Zuständen*, damit nichts hinter einem Klick verborgen bleibt.
- Auf der HTML-Seite lassen sich Formulare in Karten abschicken, eingebettete Apps folgen den Bedienelementen der Karte, und die Abschnitte gestapelter Balken stehen nebeneinander wie in ChatGPT.

### Native ChatGPT-Demos

Manche ChatGPT-Antworten enthalten eine native Demo: eine fertige interaktive Visualisierung von OpenAI, etwa zum ohmschen Gesetz oder zum hookeschen Gesetz. Sie läuft nur in ChatGPT, deshalb behält der Export ein **Bild** davon, ihren **Namen** und einen **Link**.

**Bilder, zuerst ohne Scrollen im Chat**

<p align="center">
  <img src="../images/no-scroll.en.gif" width="640" alt="Links: Eine unsichtbare Kopie des Chats wird geladen und die Bilder werden dort aufgenommen, während dein Chat stillsteht. Rechts: der Ausweichweg, der deinen Chat scrollt und wieder zurückspringt">
</p>

- Native Demos, die schon auf dem Bildschirm sind, werden direkt aufgenommen. Für die übrigen lädt die Erweiterung eine unsichtbare Kopie desselben Chats in der Seite und nimmt die Bilder dort auf, sodass der Chat, den du liest, stillsteht.
- Was dabei fehlt, wird wie bisher durch Scrollen im Chat gefunden, und der Chat springt danach dorthin zurück, wo du warst.
- Bilder ohne Scrollen sind standardmäßig auf 8-mal in 10 Minuten begrenzt. Warum, und wie du das änderst, steht unter [Häufige Fragen](#häufige-fragen).

**Links, erst nach Rückfrage**

<p align="center">
  <img src="../images/ask-card.en.gif" width="640" alt="Die kleine Karte unten rechts: Links erstellen, Nicht erstellen oder 8 Sekunden warten, Auswahl merken und Überspringen">
</p>

| Link | Wer ihn öffnen kann | Was man sieht |
| --- | --- | --- |
| **Geteilt** | Jeder mit dem Link | Nur diese native Demo, nicht deinen Chat |
| **Im Chat** | Nur du: angemeldet in deinem ChatGPT, in Chrome mit dieser Erweiterung | Die native Demo in deinem eigenen Chat |
| **Keiner** | Kein Link | — |

- Standardmäßig fragt bei jedem Export eine kleine Karte, ob geteilte Links erstellt werden sollen. Antwortest du nicht innerhalb von 8 Sekunden, nachdem die Bilder gefunden sind, wird kein geteilter Link erstellt, und die nativen Demos verlinken stattdessen auf ihre Stelle in deinem Chat.
- Geteilte Links werden in deinem eigenen ChatGPT-Konto erstellt. Du kannst sie in ChatGPT unter Einstellungen → Datenkontrollen → Geteilte Links löschen.
- Dauert die Suche nach den Bildern länger als 2 Sekunden, kannst du auf **Überspringen** klicken. Ein Bild, das nicht aufgenommen werden kann, wird zu einem Platzhalter mit dem Namen der nativen Demo.

### Inkognitofenster

Export, das Symbolleisten-Fenster, die Einstellungen und **In Obsidian speichern** funktionieren auch in Inkognitofenstern. Schalte dafür zuerst **Im Inkognitomodus zulassen** in den Details der Erweiterung ein. Sobald alle Inkognitofenster geschlossen sind, muss der Obsidian-Ordner neu gewählt werden.

## So funktioniert es

```mermaid
flowchart LR
    A["ChatGPT-Tab<br/><small>deine angemeldete Sitzung</small>"] -->|liest das Gespräch wie die Seite| B["Erweiterung<br/><small>läuft in deinem Browser</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("Dein Computer")]
```

- Die Erweiterung holt das Gespräch von der ChatGPT-Website selbst, mit der Anmeldung, die dein Browser schon hat. Das Lesen des Chats scrollt die Seite nicht.
- Karten werden gezeichnet, indem ihr Programm in einer abgeschotteten Sandbox-Seite in der Erweiterung läuft, deshalb sieht das Bild aus wie bei ChatGPT.
- Native ChatGPT-Demos laufen nur auf der ChatGPT-Seite, deshalb werden ihre Bilder von dort kopiert, wie [oben](#native-chatgpt-demos) beschrieben.
- Nichts geht an einen Server von uns, denn es gibt keinen.

## Einstellungen

Öffne sie über das Zahnrad in der Seitenleiste, das Symbolleisten-Fenster oder die Optionsseite der Erweiterung. Das ⓘ neben einer Einstellung erklärt sie; viele öffnen außerdem eine Erklärungsseite mit Beispielen und kleinen Animationen, oben mit einem Inhaltsverzeichnis nach Gruppen. Sie sind nach Format gruppiert: zuerst Allgemein, dann je eine Gruppe für die HTML-Seite, Markdown und Obsidian.

<details>
<summary><b>Die Einstellungsseite ansehen</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="Die Einstellungsseite, nach Format gruppiert: Allgemein, HTML-Seite, Markdown, Obsidian, Bilder in Markdown und Obsidian, Native ChatGPT-Demos, Dateiname, Schaltflächen auf der Seite, Erweitert">
</details>

| Gruppe | Was darin ist |
| --- | --- |
| **Allgemein** | Standardformat; **Bei jedem Export Speicherort wählen** (statt Downloads); Seitenleiste nach dem Export schließen; Rollennamen; Sprache (wie der Browser oder eine von 10). |
| **HTML-Seite** | **Form der Seite**: eine Datei (Standard, leicht zu verschicken) oder eine ZIP mit Ordnern (besser bei vielen Bildern). Webbilder und erzeugte Bilder: ganz oder verkleinert; die Online-Kartenschaltfläche; lange Codeblöcke scrollen. [Mehr](../export-formats.md#html-page) |
| **Markdown** | Für den Text und das Paket. **Markdown-Stil**: Der GitHub-Stil (Standard) setzt Zusätze wie den Text einer Karte oder die übrigen Bilder einer Galerie in Hinweiskästen, die GitHub, Typora und Obsidian zeigen; Einfach sieht überall ordentlich aus. **Aufklappblöcke usw.**: HTML, das ChatGPT in eine Antwort schreibt, als Text (überall gleich) oder funktionierend; die HTML-Seite folgt dieser Einstellung auch. YAML-Eigenschaften (Titel, Quelle, Zeit, Modell) und Zeit der Nachrichten. |
| **Obsidian** | **Speichern in**: dein Notizordner (Standard) oder **Herunterladen** als ZIP zum Entpacken in deinen Vault. **Karten als HTML** (an): Karten als HTML, das deinem Design folgt, HTML in Antworten bleibt; aus: kein HTML in der Notiz, Karten als Bilder. Notizeigenschaften, Modellname und Zeit der Nachrichten, getrennt von Markdown. [Mehr](../export-formats.md#obsidian) |
| **Bilder in Markdown und Obsidian** | **Galerien**: nur die Bilder, die ChatGPT zuerst zeigt (Standard), der Rest in einem Kasten, oder alle in einem Bild. **Originale behalten** aus (Standard): große Bilder werden verkleinert, das ZIP wird kleiner. **Text der Karte**: die Wörter einer Karte unter ihrem Bild, zum Kopieren und Suchen. |
| **Native ChatGPT-Demos** | Jedes Mal fragen oder direkt exportieren; wie lange die Karte wartet; der Link (Geteilt / Im Chat / Keiner); **Bilder**: ein Screenshot oder ein Platzhalter, und wenn sich kein Bild aufnehmen lässt, ein Platzhalter oder nur der Name; Bilder ohne Scrollen unbegrenzt. Siehe [Native ChatGPT-Demos](#native-chatgpt-demos). |
| **Dateiname** | Titel, Titel und Datum, Datum und Titel oder ein eigenes Präfix; auf Wunsch die Version am Ende. |
| **Schaltflächen auf der Seite** | Die Schaltflächen auf der Seite (nach dem Chat-Titel, neben Teilen oder unten rechts) und das Tastenkürzel der Seitenleiste. |
| **Erweitert** | Datendateien zur Fehlersuche, die Komprimierung des HTML, rohes JSON exportieren und die Standardwerte wiederherstellen. |

## Datenschutz und Berechtigungen

Die Erweiterung schickt deine Gespräche nirgendwohin. Die vollständige Richtlinie steht in [PRIVACY.md](../../PRIVACY.md); kurz:

| Berechtigung | Wozu |
| --- | --- |
| `chatgpt.com`, `chat.openai.com` | Die Schaltflächen anzeigen, das Gespräch lesen, das du gerade ansiehst, und, nur wenn du es wählst, geteilte Links für native Demos erstellen. |
| `images.openai.com` | Bilder aus Suchergebnissen herunterladen, ohne Cookies. |
| `scripting` | Das Fenster in ChatGPT-Tabs einfügen, die beim Installieren oder Aktualisieren schon offen waren. |
| `downloads` | Die exportierte Datei speichern. |
| `storage` | Deine Einstellungen merken, nur auf deinem Computer. |

> [!TIP]
> Eine exportierte HTML-Seite verhält sich wie jede Webseite: Verweist der Chat selbst auf Bilder oder Apps im Web, lädt dein Browser sie beim Öffnen der Datei. Die Karte bleibt offline, bis du auf *Verschiebbare Karte online öffnen* klickst.

## Häufige Fragen

<details>
<summary><b>Das Tastenkürzel tut nichts oder öffnet das Symbolleisten-Fenster statt der Seitenleiste.</b></summary>

Chrome vergibt das vorgeschlagene <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> nur bei der ersten Installation und nicht, wenn eine andere Erweiterung diese Tasten schon nutzt. Öffne `chrome://extensions/shortcuts` und belege die Zeile **Export-Seitenleiste öffnen / schließen**. Die andere Zeile, die von Chrome selbst, öffnet das Symbolleisten-Fenster. In den Einstellungen der Erweiterung siehst du, welche Taste gerade belegt ist.
</details>

<details>
<summary><b>Eine HTML-Datei oder ZIP?</b></summary>

Beide sehen gleich aus und funktionieren gleich. Eine Datei ist am leichtesten zu verschicken, aber etwa ein Drittel größer als die Bilder darin. Bei vielen Bildern öffnet die ZIP schneller und du kannst die Originale herausnehmen. Hat ein Chat mehr als 10 Bilder und Dateien, schlägt die Erweiterung ZIP vor, einen Klick entfernt.
</details>

<details>
<summary><b>Teile einer Antwort sind auf der HTML-Seite durch einen „Removed“-Kasten ersetzt.</b></summary>

Wenn das HTML, das ChatGPT schreibt, erhalten bleibt, wird alles entfernt, was Code ausführen könnte (eingebettete Seiten, Player, Formulare, Skript-Links), bevor es in deine Datei kommt. Der Kasten sagt, was entfernt wurde, und verlinkt [docs/html-filter.md](../html-filter.md) (Englisch), wo jeder Fall erklärt ist.
</details>

<details>
<summary><b>Werden auch die anderen Antworten exportiert, die ich neu erzeugt habe?</b></summary>

Noch nicht: nur die Antwort, die gerade auf der Seite steht. Karten werden in ihrem Standardzustand exportiert, weil ChatGPT nicht speichert, was du angeklickt hast; die anderen Zustände stehen als Text dabei.
</details>

<details>
<summary><b>In meiner Markdown-App fehlen die Bilder.</b></summary>

Lass `conversation.md` neben seinem Ordner `assets/`; die Bilder sind relativ verlinkt. Nimm **Markdown-Paket (.zip)**, um die Bilder zu bekommen; **Markdown nur Text** schreibt nur das Markdown.
</details>

<details>
<summary><b>Funktioniert es mit geteilten Links und dem kostenlosen Tarif?</b></summary>

Ja. Gespeicherte Chats und geteilte Links, in jedem Tarif. Für deine eigenen Chats musst du angemeldet sein; geteilte Links gehen auch ohne Anmeldung, solange ChatGPT sie anzeigt.
</details>

<details>
<summary><b>Warum werden die Bilder der nativen Demos mal ohne Scrollen gefunden und mal durch Scrollen im Chat?</b></summary>

Bilder nativer ChatGPT-Demos, die nicht auf dem Bildschirm sind, werden zuerst aus einer unsichtbaren Kopie desselben Chats kopiert, die in der Seite geladen wird; dein Chat bewegt sich dabei nicht. Für ChatGPT sieht das so aus, als würde dein Browser diesen Chat ein weiteres Mal öffnen. Die Erweiterung macht das standardmäßig höchstens 8-mal in 10 Minuten, über alle Tabs gezählt (exportieren ein normales und ein Inkognito-Fenster gleichzeitig, kann es mehr werden); danach sucht sie die Bilder wieder wie früher durch Scrollen im Chat, was langsamer ist und den Tab im Vordergrund braucht. Der Export ist in beiden Fällen derselbe.

Diese Grenze ist eine Vorsichtsmaßnahme der Erweiterung, kein Kontingent von OpenAI. Es gibt keinen Beleg dafür, dass viele schnell geöffnete Chats dazu führen, dass ein Konto gebremst, eingeschränkt oder gesperrt wird, und keinen Beleg dafür, dass es nicht so ist. Die beiden Zahlen stehen in `extension/settings.js` (`FRAME_LIMIT`, `FRAME_WINDOW`). Wer sie in der eigenen Kopie erhöht, tut das auf eigenes Risiko. Die Grenze lässt sich auch in den Einstellungen abschalten („Bilder ohne Scrollen unbegrenzt“, standardmäßig aus). Die Einstellungen bitten dich vor dem Einschalten um eine Bestätigung, und das Risiko trägst du ebenso selbst.
</details>

<details>
<summary><b>Manche nativen Demos haben kein Bild, nur ihren Namen.</b></summary>

Lass den ChatGPT-Tab während des Exports im Vordergrund. In einem Hintergrund-Tab können nur die nativen Demos aufgenommen werden, die schon auf der Seite gezeichnet sind. Eine native Demo, die sich trotzdem nicht aufnehmen lässt oder die du übersprungen hast, bekommt einen Platzhalter mit ihrem Namen, oder nur ihren Namen, wenn du **Ohne Bild** auf *Nur Name* gestellt hast.
</details>

<details>
<summary><b>Wird irgendetwas an OpenAI oder an dich geschickt?</b></summary>

Die Erweiterung spricht nur mit der ChatGPT-Website, um das Gespräch zu lesen, das du exportieren willst, so wie die Seite selbst, und um geteilte Links für native Demos zu erstellen, wenn du das wählst. An den Entwickler geht nichts. Der Link *Problem melden* öffnet ein Google-Formular, in dem Version, Sprache, Chrome und System schon eingetragen sind (Google erhält sie beim Öffnen); der Entwickler erhält, was du schreibst, nur wenn du es abschickst, und wenn du bei Google angemeldet bist, kann Google vorher einen Entwurf speichern.
</details>

## Dokumentation

- [Die Exportformate im Detail](../export-formats.md) (Englisch): was jedes Format enthält, der Aufbau der ZIP, wie Karten, Landkarten, eingebettete Apps und PDF-Seiten behandelt werden.
- [Was der HTML-Export entfernt, und warum](../html-filter.md) (Englisch)
- [Datenschutzerklärung](../../PRIVACY.md) (Englisch und Chinesisch)
- [Entwicklungsleitfaden](../DEVELOPMENT.md) (Englisch): Bauen, Tests und Prüfungen, wie die Screenshots oben entstehen.
- [Versionshinweise](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [Hinweise zu Drittanbietern](../../extension/THIRD_PARTY_NOTICES.md)

## Feedback und Mitwirken

- Etwas kaputt oder verbesserungswürdig? Nutze **Problem melden** unten im Symbolleisten-Fenster. Es öffnet ein [kurzes Formular](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform), in dem Version und Browser schon eingetragen sind.
- Lieber GitHub? [Eröffne ein Issue](https://github.com/letheli710/chat-intelligent-ui-exporter/issues). Bitte hänge keine echten Gespräche, HAR-Dateien oder Cookies an.
- Pull Requests sind willkommen; fang mit dem [Entwicklungsleitfaden](../DEVELOPMENT.md) an.

## Danksagung

**Mitwirkende.** Danke an [@cancel-cloud](https://github.com/cancel-cloud) für das Melden und Beheben der gestapelten Balken in Karten ([#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15), [#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)) und an alle, die ein Problem gemeldet oder eine Lösung ausprobiert haben.

**Open Source.** Gebaut mit [marked](https://github.com/markedjs/marked) (Markdown zu HTML), [JSZip](https://stuk.github.io/jszip/) (Archive) und [Lucide](https://lucide.dev) (Kartensymbole). Die Länge der Code-Zäune und das Auslesen von KaTeX-Annotationen sind an [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter) angelehnt. Die Lizenzen liegen in [extension/licenses](../../extension/licenses).

## Lizenz

[MIT](../../LICENSE). Dieses Projekt steht in keiner Verbindung zu OpenAI und wird von OpenAI weder unterstützt noch gesponsert. ChatGPT ist eine Marke von OpenAI.
