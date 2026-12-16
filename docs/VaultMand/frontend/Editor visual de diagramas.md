---
tags:
  - gui
  - editor
  - logisim
  - newmand-rs
estado: activo
---
# Editor Visual de Diagramas (estilo Logisim)

Guía reutilizable para activar, operar, exportar y desactivar el editor temporal de distribución y cableado ortogonal sobre cualquier vista de **Computadora** (`General`, `UNDCTRL`, `BUS`, `ALU`, `RAM` o `Registros`) sin reescribir lógica ni alterar el **Lienzo libre** (`initialPreset === 'empty'`).

Relacionado: [[Ajustes visuales]] | [[Etapa 3B PC]]

## 1. Arquitectura modular (Divide y vencerás)

El editor visual está desacoplado en cuatro archivos reutilizables:

1. `gui/src/lib/orthogonalWire.ts`: geometría pura de cableado ortogonal estilo Logisim (rejilla de `5px`, anclaje libre a cualquier borde de componente `{ kind: 'node', nodeId, side, ratio }`, uniones en T `{ kind: 'point', x, y, junction: true }`, deslizamiento de tramos `H`/`V` a 90° y simplificación de segmentos colineales).
2. `gui/src/components/EditableEdge.tsx`: renderizador de cables ortogonales con `WireEditorContext`. En modo lectura (`editable: false`) dibuja el cable fijo con sus puntos de unión en T; en modo edición (`editable: true`) habilita arrastre directo de tramos (`ns-resize`/`ew-resize`), división por doble clic, arrastre de extremos (`8×8px`) con resaltado verde de pin estilo Logisim y arrastre de etiquetas.
3. `gui/src/components/LogisimWiringTool.tsx`: herramienta **`+ Cable`** (Wiring Tool de Logisim) montada dentro de `<ReactFlow>` con `<ViewportPortal>` para trazar nuevos cables ortogonales y ramificaciones en T por arrastre o doble clic (`Esc` / clic derecho para salir).
4. `gui/src/components/LayoutEditorToolbar.tsx`: barra flotante inferior con controles de nombre, etiqueta, grosor, trazo, puertos, puntas de flecha (`Sin`, `Final`, `Doble`), `Limpiar codos`, `+ Cable`, `+ Texto`, `Eliminar` y `Exportar diseño`.

Los estilos asociados viven en `gui/src/components/circuit-canvas.css` bajo las clases `.cpu-free-layout`, `.sized-node`, `.logisim-wire-seg`, `.logisim-endpoint-handle`, `.logisim-junction-dot`, `.logisim-pin-snap` y `.logisim-wiring-capture`.

> [!IMPORTANT]
> La clase `.react-flow__edgeupdater` debe mantenerse invisible (`fill: transparent; stroke: none; opacity: 0;`) y `edgesReconnectable` desactivado en las vistas con `EditableEdge` para evitar los círculos gigantes (`r=24`) de ReactFlow. Todo elemento interactivo dentro del SVG del cable debe llevar `className="... nopan nodrag"` y `onMouseDown={(e) => e.stopPropagation()}` para evitar que el lienzo se desplace al arrastrar.

## 2. Cómo activar y desactivar el editor por vista

En `gui/src/components/CircuitCanvas.tsx` existe el selector único:

```ts
const EDITABLE_LAYOUT_TARGET: 'none' | 'general' | CpuSubcircuitId = 'none'
```

- **Activar edición en una vista:** cambiar `EDITABLE_LAYOUT_TARGET` al identificador de la vista objetivo (por ejemplo `'general'`, `'control'` para `UNDCTRL`, `'bus'`, `'alu'`, `'memory'`, etc.).
- **Fijar y desactivar edición:**
  1. Guardar el JSON exportado en un módulo dedicado bajo `gui/src/data/` (por ejemplo `gui/src/data/generalCpuLayout.ts`), conservando `style: { width, height }`, `fixedSize: true` (para que las dimensiones se respeten tanto en **Modo Edición** como en **Modo Interacción**) y `editable: false` en los cables.
  2. Regresar `EDITABLE_LAYOUT_TARGET` a `'none'` (o pasar al siguiente subcircuito).

## 3. Rescate / Exportación del diseño en Tauri (WebView2)

En Tauri WebView2 sobre Windows, el enlace `<a download href="blob:...">` puede ser bloqueado por el WebView. Mientras el guardado nativo por comando IPC no esté habilitado, el diseño en memoria se extrae de forma segura desde DevTools (**`Ctrl + Shift + I`** o **`F12`** → pestaña **Console**):

1. Si la consola bloquea el pegado, escribir exactamente `permitir pegar` (sin comillas ni espacios al inicio) y presionar **Enter**.
2. Ejecutar el siguiente fragmento para copiar el JSON completo al portapapeles:

```js
(() => {
  const el = document.querySelector('.canvas-edit-bar');
  if (!el) return console.error('No se encontró .canvas-edit-bar (activa Modo Edición).');
  const fk = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  let f = el[fk];
  while (f && !(f.memoizedProps && Array.isArray(f.memoizedProps.nodes) && Array.isArray(f.memoizedProps.edges))) {
    f = f.return;
  }
  if (!f) return console.error('No se encontró el estado de nodos/cables.');
  const { viewName, nodes, edges } = f.memoizedProps;
  const payload = {
    vista: viewName,
    nodos: nodes.map((n) => ({
      id: n.id,
      title: n.data?.title ?? '',
      family: n.data?.family ?? '',
      x: Math.round(n.position.x),
      y: Math.round(n.position.y),
      width: typeof n.width === 'number' ? Math.round(n.width) : typeof n.style?.width === 'number' ? Math.round(n.style.width) : (n.measured?.width ?? null),
      height: typeof n.height === 'number' ? Math.round(n.height) : typeof n.style?.height === 'number' ? Math.round(n.style.height) : (n.measured?.height ?? null),
    })),
    cables: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle ?? null,
      targetHandle: e.targetHandle ?? null,
      sourceAnchor: e.data?.sourceAnchor ?? null,
      targetAnchor: e.data?.targetAnchor ?? null,
      label: typeof e.label === 'string' ? e.label : '',
      labelOffset: e.data?.labelOffset ?? { dx: 0, dy: 0 },
      routeMode: e.data?.routeMode ?? (e.type ?? 'step'),
      waypoints: e.data?.waypoints ?? [],
      strokeWidth: typeof e.style?.strokeWidth === 'number' ? e.style.strokeWidth : 1.8,
      arrowMode: e.markerStart && e.markerEnd ? 'both' : e.markerEnd ? 'end' : 'none',
    })),
  };
  copy(JSON.stringify(payload, null, 2));
  console.log(`Listo: copiado al portapapeles (${payload.nodos.length} nodos, ${payload.cables.length} cables).`);
})();
```

## 4. Vistas fijadas

- **Computadora → General:** fijada a partir de `General.json` en `gui/src/data/generalCpuLayout.ts`.

<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 22:35:00 -05:00 -->
