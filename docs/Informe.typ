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
  above: 1.5em,
  below: 1.5em,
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
  below: 1.5em,
)[
  #set align(left)
  #set par(first-line-indent: 0pt, justify: false)
  #set text(size: 11pt, weight: "bold")
  #it.body
]

#show heading.where(level: 3): it => block(
  width: 100%,
  sticky: true,
  above: 1.5em,
  below: 1.5em,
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

// Sangría francesa
#let hang(body, indent: 1.27cm, spacing: 1em) = {
  show par: set par(first-line-indent: -indent, leading: spacing, justify: true)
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
    NewMand.rs: Plataforma de simulación interactiva para el aprendizaje de circuitos digitales y la arquitectura de Morris Mano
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
  Pedro Antonio Criollo Gonzales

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

El estudio de Arquitectura de Computadores implica aprender a diseñar circuitos combinacionales y secuenciales, comprender el funcionamiento interno de una computadora básica y programar en lenguaje ensamblador. Para contribuir a dicho aprendizaje, se desarrolla NewMand.rs, una plataforma de simulación interactiva que incorpora en la computadora básica una extensión de pila por _hardware_ respaldada en memoria principal mediante un registro puntero de pila (SP). 

Esta herramienta es útil debido a que por un lado, en el ámbito formativo, se carece de una herramienta que integre en un mismo entorno la programación en lenguaje ensamblador con la representación visual de las partes de _hardware_ de la computadora involucradas en cada micooperación de una instrucción. Sin pretender desplazar herramientras de propósito general como Logisim, se busca contribuir a la comprensión de los temas del curso y su consolidación.   

Por otro lado, debido a que la arquitectura original de la Computadora Básica de Morris Mano no contempla un puntero de pila (`SP`) y de un espacio de memoria dedicada al almacenamiento dinámico de datos de control. El clasico almacenamiento de retorno en una sola dirección fija restringe la implementación de subrutinas anidadas y recursivas así como el tratamiento de más de una interrupción. 

En consecuencia, la plataforma NewMand.rs pretende contribuir al aprendizaje de Arquitectura de Computadores. En ese sentido, el alcance del proyecto cotempla el diseño e interconexión de compuertas lógicas con evaluación combinacional así como la simulación completa de la CPU extendida con pila, con un ensamblador propio, un editor integrado y paneles de inspección en tiempo real de los valores en los registros, _flip-flops_ de apoyo y memoria principal. Al respecto, brindar un reconocimiento a los archivos .circ y el programa CBNM brindado por el docente, pues han sido empleados en gran medida para el desarrollo. 

NewMand.rs se implementa en 3 capas. En la base, el motor que simula el _hardware_ y el traductor ensamblador se desarrollan en Rust para garantizar seguridad en los tipos de datos. A nivel intermedio, Tauri v2 actúa como puente de escritorio, comunicando de forma segura las órdenes del usuario con el estado interno de la computadora. Finalmente, la capa visual construida con React, TypeScript y Vite para ofrecer una experiencia fluida, integrando React Flow para dibujar e interconectar circuitos y CodeMirror 6 para editar código ensamblador con diagnósticos en tiempo real. 
    
El presente informe inicia con los objetivos que delimitan el alcance del proyecto y el marco teórico, donde se precisan los fundamentos de la Computadora Básica de Morris Mano y las pilas en memoria. A partir de esta base, se detalla la extensión microarquitectónica del registro SP, seguida de la arquitectura e implementación por capas del sistema en Rust, Tauri y React. Finalmente, se exponen las pruebas unitarias, los escenarios de validación y el análisis del impacto en subrutinas complejas. 

#pagebreak()

= Objetivos

#linebreak()
*Objetivo general*

Diseñar, simular e implementar un módulo de pila por _hardware_ con registro puntero de pila (`SP`) para la Computadora Básica de Morris Mano, integrado en la plataforma educativa NewMand.rs junto con un simulador de circuitos digitales y un entorno de desarrollo \ensamblador.

#linebreak()
*Objetivos específicos*

- Definir la organización de la pila en memoria y extender el sistema de registros, la Unidad de Control y el repertorio de instrucciones de Morris Mano para soportar operaciones de pila y detección de límites.

- Implementar en Rust el núcleo de simulación con evaluación combinacional y secuencial de circuitos, persistencia de diseños y ejecución ciclo a ciclo de la CPU extendida.

- Desarrollar un ensamblador y un intérprete hexadecimal con soporte para directivas de memoria, tabla de símbolos, diagnósticos de compilación y compatibilidad con archivos procedentes de CBMM.

- Construir una aplicación de escritorio con interfaz gráfica interactiva que integre el diseño de circuitos digitales, la visualización jerárquica de la computadora, la inspección en tiempo real de registros y memoria, y un editor de código ensamblador.

- Validar el funcionamiento de la plataforma mediante pruebas unitarias y escenarios de simulación con subrutinas anidadas y recursivas, evaluando su impacto frente al esquema clásico basado en `BSA`.


#pagebreak()
= Marco teórico

== Circuitos digitales  

Los circuitos digitales procesan señales binarias, representadas como `0` y `1`. Las compuertas lógicas realizan operaciones booleanas, por ejemplo, AND, OR y NOT, y pueden combinarse para construir circuitos de mayor complejidad. 
Existen circuitos combinacionales y secuenciales. 

En un circuito combinacional, la salida depende de los valores que reciben sus entradas en ese momento. En cambio, un circuito secuencial incorpora elementos que conservan información, como _latches_ y _flip-flops_; por ello, su salida también depende del estado previo y, en los circuitos sincronizados, del reloj. Esta diferencia permite distinguir la lógica que calcula un resultado de los elementos que recuerdan un valor entre operaciones (Mano & Ciletti, 2013).

== Computadora Básica de Morris Mano

La Computadora Básica de Morris Mano es un modelo didáctico que permite estudiar la organización interna de un computador.

=== Memoria, registros y flip-flops de apoyo

Su memoria principal contiene 4096 palabras de 16 bits y utiliza direcciones desde `000h` hasta `FFFh`. En esta arquitectura, instrucciones y datos comparten la memoria, mientras los registros guardan temporalmente direcciones, instrucciones y resultados durante la ejecución (Mano, 1993).

Cada registro cumple una función específica. `AR` (_Address Register_) conserva la dirección de memoria que se consulta; `PC` (_Program Counter_) señala la siguiente instrucción; `DR` (_Data Register_) mantiene una palabra leída; `AC` (_Accumulator_) guarda operandos y resultados; `IR` (_Instruction Register_) contiene la instrucción en curso; y `TR` (_Temporary Register_) ofrece almacenamiento temporal (Mano, 1993).

