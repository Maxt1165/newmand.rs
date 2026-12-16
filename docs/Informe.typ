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
  above: 1.5em,
  below: 0.8em,
)[
  #set align(left)
  #set par(first-line-indent: 0pt, justify: false)
  #set text(size: 11pt, weight: "bold")
  #it.body
]

#show heading.where(level: 3): it => block(
  width: 100%,
  sticky: true,
  above: 1.2em,
  below: 0.95em,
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

El módulo `crates/asm` se implementa como una biblioteca en Rust puro, sin dependencias de Tauri ni de la interfaz gráfica, encargada de transformar código fuente simbólico o hexadecimal en palabras binarias de 16 bits listas para cargarse en `crates/core`. Su organización interna separa responsabilidades en módulos acotados: `types.rs` define los contratos de entrada, salida y escritura en memoria; `error.rs` agrupa los diagnósticos tipados; `isa.rs` concentra la tabla de códigos de operación y directivas; `lexer.rs` realiza la separación léxica por línea; `assembler.rs` ejecuta el ensamblado en dos pasadas; `hex.rs` interpreta entradas hexadecimales directas; y `cbmm_import.rs` limpia archivos provenientes del entorno clásico CBMM. Todos estos componentes se exponen mediante un punto de entrada unificado llamado `compilar` en `lib.rs`.

Para mantener consistencia entre ambos modos de entrada y con las capas superiores del sistema, primero se definen las estructuras `ConfigEnsamblador` y `ProgramaCompilado`, mostradas de forma simplificada en la @fig-contratos-asm. La configuración indica el modo estricto seleccionado (`Asm` o `Hex`), la frontera inferior configurable de la pila (`stack_limit`, con valor por defecto `F00h`) y el estándar de capitalización que el IDE solicita al ensamblar (`Mayusculas` o `Minusculas`). Por su parte, la salida concentra la dirección inicial del contador de programa (`pc_inicial`), los pares `(direccion, palabra)` que deben escribirse en memoria, la tabla de símbolos, el mapa entre direcciones y líneas fuente, las estadísticas de instrucciones por categoría (`IRM`, `IRR`, `IES` e `IRS`), las advertencias detectadas y el código ya normalizado.

#figura-codigo(caption: [Contratos de configuración y salida definidos en crates/asm/src/types.rs])[
```rust
pub struct ConfigEnsamblador {
    pub modo: ModoEntrada,        // Asm o Hex
    pub stack_limit: u16,         // Por defecto 0x0F00
    pub estandar_caso: EstandarCaso,
}

pub struct ProgramaCompilado {
    pub pc_inicial: u16,
    pub memoria: Vec<(u16, u16)>,
    pub tabla_simbolos: BTreeMap<String, u16>,
    pub mapa_lineas: BTreeMap<u16, usize>,
    pub advertencias: Vec<AdvertenciaAsm>,
    pub estadisticas: EstadisticasAsm,
    pub codigo_normalizado: Option<String>,
}
```
]<fig-contratos-asm>

Cabe precisar que, durante la compilación y la carga hacia `crates/core`, todas las palabras generadas se registran y sobrescriben de manera uniforme en memoria, incluidas aquellas cuyo valor es cero, como `DEC 0` o `HEX 0`. Esta decisión evita introducir excepciones especiales al procesar directivas de reserva de variables y garantiza que cualquier celda declarada quede ocupada para el control de colisiones y para la carga directa sobre el arreglo de 4096 palabras de la CPU.

=== Análisis en dos pasadas y traducción

La asignación de direcciones en memoria se centraliza en la estructura `EscritorMemoria`, compartida tanto por el ensamblador simbólico como por el intérprete hexadecimal. Este componente mantiene un contador de localización (`LC`) de 12 bits inicializado en `000h` y el valor de `pc_inicial`, también en `000h`. Cada vez que se emite una palabra de 16 bits, `EscritorMemoria` registra el par `(LC, valor)`, asocia la dirección con su número de línea fuente y avanza `LC` de forma modular dentro del rango `000h` a `FFFh`. Reutilizar esta lógica común evita duplicar las reglas de avance, colisión y límites entre `assembler.rs` y `hex.rs`.

