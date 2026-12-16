---
tags:
  - gui
  - visual
  - newmand-rs
estado: definido
---
# Ajustes Visuales

Registro de los ajustes visuales solicitados sobre la interfaz gráfica (`gui/`), tomando como base el desarrollo documentado en [[Etapa 2A]], [[Etapa 2B]] y [[Etapa 3 General]]. 
## 1. Alcance y flujo de trabajo

1. Definir y aprobar cada ajuste visual en este documento antes de modificar `gui/`.
2. Aplicar los cambios de forma progresiva (uno a uno), validando cada punto con la usuaria y registrando el resultado en este documento.
3. Unificar la terminología en `docs/VaultMand/` para reemplazar «Banderas» por **«Flip-flops de apoyo»** en los archivos correspondientes (respetando las restricciones de autoría del proyecto).
4. La paleta de colores definitiva se definirá después.

## 2. Ajustes definidos para esta etapa

### A. Espacio del lienzo y minimapa (`App.tsx`, `CircuitCanvas`, `panels.css`)
- **Mayor área para el gráfico:** eliminar la fila inferior actual (Memoria e IDE) al trasladar esos paneles a las pestañas del panel derecho, permitiendo que el lienzo ocupe todo el espacio vertical disponible.
- **Minimapa más pequeño:** reducir las dimensiones del componente `MiniMap` en `CircuitCanvas` en un **20 %**.
- **Estado:** Aprobado por la usuaria (`gui/src/App.tsx`, `gui/src/components/panels.css`, `gui/src/components/CircuitCanvas.tsx`).

### B. Panel derecho unificado con 3 pestañas (`App.tsx`)
- **Distribución horizontal:** en la ubicación actual del título/panel «Registros», disponer 3 pestañas distribuidas horizontalmente en este orden exacto:
  1. **Registros**
  2. **Memoria**
  3. **IDE** *(Programa Ensamblador)*
- **Estado:** Aprobado por la usuaria (`gui/src/App.tsx`, `gui/src/components/panels.css`).

### C. Compuertas y paleta de componentes (`ModuleNode` y `ComponentPalette`)
- **Compuertas y pines sin formato de tarjeta (`ModuleNode`):** en el lienzo, las compuertas lógicas (`AND`, `OR`, `NOT`, `XOR`) y los pines (`Pin IN`, `Pin OUT`) dejan de renderizarse como tarjetas y muestran su símbolo gráfico bajo estándar **ANSI**; el texto identificador se muestra únicamente al pasar el cursor sobre el componente (*hover* / *tooltip*).
  - **`Pin IN` y `Pin OUT`:** inician por defecto con valor `0` visible dentro del símbolo (según `D:\Screenshots\Captura de pantalla 2026-12-14 231202.png`). El valor de `Pin IN` solo puede alternarse (`0 ↔ 1`) en **Modo Interacción**; en **Modo Edición** no se permite alternar el valor.
