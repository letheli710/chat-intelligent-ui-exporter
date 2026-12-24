<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  Salve conversas do ChatGPT, com os cards interativos de <b>Intelligent UI</b>,<br>
  como Markdown, HTML, PDF ou direto no Obsidian. Tudo acontece no seu computador.
</p>

<p align="center">
  <img alt="Versão" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 idiomas" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="Os dados ficam no seu computador" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="Licença MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <a href="README.es.md">Español</a> ·
  <b>Português</b> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#instalação">Instalação</a> ·
  <a href="#primeiros-passos">Primeiros passos</a> ·
  <a href="#recursos">Recursos</a> ·
  <a href="#ajustes">Ajustes</a> ·
  <a href="#perguntas-frequentes">Perguntas frequentes</a> ·
  <a href="../../PRIVACY.md">Privacidade</a> ·
  <a href="#feedback-e-contribuições">Feedback</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="A barra lateral de exportação aberta ao lado de uma conversa do ChatGPT, com todas as mensagens marcadas e Página HTML como formato">
</p>

> As animações e capturas mostram a interface em inglês; a extensão segue o idioma do seu navegador.

> [!NOTE]
> **Novidades da 1.6.0** · [Notas da versão](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **Markdown de acordo com onde você lê.** *Estilo de Markdown*: o estilo GitHub (padrão) põe os extras, como o texto de um cartão, em caixas de nota; Básico aparece bem em qualquer lugar. Notas salvas no Obsidian recolhem os extras, deixam as imagens com tamanho parecido ao do ChatGPT e, com *Cartões em HTML*, escrevem os cartões em HTML que segue seu tema. Galerias, originais e texto do cartão são escolhidos uma vez, em *Imagens do Markdown e do Obsidian*.
> - **Diagramas Mermaid dentro de um cartão** agora ficam no Markdown abaixo da imagem do cartão, onde o Obsidian e o GitHub os desenham, em vez de escondidos no texto recolhido ([#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)).
> - **Botões menores no canto inferior direito**: dois ícones redondos ao lado da caixa de texto ou, se não couberem (por exemplo, com o painel lateral do Work aberto), logo acima dela. *Posição dos botões*, nas configurações, os leva para a barra superior do ChatGPT, depois do título do chat ou ao lado de Compartilhar. Eles não cobrem mais uma imagem aberta em tamanho grande, e nada aparece até o chat carregar.

## Por que existe

As respostas do ChatGPT já não são só texto. Elas têm tabelas, fórmulas, imagens geradas, arquivos do interpretador de código e, cada vez mais, **cards interativos** (Intelligent UI) com abas, controles deslizantes e botões. Copiar e colar perde quase tudo isso, e a exportação de dados do próprio ChatGPT entrega JSON bruto.

Esta extensão lê a conversa do mesmo jeito que a página do ChatGPT e grava tudo:

<table>
  <tr>
    <td width="33%" valign="top">
      <b>Nada se perde</b><br><br>
      O texto continua editável, imagens e arquivos originais são baixados, e cada card é guardado como imagem <i>e</i> como texto, então dá para pesquisar.
    </td>
    <td width="33%" valign="top">
      <b>Os cards continuam funcionando</b><br><br>
      Na exportação HTML eles rodam de novo: troque de aba, mova o controle deslizante e veja os números mudarem.
    </td>
    <td width="33%" valign="top">
      <b>Privada desde a concepção</b><br><br>
      Sem servidor, sem conta, sem análises, sem chamadas a IA. Veja <a href="../../PRIVACY.md">PRIVACY.md</a> (em inglês e chinês).
    </td>
  </tr>
</table>

## Instalação

**[Adicione pela Chrome Web Store](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)** e abra uma conversa em [chatgpt.com](https://chatgpt.com). Dois botões redondos aparecem no canto inferior direito, ao lado da caixa de texto.

A versão da loja é atualizada depois da revisão do Google, então pode ficar alguns dias atrás da versão mais recente publicada aqui.

<details>
<summary><b>Instalar pelo GitHub</b></summary>
<br>

1. Baixe `chat-intelligent-ui-exporter-<version>.zip` da [versão mais recente](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest) e descompacte. (Ou baixe este repositório e use a pasta `extension` dele.)
2. Abra `chrome://extensions` e ative o **Modo do desenvolvedor** (canto superior direito).
3. Clique em **Carregar sem compactação** e escolha a pasta descompactada.

</details>

**Navegadores.** Feita para o **Google Chrome** e testada nele. **Microsoft Edge**, **Brave**, **Opera** e **Vivaldi** são baseados no Chromium e aceitam extensões Manifest V3, então ela deve funcionar neles também, mas não foram testados. Firefox e Safari não são compatíveis.

## Primeiros passos

Abra uma conversa em [chatgpt.com](https://chatgpt.com). Dois botões redondos aparecem no canto inferior direito, ao lado da caixa de texto: **Selecionar** (o ícone de lista) e o botão de exportar, cujo ícone mostra o formato atual (passe o mouse por cima para ver o nome). A setinha do botão de exportar muda o formato. *Posição dos botões*, nas configurações, os leva para a barra superior do ChatGPT, depois do título do chat ou ao lado de Compartilhar.

<p align="center">
  <img src="../images/buttons.png" width="680" alt="Os dois botões redondos ao lado da caixa de texto do ChatGPT: Selecionar e o botão de exportar, com uma setinha para o seu menu">
</p>

### Exportar o chat inteiro

1. **Escolha o formato antes.** Clique na seta ao lado do botão de exportar e escolha Markdown só texto, Pacote Markdown, Página HTML, PDF ou Obsidian. A escolha fica salva, e o botão a mostra.
2. **Clique no botão de exportar.** O chat é exportado na hora nesse formato: todas as mensagens, a menos que você tenha marcado só algumas (veja abaixo). Se você nunca escolheu um formato, é o Pacote Markdown (`.zip`).

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="Clicando na seta ao lado do botão de exportar, escolhendo Página HTML e depois clicando no botão, que agora mostra o ícone de HTML; uma mensagem diz que o HTML foi exportado">
</p>

### Exportar só algumas mensagens

1. Clique em **Selecionar** (ou pressione <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>). A barra lateral abre com todas as mensagens marcadas.
2. Desmarque o que você não quer. Os botões no topo (Todas / Só perguntas / Só respostas) marcam todas as mensagens, só as suas perguntas ou só as respostas.
3. Clique em **Exportar** no rodapé da barra lateral. O menu de formato também está lá.

Com os botões na barra superior do ChatGPT, também dá para escolher rápido sem a barra lateral: a seta ao lado de **Selecionar** tem *Todas as mensagens*, *Só perguntas* e *Só respostas*. Depois clique no botão de exportar.

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="Clicando em Selecionar, desmarcando duas mensagens na barra lateral e depois clicando em Exportar no fim da barra">
</p>

### Pela barra de ferramentas

<img src="../images/popup.png" width="300" align="right" alt="O painel da barra de ferramentas: o chat atual, o formato de exportação e o botão Exportar HTML, com os ajustes abaixo">

Clique no ícone da extensão na barra de ferramentas do Chrome. O painel mostra o chat em que você está, o formato dele e um botão **Exportar**, além de **Selecionar…**, que abre a barra lateral. Os ajustes ficam abaixo.

<br clear="right">

### Para onde vai o arquivo

- Os arquivos vão para a pasta **Downloads**. Para escolher uma pasta a cada vez, ative **Escolher onde salvar a cada exportação** (em *Ajustes → Geral*).
- **Obsidian:** escolha *Obsidian* no menu de formato. Na primeira vez, abre uma página onde você escolhe a sua pasta de notas (o Chrome pede permissão uma vez). Depois disso, **Salvar** grava a nota nessa pasta e **Abrir** abre a nota no Obsidian. Para trocar a pasta, vá em *Configurações → Obsidian → Pasta de notas*. Para receber um ZIP, ponha *Ajustes → Obsidian → Salvar em* em **Baixar**.

## Recursos

### Formatos de exportação

| Formato | Arquivo | Melhor para |
| --- | --- | --- |
| **Markdown só texto** | `.md` | Apps de notas e cópias rápidas. Markdown com tabelas, código, fórmulas e links de fontes. |
| **Pacote Markdown** | `.zip` | Guardar tudo: Markdown mais imagens originais, imagens dos cards e arquivos anexados ou gerados. |
| **Página HTML** | `.html` (ou `.html.zip`) | Ler e compartilhar. Parece o ChatGPT, e os cards são interativos. |
| **PDF (imprimir)** | pela caixa de impressão | Imprimir e entregar. Texto de verdade, que dá para selecionar e pesquisar, em A4. |
| **Obsidian** | uma nota, com `assets/` e `files/`, no seu cofre | Guardar os chats no Obsidian. O mesmo conteúdo do Pacote Markdown, salvo direto numa pasta de notas que você escolher. Ou baixada como ZIP. |

**Como é a nota do Obsidian.** É Markdown que o Obsidian lê diretamente: propriedades no topo (título, fonte, horário e modelo), os cartões que só mostram algo como HTML que segue o seu tema, os que têm botões ou controles deslizantes como imagem seguida do texto num callout recolhido (`> [!note]-`), e as imagens ao lado da nota em `assets/`. O HTML que o ChatGPT escreve dentro de uma resposta, como um bloco `<details>` ou um pequeno desenho `<svg>`, fica funcionando por padrão: o bloco abre e fecha, o desenho aparece. Com *Cartões em HTML* desligado, a nota não tem HTML e todos os cartões são imagens. O Obsidian tem seu próprio grupo nos ajustes para isso e para as propriedades, separado do Markdown, onde esse mesmo HTML aparece como texto por padrão, como no ChatGPT, e o arquivo fica igual em qualquer app. Veja [Markdown and Obsidian settings](../export-formats.md#markdown-and-obsidian-settings) (em inglês).

Você pode exportar a conversa inteira ou só as mensagens marcadas, de chats salvos (`/c/…`) e de links compartilhados (`/share/…`). Conversas longas costumam levar cerca de um segundo, mesmo com a aba em segundo plano. Os detalhes de cada formato estão em [docs/export-formats.md](../export-formats.md) (em inglês).

### Cards de Intelligent UI, guardados de dois jeitos

**O que é Intelligent UI?** Cada vez mais respostas do ChatGPT trazem um card interativo em vez de texto simples: um orçamento que você ajusta com botões e um controle deslizante, um gráfico com abas, um quiz, uma lista de lugares. Esses cards são pequenos programas que o ChatGPT roda dentro da resposta. Copiar a resposta perde os cards, e a exportação de dados do próprio ChatGPT só tem os dados brutos deles. Esta extensão guarda cada card por completo, de dois jeitos:

<table>
  <tr>
    <td width="50%" valign="top">
      <b>Página HTML: o card continua funcionando</b><br><br>
      <i>1. No ChatGPT, escolha Página HTML e clique em Exportar.</i><br>
      <img src="../images/export-html.gif" alt="No ChatGPT: escolhendo Página HTML no menu ao lado do botão de exportar e depois clicando no botão"><br><br>
      <i>2. Abra o arquivo <code>.html</code> exportado no Chrome, off-line. O card roda de novo: Budget / Comfort / Luxury e o controle de dias mudam os totais.</i><br>
      <img src="../images/html-card.gif" alt="O arquivo HTML exportado aberto no Chrome: alternar entre Budget, Comfort e Luxury e mover o controle de dias muda os totais">
    </td>
    <td width="50%" valign="top">
      <b>Markdown: uma imagem e texto pesquisável</b><br><br>
      <i>A imagem do card <code>assets/card-a2-1.jpg</code>, do Pacote Markdown. É uma imagem parada do estado padrão do card: nada nela pode ser clicado.</i><br>
      <img src="../images/markdown-card.jpg" alt="O card desenhado como imagem parada para a exportação Markdown"><br><br>
      <i>Em <code>conversation.md</code>, a imagem é seguida do texto do card numa caixa de nota, para você pesquisar e copiar:</i>
<pre lang="markdown">![Card interativo](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **Texto do card**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; Opções: Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- O texto que um card só mostra em outro estado (outra aba, uma seção aberta) aparece em *Conteúdo do cartão em outros estados*, então nada fica escondido atrás de um clique.
- Na página HTML, os formulários dos cards podem ser enviados, os apps incorporados acompanham os controles do card e os segmentos das barras empilhadas ficam lado a lado, como no ChatGPT.

### Demos nativas do ChatGPT

Algumas respostas do ChatGPT incluem uma demo nativa: uma visualização interativa pronta, feita pela OpenAI, como a lei de Ohm ou a lei de Hooke. Ela só roda dentro do ChatGPT, então a exportação guarda uma **imagem** dela, o **nome** e um **link**.

**Imagens, sem rolar o seu chat antes**

<p align="center">
  <img src="../images/no-scroll.en.gif" width="640" alt="À esquerda: uma cópia oculta do chat é carregada e as imagens são tiradas lá enquanto o seu chat fica parado. À direita: o método alternativo, que rola o seu chat e depois volta">
</p>

- As demos nativas que já estão na tela são capturadas diretamente. Para as outras, a extensão carrega uma cópia oculta do mesmo chat dentro da página e tira as imagens lá, então o chat que você está lendo fica parado.
- O que escapar disso é encontrado rolando o chat, como antes, e o chat volta para onde você estava.
- Por padrão, as imagens sem rolar são limitadas a 8 vezes em 10 minutos. Veja nas [perguntas frequentes](#perguntas-frequentes) o porquê e como mudar isso.

**Links, depois de perguntar a você**

<p align="center">
  <img src="../images/ask-card.en.gif" width="640" alt="O pequeno card no canto inferior direito: Criar links, Não criar ou esperar 8 segundos, Lembrar minha escolha e Pular">
</p>

| Link | Quem pode abrir | O que vê |
| --- | --- | --- |
| **Compartilhado** | Qualquer pessoa com o link | Só essa demo nativa, não o seu chat |
| **Na conversa** | Só você: conectado ao seu ChatGPT, no Chrome com esta extensão | A demo nativa no seu próprio chat |
| **Nenhum** | Nenhum link | — |

- Por padrão, um pequeno card pergunta a cada exportação se deve criar links compartilhados. Se você não responder em 8 segundos depois que as imagens forem encontradas, nenhum link compartilhado é criado e as demos nativas apontam para o lugar delas no seu chat.
- Os links compartilhados são criados na sua própria conta do ChatGPT. Você pode excluí-los no ChatGPT, em Configurações → Controles de dados → Links compartilhados.
- Se encontrar as imagens levar mais de 2 segundos, você pode clicar em **Pular**. Uma imagem que não dá para tirar vira um marcador com o nome da demo nativa.

### Janelas anônimas

A exportação, o painel da barra de ferramentas, os ajustes e **Salvar no Obsidian** também funcionam em janelas anônimas. Antes, ative **Permitir na navegação anônima** nos detalhes da extensão. Depois que todas as janelas anônimas forem fechadas, é preciso escolher a pasta do Obsidian de novo.

## Como funciona

```mermaid
flowchart LR
    A["Aba do ChatGPT<br/><small>sua sessão conectada</small>"] -->|lê o chat, como a página| B["Extensão<br/><small>roda no seu navegador</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("Seu computador")]
```

- A extensão pede a conversa ao próprio site do ChatGPT, com o login que seu navegador já tem. Ler o chat não rola a página.
- Os cards são desenhados rodando o programa do card numa página isolada (sandbox) dentro da extensão, então a imagem bate com o que o ChatGPT mostra.
- As demos nativas do ChatGPT só rodam na página do ChatGPT, então as imagens delas são copiadas de lá, como descrito [acima](#demos-nativas-do-chatgpt).
- Nada vai para um servidor nosso, porque não existe nenhum.

## Ajustes

Abra pela engrenagem da barra lateral, pelo painel da barra de ferramentas ou pela página de opções da extensão. O ⓘ ao lado de cada ajuste explica o que ele faz; muitos também abrem uma página de explicação com exemplos e pequenas animações, com um sumário por grupo no topo. Ficam agrupados por formato: primeiro Geral, depois um grupo para a página HTML, um para o Markdown e um para o Obsidian.

<details>
<summary><b>Ver a página de ajustes</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="A página de ajustes, agrupada por formato: Geral, Página HTML, Markdown, Obsidian, Imagens do Markdown e do Obsidian, Demos nativas do ChatGPT, Nome do arquivo, Botões na página, Avançado">
</details>

| Grupo | O que tem nele |
| --- | --- |
| **Geral** | Formato padrão; **Escolher onde salvar a cada exportação** (em vez de Downloads); fechar a barra lateral depois de exportar; nomes dos papéis; idioma (o do navegador ou um de 10). |
| **Página HTML** | **Formato da página**: um arquivo (padrão, fácil de enviar) ou um ZIP com pastas (melhor com muitas imagens). Imagens da web e geradas: inteiras ou menores; o botão de mapa on-line; blocos de código longos com rolagem. [Mais](../export-formats.md#html-page) |
| **Markdown** | Para o texto e o pacote. **Estilo de Markdown**: o estilo GitHub (padrão) põe os extras, como o texto de um cartão ou o resto de uma galeria, em caixas de nota que GitHub, Typora e Obsidian mostram; Básico aparece bem em qualquer lugar. **Blocos recolhíveis etc.**: o HTML que o ChatGPT escreve numa resposta, como texto (igual em qualquer app) ou funcionando; a página HTML também segue esta opção. Propriedades YAML (título, fonte, horário, modelo) e horário das mensagens. |
| **Obsidian** | **Salvar em**: sua pasta de notas (padrão) ou **Baixar** um ZIP para descompactar no seu cofre. **Cartões em HTML** (ativado): cartões em HTML que seguem seu tema, o HTML das respostas é mantido; desativado, nenhum HTML na nota e cartões como imagens. Propriedades da nota, nome do modelo e horário das mensagens, separados dos do Markdown. [Mais](../export-formats.md#obsidian) |
| **Imagens do Markdown e do Obsidian** | **Galerias**: só as imagens que o ChatGPT mostra primeiro (padrão), o resto numa caixa, ou todas numa imagem. **Guardar os originais** desativado (padrão): imagens grandes ficam menores, e o ZIP também. **Texto do cartão**: as palavras de um cartão sob a imagem, para copiar e buscar. |
| **Demos nativas do ChatGPT** | Perguntar sempre ou exportar direto; quanto tempo o card espera; o link (Compartilhado / Na conversa / Nenhum); **Imagens**: uma captura ou um marcador, e quando não dá para tirar a imagem, um marcador ou só o nome; imagens sem rolar, sem limite. Veja [Demos nativas do ChatGPT](#demos-nativas-do-chatgpt). |
| **Nome do arquivo** | Título, título e data, data e título, ou um prefixo seu; se quiser, a versão no final. |
| **Botões na página** | Os botões na página (depois do título do chat, ao lado de Compartilhar ou no canto inferior direito) e o atalho da barra lateral. |
| **Avançado** | Arquivos de dados para investigar um problema, a compressão do HTML, exportar JSON bruto e restaurar o padrão. |

## Privacidade e permissões

A extensão nunca envia suas conversas para lugar nenhum. A política completa está em [PRIVACY.md](../../PRIVACY.md); em resumo:

| Permissão | Por que é necessária |
| --- | --- |
| `chatgpt.com`, `chat.openai.com` | Mostrar os botões, ler a conversa que você está vendo e, só quando você escolher, criar links compartilhados para as demos nativas. |
| `images.openai.com` | Baixar as imagens dos resultados de pesquisa, sem cookies. |
| `scripting` | Colocar o painel nas abas do ChatGPT que já estavam abertas quando a extensão foi instalada ou atualizada. |
| `downloads` | Salvar o arquivo exportado. |
| `storage` | Lembrar seus ajustes, só no seu computador. |

> [!TIP]
> Uma página HTML exportada se comporta como qualquer página da web: se o próprio chat aponta para imagens ou apps na web, o navegador carrega tudo ao abrir o arquivo. O mapa fica off-line, a menos que você clique em *Abrir o mapa interativo on-line*.

## Perguntas frequentes

<details>
<summary><b>O atalho de teclado não faz nada, ou abre o painel da barra de ferramentas em vez da barra lateral.</b></summary>

O Chrome só atribui o atalho sugerido <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> na primeira instalação da extensão, e não o faz se outra extensão já usa essas teclas. Abra `chrome://extensions/shortcuts` e defina a linha **Abrir / fechar a barra lateral de exportação**. A outra linha, a do próprio Chrome, abre o painel da barra de ferramentas. Os ajustes da extensão mostram qual tecla está definida agora.
</details>

<details>
<summary><b>Um arquivo HTML ou ZIP?</b></summary>

Os dois ficam e funcionam iguais. Um arquivo é o mais fácil de enviar, mas fica cerca de um terço maior que as imagens dentro dele. Com muitas imagens, o ZIP abre mais rápido e deixa você tirar os originais. Quando um chat tem mais de 10 imagens e arquivos, a extensão sugere o ZIP, a um clique.
</details>

<details>
<summary><b>Algumas partes de uma resposta viraram um quadro "Removed" na página HTML.</b></summary>

Quando o HTML escrito pelo ChatGPT é mantido, tudo o que poderia rodar código (páginas incorporadas, players, formulários, links de script) é removido antes de entrar no seu arquivo. O quadro diz o que foi removido e leva a [docs/html-filter.md](../html-filter.md) (em inglês), que explica cada caso.
</details>

<details>
<summary><b>Ele exporta as outras respostas que eu regenerei?</b></summary>

Ainda não: só a resposta mostrada na página. Os cards são exportados no estado padrão, porque o ChatGPT não guarda o que você clicou; os outros estados aparecem como texto.
</details>

<details>
<summary><b>As imagens não aparecem no meu app de Markdown.</b></summary>

Deixe `conversation.md` ao lado da pasta `assets/`; as imagens usam caminhos relativos. Use **Pacote Markdown (.zip)** para ter as imagens; **Markdown só texto** grava só o Markdown.
</details>

<details>
<summary><b>Funciona com links compartilhados e no plano gratuito?</b></summary>

Sim. Chats salvos e links compartilhados, em qualquer plano. Para os seus próprios chats é preciso estar conectado; links compartilhados funcionam sem login enquanto o ChatGPT os mostrar.
</details>

<details>
<summary><b>Por que as imagens das demos nativas às vezes são obtidas sem rolar o chat e às vezes rolando?</b></summary>

As demos nativas do ChatGPT que não estão na tela são copiadas primeiro de uma cópia oculta do mesmo chat, carregada dentro da página; o seu chat não se move. Para o ChatGPT, é como se o seu navegador abrisse esse chat mais uma vez. A extensão faz isso, por padrão, no máximo 8 vezes em 10 minutos, contando todas as suas abas (uma janela normal e uma anônima que exportem ao mesmo tempo podem passar disso); depois disso, procura as imagens como antes, rolando o chat, o que é mais lento e exige a aba em primeiro plano. A exportação é a mesma nos dois casos.

Esse limite é uma precaução da própria extensão, não uma cota da OpenAI. Não há evidência de que abrir muitos chats em pouco tempo faça uma conta ser desacelerada, limitada ou encerrada, nem evidência de que não faça. Os dois números estão em `extension/settings.js` (`FRAME_LIMIT`, `FRAME_WINDOW`). Se você aumentá-los na sua própria cópia, o risco é seu. O limite também pode ser removido nas configurações (“Imagens sem rolar, sem limite”, desativado por padrão). As configurações perguntam mais uma vez antes de ativar, e o risco continua sendo seu.
</details>

<details>
<summary><b>Algumas demos nativas não têm imagem, só o nome.</b></summary>

Deixe a aba do ChatGPT em primeiro plano durante a exportação. Numa aba em segundo plano, só dá para capturar as demos nativas que já foram desenhadas na página. Uma demo nativa que ainda assim não puder ser capturada, ou que você pulou, recebe um marcador com o nome dela, ou só o nome, se você definir **Sem imagem** como *Só o nome*.
</details>

<details>
<summary><b>Algo é enviado para a OpenAI ou para você?</b></summary>

A extensão só fala com o site do ChatGPT para ler a conversa que você pediu para exportar, como a própria página faz, e para criar links compartilhados para as demos nativas quando você escolhe isso. Nada é enviado ao desenvolvedor. O link *Relatar um problema* abre um formulário do Google com sua versão, idioma, Chrome e sistema já preenchidos (o Google os recebe ao abrir); o desenvolvedor só recebe o que você escrever se você enviar e, se você estiver conectado ao Google, o Google pode salvar um rascunho antes disso.
</details>

## Documentação

- [Formatos de exportação em detalhe](../export-formats.md) (em inglês): o que cada formato contém, a estrutura do ZIP, como cards, mapas, apps incorporados e páginas PDF são tratados.
- [O que a exportação HTML remove, e por quê](../html-filter.md) (em inglês)
- [Política de privacidade](../../PRIVACY.md) (em inglês e chinês)
- [Guia de desenvolvimento](../DEVELOPMENT.md) (em inglês): build, testes e verificações, como as capturas acima são feitas.
- [Notas das versões](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [Avisos de terceiros](../../extension/THIRD_PARTY_NOTICES.md)

## Feedback e contribuições

- Algo quebrou ou poderia ser melhor? Use **Relatar um problema** no rodapé do painel da barra de ferramentas. Ele abre um [formulário curto](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform) com sua versão e navegador já preenchidos.
- Prefere o GitHub? [Abra uma issue](https://github.com/letheli710/chat-intelligent-ui-exporter/issues). Por favor, não anexe conversas reais, arquivos HAR nem cookies.
- Pull requests são bem-vindos; comece pelo [guia de desenvolvimento](../DEVELOPMENT.md).

## Agradecimentos

**Colaboradores.** Obrigado a [@cancel-cloud](https://github.com/cancel-cloud) por relatar e corrigir as barras empilhadas nos cards ([#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15), [#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)), e a todos que relataram um problema ou tentaram uma correção.

**Código aberto.** Feita com [marked](https://github.com/markedjs/marked) (Markdown para HTML), [JSZip](https://stuk.github.io/jszip/) (arquivos compactados) e [Lucide](https://lucide.dev) (ícones dos cards). O tamanho das cercas de código e a extração de anotações KaTeX foram adaptados de [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter). As licenças estão em [extension/licenses](../../extension/licenses).

## Licença

[MIT](../../LICENSE). Este projeto não é afiliado, endossado nem patrocinado pela OpenAI. ChatGPT é uma marca da OpenAI.
