---
tags:
  - ruta-de-trabajo
  - organizacion
  - newmand-rs
estado: borrador
---
   # Ruta de Trabajo — Lesly y Ariana

Planificación secuencial por etapas para el desarrollo. Ambas integrantes inician en la Etapa 0 (alineación y contratos previos), abordan primero el núcleo de simulación (`crates/core`) en la Etapa 1 y, tras validar sus pruebas, pasan en conjunto a la capa de comunicación (`tauri/`) e interfaz gráfica (`gui/`) en la Etapa 2. 

El módulo **Stack / `SP`** se divide entre la capa de hardware/datos (Bloque 1A) y la capa de control/RTL (Bloque 1B). La asignación específica de cada bloque queda abierta para decisión conjunta.

Relacionado: [[Indice]] | [[general/Arquitectura Propuesta]] | [[core/Arquitectura Computadora Basica]] | [[core/Repertorio de Instrucciones (ISA)]] | [[frontend/stack]]

## Etapa 0 — Alineación y contratos previos *(Lesly)*

Etapa previa de diseño en la que se acuerdan las reglas técnicas y los formatos de intercambio antes de escribir código, evitando retrabajos e incompatibilidades entre `crates/core`, `crates/asm`, `tauri/` y `gui/`.

### Bloque 0A — Diseño de hardware de la Pila y su ISA 

Definición arquitectónica de cómo opera la pila dentro del procesador y qué instrucciones nuevas incorpora el repertorio, asegurando coherencia entre el hardware simulado y las secuencias RTL.

Detalles : [[Etapa 0 Pila]]

- [x] Cerrar las 4 decisiones abiertas del módulo **Stack / `SP`** en [[core/Arquitectura Computadora Basica]]:
  - **Ubicación de la pila:** definir si la pila vive en una zona reservada dentro de la memoria principal de `4096` palabras o en un arreglo de memoria independiente dedicado al hardware de pila.  ==🟢DECISIÓN: Vive en una zona en la memoria.== 
  - **Ancho y crecimiento de `SP`:** establecer cuántos bits tiene el registro `SP` y si al hacer `PUSH` el puntero incrementa o decrementa. ==🟢DECISIÓN: Tiene 12 bits como PC, y con PUSH su puntero decrementa.== 
  - **Conexión al bus común:** decidir si `SP` se conecta al bus común usando el código actualmente libre `000` del selector `S2 S1 S0`, ampliando el selector de bus o empleando una ruta de datos directa. ==🟢DECISIÓN: Se conecta SP a AR con un multiplexor de 2 x 1 que deje entrar la dirección ya sea del bus o de SP== 
  - **Umbrales de error:** fijar la condición exacta en la que el núcleo debe detenerse y reportar *Stack Overflow* (pila llena) y *Stack Underflow* (pila vacía).  ==🟢DECISIÓN: Límite por configuración con valor por defecto modificable== 
- [x] Acordar con Max las instrucciones de pila en [[core/Repertorio de Instrucciones (ISA)]]:
  - Seleccionar los nemónicos finales (`PUSH`, `POP`, `CALL`, `RET` u otros equivalentes) para que el ensamblador (`crates/asm`) y el simulador (`crates/core`) utilicen el mismo repertorio. ==🟢DECISIÓN:  Son PSH, POP, BSS, RET== 
  - Asignar el código binario y hexadecimal de 16 bits de cada instrucción nueva (aprovechando bits libres del formato o una codificación propia). ==🟢DECISIÓN:  F008 - PSH, F004 - POP, F002 - RET, F001 - BSS== 
  - Redactar la secuencia de microoperaciones RTL que ejecuta cada instrucción de pila paso a paso según los tiempos `T0..T15`. ==🟢DECISIÓN:  Revisar el apartado 5 del repertorio== 

### Bloque 0B — Contratos de datos en Rust y guía del MVP  

Definición de las estructuras de intercambio entre el núcleo, el puente Tauri y la interfaz gráfica, junto con la guía de arranque y los criterios de validación del primer MVP en `crates/core`.

