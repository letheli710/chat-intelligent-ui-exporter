<p align="center">
  <img src="../../extension/icons/icon128.png" width="96" height="96" alt="">
</p>

<h1 align="center">Chat &amp; Intelligent UI Exporter for ChatGPT</h1>

<p align="center">
  Guarda las conversaciones de ChatGPT, con sus tarjetas interactivas de <b>Intelligent UI</b>,<br>
  como Markdown, HTML, PDF o directamente en Obsidian. Todo ocurre en tu ordenador.
</p>

<p align="center">
  <img alt="Versión" src="https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fletheli710%2Fchat-intelligent-ui-exporter%2Fmain%2Fextension%2Fmanifest.json&query=%24.version&label=version&color=6f8f7f">
  <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white">
  <img alt="10 idiomas" src="https://img.shields.io/badge/UI-10%20languages-8a7f72">
  <img alt="Los datos no salen de tu equipo" src="https://img.shields.io/badge/data-stays%20local-3f8f5f">
  <a href="../../LICENSE"><img alt="Licencia MIT" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="../../README.md">English</a> ·
  <a href="README.zh-CN.md">简体中文</a> ·
  <a href="README.zh-TW.md">繁體中文</a> ·
  <a href="README.ja.md">日本語</a> ·
  <a href="README.ko.md">한국어</a> ·
  <b>Español</b> ·
  <a href="README.pt-BR.md">Português</a> ·
  <a href="README.fr.md">Français</a> ·
  <a href="README.de.md">Deutsch</a> ·
  <a href="README.ru.md">Русский</a>
</p>

<p align="center">
  <a href="#instalación">Instalación</a> ·
  <a href="#primeros-pasos">Primeros pasos</a> ·
  <a href="#funciones">Funciones</a> ·
  <a href="#ajustes">Ajustes</a> ·
  <a href="#preguntas-frecuentes">Preguntas frecuentes</a> ·
  <a href="../../PRIVACY.md">Privacidad</a> ·
  <a href="#comentarios-y-contribuciones">Comentarios</a>
</p>

<p align="center">
  <img src="../images/sidebar.png" width="860" alt="La barra lateral de exportación abierta junto a una conversación de ChatGPT, con todos los mensajes marcados y Página HTML como formato">
</p>

> Las animaciones y capturas muestran la interfaz en inglés; la extensión sigue el idioma de tu navegador.