Como las direcciones tienen 12 bits, se pueden representar 4096 posiciones. Los registros de datos e instrucciones trabajan con palabras de 16 bits, mientras que `INPR` y `OUTR`, destinados a entrada y salida, manejan 8 bits (Mano, 1993).

Los registros reciben señales de control que determinan si deben cargarse, limpiarse o incrementarse. Además, los _flip-flops_ de apoyo conservan estados de un bit que la unidad de control consulta durante la ejecución. En el modelo de Morris Mano, `I` representa el direccionamiento indirecto; `E` guarda el acarreo de la ALU; `IEN` habilita las interrupciones; `FGI` y `FGO` indican el estado de los dispositivos de entrada y salida; `R` señala una solicitud de interrupción; y `H` representa la detención del procesador. Así se distinguen los datos que procesa la máquina de las condiciones que guían su funcionamiento (Mano, 1993; Mano & Ciletti, 2013).

=== Bus común, ALU y Unidad de Control

Una vez identificados los registros, el bus común puede entenderse como una ruta compartida para trasladar palabras entre ellos y la memoria. Un selector determina qué fuente utiliza el bus en cada momento; esto reduce la necesidad de conectar directamente cada registro con todos los demás. Para que el valor transportado sea inequívoco, solo una fuente debe transmitir a la vez. Si dos fuentes intentan ocupar el bus simultáneamente, se produce una contención (Mano, 1993; Stallings, 2016).

Los datos que llegan al acumulador pueden procesarse mediante la unidad aritmético-lógica (ALU). En el modelo, esta unidad realiza operaciones como suma, AND, complemento y desplazamientos. El _flip-flop_ `E` puede participar como bit de acarreo: conserva el bit que excede el ancho de una suma y puede intercambiar el bit que sale del acumulador durante un desplazamiento. La ALU, por tanto, transforma datos y actualiza las condiciones asociadas al resultado (Mano, 1993; Mano & Ciletti, 2013).

La unidad de control organiza las operaciones en microoperaciones, es decir, acciones sencillas como transferir un valor entre registros, leer memoria o activar la ALU. El contador de secuencia `SC` distingue los tiempos de control (`T0`, `T1` y los siguientes), mientras un decodificador interpreta el código de operación guardado en `IR`. A partir de esa información, la unidad de control activa las señales necesarias para completar cada instrucción como una secuencia ordenada de pasos (Mano, 1993; Stallings, 2016).

=== Repertorio de instrucciones y ciclos

El repertorio de instrucciones, o _Instruction Set Architecture_ (ISA), constituye el contrato entre el _software_ y el _hardware_, ya que define las operaciones que puede solicitar un programa y la forma en que se representan en bits.

En la Computadora Básica, las instrucciones de referencia a memoria (IRM) incluyen un código de operación, un indicador de direccionamiento y un campo de dirección. Las instrucciones de referencia a registro (IRR) y de entrada/salida (IES) utilizan campos que identifican operaciones internas o comunicación con dispositivos. La unidad de control interpreta esa codificación para decidir qué acciones ejecutar (Mano, 1993). Consultar el Anexo B para detalles. 

Toda instrucción atraviesa un ciclo de búsqueda y decodificación. Primero se consulta la dirección señalada por `PC` y se lleva la instrucción a `IR`; luego se incrementa `PC` y se interpreta el contenido de `IR`. Si se usa direccionamiento indirecto, se consulta memoria para obtener la dirección efectiva antes de ejecutar la operación. Finalmente, la unidad de control realiza las microoperaciones correspondientes. Esta secuencia permite que el procesador repita un procedimiento común para instrucciones distintas (Mano, 1993).

Respecto a la interrupción permite atender temporalmente un evento que requiere respuesta del procesador. Cuando existe una solicitud y las interrupciones están habilitadas, la unidad de control guarda el punto de ejecución necesario, transfiere el control a una rutina de servicio y, posteriormente, permite continuar el programa interrumpido. En la arquitectura clásica, el retorno utiliza una posición fija de memoria; esta característica se relaciona con la necesidad de estudiar mecanismos que permitan conservar varios retornos (Mano, 1993).

== Pila por _hardware_ y puntero
 
La pila es una estructura de almacenamiento que sigue el principio LIFO (_Last In, First Out_): el último elemento insertado es el primero que se retira. El registro puntero de pila, denominado `SP`, señala la posición superior. Una pila puede conservar datos temporales y direcciones de retorno. Por ejemplo, al llamar a una subrutina, el procesador puede guardar la dirección a la que debe volver y recuperarla cuando la rutina termina (Mano, 1993; Stallings, 2016).

Como los elementos se extraen en orden inverso al que fueron insertados, las operaciones de inserción y extracción deben mantenerse equilibradas. Si un procedimiento guarda datos temporales en la pila, debe retirarlos antes de recuperar la dirección de retorno. De lo contrario, el procesador podría tomar un dato como si fuera una dirección. Esta regla es importante para que las llamadas a procedimientos y las interrupciones restauren correctamente el estado de ejecución (Mano, 1993; Stallings, 2016).


Ahora bien, es importante comprender la diferencia entre _Register Stack_ frente a _Memory Stack_. El primero, pila de registros almacena sus elementos en un conjunto de registros dedicado. Puede ofrecer accesos rápidos, pero su capacidad está limitada por la cantidad de registros disponibles. En cambio, el segundo, pila en memoria reserva una región de la memoria principal y usa `SP` para ubicar el elemento superior. Su capacidad puede ser mayor, aunque cada inserción o extracción requiere acceder a memoria. Estas alternativas representan distintos compromisos entre velocidad, capacidad y complejidad del _hardware_ (Mano, 1993; Stallings, 2016).

Además, en una pila ubicada en memoria, el espacio reservado debe delimitarse para evitar que sus datos sobrescriban instrucciones o variables del programa. También se debe definir cómo cambia `SP` al insertar y retirar elementos, y qué ocurre cuando se alcanza el límite de capacidad. Estos aspectos son parte del diseño de una pila por _hardware_ y se concretan para una arquitectura determinada en el apartado siguiente (Mano, 1993; Stallings, 2016).

== Serialización y formato RON

La serialización es el proceso de convertir estructuras de datos en una representación que pueda almacenarse o transmitirse, mientras que la deserialización permite reconstruirlas a partir de dicha representación. En Rust, Serde proporciona herramientas para implementar ambos procesos mediante estructuras y tipos de datos. Entre los formatos compatibles se encuentra RON (_Rusty Object Notation_), que ofrece una representación textual legible y estructurada, basada en una sintaxis similar a la de Rust. Estas herramientas permiten conservar información entre sesiones y recuperarla posteriormente (Serde Project, s. f.; RON Project, s. f.).

