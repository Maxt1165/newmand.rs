## ¿Qué se construye en esta etapa?

En la etapa 1A se implementa el *datapath*: el conjunto de piezas que almacena, mueve y transforma datos dentro de la computadora simulada. El resultado es una biblioteca Rust reutilizada por la Unidad de Control desarrollada en [[Etapa 1B]]. Cada pieza recibe entradas explícitas, aplica sus reglas y devuelve un resultado o un error tipado.

La etapa incluye señales lógicas, reloj, compuertas, memoria principal, registros y banderas, bus común, ALU, conexión de `SP` con `AR`, pila en memoria compartida y pruebas unitarias. Las pruebas comprueban el comportamiento aislado de cada pieza y sus límites. En 1A todavía no existe una CPU que busque, decodifique y ejecute instrucciones completas.


- **1A construye las piezas y sus operaciones básicas.** Por ejemplo, crea una memoria que puede guardar un número y una ALU que puede sumarlo.
- **1B coordina las piezas para ejecutar una instrucción.** Decide qué leer, qué operación hacer y en qué momento activar cada componente.

Por ejemplo, para ejecutar una suma, 1A aporta los registros, la memoria, el bus y una operación de ALU que calcula `AC + DR` y produce el acarreo `E`. 1B se encarga de leer la instrucción `ADD`, avanzar por los tiempos de control y activar las transferencias y cargas necesarias. Una función `Alu::execute` por sí sola no ejecuta una instrucción: calcula una operación cuando otra parte del simulador se lo solicita.

## ¿Cómo se organiza el código?

La implementación se separa en varios archivos dentro de `crates/core/src/` para que cada pieza sea fácil de encontrar y revisar:

```text
crates/core/
├── src/
│   ├── lib.rs          # Declara y conecta los archivos
│   ├── error.rs        # Errores de memoria, bus y pila
│   ├── logic.rs        # Señales, compuertas y reloj
│   ├── memory.rs       # Memoria principal
│   ├── registers.rs    # Registros y banderas
│   ├── bus.rs          # Bus y conexión de SP con AR
│   ├── alu.rs          # Operaciones de la ALU
│   ├── stack.rs        # Pila, SP, push y pop
│   └── tests.rs        # Pruebas unitarias de la etapa 1A
```

El `Cargo.toml` de `newmand-core` ya declara `serde`, `thiserror` y `ron`. Este código de 1A usa `serde` para los tipos que se serializan y `thiserror` para describir errores. 

### 1. `src/lib.rs`
Este archivo le indica a Rust qué partes tiene el núcleo y permite que 1B pueda usar sus componentes.

```rust
pub mod alu;
pub mod bus;
pub mod error;
pub mod logic;
pub mod memory;
pub mod registers;
pub mod stack;

#[cfg(test)]
mod tests;

pub use alu::{Alu, AluOperation, AluResult};
pub use bus::{AddressMux, Bus, BusDriver, BusSource};
pub use error::ErrorNucleo;
pub use logic::{Clock, Signal, gate_and, gate_not, gate_or, gate_xor};
pub use memory::{Memory, MemoryControl};
pub use registers::{Flags, Register12, Register16, Register8, RegisterControl, Registers};
pub use stack::Stack;
```

## 2. `src/error.rs`

Aquí se describen los errores que pueden detectar las piezas de 1A. Por ejemplo, una dirección que no existe, dos piezas que intentan usar el bus a la vez o un intento de usar una pila llena o vacía.

```rust
use serde::{Deserialize, Serialize};
use thiserror::Error;

use crate::bus::BusSource;

#[derive(Debug, Clone, PartialEq, Eq, Error, Serialize, Deserialize)]
pub enum ErrorNucleo {
    #[error("Dirección de memoria inválida: {dir:#05X}")]
    DireccionInvalida { dir: u16 },

    #[error("Selector de bus inválido: {0}")]
    SelectorBusInvalido(u8),

    #[error("Varias fuentes intentan usar el bus al mismo tiempo")]
    ContencionBus { sources: Vec<BusSource> },

    #[error("No se puede leer y escribir la memoria al mismo tiempo")]
    ConflictoMemoria,

    #[error("Se activó más de un control de registro a la vez")]
    ControlesRegistroEnConflicto,

    #[error("El límite de la pila debe estar entre 0x001 y 0xFFF")]
    LimitePilaInvalido,

    #[error("Stack Overflow: la pila está llena (SP={sp:#05X})")]
    StackOverflow { sp: u16, stack_limit: u16 },

    #[error("Stack Underflow: la pila está vacía (SP={sp:#05X})")]
    StackUnderflow { sp: u16 },

    #[error("Instrucción no reconocida: {ir:#06X}")]
    InstruccionNoReconocida { ir: u16 },

    #[error("La CPU está detenida (H=0)")]
    CpuDetenida,

    #[error("La lectura de memoria no devolvió ningún dato")]
    LecturaSinDato,
}
```

