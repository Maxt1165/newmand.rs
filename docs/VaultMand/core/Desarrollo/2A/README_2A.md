# Entrega 2A — Canvas y puente IPC

## Qué resuelve esta parte

Deja preparada la aplicación visual, el canvas de arquitectura y una prueba mínima de comunicación React → Tauri. El comando `bridge_status` solo confirma que el puente responde; no ejecuta la CPU ni simula 1B.

## Rutas destino dentro del proyecto

```text
Cargo.toml                                      ← añadir la línea del fragmento indicado
gui/package.json                                ← paquete frontend
gui/index.html                                  ← página de entrada de Vite
gui/vite.config.ts                              ← configuración Vite + Tailwind v4
gui/src/main.tsx                                ← montaje React
gui/src/bridgeStatus.ts                         ← llamada IPC `bridge_status`
gui/src/components/CircuitCanvas.tsx           ← lienzo React Flow
gui/src/components/ModuleNode.tsx               ← apariencia y puertos de cada módulo
gui/src/components/circuit-canvas.css           ← estilos del canvas
gui/src/circuitRon.ts                           ← exportación de la topología a RON
tauri/Cargo.toml                                ← crate de escritorio
tauri/build.rs                                  ← integración de Tauri durante build
tauri/tauri.conf.json                           ← ventana y rutas frontend
tauri/src/main.rs                               ← comando IPC de estado del puente
tauri/src/circuit_file.rs                       ← valida, lee y escribe el bloque circuito en RON
```

Los archivos fuente se entregan junto a este README en las mismas carpetas relativas. No están instalados dentro del repositorio.

## Qué incluye y qué falta

- **Listo en estos archivos:** Vite/React, Tailwind, React Flow, nodos arrastrables, conexiones editables, zoom, pan, cuadrícula y minimapa.
- **Listo en estos archivos:** ventana Tauri y comando IPC mínimo `bridge_status` protegido por `Mutex`, invocado desde el frontend.
- **Listo en estos archivos:** el canvas mantiene nodos y conexiones editables. `circuit_file.rs` lee y escribe el bloque `circuito` usando el esquema RON ya documentado; el estado inicial se deja con valores neutrales.
- **No se simula ni se guarda el estado vivo de CPU:** no hay ciclo de reloj, instrucciones, registros reales ni señales reales. La persistencia de un estado de procesador conectado a `EstadoSimulacion` corresponde a la integración de 1B.

## Por qué el comando IPC no se llama `step_clock`

Llamarlo `step_clock` antes de tener la unidad de control haría parecer que avanza una CPU cuando solo cambiaría un dato de ejemplo. Por eso esta entrega usa `bridge_status`. Cuando 1B esté disponible, se añade el comando `step_clock` y se devuelve `Result<EstadoSimulacion, ErrorNucleo>` según el contrato real.

## Cómo se incorpora cuando des la autorización

1. Copiar la carpeta `gui/` de este paquete al nivel raíz del repositorio.
2. Copiar la carpeta `tauri/` al nivel raíz.
3. Añadir el miembro `"tauri"` al array `members` en `Cargo.toml` (fragmento incluido).
4. Ejecutar `pnpm --dir gui install` y `pnpm --dir gui dev` para revisar la web.
5. Con Rust y las dependencias nativas disponibles, ejecutar Tauri con el archivo de configuración de `tauri/`.

No se necesita esperar a 1B para esos cinco pasos. La conexión de comandos de CPU sí espera a 1B.