La función `compilar` impone una separación estricta según el valor de `config.modo`, de modo que ambos lenguajes nunca se mezclan en una misma compilación. Cuando el entorno se configura en modo `HEX`, el módulo `hex.rs` acepta únicamente palabras hexadecimales puras de hasta cuatro dígitos (avanzando `LC` secuencialmente desde `000h`), asignaciones explícitas con el formato `DIR: VAL` que desplazan `LC` a la dirección indicada, líneas vacías y comentarios iniciados con `/`. Cualquier mnemónico, etiqueta o directiva simbólica introducida en este modo se rechaza de inmediato. De manera recíproca, en modo `ASM` el analizador acepta únicamente instrucciones del repertorio, directivas válidas, etiquetas y comentarios, rechazando palabras hexadecimales sueltas sin la directiva `HEX`.

Cuando se compila en modo `ASM`, el texto fuente atraviesa primero la fase léxica en `lexer.rs`. Cada línea se divide en su segmento de código y su comentario opcional a partir del primer carácter `/`, conservando el comentario intacto para la posterior normalización visual. Sobre la parte de código se reconoce una etiqueta opcional terminada en coma (por ejemplo, `ini,` o `v00,`), seguida de la operación o directiva, un operando opcional y el modificador de direccionamiento indirecto `I` (insensible a mayúsculas y minúsculas).

Una vez tokenizadas las líneas, `assembler.rs` ejecuta dos pasadas sucesivas para resolver referencias hacia adelante, como saltos hacia etiquetas declaradas más abajo en el archivo. En la primera pasada se recorre el código manteniendo `LC` en `000h`, se valida la sintaxis de cada línea y se construye la tabla de símbolos. Para facilitar la escritura sin restricciones de formato, la búsqueda de etiquetas se realiza de forma insensible a mayúsculas y minúsculas mediante un mapa interno en mayúsculas, mientras que la tabla de símbolos devuelta al IDE conserva la capitalización exacta con la que se declaró cada etiqueta. En esta misma pasada se evalúa el efecto de las directivas resumidas en la @tab-directivas-asm.

#figure(
  table(
    columns: (0.7fr, 1.1fr, 0.7fr, 1.6fr),
    [Directiva], [Operando], [Avance de LC], [Comportamiento],
    [`ORG`], [Dirección hex de 12 bits], [Reemplaza `LC`], [Fija `LC` en la dirección indicada sin modificar `pc_inicial`. Puede aparecer varias veces.],
    [`INI` / `ini,`], [Opcional (dirección o etiqueta)], [0], [Establece `pc_inicial`. Si se omite en todo el programa, `pc_inicial` permanece en `000h`.],
    [`DEC`], [Entero decimal con signo], [+1], [Codifica el valor en complemento a 2 de 16 bits (`-32768` a `32767`).],
    [`HEX`], [Valor hex de 16 bits], [+1], [Almacena la constante hexadecimal directamente en `LC`, incluido el valor `0`.],
    [`END`], [Ninguno], [0], [Directiva opcional que marca el cierre del ensamblado; el contenido posterior se ignora con advertencia.],
  ),
  caption: [Directivas soportadas por el ensamblador simbólico en crates/asm],
)<tab-directivas-asm>

En este punto cabe aclarar una regla de diseño relevante sobre el punto de entrada del programa. A diferencia de convenciones donde el primer `ORG` desplaza la dirección de arranque, en NewMand.rs el valor de `pc_inicial` parte siempre en `000h` y solo se modifica mediante `INI`, ya sea declarado como directiva o como la etiqueta `ini,` utilizada habitualmente en los programas de referencia de CBMM. De este modo, un programa puede emplear varios bloques `ORG` para distribuir vectores de interrupción, código y datos, y fijar explícitamente el inicio de ejecución en el punto deseado, conservando además la validez de `ini` como destino de saltos.

Durante el cálculo de direcciones de la primera pasada, todas las instrucciones de referencia a memoria (`IRM`), referencia a registro (`IRR`), entrada y salida (`IES`) y las operaciones de pila de una palabra (`PSH`, `POP` y `RET`) incrementan `LC` en una unidad. En cambio, la instrucción `BSS Dir` incrementa `LC` en dos unidades, dado que su codificación ocupa dos palabras consecutivas en memoria principal.

