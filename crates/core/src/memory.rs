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

    pub fn leer(&self, address: u16) -> Result<u16, ErrorNucleo> {
        self.words
            .get(address as usize)
            .copied()
            .ok_or(ErrorNucleo::DireccionInvalida { dir: address })
    }

    pub fn escribir(&mut self, address: u16, value: u16) -> Result<(), ErrorNucleo> {
        let word = self
            .words
            .get_mut(address as usize)
            .ok_or(ErrorNucleo::DireccionInvalida { dir: address })?;
        *word = value;
        Ok(())
    }

    pub fn palabras(&self) -> &[u16] {
        &self.words
    }

    pub fn acceder(
        &mut self,
        address: u16,
        write_data: u16,
        control: MemoryControl,
    ) -> Result<Option<u16>, ErrorNucleo> {
        if control.m_r.0 && control.m_w.0 {
            return Err(ErrorNucleo::ConflictoMemoria);
        }
        if control.m_r.0 {
            return Ok(Some(self.leer(address)?));
        }
        if control.m_w.0 {
            self.escribir(address, write_data)?;
        }
        Ok(None)
    }
}

// Autoría de diseño: Ariana Martinez | Responsable: Lesly Muñoz | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 01:39:45 -05:00
