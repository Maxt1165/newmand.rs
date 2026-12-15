use crate::error::ErrorAsm;
use crate::types::separar_comentario;

/// Representación léxica de una línea fuente en ensamblador simbólico.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LineaLexica<'a> {
    pub numero: usize,
    pub original: &'a str,
    pub etiqueta: Option<&'a str>,
    pub operacion: Option<&'a str>,
    pub operando: Option<&'a str>,
    pub indirecto: bool,
    pub comentario: Option<&'a str>,
}

impl<'a> LineaLexica<'a> {
    /// Indica si la línea no contiene etiqueta ni instrucción/directiva.
    pub const fn esta_vacia(&self) -> bool {
        self.etiqueta.is_none() && self.operacion.is_none()
    }
}

/// Tokeniza un código fuente ensamblador línea por línea.
///
/// Sintaxis por línea: `[etiqueta,] [operacion [operando] [I]] [/ comentario]`
pub fn tokenizar(fuente: &str) -> Result<Vec<LineaLexica<'_>>, ErrorAsm> {
    let mut resultado = Vec::new();

    for (idx, linea_raw) in fuente.lines().enumerate() {
        let numero = idx + 1;
        let (parte_codigo, comentario) = separar_comentario(linea_raw);
        let codigo = parte_codigo.trim();

        if codigo.is_empty() {
            resultado.push(LineaLexica {
                numero,
                original: linea_raw,
                etiqueta: None,
                operacion: None,
                operando: None,
                indirecto: false,
                comentario,
            });
            continue;
        }

        let (etiqueta, resto) = if let Some((etq_raw, despues_coma)) = codigo.split_once(',') {
            let etq = etq_raw.trim();
            if etq.is_empty() || etq.contains(char::is_whitespace) {
                return Err(ErrorAsm::InstruccionNoReconocida {
                    linea: numero,
                    token: format!("{etq_raw},"),
                });
            }
            (Some(etq), despues_coma.trim())
        } else {
            (None, codigo)
        };

        let mut tokens = resto.split_whitespace();
        let operacion = tokens.next();
        let operando = tokens.next();
        let tercero = tokens.next();

        if let Some(extra) = tokens.next() {
            return Err(ErrorAsm::InstruccionNoReconocida {
                linea: numero,
                token: extra.to_string(),
            });
        }

        let indirecto = match tercero {
            None => false,
            Some(tok) if tok.eq_ignore_ascii_case("I") => true,
            Some(tok) => {
                return Err(ErrorAsm::InstruccionNoReconocida {
                    linea: numero,
                    token: tok.to_string(),
                });
            }
        };

        resultado.push(LineaLexica {
            numero,
            original: linea_raw,
            etiqueta,
            operacion,
            operando,
            indirecto,
            comentario,
        });
    }

    Ok(resultado)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tokeniza_lineas_estilo_cbmm_con_etiqueta_indirecto_y_comentario() {
        let fuente = "\
/ comentario inicial
ini,\tlda ind i / carga indirecta
\tadd sum
fin,\thlt
";
        let lineas = tokenizar(fuente).unwrap();
        assert_eq!(lineas.len(), 4);
        assert!(lineas[0].esta_vacia());
        assert_eq!(lineas[0].comentario, Some("/ comentario inicial"));

        assert_eq!(lineas[1].etiqueta, Some("ini"));
        assert_eq!(lineas[1].operacion, Some("lda"));
        assert_eq!(lineas[1].operando, Some("ind"));
        assert!(lineas[1].indirecto);
        assert_eq!(lineas[1].comentario, Some("/ carga indirecta"));

        assert_eq!(lineas[2].etiqueta, None);
        assert_eq!(lineas[2].operacion, Some("add"));
        assert_eq!(lineas[2].operando, Some("sum"));
        assert!(!lineas[2].indirecto);

        assert_eq!(lineas[3].etiqueta, Some("fin"));
        assert_eq!(lineas[3].operacion, Some("hlt"));
        assert_eq!(lineas[3].operando, None);
    }

    #[test]
    fn rechaza_tercer_token_distinto_de_i() {
        let err = tokenizar("lda sum x").unwrap_err();
        assert_eq!(
            err,
            ErrorAsm::InstruccionNoReconocida {
                linea: 1,
                token: "x".to_string(),
            }
        );
    }
}

// Responsable: Max | Agente: Antigravity | Modelo: Gemini 4 Neon (Medium) | Fecha: 2026-12-14 23:52:00 -05:00