En la segunda pasada se traduce cada instrucción a binario apoyándose en `isa.rs` y se escriben las palabras a través de `EscritorMemoria`. Como se observa en la @fig-codificacion-isa, las instrucciones `IRM` se empaquetan combinando el bit de direccionamiento indirecto en la posición 15, el código de operación de tres bits en las posiciones 14 a 12 y la dirección de 12 bits en los bits inferiores. Las instrucciones `IRR`, `IES` y las operaciones `PSH` (`F008h`), `POP` (`F004h`) y `RET` (`F002h`) emiten directamente su palabra fija de 16 bits, mientras que `BSS Dir` emite primero la palabra `F001h` en `LC` y acto seguido la dirección de 12 bits en la celda contigua. Simultáneamente, en esta pasada se acumulan las estadísticas por categoría (`IRM`, `IRR`, `IES` e `IRS`) y se construye `codigo_normalizado`, convirtiendo instrucciones, directivas y dígitos hexadecimales al estándar de mayúsculas o minúsculas elegido en el IDE sin alterar etiquetas ni comentarios.

#figura-codigo(caption: [Codificación de instrucciones IRM y extensión de pila en crates/asm/src/isa.rs])[
```rust
pub const OPCODE_BSS: u16 = 0xF001;

impl OperacionIrm {
    pub const fn codificar(self, direccion: u16, indirecto: bool) -> u16 {
        let bit_i = if indirecto { 0x8000 } else { 0x0000 };
        bit_i | ((self as u16) << 12) | (direccion & MASCARA_DIRECCION)
    }
}

pub const fn codificar_bss(direccion: u16) -> [u16; 2] {
    [OPCODE_BSS, direccion & MASCARA_DIRECCION]
}
```
]<fig-codificacion-isa>

Para ilustrar la traducción completa, considérese un fragmento iniciado con `ORG 100` donde la línea `ini, LDA val` se ubica en `100h`, seguida de `PSH` en `101h`, `BSS sub` en `102h` y `103h`, `POP` en `104h`, `HLT` en `105h`, la subrutina `sub, INC` y `RET` en `106h` y `107h`, y el dato `val, DEC 42` en `108h`. Al finalizar la primera pasada, la tabla de símbolos registra `ini` en `100h`, `sub` en `106h` y `val` en `108h`, fijando `pc_inicial` en `100h` por la presencia de `ini,`. En la segunda pasada se generan respectivamente `2108h` (`LDA val`), `F008h` (`PSH`), el par consecutivo `F001h` y `0106h` (`BSS sub`), `F004h` (`POP`), `7001h` (`HLT`), `7020h` (`INC`), `F002h` (`RET`) y `002Ah` (`DEC 42`).

Por último, para garantizar compatibilidad con el repositorio de ejercicios de la asignatura elaborados en el simulador CBMM (`CNMM.exe`, versión 1.0, 2021), desarrollado en Visual Basic .NET por el docente del curso para la enseñanza de la Computadora Básica de Morris Mano, se incorporó el módulo `cbmm_import.rs`. Dichos archivos `.asm` se guardan desde un control de texto enriquecido en formato RTF, encabezados por `{\rtf1...}`, tablas de fuentes, metadatos del generador, comandos de formato como `\pard` o `\fs17`, marcas `\tab` y `\par` para tabulaciones y saltos de línea, y escapes hexadecimales en codificación Windows-1252 como `\'f3` para vocales acentuadas. La función `importar_rtf_cbmm` inspecciona si el texto inicia con la cabecera RTF; en caso negativo conserva el archivo tal como fue leído normalizando únicamente los saltos de línea, mientras que en caso afirmativo omite los grupos de cabecera y directivas visuales, sustituye `\tab` por tabulación real y `\par` por salto de línea, y decodifica cada secuencia `\'xx` a UTF-8. De este modo, el botón de apertura de archivos `.asm` en el IDE procesa indistintamente programas provenientes de CBMM y archivos en texto plano exportados desde NewMand.rs.

=== Diagnósticos de compilación

El manejo de diagnósticos en `crates/asm` se rige por una separación estricta entre los fallos que impiden traducir una línea a código máquina y las situaciones relacionadas con la distribución en memoria. Bajo esta filosofía, el usuario conserva control total sobre las direcciones donde decide ubicar instrucciones y datos, de modo que la compilación se detiene únicamente cuando resulta imposible generar una palabra binaria válida; cualquier condición de riesgo sobre el mapa de memoria o sobre la estructura del archivo se permite y se informa como advertencia no bloqueante.