## 3. `src/logic.rs`

Una señal representa `0` o `1`. Las compuertas combinan señales. Cada llamada a `pulse` cuenta un pulso completo del reloj.

```rust
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
pub struct Signal(pub bool);

pub fn gate_and(a: Signal, b: Signal) -> Signal {
    Signal(a.0 && b.0)
}

pub fn gate_or(a: Signal, b: Signal) -> Signal {
    Signal(a.0 || b.0)
}

pub fn gate_not(a: Signal) -> Signal {
    Signal(!a.0)
}

pub fn gate_xor(a: Signal, b: Signal) -> Signal {
    Signal(a.0 ^ b.0)
}

#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct Clock {
    pub level: Signal,
    pub pulses: u64,
}

impl Clock {
    pub fn pulse(&mut self) {
        self.level = Signal(true);
        self.pulses += 1;
        self.level = Signal(false);
    }
}
```

## 4. `src/memory.rs`

La memoria tiene 4096 espacios y cada uno guarda un valor de 16 bits. `AR` da la dirección. `M_R` indica lectura y `M_W` indica escritura.

```rust
use crate::{ErrorNucleo, Signal};

#[derive(Debug, Clone)]
pub struct Memory {
    words: Vec<u16>,
}

impl Default for Memory {
    fn default() -> Self {
        Self::new()
    }
}

#[derive(Debug, Clone, Copy, Default)]
pub struct MemoryControl {
    pub m_r: Signal,
    pub m_w: Signal,
}

impl Memory {
    pub const SIZE: usize = 4096;

    pub fn new() -> Self {
        Self {
            words: vec![0; Self::SIZE],
        }
    }

    pub fn read(&self, address: u16) -> Result<u16, ErrorNucleo> {
        self.words
            .get(address as usize)
            .copied()
            .ok_or(ErrorNucleo::DireccionInvalida { dir: address })
    }

    pub fn write(&mut self, address: u16, value: u16) -> Result<(), ErrorNucleo> {
        let word = self
            .words
            .get_mut(address as usize)
            .ok_or(ErrorNucleo::DireccionInvalida { dir: address })?;
        *word = value;
        Ok(())
    }

    pub fn words(&self) -> &[u16] {
        &self.words
    }

    /// Lee, escribe o deja la memoria quieta según M_R y M_W.
    /// Si lee, devuelve Some(valor); si no, devuelve None.
    pub fn access(
        &mut self,
        address: u16,
        write_data: u16,
        control: MemoryControl,
    ) -> Result<Option<u16>, ErrorNucleo> {
        if control.m_r.0 && control.m_w.0 {
            return Err(ErrorNucleo::ConflictoMemoria);
        }
        if control.m_r.0 {
            return Ok(Some(self.read(address)?));
        }
        if control.m_w.0 {
            self.write(address, write_data)?;
        }
        Ok(None)
    }
}
```

## 5. `src/registers.rs`

Un registro guarda temporalmente un número. Implemento registros de 16, 12 y 8 bits para representar los tamaños que usa esta computadora. `L` carga, `C` borra y `I` incrementa.

