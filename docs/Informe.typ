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
      NewMand.rs: simulador de circuitos y computadora Morris Mano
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

#set text(font: "IBM Plex Sans", size: 10.5pt, fill: black, lang: "es")
#show par: set par(
  justify: true,
  leading: 0.9em,
  first-line-indent: 1.27cm,
)

// Estilo de títulos
#show heading.where(level: 1): it => [
  #v(0.5em)
  #align(center)[
    #set text(size: 11pt, weight: "bold")
    #it.body
  ]
  #v(0.5em)
]

#show heading.where(level: 2): it => [
  #v(0.5em)
  #block(width: 100%, breakable: false)[
    #set par(first-line-indent: -10pt)
    #set text(size: 11pt, weight: "bold")
    #it.body
  ]
  #v(1em)
]

#show heading.where(level: 3): it => [
  #v(0.5em)
  #block(width: 100%, sticky: true)[
    #set par(first-line-indent: 0pt)
    #set text(size: 12pt, weight: "bold")
    #it.body
  ]
  #v(0.4em)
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
#show table.cell: set par(justify: true)

// Formato de títulos de figuras y tablas
#show figure.caption: it => {
  set text(size: 10pt, fill: black)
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
  #text(size: 12pt, weight: "bold")[
    NewMand.rs: Simulador de circuitos digitales y computadora Morris Mano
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
  [Nombre del docente]

  #v(1cm)
  *CURSO:*
  #v(0.1cm)
  Arquitectura de Computadores
]

#v(1.5cm)
#align(center)[
  #set par(first-line-indent: 0pt, justify: false)
  PIURA - PERÚ
  #linebreak()
  (2026-II)
]

#pagebreak()

// Índice
#outline(title: [Índice], indent: 1.5em, depth: 3)

#pagebreak()
#in-outline.update("si")

// El contenido del informe se incorporará a partir de aquí.
