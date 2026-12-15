use crate::types::{EstandarCaso, MASCARA_DIRECCION};

/// Palabra base de la instrucción de llamada a subrutina con pila (`BSS Dir`, 2 palabras).
pub const OPCODE_BSS: u16 = 0xF001;

/// Operaciones de Referencia a Memoria (IRM, `D0..D6`).
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[repr(u16)]
pub enum OperacionIrm {
    And = 0,
    Add = 1,
    Lda = 2,
    Sta = 3,
    Bun = 4,
    Bsa = 5,
    Isz = 6,
}

impl OperacionIrm {
    /// Codifica una instrucción IRM de 16 bits: `I (bit 15) | CodOp (bits 14..12) | Dir (bits 11..0)`.
    pub const fn codificar(self, direccion: u16, indirecto: bool) -> u16 {
        let bit_i = if indirecto { 0x8000 } else { 0x0000 };
        bit_i | ((self as u16) << 12) | (direccion & MASCARA_DIRECCION)
    }
}

/// Clasificación de una instrucción válida del repertorio ISA.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum InstruccionIsa {
    /// Instrucción de referencia a memoria (1 palabra, requiere operando, admite modo indirecto `I`).
    Irm(OperacionIrm),
    /// Instrucción de palabra fija sin operando (IRR, IES o pila de 1 palabra: `PSH`, `POP`, `RET`).
    Fija(u16),
    /// Llamada a subrutina en pila (`BSS Dir`): ocupa 2 palabras (`0xF001` y dirección de 12 bits).
    Bss,
}

impl InstruccionIsa {
    /// Cantidad de palabras de 16 bits que ocupa la instrucción en memoria.
    pub const fn longitud_palabras(self) -> u16 {
        match self {
            Self::Irm(_) | Self::Fija(_) => 1,
            Self::Bss => 2,
        }
    }

    /// Indica si la instrucción exige un operando de dirección o etiqueta.
    pub const fn requiere_operando(self) -> bool {
        matches!(self, Self::Irm(_) | Self::Bss)
    }

    /// Indica si la instrucción admite el sufijo de direccionamiento indirecto `I`.
    pub const fn acepta_indirecto(self) -> bool {
        matches!(self, Self::Irm(_))
    }
}

/// Categoría funcional de cada instrucción del ISA para estadísticas del IDE.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CategoriaIsa {
    /// Instrucciones de Referencia a Memoria (`AND`..`ISZ`).
    Irm,
    /// Instrucciones de Referencia a Registro (`CLA`..`HLT`).
    Irr,
    /// Instrucciones de Entrada y Salida (`INP`..`IOF`).
    Ies,
    /// Instrucciones de Referencia a Pila / Stack (`PSH`, `POP`, `RET`, `BSS`).
    Irs,
}

/// Devuelve la categoría funcional (`IRM`, `IRR`, `IES`, `IRS`) de un mnemónico.
pub fn categoria_mnemonico(token: &str) -> Option<CategoriaIsa> {
    match token.to_ascii_uppercase().as_str() {
        "AND" | "ADD" | "LDA" | "STA" | "BUN" | "BSA" | "ISZ" => Some(CategoriaIsa::Irm),
        "CLA" | "CLE" | "CMA" | "CME" | "CIR" | "CIL" | "INC" | "SPA" | "SNA" | "SZA" | "SZE"
        | "HLT" => Some(CategoriaIsa::Irr),
        "INP" | "OUT" | "SKI" | "SKO" | "ION" | "IOF" => Some(CategoriaIsa::Ies),
        "PSH" | "POP" | "RET" | "BSS" => Some(CategoriaIsa::Irs),
        _ => None,
    }
}

/// Directivas reconocidas por el ensamblador simbólico.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Directiva {
    Org,
    Ini,
    Dec,
    Hex,
    End,
}

/// Clasifica un mnemónico del ISA de forma insensible a mayúsculas/minúsculas.
pub fn clasificar_mnemonico(token: &str) -> Option<InstruccionIsa> {
    match token.to_ascii_uppercase().as_str() {
        // IRM (D0..D6)
        "AND" => Some(InstruccionIsa::Irm(OperacionIrm::And)),
        "ADD" => Some(InstruccionIsa::Irm(OperacionIrm::Add)),
        "LDA" => Some(InstruccionIsa::Irm(OperacionIrm::Lda)),
        "STA" => Some(InstruccionIsa::Irm(OperacionIrm::Sta)),
        "BUN" => Some(InstruccionIsa::Irm(OperacionIrm::Bun)),
        "BSA" => Some(InstruccionIsa::Irm(OperacionIrm::Bsa)),
        "ISZ" => Some(InstruccionIsa::Irm(OperacionIrm::Isz)),

        // IRR (D7 = 1, I = 0)
        "CLA" => Some(InstruccionIsa::Fija(0x7800)),
        "CLE" => Some(InstruccionIsa::Fija(0x7400)),
        "CMA" => Some(InstruccionIsa::Fija(0x7200)),
        "CME" => Some(InstruccionIsa::Fija(0x7100)),
        "CIR" => Some(InstruccionIsa::Fija(0x7080)),
        "CIL" => Some(InstruccionIsa::Fija(0x7040)),
        "INC" => Some(InstruccionIsa::Fija(0x7020)),
        "SPA" => Some(InstruccionIsa::Fija(0x7010)),
        "SNA" => Some(InstruccionIsa::Fija(0x7008)),
        "SZA" => Some(InstruccionIsa::Fija(0x7004)),
        "SZE" => Some(InstruccionIsa::Fija(0x7002)),
        "HLT" => Some(InstruccionIsa::Fija(0x7001)),

        // IES (D7 = 1, I = 1, B11..B6)
        "INP" => Some(InstruccionIsa::Fija(0xF800)),
        "OUT" => Some(InstruccionIsa::Fija(0xF400)),
        "SKI" => Some(InstruccionIsa::Fija(0xF200)),
        "SKO" => Some(InstruccionIsa::Fija(0xF100)),
        "ION" => Some(InstruccionIsa::Fija(0xF080)),
        "IOF" => Some(InstruccionIsa::Fija(0xF040)),

        // Extensión de Pila (D7 = 1, I = 1, B3..B0)
        "PSH" => Some(InstruccionIsa::Fija(0xF008)),
        "POP" => Some(InstruccionIsa::Fija(0xF004)),
        "RET" => Some(InstruccionIsa::Fija(0xF002)),
        "BSS" => Some(InstruccionIsa::Bss),

        _ => None,
    }
}

