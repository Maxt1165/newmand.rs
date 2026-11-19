---
tags:
  - indice
  - newmand-rs
---
# Índice — VaultMand.rs

Documentación técnica de referencia para el proyecto **NewMand.rs**.

## Organización del equipo

- **Max:** ensamblador (`crates/asm`) e IDE (`gui/`).
- **Lesly:** núcleo de simulación (`crates/core`) y capa visual (`gui/`).

## Mapa de notas

### General
- [[general/Arquitectura Propuesta]] — Visión de capas, stack general, persistencia `.ron` y flujo de errores.

### Núcleo (`crates/core`)
- [[core/inicio]] — Punto de partida e implementación del primer MVP (por completar).
- [[core/Arquitectura Computadora Basica]] — Memoria, registros, bus común, ALU, Unidad de Control y extensión `SP` pendiente.
- [[core/Repertorio de Instrucciones (ISA)]] — Formato de 16 bits, ciclo de instrucción, tablas RTL e instrucciones base.

### Ensamblador (`crates/asm`)
- [[asm/ensamblador]] — Especificación y diseño del analizador y traductor ensamblador (por completar).

### Frontend e IDE (`gui/` y `tauri/`)
- [[frontend/stack]] — Stack tecnológico seleccionado para la interfaz web y escritorio.
- [[ide/ide]] — Diseño del editor ASM y paneles de depuración (por completar).

<!-- Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Hydrogen (Medium) | Fecha: 2026-11-18 22:53:07 -05:00 -->
