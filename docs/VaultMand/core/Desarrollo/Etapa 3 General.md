---
tags:
  - core
  - gui
  - combinacional
  - refactoring
  - newmand-rs
estado: borrador
---
# Etapa 3 — Modos de Lienzo, Evaluación Combinacional y Refactorización en Español

Documentación de las mejoras implementadas sobre [[Etapa 2A]] y [[Etapa 2B]] para alinear el entorno visual con el flujo de trabajo de simulación digital (edición frente a interacción), incorporar evaluación combinacional en vivo sin reloj y unificar las funciones del núcleo Rust al español.

## ¿Qué se construye en esta etapa?

- **Modos de lienzo (`Modo Edición` y `Modo Interacción`):** separación explícita entre el diseño estructural del circuito (mover, conectar, renombrar y eliminar) y la prueba interactiva (alternar pines de entrada con un clic sin desplazar ni borrar componentes).
- **Evaluador combinacional en vivo (`crates/core/src/circuito.rs`):** propagación inmediata de señales `0`/`1` desde los nodos `Pin IN` a través de compuertas `AND`, `OR`, `NOT` y `XOR` hacia `Pin OUT`, sin depender de pulsos de reloj.
- **Alternancia CPU / Lienzo vacío y tema claro/oscuro:** botones para vaciar el lienzo al diseñar circuitos libres o restaurar la arquitectura Morris Mano + Stack, junto con cambio dinámico entre tema claro y oscuro.
- **Unificación de nombres en español en Rust:** refactorización de funciones y métodos en `crates/core` y auxiliares internos de `tauri/src/main.rs` manteniendo intactos los contratos JSON/RON y la capa `gui/`.

## ¿Cómo se organiza el código?

```text
crates/core/src/
├── circuito.rs                     # Evaluador combinacional (evaluar_circuito)
├── error.rs                        # Añade ErrorNucleo::CicloCombinacional
├── lib.rs                          # Reexporta circuito y nombres en español
├── logic.rs                        # compuerta_and/or/not/xor, Clock::pulso
├── memory.rs                       # leer, escribir, palabras, acceder
├── registers.rs                    # siguiente_valor, valor, aplicar
├── bus.rs                          # Bus::leer/resolver, AddressMux::cargar_ar
├── alu.rs                          # Alu::ejecutar
├── stack.rs                        # apilar, desapilar, verificar_desborde
├── control.rs                      # paso_reloj, paso_instruccion, estado_actual
├── persistence.rs                  # desde_ron, a_ron_formateado, desde_archivo
└── tests.rs                        # 26 pruebas unitarias actualizadas

tauri/src/main.rs                   # Expone evaluar_circuito y helpers en español

gui/src/
├── App.tsx                         # Alternador de tema y propagación de errores
├── ipc.ts                          # Wrapper evaluarCircuito
├── types/EstadoSimulacion.ts       # Soporte visual para CicloCombinacional
└── components/
    ├── CircuitCanvas.tsx           # Botones Modo Edición / Modo Interacción
    ├── ComponentPalette.tsx        # Cargar CPU, Lienzo vacío y paleta
    └── circuit-canvas.css          # Estilos de barra de modo e interacción
```

## 1. Modos `Edición` e `Interacción`

En `gui/src/components/CircuitCanvas.tsx` se incorporan dos botones de estado en la esquina superior derecha del lienzo:

- **`Modo Edición`:** habilita el arrastre de nodos, la creación de conexiones, la selección de elementos, la tecla `Delete`/`Backspace` y la barra contextual para renombrar o eliminar nodos y cables. En este modo, el doble clic sobre un `Pin IN` permite alternar `0 ↔ 1`.
- **`Modo Interacción`:** bloquea el arrastre, la creación de cables y la eliminación accidental, limpia cualquier selección activa y permite alternar cualquier `Pin IN` entre `0` y `1` mediante **un solo clic**, activando el cursor interactivo sobre los pines.

## 2. Evaluador combinacional (`crates/core/src/circuito.rs`)

La función `evaluar_circuito(esquema: &EsquemaCircuito, entradas: &HashMap<String, bool>) -> Result<ResultadoCircuito, ErrorNucleo>` procesa circuitos combinacionales libres en tres pasos:

1. **Filtrado de nodos evaluables:** selecciona los nodos `pin` y `gate`, ignorando los módulos propios de la CPU si coexisten en el mismo archivo `.ron`.
2. **Ordenamiento topológico (algoritmo de Kahn):** calcula el orden de evaluación desde las entradas hacia las salidas. Si existen nodos sin procesar al vaciar la cola, retorna `ErrorNucleo::CicloCombinacional`.
3. **Propagación sin reloj:** evalúa `Pin IN`, `Pin OUT` y compuertas `AND`, `OR`, `NOT` y `XOR` usando `compuerta_and`, `compuerta_or`, `compuerta_not` y `compuerta_xor`, devolviendo el mapa booleano por nodo y cable hacia React Flow para colorear/animar los cables activos.

## 3. Refactorización gradual al español en Rust

Con el objetivo de mantener coherencia terminológica entre el código y la documentación académica, se renombraron los métodos y funciones internas de `crates/core` y `tauri/src/main.rs` sin modificar las estructuras serializadas (`EstadoSimulacion`, `ArchivoSimulacion`) ni los comandos IPC consumidos por `gui/`.

## 4. Validación y pruebas

- Compilación y verificación de tipos del frontend mediante `pnpm --dir gui build` (`tsc -b && vite build`).
- Suite completa de pruebas en Rust mediante `cargo test --workspace`:
  - `newmand_asm`: `1` prueba aprobada.
  - `newmand_core`: `26` pruebas aprobadas (incluidas `semisumador_evalua_cuatro_combinaciones` y `not_y_or_funcionan_y_detecta_ciclo`).
  - `newmand_tauri`: `3` pruebas aprobadas.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:25:00 -05:00 -->
