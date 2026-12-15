---
tags:
  - core
  - unidad-de-control
  - persistencia
  - newmand-rs
estado: borrador
---
# Etapa 1B — Unidad de Control, RTL de Pila y Persistencia `.ron`

Documentación de la implementación correspondiente al **Bloque 1B** sobre las piezas base de [[Etapa 1A]] y los contratos definidos en [[core/inicio]] y [[core/Repertorio de Instrucciones (ISA)]].

## ¿Qué se construye en esta etapa?

En la etapa 1B se implementa el cerebro secuencial del simulador: la **Unidad de Control (`Cpu`)** que coordina las piezas del *datapath* de 1A en cada pulso de reloj `T0..T15`, junto con la capa de **persistencia `.ron`** para guardar y cargar circuitos y programas iniciales.

- **1A construye las piezas aisladas** (`Memory`, `Registers`, `Flags`, `Bus`, `AddressMux`, `Alu`, `Stack`).
- **1B coordina esas piezas pulso a pulso**, ejecutando búsqueda (`T0..T2`), resolución indirecta (`T3`), instrucciones IRM/IRR/IES, las 4 instrucciones de pila (`PSH`, `POP`, `RET`, `BSS`), el ciclo de interrupción (`R = 1`) en dos modos seleccionables (`Classic` y `Stack`), y emitiendo `EstadoSimulacion` tras cada transición.

## ¿Cómo se organiza el código?

Se amplía `crates/core/src/` con los módulos `control.rs` y `persistence.rs`, además de dos programas de prueba en `examples/`:

```text
crates/core/src/
├── lib.rs          # Declara control y persistence y reexporta sus tipos
├── control.rs      # InterruptMode, EstadoSimulacion y Cpu (Unidad de Control)
├── persistence.rs  # Esquema .ron (ArchivoSimulacion) y carga hacia Cpu
└── tests.rs        # Pruebas unitarias de 1A y 1B

examples/
├── 01_suma_basica.ron
└── 02_pila_subrutina.ron
```

## 1. `src/control.rs`

Define `InterruptMode` (`Classic` por defecto o `Stack`), la instantánea `EstadoSimulacion` y la máquina `Cpu` con avance por pulso de reloj (`paso_reloj`) y por instrucción completa (`paso_instruccion`).

- **Búsqueda y decodificación (`T0..T2`):** transfiere `PC → AR`, lee `M[AR] → IR` incrementando `PC`, decodifica `D0..D7 ← IR[14:12]` y carga `AR ← IR[11:0]`, `I ← IR[15]`.
- **Ejecución (`T3..T7`):**
  - **IRM (`D0..D6`):** resuelve indirección en `T3` si `I = 1` y ejecuta `AND`, `ADD`, `LDA`, `STA`, `BUN`, `BSA`, `ISZ`.
  - **IRR (`7xxx`) e IES (`Fxxx`):** ejecuta en `T3` las instrucciones de registro (`CLA`..`HLT`) y entrada/salida (`INP`..`IOF`). Ante códigos no asignados detiene la CPU (`H ← 0`) retornando `ErrorNucleo::InstruccionNoReconocida`.
  - **Pila (`PSH` `F008`, `POP` `F004`, `RET` `F002`, `BSS` `F001`):** consume los métodos atómicos `verificar_desborde`, `verificar_vacia`, `decrementar_sp`, `incrementar_sp` y `AddressMux::cargar_ar` (`S_SP = 1`), ejecutando cada paso RTL en su pulso `T` correspondiente.
- **Ciclo de interrupción (`R = 1`):** activado cuando `T0' T1' T2' (IEN) (FGI + FGO)` se cumple. En `InterruptMode::Classic` resguarda `PC` en `0x000` vía `TR` y salta a `0x001`; en `InterruptMode::Stack` decrementa `SP` y apila `PC` en `M[SP]` antes de saltar a `0x001`.
- **Manejo seguro de errores:** si `H == 0` retorna `ErrorNucleo::CpuDetenida`; ante cualquier error en medio de un pulso, fija `H ← 0` antes de devolver `Err(ErrorNucleo)`.

