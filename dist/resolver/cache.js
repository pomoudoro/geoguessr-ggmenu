import { FONTES, STATUS_METADATA } from "./contract.js";
export const TTL_PADRAO_HORAS = 24;
export const TTL_MIN_HORAS = 1;
export const TTL_MAX_HORAS = 168;
const MS_POR_HORA = 3_600_000;
const FONTES_VALIDAS = new Set(FONTES);
const STATUS_VALIDOS = new Set(STATUS_METADATA);
export class MemoryStorage {
    #dados = new Map();
    ler(panoId) {
        return this.#dados.get(panoId) ?? null;
    }
    gravar(panoId, bruto) {
        this.#dados.set(panoId, bruto);
    }
    get tamanho() {
        return this.#dados.size;
    }
}
export class CacheResolver {
    ttlHoras;
    #storage;
    constructor(storage, opcoes = {}) {
        this.#storage = storage;
        this.ttlHoras = normalizarTtl(opcoes.ttlHoras ?? TTL_PADRAO_HORAS);
    }
    /**
     * Consulta sem tocar a rede.
     * - `hit`: entrada válida (`expira_em` no futuro).
     * - `expirado`: entrada válida mas vencida (devolvida para fallback offline).
     * - `miss`: ausente.
     * - `corrompida`: JSON/shape inválido ou erro de leitura; nunca lança.
     */
    get(panoId, agora = new Date()) {
        let bruto;
        try {
            bruto = this.#storage.ler(panoId);
        }
        catch {
            return { estado: "corrompida" };
        }
        if (bruto === null)
            return { estado: "miss" };
        let dados;
        try {
            dados = JSON.parse(bruto);
        }
        catch {
            return { estado: "corrompida" };
        }
        const entrada = validarEntrada(dados);
        if (entrada === null)
            return { estado: "corrompida" };
        const expiraMs = Date.parse(entrada.expira_em);
        return expiraMs > agora.getTime()
            ? { estado: "hit", entrada }
            : { estado: "expirado", entrada };
    }
    /** Grava a entrada com `ts = agora` e `expira_em = agora + ttlHoras`. */
    set(panoId, dados, agora = new Date()) {
        validarDados(dados);
        const entrada = {
            lat: dados.lat,
            lng: dados.lng,
            pais: normalizarPais(dados.pais),
            fonte: dados.fonte,
            status: dados.status,
            ts: agora.toISOString(),
            expira_em: new Date(agora.getTime() + this.ttlHoras * MS_POR_HORA).toISOString(),
        };
        this.#storage.gravar(panoId, JSON.stringify(entrada));
        return entrada;
    }
}
function normalizarTtl(horas) {
    if (!Number.isFinite(horas))
        return TTL_PADRAO_HORAS;
    return Math.min(TTL_MAX_HORAS, Math.max(TTL_MIN_HORAS, horas));
}
function validarDados(dados) {
    if (!Number.isFinite(dados.lat) || dados.lat < -90 || dados.lat > 90) {
        throw new RangeError(`lat inválida: ${dados.lat}`);
    }
    if (!Number.isFinite(dados.lng) || dados.lng < -180 || dados.lng > 180) {
        throw new RangeError(`lng inválida: ${dados.lng}`);
    }
    if (!FONTES_VALIDAS.has(dados.fonte)) {
        throw new RangeError(`fonte inválida: ${dados.fonte}`);
    }
    if (!STATUS_VALIDOS.has(dados.status)) {
        throw new RangeError(`status inválido: ${dados.status}`);
    }
}
function normalizarPais(valor) {
    return typeof valor === "string" && /^[A-Z]{2}$/.test(valor) ? valor : null;
}
function validarEntrada(valor) {
    if (typeof valor !== "object" || valor === null || Array.isArray(valor))
        return null;
    const e = valor;
    if (typeof e.lat !== "number" || !Number.isFinite(e.lat) || e.lat < -90 || e.lat > 90)
        return null;
    if (typeof e.lng !== "number" || !Number.isFinite(e.lng) || e.lng < -180 || e.lng > 180)
        return null;
    if (typeof e.fonte !== "string" || !FONTES_VALIDAS.has(e.fonte))
        return null;
    if (typeof e.status !== "string" || !STATUS_VALIDOS.has(e.status))
        return null;
    if (typeof e.ts !== "string" || Number.isNaN(Date.parse(e.ts)))
        return null;
    if (typeof e.expira_em !== "string" || Number.isNaN(Date.parse(e.expira_em)))
        return null;
    return {
        lat: e.lat,
        lng: e.lng,
        // Legado sem `pais` (ou com valor inválido) continua válido, com null.
        pais: normalizarPais(e.pais),
        fonte: e.fonte,
        status: e.status,
        ts: e.ts,
        expira_em: e.expira_em,
    };
}