- **Paleta de componentes reducida (`ComponentPalette`):** reducir el tamaño del panel de componentes y reemplazar el texto por el símbolo **ANSI** tanto en las compuertas (`AND`, `OR`, `NOT`, `XOR`) como en `Pin IN` y `Pin OUT` (tomando como referencia visual las capturas de Logisim-evolution: `D:\Screenshots\Captura de pantalla 2026-12-14 231202.png` para pines y `D:\Screenshots\Captura de pantalla 2026-12-14 221514.png` para compuertas ANSI).
- **Estado:** Aprobado por la usuaria (`gui/src/components/ModuleNode.tsx`, `gui/src/components/ComponentPalette.tsx`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/circuit-canvas.css`).

### D. Flip-flops de apoyo (`RegisterInspector` y `docs/VaultMand/`)
- **Renombre a «Flip-flops de apoyo»:** reemplazar «Banderas» por **«Flip-flops de apoyo»** en la interfaz y en la documentación de Obsidian correspondiente.
- **Indicadores luminosos sin `0`/`1`:** mostrar luces de mayor tamaño únicamente para los **Flip-flops de apoyo** (`I`, `E`, `IEN`, `FGI`, `FGO`, `R`, `H`), eliminando los textos `0` y `1`.
- **Estado:** Aprobado por la usuaria (`gui/src/components/RegisterInspector.tsx`, `gui/src/components/panels.css` y notas firmadas por Lesly en `docs/VaultMand/`).

### E. Menú contraíble en barra superior derecha (`App.tsx` / `SimulationFileActions`)
- **Menú contraíble a la derecha:** agrupar **Lienzo libre**, **Computadora**, **Abrir archivo** y **Guardar RON** dentro de un menú contraíble ubicado en la esquina derecha de la barra superior, con las opciones enlistadas verticalmente.
- **Formatos en «Abrir archivo»:** aceptar archivos `.ron` y `.asm`.
- **Estado:** Aprobado por la usuaria (`gui/src/App.tsx`, `gui/src/components/panels.css`).

### F. Controles de simulación y botón de Instrucción (`SimulationControls`, `CircuitCanvas` y `AssemblyEditor`)
- **Ubicación en la interfaz:**
  - **Cabecera superior (`<header>`, solo en vista Computadora):** botón **Paso a paso** (ícono de pasos, sin texto visible) y control de **Frecuencia de reloj (`0.25 Hz`–`2048.0 kHz`)** con barra desplazable y entrada manual. Se eliminan `Ej. Suma`, `Ej. Pila` y la segunda barra superior debajo del encabezado.
  - **Lienzo (`CircuitCanvas`):** botones **Ejecutar** / **Pausar** y **Reiniciar** apilados verticalmente debajo de **Modo Interacción**.
  - **Pestaña IDE (`AssemblyEditor`):** botón **Instrucción** junto a **Ensamblar**.
- **Frecuencia de reloj (tics/s):** barra horizontal desplazable que replica los 24 valores fijos de Logisim-evolution (`0.25 Hz`, `0.5 Hz`, `1.0 Hz`, `2.0 Hz`, `4.0 Hz`, `8.0 Hz`, `16.0 Hz`, `32.0 Hz`, `64.0 Hz`, `128.0 Hz`, `256.0 Hz`, `512.0 Hz`, `1.0 kHz`, `2.0 kHz`, `4.0 kHz`, `8.0 kHz`, `16.0 kHz`, `32.0 kHz`, `64.0 kHz`, `128.0 kHz`, `256.0 kHz`, `512.0 kHz`, `1024.0 kHz`, `2048.0 kHz`, según `D:\Screenshots\Captura de pantalla 2026-12-14 221624.png`) y permite además escribir cualquiera de esos valores manualmente.
- **Estado:** Aplicado — pendiente de validación visual por la usuaria (`gui/src/components/SimulationControls.tsx`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/AssemblyEditor.tsx`, `gui/src/App.tsx`, `gui/src/components/panels.css`, `gui/src/components/circuit-canvas.css`).

### G. Vista de memoria `16×256`, Pila integrada y botón «Cargar» (`MemoryStackPanel`)
- **Cuadrícula hexadecimal `16×256` (4096 direcciones de 12 bits):** integrada directamente como vista principal del panel **Memoria**, replicando la lógica de tabla tipo Z:
  - **Columnas horizontales (16):** `0`, `1`, `2`, `3`, ..., `F`.
  - **Filas verticales (256):** pares hexadecimales `00`, `01`, ..., `FF`.
  - **Intersección:** representa la dirección de 12 bits (`0x000`..`0xFFF`) y muestra su valor guardado en hexadecimal.

| Fila / Col | `0` | `1` | **`...`** | `E` | `F` |
| :--------- | :-: | :-: | :-------: | :-: | :-: |
| **`00`**   |     |     |           |     |     |
| **`01`**   |     |     |           |     |     |
| **`...`**  |     |     |           |     |     |
| **`FF`**   |     |     |           |     |     |

