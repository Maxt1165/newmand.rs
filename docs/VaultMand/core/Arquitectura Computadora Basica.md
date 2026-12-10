---
tags:
  - arquitectura
  - hardware
  - morris-mano
  - newmand-rs
estado: referencia-base
---
# Arquitectura de la Computadora Básica

Especificación de referencia del computador digital a simular en `crates/core`, basada en el modelo de Morris Mano adaptado al curso y en los circuitos base (`UndCtrl.circ`, `Bus.circ`, `ALU.circ`, `Registros.circ`), con extensión pendiente para el módulo de pila (*Stack*).

Relacionado: [[Arquitectura Propuesta]] | [[Repertorio de Instrucciones (ISA)]]

## 1. Memoria Principal

- **Capacidad:** 4096 palabras de 16 bits ($2^{12} = 4096$).
- **Direccionamiento:** 12 bits (`AR[11:0]`).
- **Señales de control:** `M_R` (lectura) y `M_W` (escritura).

## 2. Registros y Flip-Flops de Apoyo

### 2.1. Registros del procesador

| Registro | Ancho         | Función                                                                                      |
| :------- | :------------ | :------------------------------------------------------------------------------------------- |
| `DR`     | 16 bits       | Registro de Datos (*Data Register*): almacena operandos leídos de memoria.                   |
| `AR`     | 12 bits       | Registro de Dirección (*Address Register*): direcciona la memoria principal.                 |
| `AC`     | 16 bits       | Acumulador (*Accumulator*): operando principal y destino de la ALU.                          |
| `IR`     | 16 bits       | Registro de Instrucción (*Instruction Register*): contiene la palabra de instrucción actual. |
| `PC`     | 12 bits       | Contador de Programa (*Program Counter*): dirección de la siguiente instrucción.             |
| `TR`     | 16 bits       | Registro Temporal (*Temporary Register*): resguardo temporal (p. ej. ciclo de interrupción). |
| `INPR`   | 8 bits        | Registro de Entrada (*Input Register*): carácter procedente del dispositivo de entrada.      |
| `OUTR`   | 8 bits        | Registro de Salida (*Output Register*): carácter hacia el dispositivo de salida.             |
| `SP`     | *Por definir* | Registro Puntero de Pila (*Stack Pointer*): extensión propia del proyecto.                   |

**Entradas de control de registros (`L`, `C`, `I`):**
En el diseño de hardware (`UndCtrl.circ`), los registros de carga paralela e incremento utilizan tres señales de control: `L` (*Load* — cargar entrada desde el bus), `C` (*Clear* — limpiar a cero) e `I` (*Increment* — incrementar en 1). *(Nota: algunas diapositivas iniciales del curso invierten las letras `C`/`L` al describir la tabla de verdad; en la implementación se adopta `L` = Load, `C` = Clear, `I` = Increment).*

### 2.2. Flip-Flops de estado (1 bit)

- `I`: modo de direccionamiento de la instrucción en curso (`0` directo, `1` indirecto), cargado desde `IR[15]`.
- `E`: bit de extensión / acarreo de salida de la ALU.
- `IEN`: habilitación global de interrupciones (`ION` / `IOF`).
- `FGI`: bandera de entrada lista (*Input Flag*).
- `FGO`: bandera de salida libre (*Output Flag*).
- `R`: solicitud de ciclo de interrupción pendiente.
- `H` (o `S`): estado de parada (*Halt* / *Start-Stop*).

## 3. Bus Común (16 bits)

La transferencia entre registros y memoria se realiza mediante un bus común de 16 bits controlado por las líneas de selección `S2 S1 S0`:

| `S2 S1 S0` | Origen seleccionado |
| :---: | :--- |
| `000` | Ninguno |
| `001` | `AR` |
| `010` | `PC` |
| `011` | `DR` |
| `100` | `AC` |
| `101` | `IR` |
| `110` | `TR` |
| `111` | Memoria (`M[AR]`) |

Cuando el origen tiene menos de 16 bits (`AR` y `PC` de 12 bits), ocupa los 12 bits menos significativos del bus. La escritura efectiva ocurre en el flanco de reloj cuando el destino tiene activa su señal `L` (o `M_W` en memoria).

## 4. Unidad Aritmético Lógica (ALU)

Recibe entradas de `AC` (16 bits), `DR` (16 bits) e `INPR` (8 bits), y entrega una salida de 16 bits hacia `AC` más el bit de acarreo hacia `E`.

| Operación | Microoperación | Señal de control |
| :--- | :--- | :--- |
| `AND` | `AC ← AC ∧ DR` | `T5 D0` |
| `ADD` | `AC ← AC + DR`, `E ← Cout` | `T5 D1` |
| `LDA` | `AC ← DR` | `T5 D2` |
| `CMA` | `AC ← AC'` | `T3 D7 I' B9` |
| `CIR` | `AC ← shr(AC)`, `AC[15] ← E`, `E ← AC[0]` | `T3 D7 I' B7` |
| `CIL` | `AC ← shl(AC)`, `AC[0] ← E`, `E ← AC[15]` | `T3 D7 I' B6` |
| `INP` | `AC[7:0] ← INPR` | `T3 D7 I B11` |

## 5. Unidad de Control (UC) y Temporización

- **Contador de secuencia (`SC`):** contador de 4 bits con decodificador `4x16` que genera las señales de tiempo `T0` a `T15`. Se reinicia (`SC ← 0`) al finalizar cada instrucción o ciclo de interrupción.
- **Decodificador de operación:** decodificador `3x8` sobre `IR[14:12]` que genera `D0` a `D7`.
- **Señales de entrada a la UC:** `T0..T15`, `D0..D7`, `I` (`IR[15]`), `B0..B11` (`IR[11:0]`), además de `R`, `FGI`, `FGO`, `IEN` y condiciones de salto (`AC`, `DR`, `E`).

## 6. Extensión Stack y Puntero de Pila (`SP`) — *Pendiente de definición*

Quedan abiertas las siguientes decisiones arquitectónicas antes de cerrar los tipos de frontera:

1. **Ubicación de la pila:** memoria principal compartida (con dirección base/límite definida) frente a un módulo de pila dedicado por hardware.
2. **Ancho y dirección de crecimiento de `SP`:** 12 bits si direcciona memoria principal (crecimiento ascendente o descendente) o tamaño propio si usa almacenamiento separado.
3. **Conexión al bus común:** uso del código `000` (actualmente libre), ampliación del selector `S` o ruta de datos dedicada sin pasar por el bus principal.
4. **Condiciones de error en núcleo:** umbrales exactos para *Stack Overflow* y *Stack Underflow*.

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-11-18 22:37:00 -05:00 -->
