---
tags:
  - gui
  - ide
  - depuracion
  - newmand-rs
estado: borrador
---
# Etapa 2B — Paneles de Depuración, Controles e Integración Visual

Documentación de la implementación correspondiente al **Bloque 2B** de [[Ruta de Trabajo]], tomando como base los componentes diseñados por Ariana Martinez e integrándolos sobre la capa IPC de [[Etapa 2A]] y el núcleo `crates/core` ([[Etapa 1A]] y [[Etapa 1B]]). Las mejoras posteriores de modos de lienzo, evaluación combinacional sin reloj y refactorización al español se documentan en [[Etapa 3 General]].

## ¿Qué se construye en esta etapa?

En esta etapa se completa el entorno de inspección y control de la computadora básica:

- **Inspección en tiempo real:** visualización continua de los 9 registros del procesador (`AC`, `DR`, `AR`, `IR`, `PC`, `TR`, `SP`, `INPR`, `OUTR`), los 7 flip-flops de apoyo (`I`, `E`, `IEN`, `FGI`, `FGO`, `R`, `H`), el pulso `T{sc}` y el modo de interrupción (`Classic` / `Stack`).
- **Visor de memoria y pila:** tabla filtrable de la memoria principal (`4096 × 16` bits) centrada en `AR`, carga hexadecimal manual por dirección y pestaña dedicada para la pila (`stack_limit`, `SP` y entradas activas).
- **Controles de simulación, tema y alertas:** avance por pulso de reloj (`Pulso T`), por instrucción (`Instrucción`), ejecución continua (`Ejecutar` / `Pausar`), reinicio (`Reiniciar`), alternador de tema claro/oscuro (`Tema oscuro` / `Tema claro`) y diagnóstico estructurado de `ErrorNucleo` sincronizado con el resaltado en el canvas.
- **Editor ensamblador y archivos:** editor con CodeMirror 6 para código Morris Mano + Pila, apertura/exportación `.ron`, apertura de `.asm` y carga rápida de los ejemplos embebidos en `examples/`.

## ¿Cómo se organiza el código?

```text
tauri/src/main.rs                   # Añade load_example_ron para examples/
gui/package.json                    # Añade react-codemirror y language
gui/src/
├── App.tsx                         # Composición 2A + 2B, Run y tema
├── main.tsx                        # Punto de montaje de App
├── ipc.ts                          # Añade wrapper loadExampleRon
├── circuitRon.ts                   # Añade serializeCircuitRon
└── components/
    ├── RegisterInspector.tsx       # Registros (9), flip-flops de apoyo (7) y pulso T
    ├── MemoryStackPanel.tsx        # Memoria 4K, pila SP y carga hex
    ├── SimulationControls.tsx      # Controles de reloj, Run y reinicio
    ├── SimulationError.tsx         # Banner para ErrorVisual
    ├── AssemblyEditor.tsx          # Editor CodeMirror 6 (Morris Mano)
    ├── SimulationFileActions.tsx   # Abrir (.ron/.asm), guardar y ejemplos
    └── panels.css                  # Layout responsivo y altura del canvas
```

## 1. Paneles e interacción con `crates/core`

- **`RegisterInspector.tsx`:** consume directamente `EstadoSimulacion` mostrando cada registro en formato hexadecimal con su ancho real (`8`, `12` o `16` bits) y los 7 flip-flops de apoyo mediante indicadores luminosos.
- **`MemoryStackPanel.tsx`:**
  - En la pestaña **Memoria · 4K** muestra una ventana alrededor de `AR`, permite filtrar por dirección o valor hexadecimal y ofrece una barra de **carga hexadecimal manual** (`Cargar hex`) que invoca `load_program` en Tauri actualizando la memoria y fijando `PC` en la dirección inicial.
  - En la pestaña **Pila** presenta `stack_limit` (frontera configurada), el puntero `SP` actual y la lista de palabras apiladas desde `SP` hasta `0xFFF`.
- **`SimulationControls.tsx` y `App.tsx`:** la ejecución continua (`Ejecutar`) encadena llamadas a `step_clock` cada `240 ms` deteniéndose automáticamente cuando `H = 0` (`HLT`) o cuando `crates/core` retorna un `ErrorNucleo`.
- **`SimulationError.tsx`:** presenta el código de error y metadatos (`SP`, `stack_limit`, `address`, `ir`), mientras `App.tsx` pasa `error?.component` hacia `CircuitCanvas` para resaltar el módulo afectado.

## 2. Convivencia temporal mientras se completa `crates/asm`

El análisis léxico/sintáctico y la generación de código máquina desde texto `.asm` pertenecen a `crates/asm`. Mientras ese módulo permanece en plantilla:

1. `AssemblyEditor.tsx` permite escribir, abrir archivos `.asm` y visualizar el resaltado de directivas (`ORG`, `HEX`, `DEC`, `END`), instrucciones base e instrucciones de pila (`PSH`, `POP`, `RET`, `BSS`) y comentarios (`/`).
2. Al pulsar **Ensamblar**, la interfaz informa explícitamente que la compilación automática depende de la API pendiente de `crates/asm`, sin simular una traducción falsa.
3. Para probar programas reales en la CPU desde la interfaz se utilizan dos vías directas:
   - **Ejemplos embebidos (`load_example_ron`):** botones `Ej. Suma` (`examples/01_suma_basica.ron`) y `Ej. Pila` (`examples/02_pila_subrutina.ron`) o apertura de cualquier `.ron` externo.
   - **Carga hexadecimal manual:** ingreso directo de dirección inicial y palabras hexadecimales desde `MemoryStackPanel`.

## 3. Validación y pruebas

- Compilación y verificación de tipos del frontend mediante `pnpm --dir gui build` (`tsc -b && vite build`).
- Pruebas unitarias en `tauri/src/main.rs` (`embedded_examples_parse_and_instantiate_cpu` junto a las pruebas de validación y persistencia `.ron`) y suite de `crates/core` mediante `cargo test --workspace`.
- Verificación funcional en escritorio ejecutando `pnpm --dir gui tauri dev` y probando `Ej. Suma`, `Ej. Pila`, `Ejecutar`/`Pausar`, `Pulso T`, `Instrucción`, `Reiniciar` y `Cargar hex`.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:27:00 -05:00 -->