== Comunicación IPC e interfaz gráfica

En arquitecturas de escritorio que separan la lógica de cómputo de la interfaz de usuario, la comunicación entre procesos (IPC) permite intercambiar órdenes y resultados de forma controlada. En Tauri, este puente se basa en solicitudes y respuestas serializadas mediante comandos invocados desde el entorno web hacia el proceso nativo (Tauri, s. f.).

Para la representación visual de sistemas digitales, las bibliotecas de grafos interactivos proporcionan la base para manipular nodos, puertos y conexiones. React Flow ofrece esta infraestructura mediante nodos conectables y eventos de interacción sobre los que se construyen editores personalizados (React Flow, s. f.). De manera complementaria, la edición de código en entornos web requiere componentes extensibles: CodeMirror está diseñado como un editor modular que incorpora capacidades como numeración de líneas, plegado y diagnósticos mediante extensiones (CodeMirror, s. f.).

#pagebreak()
= Módulo de pila


La computadora básica de Morris Mano utiliza una única posición de memoria para almacenar la dirección de retorno de una subrutina mediante BSA. Esto limita la ejecución de llamadas anidadas y recursivas, debido a que cada nueva llamada puede sobrescribir la dirección de retorno anterior. Para superar esta limitación, se incorpora un módulo de pila por _hardware_ que permite almacenar dinámicamente datos y direcciones de retorno. 

Su diseño comprende la organización de la memoria, la integración del registro `SP` (_Stack Pointer_) y la ampliación del repertorio de instrucciones.
  
== Diseño del _hardware_ de pila

Al revisar los enfoques existentes se identificó dos alternativas para implementar una pila por _hardware_ en la arquitectura de Morris Mano: la pila en memoria principal (_Memory Stack_) y la pila de registros (_Register Stack_), ambas descritas en el marco teórico. 

Para elegir un enfoque u otro, se compararon considerando su capacidad, velocidad de acceso, complejidad de integración y posibilidades de crecimiento. Aunque la pila de registros permite operaciones más rápidas por disponer de almacenamiento propio, su capacidad depende de la cantidad de registros incorporados y requiere añadir otro bloque de almacenamiento. En cambio, la pila en memoria principal permite aprovechar la memoria existente y disponer de mayor flexibilidad para almacenar datos y direcciones de retorno durante llamadas anidadas y recursivas. 

De esa manera, debido a que esta ultima permite incorporar el manejo dinámico de la pila sin modificar sustancialmente la organización del almacenamiento del procesador, se consideró más adecuada para la extensión propuesta.  

Para administrar la región de memoria seleccionada se incorpora `SP` (_Stack Pointer_) como un registro de 12 bits, dado que debe representar cualquiera de las direcciones disponibles. Se mantiene así la correspondencia entre el ancho del registro y el espacio de direccionamiento, mientras que los elementos almacenados conservan el formato de 16 bits.

Respecto a la organización de la pila, se optó por un crecimiento hacia direcciones menores: antes de insertar una palabra, `SP` se decrementa y el contenido se almacena en la nueva dirección; al retirar un elemento, primero se lee la palabra apuntada y después se incrementa `SP`. Esta disposición permite ubicar la pila en la parte superior del espacio de direcciones y mantener las posiciones inferiores disponibles para las instrucciones y los datos del programa.

Se establece `000h` como valor inicial de `SP` para representar una pila vacía. Esta elección permite aprovechar el comportamiento modular del registro de 12 bits, ya que el primer decremento conduce a `FFFh`, donde se almacena el primer elemento. Así, no es necesario incorporar una posición adicional para representar el estado vacío. 

A partir de esta organización, se evaluaron dos alternativas para establecer el límite inferior de la región: incorporar un registro adicional `SL` (_Stack Limit_), que almacenara dinámicamente la última dirección ocupada por el programa, o definir una frontera mediante un parámetro configurable. Se eligió la segunda alternativa porque permite ajustar el espacio reservado sin añadir otro registro físico al procesador. Por defecto, se establece `F00h` como límite inferior, por lo que las direcciones `F00h`–`FFFh` quedan reservadas para la pila, con una capacidad de 256 palabras de 16 bits. Este valor puede modificarse según las necesidades del programa y la disponibilidad de memoria.

La integración de `SP` en el _datapath_ requirió evaluar cómo conectarlo al direccionamiento de memoria sin alterar el bus común existente. Se consideró utilizar la combinación `000` del selector `S2 S1 S0`, pero se descartó porque esta representa la ausencia de una fuente en el bus y debe conservarse para el funcionamiento de la arquitectura original. También se evaluó ampliar el selector a cuatro bits, aunque esto implicaría modificar los multiplexores existentes para incorporar nuevos canales, cuando `SP` únicamente necesita intervenir en la selección de direcciones. 

Por ello, se optó por conservar el selector original e incorporar un multiplexor de direcciones `2×1` y 12 bits en la entrada de carga de `AR`. Una entrada recibe la dirección proveniente del bus común y la otra recibe directamente el valor de `SP`. La señal `S_SP` determina cuál se transfiere a `AR`: cuando vale `0`, se mantiene el direccionamiento habitual; cuando vale `1`, se utiliza la dirección indicada por el puntero de pila. De esta manera, se conserva el mecanismo de acceso a memoria y no es necesario modificar el ancho del bus de datos ni conectar `SP` a los demás registros.

La utilización de una región compartida con la memoria principal también requiere establecer mecanismos para evitar que las operaciones de pila invadan el espacio destinado al programa o accedan a posiciones cuando no existen elementos almacenados. 

Para ello, se contemplan dos condiciones de error. La primera, _Stack Underflow_ y ocurre cuando se intenta ejecutar `POP` o `RET` con `SP = 000h`. Se adopta esta condición porque dicho valor representa el estado de pila vacía, sin necesidad de examinar el contenido de la memoria, que podría contener una palabra de cero válida. La segunda, _Stack Overflow_ y ocurre cuando se intenta insertar un elemento después de alcanzar el límite inferior configurado. Por ejemplo, con el límite `F00h`, las 256 posiciones comprendidas entre `FFFh` y `F00h` pueden ocuparse; una inserción adicional debe rechazarse para evitar que la escritura alcance otras posiciones de memoria.

La detección de estas condiciones se realiza antes de modificar `SP` y efectuar el acceso correspondiente a memoria. Se establecen variantes específicas de `ErrorNucleo` para representar ambos casos, las cuales se propagan hasta la interfaz para detener el avance de la CPU y presentar el motivo del fallo. Asimismo, el ensamblador advierte cuando las instrucciones o los datos del programa invaden el intervalo reservado para la pila. Así se establecen controles tanto durante la distribución de memoria del programa como durante la ejecución de las operaciones de pila.

