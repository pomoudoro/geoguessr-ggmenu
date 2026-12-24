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
  extrairPanoIdDeLocationHealth,
  extrairPanoIdDeUrl,
  extrairPanoIdsDeFrameWS,
  extrairPanoIdsDeTexto,
  normalizarPanoIdFlexivel,
  type MetaRodada,
} from "../node-cdp/parse.js";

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

// --- Adapters para clones open-source (OpenGuessr, WorldGuessr, FreeGuessr, Geotastic) ---
// O jogo original (geoguessr.com) mantém exatamente os hooks acima; o modo
// clone ativa extração genérica de panoId por URL/JSON/DOM/recursos (sem rede,
// sem API key, sem copiar segredos de URL).

const CLONE_HOSTS: readonly RegExp[] = [
  /(^|\.)openguessr\.com$/i,
  /(^|\.)worldguessr\.com$/i,
  /(^|\.)freeguessr\.com$/i,
  /(^|\.)guesswhereyouare\.(?:com|info)$/i,
  /(^|\.)geotastic\.net$/i,
];

const REGEX_URL_API_JOGO =
  /(?:\/api\/|\/game|\/round|\/location|\/panorama|\/streetview|\/pano|\/duel|\/match|\/challenge|\/daily|\/multiplayer|getPanorama)/i;

function ehClone(): boolean {
  try {
    const host = location.hostname;
    return CLONE_HOSTS.some((re) => re.test(host));
  } catch {
    return false;
  }
}

function urlCandidataPano(url: string): boolean {
  return typeof url === "string" && url.length > 8 && url.length <= 2048 && /panoid|pano_id|panorama|[?&]p=/i.test(url);
}

function observarUrlPano(url: string, origem: string): void {
  try {
    if (!urlCandidataPano(url)) return;
    const panoId = extrairPanoIdDeUrl(url);
    if (panoId !== null) anunciar([{ panoId, origem }]);
  } catch {
    // URL atípica
  }
}

function observarCorpoGenerico(url: string, texto: unknown, origem: string): void {
  try {
    if (!ehClone()) return;
    if (typeof url !== "string" || !REGEX_URL_API_JOGO.test(url)) return;
    if (typeof texto !== "string" || texto === "" || texto.length > 700_000) return;
    const ids = extrairPanoIdsDeTexto(texto, 2);
    if (ids.length === 0) return;
    const eventos: EventoPano[] = [];
    for (const panoId of ids) eventos.push({ panoId, origem });
    anunciar(eventos);
  } catch {
    // corpo atípico
  }
}

let ultimoRecursoIdx = 0;

function observarElementoPano(el: Element | null, origem: string): void {
  try {
    if (el === null || el.nodeType !== 1) return;
    const tag = el.tagName;
    if (tag !== "IFRAME" && tag !== "IMG" && tag !== "EMBED" && tag !== "SOURCE" && tag !== "OBJECT") return;
    const bruto = tag === "OBJECT" ? el.getAttribute("data") : el.getAttribute("src");
    if (typeof bruto === "string" && bruto !== "") observarUrlPano(bruto, origem);
  } catch {
    // elemento sem src acessível
  }
}

function varrerRecursos(origem: string): void {
  try {
    if (typeof performance === "undefined" || typeof performance.getEntriesByType !== "function") return;
    const entradas = performance.getEntriesByType("resource") as PerformanceEntry[];
    const total = entradas.length;
    if (total < ultimoRecursoIdx) ultimoRecursoIdx = 0;
    const inicio = Math.max(ultimoRecursoIdx, total - 400);
    for (let i = inicio; i < total; i++) {
      const nome = entradas[i]?.name;
      if (typeof nome !== "string" || nome === "") continue;
      if (!/panoid|streetviewpixels|panorama|[?&]p=/i.test(nome)) continue;
      const panoId = extrairPanoIdDeUrl(nome);
      if (panoId !== null) anunciar([{ panoId, origem }]);
    }
    ultimoRecursoIdx = total;
  } catch {
    // performance indisponível
  }
}

