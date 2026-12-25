/**
 * Contrato compartilhado dos hooks de main world (host CDP + extensao).
 *
 * Puro e browser-safe: sem `node:*`, sem DOM/rede. Os tipos daqui atravessam
 * a fronteira pagina -> host pelo binding `Runtime.addBinding` (JSON) e pelo
 * canal `gg-ext-v1` da extensao.
 */
export const HOOKS_VERSAO = 1;
export const HOOKS_MARCA = "__GG_HOOKS__";
export const HOOKS_CONFIG_GLOBAL = "__GG_HOOKS_CONFIG__";
/**
 * Teto de caracteres de `dados` em eventos `ws`/`api`. Mantem o payload JSON
 * do binding bem abaixo de `MAX_PAYLOAD_HOOK_CHARS` mesmo com escapes.
 */
export const MAX_DADOS_EVENTO = 180_000;
const MAX_FRAME_PADRAO = 262_144;
const MAX_TEXTO_PADRAO = 700_000;
function booleano(v, padrao) {
    return typeof v === "boolean" ? v : padrao;
}
function inteiroLimite(v, padrao, minimo, maximo) {
    if (typeof v !== "number" || !Number.isFinite(v))
        return padrao;
    const n = Math.trunc(v);
    if (n < minimo || n > maximo)
        return padrao;
    return n;
}
export function normalizarConfigHooks(parcial) {
    const p = parcial !== null && typeof parcial === "object" ? parcial : {};
    return {
        ws: booleano(p.ws, true),
        fetch: booleano(p.fetch, true),
        maps: booleano(p.maps, true),
        wsSend: booleano(p.wsSend, true),
        clones: booleano(p.clones, true),
        maxFrameChars: inteiroLimite(p.maxFrameChars, MAX_FRAME_PADRAO, 4_096, 2_000_000),
        maxTexto: inteiroLimite(p.maxTexto, MAX_TEXTO_PADRAO, 4_096, 2_000_000),
    };
}
export function copiarConfigHooks(cfg) {
    return {
        ws: cfg.ws,
        fetch: cfg.fetch,
        maps: cfg.maps,
        wsSend: cfg.wsSend,
        clones: cfg.clones,
        maxFrameChars: cfg.maxFrameChars,
        maxTexto: cfg.maxTexto,
    };
}