== Extensión del Repertorio de instrucciones

Para utilizar la pila desde los programas en ensamblador, se evaluó la incorporación de instrucciones que permitieran almacenar datos, recuperarlos y gestionar las direcciones de retorno: `PSH`, `POP`, `RET` y `BSS`. Las tres primeras no requieren una dirección como operando, por lo que pueden utilizar los bits menos significativos disponibles en el formato de las instrucciones de entrada y salida (`Fxxx`). 
Esta distribución permite conservar el decodificador original, sin ampliar el selector de operaciones ni modificar las codificaciones existentes. De esta manera, `PSH` se asigna a `F008h` y almacena el contenido de `AC` en la pila; `POP`, codificada como `F004h`, recupera la palabra superior y la transfiere a `AC`; y `RET`, identificada por `F002h`, recupera la dirección de retorno y la transfiere a `PC`.

Para implementar las llamadas a subrutinas se incorpora `BSS` (_Branch and Save Address on Stack_), con el código `F001h`. Debido a que esta instrucción necesita una dirección de destino de 12 bits, se requiere un formato que permita incluir dicho operando sin modificar el repertorio original. Se analizaron tres posibilidades: reemplazar `BSA`, reutilizar su variante indirecta o asignar a `BSS` un formato de dos palabras.

Se eligió la última alternativa porque permite conservar `BSA` y disponer de ambos mecanismos en el mismo procesador, lo que facilita mantener la compatibilidad y comparar su funcionamiento. Por consiguiente, la primera palabra contiene el código de operación `F001h` y la segunda almacena la dirección de destino. Aunque esta elección requiere un ciclo adicional para leer el operando, evita alterar la interpretación del direccionamiento indirecto y mantiene disponible el mecanismo clásico.

Las instrucciones incorporadas cumplen funciones diferenciadas dentro del manejo de la pila. `PSH` y `POP` permiten preservar datos del acumulador durante la ejecución de una subrutina, mientras que `BSS` y `RET` administran las direcciones de retorno.

Esta distinción es necesaria porque todos los elementos se almacenan como palabras de 16 bits y el _hardware_ no identifica automáticamente si el valor superior representa un dato o una dirección. Por ello, el programa debe retirar los datos temporales en orden inverso al que fueron insertados antes de ejecutar `RET`. Si se omite esta operación, la instrucción podría interpretar un dato como una dirección de salto y alterar el flujo de ejecución.

Después del ciclo común de búsqueda y decodificación, la unidad de control ejecuta las microoperaciones correspondientes. En `PSH`, primero se decrementa `SP`; luego, su nuevo valor se transfiere a `AR` y se escribe en memoria el contenido de `AC`. En `POP`, se utiliza la dirección indicada por `SP` para leer la palabra hacia `DR`; a continuación, se carga su contenido en `AC` y se incrementa `SP`.

`RET` realiza una secuencia de lectura semejante, pero transfiere el valor recuperado a `PC` en lugar de hacerlo a `AC`. Después, incrementa `SP` para retirar la dirección de retorno. Esta separación entre las operaciones permite utilizar la misma estructura de almacenamiento para datos y direcciones sin confundir sus respectivos propósitos.

Por su parte, `BSS` requiere una secuencia adicional porque su dirección de destino se encuentra en la segunda palabra de la instrucción. Primero se lee dicha palabra y se conserva temporalmente en `TR`. Luego, `PC` avanza para señalar la instrucción posterior al operando, cuyo valor corresponde a la dirección de retorno de la subrutina. A continuación, se decrementa `SP`, se transfiere su nuevo valor a `AR` y se escribe en memoria el contenido actualizado de `PC`. Finalmente, el destino almacenado en `TR` se transfiere a `PC`, iniciando la ejecución de la subrutina.

Se eligió utilizar `TR` para conservar temporalmente el destino porque este debe permanecer disponible mientras se prepara y almacena la dirección de retorno. Además, se mantiene su función en el ciclo de interrupción original, por lo que no se requiere eliminar ni reasignar un registro existente para incorporar la nueva instrucción.

La incorporación de `BSS` no reemplaza a `BSA`, de modo que ambos mecanismos permanecen disponibles. Mientras la instrucción original conserva su funcionamiento basado en una posición fija de memoria, la nueva instrucción permite almacenar cada dirección de retorno en una posición independiente de la pila. Esto posibilita organizar llamadas anidadas y recursivas, siempre que cada invocación retire los datos temporales que haya almacenado antes de ejecutar `RET`. 

El mismo principio de conservación del contexto permite utilizar la pila durante el tratamiento de interrupciones, almacenando dinámicamente la dirección de retorno en lugar de depender exclusivamente de la posición fija del mecanismo clásico. Sin embargo, se mantiene la desactivación de interrupciones al ingresar al servicio (`IEN ← 0`), por lo que el anidamiento no se produce automáticamente. Para habilitarlo, la rutina tendría que permitir expresamente nuevas interrupciones y garantizar previamente el resguardo del estado necesario.

Finalmente, vale señalar que se decidió mantener la ALU original de Morris Mano, sin incorporar circuitos dedicados para operaciones como la resta o la raíz cuadrada.

Estas operaciones pueden desarrollarse mediante subrutinas en ensamblador, utilizando las instrucciones de la extensión para preservar resultados temporales y gestionar llamadas entre procedimientos. La resta se puede obtener mediante complemento a dos, mientras que operaciones compuestas como la multiplicación, la división entera y la raíz cuadrada pueden resolverse mediante algoritmos iterativos y llamadas a otras subrutinas. Esta decisión mantiene el alcance de la modificación centrado en el módulo de pila y, al mismo tiempo, proporciona operaciones que permiten evaluar su utilidad en programas con llamadas anidadas y almacenamiento temporal.

#pagebreak()
= Arquitectura e implementación de NewMand.rs

== Núcleo de simulación

El núcleo de simulación, implementado en `crates/core`, comprende el _datapath_ y la unidad de control de la computadora. Su comportamiento se expresa como operaciones sobre el estado interno, sin depender de React ni de Tauri. La CPU integra memoria de 4096 palabras de 16 bits, registros de datos y direcciones, _flip-flops_ de apoyo, bus común, ALU, contador de secuencia y unidad de control. Cada pulso procesa la microoperación correspondiente y actualiza los registros y señales implicados; cuando se solicita avanzar una instrucción, se repiten los pulsos hasta terminar su secuencia.