```rust
use serde::{Deserialize, Serialize};

use crate::{ErrorNucleo, Signal};

const MASK_12: u16 = 0x0FFF;

#[derive(Debug, Clone, Copy, Default)]
pub struct RegisterControl {
    pub l: bool,
    pub c: bool,
    pub i: bool,
}

fn next_value(
    current: u16,
    input: u16,
    mask: u16,
    control: RegisterControl,
) -> Result<u16, ErrorNucleo> {
    let active = control.l as u8 + control.c as u8 + control.i as u8;
    if active > 1 {
        return Err(ErrorNucleo::ControlesRegistroEnConflicto);
    }
    if control.l {
        Ok(input & mask)
    } else if control.c {
        Ok(0)
    } else if control.i {
        Ok(current.wrapping_add(1) & mask)
    } else {
        Ok(current)
    }
}

macro_rules! define_register {
    ($name:ident, $storage:ty, $mask:expr) => {
        #[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
        pub struct $name($storage);

        impl $name {
            pub fn get(&self) -> $storage {
                self.0
            }

            pub fn apply(
                &mut self,
                input: $storage,
                control: RegisterControl,
            ) -> Result<(), ErrorNucleo> {
                self.0 = next_value(
                    self.0 as u16,
                    input as u16,
                    $mask,
                    control,
                )? as $storage;
                Ok(())
            }
        }
    };
}

define_register!(Register16, u16, 0xFFFF);
define_register!(Register12, u16, MASK_12);
define_register!(Register8, u8, 0x00FF);

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct Registers {
    pub dr: Register16,
    pub ar: Register12,
    pub ac: Register16,
    pub ir: Register16,
    pub pc: Register12,
    pub tr: Register16,
    pub inpr: Register8,
    pub outr: Register8,
}

/// Banderas de un bit que guarda la computadora.
#[derive(Debug, Clone, Copy, Default, Serialize, Deserialize)]
pub struct Flags {
    pub i: Signal,
    pub e: Signal,
    pub ien: Signal,
    pub fgi: Signal,
    pub fgo: Signal,
    pub r: Signal,
    pub h: Signal,
}
```

## 6. `src/bus.rs`

El bus es el camino para pasar un valor entre piezas. Los tres bits del selector eligen qué pieza envía el valor. Como `SP` no está en esa tabla, se conecta a `AR` mediante un selector aparte llamado `S_SP`.

```rust
use serde::{Deserialize, Serialize};

use crate::{ErrorNucleo, Memory, Register12, RegisterControl, Registers, Signal};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum BusSource {
    Ar,
    Pc,
    Dr,
    Ac,
    Ir,
    Tr,
    Memory,
}

#[derive(Debug, Clone, Copy)]
pub struct BusDriver {
    pub source: BusSource,
    pub value: u16,
    pub enabled: Signal,
}

pub struct Bus;

impl Bus {
    /// 000=ninguno, 001=AR, 010=PC, 011=DR,
    /// 100=AC, 101=IR, 110=TR, 111=M[AR].
    pub fn read(
        selector: u8,
        registers: &Registers,
        memory: &Memory,
    ) -> Result<u16, ErrorNucleo> {
        match selector {
            0b000 => Ok(0),
            0b001 => Ok(registers.ar.get()),
            0b010 => Ok(registers.pc.get()),
            0b011 => Ok(registers.dr.get()),
            0b100 => Ok(registers.ac.get()),
            0b101 => Ok(registers.ir.get()),
            0b110 => Ok(registers.tr.get()),
            0b111 => memory.read(registers.ar.get()),
            other => Err(ErrorNucleo::SelectorBusInvalido(other)),
        }
    }

    /// Devuelve el valor enviado, o error si hay dos fuentes activas.
    pub fn resolve(drivers: &[BusDriver]) -> Result<u16, ErrorNucleo> {
        let active: Vec<BusDriver> = drivers
            .iter()
            .copied()
            .filter(|driver| driver.enabled.0)
            .collect();

        if active.len() > 1 {
            return Err(ErrorNucleo::ContencionBus {
                sources: active.iter().map(|driver| driver.source).collect(),
            });
        }
        Ok(active.first().map(|driver| driver.value).unwrap_or(0))
    }
}

pub struct AddressMux;

impl AddressMux {
    /// S_SP=0 elige el bus; S_SP=1 elige SP.
    pub fn select(bus_value: u16, sp: &Register12, s_sp: Signal) -> u16 {
        if s_sp.0 {
            sp.get() & 0x0FFF
        } else {
            bus_value & 0x0FFF
        }
    }

    pub fn load_ar(
        ar: &mut Register12,
        bus_value: u16,
        sp: &Register12,
        s_sp: Signal,
    ) -> Result<(), ErrorNucleo> {
        ar.apply(
            Self::select(bus_value, sp, s_sp),
            RegisterControl {
                l: true,
                ..Default::default()
            },
        )
    }
}
```

## 7. `src/alu.rs`

