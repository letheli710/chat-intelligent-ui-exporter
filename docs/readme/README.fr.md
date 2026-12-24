<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  Enregistrez vos conversations ChatGPT, avec leurs cartes interactives <b>Intelligent UI</b>,<br>
  en Markdown, HTML, PDF ou directement dans Obsidian. Tout se passe sur votre ordinateur.
</p>

<p align="center">
  <img alt="Version" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 langues" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="Les données restent chez vous" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="Licence MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <a href="README.pt-BR.md">Português</a> ·
  <b>Français</b> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#installation">Installation</a> ·
  <a href="#prise-en-main">Prise en main</a> ·
  <a href="#fonctionnalités">Fonctionnalités</a> ·
  <a href="#réglages">Réglages</a> ·
  <a href="#questions-fréquentes">Questions fréquentes</a> ·
  <a href="../../PRIVACY.md">Confidentialité</a> ·
  <a href="#vos-retours-et-contributions">Vos retours</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="Le panneau latéral d’export ouvert à côté d’une conversation ChatGPT, tous les messages cochés et Page HTML choisi comme format">
</p>

> Les animations et les captures montrent l’interface en anglais ; l’extension suit la langue de votre navigateur.

> [!NOTE]
> **Nouveautés de la 1.6.0** · [Notes de version](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **Un Markdown adapté à l’endroit où vous lisez.** *Style de Markdown* : le style GitHub (par défaut) met les compléments, comme le texte d’une carte, dans des encadrés ; Basique s’affiche proprement partout. Les notes enregistrées dans Obsidian replient les compléments, montrent les images à peu près à la taille de ChatGPT et, avec *Cartes en HTML*, écrivent les cartes en HTML qui suit votre thème. Galeries, originaux et texte de la carte se règlent une fois, dans *Images Markdown et Obsidian*.
> - **Les diagrammes Mermaid dans une carte** sont désormais placés sous l’image de la carte dans le Markdown, là où Obsidian et GitHub les dessinent, au lieu d’être cachés dans le texte replié ([#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)).
> - **Des boutons plus petits, en bas à droite** : deux icônes rondes à côté de la zone de saisie ou, sans place à cet endroit (panneau latéral de Work ouvert, par exemple), juste au-dessus. *Position des boutons*, dans les paramètres, les met dans la barre du haut de ChatGPT, après le titre du chat ou à côté de Partager. Ils ne recouvrent plus une image ouverte en grand, et rien ne s’affiche avant que le chat soit chargé.

## Pourquoi cette extension

Les réponses de ChatGPT ne sont plus seulement du texte. Elles contiennent des tableaux, des formules, des images générées, des fichiers de l’interpréteur de code et, de plus en plus, des **cartes interactives** (Intelligent UI) avec onglets, curseurs et boutons. Le copier-coller en perd l’essentiel, et l’export de données de ChatGPT vous donne du JSON brut.

Cette extension lit la conversation comme le fait la page ChatGPT, puis l’enregistre en entier :

<table>
  <tr>
    <td width="33%" valign="top">
      <b>Rien ne se perd</b><br><br>
      Le texte reste modifiable, les images et fichiers d’origine sont téléchargés, et chaque carte est gardée en image <i>et</i> en texte, donc consultable par recherche.
    </td>
    <td width="33%" valign="top">
      <b>Les cartes fonctionnent encore</b><br><br>
      Dans l’export HTML, elles se relancent : changez d’onglet, déplacez les curseurs, les chiffres suivent.
    </td>
    <td width="33%" valign="top">
      <b>Confidentielle par conception</b><br><br>
      Pas de serveur, pas de compte, pas de statistiques, pas d’appel à une IA. Voir <a href="../../PRIVACY.md">PRIVACY.md</a> (en anglais et en chinois).
    </td>
  </tr>
</table>

## Installation

**[Ajoutez-la depuis le Chrome Web Store](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)**, puis ouvrez une conversation sur [chatgpt.com](https://chatgpt.com). Deux boutons ronds apparaissent en bas à droite, à côté de la zone de saisie.

La version du store est mise à jour après l’examen de Google ; elle peut donc avoir quelques jours de retard sur la dernière version publiée ici.

<details>
<summary><b>Installer plutôt depuis GitHub</b></summary>
<br>

1. Téléchargez `chat-intelligent-ui-exporter-<version>.zip` depuis la [dernière version](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest) et décompressez-le. (Ou téléchargez ce dépôt et utilisez son dossier `extension`.)
2. Ouvrez `chrome://extensions` et activez le **Mode développeur** (en haut à droite).
3. Cliquez sur **Charger l’extension non empaquetée** et choisissez le dossier décompressé.

</details>

**Navigateurs.** Conçue pour **Google Chrome** et testée dans Chrome. **Microsoft Edge**, **Brave**, **Opera** et **Vivaldi** reposent sur Chromium et prennent en charge les extensions Manifest V3 : elle devrait donc y fonctionner aussi, mais ils ne sont pas testés. Firefox et Safari ne sont pas pris en charge.

## Prise en main

Ouvrez une conversation sur [chatgpt.com](https://chatgpt.com). Deux boutons ronds apparaissent en bas à droite, à côté de la zone de saisie : **Sélectionner** (l’icône de liste) et le bouton d’export, dont l’icône indique le format actuel (survolez-le pour lire le nom). La petite flèche du bouton d’export change le format. *Position des boutons*, dans les paramètres, les place dans la barre du haut de ChatGPT, après le titre du chat ou à côté de Partager.

<p align="center">
  <img src="../images/buttons.png" width="680" alt="Les deux boutons ronds à côté de la zone de saisie de ChatGPT : Sélectionner, et le bouton d’export avec une petite flèche pour son menu">
</p>

### Exporter toute la conversation

1. **Choisissez d’abord le format.** Cliquez sur la flèche à côté du bouton d’export et choisissez Markdown texte seul, Paquet Markdown, Page HTML, PDF ou Obsidian. Le choix est mémorisé, et le bouton l’affiche.
2. **Cliquez sur le bouton d’export.** La conversation est exportée aussitôt dans ce format : tous les messages, sauf si vous n’en avez coché que certains (voir plus bas). Si vous n’avez jamais choisi de format, c’est le Paquet Markdown (`.zip`).

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="Clic sur la flèche à côté du bouton d’export, choix de Page HTML, puis clic sur le bouton, qui affiche maintenant l’icône HTML ; un message indique que le HTML a été exporté">
</p>

### Exporter seulement certains messages

1. Cliquez sur **Sélectionner** (ou appuyez sur <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>). Le panneau latéral s’ouvre avec tous les messages cochés.
2. Décochez ce que vous ne voulez pas. Les boutons en haut cochent tous les messages, seulement vos questions ou seulement les réponses.
3. Cliquez sur **Exporter** en bas du panneau latéral. Le menu des formats s’y trouve aussi.

Avec les boutons dans la barre du haut de ChatGPT, on peut aussi choisir vite sans le panneau latéral : la flèche à côté de **Sélectionner** propose *Tous les messages*, *Questions seules* et *Réponses seules*. Cliquez ensuite sur le bouton d’export.

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="Clic sur Sélectionner, deux messages décochés dans le panneau latéral, puis clic sur Exporter en bas du panneau">
</p>

### Depuis la barre d’outils

<img src="../images/popup.png" width="300" align="right" alt="Le panneau de la barre d’outils : la conversation en cours, son format d’export et le bouton Exporter en HTML, avec les réglages en dessous">

Cliquez sur l’icône de l’extension dans la barre d’outils de Chrome. Le panneau affiche la conversation en cours, son format et un bouton **Exporter**, ainsi que **Choisir…**, qui ouvre le panneau latéral. Les réglages se trouvent en dessous.

<br clear="right">

### Où va le fichier

- Les fichiers vont dans votre dossier **Téléchargements**. Pour choisir un dossier à chaque fois, activez **Choisir l’emplacement à chaque export** (dans *Réglages → Général*).
- **Obsidian :** choisissez *Obsidian* dans le menu des formats. La première fois, une page s’ouvre pour choisir votre dossier de notes (Chrome demande l’autorisation une fois). Ensuite, **Enregistrer** écrit la note dans ce dossier et **Ouvrir** l’ouvre dans Obsidian. Pour changer de dossier : *Paramètres → Obsidian → Dossier de notes*. Pour recevoir un ZIP, réglez *Réglages → Obsidian → Enregistrer dans* sur **Télécharger**.

## Fonctionnalités

### Formats d’export

| Format | Fichier | Idéal pour |
| --- | --- | --- |
| **Markdown texte seul** | `.md` | Applis de notes, copies rapides. Du Markdown avec tableaux, code, formules et liens vers les sources. |
| **Paquet Markdown** | `.zip` | Tout garder : le Markdown plus les images d’origine, les images des cartes, les fichiers joints et générés. |
| **Page HTML** | `.html` (ou `.html.zip`) | Lire et partager. Ressemble à ChatGPT, et les cartes sont interactives. |
| **PDF (impression)** | via la boîte de dialogue d’impression | Imprimer et rendre. Du vrai texte, sélectionnable et consultable, mis en page en A4. |
| **Obsidian** | une note, avec `assets/` et `files/`, dans votre coffre | Garder ses conversations dans Obsidian. Même contenu que le Paquet Markdown, enregistré directement dans le dossier de notes choisi. Ou téléchargée en ZIP. |

**À quoi ressemble la note Obsidian.** C’est du Markdown qu’Obsidian lit directement : des propriétés en haut (titre, source, heure et modèle), les cartes qui ne font qu’afficher quelque chose en HTML qui suit votre thème, celles qui ont des boutons ou des curseurs en image suivie de leur texte dans un callout replié (`> [!note]-`), et les images à côté de la note dans `assets/`. Le HTML que ChatGPT écrit dans une réponse, comme un bloc `<details>` ou un petit dessin `<svg>`, reste fonctionnel par défaut : le bloc s’ouvre et se ferme, le dessin s’affiche. Avec *Cartes en HTML* désactivé, la note ne contient aucun HTML et toutes les cartes sont des images. Obsidian a son propre groupe dans les réglages pour cela et pour les propriétés, à part de celui du Markdown, où ce même HTML est affiché en texte par défaut, comme sur ChatGPT, si bien que le fichier se lit de la même façon partout. Voir [Markdown and Obsidian settings](../export-formats.md#markdown-and-obsidian-settings) (en anglais).

Vous pouvez exporter toute la conversation ou seulement les messages cochés, depuis les conversations enregistrées (`/c/…`) comme depuis les liens partagés (`/share/…`). Les longues conversations prennent en général environ une seconde, même quand l’onglet est en arrière-plan. Le détail de chaque format se trouve dans [docs/export-formats.md](../export-formats.md) (en anglais).

### Les cartes Intelligent UI, gardées de deux façons

**Qu’est-ce qu’Intelligent UI ?** De plus en plus de réponses de ChatGPT contiennent une carte interactive au lieu de simple texte : un budget qu’on ajuste avec des boutons et un curseur, un graphique à onglets, un quiz, une liste de lieux. Ces cartes sont de petits programmes que ChatGPT exécute dans la réponse. Copier la réponse les perd, et l’export de données de ChatGPT n’en contient que les données brutes. Cette extension garde chaque carte en entier, de deux façons :

<table>
  <tr>
    <td width="50%" valign="top">
      <b>Page HTML : la carte fonctionne toujours</b><br><br>
      <i>1. Dans ChatGPT, choisissez Page HTML et cliquez sur Exporter.</i><br>
      <img src="../images/export-html.gif" alt="Dans ChatGPT : choix de Page HTML dans le menu à côté du bouton d’export, puis clic sur le bouton"><br><br>
      <i>2. Ouvrez le fichier <code>.html</code> exporté dans Chrome, hors ligne. La carte fonctionne de nouveau : Budget / Comfort / Luxury et le curseur des jours changent les totaux.</i><br>
      <img src="../images/html-card.gif" alt="Le fichier HTML exporté ouvert dans Chrome : passer de Budget à Comfort ou Luxury et déplacer le curseur des jours change les totaux">
    </td>
    <td width="50%" valign="top">
      <b>Markdown : une image et du texte consultable</b><br><br>
      <i>L’image de la carte <code>assets/card-a2-1.jpg</code>, tirée du Paquet Markdown. C’est une image fixe de l’état par défaut de la carte : rien n’y est cliquable.</i><br>
      <img src="../images/markdown-card.jpg" alt="La carte dessinée en image fixe pour l’export Markdown"><br><br>
      <i>Dans <code>conversation.md</code>, l’image est suivie du texte de la carte dans un encadré de note, pour pouvoir le chercher et le copier :</i>
<pre lang="markdown">![Carte interactive](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **Texte de la carte**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; Options : Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- Le texte qu’une carte n’affiche que dans un autre état (un autre onglet, une section ouverte) est repris sous *Contenu de la carte dans d’autres états* : rien ne reste caché derrière un clic.
- Dans la page HTML, les formulaires des cartes peuvent être envoyés, les applis intégrées suivent les commandes de la carte, et les segments des barres empilées se placent côte à côte, comme dans ChatGPT.

### Démos natives de ChatGPT

Certaines réponses de ChatGPT contiennent une démo native : une visualisation interactive toute prête d’OpenAI, par exemple sur la loi d’Ohm ou la loi de Hooke. Elle ne fonctionne que dans ChatGPT ; l’export en garde donc une **image**, son **nom** et un **lien**.

**Les images, d’abord sans faire défiler votre conversation**

<p align="center">
  <img src="../images/no-scroll.en.gif" width="640" alt="À gauche : une copie invisible de la conversation est chargée et les images y sont prises pendant que votre conversation reste immobile. À droite : la solution de repli, qui fait défiler votre conversation puis y revient">
</p>

- Les démos natives déjà à l’écran sont prises directement. Pour les autres, l’extension charge une copie invisible de la même conversation dans la page et y prend les images : la conversation que vous lisez ne bouge pas.
- Ce qui manque encore est trouvé en faisant défiler la conversation, comme avant, puis la conversation revient là où vous étiez.
- Les images sans défilement sont limitées par défaut à 8 fois en 10 minutes. Voir les [Questions fréquentes](#questions-fréquentes) pour savoir pourquoi et comment le changer.

**Les liens, après vous avoir demandé**

<p align="center">
  <img src="../images/ask-card.en.gif" width="640" alt="La petite carte en bas à droite : Créer les liens, Ne pas créer ou attendre 8 secondes, Retenir mon choix, et Passer">
</p>

| Lien | Qui peut l’ouvrir | Ce qu’on y voit |
| --- | --- | --- |
| **Partagé** | Toute personne qui a le lien | Seulement cette démo native, pas votre conversation |
| **Dans le chat** | Vous seul : connecté à votre ChatGPT, dans Chrome avec cette extension | La démo native dans votre propre conversation |
| **Aucun** | Pas de lien | — |

- Par défaut, une petite carte demande à chaque export s’il faut créer des liens partagés. Si vous ne répondez pas dans les 8 secondes après que les images ont été trouvées, aucun lien partagé n’est créé et les démos natives renvoient plutôt à leur place dans votre conversation.
- Les liens partagés sont créés dans votre propre compte ChatGPT. Vous pouvez les supprimer dans ChatGPT, sous Paramètres → Contrôles des données → Liens partagés.
- Si la recherche des images prend plus de 2 secondes, vous pouvez cliquer sur **Passer**. Une image qui ne peut pas être prise devient une image de remplacement portant le nom de la démo native.

### Fenêtres de navigation privée

L’export, le panneau de la barre d’outils, les réglages et **Enregistrer dans Obsidian** fonctionnent aussi dans les fenêtres de navigation privée. Activez d’abord **Autoriser en navigation privée** dans les détails de l’extension. Une fois toutes les fenêtres de navigation privée fermées, le dossier Obsidian doit être choisi de nouveau.

## Comment ça marche

```mermaid
flowchart LR
    A["Onglet ChatGPT<br/><small>votre session connectée</small>"] -->|lit la conversation, comme la page| B["Extension<br/><small>dans votre navigateur</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("Votre ordinateur")]
```

- L’extension demande la conversation au site de ChatGPT lui-même, avec la connexion que votre navigateur a déjà. Lire la conversation ne fait pas défiler la page.
- Les cartes sont dessinées en exécutant leur programme dans une page isolée (bac à sable) au sein de l’extension : l’image correspond à ce qu’affiche ChatGPT.
- Les démos natives de ChatGPT ne fonctionnent que sur la page ChatGPT ; leurs images sont donc copiées depuis cette page, comme décrit [plus haut](#démos-natives-de-chatgpt).
- Rien ne part vers un serveur à nous : il n’y en a pas.

## Réglages

Ouvrez-les depuis la roue dentée du panneau latéral, le panneau de la barre d’outils ou la page d’options de l’extension. Le ⓘ à côté d’un réglage l’explique ; beaucoup ouvrent aussi une page d’explication avec des exemples et de petites animations, et un sommaire par groupe en haut. Ils sont groupés par format : d’abord Général, puis un groupe pour la page HTML, un pour le Markdown et un pour Obsidian.

<details>
<summary><b>Voir la page des réglages</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="La page de réglages, groupée par format : Général, Page HTML, Markdown, Obsidian, Images Markdown et Obsidian, Démos natives de ChatGPT, Nom du fichier, Boutons sur la page, Avancé">
</details>

| Groupe | Ce qu’il contient |
| --- | --- |
| **Général** | Format par défaut ; **Choisir l’emplacement à chaque export** (au lieu de Téléchargements) ; fermer le panneau latéral après l’export ; noms des rôles ; langue (celle du navigateur ou l’une des 10). |
| **Page HTML** | **Forme de la page** : un fichier (par défaut, facile à envoyer) ou un ZIP avec dossiers (mieux avec beaucoup d’images). Images web et générées : entières ou réduites ; le bouton de carte en ligne ; longs blocs de code défilants. [Plus](../export-formats.md#html-page) |
| **Markdown** | Pour le texte et le paquet. **Style de Markdown** : le style GitHub (par défaut) met les compléments, comme le texte d’une carte ou le reste d’une galerie, dans des encadrés que GitHub, Typora et Obsidian affichent ; Basique s’affiche proprement partout. **Blocs repliables, etc.** : le HTML que ChatGPT écrit dans une réponse, en texte (identique partout) ou fonctionnel ; la page HTML suit aussi ce réglage. Propriétés YAML (titre, source, heure, modèle) et heure des messages. |
| **Obsidian** | **Enregistrer dans** : votre dossier de notes (par défaut), ou **Télécharger** un ZIP à décompresser dans votre coffre. **Cartes en HTML** (activé) : cartes en HTML qui suivent votre thème, le HTML des réponses est gardé ; désactivé, pas de HTML dans la note, cartes en images. Propriétés de la note, nom du modèle et heure des messages, à part de ceux du Markdown. [Plus](../export-formats.md#obsidian) |
| **Images Markdown et Obsidian** | **Galeries** : seulement les images que ChatGPT montre d’abord (par défaut), le reste dans un encadré, ou toutes en une image. **Garder les originaux** désactivé (par défaut) : les grandes images sont réduites, le ZIP est plus petit. **Texte de la carte** : les mots d’une carte sous son image, pour copier et chercher. |
| **Démos natives de ChatGPT** | Demander à chaque fois ou exporter directement ; combien de temps la carte attend ; le lien (Partagé / Dans le chat / Aucun) ; **Images** : une capture ou une image de remplacement, et quand aucune image ne peut être prise, une image de remplacement ou le nom seul ; images sans défilement, sans limite. Voir [Démos natives de ChatGPT](#démos-natives-de-chatgpt). |
| **Nom du fichier** | Titre, titre et date, date et titre, ou un préfixe à vous ; la version à la fin si vous voulez. |
| **Boutons sur la page** | Les boutons sur la page (après le titre du chat, à côté de Partager ou en bas à droite) et le raccourci du panneau latéral. |
| **Avancé** | Fichiers de données pour examiner un problème, compression du HTML, export du JSON brut et retour aux réglages par défaut. |

## Confidentialité et autorisations

L’extension n’envoie jamais vos conversations nulle part. La politique complète est dans [PRIVACY.md](../../PRIVACY.md) ; en bref :

| Autorisation | Pourquoi |
| --- | --- |
| `chatgpt.com`, `chat.openai.com` | Afficher les boutons, lire la conversation que vous regardez et, seulement si vous le choisissez, créer des liens partagés pour les démos natives. |
| `images.openai.com` | Télécharger les images des résultats de recherche, sans cookies. |
| `scripting` | Ajouter le panneau aux onglets ChatGPT déjà ouverts lors de l’installation ou de la mise à jour. |
| `downloads` | Enregistrer le fichier exporté. |
| `storage` | Mémoriser vos réglages, uniquement sur votre ordinateur. |

> [!TIP]
> Une page HTML exportée se comporte comme n’importe quelle page web : si la conversation elle-même renvoie à des images ou à des applis en ligne, votre navigateur les charge à l’ouverture du fichier. La carte reste hors ligne tant que vous ne cliquez pas sur *Ouvrir la carte déplaçable en ligne*.

## Questions fréquentes

<details>
<summary><b>Le raccourci clavier ne fait rien, ou ouvre le panneau de la barre d’outils au lieu du panneau latéral.</b></summary>

Chrome n’attribue le raccourci suggéré <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> qu’à la première installation, et pas si une autre extension utilise déjà ces touches. Ouvrez `chrome://extensions/shortcuts` et réglez la ligne **Ouvrir / fermer le panneau latéral d’export**. L’autre ligne, celle de Chrome, ouvre le panneau de la barre d’outils. Les réglages de l’extension indiquent la touche actuellement attribuée.
</details>

<details>
<summary><b>Un fichier HTML ou un ZIP ?</b></summary>

Les deux s’affichent et fonctionnent de la même façon. Un fichier est le plus simple à envoyer, mais pèse environ un tiers de plus que ses images. Avec beaucoup d’images, le ZIP s’ouvre plus vite et vous laisse récupérer les originaux. Quand une conversation contient plus de 10 images et fichiers, l’extension vous propose le ZIP, en un clic.
</details>

<details>
<summary><b>Certaines parties d’une réponse sont remplacées par un cadre « Removed » dans la page HTML.</b></summary>

Quand le HTML écrit par ChatGPT est conservé, tout ce qui pourrait exécuter du code (pages intégrées, lecteurs, formulaires, liens de script) est retiré avant d’entrer dans votre fichier. Le cadre indique ce qui a été retiré et renvoie à [docs/html-filter.md](../html-filter.md) (en anglais), qui explique chaque cas.
</details>

<details>
<summary><b>Les autres réponses que j’ai régénérées sont-elles exportées ?</b></summary>

Pas encore : seule la réponse affichée sur la page l’est. Les cartes sont exportées dans leur état par défaut, car ChatGPT n’enregistre pas ce que vous avez cliqué ; les autres états sont listés en texte.
</details>

<details>
<summary><b>Les images manquent dans mon appli Markdown.</b></summary>

Gardez `conversation.md` à côté de son dossier `assets/` ; les images sont liées en chemins relatifs. Utilisez **Paquet Markdown (.zip)** pour avoir les images ; **Markdown texte seul** n’écrit que le Markdown.
</details>

<details>
<summary><b>Est-ce que ça marche avec les liens partagés et l’offre gratuite ?</b></summary>

Oui. Conversations enregistrées et liens partagés, quelle que soit l’offre. Vos propres conversations demandent d’être connecté ; les liens partagés fonctionnent sans connexion tant que ChatGPT les affiche.
</details>

<details>
<summary><b>Pourquoi les images des démos natives sont-elles parfois trouvées sans défilement, et parfois en faisant défiler la conversation ?</b></summary>

Les images des démos natives de ChatGPT qui ne sont pas à l’écran sont d’abord copiées depuis une copie invisible de la même conversation, chargée dans la page ; votre conversation ne bouge pas. Pour ChatGPT, c’est comme si votre navigateur ouvrait cette conversation une fois de plus. L’extension le fait par défaut au plus 8 fois en 10 minutes, tous onglets confondus (une fenêtre normale et une fenêtre de navigation privée qui exportent en même temps peuvent dépasser) ; ensuite elle cherche les images comme avant, en faisant défiler la conversation, ce qui est plus lent et demande que l’onglet soit au premier plan. L’export est le même dans les deux cas.

Cette limite est une précaution de l’extension, pas un quota d’OpenAI. Rien ne prouve qu’ouvrir beaucoup de conversations en peu de temps fasse ralentir, limiter ou fermer un compte, et rien ne prouve le contraire. Les deux nombres sont dans `extension/settings.js` (`FRAME_LIMIT`, `FRAME_WINDOW`). Si vous les augmentez dans votre propre copie, c’est à vos risques. La limite peut aussi être supprimée dans les réglages (« Images sans défilement, sans limite », désactivé par défaut). Les réglages vous demandent de confirmer avant de l’activer, et le risque reste le vôtre.
</details>

<details>
<summary><b>Certaines démos natives n’ont pas d’image, seulement leur nom.</b></summary>

Gardez l’onglet ChatGPT au premier plan pendant l’export. Dans un onglet en arrière-plan, seules les démos natives déjà dessinées sur la page peuvent être prises. Une démo native qui ne peut toujours pas être prise, ou que vous avez passée, reçoit une image de remplacement portant son nom, ou seulement son nom si vous avez réglé **Sans image** sur *Nom seul*.
</details>

<details>
<summary><b>Quelque chose est-il envoyé à OpenAI ou à vous ?</b></summary>

L’extension ne parle qu’au site de ChatGPT, pour lire la conversation que vous avez demandé d’exporter, comme le fait la page elle-même, et pour créer des liens partagés pour les démos natives quand vous le choisissez. Rien n’est envoyé au développeur. Le lien *Signaler un problème* ouvre un formulaire Google où votre version, votre langue, Chrome et votre système sont déjà remplis (Google les reçoit à l’ouverture) ; le développeur ne reçoit ce que vous écrivez que si vous le soumettez, et si vous êtes connecté à Google, Google peut enregistrer un brouillon avant.
</details>

## Documentation

- [Les formats d’export en détail](../export-formats.md) (en anglais) : contenu de chaque format, structure du ZIP, traitement des cartes, cartes géographiques, applis intégrées et pages PDF.
- [Ce que l’export HTML retire, et pourquoi](../html-filter.md) (en anglais)
- [Politique de confidentialité](../../PRIVACY.md) (en anglais et en chinois)
- [Guide de développement](../DEVELOPMENT.md) (en anglais) : compilation, tests et vérifications, fabrication des captures ci-dessus.
- [Notes de version](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [Mentions tierces](../../extension/THIRD_PARTY_NOTICES.md)

## Vos retours et contributions

- Un problème ou une idée ? Utilisez **Signaler un problème** en bas du panneau de la barre d’outils. Il ouvre un [court formulaire](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform) avec votre version et votre navigateur déjà remplis.
- Vous préférez GitHub ? [Ouvrez une issue](https://github.com/letheli710/chat-intelligent-ui-exporter/issues). Merci de ne pas joindre de vraies conversations, de fichiers HAR ni de cookies.
- Les pull requests sont les bienvenues ; commencez par le [guide de développement](../DEVELOPMENT.md).

## Remerciements

**Contributeurs.** Merci à [@cancel-cloud](https://github.com/cancel-cloud) d’avoir signalé et corrigé les barres empilées dans les cartes ([#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15), [#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)), et à toutes les personnes qui ont signalé un problème ou essayé une correction.

**Open source.** Construite avec [marked](https://github.com/markedjs/marked) (Markdown vers HTML), [JSZip](https://stuk.github.io/jszip/) (archives) et [Lucide](https://lucide.dev) (icônes des cartes). Le calcul des clôtures de code et l’extraction des annotations KaTeX s’inspirent de [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter). Les licences se trouvent dans [extension/licenses](../../extension/licenses).

## Licence

[MIT](../../LICENSE). Ce projet n’est ni affilié à OpenAI, ni approuvé ou parrainé par OpenAI. ChatGPT est une marque d’OpenAI.