El mismo núcleo incluye un evaluador para los circuitos del lienzo. Las conexiones guardan el nodo de origen, el puerto de salida, el nodo de destino y el puerto de entrada. Esta identificación permite que varios cables lleguen a diferentes entradas de un componente y que una salida se distribuya a otros nodos. Las compuertas `AND`, `OR`, `NOT`, `XOR`, `NAND` y `NOR`, junto con los pines `Pin IN` y `Pin OUT`, se evalúan como señales booleanas. El resultado se propaga por las dependencias del circuito; si se detecta un ciclo combinacional o una compuerta sin ninguna entrada conectada, el evaluador devuelve un error en lugar de presentar ese circuito como válido.

Además de las compuertas básicas, el evaluador contiene componentes combinacionales y secuenciales como multiplexores, demultiplexores, codificadores, decodificadores, sumadores, _latches_, _flip-flops_, registros y contadores. Las señales elementales son de un bit. Los componentes de cuatro bits exponen varios puertos de un bit, de modo que cada posición puede conectarse y observarse individualmente. Los componentes secuenciales mantienen un estado entre evaluaciones y lo actualizan de acuerdo con sus entradas de control y los flancos de reloj del modelo. La simulación representa lógica digital ideal, sin retardos de propagación ni niveles eléctricos analógicos.

El módulo `Stack` administra las inserciones y extracciones sobre la memoria, y el registro `SP` permite ubicar el tope de esa región. El _datapath_ incorpora una selección dedicada para cargar `SP` en `AR`, sin modificar los tres bits que seleccionan las fuentes del bus común. De esta forma, la pila se integra con la memoria ya existente y comparte con el resto de la CPU la detección de direcciones y errores.

=== Persistencia en formato `.ron`

Para conservar los diseños entre sesiones, NewMand.rs define sus estructuras de persistencia mediante Serde y utiliza RON como formato de almacenamiento. El esquema contempla los nodos de los circuitos, con sus identificadores, tipos, etiquetas y coordenadas; las conexiones, con los nodos y puertos que relacionan; y las definiciones internas de los componentes reutilizables. Asimismo, los archivos de simulación pueden incluir parámetros iniciales de la computadora y una lista de palabras de memoria. Esta organización permite almacenar tanto la estructura de los circuitos como la configuración necesaria para recuperar una simulación.

El guardado del circuito conserva el diseño y las conexiones identificadas por puerto, lo cual es necesario para reconstruir correctamente componentes con varias entradas o salidas. No equivale, sin embargo, a una captura completa de la ejecución del lienzo: los valores temporales de _latches_, _flip-flops_ y contadores no se guardan. Además, el esquema tiene un campo para `sp_inicial`, pero el constructor actual de la CPU no lo aplica al cargar el archivo; la pila vuelve a su estado vacío mientras se restablecen PC, límite de pila, modo de interrupción y memoria. Esta distinción evita asumir que abrir un RON recupera todo el estado dinámico anterior.

=== Contratos de estado y manejo de errores

La comunicación entre el núcleo y la interfaz requiere contratos de datos estables. `EstadoSimulacion` reúne los valores que deben mostrarse después de una operación: registros, `SP`, _flip-flops_ de apoyo, contador `SC`, selección y valor del bus, señales de memoria, ciclos transcurridos y contenido de memoria. La interfaz representa esta respuesta en los paneles de depuración sin volver a calcular las microoperaciones.

Los fallos se expresan mediante variantes de `ErrorNucleo`, entre ellas dirección inválida, selector de bus inválido, contención de fuentes, conflicto de acceso a memoria, controles de registro en conflicto, límite de pila inválido, _Stack Overflow_, _Stack Underflow_, instrucción desconocida, CPU detenida, ciclo combinacional y circuito inválido. Al conservar el tipo del error y su mensaje, la capa de interfaz puede explicar qué condición impidió continuar y resaltar el problema correspondiente.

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
    columns: (1.3fr, 0.75fr, 1fr, 1.3fr),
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

Para mantener el desacoplamiento entre el motor de simulación en Rust y la interfaz web, se adoptó Tauri v2 como puente IPC. La interfaz en TypeScript invoca comandos asíncronos mediante `invoke` hacia `tauri/src/main.rs`, donde se exponen operaciones de control de la CPU (`step_clock`, `step_instruction`, `get_state`, `reset`, `load_program`), validación y ensamblado de código, y evaluación o persistencia de circuitos. Dado que múltiples acciones de la interfaz pueden dispararse de forma concurrente, la sesión compartida —que agrupa la CPU, la configuración inicial y el circuito activo— se protege mediante un `Mutex` en Rust: cada comando adquiere el bloqueo antes de consultar o modificar el estado y lo libera al concluir, evitando alteraciones simultáneas sobre los registros o la memoria. Asimismo, las respuestas conservan sus estructuras tipadas (`EstadoSimulacion`, `ResultadoCircuito`) y sus variantes de error sin convertirlas en texto plano, de modo que la interfaz pueda presentar diagnósticos precisos.

El guardado y la apertura de archivos también atraviesan esta frontera mediante comandos dedicados. La interfaz traduce el grafo visual hacia las estructuras de circuito del núcleo, preservando el puerto de origen y destino de cada conexión, para que Rust serialice el esquema en formato RON. En Windows, la selección de rutas se resuelve mediante diálogos nativos del sistema operativo para archivos `.ron` y `.asm`; en otras plataformas, la implementación actual de estos diálogos devuelve un error, por lo que dicha funcionalidad queda acotada al entorno Windows.

Sobre este puente se construye el entorno visual de circuitos con `@xyflow/react`, separado en dos modos operativos para evitar modificaciones accidentales durante la simulación: en Modo Edición se colocan, mueven y conectan nodos mediante puertos diferenciados de entrada y salida, mientras que en Modo Interacción se conmutan las entradas y se observa la propagación de señales. De manera complementaria, la vista Computadora presenta una representación esquemática jerárquica de la CPU —con acceso a la unidad de control y su bloque `BusqDec`, el `Bus16Bits`, la ALU, la memoria y los registros— donde es posible descender a subcircuitos internos hasta observar sus compuertas. El espacio de trabajo incorpora además control de frecuencia de reloj entre 0.25 Hz y 2048.0 kHz, historial de deshacer con `Ctrl + Z`, temas claro y oscuro de estilo Blueprint Académico y avisos visuales ante circuitos inválidos reportados por el núcleo.

