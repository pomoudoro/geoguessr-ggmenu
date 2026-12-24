/**
 * Normalização de panoId.
 *
 * Formas medidas na captura de 2026-12-16 (evidence/2026-12-16/analyze.mjs):
 *
 * 1. Canônica — 22 caracteres do alfabeto base64url `[A-Za-z0-9_-]`.
 *    Ocorre em `location-health/loaded` e nas respostas da rota B.
 *    Exemplos reais: 8gzc_5BP-ACBDvCSGoGFkw, YEKVDHlvSTAGY1VFL4SolQ,
 *                    1B5eQeo_WrfGr4lLaZpoug, myc6ix0aHYUxNnSZ-JaUlg.
 *
 * 2. Hex-ASCII — 44 caracteres hex (22 bytes) que decodificam para a forma
 *    canônica. Ocorre em `duel.state.rounds[].panorama.panoId`.
 *    Exemplo: 38677A635F3542502D41434244764353476F47466B77
 *             -> 8gzc_5BP-ACBDvCSGoGFkw.
 *
 * Qualquer outra forma é rejeitada: vazio, URL, espaços, charset ou tamanho
 * fora das faixas acima, hex inválido ou que não decodifica para canônico.
 * O exemplo de 32 hex é ilustrativo e não corresponde a um
 * panoId observado; não é aceito.
 */
const CANONICO = /^[A-Za-z0-9_-]{22}$/;
const HEX_ASCII = /^(?:[0-9a-fA-F]{2}){22}$/;
export const PANO_ID_CANONICO_LEN = 22;
export const PANO_ID_HEX_LEN = 44;
/**
 * Decodifica hex-ASCII byte a byte sem `Buffer` (browser-safe).
 * Bytes >= 0x80 viram chars Latin-1 e são rejeitados por `CANONICO` adiante.
 */
function decodificarHexAscii(hex) {
    let saida = "";
    for (let i = 0; i < hex.length; i += 2) {
        saida += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
    }
    return saida;
}
/**
 * Devolve o panoId canônico (22 chars) ou `null` se a entrada não for uma
 * das duas formas observadas.
 */
export function normalizePanoId(input) {
    if (typeof input !== "string" || input.length === 0)
        return null;
    if (CANONICO.test(input))
        return input;
    if (!HEX_ASCII.test(input))
        return null;
    const decodificado = decodificarHexAscii(input);
    return CANONICO.test(decodificado) ? decodificado : null;
}
