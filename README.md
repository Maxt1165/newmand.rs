# NewMand.rs

Plataforma educativa de simulación interactiva para el aprendizaje de circuitos digitales y de la Computadora Básica de Morris Mano, extendida con un módulo de pila por *hardware* en memoria principal mediante un registro puntero de pila (`SP`) de 12 bits y las instrucciones `PSH`, `POP`, `RET` y `BSS`.

Integra en una misma aplicación de escritorio dos entornos principales: un lienzo libre para el diseño y evaluación combinacional y secuencial de circuitos digitales (con soporte para subcircuitos reutilizables), y un entorno **Computadora** con visor esquemático jerárquico de la CPU, paneles de inspección en tiempo real de registros y memoria principal, y un editor ensamblador e intérprete hexadecimal con compatibilidad para archivos procedentes de CBMM.

![Entorno Computadora en NewMand.rs](docs/assets/PrimeraPantalla.png)

---

## Contexto académico

Este proyecto se desarrolló con base en el curso de **Arquitectura de Computadores**, dictado por el docente **Pedro Criollo Gonzales** en la Escuela Profesional de Ingeniería Informática de la Facultad de Ingeniería Industrial de la Universidad Nacional de Piura (Perú).

---
## Tecnología empleada

| Capa | Tecnología | Responsabilidad |
| :--- | :--- | :--- |
| **Núcleo de simulación** | Rust (`crates/core`) | Evaluador combinacional y secuencial de circuitos, memoria `4096 × 16`, bus común, ALU, Unidad de Control y módulo `Stack`/`SP`. |
| **Ensamblador e ISA** | Rust (`crates/asm`) | Compilador simbólico en dos pasadas (`ORG`, `INI`, `DEC`, `HEX`, `END`), intérprete `HEX` estricto e importador RTF de CBMM. |
| **Serialización y errores** | `serde`, `ron`, `thiserror` | Persistencia legible de circuitos y simulaciones en formato `.ron` y diagnóstico tipado de fallos. |
| **Puente de escritorio** | Tauri v2 (`tauri/`) | Comunicación IPC, estado compartido protegido mediante `Mutex` y diálogos nativos en Windows. |
| **Interfaz gráfica** | React 19, TypeScript, Vite (`gui/`) | Lienzo interactivo con `@xyflow/react`, visor SVG de diagramas `.circ`, paneles de inspección y editor con CodeMirror 6. |

---

## Estructura del proyecto

```text
newmand.rs/
├── crates/
│   ├── core/                   -> Motor de simulación de circuitos y CPU
│   │                              Morris Mano + Stack/SP
│   └── asm/                    -> Ensamblador de dos pasadas, intérprete
│                                  HEX e importador RTF
├── tauri/                      -> Backend de escritorio Tauri v2
│                                  (comandos IPC y estado)
├── gui/                        -> Frontend React 19 + TypeScript + Vite
│   └── src/
│       ├── components/         -> Lienzo libre, visor .circ, IDE CodeMirror
│       │                          e inspectores
│       ├── data/               -> Diagramas .circ de Logisim y jerarquía
│       │                          de la CPU
│       └── lib/                -> Parser/evaluador en vivo de .circ
│                                  y trazado de cables
├── examples/                   -> Circuitos y ejemplos de simulación
│                                  en formato .ron
├── docs/
│   ├── VaultMand/              -> Bóveda Obsidian con especificaciones
│   │                              técnicas y etapas de desarrollo
│   ├── assets/                 -> Logotipos institucionales
│   └── Informe.typ             -> Informe académico del proyecto en Typst
└── Cargo.toml                  -> Manifiesto del espacio de trabajo Rust
```

---

## Instrucciones de ejecución

### Requisitos previos

- **Rust** (compatible con `edition = "2024"` y `rust-version = "1.100"`).
- **Node.js** y **pnpm**.
- En Windows: herramientas de compilación C++ de Visual Studio (MSVC) y **Microsoft Edge WebView2 Runtime**.

### 1. Instalar dependencias de la interfaz

```powershell
pnpm --dir gui install
```

### 2. Ejecutar en modo desarrollo

```powershell
pnpm --dir gui tauri dev
```

### 3. Compilar ejecutable optimizado (*release*)

Desde una terminal con el entorno de compilación MSVC habilitado (por ejemplo, *x64 Native Tools Command Prompt for VS*):

```powershell
pnpm --dir gui tauri build --no-bundle
```

El binario autónomo se genera en `target/release/newmand-tauri.exe`.

### 4. Ejecutar pruebas unitarias del núcleo y ensamblador

```powershell
cargo test --workspace
```
 