- **Pila integrada en memoria:** al ser la pila parte de la memoria principal, no se separa en otra vista; las direcciones pertenecientes a la zona de pila se resaltan con un **fondo verde suave** (por ejemplo, verde claro pastel legible en tema claro y oscuro) para distinguirlas visualmente.
- **Botón «Cargar» (antes «Cargar hex»):** al presionarlo despliega un menú contextual con dos opciones:
  1. **Cargar imagen (`0000`):** abrir y cargar un archivo de imagen de memoria RAM de Logisim-evolution (`v2.0 raw` / `v3.0 hex words`) desde la dirección `0x0000`.
  2. **Manualmente:** abrir una ventana modal con la **cuadrícula hexadecimal editable (`16×256`, filas `00..FF` × columnas `0..F`)** para editar directamente celda por celda los valores hexadecimales de memoria (sin campo adicional de dirección inicial ni secuencia de palabras) y confirmar los cambios, con soporte para **`Ctrl + Z`** (también habilitado en el lienzo `CircuitCanvas`).
- **Estado:** Aplicado — pendiente de validación visual por la usuaria (`gui/src/components/MemoryStackPanel.tsx`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/panels.css`, `gui/src/App.tsx`).

## 3. Mejoras registradas para etapas posteriores

- **Navegación por niveles de abstracción y librería modular (subcircuitos):** permitir construir una a una las partes mediante una librería de subcircuitos reutilizables y navegar desde la vista general de la computadora (`D:\Screenshots\Captura de pantalla 2026-12-14 221250.png`) hacia subcircuitos internos como `Bus16Bits` (`D:\Screenshots\Captura de pantalla 2026-12-14 221851.png`) y `UndCtrl` / `BusqDec` (`D:\Screenshots\Captura de pantalla 2026-12-14 221727.png`) hasta llegar al nivel de compuertas lógicas elementales, replicando la jerarquía modular de Logisim-evolution. Como referencia arquitectónica se cuenta con los diagramas en `D:\Users\LeslyMuñoz\Documents\UNP_2024_2029\CICLO_VI\Arquitectura de computadores\LOGISIM\Diagramas`.

## 4. Validación

- **Ajustes A y B:** aplicados en `gui/src/App.tsx`, `gui/src/components/panels.css` y `gui/src/components/CircuitCanvas.tsx`. Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa). Validados y aprobados visualmente por la usuaria.
- **Ajuste C:** aplicado en `gui/src/components/ModuleNode.tsx`, `gui/src/components/ComponentPalette.tsx`, `gui/src/components/CircuitCanvas.tsx` y `gui/src/components/circuit-canvas.css` (incluyendo el rótulo «Compuertas» y la redistribución vertical de íconos en todo el largo de la paleta sin modificar su ancho). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa). Validado y aprobado visualmente por la usuaria.
- **Ajustes D y E:** aplicados en `gui/src/components/RegisterInspector.tsx`, `gui/src/App.tsx`, `gui/src/components/panels.css` y en las notas firmadas por Lesly en `docs/VaultMand/` (`Etapa 1B.md`, `Etapa 2A.md`, `Etapa 2B.md`, `Ruta de Trabajo.md`). Validados y aprobados visualmente por la usuaria.
- **Ajustes F y G + `Ctrl + Z`:** aplicados en `gui/src/components/MemoryStackPanel.tsx`, `gui/src/components/SimulationControls.tsx`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/AssemblyEditor.tsx`, `gui/src/components/panels.css`, `gui/src/components/circuit-canvas.css` y `gui/src/App.tsx`. Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa). Pendiente de validación visual por la usuaria.

## 5. Paleta definitiva y refinamientos visuales *(Max)*