> [!NOTE]
> **Novedades de 1.6.0** · [Notas de la versión](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/tag/v1.6.0)
> - **Markdown según dónde lo lees.** *Estilo de Markdown*: el estilo GitHub (predeterminado) pone los extras, como el texto de una tarjeta, en cuadros de nota; Básico se ve bien en cualquier parte. Las notas guardadas en Obsidian pliegan los extras, dan a las imágenes un tamaño parecido al de ChatGPT y, con *Tarjetas como HTML*, escriben las tarjetas en HTML que sigue tu tema. Galerías, originales y texto de la tarjeta se eligen una vez, en *Imágenes de Markdown y Obsidian*.
> - **Los diagramas Mermaid dentro de una tarjeta** van ahora en el Markdown debajo de la imagen de la tarjeta, donde Obsidian y GitHub los dibujan, en lugar de quedar ocultos en el texto plegado ([#18](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/18)).
> - **Botones más pequeños en la esquina inferior derecha**: dos iconos redondos junto al cuadro de texto o, si no caben (por ejemplo, con el panel lateral de Work abierto), justo encima. *Posición de los botones*, en los ajustes, los lleva a la barra superior de ChatGPT, tras el título del chat o junto a Compartir. Ya no tapan una imagen abierta en grande, y no aparece nada hasta que el chat se ha cargado.

## Por qué existe

Las respuestas de ChatGPT ya no son solo texto. Tienen tablas, fórmulas, imágenes generadas, archivos del intérprete de código y, cada vez más, **tarjetas interactivas** (Intelligent UI) con pestañas, deslizadores y botones. Copiar y pegar pierde casi todo eso, y la exportación de datos de ChatGPT te da JSON sin procesar.

Esta extensión lee la conversación igual que la página de ChatGPT y la guarda completa:

<table>
  <tr>
    <td width="33%" valign="top">
      <b>No se pierde nada</b><br><br>
      El texto sigue siendo editable, las imágenes y archivos originales se descargan, y cada tarjeta se guarda como imagen <i>y</i> como texto, así que se puede buscar.
    </td>
    <td width="33%" valign="top">
      <b>Las tarjetas siguen funcionando</b><br><br>
      En la exportación HTML vuelven a ejecutarse: cambia de pestaña, mueve el deslizador y mira cómo cambian los números.
    </td>
    <td width="33%" valign="top">
      <b>Privada desde el diseño</b><br><br>
      Sin servidor, sin cuenta, sin analítica, sin llamadas a IA. Consulta <a href="../../PRIVACY.md">PRIVACY.md</a> (en inglés y chino).
    </td>
  </tr>
</table>

## Instalación

**[Añádela desde Chrome Web Store](https://chromewebstore.google.com/detail/ihafokdfebfimnngnbkcafbpajkkloef)** y abre una conversación en [chatgpt.com](https://chatgpt.com). Aparecen dos botones redondos en la esquina inferior derecha, junto al cuadro de texto.

La versión de la tienda se actualiza tras la revisión de Google, así que puede ir unos días por detrás de la versión más reciente publicada aquí.

<details>
<summary><b>Instalar desde GitHub</b></summary>
<br>

1. Descarga `chat-intelligent-ui-exporter-<version>.zip` de la [última versión](https://github.com/letheli710/chat-intelligent-ui-exporter/releases/latest) y descomprímelo. (O descarga este repositorio y usa su carpeta `extension`.)
2. Abre `chrome://extensions` y activa el **Modo de desarrollador** (arriba a la derecha).
3. Pulsa **Cargar descomprimida** y elige la carpeta descomprimida.

</details>

**Navegadores.** Hecha para **Google Chrome** y probada en él. **Microsoft Edge**, **Brave**, **Opera** y **Vivaldi** están basados en Chromium y admiten extensiones Manifest V3, así que debería funcionar también en ellos, pero no están probados. Firefox y Safari no son compatibles.

## Primeros pasos

Abre una conversación en [chatgpt.com](https://chatgpt.com). Aparecen dos botones redondos en la esquina inferior derecha, junto al cuadro de texto: **Seleccionar** (el icono de lista) y el botón de exportar, cuyo icono indica el formato actual (pasa el ratón por encima para ver el nombre). La flecha pequeña del botón de exportar cambia el formato. *Posición de los botones*, en los ajustes, los lleva a la barra superior de ChatGPT, tras el título del chat o junto a Compartir.

<p align="center">
  <img src="../images/buttons.png" width="680" alt="Los dos botones redondos junto al cuadro de texto de ChatGPT: Seleccionar y el botón de exportar, con una flecha pequeña para su menú">
</p>

### Exportar todo el chat

1. **Elige primero el formato.** Pulsa la flecha junto al botón de exportar y elige Markdown solo texto, Paquete Markdown, Página HTML, PDF u Obsidian. La elección se recuerda y el botón lo muestra.
2. **Pulsa el botón de exportar.** El chat se exporta enseguida en ese formato: todos los mensajes, salvo que hayas marcado solo algunos (ver más abajo). Si nunca elegiste un formato, se usa el Paquete Markdown (`.zip`).

<p align="center">
  <img src="../images/export-html.gif" width="860" alt="Se pulsa la flecha junto al botón de exportar, se elige Página HTML y luego se pulsa el botón, que ahora muestra el icono de HTML; un mensaje indica que el HTML se exportó">
</p>

### Exportar solo algunos mensajes

1. Pulsa **Seleccionar** (o <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd>). La barra lateral se abre con todos los mensajes marcados.
2. Desmarca lo que no quieras. Los botones de arriba (Todos / Solo preguntas / Solo respuestas) marcan todos los mensajes, solo tus preguntas o solo las respuestas.
3. Pulsa **Exportar** al pie de la barra lateral. El menú de formato también está ahí.

Con los botones en la barra superior de ChatGPT también puedes elegir rápido sin la barra lateral: la flecha junto a **Seleccionar** ofrece *Todos los mensajes*, *Solo preguntas* y *Solo respuestas*. Después pulsa el botón de exportar.

<p align="center">
  <img src="../images/export-flow.gif" width="860" alt="Se pulsa Seleccionar, se desmarcan dos mensajes en la barra lateral y luego se pulsa Exportar al pie de la barra">
</p>

### Desde la barra de herramientas

<img src="../images/popup.png" width="300" align="right" alt="El panel de la barra de herramientas: el chat actual, su formato de exportación y el botón Exportar HTML, con los ajustes debajo">

Pulsa el icono de la extensión en la barra de herramientas de Chrome. El panel muestra el chat en el que estás, su formato y un botón **Exportar**, además de **Seleccionar…**, que abre la barra lateral. Los ajustes están debajo.

<br clear="right">

### Adónde va el archivo

- Los archivos van a tu carpeta de **Descargas**. Para elegir una carpeta cada vez, activa **Elegir dónde guardar en cada exportación** (en *Ajustes → General*).
- **Obsidian:** elige *Obsidian* en el menú de formato. La primera vez se abre una página donde eliges tu carpeta de notas (Chrome pide permiso una vez). Después, **Guardar** escribe la nota en esa carpeta y **Abrir** la abre en Obsidian. La carpeta se cambia en *Ajustes → Obsidian → Carpeta de notas*. Para recibir un ZIP, pon *Ajustes → Obsidian → Guardar en* en **Descargar**.

## Funciones

### Formatos de exportación

| Formato | Archivo | Ideal para |
| --- | --- | --- |
| **Markdown solo texto** | `.md` | Apps de notas y copias rápidas. Markdown con tablas, código, fórmulas y enlaces a fuentes. |
| **Paquete Markdown** | `.zip` | Conservarlo todo: Markdown más imágenes originales, imágenes de tarjetas y archivos adjuntos o generados. |
| **Página HTML** | `.html` (o `.html.zip`) | Leer y compartir. Se parece a ChatGPT y las tarjetas son interactivas. |
| **PDF (imprimir)** | desde el diálogo de impresión | Imprimir y entregar. Texto real que se puede seleccionar y buscar, en A4. |
| **Obsidian** | una nota, con `assets/` y `files/`, en tu bóveda | Guardar los chats en Obsidian. El mismo contenido que el Paquete Markdown, guardado directamente en la carpeta de notas que elijas. O se descarga como ZIP. |

**Cómo es la nota de Obsidian.** Es Markdown que Obsidian lee directamente: propiedades arriba (título, fuente, hora y modelo), las tarjetas que solo muestran algo como HTML que sigue tu tema, las que tienen botones o deslizadores como imagen seguida de su texto en un callout plegado (`> [!note]-`), y las imágenes junto a la nota en `assets/`. El HTML que ChatGPT escribe dentro de una respuesta, como un bloque `<details>` o un pequeño dibujo `<svg>`, se conserva funcionando por defecto: el bloque se abre y se cierra, el dibujo aparece. Con *Tarjetas como HTML* desactivado, la nota no contiene HTML y todas las tarjetas son imágenes. Obsidian tiene su propio grupo en los ajustes para esto y para las propiedades, aparte del de Markdown, donde ese mismo HTML se muestra como texto por defecto, como en ChatGPT, así que el archivo se lee igual en cualquier aplicación. Ver [Markdown and Obsidian settings](../export-formats.md#markdown-and-obsidian-settings) (en inglés).

Puedes exportar la conversación entera o solo los mensajes que marques, tanto de chats guardados (`/c/…`) como de enlaces compartidos (`/share/…`). Las conversaciones largas suelen tardar alrededor de un segundo, aunque la pestaña esté en segundo plano. Los detalles de cada formato están en [docs/export-formats.md](../export-formats.md) (en inglés).

### Tarjetas de Intelligent UI, guardadas de dos maneras

**¿Qué es Intelligent UI?** Cada vez más respuestas de ChatGPT incluyen una tarjeta interactiva en lugar de texto simple: un presupuesto que ajustas con botones y un deslizador, un gráfico con pestañas, un cuestionario, una lista de lugares. Estas tarjetas son pequeños programas que ChatGPT ejecuta dentro de la respuesta. Al copiar la respuesta se pierden, y la exportación de datos de ChatGPT solo tiene sus datos sin procesar. Esta extensión conserva cada tarjeta por completo, de dos maneras:

<table>
  <tr>
    <td width="50%" valign="top">
      <b>Página HTML: la tarjeta sigue funcionando</b><br><br>
      <i>1. En ChatGPT, elige Página HTML y pulsa Exportar.</i><br>
      <img src="../images/export-html.gif" alt="En ChatGPT: se elige Página HTML en el menú junto al botón de exportar y luego se pulsa el botón"><br><br>
      <i>2. Abre el archivo <code>.html</code> exportado en Chrome, sin conexión. La tarjeta vuelve a funcionar: Budget / Comfort / Luxury y el deslizador de días cambian los totales.</i><br>
      <img src="../images/html-card.gif" alt="El archivo HTML exportado abierto en Chrome: al cambiar entre Budget, Comfort y Luxury y mover el deslizador de días, cambian los totales">
    </td>
    <td width="50%" valign="top">
      <b>Markdown: una imagen y texto que se puede buscar</b><br><br>
      <i>La imagen de la tarjeta <code>assets/card-a2-1.jpg</code> del Paquete Markdown. Es una imagen fija del estado predeterminado de la tarjeta: no se puede pulsar nada en ella.</i><br>
      <img src="../images/markdown-card.jpg" alt="La tarjeta dibujada como imagen fija para la exportación Markdown"><br><br>
      <i>En <code>conversation.md</code>, la imagen va seguida del texto de la tarjeta en un recuadro de nota, para que puedas buscarlo y copiarlo:</i>
<pre lang="markdown">![Tarjeta interactiva](assets/card-a2-1.jpg)

&gt; [!NOTE]
&gt; **Texto de la tarjeta**
&gt;
&gt; **Kyoto trip budget** · [Estimate]
&gt; Opciones: Budget / **Comfort** / Luxury
&gt; | Item  | Per day | Total |
&gt; | Hotel | \$160   | \$480 |
&gt; …</pre>
    </td>
  </tr>
</table>

- El texto que una tarjeta solo muestra en otro estado (otra pestaña, una sección abierta) aparece en *Contenido de la tarjeta en otros estados*, así que nada queda escondido tras un clic.
- En la página HTML se pueden enviar los formularios de las tarjetas, las apps incrustadas siguen los controles de la tarjeta y los tramos de las barras apiladas quedan uno junto a otro, como en ChatGPT.

### Demos nativas de ChatGPT

Algunas respuestas de ChatGPT incluyen una demo nativa: una visualización interactiva ya hecha por OpenAI, como la ley de Ohm o la ley de Hooke. Solo funciona dentro de ChatGPT, así que la exportación guarda una **imagen** de ella, su **nombre** y un **enlace**.

**Imágenes, sin desplazar antes tu chat**

<p align="center">
  <img src="../images/no-scroll.en.gif" width="640" alt="Izquierda: se carga una copia oculta del chat y las imágenes se toman allí mientras tu chat no se mueve. Derecha: el método de respaldo, que desplaza tu chat y luego vuelve">
</p>

- Las demos nativas que ya están en pantalla se toman directamente. Para las demás, la extensión carga una copia oculta del mismo chat dentro de la página y toma allí las imágenes, así que el chat que estás leyendo no se mueve.
- Lo que así no se consigue se busca desplazando el chat, como antes, y el chat vuelve a donde estabas.
- Por defecto, las imágenes sin desplazar están limitadas a 8 veces en 10 minutos. En las [preguntas frecuentes](#preguntas-frecuentes) se explica por qué y cómo cambiarlo.

**Enlaces, después de preguntarte**

<p align="center">
  <img src="../images/ask-card.en.gif" width="640" alt="La pequeña tarjeta abajo a la derecha: Crear enlaces, No crear o esperar 8 segundos, Recordar mi elección y Omitir">
</p>

| Enlace | Quién puede abrirlo | Qué ve |
| --- | --- | --- |
| **Compartido** | Cualquiera que tenga el enlace | Solo esa demo nativa, no tu chat |
| **En el chat** | Solo tú: con tu sesión de ChatGPT iniciada, en Chrome con esta extensión | La demo nativa en tu propio chat |
| **Ninguno** | Sin enlace | — |

- Por defecto, una pequeña tarjeta pregunta en cada exportación si crear enlaces compartidos. Si no respondes en 8 segundos después de que se encuentren las imágenes, no se crea ningún enlace compartido y las demos nativas enlazan a su lugar en tu chat.
- Los enlaces compartidos se crean en tu propia cuenta de ChatGPT. Puedes eliminarlos en ChatGPT, en Configuración → Controles de datos → Enlaces compartidos.
- Si encontrar las imágenes tarda más de 2 segundos, puedes pulsar **Omitir**. Una imagen que no se puede tomar se convierte en un marcador con el nombre de la demo nativa.

### Ventanas de incógnito

La exportación, el panel de la barra de herramientas, los ajustes y **Guardar en Obsidian** también funcionan en ventanas de incógnito. Antes, activa **Permitir en incógnito** en los detalles de la extensión. Cuando se cierran todas las ventanas de incógnito, hay que volver a elegir la carpeta de Obsidian.

## Cómo funciona

```mermaid
flowchart LR
    A["Pestaña de ChatGPT<br/><small>tu sesión iniciada</small>"] -->|lee el chat, como la página| B["Extensión<br/><small>se ejecuta en tu navegador</small>"]
    B -->|"Markdown · ZIP · HTML · PDF · Obsidian"| C[("Tu ordenador")]
```

- La extensión pide la conversación al propio sitio de ChatGPT, con la sesión que tu navegador ya tiene. Leer el chat no desplaza la página.
- Las tarjetas se dibujan ejecutando su programa en una página aislada (sandbox) dentro de la extensión, así que la imagen coincide con lo que muestra ChatGPT.
- Las demos nativas de ChatGPT solo funcionan en la página de ChatGPT, así que sus imágenes se copian de allí, como se describe [más arriba](#demos-nativas-de-chatgpt).
- Nada va a un servidor nuestro, porque no lo hay.

## Ajustes

Ábrelos desde el engranaje de la barra lateral, el panel de la barra de herramientas o la página de opciones de la extensión. El ⓘ junto a cada ajuste lo explica; muchos abren además una página de explicación con ejemplos y pequeñas animaciones, con un índice por grupos al principio. Están agrupados por formato: primero General, luego un grupo para la página HTML, otro para Markdown y otro para Obsidian.

<details>
<summary><b>Ver la página de ajustes</b></summary>
<br>
<img src="../images/settings.png" width="560" alt="La página de ajustes, agrupada por formato: General, Página HTML, Markdown, Obsidian, Imágenes de Markdown y Obsidian, Demos nativas de ChatGPT, Nombre de archivo, Botones en la página, Avanzado">
</details>

| Grupo | Qué contiene |
| --- | --- |
| **General** | Formato predeterminado; **Elegir dónde guardar en cada exportación** (en lugar de Descargas); cerrar la barra lateral tras exportar; nombres de los roles; idioma (el del navegador o uno de 10). |
| **Página HTML** | **Forma de la página**: un archivo (predeterminado, fácil de enviar) o un ZIP con carpetas (mejor con muchas imágenes). Imágenes web y generadas: enteras o más pequeñas; el botón de mapa en línea; bloques de código largos con desplazamiento. [Más](../export-formats.md#html-page) |
| **Markdown** | Para el texto y el paquete. **Estilo de Markdown**: el estilo GitHub (predeterminado) pone los extras, como el texto de una tarjeta o el resto de una galería, en cuadros de nota que GitHub, Typora y Obsidian muestran; Básico se ve bien en cualquier parte. **Bloques plegables, etc.**: el HTML que ChatGPT escribe en una respuesta, como texto (se ve igual en todas partes) o funcionando; la página HTML también sigue esta opción. Propiedades YAML (título, fuente, hora, modelo) y hora de los mensajes. |
| **Obsidian** | **Guardar en**: tu carpeta de notas (predeterminado) o **Descargar** un ZIP para descomprimir en tu bóveda. **Tarjetas como HTML** (activado): tarjetas en HTML que siguen tu tema, el HTML de las respuestas se conserva; desactivado, la nota no lleva HTML y las tarjetas son imágenes. Propiedades de la nota, nombre del modelo y hora de los mensajes, aparte de las de Markdown. [Más](../export-formats.md#obsidian) |
| **Imágenes de Markdown y Obsidian** | **Galerías**: solo las imágenes que ChatGPT muestra primero (predeterminado), el resto en un cuadro, o todas en una imagen. **Conservar los originales** desactivado (predeterminado): las imágenes grandes se reducen y el ZIP pesa menos. **Texto de la tarjeta**: las palabras de una tarjeta bajo su imagen, para copiar y buscar. |
| **Demos nativas de ChatGPT** | Preguntar cada vez o exportar directamente; cuánto espera la tarjeta; el enlace (Compartido / En el chat / Ninguno); **Imágenes**: una captura o un marcador, y cuando no se puede tomar la imagen, un marcador o solo el nombre; imágenes sin desplazar, sin límite. Consulta [Demos nativas de ChatGPT](#demos-nativas-de-chatgpt). |
| **Nombre de archivo** | Título, título y fecha, fecha y título, o un prefijo propio; si quieres, la versión al final. |
| **Botones en la página** | Los botones de la página (tras el título del chat, junto a Compartir o en la esquina inferior derecha) y el atajo de la barra lateral. |
| **Avanzado** | Archivos de datos para revisar un problema, la compresión del HTML, exportar JSON sin procesar y restaurar los valores predeterminados. |

## Privacidad y permisos

La extensión nunca envía tus conversaciones a ningún sitio. La política completa está en [PRIVACY.md](../../PRIVACY.md); en resumen:

| Permiso | Para qué |
| --- | --- |
| `chatgpt.com`, `chat.openai.com` | Mostrar los botones, leer la conversación que estás viendo y, solo cuando tú lo eliges, crear enlaces compartidos para las demos nativas. |
| `images.openai.com` | Descargar las imágenes de los resultados de búsqueda, sin cookies. |
| `scripting` | Añadir el panel a las pestañas de ChatGPT que ya estaban abiertas al instalar o actualizar la extensión. |
| `downloads` | Guardar el archivo exportado. |
| `storage` | Recordar tus ajustes, solo en tu ordenador. |

> [!TIP]
> Una página HTML exportada se comporta como cualquier página web: si el propio chat apunta a imágenes o apps en la web, tu navegador las carga al abrir el archivo. El mapa sigue sin conexión salvo que pulses *Abrir el mapa interactivo en línea*.

## Preguntas frecuentes

<details>
<summary><b>El atajo de teclado no hace nada, o abre el panel de la barra de herramientas en vez de la barra lateral.</b></summary>

Chrome solo asigna el atajo sugerido <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>E</kbd> al instalar la extensión por primera vez, y no si otra extensión ya usa esas teclas. Abre `chrome://extensions/shortcuts` y configura la fila **Abrir / cerrar la barra lateral de exportación**. La otra fila, la propia de Chrome, abre el panel de la barra de herramientas. Los ajustes de la extensión muestran qué tecla está asignada ahora.
</details>

<details>
<summary><b>¿Un archivo HTML o ZIP?</b></summary>

Los dos se ven y funcionan igual. Un archivo es lo más fácil de enviar, pero ocupa alrededor de un tercio más que sus imágenes. Con muchas imágenes, el ZIP se abre más rápido y te deja sacar los originales. Cuando un chat tiene más de 10 imágenes y archivos, la extensión te sugiere ZIP, a un clic.
</details>

<details>
<summary><b>Algunas partes de una respuesta aparecen como un recuadro «Removed» en la página HTML.</b></summary>

Cuando se conserva el HTML que escribe ChatGPT, todo lo que podría ejecutar código (páginas incrustadas, reproductores, formularios, enlaces de script) se elimina antes de entrar en tu archivo. El recuadro dice qué se eliminó y enlaza a [docs/html-filter.md](../html-filter.md) (en inglés), que explica cada caso.
</details>

<details>
<summary><b>¿Exporta las otras respuestas que regeneré?</b></summary>

Todavía no: solo la respuesta que se muestra en la página. Las tarjetas se exportan en su estado predeterminado, porque ChatGPT no guarda lo que pulsaste; los demás estados se listan como texto.
</details>

<details>
<summary><b>Las imágenes no aparecen en mi app de Markdown.</b></summary>

Deja `conversation.md` junto a su carpeta `assets/`; las imágenes se enlazan con rutas relativas. Usa **Paquete Markdown (.zip)** para tener las imágenes; **Markdown solo texto** escribe solo el Markdown.
</details>

<details>
<summary><b>¿Funciona con enlaces compartidos y con el plan gratuito?</b></summary>

Sí. Chats guardados y enlaces compartidos, con cualquier plan. Para tus propios chats necesitas haber iniciado sesión; los enlaces compartidos funcionan sin sesión mientras ChatGPT los muestre.
</details>

<details>
<summary><b>¿Por qué las imágenes de las demos nativas a veces se obtienen sin desplazar el chat y otras veces desplazándolo?</b></summary>

Las demos nativas de ChatGPT que no están en pantalla se copian primero desde una copia oculta del mismo chat, cargada dentro de la página, así que tu chat no se mueve. Para ChatGPT es como si tu navegador abriera ese chat una vez más. La extensión lo hace, de forma predeterminada, como máximo 8 veces en 10 minutos, contando todas tus pestañas (una ventana normal y otra de incógnito que exporten a la vez pueden superarlo); después busca las imágenes como antes, desplazando el chat, que es más lento y necesita la pestaña en primer plano. La exportación es la misma en los dos casos.

Este límite es una precaución de la propia extensión, no una cuota de OpenAI. No hay pruebas de que abrir muchos chats en poco tiempo haga que una cuenta sea ralentizada, limitada o cerrada, ni pruebas de que no lo haga. Los dos números están en `extension/settings.js` (`FRAME_LIMIT`, `FRAME_WINDOW`). Si los subes en tu propia copia, el riesgo es tuyo. El límite también se puede quitar en los ajustes («Imágenes sin desplazar, sin límite», desactivado de forma predeterminada). Los ajustes preguntan otra vez antes de activarlo, y el riesgo es igualmente tuyo.
</details>

<details>
<summary><b>Algunas demos nativas no tienen imagen, solo su nombre.</b></summary>

Mantén la pestaña de ChatGPT en primer plano mientras exportas. En una pestaña en segundo plano solo se pueden tomar las demos nativas que ya están dibujadas en la página. Una demo nativa que aun así no se puede tomar, o que omitiste, recibe un marcador con su nombre, o solo su nombre si pones **Sin imagen** en *Solo el nombre*.
</details>

<details>
<summary><b>¿Se envía algo a OpenAI o a ti?</b></summary>

La extensión solo habla con el sitio de ChatGPT para leer la conversación que pediste exportar, igual que hace la propia página, y para crear enlaces compartidos para las demos nativas cuando tú lo eliges. No se envía nada al desarrollador. El enlace *Informar de un problema* abre un formulario de Google con tu versión, idioma, Chrome y sistema ya rellenados (Google los recibe al abrirlo); el desarrollador solo recibe lo que escribas si lo envías tú y, si has iniciado sesión en Google, Google puede guardar un borrador antes.
</details>

## Documentación

- [Formatos de exportación en detalle](../export-formats.md) (en inglés): qué contiene cada formato, la estructura del ZIP, cómo se tratan las tarjetas, mapas, apps incrustadas y páginas PDF.
- [Qué elimina la exportación HTML y por qué](../html-filter.md) (en inglés)
- [Política de privacidad](../../PRIVACY.md) (en inglés y chino)
- [Guía de desarrollo](../DEVELOPMENT.md) (en inglés): compilación, pruebas y comprobaciones, cómo se hacen las capturas de arriba.
- [Notas de las versiones](https://github.com/letheli710/chat-intelligent-ui-exporter/releases)
- [Avisos de terceros](../../extension/THIRD_PARTY_NOTICES.md)

## Comentarios y contribuciones

- ¿Algo falla o podría ir mejor? Usa **Informar de un problema** al pie del panel de la barra de herramientas. Abre un [formulario breve](https://docs.google.com/forms/d/e/1FAIpQLSemj8AaDckqB2NJ_tsb3VW2jG1AxM-NIrmKJMom8IXtjUYgaQ/viewform) con tu versión y navegador ya rellenados.
- ¿Prefieres GitHub? [Abre un issue](https://github.com/letheli710/chat-intelligent-ui-exporter/issues). Por favor, no adjuntes conversaciones reales, archivos HAR ni cookies.
- Los pull requests son bienvenidos; empieza por la [guía de desarrollo](../DEVELOPMENT.md).

## Agradecimientos

**Colaboradores.** Gracias a [@cancel-cloud](https://github.com/cancel-cloud) por informar del problema de las barras apiladas en las tarjetas y corregirlo ([#15](https://github.com/letheli710/chat-intelligent-ui-exporter/issues/15), [#16](https://github.com/letheli710/chat-intelligent-ui-exporter/pull/16)), y a todas las personas que informaron de un problema o intentaron una solución.

**Código abierto.** Hecha con [marked](https://github.com/markedjs/marked) (Markdown a HTML), [JSZip](https://stuk.github.io/jszip/) (archivos comprimidos) y [Lucide](https://lucide.dev) (iconos de las tarjetas). El cálculo de las vallas de código y la extracción de anotaciones KaTeX se basan en [otaliptus/chatgpt-markdown-exporter](https://github.com/otaliptus/chatgpt-markdown-exporter). Las licencias están en [extension/licenses](../../extension/licenses).

## Licencia

[MIT](../../LICENSE). Este proyecto no está afiliado a OpenAI ni cuenta con su respaldo o patrocinio. ChatGPT es una marca de OpenAI.
