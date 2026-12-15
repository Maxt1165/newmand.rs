/// Determina si el contenido corresponde a un archivo `.asm` encapsulado en formato RTF de CBMM.
pub fn es_rtf_cbmm(contenido: &str) -> bool {
    contenido
        .trim_start_matches('\u{feff}')
        .trim_start()
        .starts_with("{\\rtf")
}

/// Convierte un byte en codificación Windows-1252 (CP1252) a su carácter Unicode correspondiente.
fn decodificar_cp1252(byte: u8) -> char {
    const TABLA_80_9F: [char; 32] = [
        '\u{20AC}', '\u{0081}', '\u{201A}', '\u{0192}', '\u{201E}', '\u{2026}', '\u{2020}',
        '\u{2021}', '\u{02C6}', '\u{2030}', '\u{0160}', '\u{2039}', '\u{0152}', '\u{008D}',
        '\u{017D}', '\u{008F}', '\u{0090}', '\u{2018}', '\u{2019}', '\u{201C}', '\u{201D}',
        '\u{2022}', '\u{2013}', '\u{2014}', '\u{02DC}', '\u{2122}', '\u{0161}', '\u{203A}',
        '\u{0153}', '\u{009D}', '\u{017E}', '\u{0178}',
    ];

    match byte {
        0x80..=0x9F => TABLA_80_9F[(byte - 0x80) as usize],
        _ => byte as char,
    }
}

fn es_grupo_ignorable(bytes: &[u8], inicio_despues_llave: usize) -> bool {
    let mut i = inicio_despues_llave;
    while i < bytes.len() && matches!(bytes[i], b' ' | b'\r' | b'\n' | b'\t') {
        i += 1;
    }
    if i >= bytes.len() || bytes[i] != b'\\' {
        return false;
    }
    let resto = &bytes[i + 1..];
    resto.starts_with(b"*")
        || resto.starts_with(b"fonttbl")
        || resto.starts_with(b"colortbl")
        || resto.starts_with(b"stylesheet")
        || resto.starts_with(b"info")
        || resto.starts_with(b"pict")
}

