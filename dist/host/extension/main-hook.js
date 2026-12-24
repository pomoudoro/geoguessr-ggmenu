/**
 * Hook de main world da extensao (content script `world:"MAIN"`,
 * `run_at:"document_start"`).
 *
 * Delega a observacao (WebSocket, fetch/XHR, clones open-source) ao nucleo
 * compartilhado `src/host/hooks/` — o mesmo usado pelo host CDP — e mantem o
 * protocolo passthrough da extensao:
 *  - cada panoId detectado e anunciado ao isolated world por `window.postMessage`
 *    no canal `gg-ext-v1` (`{__ggExt:"gg-ext-v1", tipo:"pano", eventos:[...]}`);
 *  - o bridge responde `tipo:"hello"` e o hook reenvia os ultimos eventos
 *    (replay) para cobrir a janela entre `document_start` e `document_end`.
 *
 * Tudo em try/catch: nunca lanca nem altera o retorno/ordem das APIs do jogo.
 * Sem API key, sem eval, sem rede.
 */
import { instalarHooks } from "../hooks/nucleo.js";
const CANAL = "gg-ext-v1";
const MARCA = "__ggExt";
const MAX_RECENTES = 16;
const recentes = [];
const vistos = new Set();
function postar(dados) {
    try {
        window.postMessage({ [MARCA]: CANAL, ...dados }, "*");
    }
    catch {
        // janela indisponivel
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
function emitirHooks(ev) {
    try {
        if (ev.tipo === "pano") {
            const evento = { panoId: ev.panoId, origem: ev.origem };
            if (ev.rodada !== undefined)
                evento.rodada = ev.rodada;
            if (ev.total !== undefined)
                evento.total = ev.total;
            if (ev.modo !== undefined)
                evento.modo = ev.modo;
            anunciar([evento]);
            return;
        }
        if (ev.tipo === "pronto") {
            postar({ tipo: "pronto", versao: ev.versao, config: ev.config, recursos: ev.recursos });
            return;
        }
        postar({ tipo: "hook", evento: ev });
    }
    catch {
        // transporte da extensao nunca derruba a pagina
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
try {
    instalarHooks({
        win: window,
        origem: "extensao",
        emitir: emitirHooks,
    });
}
catch {
    // mantem a pagina sem hooks
}
instalarListenerHello();
