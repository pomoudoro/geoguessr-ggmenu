/**
 * Service worker MV3 da extensão.
 *
 * Roda o Resolver keyless (rota B `GetMetadata`, sem API key) fora da página:
 * recebe `{v:1, tipo:"resolve", panoId, reqId}` pelo port `gg-resolve` e
 * responde `{tipo:"resolve-resposta", v:1, reqId, panoId, resposta}`. O cache
 * TTL 24 h fica em memória + `chrome.storage.local` (hidratado na primeira
 * mensagem). Sem segredo/API key no SW, no bundle ou no storage.
 */
import { CacheResolver } from "../../resolver/cache.js";
import { Resolver } from "../../resolver/resolver.js";
export const VERSAO_SW = "gg-ext-1.2.0";
const NOME_PORT = "gg-resolve";
const CHAVE_CACHE = "gg_cache_v1";
const MAX_EVENTOS = 200;
/** CacheStorage síncrono em memória, hidratado/espelhado em `chrome.storage.local`. */
class CacheSw {
    #mapa = new Map();
    #pronto;
    #persistindo = false;
    #pendente = false;
    constructor() {
        this.#pronto = this.#hidratar();
    }
    pronto() {
        return this.#pronto;
    }
    get tamanho() {
        return this.#mapa.size;
    }
    ler(panoId) {
        return this.#mapa.get(panoId) ?? null;
    }
    gravar(panoId, bruto) {
        this.#mapa.set(panoId, bruto);
        this.#agendarPersistencia();
    }
    async #hidratar() {
        try {
            const bruto = await chrome.storage.local.get(CHAVE_CACHE);
            const dados = bruto[CHAVE_CACHE];
            if (dados !== null && typeof dados === "object" && !Array.isArray(dados)) {
                for (const [panoId, valor] of Object.entries(dados)) {
                    if (typeof valor === "string")
                        this.#mapa.set(panoId, valor);
                }
            }
        }
        catch {
            // storage indisponível: segue só com memória
        }
    }
    #agendarPersistencia() {
        if (this.#persistindo) {
            this.#pendente = true;
            return;
        }
        this.#persistindo = true;
        try {
            const copia = Object.fromEntries(this.#mapa);
            const p = chrome.storage.local.set({ [CHAVE_CACHE]: copia });
            void p.then(() => this.#fimPersistencia(), () => this.#fimPersistencia());
        }
        catch {
            this.#persistindo = false;
        }
    }
    #fimPersistencia() {
        this.#persistindo = false;
        if (this.#pendente) {
            this.#pendente = false;
            this.#agendarPersistencia();
        }
    }
}
const cache = new CacheSw();
const eventos = [];
const estadoSw = {
    versao: VERSAO_SW,
    iniciadoEm: new Date().toISOString(),
    eventos,
    get cacheTamanho() {
        return cache.tamanho;
    },
};
let resolver = null;
globalThis.__GG_SW__ = estadoSw;
function mensagemErro(erro) {
    const texto = erro instanceof Error ? erro.message : String(erro);
    return texto.slice(0, 200);
}
function registrar(evento) {
    eventos.push(evento);
    if (eventos.length > MAX_EVENTOS)
        eventos.splice(0, eventos.length - MAX_EVENTOS);
    try {
        console.log("[gg-sw]", JSON.stringify(evento));
    }
    catch {
        // console indisponível
    }
}
function registrarLogResolver(linha) {
    const ev = {
        ts: typeof linha.ts === "string" ? linha.ts : new Date().toISOString(),
        origem: "resolver-log",
        reqId: null,
        panoId: typeof linha.panoId === "string" ? linha.panoId : null,
        ok: true,
    };
    if (typeof linha.lat === "number")
        ev.lat = linha.lat;
    if (typeof linha.lng === "number")
        ev.lng = linha.lng;
    if (typeof linha.pais === "string" || linha.pais === null)
        ev.pais = linha.pais;
    if (typeof linha.fonte === "string")
        ev.fonte = linha.fonte;
    if (typeof linha.cache === "string")
        ev.cache = linha.cache;
    if (typeof linha.confianca === "number")
        ev.confianca = linha.confianca;
    if (typeof linha.latencia_ms === "number")
        ev.latencia_ms = linha.latencia_ms;
    registrar(ev);
}
function obterResolver() {
    if (resolver === null) {
        resolver = new Resolver({
            cache: new CacheResolver(cache),
            log: registrarLogResolver,
        });
    }
    return resolver;
}
function eventoResposta(req, resposta) {
    const ev = {
        ts: new Date().toISOString(),
        origem: "resolve",
        reqId: resposta.reqId,
        panoId: req.panoId,
        ok: resposta.ok,
        latencia_ms: resposta.latencia_ms,
    };
    if (resposta.ok) {
        ev.lat = resposta.lat;
        ev.lng = resposta.lng;
        ev.pais = resposta.pais;
        ev.fonte = resposta.fonte;
        ev.cache = resposta.cache;
        ev.confianca = resposta.confianca;
    }
    else {
        ev.erro = resposta.erro;
    }
    return ev;
}
async function tratarMensagem(port, bruto) {
    try {
        if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto))
            return;
        const msg = bruto;
        if (msg.tipo === "diag") {
            try {
                port.postMessage({
                    tipo: "diag-resposta",
                    v: 1,
                    versao: VERSAO_SW,
                    eventos: eventos.slice(-80),
                    cacheTamanho: cache.tamanho,
                });
            }
            catch {
                // port fechado
            }
            return;
        }
        if (msg.tipo !== "resolve")
            return;
        await cache.pronto();
        const panoId = typeof msg.panoId === "string" ? msg.panoId : "";
        const reqId = typeof msg.reqId === "number" && Number.isFinite(msg.reqId) ? Math.trunc(msg.reqId) : 0;
        const req = { v: 1, tipo: "resolve", panoId, reqId };
        let resposta;
        try {
            resposta = await obterResolver().resolver(req);
        }
        catch (erro) {
            resposta = { v: 1, reqId, ok: false, erro: "TIMEOUT", latencia_ms: 0 };
            registrar({
                ts: new Date().toISOString(),
                origem: "erro",
                reqId,
                panoId,
                ok: false,
                erro: mensagemErro(erro),
            });
        }
        registrar(eventoResposta(req, resposta));
        try {
            port.postMessage({ tipo: "resolve-resposta", v: 1, reqId, panoId, resposta });
        }
        catch {
            // port fechado durante a resolução; o bridge reconecta e reenvia
        }
    }
    catch (erro) {
        registrar({
            ts: new Date().toISOString(),
            origem: "erro",
            reqId: null,
            panoId: null,
            ok: false,
            erro: mensagemErro(erro),
        });
    }
}
chrome.runtime.onConnect.addListener((port) => {
    try {
        if (!port || port.name !== NOME_PORT)
            return;
        registrar({
            ts: new Date().toISOString(),
            origem: "port-connect",
            reqId: null,
            panoId: null,
            ok: true,
        });
        try {
            port.postMessage({ tipo: "sw-pronto", v: 1, versao: VERSAO_SW });
        }
        catch {
            // port já fechado
        }
        port.onMessage.addListener((msg) => {
            void tratarMensagem(port, msg);
        });
        port.onDisconnect.addListener(() => {
            registrar({
                ts: new Date().toISOString(),
                origem: "port-disconnect",
                reqId: null,
                panoId: null,
                ok: true,
            });
        });
    }
    catch (erro) {
        registrar({
            ts: new Date().toISOString(),
            origem: "erro",
            reqId: null,
            panoId: null,
            ok: false,
            erro: mensagemErro(erro),
        });
    }
});