Ambas categorías se modelan en `error.rs` mediante los enumerados `ErrorAsm` y `AdvertenciaAsm`, expuestos de forma simplificada en la @fig-diagnosticos-asm. Todos sus casos implementan `serde::Serialize` con una etiqueta discriminante `tipo` en formato `snake_case` y adjuntan el número de línea fuente en base uno, mientras que `ErrorAsm` deriva además `thiserror::Error` para proporcionar mensajes descriptivos en español sin perder su estructura tipada al atravesar el puente IPC de Tauri.

#figura-codigo(caption: [Catálogo tipado de errores bloqueantes y advertencias en crates/asm/src/error.rs])[
```rust
pub enum ErrorAsm {
    EtiquetaNoDeclarada { linea: usize, etiqueta: String },
    EtiquetaDuplicada { linea: usize, etiqueta: String, linea_previa: usize },
    InstruccionNoReconocida { linea: usize, token: String },
    InstruccionRequiereValor { linea: usize, instruccion: String },
}

pub enum AdvertenciaAsm {
    ColisionMemoria { linea: usize, direccion: u16, linea_previa: usize },
    InvasionZonaPila { linea: usize, direccion: u16, stack_limit: u16 },
    DesbordamientoMemoria { linea: usize, direccion: u16 },
    ContenidoDespuesDeEnd { linea: usize },
}
```
]<fig-diagnosticos-asm>

En el grupo de errores bloqueantes, `EtiquetaNoDeclarada` se produce durante la segunda pasada cuando un operando simbólico en una instrucción `IRM`, en `BSS` o en `INI` hace referencia a un identificador ausente en la tabla de símbolos. `EtiquetaDuplicada` se detecta en la primera pasada al declarar por segunda vez una misma etiqueta (sin distinguir mayúsculas de minúsculas), adjuntando también la línea de la declaración original (`linea_previa`). `InstruccionNoReconocida` cubre cualquier mnemónico, directiva o token ajeno al modo activo, lo que incluye el ingreso de instrucciones simbólicas cuando el entorno opera en modo `HEX` o de operandos sobrantes en instrucciones sin argumento como `HLT` o `RET`. Finalmente, `InstruccionRequiereValor` se devuelve cuando una instrucción `IRM`, `BSS`, una directiva `ORG`, `DEC` o `HEX`, o una asignación hexadecimal `DIR:` carece de un operando numérico o simbólico válido.

En el grupo de advertencias no bloqueantes, tres condiciones se evalúan de manera centralizada dentro de `EscritorMemoria` cada vez que se registra una palabra, por lo que operan de forma idéntica tanto en modo `ASM` como en modo `HEX`. `ColisionMemoria` se emite cuando el valor actual de `LC` coincide con una dirección ya escrita por un bloque `ORG` o una línea anterior; la nueva palabra sobrescribe la celda respetando la última escritura y se adjunta la línea desplazada (`linea_previa`). `InvasionZonaPila` se registra cuando la dirección de escritura es mayor o igual al límite configurable `stack_limit` de la CPU (por defecto `F00h`), advirtiendo que el programa ocupa la región reservada para la pila. `DesbordamientoMemoria` corresponde al envolvimiento circular de `LC` al superar `FFFh` y continuar en `000h`; vale señalar que `EscritorMemoria` marca un estado pendiente al escribir en `FFFh` y dispara la advertencia únicamente si existe una escritura posterior sobre `000h`, evitando falsos avisos cuando un programa finaliza exactamente en la última celda de la memoria. Por último, `ContenidoDespuesDeEnd` se genera en `assembler.rs` cuando aparecen instrucciones o directivas luego de `END`, las cuales se ignoran sin interrumpir el ensamblado. El resumen de ambos conjuntos figura en la @tab-diagnosticos-asm.

#figure(
  table(
    columns: (1.3fr, 0.75fr, 1.15fr, 1.0fr),
    [Variante], [Categoría], [Metadatos], [Efecto en la carga],
    [`EtiquetaNoDeclarada`], [Error], [`linea`, `etiqueta`], [Bloquea la carga],
    [`EtiquetaDuplicada`], [Error], [`linea`, `etiqueta`, `linea_previa`], [Bloquea la carga],
    [`InstruccionNoReconocida`], [Error], [`linea`, `token`], [Bloquea la carga],
    [`InstruccionRequiereValor`], [Error], [`linea`, `instruccion`], [Bloquea la carga],
    [`ColisionMemoria`], [Advertencia], [`linea`, `direccion`, `linea_previa`], [Sobrescribe y advierte],
    [`InvasionZonaPila`], [Advertencia], [`linea`, `direccion`, `stack_limit`], [Escribe y advierte],
    [`DesbordamientoMemoria`], [Advertencia], [`linea`, `direccion`], [Continúa en `000h` y advierte],
    [`ContenidoDespuesDeEnd`], [Advertencia], [`linea`], [Ignora el resto y advierte],
  ),
  caption: [Clasificación de errores bloqueantes y advertencias en crates/asm],
)<tab-diagnosticos-asm>