Finalmente, la ejecución se acompaña mediante un panel lateral con tres pestañas de inspección y desarrollo integradas. La pestaña Registros presenta `AC`, `DR`, `AR`, `IR`, `PC`, `TR`, `SP`, `INPR` y `OUTR` en su ancho de bits correspondiente junto con los indicadores de los _flip-flops_ de apoyo, permitiendo contrastar cada valor con las señales de control activas. La pestaña Memoria despliega las 4096 palabras en una cuadrícula de 16 filas por 256 columnas, diferenciando visualmente la zona de pila y marcando las posiciones apuntadas por `AR`, `PC` y `SP`, así como el límite configurado, con soporte para carga hexadecimal, edición manual de celdas y reversión de cambios. Por último, la pestaña IDE integra CodeMirror 6 para la edición de código ensamblador con numeración de líneas, plegado y resaltado de la línea activa, acoplando sus diagnósticos en tiempo real con los errores, advertencias y tabla de símbolos devueltos por `crates/asm`.

#pagebreak()
= Pruebas y validación

== Pruebas unitarias

La verificación automatizada de compilación del proyecto se ejecutó mediante `cargo test --workspace` sobre los tres paquetes Rust que conforman el núcleo y el puente de aplicación, obteniendo un total de 73 pruebas aprobadas y ningún fallo. La distribución por paquete y el alcance cubierto se resumen en la @tab-pruebas-unitarias.

#figure(
  table(
    columns: (0.5fr, 0.5fr, 1.95fr),
    [Paquete], [Aprobadas], [Alcance verificado],
    [`crates/core`], [44 / 44], [Compuertas lógicas, evaluador combinacional y secuencial (sumadores, multiplexores, decodificadores, _latches_, _flip-flops_, registros, contadores y cajas negras), memoria de 4096 palabras, bus común con contención, ALU, módulo `Stack`/`SP`, Unidad de Control y persistencia `.ron`.],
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
    [Escenario], [Aspecto evaluado], [Entradas], [Resultado \ verificado],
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


Se diseñó, simuló e implementó un módulo de pila por _hardware_ basado en memoria principal con registro puntero de pila (`SP`) de 12 bits para la Computadora Básica de Morris Mano, integrado en la plataforma educativa NewMand.rs. La conexión de `SP` hacia `AR` mediante el multiplexor controlado por `S_SP` permitió incorporar la pila sin alterar el selector de tres bits del bus común ni comprometer la compatibilidad con el repertorio original.

La ampliación del conjunto de instrucciones mediante los códigos `PSH` (`F008h`), `POP` (`F004h`), `RET` (`F002h`) y `BSS` de dos palabras (`F001h`) habilitó la ejecución de subrutinas anidadas y recursivas junto con la preservación del acumulador `AC` bajo política LIFO. Frente a la instrucción clásica `BSA`, la extensión introdujo una sobrecarga acotada en memoria y pulsos de reloj (`T0` a `T7` en `BSS`), compensada por la eliminación de sobreescritura de retornos y por la detección tipada de `StackOverflow` y `StackUnderflow` respecto al límite configurable de pila (`F00h` por defecto).

El desacoplamiento por capas en Rust, comunicado mediante Tauri v2 con una interfaz reactiva en React y TypeScript, consolidó en una sola aplicación el diseño combinacional y secuencial de circuitos, la visualización jerárquica de la CPU, la inspección en tiempo real de registros y memoria, y un IDE ensamblador e intérprete hexadecimal con verificación continua y soporte para archivos externos provenientes del simulador CBMM.

La validación mediante pruebas unitarias aprobadas en el espacio de trabajo Rust , junto con la ejecución de los tres escenarios funcionales (cálculo del MCD desde archivo CBMM, factorial recursivo y anidamiento de subrutinas en dos niveles), confirmó la coherencia entre la especificación microarquitectónica, el traductor ensamblador y la simulación interactiva.

#pagebreak()
= Referencias bibliográficas

#hang([
  #text(size: 1pt, fill: white)[L] 


CodeMirror. (s. f.). _Reference manual_. #link("https://codemirror.net/docs/ref/")[https://codemirror.net/docs/ref/]

#linebreak() 
#v(-1.5em)
Mano, M. M. (1993). _Computer system architecture_ (3.ª ed.). Prentice Hall.

#linebreak() 
#v(-1.5em)

Mano, M. M., & Ciletti, M. D. (2013). _Digital design: With an introduction to the Verilog HDL_ (5.ª ed.). Pearson Prentice Hall.

#linebreak() 
#v(-1.5em)

React Flow. (s. f.). _Adding interactivity_. #link("https://reactflow.dev/learn/concepts/adding-interactivity")[https://reactflow.dev/learn/concepts/adding-interactivity]

#linebreak() 
#v(-1.5em)

RON Project. (s. f.). _Rusty Object Notation_. #link("https://github.com/ron-rs/ron")[https://github.com/ron-rs/ron]

#linebreak() 
#v(-1.5em)

Rust Project. (s. f.). _The Rust programming language_. #link("https://doc.rust-lang.org/book/")[https://doc.rust-lang.org/book/]

#linebreak() 
#v(-1.5em)

Serde Project. (s. f.). _Data formats_. #link("https://serde.rs/data-format.html")[https://serde.rs/data-format.html]
 
#linebreak() 
#v(-1.5em)

Stallings, W. (2016). _Computer organization and architecture: Designing for performance_ (10.ª ed.). Pearson.

#linebreak() 
#v(-1.5em)

Tauri. (s. f.). _Inter-process communication_. #link("https://v2.tauri.app/concept/inter-process-communication/")[https://v2.tauri.app/concept/inter-process-communication/]
])

#pagebreak()
= Anexos

== Anexo A: Estructura del proyecto
 
``` 
newmand.rs/
├── crates/
│   ├── core/                   -> Núcleo de simulación y CPU
│   │   └── src/
│   │       ├── lib.rs          -> Entrada y exportación
│   │       ├── alu.rs          -> ALU y flip-flop E
│   │       ├── bus.rs          -> Bus común de 16 bits
│   │       ├── circuito.rs     -> Evaluador de circuitos
│   │       ├── control.rs      -> Unidad de control y SC
│   │       ├── error.rs        -> Errores del núcleo
│   │       ├── logic.rs        -> Compuertas lógicas
│   │       ├── memory.rs       -> Memoria 4096 × 16 bits
│   │       ├── persistence.rs  -> Persistencia .ron
│   │       ├── registers.rs    -> Registros de la CPU
│   │       ├── stack.rs        -> Pila y registro SP
│   │       └── tests.rs        -> Pruebas unitarias (44)
│   └── asm/                    -> Ensamblador e intérprete HEX
│       └── src/
│           ├── lib.rs          -> Punto de entrada
│           ├── assembler.rs    -> Ensamblador 2 pasadas
│           ├── cbmm_import.rs  -> Importador RTF CBMM
│           ├── error.rs        -> Errores y advertencias
│           ├── hex.rs          -> Intérprete HEX estricto
│           ├── isa.rs          -> ISA y directivas
│           ├── lexer.rs        -> Analizador léxico
│           └── types.rs        -> Contratos y memoria
├── tauri/                      -> Puente de escritorio Tauri v2
│   └── src/
│       └── main.rs             -> Comandos IPC y Mutex

```