La ALU es la calculadora. Recibe los valores de `AC`, `DR` e `INPR` y devuelve el nuevo `AC` y la bandera `E`.

```rust
use crate::Signal;

#[derive(Debug, Clone, Copy)]
pub enum AluOperation {
    And,
    Add,
    Lda,
    Complement,
    ShiftRight,
    ShiftLeft,
    Input,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct AluResult {
    pub ac: u16,
    pub e: Signal,
}

pub struct Alu;

impl Alu {
    pub fn execute(
        operation: AluOperation,
        ac: u16,
        dr: u16,
        inpr: u8,
        old_e: Signal,
    ) -> AluResult {
        match operation {
            AluOperation::And => AluResult { ac: ac & dr, e: old_e },
            AluOperation::Add => {
                let sum = ac as u32 + dr as u32;
                AluResult {
                    ac: sum as u16,
                    e: Signal(sum > 0xFFFF),
                }
            }
            AluOperation::Lda => AluResult { ac: dr, e: old_e },
            AluOperation::Complement => AluResult { ac: !ac, e: old_e },
            AluOperation::ShiftRight => AluResult {
                ac: (ac >> 1) | ((old_e.0 as u16) << 15),
                e: Signal(ac & 1 != 0),
            },
            AluOperation::ShiftLeft => AluResult {
                ac: (ac << 1) | old_e.0 as u16,
                e: Signal(ac & 0x8000 != 0),
            },
            // INP cambia los 8 bits bajos de AC y conserva los 8 altos.
            AluOperation::Input => AluResult {
                ac: (ac & 0xFF00) | inpr as u16,
                e: old_e,
            },
        }
    }
}
```

## 8. `src/stack.rs`

La pila guarda datos en una parte de la memoria. `SP` indica dónde está el último dato. Al guardar, `SP` baja; al retirar, `SP` sube. `SP = 0` significa que la pila está vacía.

```rust
use serde::{Deserialize, Serialize};

use crate::{
    AddressMux, ErrorNucleo, Memory, MemoryControl, Register12, RegisterControl, Signal,
};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Stack {
    sp: Register12,
    stack_limit: u16,
}

impl Default for Stack {
    fn default() -> Self {
        Self::new(0x0F00).expect("el límite predeterminado es válido")
    }
}

impl Stack {
    /// SP empieza en 000 (vacía); el límite define hasta dónde puede crecer.
    pub fn new(stack_limit: u16) -> Result<Self, ErrorNucleo> {
        if !(1..=0x0FFF).contains(&stack_limit) {
            return Err(ErrorNucleo::LimitePilaInvalido);
        }
        Ok(Self {
            sp: Register12::default(),
            stack_limit,
        })
    }

    pub fn sp(&self) -> u16 {
        self.sp.get()
    }

    pub fn stack_limit(&self) -> u16 {
        self.stack_limit
    }

    pub fn capacity(&self) -> usize {
        0x1000 - self.stack_limit as usize
    }

    pub fn reset(&mut self) {
        self.sp = Register12::default();
    }

    /// Verifica que la pila no haya alcanzado `stack_limit`.
    pub fn check_overflow(&self) -> Result<(), ErrorNucleo> {
        if self.sp() == self.stack_limit {
            return Err(ErrorNucleo::StackOverflow {
                sp: self.sp(),
                stack_limit: self.stack_limit,
            });
        }
        Ok(())
    }

    /// Verifica que la pila no esté vacía (`SP == 000`).
    pub fn check_underflow(&self) -> Result<(), ErrorNucleo> {
        if self.sp() == 0 {
            return Err(ErrorNucleo::StackUnderflow { sp: self.sp() });
        }
        Ok(())
    }

    /// Paso atómico para 1B: valida overflow y decrementa `SP` en 12 bits.
    pub fn dec_sp(&mut self) -> Result<u16, ErrorNucleo> {
        self.check_overflow()?;
        self.sp.apply(
            self.sp().wrapping_sub(1) & 0x0FFF,
            RegisterControl {
                l: true,
                ..Default::default()
            },
        )?;
        Ok(self.sp())
    }

    /// Paso atómico para 1B: valida underflow e incrementa `SP` en 12 bits.
    pub fn inc_sp(&mut self) -> Result<u16, ErrorNucleo> {
        self.check_underflow()?;
        self.sp.apply(
            0,
            RegisterControl {
                i: true,
                ..Default::default()
            },
        )?;
        Ok(self.sp())
    }

    /// Guarda un valor en la pila (operación compuesta para pruebas de 1A).
    pub fn push(
        &mut self,
        memory: &mut Memory,
        ar: &mut Register12,
        value: u16,
    ) -> Result<(), ErrorNucleo> {
        let prev_sp = self.sp;
        let next_addr = self.dec_sp()?;
        if let Err(err) = AddressMux::load_ar(ar, 0, &self.sp, Signal(true)).and_then(|()| {
            memory.access(
                next_addr,
                value,
                MemoryControl {
                    m_r: Signal(false),
                    m_w: Signal(true),
                },
            )
        }) {
            self.sp = prev_sp;
            return Err(err);
        }
        Ok(())
    }

    /// Retira el último valor que se guardó (operación compuesta para pruebas de 1A).
    pub fn pop(
        &mut self,
        memory: &mut Memory,
        ar: &mut Register12,
    ) -> Result<u16, ErrorNucleo> {
        self.check_underflow()?;
        AddressMux::load_ar(ar, 0, &self.sp, Signal(true))?;
        let value = memory
            .access(
                ar.get(),
                0,
                MemoryControl {
                    m_r: Signal(true),
                    m_w: Signal(false),
                },
            )?
            .ok_or(ErrorNucleo::LecturaSinDato)?;

        self.inc_sp()?;
        Ok(value)
    }
}
```

