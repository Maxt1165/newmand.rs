---
tags:
  - tauri
  - gui
  - ipc
  - canvas
  - newmand-rs
estado: borrador
---
# Etapa 2A — Puente IPC (`tauri/`) y Canvas de Circuitos (`gui/`)

Documentación de la implementación correspondiente al **Arranque conjunto** y al **Bloque 2A** de [[Ruta de Trabajo]], tomando como base el diseño visual y estructural propuesto por Ariana Martinez y alineándolo directamente con los contratos reales de `crates/core` ([[Etapa 1A]] y [[Etapa 1B]]).

## ¿Qué se construye en esta etapa?

En esta etapa se habilita la aplicación de escritorio con **Tauri v2**, la aplicación frontend con **Vite + React 19 + TypeScript + Tailwind CSS v4** y el lienzo interactivo de arquitectura con **`@xyflow/react`**, conectados al motor real del simulador:

- **Backend IPC (`tauri/`):** mantiene una instancia activa de `Cpu` protegida por `Mutex` y expone comandos asíncronos/síncronos tipados para ejecutar pulsos de reloj, reiniciar el procesador, cargar programas, gestionar E/S y leer o guardar archivos `.ron` mediante `ArchivoSimulacion`.
- **Frontend Canvas (`gui/`):** renderiza los módulos del *datapath* (`PC`, `Unidad de control`, `AC`, `Memoria principal`, `Bus común`, `ALU`, `IR`, `DR` y `Pila · SP`), actualiza sus valores en vivo tras cada transición y resalta tanto las rutas activas como el componente afectado ante un `ErrorNucleo`.

## ¿Cómo se organiza el código?

Se habilita el miembro `"tauri"` en `Cargo.toml` y se crean las carpetas `tauri/` y `gui/` en la raíz del repositorio:

```text
Cargo.toml                          # Habilita "tauri" en workspace.members
tauri/
├── Cargo.toml                      # Crate newmand-tauri enlazado a core
├── build.rs                        # Script de compilación tauri-build
├── tauri.conf.json                 # Ventana, CSP y comandos Vite/pnpm
└── src/main.rs                     # Estado Mutex, comandos IPC y pruebas

gui/
├── package.json                    # Tauri v2, React 19, Tailwind v4, Flow
├── pnpm-workspace.yaml             # Autoriza script de build de esbuild
├── index.html                      # Documento de entrada
├── tsconfig.json                   # Configuración TypeScript estricta
├── vite.config.ts                  # Vite + plugin React + Tailwind v4
└── src/
    ├── types/EstadoSimulacion.ts   # DTO EstadoSimulacion y ErrorNucleo
    ├── ipc.ts                      # Wrappers tipados sobre invoke()
    ├── bridgeStatus.ts             # Consulta de estado del puente IPC
    ├── circuitRon.ts               # Carga y exportación .ron
    ├── style.css                   # Variables de tema claro/oscuro
    ├── main.tsx                    # Punto de montaje
    └── components/
        ├── CircuitCanvas.tsx       # Lienzo React Flow reactivo
        ├── ComponentPalette.tsx    # Paleta de puertas, pines y módulos
        ├── ModuleNode.tsx          # Nodo (registros, LEDs T0..T7, SVG)
        └── circuit-canvas.css      # Estilos de lienzo, paleta y aristas
```

## 1. Puente IPC (`tauri/src/main.rs`)

Se reemplaza el prototipo inicial `bridge_status` por una sesión persistente `SimAppState(Mutex<SimulatorSession>)` que encapsula `cpu: Cpu`, `estado_inicial: EstadoInicial` y `circuito: Option<EsquemaCircuito>`.

Comandos registrados en `tauri::generate_handler!`:

