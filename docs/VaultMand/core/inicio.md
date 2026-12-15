---
tags:
  - core
  - mvp
  - contratos
  - newmand-rs
estado: borrador
---
# Inicio y Contratos del Núcleo (`crates/core`)

Punto de partida técnico para la implementación de `crates/core`. Reúne los contratos de frontera compartidos entre el núcleo, `tauri/` y `gui/`, junto con los criterios de aceptación del primer MVP.

## 1. Contratos de frontera compartidos

### 1.1. `EstadoSimulacion`

Instantánea del procesador emitida por `crates/core` tras cada transición. Se contemplan dos modos de avance: por pulso de reloj `T` (`step_clock`) y por instrucción completa hasta `SC == 0` (`step_instruction`).

- **Registros:** `dr`, `ac`, `ir`, `tr` (16 bits); `ar`, `pc`, `sp` (12 bits, rango `0x000..0xFFF`); `inpr`, `outr` (8 bits).
- **Flip-flops (`bool`):** `i`, `e`, `ien`, `fgi`, `fgo`, `r`, `h`.
- **Temporización, señales y métrica:** `sc` (`T0..T15`), `bus_sel` (`S2 S1 S0`), `bus_val` (dato actual en el bus común), `s_sp` (`S_SP`), `mem_read` (`M_R`), `mem_write` (`M_W`) y `ciclos_totales` (contador entero de pulsos `T` acumulados).
- **Memoria y pila:** `memoria` (las `4096` palabras completas) y `stack_limit` (`0xF00` por defecto, modificable por configuración).

### 1.2. Enum `ErrorNucleo` (`thiserror` + `serde::Serialize`)

Catálogo tipado de fallos detectados por `crates/core` y propagados hacia `tauri/` y `gui/` sin conversión a texto plano. Ante cualquier error, el núcleo detiene la ejecución (`H ← 0`) antes de corromper el estado previo y exige `reset` o recarga para reanudar.

| Variante | Metadatos adjuntos | Componente resaltado en `gui/` |
| :--- | :--- | :--- |
| `StackOverflow` | `sp`, `stack_limit` | Módulo `SP` / Pila |
| `StackUnderflow` | `sp` | Módulo `SP` / Pila |
| `ContencionBus` | `fuentes_activas` | Bus Común |
| `DireccionInvalida` | `dir` (`> 0xFFF`) | `AR` / Memoria |
| `InstruccionNoReconocida` | `ir` (código sin operación asignada) | `IR` / Unidad de Control |
| `CpuDetenida` | *(ninguno; `H == 0` tras `HLT`)* | Flip-flop `H` / Control |

### 1.3. Esquema `.ron` (`serde` + `ron`)

Formato legible de persistencia para archivos en `examples/`, dividido en dos bloques:

- **`circuito` *(opcional en Fase 1)*:** topología visual para `@xyflow/react`, compuesta por `nodos` (`id`, `tipo`, `etiqueta`, `x`, `y`) y `conexiones` (`id`, `origen`, `destino`). Al ser opcional, permite cargar y validar pruebas de `crates/core` en consola antes de construir `gui/`.
- **`estado_inicial`:** `pc_inicial`, `sp_inicial` (`0x000`), `stack_limit` (`0xF00` por defecto) y `memoria` como lista de pares `(direccion, valor)` escritos por el programa (incluyendo valores `0`, sin filtrar excepciones, sobrescribiendo directamente sobre el arreglo base).

## 2. Punto de partida y comandos de validación

`crates/core` opera en Rust puro sin dependencias de `tauri/` ni de interfaz gráfica. Desde la raíz del repositorio se validan las pruebas unitarias mediante:

- `cargo test -p core` — ejecuta las pruebas del núcleo de simulación.
- `cargo test` — ejecuta las pruebas de todo el *workspace* (`crates/core` y `crates/asm`).

## 3. Criterios de aceptación del primer MVP

El primer hito funcional se considera completado cuando `crates/core` permite cargar manualmente secuencias binarias/hexadecimales en memoria o hacia la Unidad de Control (sin depender aún de `crates/asm` ni de `gui/`), avanzar por pulsos `T` o por instrucción completa y verificar mediante `cargo test` y salida en consola:

1. **Ciclo base:** correcta transición de `PC`, `AR`, `IR`, `DR`, `AC`, `E` y `SC` para instrucciones representativas IRM, IRR e IES.
2. **Subrutinas y pila (`SP`):** ejecución correcta de `PSH`, `POP`, `BSS Dir` (2 palabras) y `RET` en una rutina anidada o recursiva, evidenciando además el contraste con `BSA` original y el conteo en `ciclos_totales`.
3. **Detección tipada de errores:** retorno de `StackOverflow` al intentar apilar en `stack_limit`, `StackUnderflow` al intentar desapilar con `SP == 000`, e `InstruccionNoReconocida` ante códigos inválidos.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-12-12 15:23:51 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:31:00 -05:00 -->
