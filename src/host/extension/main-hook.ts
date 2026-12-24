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

import {
  extrairMetaDaRodada,
  extrairPanoIdsDeFrameWS,
  normalizarPanoIdFlexivel,
  type MetaRodada,
} from "../node-cdp/parse.js";
import { extrairPanoIdDeLocationHealth } from "../node-cdp/parse.js";

const CANAL = "gg-ext-v1";
const MARCA = "__ggExt";
const MAX_RECENTES = 16;
const MAX_FRAME_CHARS = 262_144;

interface EventoPano {
  panoId: string;
  origem: string;
  rodada?: number;
  total?: number;
  modo?: string;
}

const recentes: EventoPano[] = [];
const vistos = new Set<string>();

function metaLimpa(meta: MetaRodada): { rodada?: number; total?: number; modo?: string } {
  const saida: { rodada?: number; total?: number; modo?: string } = {};
  if (typeof meta.rodada === "number" && Number.isFinite(meta.rodada)) saida.rodada = Math.trunc(meta.rodada);
  if (typeof meta.total === "number" && Number.isFinite(meta.total)) saida.total = Math.trunc(meta.total);
  if (typeof meta.modo === "string" && meta.modo !== "") saida.modo = meta.modo;
  return saida;
}

function postar(dados: Record<string, unknown>): void {
  try {
    window.postMessage({ [MARCA]: CANAL, ...dados }, "*");
  } catch {
    // janela indisponível
  }
}