## 2. `src/persistence.rs`

Implementa las estructuras serializables con `serde` y `ron` para archivos en `examples/`:

- **`EsquemaCircuito` (`nodos` y `conexiones`):** campo opcional (`circuito: Option<EsquemaCircuito>`) en `ArchivoSimulacion`, permitiendo validar programas `.ron` desde `crates/core` antes de inicializar `gui/`.
- **`EstadoInicial`:** define `pc_inicial`, `sp_inicial`, `stack_limit` (`0x0F00` por defecto), `interrupt_mode` (`Classic` por defecto) y `memoria` dispersa `Vec<(u16, u16)>` con únicamente las palabras distintas de cero.
- **`Cpu::desde_archivo`:** instancia la CPU con el límite y modo indicados, carga `pc_inicial` y escribe las palabras iniciales en memoria.

## 3. Ejemplos en `examples/`

- `examples/01_suma_basica.ron`: carga dos operandos (`5` y `7`), los suma con `ADD`, almacena el resultado en `0x012` y detiene la CPU con `HLT`.
- `examples/02_pila_subrutina.ron`: carga `10` en `AC`, lo resguarda en pila con `PSH`, llama a la subrutina `0x020` mediante `BSS` en dos palabras (`0xF001`, `0x0020`), retorna con `RET`, restaura `AC` con `POP` y finaliza con `HLT`.

## 4. Pruebas unitarias en `src/tests.rs`

Se añaden 6 pruebas de integración de `Cpu` y `.ron` sobre las 15 pruebas base de 1A:

1. `cpu_executes_basic_memory_and_register_program`: verifica IRM (`LDA`, `ADD`, `STA`), IRR (`INC`, `HLT`) y retorno `CpuDetenida`.
2. `cpu_supports_indirect_addressing_and_isz`: valida direccionamiento indirecto (`0xA010`) y salto condicional con `ISZ`.
3. `cpu_executes_stack_subroutine_and_restores_ac`: valida `PSH`, `BSS` en 2 palabras, `RET` y `POP` comprobando el retorno de `SP` a `0`.
4. `cpu_detects_stack_errors_and_invalid_opcodes`: comprueba `StackOverflow` (con apagado `H = 0`) e `InstruccionNoReconocida`.
5. `cpu_handles_io_and_both_interrupt_modes`: verifica `set_input` / `INP` y el ciclo de interrupción tanto en `InterruptMode::Classic` como en `InterruptMode::Stack`.
6. `ron_persistence_roundtrip_loads_cpu_state`: valida serialización/deserialización `.ron` y ejecución desde `Cpu::desde_archivo`.

## Explicación de las decisiones

### Modos de interrupción (`Classic` frente a `Stack`)

Se expone `InterruptMode` en `Cpu` y en `EstadoInicial` para que el usuario o docente elija entre el comportamiento clásico de Morris Mano (`0x000` vía `TR`, compatible con programas base que cierran con `BUN I 000`) y el modo extendido con pila (`SP`, compatible con rutinas que retornan mediante `RET`).

### Entrada/Salida fiel al hardware (Opción A)

`Cpu` opera exclusivamente sobre los registros `INPR` y `OUTR` y los flip-flops de apoyo `FGI` y `FGO`, sin colas ni buffers adicionales: `cargar_entrada(byte)` escribe en `INPR` y activa `FGI = 1` cuando está libre, y `confirmar_salida()` lee `OUTR` restableciendo `FGO = 1`.

### `BSS` en dos palabras y `S_SP`

Al reconocer `0xF001` (`BSS`), `T3` verifica `verificar_desborde`, `T4` lee la dirección destino desde `M[PC]` incrementando `PC` hacia la dirección de retorno real y decrementando `SP`, `T5` pasa `SP` hacia `AR` (`S_SP = 1`), `T6` escribe `PC` en `M[AR]` y `T7` carga la dirección destino en `PC` reiniciando `SC ← 0`.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:27:00 -05:00 -->