## 9. `src/tests.rs`

Estas pruebas son unitarias porque pertenecen al crate y se conectan desde `lib.rs` con `#[cfg(test)]`. Sirven para comprobar cada pieza antes de conectarla con la unidad de control.

```rust
use crate::{
    gate_and, gate_not, gate_or, gate_xor, AddressMux, Alu, AluOperation, AluResult,
    Bus, BusDriver, BusSource, Clock, ErrorNucleo, Flags, Memory, MemoryControl, Register12,
    Register16, Register8, RegisterControl, Registers, Signal, Stack,
};

#[test]
fn logic_gates() {
    assert_eq!(gate_and(Signal(true), Signal(false)), Signal(false));
    assert_eq!(gate_or(Signal(true), Signal(false)), Signal(true));
    assert_eq!(gate_not(Signal(false)), Signal(true));
    assert_eq!(gate_xor(Signal(true), Signal(false)), Signal(true));
}

#[test]
fn clock_counts_pulses() {
    let mut clock = Clock::default();
    clock.pulse();
    clock.pulse();
    assert_eq!(clock.pulses, 2);
    assert_eq!(clock.level, Signal(false));
}

#[test]
fn memory_is_4096_words_and_reads_and_writes() {
    let mut memory = Memory::new();
    assert_eq!(memory.words().len(), 4096);
    memory.write(25, 0x1234).unwrap();
    assert_eq!(memory.read(25).unwrap(), 0x1234);
    assert_eq!(memory.read(0x1000), Err(ErrorNucleo::DireccionInvalida { dir: 0x1000 }));
}

#[test]
fn memory_uses_mr_and_mw_and_rejects_both() {
    let mut memory = Memory::new();
    memory.access(7, 0xABCD, MemoryControl {
        m_r: Signal(false), m_w: Signal(true),
    }).unwrap();
    assert_eq!(memory.access(7, 0, MemoryControl {
        m_r: Signal(true), m_w: Signal(false),
    }).unwrap(), Some(0xABCD));
    assert_eq!(memory.access(7, 1, MemoryControl {
        m_r: Signal(true), m_w: Signal(true),
    }), Err(ErrorNucleo::ConflictoMemoria));
}

#[test]
fn registers_load_clear_increment_and_keep_their_width() {
    let mut r16 = Register16::default();
    r16.apply(10, RegisterControl { l: true, ..Default::default() }).unwrap();
    r16.apply(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r16.get(), 11);
    r16.apply(0, RegisterControl { c: true, ..Default::default() }).unwrap();
    assert_eq!(r16.get(), 0);

    let mut r12 = Register12::default();
    r12.apply(0xFFFF, RegisterControl { l: true, ..Default::default() }).unwrap();
    assert_eq!(r12.get(), 0x0FFF);
    r12.apply(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r12.get(), 0);

    let mut r8 = Register8::default();
    r8.apply(0xFF, RegisterControl { l: true, ..Default::default() }).unwrap();
    assert_eq!(r8.get(), 0xFF);
    r8.apply(0, RegisterControl { i: true, ..Default::default() }).unwrap();
    assert_eq!(r8.get(), 0);
}

#[test]
fn register_rejects_multiple_controls() {
    let mut register = Register16::default();
    assert_eq!(register.apply(10, RegisterControl {
        l: true, c: true, i: false,
    }), Err(ErrorNucleo::ControlesRegistroEnConflicto));
}

#[test]
fn flags_store_zero_or_one() {
    let mut flags = Flags::default();
    flags.e = Signal(true);
    flags.h = Signal(true);
    assert_eq!(flags.e, Signal(true));
    assert_eq!(flags.h, Signal(true));
}

#[test]
fn bus_selector_reads_each_source() {
    let mut registers = Registers::default();
    let mut memory = Memory::new();
    registers.ar.apply(20, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.pc.apply(21, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.dr.apply(0x1003, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.ac.apply(0x1004, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.ir.apply(0x1005, RegisterControl { l: true, ..Default::default() }).unwrap();
    registers.tr.apply(0x1006, RegisterControl { l: true, ..Default::default() }).unwrap();
    memory.write(20, 0x1007).unwrap();

    assert_eq!(Bus::read(0b000, &registers, &memory).unwrap(), 0);
    assert_eq!(Bus::read(0b001, &registers, &memory).unwrap(), 20);
    assert_eq!(Bus::read(0b010, &registers, &memory).unwrap(), 21);
    assert_eq!(Bus::read(0b011, &registers, &memory).unwrap(), 0x1003);
    assert_eq!(Bus::read(0b100, &registers, &memory).unwrap(), 0x1004);
    assert_eq!(Bus::read(0b101, &registers, &memory).unwrap(), 0x1005);
    assert_eq!(Bus::read(0b110, &registers, &memory).unwrap(), 0x1006);
    assert_eq!(Bus::read(0b111, &registers, &memory).unwrap(), 0x1007);
    assert!(matches!(Bus::read(8, &registers, &memory), Err(ErrorNucleo::SelectorBusInvalido(8))));
}

#[test]
fn bus_detects_contention() {
    let drivers = [
        BusDriver { source: BusSource::Ac, value: 1, enabled: Signal(true) },
        BusDriver { source: BusSource::Dr, value: 2, enabled: Signal(true) },
    ];
    assert!(matches!(Bus::resolve(&drivers), Err(ErrorNucleo::ContencionBus { .. })));
}

#[test]
fn sp_mux_can_load_ar() {
    let mut ar = Register12::default();
    let mut sp = Register12::default();
    sp.apply(0x0ABC, RegisterControl { l: true, ..Default::default() }).unwrap();
    AddressMux::load_ar(&mut ar, 0x0123, &sp, Signal(false)).unwrap();
    assert_eq!(ar.get(), 0x0123);
    AddressMux::load_ar(&mut ar, 0x0123, &sp, Signal(true)).unwrap();
    assert_eq!(ar.get(), 0x0ABC);
}

#[test]
fn alu_and_lda_complement_and_input() {
    assert_eq!(Alu::execute(AluOperation::And, 0x00FF, 0x0F0F, 0, Signal(false)).ac, 0x000F);
    assert_eq!(Alu::execute(AluOperation::Lda, 0, 0x1234, 0, Signal(false)).ac, 0x1234);
    assert_eq!(Alu::execute(AluOperation::Complement, 0, 0, 0, Signal(false)).ac, 0xFFFF);
    assert_eq!(Alu::execute(AluOperation::Input, 0xAB00, 0, 0xCD, Signal(true)),
        AluResult { ac: 0xABCD, e: Signal(true) });
}

#[test]
fn alu_add_updates_e_when_there_is_carry() {
    assert_eq!(Alu::execute(AluOperation::Add, 3, 2, 0, Signal(false)),
        AluResult { ac: 5, e: Signal(false) });
    assert_eq!(Alu::execute(AluOperation::Add, 0xFFFF, 1, 0, Signal(false)),
        AluResult { ac: 0, e: Signal(true) });
}

#[test]
fn alu_rotates_bits_through_e() {
    assert_eq!(Alu::execute(AluOperation::ShiftRight, 1, 0, 0, Signal(true)),
        AluResult { ac: 0x8000, e: Signal(true) });
    assert_eq!(Alu::execute(AluOperation::ShiftLeft, 0x8000, 0, 0, Signal(true)),
        AluResult { ac: 1, e: Signal(true) });
}

#[test]
fn stack_saves_and_returns_values_in_reverse_order() {
    let mut memory = Memory::new();
    let mut stack = Stack::default();
    let mut ar = Register12::default();
    stack.push(&mut memory, &mut ar, 10).unwrap();
    stack.push(&mut memory, &mut ar, 20).unwrap();
    assert_eq!(stack.pop(&mut memory, &mut ar).unwrap(), 20);
    assert_eq!(stack.pop(&mut memory, &mut ar).unwrap(), 10);
    assert_eq!(stack.sp(), 0);
}

#[test]
fn stack_reports_empty_and_full_conditions() {
    let mut memory = Memory::new();
    let mut ar = Register12::default();
    let mut stack = Stack::new(0x0FFF).unwrap();
    assert_eq!(stack.pop(&mut memory, &mut ar), Err(ErrorNucleo::StackUnderflow { sp: 0 }));
    stack.push(&mut memory, &mut ar, 1).unwrap();
    assert_eq!(stack.push(&mut memory, &mut ar, 2), Err(ErrorNucleo::StackOverflow {
        sp: 0x0FFF,
        stack_limit: 0x0FFF,
    }));
}

#[test]
fn default_stack_limit_allows_256_words() {
    let mut memory = Memory::new();
    let mut ar = Register12::default();
    let mut stack = Stack::default();
    assert_eq!(stack.capacity(), 256);
    for value in 0..256 {
        stack.push(&mut memory, &mut ar, value).unwrap();
    }
    assert_eq!(stack.sp(), 0x0F00);
    assert!(matches!(stack.push(&mut memory, &mut ar, 257), Err(ErrorNucleo::StackOverflow { .. })));
}

#[test]
fn stack_rejects_zero_limit_and_can_reset() {
    assert!(matches!(Stack::new(0), Err(ErrorNucleo::LimitePilaInvalido)));
    let mut stack = Stack::default();
    stack.reset();
    assert_eq!(stack.sp(), 0);
}

#[test]
fn stack_step_operations_work_for_control_unit() {
    let mut stack = Stack::default();
    assert_eq!(stack.dec_sp().unwrap(), 0x0FFF);
    assert_eq!(stack.inc_sp().unwrap(), 0x0000);
    assert_eq!(stack.inc_sp(), Err(ErrorNucleo::StackUnderflow { sp: 0 }));
}
```


