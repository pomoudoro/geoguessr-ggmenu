/**
 * Hook de main world da extensão (content script `world:"MAIN"`,
 * `run_at:"document_start"`).
 *
 * Observa sem interferir:
 *  - WebSocket: frames com `panoId` (hex-44/canônico; `DuelStarted`,
 *    `DuelNewRound`, etc.) + metadados de rodada;
 *  - fetch/XHR: corpo de `location-health/loaded` (`{panoId,...}`) e resposta.
 *
 * Cada panoId detectado é anunciado ao isolated world por `window.postMessage`
 * no canal `gg-ext-v1` (`{__ggExt:"gg-ext-v1", tipo:"pano", eventos:[...]}`).
 * O bridge responde `tipo:"hello"` e o hook reenvia os últimos eventos (replay)
 * para cobrir a janela entre `document_start` e `document_end`.
 *
 * Tudo em try/catch: nunca lança nem altera o retorno/ordem das APIs do jogo.
 * Sem API key, sem eval, sem rede.
 */
import { extrairMetaDaRodada, extrairPanoIdDeLocationHealth, extrairPanoIdDeUrl, extrairPanoIdsDeFrameWS, extrairPanoIdsDeTexto, normalizarPanoIdFlexivel, } from "../node-cdp/parse.js";
const CANAL = "gg-ext-v1";
const MARCA = "__ggExt";
const MAX_RECENTES = 16;
const MAX_FRAME_CHARS = 262_144;
const recentes = [];
const vistos = new Set();
function metaLimpa(meta) {
    const saida = {};
    if (typeof meta.rodada === "number" && Number.isFinite(meta.rodada))
        saida.rodada = Math.trunc(meta.rodada);
    if (typeof meta.total === "number" && Number.isFinite(meta.total))
        saida.total = Math.trunc(meta.total);
    if (typeof meta.modo === "string" && meta.modo !== "")
        saida.modo = meta.modo;
    return saida;
}
function postar(dados) {
    try {
        window.postMessage({ [MARCA]: CANAL, ...dados }, "*");
    }
    catch {
        // janela indisponível
    }
}
function anunciar(candidatos) {
    const novos = [];
    for (const ev of candidatos) {
        if (typeof ev.panoId !== "string" || ev.panoId === "")
            continue;
        const chave = `${ev.panoId}|${ev.origem}|${ev.rodada ?? ""}|${ev.total ?? ""}|${ev.modo ?? ""}`;
        if (vistos.has(chave))
            continue;
        vistos.add(chave);
        if (vistos.size > 256) {
            for (const k of vistos) {
                if (vistos.size <= 128)
                    break;
                vistos.delete(k);
            }
        }
        recentes.push(ev);
        if (recentes.length > MAX_RECENTES)
            recentes.shift();
        novos.push(ev);
    }
    if (novos.length > 0)
        postar({ tipo: "pano", eventos: novos });
}
function extrairPanoDeCorpo(texto) {
    try {
        const porJson = extrairPanoIdDeLocationHealth(texto);
        if (porJson !== null)
            return porJson;
    }
    catch {
        // corpo atípico
    }
    try {
        const params = new URLSearchParams(texto);
        const bruto = params.get("panoId");
        if (bruto !== null)
            return normalizarPanoIdFlexivel(bruto);
    }
    catch {
        // não é form-urlencoded
    }
    return null;
}
function textoDeCorpo(corpo) {
    if (typeof corpo === "string")
        return corpo;
    if (corpo === null || corpo === undefined)
        return null;
    try {
        if (typeof URLSearchParams !== "undefined" && corpo instanceof URLSearchParams)
            return corpo.toString();
    }
    catch {
        // ignora
    }
    return null;
}
function processarCorpoHealth(url, corpo, origem) {
    try {
        if (typeof url !== "string" || !/location-health\/loaded/i.test(url))
            return;
        const texto = textoDeCorpo(corpo);
        if (texto === null || texto === "")
            return;
        const panoId = extrairPanoDeCorpo(texto);
        if (panoId !== null)
            anunciar([{ panoId, origem }]);
    }
    catch {
        // nunca propaga para a página
    }
}
// --- Adapters para clones open-source (OpenGuessr, WorldGuessr, FreeGuessr, Geotastic) ---
// O jogo original (geoguessr.com) mantém exatamente os hooks acima; o modo
// clone ativa extração genérica de panoId por URL/JSON/DOM/recursos (sem rede,
// sem API key, sem copiar segredos de URL).
const CLONE_HOSTS = [
    /(^|\.)openguessr\.com$/i,
    /(^|\.)worldguessr\.com$/i,
    /(^|\.)freeguessr\.com$/i,
    /(^|\.)guesswhereyouare\.(?:com|info)$/i,
    /(^|\.)geotastic\.net$/i,
];
const REGEX_URL_API_JOGO = /(?:\/api\/|\/game|\/round|\/location|\/panorama|\/streetview|\/pano|\/duel|\/match|\/challenge|\/daily|\/multiplayer|getPanorama)/i;
function ehClone() {
    try {
        const host = location.hostname;
        return CLONE_HOSTS.some((re) => re.test(host));
    }
    catch {
        return false;
    }
}
function urlCandidataPano(url) {
    return typeof url === "string" && url.length > 8 && url.length <= 2048 && /panoid|pano_id|panorama|[?&]p=/i.test(url);
}
function observarUrlPano(url, origem) {
    try {
        if (!urlCandidataPano(url))
            return;
        const panoId = extrairPanoIdDeUrl(url);
        if (panoId !== null)
            anunciar([{ panoId, origem }]);
    }
    catch {
        // URL atípica
    }
}
function observarCorpoGenerico(url, texto, origem) {
    try {
        if (!ehClone())
            return;
        if (typeof url !== "string" || !REGEX_URL_API_JOGO.test(url))
            return;
        if (typeof texto !== "string" || texto === "" || texto.length > 700_000)
            return;
        const ids = extrairPanoIdsDeTexto(texto, 2);
        if (ids.length === 0)
            return;
        const eventos = [];
        for (const panoId of ids)
            eventos.push({ panoId, origem });
        anunciar(eventos);
    }
    catch {
        // corpo atípico
    }
}
let ultimoRecursoIdx = 0;
function observarElementoPano(el, origem) {
    try {
        if (el === null || el.nodeType !== 1)
            return;
        const tag = el.tagName;
        if (tag !== "IFRAME" && tag !== "IMG" && tag !== "EMBED" && tag !== "SOURCE" && tag !== "OBJECT")
            return;
        const bruto = tag === "OBJECT" ? el.getAttribute("data") : el.getAttribute("src");
        if (typeof bruto === "string" && bruto !== "")
            observarUrlPano(bruto, origem);
    }
    catch {
        // elemento sem src acessível
    }
}
function varrerRecursos(origem) {
    try {
        if (typeof performance === "undefined" || typeof performance.getEntriesByType !== "function")
            return;
        const entradas = performance.getEntriesByType("resource");
        const total = entradas.length;
        if (total < ultimoRecursoIdx)
            ultimoRecursoIdx = 0;
        const inicio = Math.max(ultimoRecursoIdx, total - 400);
        for (let i = inicio; i < total; i++) {
            const nome = entradas[i]?.name;
            if (typeof nome !== "string" || nome === "")
                continue;
            if (!/panoid|streetviewpixels|panorama|[?&]p=/i.test(nome))
                continue;
            const panoId = extrairPanoIdDeUrl(nome);
            if (panoId !== null)
                anunciar([{ panoId, origem }]);
        }
        ultimoRecursoIdx = total;
    }
    catch {
        // performance indisponível
    }
}
function varrerPagina() {
    try {
        if (!ehClone())
            return;
        try {
            observarUrlPano(location.href, "url");
        }
        catch {
            // location inacessível
        }
        varrerRecursos("resource");
        const candidatos = document.querySelectorAll("iframe[src],img[src],embed[src],object[data]");
        const lim = Math.min(candidatos.length, 120);
        for (let i = 0; i < lim; i++) {
            const el = candidatos[i];
            if (el !== undefined)
                observarElementoPano(el, "dom");
        }
    }
    catch {
        // DOM ainda não pronto
    }
}
function instalarObservadorDom() {
    try {
        if (typeof MutationObserver !== "function")
            return;
        const iniciar = () => {
            try {
                const raiz = document.documentElement;
                if (raiz === null)
                    return;
                const obs = new MutationObserver((mutacoes) => {
                    try {
                        for (const m of mutacoes) {
                            if (m.type === "attributes") {
                                observarElementoPano(m.target, "dom");
                            }
                            else if (m.type === "childList") {
                                for (const no of m.addedNodes) {
                                    if (no.nodeType !== 1)
                                        continue;
                                    const el = no;
                                    observarElementoPano(el, "dom");
                                    let filhos = null;
                                    try {
                                        filhos = el.querySelectorAll("iframe[src],img[src],embed[src],object[data]");
                                    }
                                    catch {
                                        filhos = null;
                                    }
                                    if (filhos === null)
                                        continue;
                                    const lim = Math.min(filhos.length, 40);
                                    for (let i = 0; i < lim; i++) {
                                        const f = filhos[i];
                                        if (f !== undefined)
                                            observarElementoPano(f, "dom");
                                    }
                                }
                            }
                        }
                    }
                    catch {
                        // mutação atípica
                    }
                });
                obs.observe(raiz, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: ["src", "data"],
                });
            }
            catch {
                // observer não instalado
            }
        };
        if (document.documentElement !== null)
            iniciar();
        else
            document.addEventListener("DOMContentLoaded", iniciar, { once: true });
    }
    catch {
        // mantém sem observer
    }
}
function instalarAdaptadoresClones() {
    try {
        if (!ehClone())
            return;
        instalarObservadorDom();
        varrerPagina();
        window.setInterval(varrerPagina, 3000);
    }
    catch {
        // adaptadores opcionais
    }
}
function instalarWebSocket() {
    try {
        const Orig = window.WebSocket;
        if (typeof Orig !== "function")
            return;
        const Hook = function (url, protocols) {
            const ws = protocols === undefined ? new Orig(url) : new Orig(url, protocols);
            try {
                ws.addEventListener("message", (ev) => {
                    try {
                        const dados = ev.data;
                        if (typeof dados !== "string" || dados === "" || dados.length > MAX_FRAME_CHARS)
                            return;
                        let ids = [];
                        if (ehClone()) {
                            if (!/pano|streetview|panoram|[?&]p=/i.test(dados))
                                return;
                            ids = extrairPanoIdsDeTexto(dados, 4);
                        }
                        else {
                            if (!/pano/i.test(dados))
                                return;
                            ids = extrairPanoIdsDeFrameWS(dados);
                        }
                        if (ids.length === 0)
                            return;
                        const meta = metaLimpa(extrairMetaDaRodada(dados));
                        const eventos = [];
                        for (const id of ids)
                            eventos.push({ panoId: id, origem: "ws", ...meta });
                        anunciar(eventos);
                    }
                    catch {
                        // frame ignorado
                    }
                });
            }
            catch {
                // listener não instalado; WebSocket original segue funcionando
            }
            return ws;
        };
        Hook.prototype = Orig.prototype;
        try {
            Object.setPrototypeOf(Hook, Orig);
        }
        catch {
            // sem estáticas herdadas
        }
        try {
            Object.defineProperty(Hook, "name", { value: "WebSocket", configurable: true });
        }
        catch {
            // nome mantido
        }
        window.WebSocket = Hook;
    }
    catch {
        // mantém WebSocket original
    }
}
function instalarFetch() {
    try {
        const orig = window.fetch;
        if (typeof orig !== "function")
            return;
        const hook = function (...args) {
            try {
                const input = args[0];
                const init = args[1];
                const url = typeof input === "string"
                    ? input
                    : input instanceof URL
                        ? input.href
                        : input !== null && typeof input === "object" && typeof input.url === "string"
                            ? input.url
                            : "";
                if (/location-health\/loaded/i.test(url)) {
                    if (init !== undefined && init.body !== undefined && init.body !== null) {
                        processarCorpoHealth(url, init.body, "fetch");
                    }
                    else if (typeof input !== "string" && !(input instanceof URL) && input !== null && typeof input === "object") {
                        try {
                            const clone = input.clone();
                            void clone.text().then((texto) => processarCorpoHealth(url, texto, "fetch"), () => undefined);
                        }
                        catch {
                            // Request sem clone
                        }
                    }
                }
                observarUrlPano(url, "fetch-url");
            }
            catch {
                // observação falhou; chamada original segue
            }
            const alvo = this === undefined || this === null ? window : this;
            const promessa = orig.apply(alvo, args);
            try {
                const input = args[0];
                const url = typeof input === "string"
                    ? input
                    : input instanceof URL
                        ? input.href
                        : input !== null && typeof input === "object" && typeof input.url === "string"
                            ? input.url
                            : "";
                if (ehClone() && REGEX_URL_API_JOGO.test(url)) {
                    void promessa.then((resp) => {
                        try {
                            if (resp === null || resp === undefined || typeof resp.clone !== "function")
                                return;
                            const tipo = resp.headers && typeof resp.headers.get === "function" ? resp.headers.get("content-type") ?? "" : "";
                            if (tipo !== "" && !/json|text|javascript|xml/i.test(tipo))
                                return;
                            const copia = resp.clone();
                            void copia.text().then((texto) => observarCorpoGenerico(url, texto, "fetch-resposta"), () => undefined);
                        }
                        catch {
                            // corpo indisponível
                        }
                    }, () => undefined);
                }
            }
            catch {
                // observação da resposta falhou; chamada original segue
            }
            return promessa;
        };
        window.fetch = hook;
    }
    catch {
        // mantém fetch original
    }
}
function instalarXhr() {
    try {
        const XHR = window.XMLHttpRequest;
        if (typeof XHR !== "function" || !XHR.prototype)
            return;
        const proto = XHR.prototype;
        const abrirOrig = proto.open;
        const enviarOrig = proto.send;
        if (typeof abrirOrig !== "function" || typeof enviarOrig !== "function")
            return;
        proto.open = function (...args) {
            try {
                this.__ggUrl = typeof args[1] === "string" ? args[1] : String(args[1] ?? "");
            }
            catch {
                // sem URL observada
            }
            return abrirOrig.apply(this, args);
        };
        proto.send = function (corpo) {
            try {
                const url = typeof this.__ggUrl === "string" ? this.__ggUrl : "";
                observarUrlPano(url, "xhr-url");
                if (/location-health\/loaded/i.test(url)) {
                    if (corpo !== undefined && corpo !== null)
                        processarCorpoHealth(url, corpo, "xhr");
                    try {
                        this.addEventListener("load", () => {
                            try {
                                if (this.responseType === "" || this.responseType === "text") {
                                    const texto = this.responseText;
                                    if (typeof texto === "string" && texto !== "") {
                                        const panoId = extrairPanoDeCorpo(texto);
                                        if (panoId !== null)
                                            anunciar([{ panoId, origem: "xhr-resposta" }]);
                                    }
                                }
                            }
                            catch {
                                // corpo inacessível
                            }
                        }, { once: true });
                    }
                    catch {
                        // listener de resposta não instalado
                    }
                }
                else if (ehClone() && REGEX_URL_API_JOGO.test(url)) {
                    try {
                        this.addEventListener("load", () => {
                            try {
                                if (this.responseType === "" || this.responseType === "text") {
                                    const texto = this.responseText;
                                    if (typeof texto === "string" && texto !== "")
                                        observarCorpoGenerico(url, texto, "xhr-resposta");
                                }
                            }
                            catch {
                                // corpo inacessível
                            }
                        }, { once: true });
                    }
                    catch {
                        // listener de resposta não instalado
                    }
                }
            }
            catch {
                // observação falhou; envio original segue
            }
            return enviarOrig.apply(this, arguments);
        };
    }
    catch {
        // mantém XMLHttpRequest original
    }
}
function instalarListenerHello() {
    try {
        window.addEventListener("message", (ev) => {
            try {
                if (ev.source !== window)
                    return;
                const dados = ev.data;
                if (dados === null || typeof dados !== "object" || dados[MARCA] !== CANAL)
                    return;
                if (dados.tipo !== "hello")
                    return;
                if (recentes.length > 0)
                    postar({ tipo: "pano", eventos: recentes.slice(-MAX_RECENTES), replay: true });
            }
            catch {
                // mensagem ignorada
            }
        });
    }
    catch {
        // sem listener de hello
    }
}
instalarWebSocket();
instalarFetch();
instalarXhr();
instalarListenerHello();
instalarAdaptadoresClones();
