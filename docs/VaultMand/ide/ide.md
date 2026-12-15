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

## 1. Configuración del Editor: Modo (`ASM` / `HEX`) y Capitalización

- **Modo de compilación configurable (`ASM` | `HEX`):** la configuración del IDE define explícitamente el tipo de entrada que acepta el editor y que compila `crates/asm`, sin mezclar ambos formatos:
  - **Modo `ASM`:** solo compila código ensamblador simbólico (mnemónicos, etiquetas, directivas y comentarios `/`). Las palabras hexadecimales sueltas sin directiva `HEX` se rechazan como error de compilación.
  - **Modo `HEX`:** solo compila código hexadecimal directo y comentarios `/`. Cualquier mnemónico, etiqueta o sintaxis simbólica ASM se rechaza como error de compilación.
- **Edición libre de capitalización (modo `ASM`):** el usuario puede redactar código ensamblador utilizando mayúsculas, minúsculas o una mezcla de ambas (`lda`, `LDA`, `org`, `ORG`, `i`, `I`).
- **Estándar configurable del IDE:** la configuración del IDE permite definir el estándar de formato preferido (por ejemplo, **MAYÚSCULAS** o **minúsculas**).
- **Normalización automática al ensamblar:** al ejecutar la acción **Ensamblar**, todas las instrucciones y directivas del documento (o dígitos hexadecimales en modo `HEX`, según el estándar configurado) se convierten automáticamente al estándar definido, manteniendo consistencia visual sin restringir la escritura previa.

---

## 2. Importación de Archivos CBMM (Visual Basic / RTF)

Los archivos `.asm` producidos por el entorno clásico CBMM en Visual Basic (control `RichTextBox`) suelen almacenarse encapsulados en formato RTF (`{\rtf1\ansi\ansicpg1252...}`) con comandos de formato como `\pard`, `\f0`, `\fs17`, `\tab`, `\par` y escapes hexadecimales de Windows-1252 (p. ej. `\'f3` para `ó`).

El IDE debe ofrecer una función de **Importar archivo CBMM** que:

1. Detecte automáticamente si el archivo cargado comienza con cabecera RTF (`{\rtf`) o si ya es texto plano.
2. Elimine la declaración inicial RTF, tablas de fuentes (`{\fonttbl...}`), metadatos de generador (`{\*\generator ...}`), llaves de bloque y directivas de formato visual (`\pard`, `\viewkind`, `\uc`, `\fN`, `\fsN`).
3. Reemplace `\tab` por tabulación real (`\t`) y `\par` por salto de línea (`\n`).
4. Decodifique las secuencias `\'xx` de Windows-1252 a UTF-8 para preservar acentos en comentarios.
5. Cargue el código `.asm` limpio en el editor, listo para editarse y ensamblarse en `crates/asm`.

---

## 3. Presentación de Errores y Advertencias en el Editor

En coherencia con la filosofía definida en [[asm/ensamblador]]:

- **Errores de compilación (`ErrorAsm`):** bloquean la carga en memoria, resaltan la línea exacta en CodeMirror 6 en estado de error y muestran el diagnóstico (`EtiquetaNoDeclarada`, `EtiquetaDuplicada`, `InstruccionNoReconocida`, `InstruccionRequiereValor`).
- **Advertencias (`AdvertenciaAsm`):** no bloquean la carga ni la ejecución; se muestran como avisos no bloqueantes sobre la línea afectada y en el panel de diagnóstico (colisión entre `ORG`, escritura sobre la zona configurable de pila `stack_limit..=0xFFF`, desbordamiento `0xFFF -> 0x000` o contenido ignorado tras `END`).

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:28:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (High) | Fecha: 2026-12-14 22:37:00 -05:00 -->