Para que la retroalimentación en el IDE sea inmediata durante la edición, el puente de Tauri expone estos diagnósticos mediante dos comandos diferenciados sobre la misma función `compilar`. Cuando el usuario pulsa el botón de ensamblado, el comando `assemble_program` compila, normaliza el texto al estándar elegido y carga la memoria resultante en la CPU si no existen variantes de `ErrorAsm`. De manera paralela, tras una pausa de `500 ms` sin pulsaciones en el editor, la interfaz invoca `check_program` utilizando el `stack_limit` vigente del procesador sin modificar su estado interno ni alterar el texto que se está escribiendo; con ello se actualizan en tiempo real el aviso de error, la lista de advertencias, la tabla lateral de símbolos y el conteo de instrucciones antes de ejecutar la carga definitiva.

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

La verificación automatizada de compilación del proyecto se ejecutó mediante `cargo test --workspace` sobre los tres paquetes Rust que conforman el núcleo y el puente de aplicación, obteniendo un total de 73 pruebas aprobadas y ningún fallo. La distribución por paquete y el alcance cubierto se resumen en la @tab-pruebas-unitarias.

#figure(
  table(
    columns: (0.8fr, 0.55fr, 1.95fr),
    [Paquete], [Aprobadas], [Alcance verificado],
    [`crates/core`], [44 / 44], [Compuertas lógicas, evaluador combinacional y secuencial (sumadores, multiplexores, decodificadores, latches, flip-flops, registros, contadores y cajas negras), memoria de 4096 palabras, bus común con contención, ALU, módulo `Stack`/`SP`, Unidad de Control y persistencia `.ron`.],
    [`crates/asm`], [25 / 25], [Escritor de memoria compartido, errores y advertencias tipadas, codificación del ISA y de `BSS` en dos palabras, tokenizador, ensamblador en dos pasadas (`ORG`, `INI`, `DEC`, `HEX`, `END`), intérprete `HEX` estricto y conversor RTF de CBMM.],
    [`tauri/`], [4 / 4], [Validación de topologías de circuitos, serialización y deserialización `.ron`, carga de ejemplos embebidos y flujo completo de ensamblado y carga en la CPU mediante `assemble_program`.],
  ),
  caption: [Resultados de las pruebas unitarias ejecutadas en el espacio de trabajo Rust],
)<tab-pruebas-unitarias>

En `crates/core`, las pruebas confirmaron tanto la evaluación de circuitos digitales elementales como el ciclo completo de instrucción del procesador. En particular, se validaron el direccionamiento indirecto, la instrucción `ISZ`, el manejo de entrada y salida, los modos de interrupción, la ejecución de subrutinas con `PSH`, `POP`, `RET` y `BSS`, y la detención controlada ante `StackOverflow` en `F00h`, `StackUnderflow` con `SP` en `000h` y códigos de operación inválidos. Por su parte, las pruebas de `crates/asm` y `tauri/` verificaron la traducción de programas reales con etiquetas, el aislamiento entre los modos `ASM` y `HEX`, la limpieza de archivos RTF provenientes de CBMM y la coherencia entre la memoria generada por el ensamblador y el estado cargado en el simulador.

== Escenarios de validación en simulación

De manera complementaria a las pruebas unitarias sobre los paquetes del repositorio, se ejecutaron tres programas completos dentro de NewMand.rs para comprobar de extremo a extremo la importación, el ensamblado, la carga en memoria principal y la ejecución paso a paso sobre la CPU simulada.