## Explicación de las decisiones

### Pila y región de memoria

El proyecto ya acordó que la pila comparte la memoria principal, que `SP` tiene 12 bits y que `push` decrementa el puntero. `SP = 0` representa una pila vacía. Para insertar el primer valor, la operación calcula la dirección anterior con aritmética modular de 12 bits: `0 - 1` se convierte en `0xFFF`; esa dirección se copia a `AR` mediante el selector `S_SP`, y luego la memoria escribe el valor en `M[AR]`. Al retirar un valor, `pop` lee desde la dirección actual de `SP` a través de `AR` y luego incrementa `SP`.

`stack_limit` es la frontera inferior configurable de la región reservada. Con el valor acordado `0xF00`, la zona de la pila es `0xF00..0xFFF`, con capacidad para 256 palabras. Antes de una escritura se comprueba si `SP` ya alcanzó esa frontera. Por ello, el programa y los datos normales deben ubicarse fuera de esa región mientras la pila use el valor predeterminado. Cambiar el límite requiere reservar de forma coherente la nueva región. `reset` devuelve `SP` a cero; no borra toda la memoria compartida.

### Errores y estado previo

Las operaciones que pueden fallar devuelven `Result<..., ErrorNucleo>`. `StackOverflow` lleva `sp` y `stack_limit`; `StackUnderflow` lleva `sp`, en consonancia con el contrato de `docs/VaultMand/core/inicio.md`. Ante un error de una pieza, esta devuelve el error al llamador.

<!-- Autoría original: Ariana Martinez | Fecha: 2026-12-13 03:21:08 -05:00 -->
<!-- Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:58:05 -05:00 -->