- **Identidad de ventana y disposición a altura completa:** título de ventana simplificado a `NewMand.rs` (`tauri/tauri.conf.json`, `gui/index.html`); se elimina la barra superior global y el mensaje de conexión del puente. El panel izquierdo de componentes se desprende del lienzo como panel independiente e integra en su cabecera el menú tipo *kebab* (`⋮`) junto al *switch* de tema claro/oscuro, permitiendo que el lienzo y el panel derecho de tres pestañas ocupen el alto completo de la ventana (`100vh`).
- **Tipografía y regla de jerarquía:** tipografía `Ubuntu` y `Ubuntu Mono` empaquetadas localmente con `@fontsource/ubuntu` y `@fontsource/ubuntu-mono`; tamaño mínimo global `11px` y regla tipográfica de que ningún bloque puede mostrar contenido con mayor tamaño de fuente que su título (como máximo igual).
- **Paleta base:** *Blueprint Académico* (tema oscuro y claro) con azules desplazados a celeste técnico (`#38bdf8` / `#0284c7`) y amarillos desplazados a naranja (`#f97316` / `#ea580c`), organizada en tokens semánticos en `gui/src/style.css`.
- **Paneles y lienzo:** leyenda inferior izquierda simplificada al modo activo (`Modo Edición` / `Modo Interacción`); panel de registros expandido con nombres de registro a `18px` (igualados al valor hexadecimal) y sección *Flip-flops de apoyo* a `16px` título / `15px` identificador / `14px` descripción; módulos de la paleta izquierda a `14px` (cabeceras `14px` y título principal `15px`); ancho del panel derecho redimensionable mediante divisor arrastrable ajustando el lienzo.
- **Memoria (`16×256`):** valores `0000` conservan contraste pleno; tabla a `13px` (cabeceras `12px`) y leyenda/controles superiores a `13px`; rebordes por casilla para `AR` (naranja), `PC` (azul), `SP` (verde) y límite de pila (rojo), subdivididos cuando coinciden en una misma dirección. Edición directa con doble clic (con deshacer `Ctrl + Z`) y carga manual simplificada con dirección inicial y campo `Valores Hexadecimales`.
- **Pendiente para etapa posterior (jerarquía visual de nodos):** diferenciación por categorías: *registros*, *RAM*, *BUS*, *registros de apoyo*, *UC*, *circuitos secuenciales genéricos*, *circuitos combinacionales genéricos* y *ALU*.
- **Validación:** `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa) y revisión visual aprobada por Max.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 01:25:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 14:00:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 14:25:00 -05:00 -->

# Revisión 2

### H. Pestaña Registros sin desplazamiento (`RegisterInspector`, `panels.css`)
- **Vista estática:** eliminar el texto inferior de ancho en bits (`16 bits`, `12 bits`, `8 bits`) en las tarjetas de registros y ajustar el espaciado para que todo el contenido de la pestaña **Registros** quepa en pantalla sin barra de desplazamiento (*scroll*).
- **Estado:** Aplicado — pendiente de validación visual por la usuaria (`gui/src/components/RegisterInspector.tsx`, `gui/src/components/panels.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### I. Nodo de señales de temporización (`ModuleNode`, `CircuitCanvas`, `circuit-canvas.css`)
- **Cabecera del nodo `timing`:**
  - Reemplazar `TIMING` por **«Señales de temporización»**.
  - Eliminar el subtítulo `T0..T7`.
  - Reemplazar `Secuencia · SC` por **`SC`**.
- **Matriz `4 × 4` de círculos (`T0..T15`):**
  - Mostrar las 16 señales ordenadas por filas (`T0..T3`, `T4..T7`, `T8..T11`, `T12..T15`) dentro de **círculos** con la etiqueta `Ti` centrada.
  - Resaltar conforme a la paleta de colores (*Blueprint Académico*) los bordes de las señales efectivamente utilizadas (`T0..T7`), diferenciándolas de `T8..T15`; al activarse un pulso `Ti`, rellenar el círculo activo.
  - Ajustar proporciones del nodo para que sea **más alto que ancho**.