/// Limpia un archivo `.asm` proveniente de CBMM (Visual Basic `RichTextBox` en formato RTF)
/// convirtiéndolo en texto plano ensamblador UTF-8 listo para el IDE y `crates/asm`.
///
/// Si el texto de entrada ya es texto plano (no inicia con `{\rtf`), únicamente normaliza
/// los saltos de línea a `\n` y elimina un posible BOM inicial.
pub fn importar_rtf_cbmm(contenido: &str) -> String {
    let sin_bom = contenido.trim_start_matches('\u{feff}');
    if !es_rtf_cbmm(sin_bom) {
        return sin_bom.replace("\r\n", "\n").replace('\r', "\n");
    }

    let bytes = sin_bom.as_bytes();
    let mut salida = String::with_capacity(bytes.len());
    let mut i = 0;
    let mut profundidad: usize = 0;
    let mut profundidad_ignorada: Option<usize> = None;

    while i < bytes.len() {
        let b = bytes[i];
        match b {
            b'{' => {
                profundidad += 1;
                if profundidad_ignorada.is_none() && es_grupo_ignorable(bytes, i + 1) {
                    profundidad_ignorada = Some(profundidad);
                }
                i += 1;
            }
            b'}' => {
                if profundidad_ignorada == Some(profundidad) {
                    profundidad_ignorada = None;
                }
                profundidad = profundidad.saturating_sub(1);
                i += 1;
            }
            b'\r' | b'\n' => {
                // En RTF los saltos de línea crudos son formato del contenedor; las líneas reales usan \par.
                i += 1;
            }
            b'\\' => {
                i += 1;
                if i >= bytes.len() {
                    break;
                }
                let next = bytes[i];
                if profundidad_ignorada.is_some() {
                    if next == b'\'' && i + 2 < bytes.len() {
                        i += 3;
                    } else if next.is_ascii_alphabetic() {
                        while i < bytes.len() && bytes[i].is_ascii_alphabetic() {
                            i += 1;
                        }
                        if i < bytes.len() && bytes[i] == b'-' {
                            i += 1;
                        }
                        while i < bytes.len() && bytes[i].is_ascii_digit() {
                            i += 1;
                        }
                        if i < bytes.len() && bytes[i] == b' ' {
                            i += 1;
                        }
                    } else {
                        i += 1;
                    }
                    continue;
                }

                match next {
                    b'\\' | b'{' | b'}' => {
                        salida.push(next as char);
                        i += 1;
                    }
                    b'\'' => {
                        if i + 2 < bytes.len() {
                            if let Ok(hex_str) = std::str::from_utf8(&bytes[i + 1..i + 3]) {
                                if let Ok(val) = u8::from_str_radix(hex_str, 16) {
                                    salida.push(decodificar_cp1252(val));
                                }
                            }
                            i += 3;
                        } else {
                            i += 1;
                        }
                    }
                    b'~' => {
                        salida.push(' ');
                        i += 1;
                    }
                    b'\r' | b'\n' => {
                        salida.push('\n');
                        i += 1;
                    }
                    c if c.is_ascii_alphabetic() => {
                        let inicio_cmd = i;
                        while i < bytes.len() && bytes[i].is_ascii_alphabetic() {
                            i += 1;
                        }
                        let cmd = std::str::from_utf8(&bytes[inicio_cmd..i]).unwrap_or("");

                        // Parámetro numérico opcional (con signo)
                        let inicio_num = i;
                        if i < bytes.len() && bytes[i] == b'-' {
                            i += 1;
                        }
                        while i < bytes.len() && bytes[i].is_ascii_digit() {
                            i += 1;
                        }
                        let param_str = std::str::from_utf8(&bytes[inicio_num..i]).unwrap_or("");

                        // Espacio delimitador opcional tras una palabra de control RTF
                        if i < bytes.len() && bytes[i] == b' ' {
                            i += 1;
                        }

                        match cmd {
                            "tab" => salida.push('\t'),
                            "par" | "line" => salida.push('\n'),
                            "u" => {
                                if let Ok(code) = param_str.parse::<i32>() {
                                    let cp = if code < 0 { (code + 65536) as u32 } else { code as u32 };
                                    if let Some(ch) = char::from_u32(cp) {
                                        salida.push(ch);
                                    }
                                    // Saltar carácter de respaldo tras \uN (p. ej. '?')
                                    if i < bytes.len() && bytes[i] != b'\\' && bytes[i] != b'{' && bytes[i] != b'}' {
                                        i += 1;
                                    }
                                }
                            }
                            _ => {}
                        }
                    }
                    _ => {
                        i += 1;
                    }
                }
            }
            _ => {
                if profundidad_ignorada.is_none() {
                    salida.push(decodificar_cp1252(b));
                }
                i += 1;
            }
        }
    }

    // Eliminar espacios/saltos sobrantes únicamente al final del archivo, preservando tabs al inicio de línea.
    salida.trim_end_matches(['\n', '\r', ' ']).to_string()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{ensamblar, ConfigEnsamblador};

    #[test]
    fn detecta_rtf_y_deja_intacto_texto_plano() {
        let plano = "/ comentario\r\nini,\tlda a\r\n\thlt\r\na,\tdec 5\r\n";
        assert!(!es_rtf_cbmm(plano));
        assert_eq!(
            importar_rtf_cbmm(plano),
            "/ comentario\nini,\tlda a\n\thlt\na,\tdec 5\n"
        );
    }

    #[test]
    fn importa_archivo_rtf_cbmm_arreglos_y_lo_ensambla_sin_errores() {
        let rtf = "{\\rtf1\\ansi\\ansicpg1252\\deff0\\nouicompat\\deflang3082{\\fonttbl{\\f0\\fnil\\fcharset0 Microsoft Sans Serif;}}\r\n\
{\\*\\generator Riched20 10.0.19041}\\viewkind4\\uc1 \r\n\
\\pard\\f0\\fs17 / determina la suma de los elementos de un arreglo\\par\r\n\
ini,\\tab lda ind i\\par\r\n\
\\tab add sum\\par\r\n\
\\tab sta sum\\par\r\n\
\\tab hlt\\par\r\n\
ind,\\tab hex 10\\tab / direcci\\'f3n de v00\\par\r\n\
sum,\\tab dec 0\\par\r\n\
\\tab org 10\\par\r\n\
v00,\\tab dec 12\\par\r\n\
}\r\n ";

        assert!(es_rtf_cbmm(rtf));
        let limpio = importar_rtf_cbmm(rtf);
        assert!(limpio.contains("/ dirección de v00"));
        assert!(limpio.contains("ini,\tlda ind i"));
        assert!(limpio.contains("\torg 10"));
        assert!(!limpio.contains("\\rtf1"));
        assert!(!limpio.contains("\\tab"));
        assert!(!limpio.contains("\\par"));

        let compilado = ensamblar(&limpio, &ConfigEnsamblador::default()).unwrap();
        assert_eq!(compilado.pc_inicial, 0x000);
        let ram = compilado.a_ram();
        assert_eq!(ram[0x000], 0xA004); // lda ind i (ind = 0x004)
        assert_eq!(ram[0x001], 0x1005); // add sum (sum = 0x005)
        assert_eq!(ram[0x002], 0x3005); // sta sum
        assert_eq!(ram[0x003], 0x7001); // hlt
        assert_eq!(ram[0x004], 0x0010); // hex 10
        assert_eq!(ram[0x005], 0x0000); // dec 0
        assert_eq!(ram[0x010], 12); // dec 12
    }

    #[test]
    fn importa_rtf_con_multiples_fuentes_como_resta() {
        let rtf = "{\\rtf1\\ansi\\ansicpg1252\\deff0\\nouicompat\\deflang3082{\\fonttbl{\\f0\\fnil\\fcharset0 MS Sans Serif;}{\\f1\\fnil\\fcharset0 Microsoft Sans Serif;}}\r\n\
{\\*\\generator Riched20 10.0.19041}\\viewkind4\\uc1 \r\n\
\\pard\\f0\\fs17 /c = a - b\\par\r\n\
\\tab org 20\\par\r\n\
ini,\\tab lda b\\par\r\n\
\\tab hlt\\par\r\n\
b,\\tab dec 9\\f1\\fs17\\par\r\n\
}";

        let limpio = importar_rtf_cbmm(rtf);
        let compilado = ensamblar(&limpio, &ConfigEnsamblador::default()).unwrap();
        assert_eq!(compilado.pc_inicial, 0x020);
        assert_eq!(compilado.a_ram()[0x020], 0x2022);
        assert_eq!(compilado.a_ram()[0x021], 0x7001);
        assert_eq!(compilado.a_ram()[0x022], 9);
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-15 17:06:00 -05:00