- `bridge_status`: confirma disponibilidad del puente con `coreConnected: true`.
- `get_state`: retorna el `EstadoSimulacion` actual mediante `cpu.estado_actual()`.
- `step_clock`: ejecuta un pulso de reloj (`T0..T15`) mediante `cpu.paso_reloj()` y devuelve `Result<EstadoSimulacion, ErrorNucleo>`.
- `step_instruction`: avanza mediante `cpu.paso_instruccion()` hasta completar la instrucción en curso.
- `reset`: reconstruye `Cpu` desde `ArchivoSimulacion` (`Cpu::desde_archivo`) conservando el `estado_inicial` vigente.
- `load_program`: escribe palabras en memoria (`cargar_palabras`), actualiza `PC` si se indica y sincroniza `estado_inicial`.
- `set_input` / `ack_output`: gestiona los registros `INPR` / `OUTR` y los flip-flops de apoyo `FGI` / `FGO` (`cargar_entrada` / `confirmar_salida`).
- `load_circuit`: deserializa un archivo `.ron` con `ArchivoSimulacion::desde_ron`, valida que el grafo no tenga IDs duplicados ni aristas hacia nodos inexistentes (`validar_circuito`), instancia `Cpu::desde_archivo` y retorna `{ estado, circuito }`.
- `save_circuit`: valida la topología del canvas, captura las palabras no nulas actuales de memoria y serializa el `ArchivoSimulacion` completo con `a_ron_formateado()`.

## 2. Interfaz de Canvas (`gui/src/`)

- **`types/EstadoSimulacion.ts`:** alinea todos los campos de `crates/core/src/control.rs` (incluido `interrupt_mode: 'Classic' | 'Stack'`) y define `normalizeCoreError` para traducir las 11 variantes de `ErrorNucleo` a un objeto visual (`ErrorVisual`) con el identificador del módulo afectado (`stack`, `memory`, `bus`, `ir` o `control`).
- **`components/CircuitCanvas.tsx` y `ComponentPalette.tsx`:** organizan el *datapath* siguiendo una disposición esquemática inspirada en los diagramas de clase (`PC.circ`), con LEDs `T0..T7`, `UNDCTRL`, `RAM 4096×16`, `AR_12`, `PC_12`, `DR_16`, `ALU_16`, `AC_16`, `IR_16`, `TR_16`, el módulo `SP_12 · Pila + MUX` y `CTRL_BUS` con selector `S2 S1 S0`. Además, incorporan una paleta lateral para agregar puertas lógicas (`AND`, `OR`, `NOT`, `XOR`), pines (`Pin IN`, `Pin OUT`) y módulos adicionales al esquema `.ron`, junto con el botón `Restaurar CPU`.
- **`main.tsx`:** consulta `bridge_status` y `get_state` al iniciar dentro de Tauri, ofreciendo controles mínimos de verificación (`Paso reloj`, `Reiniciar`, `Abrir RON`, `Guardar RON`) previos a la integración completa de paneles en el Bloque 2B.

## 3. Decisiones de alineación y propuestas futuras

### Reutilización directa de `ArchivoSimulacion`

En la entrega preparatoria `2A/` se definían estructuras locales en `circuit_file.rs` con coordenadas enteras (`i32`) y sin `interrupt_mode`. Al quedar disponible la Etapa 1B en `crates/core`, se unificó el puente sobre `newmand_core::ArchivoSimulacion` (`x: f64`, `y: f64` e `interrupt_mode`), evitando duplicar esquemas `.ron`.

### Propuesta futura: diálogos nativos de archivo e iconos de empaquetado

En esta etapa la apertura y exportación de archivos `.ron` emplea selector web (`<input type="file">`) y descarga por `Blob`, delegando el parseo y la serialización validada al backend en Rust. Como mejora opcional para etapas posteriores se propone incorporar `@tauri-apps/plugin-dialog` y `tauri-plugin-fs` para seleccionar y sobrescribir rutas nativas del sistema operativo directamente desde el escritorio.

Asimismo, `bundle.active` se mantiene en `false` dentro de `tauri/tauri.conf.json` mientras no se diseñen los recursos finales de distribución, y se incluye un icono mínimo en `tauri/icons/icon.ico` requerido por `tauri-winres` durante la compilación en Windows.

## 4. Validación y pruebas

- Compilación y tipado del frontend mediante `pnpm --dir gui build` (`tsc -b && vite build`).
- Pruebas unitarias en `tauri/src/main.rs` (`validate_circuit_rejects_duplicate_ids_and_missing_endpoints` y `ron_roundtrip_with_archivo_simulacion_preserves_circuit_and_state`) junto con la suite completa de `crates/core` mediante `cargo test --workspace`.
- Verificación interactiva ejecutando la ventana nativa con `pnpm --dir gui tauri dev` (o `cargo tauri dev` desde `gui/`), cargando `examples/01_suma_basica.ron` y avanzando pulsos con `Paso reloj`.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:27:00 -05:00 -->
