// Configuración inicial adaptada del informe de Estadística.
#set document(
  title: "NewMand.rs: Simulador de circuitos digitales y computadora Morris Mano",
  author: (
    "Martinez Albinez, Ariana Karina",
    "Muñoz Alberca, Lesly Yesenia",
    "Olaya Anastacio, Max Alejandro",
  ),
)

#let in-outline = state("no")

#set page(
  paper: "a4",
  margin: (x: 2.54cm, y: 2.54cm),
  header: context {
    if counter(page).get().first() > 2 [
      #set text(8pt, fill: gray)
      #h(1fr)
      NewMand.rs
      #h(1fr)
    ]
  },
  footer: context {
    if in-outline.get() == "si" [
      #set text(9pt, fill: black)
      #h(1fr) #counter(page).display("1")
    ]
  },
)

#set text(font: "IBM Plex Sans", size: 11pt, fill: black, lang: "es")
#set par(
  justify: true,
  leading: 0.9em,
  first-line-indent: (amount: 1.27cm, all: true),
)

// Estilo de títulos (APA 7.ª edición)
#show heading.where(level: 1): it => block(
  width: 100%,
  sticky: true,
  above: 1.2em,
  below: 0.7em,
)[
  #set align(center)
  #set par(first-line-indent: 0pt, justify: false)
  #set text(size: 11pt, weight: "bold")
  #it.body
]

#show heading.where(level: 2): it => block(
  width: 100%,
  sticky: true,
  above: 1.1em,
  below: 0.5em,
)[
  #set align(left)
  #set par(first-line-indent: 0pt, justify: false)
  #set text(size: 11pt, weight: "bold")
  #it.body
]

#show heading.where(level: 3): it => block(
  width: 100%,
  sticky: true,
  above: 0.9em,
  below: 0.4em,
)[
  #set align(left)
  #set par(first-line-indent: 0pt, justify: false)
  #set text(size: 11pt, weight: "bold", style: "italic")
  #it.body
]

// Estilo de bloques de código
#show raw.where(block: true): box.with(
  width: 100%,
  fill: rgb("#f5f5f5"),
  stroke: 0.5pt + rgb("#ddd"),
  radius: 4pt,
  inset: 10pt,
)
#show raw: set text(font: "JetBrains Mono", size: 9pt)

// Sangría francesa para referencias y listas bibliográficas
#let hang(body, indent: 1.27cm, spacing: 1em) = {
  show par: set par(first-line-indent: -indent, leading: spacing)
  pad(left: indent, body)
}

// Estilo de tablas
#set table(stroke: 0.5pt + rgb("#ddd"), align: left)
#show table.cell.where(y: 0): set text(weight: "bold")
#show table.cell: set par(justify: true, first-line-indent: 0pt)

// Formato de títulos de figuras y tablas
#show figure.caption: it => {
  set text(size: 10pt, fill: black)
  set par(first-line-indent: 0pt)
  [
    #set align(left)
    #if it.kind == table [
      *Tabla #it.counter.display()*
    ] else [
      *Figura #it.counter.display()*
    ]
    #linebreak()
    #text(it.body, style: "italic")
  ]
}
#show figure.where(kind: image): set block(width: 100%)
#show figure.where(kind: table): set block(width: 100%, breakable: false)
#show figure.where(kind: image): set figure.caption(position: top)
#show figure.where(kind: table): set figure.caption(position: top)
#show figure.where(kind: table): set figure(gap: 1.2em)

#let tabla-cap(n, t) = block(width: 100%)[
  #set par(first-line-indent: 0pt)
  #v(1em)
  #align(center)[*Tabla #n*]
  #align(center)[#text(style: "italic")[#t]]
  #v(1em)
]

// Recuadro temporal para una imagen o diagrama pendiente
#let imagen-pendiente(t) = block(
  width: 100%,
  height: 5cm,
  fill: rgb("#f5f5f5"),
  stroke: 0.5pt + rgb("#bbb"),
  radius: 4pt,
  align(center + horizon)[#text(fill: gray, style: "italic")[#t]],
)