El primer escenario evaluó la compatibilidad con el repertorio clásico de Morris Mano y con los ejercicios heredados del simulador CBMM mediante un archivo externo en formato RTF, cuyo código fuente se presenta en la @fig-anexo-mcd. Este programa calcula el máximo común divisor de `a = 000Fh` (`15`) y `b = 0009h` (`9`) por restas sucesivas utilizando exclusivamente instrucciones base (`LDA`, `CMA`, `INC`, `ADD`, `SNA`, `SZA`, `STA`, `BUN` y `HLT`), sin intervenir en la pila. Tras importarse desde el IDE y ejecutarse hasta la instrucción de parada, la celda de salida `mcd` almacenó el valor `0003h` (`3`), coincidiendo con el resultado matemático esperado.

El segundo escenario validó la recursividad y el anidamiento combinado sobre la pila mediante un programa de cálculo del factorial recursivo ubicado desde `100h` con entrada `n = 4`, incluido en la @fig-anexo-factorial. La rutina `fac` verifica el caso base con `SZA`; cuando `n` es distinto de cero, resguarda el valor de `AC` mediante `PSH`, decrementa el acumulador y realiza la llamada recursiva con `BSS fac`. Al retornar cada nivel, el resultado parcial se guarda en `y`, se recupera el factor previo con `POP` en `x` y se invoca una segunda subrutina anidada `BSS mul` que multiplica ambos valores por sumas sucesivas y regresa mediante `RET`. Durante la ejecución, la pila descendió hasta una profundidad máxima de nueve palabras (de `FFFh` hasta `FF7h`) y volvió de forma simétrica a `SP = 000h` al concluir, dejando en `res` el valor `0018h` (`24` en decimal).

El tercer escenario verificó el anidamiento de subrutinas en dos niveles, la preservación del acumulador `AC` entre llamadas y el arranque explícito mediante la directiva `INI`, según el código anexado en la @fig-anexo-anidado. La ejecución comienza en `REC` por indicación de `INI REC`, carga `IG1` (`10`) en `AC` e invoca `BSS TEL`. Dentro de `TEL` se apila el acumulador original con `PSH`, se carga `HOL` (`5`) y se invoca un segundo nivel con `BSS PTA`. La subrutina interna `PTA` vuelve a resguardar `AC` mediante `PSH`, almacena `PAQ` (`99`) en `RPT` (`0063h`), restaura el acumulador previo (`5`) con `POP` y retorna con `RET`. De regreso en `TEL`, se suma `ADI` (`3`) guardando `RTL = 0008h` (`8`), se recupera el valor inicial `10` con `POP` y se retorna a `REC`, donde se suma `IG2` (`20`) obteniendo el resultado final `PLT = 001Eh` (`30` en decimal) con la pila nuevamente vacía en `000h`.

Los resultados obtenidos en los tres escenarios se sintetizan en la @tab-escenarios-validacion, confirmando que las direcciones de retorno y los valores temporales en `AC` se mantienen íntegros en ejecuciones iterativas, recursivas y anidadas.

#figure(
  table(
    columns: (0.85fr, 1.2fr, 0.85fr, 0.85fr),
    [Escenario], [Aspecto evaluado], [Entradas], [Resultado verificado],
    [MCD por restas sucesivas (archivo externo CBMM)], [Importación RTF, repertorio base y saltos condicionales], [`a = 000Fh`, `b = 0009h`], [`mcd = 0003h` (`3`)],
    [Factorial recursivo], [Recursividad con `BSS`/`RET`, `PSH`/`POP` y llamada anidada `mul`], [`n = 4`], [`res = 0018h` (`24`), `SP = 000h`],
    [Anidamiento `REC` a `TEL` y `PTA`], [Inicio con `INI`, dos niveles de subrutina y preservación de `AC`], [`IG1 = 10`, `IG2 = 20`, `HOL = 5`, `ADI = 3`, `PAQ = 99`], [`PLT = 001Eh` (`30`), `RTL = 0008h`, `RPT = 0063h`, `SP = 000h`],
  ),
  caption: [Resumen de escenarios funcionales ejecutados en NewMand.rs],
)<tab-escenarios-validacion>

== Impacto en subrutinas complejas

La evidencia de los escenarios ejecutados permite contrastar el comportamiento de la instrucción clásica `BSA` frente al esquema basado en pila con `BSS`, `RET`, `PSH` y `POP`. En la Computadora Básica original, `BSA` almacena la dirección de retorno en la primera celda de la subrutina invocada (`M[AR]`), lo que funciona en llamadas simples pero impide cualquier llamada recursiva: si `fac` utilizara `BSA`, la segunda invocación sobrescribiría la dirección de retorno del programa principal, perdiendo el camino de regreso. Con `BSS` y `RET`, cada llamada deposita su dirección de retorno en una posición distinta gestionada por `SP`, habilitando tanto la recursividad del factorial como cadenas de anidamiento arbitrarias como `REC`, `TEL` y `PTA` sin modificar el código de la subrutina.

