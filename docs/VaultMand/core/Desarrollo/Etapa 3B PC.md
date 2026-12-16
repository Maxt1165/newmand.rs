---
tags:
  - gui
  - pc
  - subcircuitos
  - newmand-rs
estado: borrador
---
# Etapa 3B — PC y Jerarquía de Subcircuitos

Registro de definiciones y avances para la evolución del lienzo y la vista de computadora (`PC`).

Relacionado: [[Ajustes visuales]] | [[Etapa 3 General]] | [[Editor visual de diagramas]]

## 1. Paleta de componentes (`ComponentPalette`)

- **Ancho ampliado:** ampliar el ancho del panel **Componentes** (de `148px` a `188px`) para que los grupos y botones no se vean ajustados ni reducidos.
- **Compuertas:** desplegada (larga) por defecto, pero **contraíble/comprimible** mediante encabezado interactivo, con distribución en **dos compuertas por fila** (`AND`/`NAND`, `OR`/`NOR`, `NOT`/`XOR`).
- **E/S:** `Pin IN` y `Pin OUT` dispuestos **juntos en una misma fila** y en sección **contraíble/comprimible**.
- **Módulos:** replicar la lógica modular de `PC.circ` (`D:\Users\LeslyMuñoz\Documents\UNP_2024_2029\CICLO_VI\Arquitectura de computadores\LOGISIM\Diagramas\PC.circ`), permitiendo navegar hacia sus componentes internos al hacer clic. 

## 2. Navegación jerárquica basada en `PC.circ`

En `PC.circ`, la computadora se compone de módulos de nivel superior conectados entre sí:
- **Unidad de Control (`UC` / `UNDCTRL`):** proveniente de `UndCtrl.circ`.
- **Registros (`RegLCI12Bits`, `RegLCI16Bits`):** `AR_12`, `PC_12`, `DR_16`, `AC_16`, `IR_16` (más `TR_16` y `SP_12` en `NewMand.rs`), provenientes de `Registros.circ`.
- **ALU (`ALU16Bits` / `ALU_16`):** proveniente de `ALU.circ`.
- **Bus común (`Bus16Bits` / `CTRL_BUS`):** proveniente de `Bus.circ`.
- **RAM (`4096 × 16`)**, **Reloj (`Clock`)**, **LEDs `T0..T5`/`T7`**, **Splitters** y compuertas de control.

La navegación busca que, al hacer clic sobre un módulo en la vista general (`PC`), se descienda a sus subcircuitos y componentes más pequeños (con ruta de regreso / *breadcrumb*). y esa jerarquia de archivos se refleja en la sección Modulos


## 3. Decisiones cerradas

1. **Interacción de entrada al subcircuito:** mediante un **botón dedicado** en el nodo de la vista **Computadora** (sin interferir con la selección ni con el doble clic de edición de nombre).
2. **Alcance de la sección Módulos en la paleta:** estructura **jerárquica** que refleja la organización de archivos de `PC.circ`, incluyendo los módulos principales (`UNDCTRL`, `ALU`, `BUS`, `Reg 12b`, `Reg 16b`, `RAM`, `SP`, `SC`) y sus subcomponentes (`Flip-Flop D`, `MUX`, `Sumador`, `Decodificador`, etc.).
3. **Comportamiento dentro del subcircuito:** vista de **solo inspección en vivo**, reflejando las señales activas desde `EstadoSimulacion` (con barra de ruta / *breadcrumb* para regresar al nivel superior).
4. **Profundidad e implementación progresiva:** jerarquía completa `PC` → módulo (`UNDCTRL` / `BUS` / `ALU` / `Reg`) → subcomponentes / compuertas lógicas, implementada **paso a paso** y validada por etapas.

## 4. Implementación y validación

- **Paleta jerárquica y navegador de niveles (`gui/src/components/ComponentPalette.tsx`, `gui/src/App.tsx`, `gui/src/components/circuit-canvas.css`):**
  - Ancho del panel **Componentes** ampliado de `148px` a `188px`.
  - Círculos indicadores en encabezados que se encienden (`.palette-dot.on`) cuando la sección o subgrupo está comprimido, reemplazando los triángulos.
  - Sección **Compuertas** desplegada por defecto, contraíble y distribuida en 2 compuertas por fila (`AND`/`NAND`, `OR`/`NOR`, `NOT`/`XOR`).
  - Sección **E/S** contraíble con `Pin IN` y `Pin OUT` juntos en una fila.
  - Sección **Módulos** visible únicamente en la vista **Computadora** (`mode === 'cpu'`), actuando como **selector de niveles de detalle** (sin insertar nodos en el lienzo ni añadir botones en los nodos de `PC`), organizado sin extensión `.circ` en tres bloques: **PC** (`Vista general PC`, `UNDCTRL`, `RAM`, `ALU`), **Bus** (`Bus16Bits`, `Bus8Bits`) y **Registros** (siglas limpias sin paréntesis: `AR`, `PC`, `DR`, `AC`, `IR`, `TR`, `SP`, más `Registro 4 bits`).
