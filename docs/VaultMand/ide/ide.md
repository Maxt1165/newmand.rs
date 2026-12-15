---
tags:
  - ide
  - gui
  - editor
  - asm
  - newmand-rs
estado: borrador
---
# Diseño del IDE y Editor Ensamblador (`gui/`)

Especificación de las funcionalidades del editor de código ensamblador integrado en `gui/` (basado en CodeMirror 6 según [[frontend/stack]]) y su interacción con `crates/asm`.

Relacionado: [[Indice]] | [[frontend/stack]] | [[asm/ensamblador]] | [[core/Repertorio de Instrucciones (ISA)]]

---

## 1. Configuración del Editor: Modo (`ASM` / `HEX`), Capitalización y Zoom

- **Modo de compilación configurable (`ASM` | `HEX`):** la configuración del IDE define explícitamente el tipo de entrada que acepta el editor y que compila `crates/asm`, sin mezclar ambos formatos:
  - **Modo `ASM`:** solo compila código ensamblador simbólico (mnemónicos, etiquetas, directivas y comentarios `/`). Las palabras hexadecimales sueltas sin directiva `HEX` se rechazan como error de compilación.
  - **Modo `HEX`:** solo compila código hexadecimal directo y comentarios `/`. Cualquier mnemónico, etiqueta o sintaxis simbólica ASM se rechaza como error de compilación.
- **Edición libre de capitalización (modo `ASM`):** el usuario puede redactar código ensamblador utilizando mayúsculas, minúsculas o una mezcla de ambas (`lda`, `LDA`, `org`, `ORG`, `i`, `I`).
- **Estándar configurable del IDE:** la configuración del IDE permite definir el estándar de formato preferido (`MAYÚS` o `minús`).
- **Normalización automática al ensamblar:** al ejecutar la acción **Ensamblar** (botón flotante inferior derecho en el área de código), todas las instrucciones y directivas del documento (o dígitos hexadecimales en modo `HEX`) se convierten automáticamente al estándar definido.
- **Zoom del editor:** controles `Zoom` (`+` / `−`, clic en `Zoom` para restablecer a `13px`) y soporte de `Ctrl + rueda` (`10px..24px`) con recálculo de métricas en CodeMirror (`requestMeasure`) para evitar superposición de números de línea.
- **Tabulación interna alineada:** tabulación fija de 8 columnas (`tab-size: 8`) insertando `\t` literal, alineando al mismo nivel instrucciones sin etiqueta (`\tBUN FIN`) y líneas con etiqueta de hasta 3 caracteres (`a,\tHEX F`).

---

## 2. Resaltado de Sintaxis, Tabla Lateral de Símbolos y Barra de Estado

- **Paleta de resaltado de sintaxis (tema oscuro y claro):**
  - **Directivas** (`ORG`, `INI`, `DEC`, `HEX`, `END`): verde.
  - **Declaración de variables y etiquetas (*tags*)**: rojo.
  - **Valores** (decimales y hexadecimales): azul celeste.
  - **IRM** (`AND`–`ISZ`): amarillo.
  - **IRR** (`CLA`–`HLT`): naranja.
  - **IES** (`INP`–`IOF`): verde lima (tono diferenciado del de directivas).
  - **IRS** (`PSH`, `POP`, `RET`, `BSS`): gris.
  - **Comentarios (`/`)**: texto atenuado en cursiva.
- **Panel lateral de símbolos (`S(n)`):** botón compacto en la barra superior que expande un panel lateral derecho de ancho ajustado (`78px`) con tabla de cabeceras `TAG` y `DIR`, conservando la capitalización original con la que se declaró cada etiqueta.
- **Barra inferior de estadísticas y cursor:** muestra a la izquierda el conteo de instrucciones por categoría (`IRM`, `IRR`, `IES`, `IRS`, separadas por espacio de 2 caracteres) y a la derecha la posición en vivo del cursor (`Ln X, Col Y`).

---

## 3. Apertura, Guardado e Importación de Archivos `.asm` (Incluyendo CBMM / RTF)

Los archivos `.asm` producidos por el entorno clásico CBMM en Visual Basic (control `RichTextBox`) suelen almacenarse encapsulados en formato RTF (`{\rtf1\ansi\ansicpg1252...}`) con comandos de formato como `\pard`, `\f0`, `\fs17`, `\tab`, `\par` y escapes hexadecimales de Windows-1252 (p. ej. `\'f3` para `ó`).

El menú dispone de dos acciones dedicadas para código ensamblador (independientes de `Abrir RON` / `Guardar RON`):

- **Abrir archivo `.asm`:** acepta tanto archivos `.asm` en texto plano exportados por NewMand.rs como archivos `.asm` en formato RTF de CBMM:
  1. Detecta automáticamente si el archivo comienza con cabecera RTF (`{\rtf`) o si ya es texto plano.
  2. Elimina la declaración inicial RTF, tablas de fuentes (`{\fonttbl...}`), metadatos de generador (`{\*\generator ...}`), llaves de bloque y directivas de formato visual (`\pard`, `\viewkind`, `\uc`, `\fN`, `\fsN`).
  3. Reemplaza `\tab` por tabulación real (`\t`) y `\par` por salto de línea (`\n`).
  4. Decodifica las secuencias `\'xx` de Windows-1252 a UTF-8 para preservar acentos en comentarios.
  5. Carga el código `.asm` limpio en el editor, cambia a modo `ASM` y abre la pestaña **IDE**.
- **Guardar en archivo:** exporta el contenido actual del editor en texto plano UTF-8 con extensión `.asm`.

---

## 4. *Soft Assembler* en Vivo, Errores y Advertencias en el Editor

En coherencia con la filosofía definida en [[asm/ensamblador]]:

- ***Soft assembler* (500 ms):** tras `500 ms` de pausa al editar o cambiar el modo (`ASM`/`HEX`), el IDE invoca `check_program` sin modificar la memoria de la CPU ni alterar el texto en edición, actualizando en tiempo real diagnósticos, advertencias, la tabla lateral `TAG`/`DIR` y las estadísticas `IRM`/`IRR`/`IES`/`IRS`. La carga en memoria y la normalización al estándar de capitalización ocurren únicamente al pulsar **Ensamblar**.
- **Errores de compilación (`ErrorAsm`):** bloquean la carga en memoria, resaltan el error con número de línea y muestran el diagnóstico (`EtiquetaNoDeclarada`, `EtiquetaDuplicada`, `InstruccionNoReconocida`, `InstruccionRequiereValor`).
- **Advertencias (`AdvertenciaAsm`):** no bloquean la carga ni la ejecución; se muestran como avisos no bloqueantes (colisión entre `ORG`, escritura sobre la zona configurable de pila `stack_limit..=0xFFF`, desbordamiento `0xFFF -> 0x000` o contenido ignorado tras `END`).

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:28:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (High) | Fecha: 2026-12-14 22:37:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 17:03:00 -05:00 -->