/// Clasifica una directiva del ensamblador de forma insensible a mayúsculas/minúsculas.
pub fn clasificar_directiva(token: &str) -> Option<Directiva> {
    match token.to_ascii_uppercase().as_str() {
        "ORG" => Some(Directiva::Org),
        "INI" => Some(Directiva::Ini),
        "DEC" => Some(Directiva::Dec),
        "HEX" => Some(Directiva::Hex),
        "END" => Some(Directiva::End),
        _ => None,
    }
}

/// Codifica `BSS Dir` en sus dos palabras consecutivas de 16 bits: `[0xF001, Dir]`.
pub const fn codificar_bss(direccion: u16) -> [u16; 2] {
    [OPCODE_BSS, direccion & MASCARA_DIRECCION]
}

/// Convierte un token al estándar de capitalización configurado por el IDE.
pub fn normalizar_caso(texto: &str, estandar: EstandarCaso) -> String {
    match estandar {
        EstandarCaso::Mayusculas => texto.to_ascii_uppercase(),
        EstandarCaso::Minusculas => texto.to_ascii_lowercase(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn codifica_todas_las_irm_directo_e_indirecto() {
        let casos = [
            ("AND", 0x0123, 0x8123),
            ("add", 0x1123, 0x9123),
            ("Lda", 0x2123, 0xA123),
            ("STA", 0x3123, 0xB123),
            ("bun", 0x4123, 0xC123),
            ("BSA", 0x5123, 0xD123),
            ("isz", 0x6123, 0xE123),
        ];

        for (mnem, esperado_dir, esperado_ind) in casos {
            let inst = clasificar_mnemonico(mnem).expect("IRM válida");
            assert_eq!(inst.longitud_palabras(), 1);
            assert!(inst.requiere_operando());
            assert!(inst.acepta_indirecto());

            let InstruccionIsa::Irm(op) = inst else {
                panic!("Se esperaba IRM para {mnem}");
            };
            assert_eq!(op.codificar(0x123, false), esperado_dir);
            assert_eq!(op.codificar(0x123, true), esperado_ind);
            // Verifica enmascarado a 12 bits si entra un valor mayor a 0x0FFF
            assert_eq!(op.codificar(0xF123, false), esperado_dir);
        }
    }

    #[test]
    fn codifica_todas_las_irr_ies_y_pila_de_una_palabra() {
        let casos = [
            ("CLA", 0x7800),
            ("cle", 0x7400),
            ("CMA", 0x7200),
            ("CME", 0x7100),
            ("CIR", 0x7080),
            ("CIL", 0x7040),
            ("inc", 0x7020),
            ("SPA", 0x7010),
            ("SNA", 0x7008),
            ("SZA", 0x7004),
            ("SZE", 0x7002),
            ("hlt", 0x7001),
            ("INP", 0xF800),
            ("OUT", 0xF400),
            ("SKI", 0xF200),
            ("SKO", 0xF100),
            ("ion", 0xF080),
            ("IOF", 0xF040),
            ("psh", 0xF008),
            ("POP", 0xF004),
            ("ret", 0xF002),
        ];

        for (mnem, codigo) in casos {
            let inst = clasificar_mnemonico(mnem).expect("Instrucción fija válida");
            assert_eq!(inst, InstruccionIsa::Fija(codigo));
            assert_eq!(inst.longitud_palabras(), 1);
            assert!(!inst.requiere_operando());
            assert!(!inst.acepta_indirecto());
        }
    }

    #[test]
    fn codifica_bss_en_dos_palabras() {
        let inst = clasificar_mnemonico("bss").expect("BSS válida");
        assert_eq!(inst, InstruccionIsa::Bss);
        assert_eq!(inst.longitud_palabras(), 2);
        assert!(inst.requiere_operando());
        assert!(!inst.acepta_indirecto());
        assert_eq!(codificar_bss(0x0300), [0xF001, 0x0300]);
        assert_eq!(codificar_bss(0xF300), [0xF001, 0x0300]);
    }

    #[test]
    fn rechaza_mnemonico_desconocido_y_clasifica_directivas() {
        assert_eq!(clasificar_mnemonico("NOP"), None);
        assert_eq!(clasificar_mnemonico("ORG"), None);

        assert_eq!(clasificar_directiva("org"), Some(Directiva::Org));
        assert_eq!(clasificar_directiva("INI"), Some(Directiva::Ini));
        assert_eq!(clasificar_directiva("Dec"), Some(Directiva::Dec));
        assert_eq!(clasificar_directiva("hex"), Some(Directiva::Hex));
        assert_eq!(clasificar_directiva("END"), Some(Directiva::End));
        assert_eq!(clasificar_directiva("LDA"), None);
    }

    #[test]
    fn normaliza_capitalizacion_segun_estandar() {
        assert_eq!(normalizar_caso("lda", EstandarCaso::Mayusculas), "LDA");
        assert_eq!(normalizar_caso("ORG", EstandarCaso::Minusculas), "org");
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 23:41:00 -05:00