function varrerPagina(): void {
  try {
    if (!ehClone()) return;
    try {
      observarUrlPano(location.href, "url");
    } catch {
      // location inacessível
    }
    varrerRecursos("resource");
    const candidatos = document.querySelectorAll("iframe[src],img[src],embed[src],object[data]");
    const lim = Math.min(candidatos.length, 120);
    for (let i = 0; i < lim; i++) {
      const el = candidatos[i];
      if (el !== undefined) observarElementoPano(el, "dom");
    }
  } catch {
    // DOM ainda não pronto
  }
}

function instalarObservadorDom(): void {
  try {
    if (typeof MutationObserver !== "function") return;
    const iniciar = (): void => {
      try {
        const raiz = document.documentElement;
        if (raiz === null) return;
        const obs = new MutationObserver((mutacoes) => {
          try {
            for (const m of mutacoes) {
              if (m.type === "attributes") {
                observarElementoPano(m.target as Element | null, "dom");
              } else if (m.type === "childList") {
                for (const no of m.addedNodes) {
                  if (no.nodeType !== 1) continue;
                  const el = no as Element;
                  observarElementoPano(el, "dom");
                  let filhos: NodeListOf<Element> | null = null;
                  try {
                    filhos = el.querySelectorAll("iframe[src],img[src],embed[src],object[data]");
                  } catch {
                    filhos = null;
                  }
                  if (filhos === null) continue;
                  const lim = Math.min(filhos.length, 40);
                  for (let i = 0; i < lim; i++) {
                    const f = filhos[i];
                    if (f !== undefined) observarElementoPano(f, "dom");
                  }
                }
              }
            }
          } catch {
            // mutação atípica
          }
        });
        obs.observe(raiz, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["src", "data"],
        });
      } catch {
        // observer não instalado
      }
    };
    if (document.documentElement !== null) iniciar();
    else document.addEventListener("DOMContentLoaded", iniciar, { once: true });
  } catch {
    // mantém sem observer
  }
}

function instalarAdaptadoresClones(): void {
  try {
    if (!ehClone()) return;
    instalarObservadorDom();
    varrerPagina();
    window.setInterval(varrerPagina, 3000);
  } catch {
    // adaptadores opcionais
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
            let ids: string[] = [];
            if (ehClone()) {
              if (!/pano|streetview|panoram|[?&]p=/i.test(dados)) return;
              ids = extrairPanoIdsDeTexto(dados, 4);
            } else {
              if (!/pano/i.test(dados)) return;
              ids = extrairPanoIdsDeFrameWS(dados);
            }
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
        observarUrlPano(url, "fetch-url");
      } catch {
        // observação falhou; chamada original segue
      }
      const alvo = this === undefined || this === null ? window : this;
      const promessa = orig.apply(alvo, args as [RequestInfo | URL, RequestInit?]);
      try {
        const input = args[0];
        const url =
          typeof input === "string"
            ? input
            : input instanceof URL
              ? input.href
              : input !== null && typeof input === "object" && typeof (input as Request).url === "string"
                ? (input as Request).url
                : "";
        if (ehClone() && REGEX_URL_API_JOGO.test(url)) {
          void promessa.then(
            (resp) => {
              try {
                if (resp === null || resp === undefined || typeof resp.clone !== "function") return;
                const tipo = resp.headers && typeof resp.headers.get === "function" ? resp.headers.get("content-type") ?? "" : "";
                if (tipo !== "" && !/json|text|javascript|xml/i.test(tipo)) return;
                const copia = resp.clone();
                void copia.text().then(
                  (texto) => observarCorpoGenerico(url, texto, "fetch-resposta"),
                  () => undefined,
                );
              } catch {
                // corpo indisponível
              }
            },
            () => undefined,
          );
        }
      } catch {
        // observação da resposta falhou; chamada original segue
      }
      return promessa;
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
        observarUrlPano(url, "xhr-url");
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
        } else if (ehClone() && REGEX_URL_API_JOGO.test(url)) {
          try {
            this.addEventListener(
              "load",
              () => {
                try {
                  if (this.responseType === "" || this.responseType === "text") {
                    const texto = this.responseText;
                    if (typeof texto === "string" && texto !== "") observarCorpoGenerico(url, texto, "xhr-resposta");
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
instalarAdaptadoresClones();
