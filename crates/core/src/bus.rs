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

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