- **Estilo del panel de computadora y símbolos estándar (`gui/src/components/ModuleNode.tsx`, `gui/src/components/circuit-canvas.css`):**
  - Conservado el estilo base original de los nodos del panel de computadora (`width: 210px`), retirando únicamente las etiquetas textuales de familia (`REGISTER`, `BUS`, `LOGIC`, etc.) y manteniendo los ajustes aprobados **I** y **J**.
  - Eliminada la etiqueta inferior `.canvas-hint` (`Modo Edición` / `Modo Interacción`) que cubría la esquina inferior izquierda del lienzo.
  - Símbolo estándar **IEEE 91 / IEC 60617** para `J-K Flip-Flop` (`J`, `▷`, `K` a la izquierda; `Q`, `Q̄` a la derecha y estado `0`/`1`) y formas diferenciadas para `MUX` (`shape-mux`) y `Splitter` (`shape-splitter`).
  - Pin compacto **`CLK`** (sin `0`/`1`, inicializado en reposo `OFF`, con botón `ON`/`OFF` bloqueado en **Modo Edición**).
- **Subcircuitos de la vista Computadora (`gui/src/data/cpuSubcircuits.ts`, `gui/src/components/CircuitCanvas.tsx`, `gui/src/components/ModuleNode.tsx`):**
  - Navegación multinivel controlada directamente desde la sección **Módulos** en la paleta izquierda bajo principio de **caja negra** en niveles superiores (donde cada módulo expone entradas/salidas en vivo reflejando la ejecución real de `crates/core` mediante `EstadoSimulacion`, sin flujos animados mientras no existan ciclos ejecutados ni activación manual de `CLK`).
  - Compuertas ANSI de 2 entradas (`AND`, `OR`, `XOR`, `NAND`, `NOR`) dotadas de **2 handles de entrada** (`id="a"` al `30%` y `id="b"` al `70%`) y `NOT` con 1 entrada (`id="in"`), conectados con `targetHandle` en los subcircuitos.
  - **Paso 1 completado — Réplica de `Bus` (`Bus16Bits` → `Bus8Bits`):**
    - `Bus16Bits`: 8 canales de 16 bits (`0: Ninguno` a `7: M[AR]`), selector `S[2:0]`, 4 instancias reutilizadas de `Bus8Bits` (`Byte bajo/alto 0–3` y `4–7`), splitters y `MUX 2×1 (16b)`.
    - `Bus8Bits`: 4 entradas de 8 bits, selector `S[1:0]`, 8 multiplexores `MUX 4×1 (1b)` (`b0..b7`) y salida de 8 bits en vivo.
  - **Paso 2 completado — Réplica de `Registros` (`RegLCI12Bits` / `RegLCI16Bits` → `Registro 4 bits` → compuertas ANSI + `J-K Flip-Flop`):**
    - Constructores reutilizables comunes para `AR`, `PC`, `SP` (12 bits) y `DR`, `AC`, `IR`, `TR` (16 bits).
    - Nivel `RegLCI12Bits`/`RegLCI16Bits`: pines `clear`, `load`, `inc`, pin compacto `CLK`, compuertas ANSI (`NOT`, `AND` de 2 entradas encadenadas), splitters, `MUX 2×1` en `AR` y 3 o 4 cajas negras `Registro 4 bits`.
    - Nivel `Registro 4 bits`: separación estricta entre los pines de control (`clear`, `load`, `inc`) conectados a la lógica combinacional (`NOT`, `AND`, `OR` de 2 entradas) y el pin `CLK` conectado exclusivamente a los `4 × J-K Flip-Flop` (símbolo IEEE `J`/`▷`/`K`), con pines `Pin OUT` en vivo.
  - **Flip-flops de apoyo separados en `UNDCTRL` (`control`):** los 7 flip-flops (`I`, `E`, `IEN`, `FGI`, `FGO`, `R`, `H`) se muestran de forma individual con representación estándar de Flip-Flop (`shape-ff`) sin detallar sus compuertas internas.
  - **Estructura interna de `RAM` (`memory`):** entrada `AR[11:0]` → `Decodificador 12×4096`, señales `M_R`/`M_W`, bloque `RAM 4096 × 16` con partición `Programa / Datos` vs `Zona de Pila` (`SP`), entrada desde Bus y salida al Bus (`S=111`).
  - **Motor esquemático fiel directo desde `.circ` (`gui/src/lib/logisimCirc.ts`, `gui/src/components/CircSchematicView.tsx`, `gui/src/data/circDiagrams.ts`, `gui/src/data/circ/*.circ`):**
    - Se incorporan directamente los cinco archivos XML de Logisim-evolution (`PC.circ`, `UndCtrl.circ`, `ALU.circ`, `Bus.circ`, `Registros.circ`) en `gui/src/data/circ/`, analizados mediante `parseLogisimCircXml` y evaluados red por red en tiempo real con `evaluateCircDiagram` a partir de `EstadoSimulacion`.
    - **Vista `Computadora → General` (`PC.circ`):** renderiza `UNDCTRL`, `RAM 4096 × 16`, `AR_12`, `PC_12`, `DR_16`, `AC_16`, `IR_16`, `ALU_16`, `CTRL_BUS`, LEDs `T0..T5`, `CLK`, `RST` y el decodificador de mnemónico con flujo de señales en vivo; cada bloque navega a su subcircuito al hacer clic.
    - **Enlace directo `RAM` → pestaña `Memoria` (`gui/src/App.tsx`):** al seleccionar `RAM` desde la paleta **Módulos** o desde el bloque `RAM` en `General`, el panel derecho cambia automáticamente a la pestaña **Memoria**.
    - **Jerarquía completa de `ALU` (`ALU.circ`):** sección propia **ALU** en la paleta (`ALU16Bits` → `ModALU4Bits` → `ALU1Bit`), con navegación por clic desde `ALU16Bits` hacia `ModALU4Bits` y pines interactivos (`A`, `S`, `T`, `N`, bits de entrada).
    - **Jerarquía completa de `Bus` (`Bus.circ`):** `Bus16Bits` → `Bus8Bits` con multiplexores, splitters y flujo de canal activo en vivo.
    - **Jerarquía completa de `Registros` (`Registros.circ`):** `RegLCI12Bits` (`AR`, `PC`, `SP`) y `RegLCI16Bits` (`DR`, `AC`, `IR`, `TR`) → `ModReg4Bits` (4 × `J-K Flip-Flop` + compuertas de control `clear`, `load`, `inc`, `clk` clicables).
    - **Interactividad directa en pines 1-bit (`CircSchematicView.tsx`):** los pines `CLK`, `Reset`/`RST`, `clear`, `load`, `inc` y selectores de `ALU` responden al clic directo sobre el esquema para inspeccionar transiciones en vivo, manteniendo intacto el **Lienzo libre** (`initialPreset === 'empty'`).
    - **Ajustes visuales y de jerarquía aplicados:** paleta de colores del visor `.circ` unificada con los tokens `--nm-*` del tema Blueprint Académico (claro y oscuro); eliminadas las etiquetas flotantes externas de los diagramas y los valores internos dentro de los registros en `General` (conservando la cantidad de bits `AR_12`, `PC_12`, `DR_16`, `AC_16`, `IR_16`, `ALU_16`); sección **Módulos** renombrada a **Computadora** con `General`, `UNDCTRL` y `RAM` al mismo nivel que `ALU`, `Bus` y `Registros`; en **`RAM`** se limpia el lienzo para dejar únicamente la pestaña **Memoria** a la derecha; y los pines `CLK` y `RST`/`Reset` invocan directamente `stepClock` y `resetSimulation` de `crates/core` cuando el puente Tauri está conectado.
- **Validación:** compilación y tipado verificados mediante `pnpm --dir gui build` (`tsc -b && vite build`, exitoso en `6.32s`) y `cargo check -p newmand-core -p newmand-asm`. Pendiente de validación visual por la usuaria.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:50:59 -05:00 -->
<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:39:00 -05:00 -->
<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:17:00 -05:00 -->
<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 23:28:00 -05:00 -->
