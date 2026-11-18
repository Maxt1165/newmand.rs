---
tags:
  - arquitectura
  - newmand-rs
  - especificaciones
estado: borrador-aprobado
---
## 1. Propósito y Alcance
NewMand.rs es un entorno educativo de simulación de arquitectura digital e IDE integrado, desarrollado en Rust bajo un enfoque cliente-servidor local. El sistema permite diseñar circuitos combinacionales y secuenciales desde puertas lógicas básicas hasta una CPU basada en el modelo de Morris Mano extendida con un módulo de pila por hardware (*Stack*) y puntero de pila (*Stack Pointer* - `SP`).

## 2. Stack Tecnológico

| Capa | Tecnología | Responsabilidad |
| :--- | :--- | :--- |
| **Motor de Simulación** | Rust (`crates/core`) | Modelado de señales, puertas lógicas, reloj, registros, ALU, memoria y módulo Stack. |
| **Ensamblador e ISA** | Rust (`crates/asm`) | Análisis léxico/sintáctico de código simbólico y traducción a código máquina hexadecimal. |
| **Puente IPC** | Tauri (`tauri/`) | Exposición de comandos asíncronos, gestión de estado concurrente (`Mutex`) y transporte de errores. |
| **Interfaz Gráfica** | Frontend Web (`gui/`) | Renderizado de cuadrícula de circuitos, paneles de depuración (registros, memoria, pila) y editor ASM. |
| **Serialización** | `serde` + `ron` | Persistencia legible de esquemas de circuitos, estados de simulación y configuración. |
| **Manejo de Errores** | `thiserror` + `serde::Serialize` | Detección tipada de fallos en el núcleo y serialización estructurada hacia la interfaz. |

## 3. Estructura del Repositorio

```text
newmand-rs/
├── crates/
│   ├── asm/               # Ensamblador propio, definición del ISA y parser hexadecimal
│   └── core/              # Motor lógico: puertas, reloj, buses, CPU Morris Mano + Stack
├── docs/
│   └── VaultMand.rs/      # Bóveda de documentación en Obsidian e informes académicos
├── examples/              # Circuitos guardados (.ron) y programas de prueba (.asm)
├── gui/                   # Aplicación frontend (Canvas de circuitos, paneles IDE, alertas)
└── tauri/                 # Backend Tauri (comandos IPC, empaquetado de escritorio)
```

## 4. Arquitectura de Capas y Flujo de Datos

### 4.1. Desacoplamiento Núcleo-Interfaz

1. **Independencia del dominio (`crates/core` y `crates/asm`):** Ningún _crate_ del núcleo contiene dependencias de interfaz gráfica ni de Tauri. La validación lógica, las pruebas unitarias (`cargo test`) y la ejecución de microoperaciones se resuelven íntegramente en Rust puro.
2. **Capa de comunicación (`tauri/`):** Mantiene el estado activo del simulador encapsulado. Recibe acciones desde `gui/` (como `step_clock`, `load_program`, `save_circuit`) y retorna instantáneas (_snapshots_) del estado o errores estructurados.
3. **Renderizado reactivo (`gui/`):** No ejecuta lógica de simulación. Dibuja el estado recibido tras cada pulso de reloj y renderiza visualmente los errores reportados por el núcleo.
### 4.2. Estrategia de Persistencia (`.ron`)
- Los esquemas de circuitos (componentes, coordenadas en el canvas, conexiones entre nodos) y estados iniciales de memoria se serializan mediante `serde` y `ron` (_Rusty Object Notation_).
- Los archivos generados se almacenan en `examples/` o en rutas seleccionadas por el usuario.
### 4.3. Flujo de Detección y Renderizado de Errores
1. **Detección en el núcleo:** Ante condiciones anómalas (ej. _Stack Overflow_, _Stack Underflow_, contención de bus o error de sintaxis en ensamblador), `crates/core` o `crates/asm` abortan la operación retornando un enum tipado con `thiserror` que implementa `serde::Serialize`.
2. **Propagación por Tauri:** El comando en `tauri/` retorna `Result<EstadoSimulacion, ErrorNúcleo>` sin transformar el error en texto plano.
3. **Presentación en `gui/`:** La interfaz inspecciona el tipo y los metadatos del error (como el valor de `SP`, el identificador de nodo o el número de línea en el editor) para resaltar el componente afectado y mostrar el diagnóstico al usuario.