Revisar : [[core/inicio]]
- [x] Definir los tipos de frontera compartidos (contratos de datos entre capas):
  - **`EstadoSimulacion`:** estructura de datos que representa la fotografía completa del procesador en un instante (valores de todos los registros, flip-flops de apoyo, memoria, pila y ciclo de reloj) para enviarla desde `crates/core` hacia `tauri/` y `gui/`.
  - **Enum `ErrorNucleo` (`thiserror` + `serde::Serialize`):** catálogo tipado de errores que el núcleo puede detectar y serializar hacia la interfaz (por ejemplo, *Stack Overflow*, *Stack Underflow*, contención de bus o dirección inválida), incluyendo metadatos útiles como el valor de `SP` o el componente afectado.
  - **Esquema `.ron`:** estructura de los archivos legibles en formato *Rusty Object Notation* para guardar y cargar circuitos (componentes, coordenadas en el canvas y conexiones) junto con estados iniciales de memoria.
- [x] Documentar el punto de partida y los criterios del primer MVP en [[core/inicio]]:
  - Registrar la guía inicial de compilación y pruebas de `crates/core`, junto con el criterio de aceptación del primer hito: introducir secuencias binarias de forma manual hacia la Unidad de Control, ejecutar los pulsos de reloj y verificar mediante salida en consola y `cargo test` la transición correcta de registros y señales.

### Validación conjunta (Lesly, Ariana y Max)

- [x] Realizar una revisión cruzada entre los resultados del Bloque 0A y del Bloque 0B para confirmar que `ErrorNucleo` refleje exactamente los umbrales definidos para `SP` y que la codificación de instrucciones coincida con `crates/asm`.

## Etapa 1 — Núcleo de simulación (`crates/core`)

### Bloque 1A — Datapath y hardware de Pila / `SP` *(Ariana)*

Construcción de los componentes pasivos y operativos del procesador en Rust puro: memoria, registros, bus de datos, operaciones de la ALU y la estructura física/lógica de la pila con sus validaciones de límite.

Detalles: [[Etapa 1A]]

- [x] Modelar señales lógicas, reloj y compuertas base.
- [x] Implementar memoria principal (`4096 × 16` bits, direccionamiento `AR[11:0]` y señales `M_R`, `M_W`).
- [x] Implementar registros del procesador (`DR`, `AR`, `AC`, `IR`, `PC`, `TR`, `INPR`, `OUTR`) con controles `L`, `C`, `I`.
- [x] Implementar flip-flops de estado (`I`, `E`, `IEN`, `FGI`, `FGO`, `R`, `H`).
- [x] Implementar bus común de 16 bits con selector `S2 S1 S0` y verificación de contención de bus.
- [x] Implementar la Unidad Aritmético Lógica (`ALU`: `AND`, `ADD`, `LDA`, `CMA`, `CIR`, `CIL`, `INP` y acarreo `E`).
- [x] Implementar la estructura de hardware del módulo **Stack** y el registro **`SP`** (almacenamiento, conexión al bus, operaciones base `push`/`pop` y detección tipada de *Stack Overflow* y *Stack Underflow*).
- [x] Redactar y validar pruebas unitarias (`cargo test`) para registros, memoria, bus, ALU y límites de la pila.

### Bloque 1B — Unidad de Control, RTL de Pila y persistencia `.ron` *(Lesly)*

Implementación del cerebro secuencial del procesador que coordina el ciclo de instrucción e interrupción, ejecuta las microoperaciones RTL (incluidas las de pila sobre el módulo del Bloque 1A) y gestiona la lectura/escritura de archivos `.ron`.

Detalles: [[Etapa 1B]]

- [x] Implementar el contador de secuencia (`SC`, señales `T0..T15`) y el decodificador de operación (`D0..D7`).
- [x] Implementar el ciclo de búsqueda y decodificación (`T0..T3`, direccionamiento directo e indirecto) y el ciclo de interrupción (`R = 1`).
- [x] Implementar las secuencias RTL de instrucciones de referencia a memoria (IRM: `AND`, `ADD`, `LDA`, `STA`, `BUN`, `BSA`, `ISZ`).
- [x] Implementar las secuencias RTL de instrucciones de referencia a registro (IRR: `CLA`–`HLT`) y de entrada/salida (IES: `INP`–`IOF`).
- [x] Integrar en la Unidad de Control las secuencias RTL de las instrucciones de pila (`PSH`, `POP`, `BSS`, `RET`) consumiendo el módulo **Stack / `SP`** del Bloque 1A.
- [x] Implementar serialización y deserialización `.ron` (`serde` + `ron`) para esquemas de circuitos y estados iniciales de memoria, con archivos base en `examples/`.
- [x] Validar el primer MVP ingresando secuencias binarias a la Unidad de Control y verificando las transiciones mediante `cargo test` y salida por consola.