function anunciar(candidatos: readonly EventoPano[]): void {
  const novos: EventoPano[] = [];
  for (const ev of candidatos) {
    if (typeof ev.panoId !== "string" || ev.panoId === "") continue;
    const chave = `${ev.panoId}|${ev.origem}|${ev.rodada ?? ""}|${ev.total ?? ""}|${ev.modo ?? ""}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    if (vistos.size > 256) {
      for (const k of vistos) {
        if (vistos.size <= 128) break;
        vistos.delete(k);
      }
    }
    recentes.push(ev);
    if (recentes.length > MAX_RECENTES) recentes.shift();
    novos.push(ev);
  }
  if (novos.length > 0) postar({ tipo: "pano", eventos: novos });
}

function extrairPanoDeCorpo(texto: string): string | null {
  try {
    const porJson = extrairPanoIdDeLocationHealth(texto);
    if (porJson !== null) return porJson;
  } catch {
    // corpo atípico
  }
  try {
    const params = new URLSearchParams(texto);
    const bruto = params.get("panoId");
    if (bruto !== null) return normalizarPanoIdFlexivel(bruto);
  } catch {
    // não é form-urlencoded
  }
  return null;
}

function textoDeCorpo(corpo: unknown): string | null {
  if (typeof corpo === "string") return corpo;
  if (corpo === null || corpo === undefined) return null;
  try {
    if (typeof URLSearchParams !== "undefined" && corpo instanceof URLSearchParams) return corpo.toString();
  } catch {
    // ignora
  }
  return null;
}

function processarCorpoHealth(url: string, corpo: unknown, origem: string): void {
  try {
    if (typeof url !== "string" || !/location-health\/loaded/i.test(url)) return;
    const texto = textoDeCorpo(corpo);
    if (texto === null || texto === "") return;
    const panoId = extrairPanoDeCorpo(texto);
    if (panoId !== null) anunciar([{ panoId, origem }]);
  } catch {
    // nunca propaga para a página
  }
}

function instalarWebSocket(): void {
  try {
    const Orig = window.WebSocket;
    if (typeof Orig !== "function") return;
    const Hook = function (this: unknown, url: string | URL, protocols?: string | string[]): WebSocket {
      const ws = protocols === undefined ? new Orig(url) : new Orig(url, protocols);
      try {
        ws.addEventListener("message", (ev) => {
          try {
            const dados = (ev as MessageEvent).data;
            if (typeof dados !== "string" || dados === "" || dados.length > MAX_FRAME_CHARS) return;
            if (!/pano/i.test(dados)) return;
            const ids = extrairPanoIdsDeFrameWS(dados);
            if (ids.length === 0) return;
            const meta = metaLimpa(extrairMetaDaRodada(dados));
            const eventos: EventoPano[] = [];
            for (const id of ids) eventos.push({ panoId: id, origem: "ws", ...meta });
            anunciar(eventos);
          } catch {
            // frame ignorado
          }
        });
      } catch {
        // listener não instalado; WebSocket original segue funcionando
      }
      return ws;
    } as unknown as typeof WebSocket;
    Hook.prototype = Orig.prototype;
    try {
      Object.setPrototypeOf(Hook, Orig);
    } catch {
      // sem estáticas herdadas
    }
    try {
      Object.defineProperty(Hook, "name", { value: "WebSocket", configurable: true });
    } catch {
      // nome mantido
    }
    (window as unknown as { WebSocket: typeof WebSocket }).WebSocket = Hook;
  } catch {
    // mantém WebSocket original
  }
}

function instalarFetch(): void {
  try {
    const orig = window.fetch;
    if (typeof orig !== "function") return;
    const hook = function (this: unknown, ...args: Parameters<typeof fetch>): Promise<Response> {
      try {
        const input = args[0];
        const init = args[1];
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : input !== null && typeof input === "object" && typeof (input as Request).url === "string"
                ? (input as Request).url
                : "";
        if (/location-health\/loaded/i.test(url)) {
          if (init !== undefined && init.body !== undefined && init.body !== null) {
            processarCorpoHealth(url, init.body, "fetch");
          } else if (typeof input !== "string" && !(input instanceof URL) && input !== null && typeof input === "object") {
            try {
              const clone = (input as Request).clone();
              void clone.text().then(
                (texto) => processarCorpoHealth(url, texto, "fetch"),
                () => undefined,
              );
            } catch {
              // Request sem clone
            }
          }
        }
      } catch {
        // observação falhou; chamada original segue
      }
      const alvo = this === undefined || this === null ? window : this;
      return orig.apply(alvo, args as [RequestInfo | URL, RequestInit?]);
    };
    (window as unknown as { fetch: typeof fetch }).fetch = hook as typeof fetch;
  } catch {
    // mantém fetch original
  }
}

interface XhrObservado extends XMLHttpRequest {
  __ggUrl?: string;
}

function instalarXhr(): void {
  try {
    const XHR = window.XMLHttpRequest;
    if (typeof XHR !== "function" || !XHR.prototype) return;
    const proto = XHR.prototype as XhrObservado;
    const abrirOrig = proto.open;
    const enviarOrig = proto.send;
    if (typeof abrirOrig !== "function" || typeof enviarOrig !== "function") return;

    proto.open = function (this: XhrObservado, ...args: Parameters<XMLHttpRequest["open"]>): void {
      try {
        this.__ggUrl = typeof args[1] === "string" ? args[1] : String(args[1] ?? "");
      } catch {
        // sem URL observada
      }
      return abrirOrig.apply(this, args);
    } as typeof proto.open;

    proto.send = function (this: XhrObservado, corpo?: Document | XMLHttpRequestBodyInit | null): void {
      try {
        const url = typeof this.__ggUrl === "string" ? this.__ggUrl : "";
        if (/location-health\/loaded/i.test(url)) {
          if (corpo !== undefined && corpo !== null) processarCorpoHealth(url, corpo, "xhr");
          try {
            this.addEventListener(
              "load",
              () => {
                try {
                  if (this.responseType === "" || this.responseType === "text") {
                    const texto = this.responseText;
                    if (typeof texto === "string" && texto !== "") {
                      const panoId = extrairPanoDeCorpo(texto);
                      if (panoId !== null) anunciar([{ panoId, origem: "xhr-resposta" }]);
                    }
                  }
                } catch {
                  // corpo inacessível
                }
              },
              { once: true },
            );
          } catch {
            // listener de resposta não instalado
          }
        }
      } catch {
        // observação falhou; envio original segue
      }
      return enviarOrig.apply(this, arguments as unknown as Parameters<XMLHttpRequest["send"]>);
    } as typeof proto.send;
  } catch {
    // mantém XMLHttpRequest original
  }
}

function instalarListenerHello(): void {
  try {
    window.addEventListener("message", (ev) => {
      try {
        if (ev.source !== window) return;
        const dados = ev.data as Record<string, unknown> | null;
        if (dados === null || typeof dados !== "object" || dados[MARCA] !== CANAL) return;
        if (dados.tipo !== "hello") return;
        if (recentes.length > 0) postar({ tipo: "pano", eventos: recentes.slice(-MAX_RECENTES), replay: true });
      } catch {
        // mensagem ignorada
      }
    });
  } catch {
    // sem listener de hello
  }
}

instalarWebSocket();
instalarFetch();
instalarXhr();
instalarListenerHello();
