/**
 * Nucleo compartilhado dos hooks de main world (host CDP + extensao MV3).
 *
 * Instalado no inicio do documento (document_start / addScriptToEvaluateOnNewDocument)
 * e tambem avaliavel no documento atual (fallback idempotente). Observa sem
 * interferir no retorno/ordem das APIs do jogo:
 *  - WebSocket: frames com `panoId` (hex-44/canonico; DuelStarted/DuelNewRound...)
 *    + metadados de rodada;
 *  - fetch/XHR: corpo de `location-health/loaded` e respostas;
 *  - adaptadores de clones open-source (OpenGuessr/WorldGuessr/FreeGuessr/Geotastic).
 *
 * Tudo em try/catch: nunca lanca nem altera o comportamento do site. Sem API
 * key, sem eval, sem rede propria. O transporte (binding CDP ou postMessage da
 * extensao) e injetado por `emitir`.
 *
 * Browser-safe: nao importa `node:*`, nao usa `process`.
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
import {
  HOOKS_MARCA,
  HOOKS_VERSAO,
  copiarConfigHooks,
  normalizarConfigHooks,
  type EventoHook,
  type EventoHookPano,
  type HooksConfig,
  type HooksConfigParcial,
  type HooksRecursos,
} from "./tipos.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type JanelaHooks = Record<string, any>;

export interface HooksApi {
  readonly instalado: true;
  readonly versao: number;
  readonly origem: string;
  readonly config: HooksConfig;
  readonly recursos: HooksRecursos;
}

export interface OpcoesInstalarHooks {
  win: JanelaHooks;
  emitir: (evento: EventoHook) => void;
  origem?: string;
  config?: HooksConfigParcial | null;
}

const MAX_RECENTES_INTERNO = 256;
const CLONE_HOSTS: readonly RegExp[] = [
  /(^|\.)openguessr\.com$/i,
  /(^|\.)worldguessr\.com$/i,
  /(^|\.)freeguessr\.com$/i,
  /(^|\.)guesswhereyouare\.(?:com|info)$/i,
  /(^|\.)geotastic\.net$/i,
];
const REGEX_URL_API_JOGO =
  /(?:\/api\/|\/game|\/round|\/location|\/panorama|\/streetview|\/pano|\/duel|\/match|\/challenge|\/daily|\/multiplayer|getPanorama)/i;

function metaLimpa(meta: MetaRodada): { rodada?: number; total?: number; modo?: string } {
  const saida: { rodada?: number; total?: number; modo?: string } = {};
  if (typeof meta.rodada === "number" && Number.isFinite(meta.rodada)) saida.rodada = Math.trunc(meta.rodada);
  if (typeof meta.total === "number" && Number.isFinite(meta.total)) saida.total = Math.trunc(meta.total);
  if (typeof meta.modo === "string" && meta.modo !== "") saida.modo = meta.modo;
  return saida;
}

function hostnameDe(win: JanelaHooks): string {
  try {
    const loc = win.location;
    return loc !== null && loc !== undefined && typeof loc.hostname === "string" ? loc.hostname : "";
  } catch {
    return "";
  }
}

function hrefDe(win: JanelaHooks): string {
  try {
    const loc = win.location;
    return loc !== null && loc !== undefined && typeof loc.href === "string" ? loc.href : "";
  } catch {
    return "";
  }
}

function ehClone(win: JanelaHooks): boolean {
  const host = hostnameDe(win);
  return host !== "" && CLONE_HOSTS.some((re) => re.test(host));
}

function urlCandidataPano(url: string): boolean {
  return typeof url === "string" && url.length > 8 && url.length <= 2048 && /panoid|pano_id|panorama|[?&]p=/i.test(url);
}

function extrairPanoDeCorpo(win: JanelaHooks, texto: string): string | null {
  try {
    const porJson = extrairPanoIdDeLocationHealth(texto);
    if (porJson !== null) return porJson;
  } catch {
    // corpo atipico
  }
  try {
    const USP = win.URLSearchParams;
    if (typeof USP === "function") {
      const params = new USP(texto) as URLSearchParams;
      const bruto = params.get("panoId");
      if (bruto !== null) return normalizarPanoIdFlexivel(bruto);
    }
  } catch {
    // nao e form-urlencoded
  }
  return null;
}

function textoDeCorpo(win: JanelaHooks, corpo: unknown): string | null {
  if (typeof corpo === "string") return corpo;
  if (corpo === null || corpo === undefined) return null;
  try {
    const USP = win.URLSearchParams;
    if (typeof USP === "function" && corpo instanceof (USP as typeof URLSearchParams)) return corpo.toString();
  } catch {
    // ignora
  }
  return null;
}

function urlDeFetch(win: JanelaHooks, input: unknown): string {
  if (typeof input === "string") return input;
  const URLC = win.URL;
  if (typeof URLC === "function" && input instanceof (URLC as typeof URL)) return (input as URL).href;
  if (input !== null && typeof input === "object" && typeof (input as { url?: unknown }).url === "string") {
    return (input as { url: string }).url;
  }
  return "";
}

/**
 * Instala os hooks no objeto `win` (janela real ou fake em testes). Idempotente:
 * uma segunda chamada devolve a API ja instalada sem re-embrulhar as APIs.
 */