#let diagrama(img: none, titulo: [], ancho: 24cm, alto: 14cm) = {
  if img == none {
    block(
      width: ancho,
      height: alto,
      fill: rgb("#f5f5f5"),
      stroke: 0.5pt + rgb("#bbb"),
      radius: 4pt,
      align(center + horizon)[#text(fill: gray, style: "italic")[#titulo]],
    )
  } else {
    align(center)[#image(img)]
  }
}

#set math.equation(numbering: "(1)")

#let figura-codigo(caption: [], body) = figure(
  kind: image,
  supplement: [Figura],
  caption: caption,
  {
    set align(left)
    set par(first-line-indent: 0pt, justify: false)
    body
  },
)

// Portada
#align(center)[
  #set par(first-line-indent: 0pt, justify: false)
  #set text(hyphenate: false)

  #grid(
    columns: (1fr, 5fr, 1fr),
    align(top)[
      #image("./assets/logoUNP.png", width: 3cm)
    ],
    align(center)[
      #v(1cm)
      #text(size: 14pt, weight: "bold")[UNIVERSIDAD NACIONAL DE PIURA]
      #v(0.3cm)
      #text(size: 12pt, weight: "bold")[FACULTAD DE INGENIERÍA INDUSTRIAL]
      #v(0.3cm)
      #text(size: 11pt, weight: "bold")[ESCUELA PROFESIONAL DE INGENIERÍA INFORMÁTICA]
    ],
    align(top)[
      #image("./assets/logo-FII.png", width: 3cm)
    ],
  )

  #v(3cm)
  #text(size: 13pt, weight: "bold")[
    NewMand.rs: Entorno educativo de simulación de circuitos digitales y computadora de Morris Mano
  ]

  #v(2cm)
  *AUTOR (ES):*
  #v(0.3cm)
  Martinez Albinez, Ariana Karina
  #linebreak()
  Muñoz Alberca, Lesly Yesenia
  #linebreak()
  Olaya Anastacio, Max Alejandro

  #v(1cm)
  *DOCENTE:*
  #v(0.1cm)
  Pedro Criollo Gonzales

  #v(1cm)
  *CURSO:*
  #v(0.1cm)
  Arquitectura de Computadores
]

#v(4.5cm)
#align(center)[
  #set par(first-line-indent: 0pt, justify: false)
  PIURA - PERÚ
  #linebreak()
  2026-II
]

#pagebreak()

// Índice
#outline(title: [Índice], indent: 1.5em, depth: 3)

#pagebreak()
#in-outline.update("si")


= Introducción

El estudio de la arquitectura de computadores requiere vincular el diseño de circuitos digitales a nivel de compuertas lógicas con el funcionamiento interno de la unidad central de procesamiento y la ejecución de programas en lenguaje ensamblador. En este contexto, el presente trabajo desarrolla NewMand.rs, un entorno educativo de simulación implementado en Rust y Tauri con persistencia en formato `serde`/`ron`, orientado a la Computadora Básica de Morris Mano y ampliado mediante una extensión de pila por hardware con registro puntero de pila (`SP`). La propuesta abarca desde la evaluación combinacional de circuitos elementales hasta la validación mediante pruebas unitarias y escenarios de simulación del impacto de dicha extensión en el manejo de subrutinas complejas.

El problema abordado comprende dos vertientes principales. En primer lugar, en el ámbito formativo se carece de una herramienta unificada que integre en un mismo entorno la construcción de componentes y circuitos digitales con la programación, ensamblado y depuración en lenguaje ensamblador. Habitualmente, el diseño lógico de compuertas, buses y registros se realiza en simuladores separados de los entornos empleados para escribir y ejecutar código ensamblador, lo que fragmenta la comprensión del vínculo directo entre el hardware diseñado y las microoperaciones que ejecuta cada instrucción.

En segundo lugar, la arquitectura original de la Computadora Básica de Morris Mano carece de un puntero de pila (`SP`) y de un espacio de almacenamiento dinámico dedicado al control de ejecución. Esta ausencia impone restricciones severas ante subrutinas anidadas y recursivas, dado que la instrucción `BSA` almacena la dirección de retorno en una única celda fija de memoria y cualquier invocación posterior sobrescribe el retorno previo. De manera análoga, el mecanismo original de interrupciones guarda el contador de programa (`PC`) en la dirección fija `000h` y deshabilita nuevas interrupciones, impidiendo el anidamiento ordenado de rutinas de servicio sin pérdida de estado.