```
├── gui/                        -> Interfaz React 19 + TS
│   └── src/
│       ├── App.tsx             -> Contenedor y modos
│       ├── ipc.ts              -> Comandos hacia Tauri
│       ├── circuitRon.ts       -> Conversión grafo <-> .ron
│       ├── components/          
│       │   ├── CircuitCanvas.tsx      -> Lienzo React Flow
│       │   ├── CircSchematicView.tsx  -> Visor .circ
│       │   ├── AssemblyEditor.tsx     -> Editor CodeMirror 6
│       │   ├── MemoryStackPanel.tsx   -> Memoria y pila
│       │   ├── RegisterInspector.tsx  -> Registros y FF
│       │   └── ...
│       ├── data/                   -> Esquemas .circ y subcircuitos
│       │   └── ...
│       ├── lib/                    -> Evaluador .circ y cables
│       │   └── ...
│       └── types/
│           └── EstadoSimulacion.ts -> Estado de simulación
├── examples/                        
│   └── ...
├── docs/                    -> Documentación e informe
│   ├── VaultMand/           -> Bóveda técnica en MD
│   └── Informe.typ          -> Informe en Typst
└── ...

```

El código fuente completo del proyecto se encuentra publicado en un repositorio de GitHub, disponible en:  

#link("https://github.com/Maxt1165/newmand.rs.git")[https://github.com/Maxt1165/newmand.rs.git]. 

#pagebreak()

== Anexo B: Repertorio de instrucciones y secuencias RTL

En primera instancia, se presenta el formato de instrucción (16 bits). 

#figure(
  table(
    columns: (0.5fr, 0.5fr, 2fr),
    [Bits], [Campo], [Descripción],
    [`15`], [`I`], [Modo de direccionamiento en IRM (`0` directo, `1` indirecto); distingue IRR (`0`) de IES (`1`) cuando `CodOp = 111`.],
    [`14..12`], [`CodOp`], [Código de operación (`000`–`110` para IRM; `111` para IRR e IES).],
    [`11..0`], [`Dir` / `Op`], [Dirección de memoria (12 bits en IRM) o máscara de operación (`B11..B0` en IRR e IES).],
  ),
  caption: [Estructura de palabra de 16 bits de la arquitectura],
)<tab-anexo-formato>


#linebreak()
#v(-1em)
Respecto al ciclo de instrucción e interrupción, en la @tab-anexo-ciclos se detallan las microoperaciones RTL correspondientes a la búsqueda y decodificación (`R = 0`) y al ciclo de interrupción clásico (`R = 1`), activado bajo la condición $T_0' T_1' T_2' ("IEN") ("FGI" + "FGO") : R arrow.l 1$.

#linebreak()
#v(-1em)

#figure(
  table(
    columns: (1fr, 2fr, 1.0fr),
    [Tiempo y Condición], [Microoperaciones RTL], [Señales principales],
    [`T0 R'`], [`AR` $arrow.l$ `PC`], [
      `S = 010` \
      `AR_L`
    ],
    [`T1 R'`], [
      `IR` $arrow.l$ `M[AR]` \
      `PC` $arrow.l$ `PC + 1`
    ], [
      `S = 111` \
      `M_R`, 
      `IR_L`, 
      `PC_I`
    ],
    [`T2 R'`], [
      `D0..D7` $arrow.l$ `DEC(IR[14:12])` \
      `AR` $arrow.l$ `IR[11:0]` \
      `I` $arrow.l$ `IR[15]`
    ], [
      `S = 101` \
      `AR_L`
    ],
    [`T3 D7' I`], [
      `AR` $arrow.l$ `M[AR]` \
      _(dirección indirecta)_
    ], [
      `S = 111` \
      `M_R`, 
      `AR_L`
    ],
    [`R T0`], [
      `AR` $arrow.l$ `000h` \
      `TR` $arrow.l$ `PC`
    ], [
      `AR_C`, 
      `TR_L`
    ],
    [`R T1`], [
      `M[AR]` $arrow.l$ `TR` \
      `PC` $arrow.l$ `000h`
    ], [
      `M_W`, 
      `PC_C`
    ],
    [`R T2`], [
      `PC` $arrow.l$ `PC + 1` \
      `IEN` $arrow.l$ `0` \
      `R` $arrow.l$ `0` \
      `SC` $arrow.l$ `0`
    ], [
      `PC_I`, 
      `SC_C`
    ],
  ),
  caption: [Secuencias RTL del ciclo de búsqueda, decodificación e interrupción],
)<tab-anexo-ciclos>
 
En cuanto a las  diferentes instrucciones sea de referencia a memoria, referencia a registro, de entrada y salida y de pila, finalizan con reinicio simultáneo *`SC` $arrow.l$ `0`*. Estas se detallan en las tablas a continuación:

#figure(
  table(
    columns: (0.8fr, 1fr, 0.7fr, 2fr),
    [Nemónico], [Hex (`I=0` / `I=1`)], [Tiempo], [Microoperaciones RTL],
    table.cell(rowspan: 2)[`AND`], table.cell(rowspan: 2)[`0xxxh` / `8xxxh`], [`T4 D0`], [`DR` $arrow.l$ `M[AR]`],
    [`T5 D0`], [`AC` $arrow.l$ `AC` $and$ `DR` ],
    table.cell(rowspan: 2)[`ADD`], table.cell(rowspan: 2)[`1xxxh` / `9xxxh`], [`T4 D1`], [`DR` $arrow.l$ `M[AR]`],
    [`T5 D1`], [`AC` $arrow.l$ `AC + DR` \ `E` $arrow.l$ $C_"out"$ ],
    table.cell(rowspan: 2)[`LDA`], table.cell(rowspan: 2)[`2xxxh` / `Axxxh`], [`T4 D2`], [`DR` $arrow.l$ `M[AR]`],
    [`T5 D2`], [`AC` $arrow.l$ `DR`],
    [`STA`], [`3xxxh` / `Bxxxh`], [`T4 D3`], [`M[AR]` $arrow.l$ `AC`],
    [`BUN`], [`4xxxh` / `Cxxxh`], [`T4 D4`], [`PC` $arrow.l$ `AR`],
    table.cell(rowspan: 2)[`BSA`], table.cell(rowspan: 2)[`5xxxh` / `Dxxxh`], [`T4 D5`], [`M[AR]` $arrow.l$ `PC` \ `AR` $arrow.l$ `AR + 1`],
    [`T5 D5`], [`PC` $arrow.l$ `AR`],
    table.cell(rowspan: 3)[`ISZ`], table.cell(rowspan: 3)[`6xxxh` / `Exxxh`], [`T4 D6`], [`DR` $arrow.l$ `M[AR]`],
    [`T5 D6`], [`DR` $arrow.l$ `DR + 1`],
    [`T6 D6`], [`M[AR]` $arrow.l$ `DR` \ si `DR = 0` entonces `PC` $arrow.l$ `PC + 1`],
  ),
  caption: [Repertorio de instrucciones de referencia a memoria (IRM) `D0` a `D6`],
)<tab-anexo-irm>

