---
tags:
  - ensamblador
  - asm
  - isa
  - memoria
  - newmand-rs
estado: borrador
---
# Especificación del Ensamblador (`crates/asm`)

Diseño técnico del módulo `crates/asm`, responsable del análisis léxico y sintáctico del lenguaje ensamblador de Morris Mano (con extensión de pila), la carga hexadecimal directa y la generación de la imagen binaria de memoria de 16 bits para `crates/core`.

Relacionado: [[Indice]] | [[general/Arquitectura Propuesta]] | [[core/Repertorio de Instrucciones (ISA)]] | [[core/inicio]] | [[ide/ide]]

---

## 1. Modelo de Memoria y Contrato de Salida

La memoria principal de la computadora básica consta de `4096` palabras de `16` bits (`0x000..=0xFFF`), modelada en `crates/core` como un arreglo indexado por dirección de 12 bits (`[u16; 4096]`).

### 1.1. Flujo directo en memoria (sin archivos intermedios)

Tanto el ensamblador simbólico como el parser hexadecimal operan en Rust puro (sin dependencias de `tauri/` ni `gui/`) y producen la misma estructura de salida en memoria:

```rust
pub struct ProgramaCompilado {
    pub pc_inicial: u16,
    pub memoria: Vec<(u16, u16)>,          // Pares (direccion, palabra_16bits)
    pub tabla_simbolos: BTreeMap<String, u16>, // Conserva capitalizacion original declarada
    pub mapa_lineas: BTreeMap<u16, usize>, // direccion -> numero de linea fuente
    pub advertencias: Vec<AdvertenciaAsm>,
    pub estadisticas: EstadisticasAsm,     // Conteo IRM, IRR, IES e IRS
    pub codigo_normalizado: Option<String>,
}
```

- **Tratamiento uniforme de todas las palabras (incluido el valor `0`):** todas las instrucciones y directivas (`DEC 0`, `HEX 0`, etc.) se registran y sobrescriben en memoria del mismo modo, sin filtrar ni omitir los pares con valor `0`. Esto evita casos especiales durante la compilación y la carga.
- **Carga en `crates/core`:** el núcleo recorre los pares `(direccion, valor)` y escribe `ram[direccion as usize] = valor` directamente sobre el arreglo de `4096` palabras.
- **Persistencia `.ron`:** la serialización a disco ocurre únicamente cuando el usuario guarda un proyecto o ejemplo en `examples/`, utilizando `serde` + `ron`, almacenando todos los pares `(direccion, valor)` escritos sin filtrar ceros (alineado con [[core/inicio]]).

---

## 2. Reglas del Contador de Localización (`LC`) y Asignación en Memoria

El ensamblador recorre el código en **dos pasadas** (Pasada 1: resolución de direcciones y tabla de símbolos; Pasada 2: traducción a palabras `u16`), manteniendo un contador de localización `LC` de 12 bits (`0x000..=0xFFF`):

1. **Dirección inicial por defecto:** si el archivo no inicia con `ORG`, `LC` comienza en `0x000`.
2. **Directiva `ORG dir`:** reemplaza `LC = dir` (no suma al valor previo). Un mismo programa puede contener múltiples `ORG` en cualquier orden.
3. **Punto de entrada (`pc_inicial`) y `INI`:**
   - `pc_inicial` es siempre `0x000` por defecto; `ORG` únicamente desplaza `LC` y **no** modifica `pc_inicial`.
   - La única forma de establecer un `pc_inicial` distinto de `0x000` es mediante `INI` (como directiva o etiqueta de inicio `ini,` según la convención de CBMM). Esto permite declarar uno o más `ORG` previos y fijar el punto de entrada en la dirección donde aparezca `INI`. En el caso de usarse como etiqueta (`ini,`), conserva también su validez como destino de saltos (por ejemplo `bun ini`).