- **Estado:** Aplicado — pendiente de validación visual por la usuaria (`gui/src/components/ModuleNode.tsx`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### J. Simplificación y edición en línea de nodos de registros y bus (`ModuleNode`, `CircuitCanvas`, `circuit-canvas.css`)
- **Nodos de registros (`AR`, `PC`, `DR`, `AC`, `IR`, `TR`, `SP`):**
  - Mostrar únicamente las siglas del registro (`AR`, `PC`, `DR`, `AC`, `IR`, `TR`, `SP`), retirando la etiqueta superior (`REGISTER`), los subtítulos (`12 bits`, `16 bits`, `S_SP → AR`) y la línea de valor (`000h`, `0000h`), ya que dichos valores se inspeccionan en la pestaña **Registros**.
  - Permitir editar el nombre del registro directamente en el nodo mediante **doble clic**, habilitado únicamente en **Modo Edición**.
- **Nodo de bus (`CTRL_BUS · 16b`):** simplificar a **`BUS`**, retirando la etiqueta superior y el subtítulo.
- **Dimensiones compactas:** reducir el ancho/largo de estos nodos para que resulten más compactos en el lienzo.
- **Estado:** Aplicado — pendiente de validación visual por la usuaria (`gui/src/components/ModuleNode.tsx`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### K. Paleta jerárquica como navegador de niveles (`ComponentPalette`, `ModuleNode`, `CircuitCanvas`, `App`)
- **Paleta de componentes (`ComponentPalette`):** ampliar el panel a `188px`; mostrar **Módulos** únicamente en la vista **Computadora** (`mode === 'cpu'`) como navegador jerárquico entre los niveles de detalle de `PC`, `Bus` y `Registros` (sin añadir nodos al lienzo y sin barra flotante de retorno); reemplazar los triángulos de colapsado por círculos indicadores encendidos (`.palette-dot.on`) cuando la sección está comprimida; y retirar la extensión `.circ` de todos los nombres visibles.
- **Preservación de nodos, compuertas de 2 entradas y control `CLK` (`ModuleNode`, `circuit-canvas.css`):** retirar el texto superior de familia (`REGISTER`, `BUS`, `LOGIC`, etc.) y el botón en los nodos, conservando el estilo base original del panel de computadora (`width: 210px`) junto con los ajustes **I** y **J**; dotar a las compuertas ANSI de 2 entradas (`AND`, `OR`, `XOR`, `NAND`, `NOR`) de dos handles izquierdos (`a` al `30%`, `b` al `70%`); e incorporar botón `ON`/`OFF` en la señal de reloj (`CLK`) de los subcircuitos (véase [[Etapa 3B PC]]).
- **Estado:** Aplicado — pendiente de validación visual por la usuaria (`gui/src/components/ComponentPalette.tsx`, `gui/src/components/ModuleNode.tsx`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/circuit-canvas.css`, `gui/src/App.tsx`, `gui/src/data/cpuSubcircuits.ts`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:17:16 -05:00 -->

# Revisión 3

### L. Vista inicial de la aplicación (`App.tsx`)
- **Tema inicial:** se conserva el tema oscuro como estado inicial de la interfaz.
- **Vista inicial:** se sustituye el lienzo en blanco por la vista **Computadora** como estado inicial de `workspaceView`.
- **Estado:** Aplicado (`gui/src/App.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### M. Filtro hexadecimal de memoria (`MemoryStackPanel`, `panels.css`)
- **Filtrado por dígitos:** un dígito filtra las filas que inician con ese valor; dos dígitos señalan la fila exacta; tres dígitos localizan la dirección de 12 bits correspondiente, resaltan la celda y desplazan la vista hacia ella.
- **Compatibilidad:** los prefijos `0x` y el sufijo `h` se normalizan antes de filtrar; para entradas de cuatro o más caracteres se mantiene la búsqueda por dirección o valor.
- **Estado:** Aplicado (`gui/src/components/MemoryStackPanel.tsx`, `gui/src/components/panels.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### N. Modo de interacción permanente en la computadora (`CircuitCanvas`)
- **Bloqueo de edición:** la vista **Computadora** inicia y permanece en **Modo Interacción**; el icono de **Modo Edición** permanece deshabilitado, el icono de **Modo Interacción** se muestra activo y cualquier intento de cambio de modo queda bloqueado.
- **Estado:** Aplicado (`gui/src/components/CircuitCanvas.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### O. Panel izquierdo de E/S de la computadora (`ComponentPalette`, `App`, `circuit-canvas.css`)
- **Contenido:** se retira el título **Componentes** y las secciones **Compuertas** y **E/S** de la vista **Computadora**. En su lugar se presenta, en orden, la etiqueta **Teclado**, un campo de texto, la etiqueta **Impresora-** y una etiqueta de texto con el contenido de `OUTR`.
- **Ancho:** el panel izquierdo de la vista **Computadora** se reduce de `188px` a `calc(188px * 0.8)`, equivalente a una reducción del 20 %.
- **Alcance:** el campo de teclado conserva el texto introducido durante la sesión; la impresora refleja el valor `OUTR` del estado de simulación y no modifica el código assembler.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/App.tsx`, `gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa). Pendiente de validación visual por la usuaria.

<!-- Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:30:12 -05:00 -->

# Revisión 4

### P. Etiqueta de impresora (`ComponentPalette`)
- **Corrección:** la etiqueta izquierda de la vista **Computadora** ahora dice **Impresora** y no **Impresora-**.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`). Sin compilación: la usuaria indicó esperar al siguiente grupo de instrucciones.

### Q. Encabezado de la computadora (`ComponentPalette`, `circuit-canvas.css`)
- **Jerarquía:** **Computadora** ahora aparece como título fijo; se elimina su botón plegable.
- **Elementos contraíbles:** se conservan los subgrupos con botón y punto indicador; las entradas simples permanecen como botones de selección.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/components/circuit-canvas.css`). Sin compilación: la usuaria indicó esperar al siguiente grupo de instrucciones.

### R. Nombre del registro (`ComponentPalette`, `cpuSubcircuits`)
- **Etiqueta:** se sustituye **Registro 4 bits** por **Reg 4bits** en el panel izquierdo y en el nombre del subcircuito.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/data/cpuSubcircuits.ts`). Sin compilación: la usuaria indicó esperar al siguiente grupo de instrucciones.

### S. Ancho del panel izquierdo (`circuit-canvas.css`)
- **Reducción:** el ancho de la paleta en vista **Computadora** pasa de `150.4px` a `135.36px`, equivalente a un 10 % adicional respecto al ajuste anterior.
- **Estado:** Aplicado (`gui/src/components/circuit-canvas.css`). Sin compilación: la usuaria indicó esperar al siguiente grupo de instrucciones.

<!-- Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:42:12 -05:00 -->

# Revisión 5

### T. Ancho del lienzo libre (`circuit-canvas.css`)
- **Igualdad:** la paleta de **Lienzo libre** usa el mismo ancho de la vista **Computadora** (`135.36px`).
- **Estado:** Aplicado (`gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### U. Combinacionales (`ComponentPalette`)
- **Siglas:** `Sum`, `Res`, `Cod` y `Dec` sustituyen a **Sumador**, **restador**, **codificador** y **decodificador** respectivamente.
- **Agrupación:** **Sumadores**; **Codificadores y decodificadores**; **MUX y DEMUX**.
- **Orden:** MUX aparece antes que DEMUX y los elementos de menor tamaño se listan primero dentro de cada agrupación.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### V. Secuenciales (`ComponentPalette`)
- **Flip-Flops:** agrupación con elementos denominados `FF-` más el tipo correspondiente.
- **Registros:** agrupación titulada **Registros** con elementos denominados `Reg` más el texto restante.
- **Contador:** tercera agrupación de la sección **Secuenciales**.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### W. Módulos replicados desde PC (`ComponentPalette`)
- **Fuente:** los módulos de **Lienzo libre** se derivan de los mismos datos de navegación de la computadora (`General`, `UNDCTRL`, `RAM`, `ALU`, `Bus`, `Registros`).
- **Disponibilidad:** se encontró información para los elementos publicados, por lo que no se dejaron entradas pendientes.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### X. Acciones de la paleta (`ComponentPalette`, `circuit-canvas.css`)
- **Iconos:** **Crear caja negra** se representa con un botón `+` en cuadrado y **Limpiar lienzo** con un tacho.
- **Tooltip:** al pasar el cursor sobre cada icono se muestra el nombre descriptivo anterior mediante `title`/`aria-label`.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

<!-- Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:50:49 -05:00 -->

# Revisión 6

### Y. Uniformidad de `bit`/`bits` (`ComponentPalette`, `cpuSubcircuits`)
- **Normalización:** las etiquetas visibles usan `bit` y `bits` en minúsculas; se eliminan `Bit` y `Bits` de nombres y ayudas de módulos.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/data/cpuSubcircuits.ts`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### Z. Ancho de la paleta (`circuit-canvas.css`)
- **Aumento:** el ancho pasa de `135.36px` a `138.0672px`, un 2 % adicional para evitar el desbordamiento de **Combinacionales**.
- **Estado:** Aplicado (`gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### AA. Centrado de iconos (`ComponentPalette`, `circuit-canvas.css`)
- **Compuertas:** se corrige el selector `.palette-btn-icon` para centrar las imágenes ANSI dentro del botón.
- **Acciones:** los iconos `+` y tacho quedan centrados dentro de sus botones.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### AB. Orden del encabezado y reloj (`ComponentPalette`, `ModuleNode`)
- **Orden:** los símbolos de crear caja negra y limpiar lienzo aparecen antes del texto **Componentes**.
- **Reloj:** el elemento del panel se denomina **CLK** y la cuña de reloj de los FF usa `CLK` como etiqueta accesible.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/components/ModuleNode.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

<!-- Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 03:56:04 -05:00 -->

# Revisión 7

### AC. Módulos precisos del lienzo libre (`ComponentPalette`)
- **Reducción:** el panel **Módulos** conserva únicamente `UNDCTRL`, `ALU16bits` y `Bus16bits`; se eliminan **General**, **RAM**, **Registros** y las variantes internas.
- **Precisión:** cada módulo conserva entradas y salidas explícitas y se presenta como caja negra mediante puertos personalizados.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### AD. Centrado de acciones (`circuit-canvas.css`)
- **Fila:** los botones de crear caja negra y limpiar lienzo quedan centrados dentro de la fila que ocupan.
- **Estado:** Aplicado (`gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### AE. Advertencias del circuito combinacional (`CircuitCanvas`)
- **Condición:** la evaluación y sus advertencias solo se activan cuando existe al menos un pin de entrada conectado y un pin de salida conectado al circuito combinacional.
- **Limpieza:** al retirar alguna de esas conexiones se limpian el resultado y la advertencia previa.
- **Estado:** Aplicado (`gui/src/components/CircuitCanvas.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### AF. Ancho de la sección izquierda (`circuit-canvas.css`)
- **Confirmación:** la paleta mantiene el ancho aumentado de `138.0672px`, equivalente al incremento del 2 % solicitado sobre `135.36px`.
- **Estado:** Aplicado (`gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

<!-- Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 04:00:29 -05:00 -->

# Revisión 8

### AG. Eliminación de la sección Módulos (`ComponentPalette`)
- **Alcance:** se elimina la sección **Módulos** del panel de **Lienzo libre**; la navegación de módulos de la vista **Computadora** permanece intacta.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

<!-- Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 04:04:25 -05:00 -->

# Revisión 9

### AH. Centrado de `CLK` (`ComponentPalette`, `circuit-canvas.css`)
- **Ubicación:** el botón `CLK` del panel de **Lienzo libre** centra su texto dentro del control.
- **Estado:** Aplicado (`gui/src/components/ComponentPalette.tsx`, `gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

### AI. Ancho de la paleta izquierda (`circuit-canvas.css`)
- **Aumento:** el ancho pasa de `138.0672px` a `151.87392px`, un 10 % adicional.
- **Estado:** Aplicado (`gui/src/components/circuit-canvas.css`). Compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, salida exitosa).

<!-- Responsable: Lesly Muñoz | Agente: Opencode | Modelo: opencode/big-pickle | Fecha: 2026-12-16 04:07:04 -05:00 -->