Vale precisar que las instrucciones base de referencia a registro se ejecutan en el pulso `T3 D7 I' Bi`

#figure(
  table(
    columns: (0.7fr, 0.7fr, 0.6fr, 2.2fr),
    [Nemónico], [Hex], [Bit], [Microoperación RTL],
    [`CLA`], [`7800h`], [`B11`], [`AC` $arrow.l$ `0`],
    [`CLE`], [`7400h`], [`B10`], [`E` $arrow.l$ `0`],
    [`CMA`], [`7200h`], [`B9`], [`AC` $arrow.l$ `AC'`],
    [`CME`], [`7100h`], [`B8`], [`E` $arrow.l$ `E'`],
    [`CIR`], [`7080h`], [`B7`], [`AC` $arrow.l$ `shr(AC)`, `AC[15]` $arrow.l$ `E`, `E` $arrow.l$ `AC[0]`],
    [`CIL`], [`7040h`], [`B6`], [`AC` $arrow.l$ `shl(AC)`, `AC[0]` $arrow.l$ `E`, `E` $arrow.l$ `AC[15]`],
    [`INC`], [`7020h`], [`B5`], [`AC` $arrow.l$ `AC + 1`],
    [`SPA`], [`7010h`], [`B4`], [Si `AC[15] = 0` (`AC > 0`): `PC` $arrow.l$ `PC + 1`],
    [`SNA`], [`7008h`], [`B3`], [Si `AC[15] = 1` (`AC < 0`): `PC` $arrow.l$ `PC + 1`],
    [`SZA`], [`7004h`], [`B2`], [Si `AC = 0`: `PC` $arrow.l$ `PC + 1`],
    [`SZE`], [`7002h`], [`B1`], [Si `E = 0`: `PC` $arrow.l$ `PC + 1`],
    [`HLT`], [`7001h`], [`B0`], [`H` $arrow.l$ `0` _(detiene la computadora)_],
  ),
  caption: [Repertorio de instrucciones de referencia a registro (IRR)],
)<tab-anexo-irr>

Instrucciones de entrada y salida (IES) (`D7 = 1`, `I = 1`)

Las instrucciones base IES (`B11` a `B6`) se ejecutan en el pulso `T3 D7 I Bi`.

#figure(
  table(
    columns: (0.7fr, 0.7fr, 0.7fr, 2.3fr),
    [Nemónico], [Hex], [Bit], [Microoperación RTL (bajo `D7 I`)],
    [`INP`], [`F800h`], [`B11`], [`AC[7:0]` $arrow.l$ `INPR`, `FGI` $arrow.l$ `0`],
    [`OUT`], [`F400h`], [`B10`], [`OUTR` $arrow.l$ `AC[7:0]`, `FGO` $arrow.l$ `0`],
    [`SKI`], [`F200h`], [`B9`], [Si `FGI = 1` entonces `PC` $arrow.l$ `PC + 1`],
    [`SKO`], [`F100h`], [`B8`], [Si `FGO = 1` entonces `PC` $arrow.l$ `PC + 1`],
    [`ION`], [`F080h`], [`B7`], [`IEN` $arrow.l$ `1`],
    [`IOF`], [`F040h`], [`B6`], [`IEN` $arrow.l$ `0`],
  ),
  caption: [Repertorio de instrucciones de entrada y salida (IES)],
)<tab-anexo-ies>

Respecto a las instrucciones de extensión de pila (`D7 = 1`, `I = 1`), ocupan los bits libres `B3` a `B0` del mismo grupo (`Fxxxh`) y emplean secuencias multipulso controladas por `SC`.

#figure(
  table(
    columns: (0.7fr, 0.7fr, 0.7fr, 2.3fr),
    [Nemónico], [Hex], [Bit], [Secuencia RTL de ejecución (bajo `D7 I`)],
    [`PSH`], [`F008h`], [`B3`], [
      `T3`: \
      #h(1.2em) Si `SP = stack_limit` $arrow.r$ _Stack Overflow_ \
      #h(1.2em) Sino `SP` $arrow.l$ `SP - 1` \
      `T4`: `AR` $arrow.l$ `SP` (`S_SP = 1`) \
      `T5`: `M[AR]` $arrow.l$ `AC`
    ],
    [`POP`], [`F004h`], [`B2`], [
      `T3`: \
      #h(1.2em) Si `SP = 000h` $arrow.r$ _Stack Underflow_ \
      #h(1.1em) Sino `AR` $arrow.l$ `SP` (`S_SP = 1`) \
      `T4`: `DR` $arrow.l$ `M[AR]` \
      `T5`: `AC` $arrow.l$ `DR`, `SP` $arrow.l$ `SP + 1`
    ],
    [`RET`], [`F002h`], [`B1`], [
      `T3`: \
      #h(1.2em) Si `SP = 000h` $arrow.r$ _Stack Underflow_ \
      #h(1.2em) Sino `AR` $arrow.l$ `SP` (`S_SP = 1`) \
      `T4`: `PC` $arrow.l$ `M[AR]`, `SP` $arrow.l$ `SP + 1`
    ],
    [`BSS`], [`F001h`], [`B0` _(2 pal.)_], [
      `T3`: \
      #h(1.2em) Si `SP = stack_limit` $arrow.r$ _Stack Overflow_ \
      #h(1.2em) Sino `AR` $arrow.l$ `PC` \
      `T4`: `TR` $arrow.l$ `M[AR]`, `PC` $arrow.l$ `PC + 1`, `SP` $arrow.l$ `SP - 1` \
      `T5`: `AR` $arrow.l$ `SP` (`S_SP = 1`) \
      `T6`: `M[AR]` $arrow.l$ `PC` \
      `T7`: `PC` $arrow.l$ `TR`
    ],
  ),
  caption: [Repertorio de instrucciones de extensión de pila por _hardware_],
)<tab-anexo-pila>
== Anexo C: Programas de ejemplo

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
// Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-16 12:00:15 -05:00