4. **Avance de `LC` por línea:**
   - Instrucciones de 1 palabra (IRM, IRR, IES, `PSH`, `POP`, `RET`), `DEC` y `HEX` → `LC += 1`.
   - Instrucción `BSS Dir` (`F001`, 2 palabras según [[core/Repertorio de Instrucciones (ISA)]]) → escribe `0xF001` en `LC`, escribe la dirección `Dir` de 12 bits en `(LC + 1) & 0xFFF` y avanza `LC += 2`.
   - Líneas vacías, comentarios `/...` y `END` → `+0`.
5. **Desbordamiento circular (*wrap-around*):** si `LC` supera `0xFFF`, continúa modularmente en `0x000` (`(LC + 1) & 0xFFF`), sobrescribiendo desde `0x000` y emitiendo una advertencia.
6. **Colisiones entre bloques `ORG`:** si una escritura coincide con una dirección previamente ocupada, se sobrescribe con el nuevo valor y se emite una advertencia.
7. **Zona reservada de la pila (`stack_limit`):** el compilador recibe el límite configurable de la pila del hardware (por defecto `0xF00`, zona `0xF00..=0xFFF`). Escribir instrucciones o datos dentro de esa región está permitido, pero emite una advertencia hacia el IDE.
8. **Directiva `END`:** es opcional. Si existe código o directivas después de `END`, se ignora todo el contenido posterior y se emite una advertencia.

---

## 3. Filosofía de Diagnóstico: Errores vs. Advertencias

El diseño separa estrictamente los **errores de compilación** (cuando es imposible traducir una instrucción a binario) de las **advertencias de memoria o ejecución** (donde el usuario conserva control total sobre la memoria y el IDE muestra el aviso correspondiente).

Ambos tipos implementan `thiserror` y `serde::Serialize` e incluyen el número de línea fuente (`linea: usize`) para su resaltado en `gui/`.

### 3.1. Errores de compilación (`ErrorAsm` — detienen el ensamblado)

| Variante | Descripción | Metadatos mínimos |
| :--- | :--- | :--- |
| `EtiquetaNoDeclarada` | Un operando referencia un símbolo que no fue definido en el programa. | `linea`, `etiqueta` |
| `EtiquetaDuplicada` | Se declara más de una vez la misma etiqueta. | `linea`, `etiqueta`, `linea_previa` |
| `InstruccionNoReconocida` | El mnemónico o directiva no pertenece al repertorio ISA ni al conjunto de directivas válidas. | `linea`, `token` |
| `InstruccionRequiereValor` | Una instrucción IRM, `BSS` o directiva (`ORG`, `DEC`, `HEX`) carece del operando requerido (o el literal numérico no es válido). | `linea`, `instruccion` |

### 3.2. Advertencias (`AdvertenciaAsm` — no detienen el ensamblado)

| Variante | Descripción | Metadatos mínimos |
| :--- | :--- | :--- |
| `ColisionMemoria` | Dos instrucciones o bloques `ORG` escriben en la misma dirección; prevalece la última escritura. | `linea`, `direccion`, `linea_previa` |
| `InvasionZonaPila` | Una escritura cae dentro de la zona reservada de la pila (`direccion >= stack_limit`). | `linea`, `direccion`, `stack_limit` |
| `DesbordamientoMemoria` | `LC` excede `0xFFF` y envuelve a `0x000`. | `linea`, `direccion` |
| `ContenidoDespuesDeEnd` | Existe contenido distinto de comentarios o espacios tras la directiva `END` y fue ignorado. | `linea` |

---

## 4. Sintaxis del Lenguaje Ensamblador (Referencia CBMM)

Tomando como referencia los programas clásicos del entorno CBMM de Morris Mano, se establece la siguiente sintaxis base:

- **Insensibilidad a mayúsculas/minúsculas:** el analizador acepta indistintamente mayúsculas y minúsculas en instrucciones, directivas, etiquetas y modificadores (`lda` = `LDA`, `org` = `ORG`, `i` = `I`). La normalización visual del texto fuente al ensamblar se gestiona mediante el estándar configurable descrito en [[ide/ide]].
- **Estructura general de línea:** `[etiqueta,] <instruccion | directiva> [operando] [I] [/ comentario]`
- **Etiquetas:** identificadores de hasta 3 caracteres (`L(L|D)*`) terminados en coma `,` (ej. `ini,`, `mul,`, `v00,`, `a,`).
- **Direccionamiento indirecto:** indicado mediante el modificador `I` (o `i`) después del operando en instrucciones IRM (ej. `LDA IND I`, `BUN MUL I`).
- **Comentarios:** iniciados con `/`, válidos tanto en línea completa como al final de una instrucción (ej. `DEC 3 / Valor inicial`).
- **Directivas:**
  - `ORG <hex>`: fija `LC` a la dirección hexadecimal de 12 bits indicada.
  - `INI` / `ini,`: define el punto de inicio del programa (`pc_inicial`).
  - `DEC <entero>`: constante decimal con signo de 16 bits en complemento a 2 (`-32768..=32767`).
  - `HEX <hex>`: constante hexadecimal de 16 bits (`0..=FFFF`).
  - `END`: fin lógico del ensamblado (opcional).
- **Repertorio soportado:** todas las instrucciones IRM (`AND`, `ADD`, `LDA`, `STA`, `BUN`, `BSA`, `ISZ`), IRR (`CLA`–`HLT`), IES (`INP`–`IOF`) y de pila (`PSH` `F008`, `POP` `F004`, `RET` `F002`, `BSS` `F001`) definidas en [[core/Repertorio de Instrucciones (ISA)]].

### Ejemplo de referencia (texto plano)

```asm
/ Determina la suma de los elementos de un arreglo
ini,    lda ind i
        add sum
        sta sum
        lda ind
        inc
        sta ind
        isz cnt
        bun ini
        hlt

ind,    hex 10      / direccion de v00
sum,    dec 0
cnt,    dec -6

        org 10
v00,    dec 12
v01,    dec 9
```

---

## 5. Entrada Hexadecimal Directa (Modo `HEX` estricto)

Además del modo simbólico (`ASM`), `crates/asm` soporta un modo de entrada hexadecimal directa (`ModoEntrada::Hex`) que genera la misma estructura `ProgramaCompilado` y aplica las mismas reglas de `LC`, colisiones, zona de pila y *wrap-around*:

- **Separación estricta de modo:** la compilación obedece exclusivamente al modo configurado en `ConfigEnsamblador` (`ASM` o `HEX`). En modo `HEX`, únicamente se aceptan valores hexadecimales (y comentarios `/`), rechazando con error de compilación cualquier mnemónico, etiqueta o directiva simbólica ASM. En modo `ASM`, únicamente se acepta lenguaje ensamblador simbólico.
- Soporta palabras hexadecimales de 16 bits consecutivas avanzando `LC` desde `0x000` (o asignación explícita por dirección `DIR: VAL`, p. ej. `100: 2104`, actualizando `LC = DIR + 1`).
- Ignora comentarios con `/` y líneas vacías.

---

## 6. Estructura Modular en `crates/asm`

```text
crates/asm/src/
├── lib.rs         # API pública (compilar, ensamblar, parsear_hex) [implementado]
├── types.rs       # ProgramaCompilado, ConfigEnsamblador y EscritorMemoria compartido [implementado]
├── error.rs       # ErrorAsm y AdvertenciaAsm (thiserror + serde::Serialize) [implementado]
├── isa.rs         # Tabla de opcodes, directivas, codificador de 16 bits (incluido BSS) y normalizador [implementado]
├── lexer.rs       # Tokenización por línea (etiquetas, comentarios /, insensible a mayúsculas) [implementado]
├── assembler.rs   # Ensamblador en dos pasadas (reutiliza EscritorMemoria, isa y lexer) [implementado]
├── hex.rs         # Parser estricto de entrada hexadecimal directa [implementado]
└── cbmm_import.rs # Conversor de archivos .asm en formato RTF de CBMM a texto plano [pendiente, post-integración visual]
```

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:28:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (High) | Fecha: 2026-12-14 22:37:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 02:12:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 17:03:00 -05:00 -->