Ante estas limitaciones, la incorporación de un módulo de pila por hardware en memoria principal junto con el entorno NewMand.rs se justifica por su aporte académico y pedagógico, al permitir observar de forma integrada cómo las decisiones microarquitectónicas habilitan estructuras de control modernas. El alcance del proyecto cubre desde el diseño e interconexión de compuertas lógicas con evaluación combinacional en vivo hasta la simulación completa de la CPU extendida con pila (`PSH`, `POP`, `RET` y `BSS`), respaldada por un ensamblador propio, un editor IDE integrado y paneles de inspección en tiempo real de registros, Flip-flops de apoyo y memoria principal.
#pagebreak()
= Objetivos

== Objetivo general
// Indicaciones: Diseñar, simular e implementar un módulo de pila por hardware (`SP`) para la arquitectura de Morris Mano, integrado en el entorno educativo `NewMand.rs`.

== Objetivos específicos
// Indicaciones: Extender el datapath y el ISA con instrucciones de pila; implementar el núcleo de simulación y ensamblador en Rust; construir la interfaz gráfica interactiva en Tauri/React; validar el impacto en subrutinas complejas.



#pagebreak()
= Marco teórico

== Computadora Básica de Morris Mano

=== Memoria, registros y flip-flops de apoyo
// Indicaciones: Memoria principal `4096 × 16` bits (`000h`–`FFFh`), registros (`DR`, `AR`, `AC`, `IR`, `PC`, `TR`, `INPR`, `OUTR`) con controles `L`/`C`/`I`, y Flip-flops de apoyo (`I`, `E`, `IEN`, `FGI`, `FGO`, `R`, `H`).

=== Bus común, ALU y Unidad de Control
// Indicaciones: Bus común de 16 bits (`S2 S1 S0`), operaciones de la ALU y acarreo `E`, contador de secuencia (`SC`, `T0..T15`) y decodificador (`D0..D7`).

=== Repertorio de instrucciones y ciclos
// Indicaciones: Formato de 16 bits, grupos IRM, IRR e IES, ciclo de búsqueda/decodificación (`T0..T3`), direccionamiento directo/indirecto y ciclo de interrupción (`R = 1`).

== Pila por hardware

=== Política LIFO y puntero de pila
// Indicaciones: Funcionamiento LIFO, función de `SP`, almacenamiento uniforme de datos (`AC`) y direcciones de retorno (`PC`), y regla de simetría entre inserción y extracción.

=== Memory Stack frente a Register Stack
// Indicaciones: Comparativa técnica (fidelidad a CPUs comerciales, capacidad, aislamiento, uso del bus y `AR`, complejidad y detección de límites) y sustento de Morris Mano para adoptar Memory Stack.

#pagebreak()
= Extensión microarquitectónica de pila

== Diseño del hardware de pila

=== Organización en memoria y registro SP
// Indicaciones: Región reservada en memoria principal, ancho de 12 bits para `SP`, estado inicial vacío `000h` y crecimiento descendente (decremento modular al apilar).

=== Integración en el datapath
// Indicaciones: Descarte de reutilizar `000` en `S2 S1 S0` o ampliar el selector del bus a 4 bits; conexión directa de `SP` hacia `AR` mediante multiplexor `2×1` de 12 bits controlado por `S_SP`.

=== Límites y detección de desbordamiento
// Indicaciones: Reglas de detección de Stack Underflow (`SP = 000h` al desapilar) y Stack Overflow (frontera inferior configurable, por defecto `F00h`), con detención controlada del procesador.

== Extensión del repertorio de instrucciones

=== Codificación de instrucciones de pila
// Indicaciones: Definición de mnemónicos y códigos de 16 bits: `PSH` (`F008h`), `POP` (`F004h`), `RET` (`F002h`) y `BSS` (`F001h`, 2 palabras).

=== Secuencias RTL y compatibilidad
// Indicaciones: Microoperaciones paso a paso en tiempos `T0..T15` para las cuatro instrucciones y preservación de compatibilidad con el repertorio base (incluida `BSA`).

#pagebreak()
= Arquitectura e implementación de NewMand.rs

== Arquitectura de capas y stack tecnológico
// Indicaciones: Desacoplamiento núcleo-interfaz (`crates/core`, `crates/asm`, `tauri/`, `gui/`) y justificación del stack (Rust, Tauri v2, React 19 + TypeScript, Tailwind CSS v4, `serde` + `ron`, `thiserror`).

== Núcleo de simulación

