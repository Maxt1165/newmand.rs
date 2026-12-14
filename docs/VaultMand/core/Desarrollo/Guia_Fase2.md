# NewMand — entrega preparatoria de la fase 2

## Confirmación del pull

El checkout está en `main` y coincide con `origin/main`. El commit actual es `ddb8f72` (`Merge branch 'Parte2'`). Ese merge está recibido en el proyecto que revisé. La carpeta de trabajo está limpia respecto de código: no hay `gui/` ni `tauri/`; la entrada de Tauri sigue comentada en `Cargo.toml`. El código de `crates/core` y `crates/asm` continúa siendo la plantilla inicial.

## Qué se entrega aquí

Esta carpeta está fuera del repositorio. No copia nada dentro del proyecto. Sus archivos son propuestas listas para revisar y copiar más adelante:

- `2A/`: base del canvas y prueba IPC mínima con Tauri.
- `2B/`: paneles, controles, visor de memoria/pila, editor ASM y ejemplo de integración visual.
- `Guia_Fase2.md`: explica alcance, dependencias, orden sugerido y por qué algunas conexiones esperan a 1B.

## Lectura sencilla de las dos partes

Piensa en la computadora como una cocina. **2A construye el plano de la cocina y los pasillos entre sus piezas.** **2B construye los indicadores y botones que permiten mirar y manejar lo que está pasando.** La fase 1B es el mecanismo que realmente hace trabajar la computadora: busca instrucciones, las interpreta y cambia sus registros.

### 2A — Lo que se puede dejar listo ahora

- Crear el esqueleto de `gui/` con Vite, React, TypeScript y Tailwind.
- Crear `tauri/` y abrir una ventana de escritorio.
- Probar un comando IPC llamado `bridge_status`. Esto prueba que la interfaz puede llamar a Rust; informa expresamente que el núcleo aún no está conectado.
- Construir el canvas con React Flow: nodos movibles, cables editables, zoom, cuadrícula y minimapa.
- Guardar la topología visual (nodos, conexiones y posiciones) en un archivo RON de circuito, usando el esquema documentado.
- Usar valores visuales de ejemplo para diseñar y revisar la experiencia.

### 2A — Lo que espera a 1B

- Que `step_clock` cambie la CPU de verdad.
- Que `reset`, `load_program` y los comandos de ejecución llamen a operaciones reales de `crates/core`.
- Que las señales del canvas (`bus_val`, `M_R`, `M_W`, `S_SP`, etc.) reflejen el hardware real.
- Que los errores del procesador lleguen como `ErrorNucleo` y resalten el nodo correcto.

**Por qué:** hoy no existe el controlador que haga avanzar el procesador ni el tipo `EstadoSimulacion` en Rust. Sin 1B, un botón de “paso” solo podría cambiar datos inventados.

### 2B — Lo que se puede dejar listo ahora

- Diseñar los paneles para registros, banderas, memoria y pila usando el contrato escrito en `docs/VaultMand/core/inicio.md`.
- Crear botones de paso, ejecutar, pausa y reinicio con funciones recibidas por propiedades (`props`).
- Crear el editor CodeMirror, cargar texto `.asm` y resaltar instrucciones/directivas.
- Mostrar errores ya normalizados por una capa de interfaz.
- Preparar controles de abrir/guardar como interfaz, sin fingir que la simulación se guardó.
- Probar todas las pantallas con un snapshot fijo de demostración claramente marcado como tal.

### 2B — Lo que espera a 1B (y lo que espera al ensamblador)

- Valores en vivo tras cada pulso o instrucción: requieren que 1B entregue el snapshot.
- Ejecución real de botones: requiere `step_clock`, `step_instruction` y `reset` del núcleo.
- Abrir/guardar un estado completo `.ron`: requiere que 1B defina y serialice el estado real con `serde` + `ron`.
- Compilar el código del editor y reportar errores reales: requiere que `crates/asm` deje de ser plantilla y exponga una API para ensamblar.

**Por qué:** la interfaz puede dibujar y editar el texto antes de que existan esas operaciones, pero no puede deducir el estado correcto ni traducir instrucciones por su cuenta. La arquitectura del proyecto asigna esas tareas a `crates/core`/1B y `crates/asm`.

## Orden recomendado para integrar

1. Revisar primero `2A/README_2A.md` y copiar la base de `2A` cuando se autorice.
2. Añadir el miembro `tauri` al workspace tal como indica `2A/Agregar_a_Cargo_toml.txt`.
3. Ejecutar la prueba IPC `bridge_status`; todavía no ejecutar instrucciones.
4. Integrar los componentes de `2B` en `gui/src/components/` y el ejemplo de `2B/gui/src/Phase2Workspace.example.tsx`.
5. Cuando 1B tenga su API, reemplazar el adaptador de demostración con `invoke("step_clock")`, `invoke("reset")` y el DTO definitivo.
6. Cuando `crates/asm` exponga su compilador, conectar el botón de ensamblar del editor.

## Decisiones importantes que esta entrega respeta

- Usa las tecnologías acordadas en `docs/VaultMand/frontend/stack.md`: Tauri v2, React 19, TypeScript, Vite, Tailwind v4, React Flow y CodeMirror.
- No inventa una CPU operativa en la capa visual.
- Mantiene el canvas como vista/edición de topología; la GUI no calcula la arquitectura.
- Mantiene separadas 2A (canvas y puente) y 2B (inspección, controles y editor).
- Se alinea con los nemónicos actualizados del pull: `PSH`, `POP`, `RET` y `BSS`.

## Contenido de la entrega

```text
fase2_materiales/
├── Guia_Fase2.md
├── 2A/
│   ├── README_2A.md
│   ├── Agregar_a_Cargo_toml.txt
│   ├── gui/...
│   └── tauri/...
└── 2B/
    ├── README_2B.md
    └── gui/...
```

Cada README indica la ruta exacta del archivo destino y explica su función.
