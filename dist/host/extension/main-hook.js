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
import { extrairMetaDaRodada, extrairPanoIdsDeFrameWS, normalizarPanoIdFlexivel, } from "../node-cdp/parse.js";
import { extrairPanoIdDeLocationHealth } from "../node-cdp/parse.js";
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
                        if (!/pano/i.test(dados))
                            return;
                        const ids = extrairPanoIdsDeFrameWS(dados);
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
            }
            catch {
                // observação falhou; chamada original segue
            }
            const alvo = this === undefined || this === null ? window : this;
            return orig.apply(alvo, args);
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
