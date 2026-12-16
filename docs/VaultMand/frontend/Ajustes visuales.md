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