=== Datapath, Unidad de Control y evaluador combinacional
// Indicaciones: Implementación en Rust puro (`crates/core`) de compuertas lógicas, evaluación combinacional en vivo (`Pin IN`/`Pin OUT`, `AND`, `OR`, `NOT`, `XOR`, `NAND`, `NOR`), registros, bus común, ALU, módulo `Stack`/`SP` y Unidad de Control.

=== Persistencia en formato .ron
// Indicaciones: Esquema de serialización y deserialización (`serde` + `ron`) para circuitos, coordenadas, conexiones y memoria inicial (`examples/`).

=== Contratos de estado y manejo de errores
// Indicaciones: Definición de `EstadoSimulacion` y del enum tipado `ErrorNucleo` (Stack Overflow, Stack Underflow, contención de bus, dirección inválida) serializados hacia la interfaz.

== Ensamblador e intérprete hexadecimal

=== Análisis en dos pasadas y traducción
// Indicaciones: Implementación en `crates/asm` del contador de localización (`LC`), tabla de símbolos, directivas (`ORG`, `INI`, `DEC`, `HEX`, `END`), modos `ASM` y `HEX`, importación de archivos CBMM (RTF) y traducción de `PSH`/`POP`/`RET`/`BSS`.

=== Diagnósticos de compilación
// Indicaciones: Separación entre errores bloqueantes (`ErrorAsm`) y advertencias no bloqueantes (`AdvertenciaAsm`: colisión de memoria, invasión de zona de pila, desbordamiento circular de `LC`).

== Puente IPC e interfaz gráfica

=== Comunicación concurrente en Tauri
// Indicaciones: Comandos IPC en `tauri/` (`step_clock`, `reset`, `load_program`, `save_circuit`, `load_circuit`, ensamblado) con estado protegido por `Mutex` y propagación tipada de errores.

=== Lienzo interactivo de circuitos
// Indicaciones: Implementación con `@xyflow/react`: Modo Edición y Modo Interacción, símbolos ANSI, navegación jerárquica por subcircuitos (`Bus16Bits`, `UndCtrl`, `BusqDec` hasta nivel de compuertas lógicas), control de frecuencia de reloj (`0.25 Hz`–`2048.0 kHz`), deshacer (`Ctrl + Z`), temas claro/oscuro (Blueprint Académico) y resaltado visual de errores.

=== Paneles de depuración e IDE
// Indicaciones: Panel derecho con tres pestañas: Registros (con indicadores luminosos de Flip-flops de apoyo), Memoria (cuadrícula `16×256` con zona de pila integrada, marcadores de `AR`/`PC`/`SP`/límite y carga de imagen o manual) e IDE (CodeMirror 6 con acciones Ensamblar e Instrucción).

#pagebreak()
= Pruebas y validación

== Pruebas unitarias
// Indicaciones: Resultados de `cargo test` en `crates/core` (componentes, ALU, Unidad de Control, instrucciones de pila, Overflow/Underflow, persistencia `.ron`) y `crates/asm`.

== Escenarios de simulación
// Indicaciones: Ejecución y capturas de programas de prueba (`examples/`: suma básica, subrutinas anidadas/recursivas y casos límite de pila) mostrando la evolución de registros, memoria y alertas.

== Impacto en subrutinas complejas
// Indicaciones: Evaluación comparativa entre `BSA` y `BSS`/`RET` + `PSH`/`POP` en términos de anidamiento, recursividad, preservación de `AC`, pulsos de reloj `T` y uso de memoria.

#pagebreak()
= Conclusiones  

Conclusiones
// Indicaciones: Síntesis del cumplimiento de cada objetivo y del aporte de la extensión de pila validada en `NewMand.rs`.

Recomendaciones y trabajo futuro
// Indicaciones: Diferenciación visual por categorías de nodos, interrupciones anidadas sobre la pila y posibles ampliaciones del repertorio.

#pagebreak()
= Referencias bibliográficas
// Indicaciones: Fuentes en formato APA con sangría francesa (Morris Mano, documentación oficial de Rust, Tauri, React Flow, CodeMirror y referencias técnicas usadas).

#pagebreak()
= Anexos

== Anexo A. Repertorio de instrucciones y secuencias RTL
// Indicaciones: Tabla completa del ISA original y extendido (en notación `...h`) junto con las microoperaciones RTL.

== Anexo B. Esquema .ron y programas de ejemplo
// Indicaciones: Extractos representativos de archivos `.ron` y código ensamblador de los escenarios evaluados.

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-15 17:13:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 19:03:00 -05:00
