---
tags:
  - isa
  - ensamblador
  - morris-mano
  - newmand-rs
estado: referencia-base
---
# Repertorio de Instrucciones (ISA) y Ciclo de Control

Referencia del conjunto de instrucciones de 16 bits, microoperaciones RTL y formato ensamblador del computador base.

**ISA** son las siglas en inglés de ***Instruction Set Architecture***. Constituye el contrato entre el software (`crates/asm`) y el hardware (`crates/core`) : especifica todo sobre las instrucciones entiende la CPU.  

**RTL** son las siglas en inglés de ***Register Transfer Language*** (Lenguaje de Transferencia de Registros): notación simbólica con flechas (`←`) que describe las transferencias y microoperaciones ejecutadas en cada pulso de reloj `T`.

Relacionado: [[Arquitectura Computadora Basica]] | [[Arquitectura Propuesta]]

## 1. Formato de Instrucción (16 bits)

| Bits | Campo | Descripción |
| :---: | :--- | :--- |
| `15` | `I` | Modo de direccionamiento en IRM (`0` directo, `1` indirecto); distingue IRR (`0`) de IES (`1`) cuando `CodOp = 111`. |
| `14..12` | `CodOp` | Código de operación (`000`–`110` para IRM; `111` para IRR/IES). |
| `11..0` | `Dir` / `Op` | Dirección de memoria (12 bits en IRM) o máscara de operación (`B11..B0` en IRR/IES). |

## 2. Ciclo de Instrucción e Interrupción

### 2.1. Búsqueda y Decodificación (`R = 0`)

| Tiempo / Condición | Microoperaciones | Señales principales |
| :--- | :--- | :--- |
| `T0 R'` | `AR ← PC` | `S = 010`, `AR_L` |
| `T1 R'` | `IR ← M[AR]`, `PC ← PC + 1` | `S = 111`, `M_R`, `IR_L`, `PC_I` |
| `T2 R'` | `D0..D7 ← DEC(IR[14:12])`, `AR ← IR[11:0]`, `I ← IR[15]` | `S = 101`, `AR_L` |
| `T3 D7' I` | `AR ← M[AR]` *(resolución de dirección indirecta)* | `S = 111`, `M_R`, `AR_L` |

### 2.2. Ciclo de Interrupción (`R = 1`)

Activación: `T0' T1' T2' (IEN) (FGI + FGO) : R ← 1`.

| Tiempo | Microoperaciones |
| :--- | :--- |
| `R T0` | `AR ← 0`, `TR ← PC` |
| `R T1` | `M[AR] ← TR`, `PC ← 0` |
| `R T2` | `PC ← PC + 1`, `IEN ← 0`, `R ← 0`, `SC ← 0` |

## 3. Instrucciones Base Confirmadas

### 3.1. Referencia a Memoria (IRM — `D0` a `D6`)

| Nemónico | Hex (`I=0` / `I=1`) | Secuencia RTL de ejecución |
| :--- | :---: | :--- |
| `AND` | `0xxx` / `8xxx` | `T4 D0`: `DR ← M[AR]` · `T5 D0`: `AC ← AC ∧ DR`, `SC ← 0` |
| `ADD` | `1xxx` / `9xxx` | `T4 D1`: `DR ← M[AR]` · `T5 D1`: `AC ← AC + DR`, `E ← Cout`, `SC ← 0` |
| `LDA` | `2xxx` / `Axxx` | `T4 D2`: `DR ← M[AR]` · `T5 D2`: `AC ← DR`, `SC ← 0` |
| `STA` | `3xxx` / `Bxxx` | `T4 D3`: `M[AR] ← AC`, `SC ← 0` |
| `BUN` | `4xxx` / `Cxxx` | `T4 D4`: `PC ← AR`, `SC ← 0` |
| `BSA` | `5xxx` / `Dxxx` | `T4 D5`: `M[AR] ← PC`, `AR ← AR + 1` · `T5 D5`: `PC ← AR`, `SC ← 0` |
| `ISZ` | `6xxx` / `Exxx` | `T4 D6`: `DR ← M[AR]` · `T5 D6`: `DR ← DR + 1` · `T6 D6`: `M[AR] ← DR`, si `DR = 0` entonces `PC ← PC + 1`, `SC ← 0` |

### 3.2. Referencia a Registro (IRR — `D7 = 1`, `I = 0`)

Se ejecutan en `T3 D7 I' Bi` con reinicio `SC ← 0`:

| Nemónico | Hex | Bit | Microoperación |
| :--- | :---: | :---: | :--- |
| `CLA` | `7800` | `B11` | `AC ← 0` |
| `CLE` | `7400` | `B10` | `E ← 0` |
| `CMA` | `7200` | `B9` | `AC ← AC'` |
| `CME` | `7100` | `B8` | `E ← E'` |
| `CIR` | `7080` | `B7` | `AC ← shr(AC)`, `AC[15] ← E`, `E ← AC[0]` |
| `CIL` | `7040` | `B6` | `AC ← shl(AC)`, `AC[0] ← E`, `E ← AC[15]` |
| `INC` | `7020` | `B5` | `AC ← AC + 1` |
| `SPA` | `7010` | `B4` | Si `AC[15] = 0` (`AC > 0`): `PC ← PC + 1` |
| `SNA` | `7008` | `B3` | Si `AC[15] = 1` (`AC < 0`): `PC ← PC + 1` |
| `SZA` | `7004` | `B2` | Si `AC = 0`: `PC ← PC + 1` |
| `SZE` | `7002` | `B1` | Si `E = 0`: `PC ← PC + 1` |
| `HLT` | `7001` | `B0` | `H ← 0` (detiene la computadora) |

### 3.3. Entrada y Salida (IES — `D7 = 1`, `I = 1`)

Se ejecutan en `T3 D7 I Bi` con reinicio `SC ← 0`:

| Nemónico | Hex | Bit | Microoperación |
| :--- | :---: | :---: | :--- |
| `INP` | `F800` | `B11` | `AC[7:0] ← INPR`, `FGI ← 0` |
| `OUT` | `F400` | `B10` | `OUTR ← AC[7:0]`, `FGO ← 0` |
| `SKI` | `F200` | `B9` | Si `FGI = 1`: `PC ← PC + 1` |
| `SKO` | `F100` | `B8` | Si `FGO = 1`: `PC ← PC + 1` |
| `ION` | `F080` | `B7` | `IEN ← 1` |
| `IOF` | `F040` | `B6` | `IEN ← 0` |

## 4. Lenguaje Ensamblador Base (`crates/asm`)

- **Directivas:** `ORG` (origen en memoria; por defecto `000` si se omite), `INI` (punto de inicio `pc_inicial`), `HEX` (constante hexadecimal), `DEC` (constante decimal con signo), `END` (fin de programa, opcional).
- **Etiquetas:** hasta 3 caracteres (`L(L|D)*`), seguidas de coma (ej. `op1,`, `ini,`).
- **Comentarios:** iniciados con `/` (en línea completa o al final de una instrucción).
- **Mayúsculas/minúsculas:** el ensamblador acepta ambos indistintamente; el IDE normaliza el código al estándar configurado al ensamblar. Véase [[asm/ensamblador]] y [[ide/ide]].

## 5. Instrucciones de Pila (*Stack*) — *Propuesta )*

Se asignan los bits libres `B3..B0` del grupo IES (`D7 = 1`, `I = 1`, `Fxxx`) con reinicio `SC ← 0`:
Información que se incluirá en [[Arquitectura Computadora Basica]] si se aprueba: 

| Nemónico   |  Hex   |      Bit (`Fxxx`)       | Secuencia RTL de ejecución (bajo `D7 I`)                                                                                                                                                                                |
| :--------- | :----: | :---------------------: | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PSH`      | `F008` |          `B3`           | `T3`: si `SP == stack_limit` → error *Stack Overflow*,<br>       si no `SP ← SP - 1`<br>`T4`: `AR ← SP` (Con `S_SP = 1`)<br>`T5`: `M[AR] ← AC`, `SC ← 0`                                                                |
| `POP`      | `F004` |          `B2`           | `T3`: si `SP == 000` → error *Stack Underflow* <br>       si no `AR ← SP` (Con `S_SP = 1`)<br>`T4`: `DR ← M[AR]`<br>`T5`: `AC ← DR`, `SP ← SP + 1`, `SC ← 0`                                                            |
| `RET`      | `F002` |          `B1`           | `T3`: si `SP == 000` → error *Stack Underflow*<br>       si no `AR ← SP` (`S_SP = 1`)<br>`T4`: `PC ← M[AR]`, `SP ← SP + 1`, `SC ← 0`                                                                                    |
| `BSS`      | `F001` | `B0` <br>*(2 palabras)* | `T3`: si `SP == stack_limit` → error *Stack Overflow*<br>        si no `AR ← PC`<br>`T4`: `TR ← M[AR]`, `PC ← PC + 1`, `SP ← SP - 1`<br>`T5`: `AR ← SP` (`S_SP = 1`)<br>`T6`: `M[AR] ← PC`<br>`T7`: `PC ← TR`, `SC ← 0` |

*Nota sobre `BSS Dir` (2 palabras):* la primera palabra almacena `F001` y la palabra contigua (`M[PC]`) contiene la dirección de 12 bits de la subrutina; al incrementarse `PC` en `T4`, queda apuntando a la dirección de retorno real que se apila en `T6`.

## 6. Alcance del Primer MVP

El primer hito funcional consiste en introducir secuencias binarias de forma manual hacia la Unidad de Control en `crates/core`, ejecutar los ciclos de instrucción correspondientes y verificar por salida en consola (`println!`/tests) la correcta transición de registros y señales.

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-11-18 22:37:00 -05:00 -->
<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:50:20 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:31:00 -05:00 -->
