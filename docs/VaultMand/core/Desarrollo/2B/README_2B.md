# Entrega 2B — Inspección y controles

## Qué resuelve esta parte

Deja construidas las piezas de interfaz para mirar y manejar una `EstadoSimulacion`: registros, banderas, memoria, pila, mensajes de error, controles de avance y un editor ASM. La vista puede probarse con un objeto de demostración, pero no inventa un motor de CPU.

## Rutas destino dentro del proyecto

```text
gui/src/types/EstadoSimulacion.ts              ← forma del snapshot que la GUI espera
gui/src/components/RegisterInspector.tsx        ← registros y banderas
gui/src/components/MemoryStackPanel.tsx         ← memoria y pila
gui/src/components/SimulationControls.tsx      ← botones de ejecución
gui/src/components/SimulationError.tsx          ← errores presentables en GUI
gui/src/components/AssemblyEditor.tsx            ← editor ASM y resaltado básico
gui/src/components/SimulationFileActions.tsx     ← selección de archivo/exportación
gui/src/Phase2Workspace.example.tsx              ← ejemplo de cómo unir piezas 2A y 2B
gui/src/components/panels.css                    ← estilos simples de los paneles
```

Los archivos fuente están en estas rutas relativas dentro de la carpeta `2B` de esta entrega. No están dentro del repositorio.

## Qué se puede terminar antes de 1B

- Maquetar todos los paneles y probar tamaños de registros, banderas y memoria.
- Usar un snapshot fijo de demostración para revisar la experiencia.
- Conectar botones a callbacks: `onStepClock`, `onStepInstruction`, `onReset`, `onRun`, `onPause`.
- Escribir y abrir texto `.asm` en el editor.
- Resaltar nombres de instrucciones, números, etiquetas y comentarios.
- Preparar la zona de errores para mostrar overflow, underflow, contención y dirección inválida.
- Dar al usuario un selector `.ron` y botón de exportación que invoque callbacks definidos por la aplicación.

## Qué espera a 1B y por qué

- **Números reales en los paneles:** requiere que `crates/core` cree y exponga el snapshot después de cada transición.
- **Paso, ejecutar, pausar y reset reales:** requiere que el controlador 1B cambie la CPU con las microoperaciones verdaderas.
- **Contenido de memoria/pila real:** la GUI necesita recibir `memoria`, `SP` y `stack_limit` del núcleo.
- **Diagnóstico real y resaltado correcto:** requiere que el núcleo y Tauri devuelvan el error tipado y el componente/metadatos afectados.
- **Leer/guardar el estado RON completo:** requiere que 1B defina el tipo serializable definitivo y que Tauri exponga `load_circuit`/`save_circuit`.

Sin esos datos, los paneles solo pueden mostrar ejemplos; no es posible deducir qué resultado tendría la CPU.

## Qué espera al crate `asm` (no exactamente a 1B)

El resaltado visual del editor sí puede prepararse aquí. Ensamblar el programa, verificar etiquetas/directivas, mostrar diagnósticos por línea y cargar las palabras resultantes requiere que `crates/asm` tenga un parser y una API real. Ese crate también está todavía en plantilla.

## Integración sugerida

1. Copiar `gui/src/types/EstadoSimulacion.ts` y los componentes a `gui/src/`.
2. Instalar las dependencias indicadas en `dependencias.json`.
3. Componer el layout siguiendo `gui/src/Phase2Workspace.example.tsx`.
4. Para revisar el diseño antes de 1B, pasar el snapshot fijo de ejemplo desde un componente de desarrollo; no guardarlo como estado real.
5. Con 1B, sustituir esos valores por el resultado de Tauri y conectar las funciones de control.
6. Con `crates/asm`, conectar `onAssemble` y traducir los errores del ensamblador al tipo visual del panel.
