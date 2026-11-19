---
tags:
  - frontend
  - gui
  - stack
  - newmand-rs
estado: definido
---
# Stack Frontend (`gui/` y `tauri/`)

Definición tecnológica de la capa de interfaz gráfica y su integración con el escritorio, utilizando `pnpm` como gestor de paquetes y las versiones más recientes de cada herramienta.

Relacionado: [[Indice]] | [[general/Arquitectura Propuesta]]

## 1. Base de la aplicación

| Componente | Tecnología | Rol |
| :--- | :--- | :--- |
| **Empaquetado de escritorio** | **Tauri v2** (`@tauri-apps/api`) | Puente IPC hacia `tauri/` y contenedor nativo. |
| **Empaquetador web** | **Vite** | Servidor de desarrollo rápido y compilación de producción (`dist/`). |
| **Framework UI** | **React 19 + TypeScript** | Construcción de vistas reactivas con tipado estricto alineado a los tipos de frontera. |
| **Estilos** | **Tailwind CSS v4** | Diseño de interfaz, paneles de depuración y estados visuales. |
| **Gestor de paquetes** | **pnpm** | Instalación y resolución determinista de dependencias en `gui/`. |

## 2. Librerías especializadas

- **Capa visual de circuitos (`@xyflow/react` — React Flow):** renderizado de nodos personalizados en React/Tailwind (compuertas, registros, ALU, buses), conexiones reactivas al estado lógico (`0`/`1`), zoom/pan y resaltado visual de componentes ante errores reportados por `crates/core`.
- **Editor ensamblador (`@uiw/react-codemirror` — CodeMirror 6):** editor ligero compatible con Tailwind para resaltar sintaxis propia del ensamblador Morris Mano (`ORG`, `HEX`, `DEC`, comentarios `/`) y señalar líneas con errores devueltos por `crates/asm`.

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-11-18 22:53:07 -05:00 -->