De manera similar, al disponer de un único registro acumulador (`AC`), el repertorio base obliga a declarar manualmente variables auxiliares distintas en memoria para resguardar resultados intermedios antes de cada salto a subrutina. Con `PSH` y `POP`, cada rutina preserva el contexto de quien la invoca siguiendo la disciplina LIFO; en el escenario `REC`, `TEL` y `PTA`, ambas subrutinas modificaron `AC` libremente y restauraron exactamente los valores `5` y `10` antes de retornar, reduciendo el acoplamiento entre rutinas.

Desde el punto de vista del costo en tiempo y espacio, la extensión introduce una sobrecarga acotada. La instrucción `BSS Dir` ocupa dos palabras consecutivas (`F001h` y la dirección de 12 bits) y consume ocho pulsos de reloj (`T0` a `T7`), frente a una palabra y seis pulsos (`T0` a `T5`) de `BSA`. Asimismo, `PSH` y `POP` requieren seis pulsos (`T0` a `T5`), `RET` requiere cinco pulsos (`T0` a `T4`) y el almacenamiento dinámico emplea la región configurable `F00h` a `FFFh` (256 palabras por defecto). Como se resume en la @tab-comparativa-bsa-bss, este incremento moderado en ciclos y memoria se justifica al habilitar recursividad, reentrancia y resguardo sistemático de contexto con protección integrada ante desbordamiento y vaciado indebido de la pila.

#figure(
  table(
    columns: (1.05fr, 1.15fr, 1.3fr),
    [Criterio], [Esquema base (`BSA`)], [Esquema con pila (`BSS`/`RET`, `PSH`/`POP`)],
    [Anidamiento de subrutinas], [Requiere variables fijas distintas por cada rutina], [Nativo mediante direcciones apiladas en `M[SP]`],
    [Recursividad], [No soportada (sobrescribe el retorno en la primera celda)], [Soportada de forma directa hasta el límite `stack_limit`],
    [Preservación de `AC`], [Manual mediante variables globales dedicadas], [Automática en orden LIFO con `PSH` y `POP`],
    [Tamaño de llamada], [1 palabra de 16 bits], [2 palabras de 16 bits (`F001h` y `Dir`)],
    [Pulsos de reloj por llamada], [6 pulsos (`T0` a `T5`)], [8 pulsos (`T0` a `T7`) en `BSS`; 5 pulsos en `RET`],
    [Control de límites], [Sin detección de sobrescritura], [Detección tipada de `StackOverflow` y `StackUnderflow`],
  ),
  caption: [Comparativa técnica entre el esquema base con BSA y la extensión de pila],
)<tab-comparativa-bsa-bss>

#pagebreak()
= Conclusiones


Se diseñó, simuló e implementó satisfactoriamente un módulo de pila por hardware basado en memoria principal con registro puntero de pila (`SP`) de 12 bits para la Computadora Básica de Morris Mano, integrado en el entorno experimental NewMand.rs. La conexión directa de `SP` hacia `AR` mediante el multiplexor controlado por `S_SP` permitió incorporar la pila sin alterar el selector del bus común de 16 bits ni romper la compatibilidad con el repertorio original.

La ampliación del conjunto de instrucciones mediante los bits libres del grupo de entrada y salida (`PSH` en `F008h`, `POP` en `F004h`, `RET` en `F002h` y `BSS` de dos palabras en `F001h`) habilitó la ejecución de subrutinas anidadas y recursivas junto con la preservación ordenada del acumulador `AC`. El costo adicional en memoria y ciclos de reloj resultó moderado frente a la instrucción clásica `BSA`, mientras que la incorporación de umbrales configurables garantizó la detección tipada de `StackOverflow` y `StackUnderflow`.

El desacoplamiento por capas en Rust puro (`crates/core` y `crates/asm`), comunicado mediante Tauri v2 con una interfaz reactiva en React y TypeScript (`gui/`), consolidó en una sola aplicación el diseño combinacional y secuencial de circuitos, la visualización jerárquica de la CPU, la inspección en tiempo real de registros y memoria, y un IDE ensamblador e intérprete hexadecimal con verificación continua y soporte para archivos externos provenientes del simulador CBMM.

