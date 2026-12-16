---
tags:
  - indice
  - newmand-rs
---
# Índice — VaultMand.rs

Documentación técnica de referencia para el proyecto **NewMand.rs**.

## Organización del equipo

- **Max:** ensamblador (`crates/asm`) e IDE (`gui/`).
- **Lesly y Ariana:** núcleo de simulación (`crates/core`) y capa visual (`gui/` + puente `tauri/`) -  ver [[Ruta de Trabajo]].

## Mapa de notas

### General
- [[general/Arquitectura Propuesta]] — Visión de capas, stack general, persistencia `.ron` y flujo de errores.
- [[Ruta de Trabajo]] — Lista de tareas por fases y distribución de trabajo entre Lesly y Ariana.

### Núcleo (`crates/core`)
- [[core/inicio]] — Punto de partida e implementación del primer MVP (por completar).
- [[core/Arquitectura Computadora Basica]] — Memoria, registros, bus común, ALU, Unidad de Control y extensión `SP` pendiente.
- [[core/Repertorio de Instrucciones (ISA)]] — Formato de 16 bits, ciclo de instrucción, tablas RTL e instrucciones base.
- [[Etapa 0 Pila]] — Fundamentos, comparación entre *Memory Stack* y *Register Stack*, criterio de Morris Mano y aporte del proyecto.

### Ensamblador (`crates/asm`)
- [[asm/ensamblador]] — Especificación y diseño del analizador, reglas de memoria y traductor ensamblador.

### Frontend e IDE (`gui/` y `tauri/`)
- [[frontend/stack]] — Stack tecnológico seleccionado para la interfaz web y escritorio.
- [[ide/ide]] — Diseño del editor ASM, importación CBMM y estándar de formato al ensamblar.
- [[frontend/Ajustes visuales]] — Registro de ajustes visuales, paleta definitiva y Revisión 2 de la interfaz.

### Registro de desarrollo por etapas
- [[Etapa 1A]] — *Datapath* y hardware de Pila / `SP`.
- [[Etapa 1B]] — Unidad de Control, RTL de Pila y persistencia `.ron`.
- [[Etapa 2A]] — Puente IPC (`tauri/`) y Canvas de circuitos (`gui/`).
- [[Etapa 2B]] — Paneles de depuración, controles e integración visual.
- [[Etapa 3 General]] — Modos de lienzo, evaluación combinacional y refactorización al español.
- [[Etapa 3B PC]] — Paleta jerárquica, formas de nodos y navegación multinivel de subcircuitos de PC.

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-11-18 22:53:07 -05:00 -->
<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 12:27:00 -05:00 -->
<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 22:31:00 -05:00 -->
<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 20:11:08 -05:00 -->