export function instalarHooks(opcoes: OpcoesInstalarHooks): HooksApi {
  const win = opcoes.win;
  const existente = win[HOOKS_MARCA] as HooksApi | undefined;
  if (existente !== undefined && existente !== null && existente.instalado === true) return existente;

  const config = normalizarConfigHooks(opcoes.config);
  const origem = typeof opcoes.origem === "string" && opcoes.origem !== "" ? opcoes.origem : "pagina";
  const vistos = new Set<string>();

  const emitirSeguro = (evento: EventoHook): void => {
    try {
      opcoes.emitir(evento);
    } catch {
      // transporte quebrado nunca derruba a pagina
    }
  };

  const anunciar = (candidatos: readonly EventoHookPano[]): void => {
    for (const ev of candidatos) {
      try {
        if (ev === null || typeof ev !== "object") continue;
        const panoId = typeof ev.panoId === "string" && ev.panoId !== "" ? normalizarPanoIdFlexivel(ev.panoId) : null;
        if (panoId === null) continue;
        const meta = metaLimpa({ rodada: ev.rodada, total: ev.total, modo: ev.modo });
        const chave = `${panoId}|${ev.origem}|${meta.rodada ?? ""}|${meta.total ?? ""}|${meta.modo ?? ""}`;
        if (vistos.has(chave)) continue;
        vistos.add(chave);
        if (vistos.size > MAX_RECENTES_INTERNO) {
          for (const k of vistos) {
            if (vistos.size <= MAX_RECENTES_INTERNO / 2) break;
            vistos.delete(k);
          }
        }
        emitirSeguro({ tipo: "pano", panoId, origem: ev.origem, ...meta });
      } catch {
        // evento atipico ignorado
      }
    }
  };

  const processarCorpoHealth = (url: string, corpo: unknown, origemEvento: string): void => {
    try {
      if (typeof url !== "string" || !/location-health\/loaded/i.test(url)) return;
      const texto = textoDeCorpo(win, corpo);
      if (texto === null || texto === "") return;
      const panoId = extrairPanoDeCorpo(win, texto);
      if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: origemEvento }]);
    } catch {
      // nunca propaga para a pagina
    }
  };

  const observarUrlPano = (url: string, origemEvento: string): void => {
    try {
      if (!urlCandidataPano(url)) return;
      const panoId = extrairPanoIdDeUrl(url);
      if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: origemEvento }]);
    } catch {
      // URL atipica
    }
  };

  const observarCorpoGenerico = (url: string, texto: unknown, origemEvento: string): void => {
    try {
      if (!config.clones || !ehClone(win)) return;
      if (typeof url !== "string" || !REGEX_URL_API_JOGO.test(url)) return;
      if (typeof texto !== "string" || texto === "" || texto.length > config.maxTexto) return;
      const ids = extrairPanoIdsDeTexto(texto, 2);
      if (ids.length === 0) return;
      const eventos: EventoHookPano[] = [];
      for (const panoId of ids) eventos.push({ tipo: "pano", panoId, origem: origemEvento });
      anunciar(eventos);
    } catch {
      // corpo atipico
    }
  };

  // --- WebSocket ---
  const instalarWebSocket = (): boolean => {
    try {
      const Orig = win.WebSocket;
      if (!config.ws || typeof Orig !== "function") return false;
      const clone = ehClone(win);
      const Hook = function (this: unknown, url: string | URL, protocols?: string | string[]): WebSocket {
        const ws = protocols === undefined ? new Orig(url) : new Orig(url, protocols);
        try {
          ws.addEventListener("message", (ev: MessageEvent) => {
            try {
              const dados = (ev as MessageEvent).data;
              if (typeof dados !== "string" || dados === "" || dados.length > config.maxFrameChars) return;
              let ids: string[] = [];
              if (clone) {
                if (!/pano|streetview|panoram|[?&]p=/i.test(dados)) return;
                ids = extrairPanoIdsDeTexto(dados, 4);
              } else {
                if (!/pano/i.test(dados)) return;
                ids = extrairPanoIdsDeFrameWS(dados);
              }
              if (ids.length === 0) return;
              const meta = metaLimpa(extrairMetaDaRodada(dados));
              const eventos: EventoHookPano[] = [];
              for (const id of ids) eventos.push({ tipo: "pano", panoId: id, origem: "ws", ...meta });
              anunciar(eventos);
            } catch {
              // frame ignorado
            }
          });
        } catch {
          // listener nao instalado; WebSocket original segue funcionando
        }
        return ws;
      } as unknown as typeof WebSocket;
      Hook.prototype = Orig.prototype;
      try {
        Object.setPrototypeOf(Hook, Orig);
      } catch {
        // sem estaticas herdadas
      }
      try {
        Object.defineProperty(Hook, "name", { value: "WebSocket", configurable: true });
      } catch {
        // nome mantido
      }
      win.WebSocket = Hook;
      return true;
    } catch {
      return false;
    }
  };

  // --- fetch ---
  const instalarFetch = (): boolean => {
    try {
      const orig = win.fetch;
      if (!config.fetch || typeof orig !== "function") return false;
      const hook = function (this: unknown, ...args: Parameters<typeof fetch>): Promise<Response> {
        try {
          const input = args[0];
          const init = args[1];
          const url = urlDeFetch(win, input);
          if (/location-health\/loaded/i.test(url)) {
            if (init !== undefined && init.body !== undefined && init.body !== null) {
              processarCorpoHealth(url, init.body, "fetch");
            } else if (typeof input !== "string" && input !== null && typeof input === "object") {
              const URLC = win.URL;
              const ehURL = typeof URLC === "function" && input instanceof (URLC as typeof URL);
              if (!ehURL) {
                try {
                  const cloneReq = (input as Request).clone();
                  void cloneReq.text().then(
                    (texto) => processarCorpoHealth(url, texto, "fetch"),
                    () => undefined,
                  );
                } catch {
                  // Request sem clone
                }
              }
            }
          }
          observarUrlPano(url, "fetch-url");
        } catch {
          // observacao falhou; chamada original segue
        }
        const alvo = this === undefined || this === null ? win : this;
        const promessa = orig.apply(alvo, args as [RequestInfo | URL, RequestInit?]);
        try {
          const input = args[0];
          const url = urlDeFetch(win, input);
          if (config.clones && ehClone(win) && REGEX_URL_API_JOGO.test(url)) {
            void promessa.then(
              (resp: Response) => {
                try {
                  if (resp === null || resp === undefined || typeof resp.clone !== "function") return;
                  const tipo =
                    resp.headers && typeof resp.headers.get === "function" ? resp.headers.get("content-type") ?? "" : "";
                  if (tipo !== "" && !/json|text|javascript|xml/i.test(tipo)) return;
                  const copia = resp.clone();
                  void copia.text().then(
                    (texto: string) => observarCorpoGenerico(url, texto, "fetch-resposta"),
                    () => undefined,
                  );
                } catch {
                  // corpo indisponivel
                }
              },
              () => undefined,
            );
          }
        } catch {
          // observacao da resposta falhou; chamada original segue
        }
        return promessa;
      };
      win.fetch = hook as typeof fetch;
      return true;
    } catch {
      return false;
    }
  };

  // --- XMLHttpRequest ---
  const instalarXhr = (): boolean => {
    try {
      const XHR = win.XMLHttpRequest;
      if (!config.fetch || typeof XHR !== "function" || !XHR.prototype) return false;
      const proto = XHR.prototype as XMLHttpRequest & { __ggUrl?: string };
      const abrirOrig = proto.open;
      const enviarOrig = proto.send;
      if (typeof abrirOrig !== "function" || typeof enviarOrig !== "function") return false;

      proto.open = function (this: XMLHttpRequest & { __ggUrl?: string }, ...args: Parameters<XMLHttpRequest["open"]>): void {
        try {
          this.__ggUrl = typeof args[1] === "string" ? args[1] : String(args[1] ?? "");
        } catch {
          // sem URL observada
        }
        return abrirOrig.apply(this, args);
      } as typeof proto.open;

      proto.send = function (
        this: XMLHttpRequest & { __ggUrl?: string },
        corpo?: Document | XMLHttpRequestBodyInit | null,
      ): void {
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
                        const panoId = extrairPanoDeCorpo(win, texto);
                        if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: "xhr-resposta" }]);
                      }
                    }
                  } catch {
                    // corpo inacessivel
                  }
                },
                { once: true },
              );
            } catch {
              // listener de resposta nao instalado
            }
          } else if (config.clones && ehClone(win) && REGEX_URL_API_JOGO.test(url)) {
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
                    // corpo inacessivel
                  }
                },
                { once: true },
              );
            } catch {
              // listener de resposta nao instalado
            }
          }
        } catch {
          // observacao falhou; envio original segue
        }
        return enviarOrig.apply(this, arguments as unknown as Parameters<XMLHttpRequest["send"]>);
      } as typeof proto.send;
      return true;
    } catch {
      return false;
    }
  };

  // --- Adaptadores para clones open-source ---
  let ultimoRecursoIdx = 0;

  const observarElementoPano = (el: unknown, origemEvento: string): void => {
    try {
      if (el === null || el === undefined || typeof el !== "object") return;
      const elemento = el as { nodeType?: unknown; tagName?: unknown; getAttribute?: (n: string) => string | null };
      if (elemento.nodeType !== 1) return;
      const tag = elemento.tagName;
      if (tag !== "IFRAME" && tag !== "IMG" && tag !== "EMBED" && tag !== "SOURCE" && tag !== "OBJECT") return;
      const bruto =
        typeof elemento.getAttribute === "function"
          ? elemento.getAttribute(tag === "OBJECT" ? "data" : "src")
          : null;
      if (typeof bruto === "string" && bruto !== "") observarUrlPano(bruto, origemEvento);
    } catch {
      // elemento sem src acessivel
    }
  };

  const varrerRecursos = (origemEvento: string): void => {
    try {
      const perf = win.performance;
      if (perf === undefined || perf === null || typeof perf.getEntriesByType !== "function") return;
      const entradas = perf.getEntriesByType("resource") as PerformanceEntry[];
      const total = entradas.length;
      if (total < ultimoRecursoIdx) ultimoRecursoIdx = 0;
      const inicio = Math.max(ultimoRecursoIdx, total - 400);
      for (let i = inicio; i < total; i++) {
        const nome = entradas[i]?.name;
        if (typeof nome !== "string" || nome === "") continue;
        if (!/panoid|streetviewpixels|panorama|[?&]p=/i.test(nome)) continue;
        const panoId = extrairPanoIdDeUrl(nome);
        if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: origemEvento }]);
      }
      ultimoRecursoIdx = total;
    } catch {
      // performance indisponivel
    }
  };

  const varrerPagina = (): void => {
    try {
      if (!ehClone(win)) return;
      try {
        observarUrlPano(hrefDe(win), "url");
      } catch {
        // location inacessivel
      }
      varrerRecursos("resource");
      const doc = win.document;
      if (doc === undefined || doc === null || typeof doc.querySelectorAll !== "function") return;
      const candidatos = doc.querySelectorAll("iframe[src],img[src],embed[src],object[data]") as ArrayLike<unknown>;
      const lim = Math.min(candidatos.length, 120);
      for (let i = 0; i < lim; i++) {
        const el = candidatos[i];
        if (el !== undefined) observarElementoPano(el, "dom");
      }
    } catch {
      // DOM ainda nao pronto
    }
  };

  const instalarObservadorDom = (): void => {
    try {
      const MO = win.MutationObserver;
      const doc = win.document;
      if (typeof MO !== "function" || doc === undefined || doc === null) return;
      const iniciar = (): void => {
        try {
          const raiz = doc.documentElement;
          if (raiz === null || raiz === undefined) return;
          const obs = new MO((mutacoes: MutationRecord[]) => {
            try {
              for (const m of mutacoes) {
                if (m.type === "attributes") {
                  observarElementoPano(m.target as unknown, "dom");
                } else if (m.type === "childList") {
                  for (const no of Array.from(m.addedNodes ?? [])) {
                    const node = no as { nodeType?: unknown; querySelectorAll?: (s: string) => ArrayLike<unknown> };
                    if (node === null || node === undefined || node.nodeType !== 1) continue;
                    observarElementoPano(node, "dom");
                    let filhos: ArrayLike<unknown> | null = null;
                    try {
                      filhos =
                        typeof node.querySelectorAll === "function"
                          ? node.querySelectorAll("iframe[src],img[src],embed[src],object[data]")
                          : null;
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
              // mutacao atipica
            }
          });
          obs.observe(raiz, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ["src", "data"],
          });
        } catch {
          // observer nao instalado
        }
      };
      if (doc.documentElement !== null && doc.documentElement !== undefined) iniciar();
      else if (typeof doc.addEventListener === "function") doc.addEventListener("DOMContentLoaded", iniciar, { once: true });
      return;
    } catch {
      // mantem sem observer
    }
  };

  const instalarAdaptadoresClones = (): boolean => {
    try {
      if (!config.clones || !ehClone(win)) return false;
      instalarObservadorDom();
      varrerPagina();
      if (typeof win.setInterval === "function") win.setInterval(varrerPagina, 3000);
      return true;
    } catch {
      return false;
    }
  };

  // Marca a API antes de instalar para bloquear reentrada/dupla instalacao.
  const recursos: HooksRecursos = { ws: false, fetch: false, xhr: false, clones: false };
  const api: HooksApi = {
    instalado: true,
    versao: HOOKS_VERSAO,
    origem,
    config: copiarConfigHooks(config),
    recursos,
  };
  try {
    win[HOOKS_MARCA] = api;
  } catch {
    // janela congelada: segue sem marca (idempotencia fica por conta do chamador)
  }

  recursos.ws = instalarWebSocket();
  recursos.fetch = instalarFetch();
  recursos.xhr = instalarXhr();
  recursos.clones = instalarAdaptadoresClones();

  emitirSeguro({
    tipo: "pronto",
    versao: HOOKS_VERSAO,
    origem,
    config: copiarConfigHooks(config),
    recursos: { ...recursos },
  });
  return api;
}