## Etapa 2 — Puente IPC (`tauri/`) y Capa visual (`gui/`)

### Arranque conjunto (Lesly y Ariana, en coordinación con Max)

Puesta en marcha inicial del entorno de escritorio y web para conectar el backend en Rust con la interfaz en React/TypeScript mediante un primer comando de prueba funcional.

- [x] Habilitar `tauri/` en `Cargo.toml` e inicializar la estructura del proyecto Tauri v2.
- [x] Inicializar la aplicación frontend en `gui/` (Vite, React 19, TypeScript, Tailwind CSS v4 y `pnpm`) según [[frontend/stack]].
- [x] Validar un comando IPC mínimo entre `gui/` y `tauri/` conectado al núcleo `crates/core`.

### Bloque 2A — Puente IPC y Canvas de circuitos *(Lesly Muñoz; base visual de Ariana Martinez)*

Desarrollo de la comunicación entre la interfaz y el núcleo en Tauri, junto con el lienzo interactivo donde se visualizan los componentes digitales, el flujo de señales y el resaltado de fallos.

Detalles: [[Etapa 2A]]

- [x] Exponer comandos IPC en `tauri/` con estado concurrente (`Mutex`) y retorno tipado `Result<EstadoSimulacion, ErrorNucleo>` (`step_clock`, `reset`, `load_program`, `save_circuit`, `load_circuit`).
- [x] Implementar el canvas interactivo de circuitos en `gui/` con `@xyflow/react` (zoom, pan y cuadrícula).
- [x] Crear nodos personalizados para compuertas, registros, memoria, ALU, bus común y módulo **Stack / `SP`**.
- [x] Conectar visualmente cables y nodos de forma reactiva al estado lógico (`0`/`1`) de cada pulso de reloj.
- [x] Resaltar visualmente en el canvas los componentes afectados ante errores reportados por `crates/core`.

### Bloque 2B — Paneles de depuración, controles e integración visual *(Lesly Muñoz; base visual de Ariana Martinez)*

Construcción de los paneles de inspección y control para el usuario final (registros, memoria, pila, reloj, alertas y manejo de archivos `.ron`) y su integración con el editor ASM/IDE desarrollado por Max.

Detalles: [[Etapa 2B]]

- [x] Implementar el panel de inspección en tiempo real de registros (`AC`, `DR`, `AR`, `IR`, `PC`, `TR`, `INPR`, `OUTR`, `SP`) y flip-flops (`I`, `E`, `IEN`, `FGI`, `FGO`, `R`, `H`).
- [x] Implementar el visor de memoria principal (`4096` palabras) y el visor de la pila (*Stack* / `SP`).
- [x] Implementar la barra de control de simulación (paso a paso, ejecutar, pausar, reiniciar) y el panel de alertas de diagnóstico de errores.
- [x] Implementar el flujo de interfaz para abrir y guardar archivos `.ron`.
- [ ] Integrar las vistas con el editor ASM/IDE de Max (editor visual listo; falta conectar la compilación al completar `crates/asm`) y validar el flujo completo con circuitos y programas en `examples/`.

## Etapa 3 — Modos de lienzo, evaluación combinacional y refactorización *(Lesly Muñoz)*

Detalles: [[Etapa 3 General]]

- [x] Incorporar botones de **Modo Edición** y **Modo Interacción** en `CircuitCanvas`, además de alternancia entre **Cargar CPU** y **Lienzo vacío** y tema claro/oscuro.
- [x] Implementar el evaluador combinacional en vivo (`evaluar_circuito` en `crates/core/src/circuito.rs`) para `Pin IN`, `Pin OUT` y compuertas `AND`, `OR`, `NOT`, `XOR` sin señal de reloj.
- [x] Unificar al español los nombres de funciones y métodos en `crates/core` y auxiliares de `tauri/src/main.rs` manteniendo los contratos JSON/RON.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:27:00 -05:00 -->