La validación mediante 73 pruebas unitarias aprobadas en los paquetes del repositorio y la ejecución de escenarios completos de cálculo iterativo, recursividad y anidamiento en múltiples niveles confirmó la coherencia entre la especificación microarquitectónica, el traductor ensamblador y la simulación interactiva.

#pagebreak()
= Referencias bibliográficas
// Indicaciones: Fuentes en formato APA con sangría francesa (Morris Mano, documentación oficial de Rust, Tauri, React Flow, CodeMirror y referencias técnicas usadas).

#pagebreak()
= Anexos

== Anexo A. Repertorio de instrucciones y secuencias RTL
// Indicaciones: Tabla completa del ISA original y extendido (en notación `...h`) junto con las microoperaciones RTL.

== Anexo B. Esquema .ron y programas de ejemplo
// Indicaciones: Extractos representativos de archivos `.ron` (dentro del repositorio) y código ensamblador de los escenarios evaluados.

#figura-codigo(caption: [Programa de cálculo del máximo común divisor por restas sucesivas (importado desde un archivo externo de CBMM)])[
```asm
/MCD por restas sucesivas, funciona incluso cuando los dos numeros son iguales, de ahi el tener dos iniciadores, el ini y el inn
ini,	BUN whl
inn,	LDA a
	CMA
	INC
	ADD b
	SNA
	BUN amn
	BUN amy
whl,	LDA a
	CMA
	INC
	ADD b
	SZA
	BUN inn
	BUN fin
amy,	LDA b
	CMA
	INC
	ADD a
	STA a
	BUN whl
amn,	STA b
	BUN whl
fin,	LDA a
	STA mcd
	HLT
a,	HEX F
b,	HEX 9
mcd,	HEX 0
```
]<fig-anexo-mcd>

#figura-codigo(caption: [Programa de cálculo del factorial recursivo mediante BSS, RET, PSH y POP])[
```asm
	ORG 100
ini,	LDA n
	BSS fac		/ Llama a fac(n) con n en AC
	STA res		/ Guarda n! en res (para n=4 -> 24 = 0018h)
	HLT

/ Subrutina recursiva fac: recibe n en AC, devuelve n! en AC
fac,	SZA		/ Si n == 0, salta al caso base
	BUN rec
	LDA uno		/ Caso base: 0! = 1
	RET
rec,	PSH		/ Apila n en la pila (SP) mientras se calcula fac(n-1)
	ADD m1		/ AC = n - 1
	BSS fac		/ Llamada recursiva: AC = fac(n - 1)
	STA y		/ y = fac(n - 1)
	POP		/ Desapila n desde la pila
	STA x		/ x = n
	BSS mul		/ Subrutina anidada: AC = x * y
	RET

/ Subrutina mul: calcula x * y por sumas sucesivas, devuelve en AC
mul,	LDA x
	CMA
	INC
	STA cnt		/ cnt = -x
	CLA
lp,	ADD y
	ISZ cnt
	BUN lp
	RET

n,	DEC 4		/ Entrada: 4! = 24 (0018h)
res,	DEC 0
uno,	DEC 1
m1,	DEC -1
x,	DEC 0
y,	DEC 0
cnt,	DEC 0
```
]<fig-anexo-factorial>

#figura-codigo(caption: [Programa de validación con subrutinas anidadas en dos niveles, inicio mediante INI y preservación de AC])[
```asm
	INI REC

REC,	CLA
	ADD IG1
	BSS TEL
	ADD IG2
	STA PLT
	HLT

TEL,	PSH
	CLA
	ADD HOL
	BSS PTA
	ADD ADI
	STA RTL
	POP
	RET

PTA,	PSH
	CLA
	ADD PAQ
	STA RPT
	POP
	RET

IG1,	DEC 10
IG2,	DEC 20
PLT,	DEC 0
HOL,	DEC 5
ADI,	DEC 3
RTL,	DEC 0
PAQ,	DEC 99
RPT,	DEC 0
	END
```
]<fig-anexo-anidado>

// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-15 17:13:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 19:03:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Low) | Fecha: 2026-12-15 19:54:36 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (High) | Fecha: 2026-12-15 19:40:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 03:01:00 -05:00
// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-16 03:09:00 -05:00
