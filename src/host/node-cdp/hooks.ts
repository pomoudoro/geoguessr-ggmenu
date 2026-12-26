/**
 * Lado host dos hooks de main world (CDP): configuracao das flags, allowlist
 * de URLs, montagem das fontes de boot/fallback e parsing dos eventos que
 * chegam pelo binding `Runtime.addBinding` (`__ggHooksHostNotify`).
 *
 * Puro (sem I/O): facil de testar com fixtures e reutilizado pelo host.
 */

import { HOOK_BINDING, jsonParaExpressao, normalizarPanoIdFlexivel } from "./parse.js";
import {
  HOOKS_CONFIG_GLOBAL,
  HOOKS_MARCA,
  HOOKS_VERSAO,
  MAX_DADOS_EVENTO,
  normalizarConfigHooks,
  type EventoHookApi,
  type EventoHookHost,
  type EventoHookMapa,
  type EventoHookMapaLink,
  type EventoHookPano,
  type EventoHookWs,
  type HooksRecursos,
} from "../hooks/tipos.js";

export const CAMINHO_HOOKS_RELATIVO = "dist/host/hooks/hooks.js";
/** Teto defensivo do payload JSON aceito no binding de hooks. */
export const MAX_PAYLOAD_HOOK_CHARS = 400_000;
/** Tempo maximo que um alvo auto-anexado fica parado esperando o registro/hook. */
export const HOOKS_RELEASE_TIMEOUT_MS = 5000;

export interface OpcoesFlagsHooks {
  hooks?: boolean;
  fetchIntercept?: boolean;
  mapsHook?: boolean;
  wsSend?: boolean;
  clones?: boolean;
}

export interface ConfigHooksHost {
  ativo: boolean;
  fetch: boolean;
  maps: boolean;
  wsSend: boolean;
  clones: boolean;
}

export interface ConfigBootHooks {
  binding: string;
  origem: string;
  config: {
    ws: boolean;
    fetch: boolean;
    maps: boolean;
    wsSend: boolean;
    clones: boolean;
  };
}

const HOSTS_COM_HOOKS: readonly RegExp[] = [
  /(^|\.)geoguessr\.com$/i,
  /(^|\.)openguessr\.com$/i,
  /(^|\.)worldguessr\.com$/i,
  /(^|\.)freeguessr\.com$/i,
  /(^|\.)guesswhereyouare\.(?:com|info)$/i,
  /(^|\.)geotastic\.net$/i,
];

/** Normaliza as flags do host (default: tudo ligado). */
export function configHooksHost(opcoes: OpcoesFlagsHooks = {}): ConfigHooksHost {
  return {
    ativo: opcoes.hooks !== false,
    fetch: opcoes.fetchIntercept !== false,
    maps: opcoes.mapsHook !== false,
    wsSend: opcoes.wsSend !== false,
    clones: opcoes.clones !== false,
  };
}

/**
 * O boot script de hooks so roda em paginas do jogo/clones (e documentos
 * vazios/about:blank que viram iframe do jogo em seguida). Paginas do shell
 * Electron (`file://...app.asar`), chrome:// e terceiros ficam de fora.
 */
export function urlRecebeHooks(url: string): boolean {
  const bruto = typeof url === "string" ? url.trim() : "";
  if (bruto === "") return true;
  if (/^about:blank(?:[?#].*)?$/i.test(bruto)) return true;
  // Workers criados via Blob carregam a origem real dentro do caminho.
  if (/^blob:/i.test(bruto)) {
    const interno = bruto.slice(5).replace(/^https?:\/\//i, (m) => m.toLowerCase());
    const m = /^https?:\/\/([^/?#]+)/i.exec(interno);
    if (m === null) return false;
    return HOSTS_COM_HOOKS.some((re) => re.test(m[1] ?? ""));
  }
  let parsed: URL;
  try {
    parsed = new URL(bruto);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
  return HOSTS_COM_HOOKS.some((re) => re.test(parsed.hostname));
}

/** Monta o objeto `__GG_HOOKS_CONFIG__` entregue ao bundle de hooks. */
export function configBootHooks(
  cfg: ConfigHooksHost,
  binding: string = HOOK_BINDING,
  origem = "host",
): ConfigBootHooks {
  const nome = /^[A-Za-z_$][A-Za-z0-9_$]{0,80}$/.test(binding) ? binding : HOOK_BINDING;
  const origemLimpa = typeof origem === "string" && origem.trim() !== "" ? origem.trim().slice(0, 40) : "host";
  return {
    binding: nome,
    origem: origemLimpa,
    config: {
      ws: true,
      fetch: cfg.fetch,
      maps: cfg.maps,
      wsSend: cfg.wsSend,
      clones: cfg.clones,
    },
  };
}

/**
 * Fonte para `Page.addScriptToEvaluateOnNewDocument`: grava a config global e
 * executa o bundle de hooks (IIFE) no inicio de cada documento.
 */
export function montarFonteBootHooks(
  hooksTexto: string,
  cfg: ConfigHooksHost,
  binding: string = HOOK_BINDING,
  origem = "host",
): string {
  const boot = configBootHooks(cfg, binding, origem);
  return `(function(){try{globalThis[${JSON.stringify(HOOKS_CONFIG_GLOBAL)}]=${jsonParaExpressao(boot)};}catch(e){}})();\n${hooksTexto}`;
}

/**
 * Expressao para `Runtime.evaluate` no documento ja carregado (fallback para
 * alvos anexados fora do document_start). Idempotente: o bundle devolve a API
 * instalada se ja existir `__GG_HOOKS__`.
 */
export function montarExpressaoInstalarHooksAgora(
  hooksTexto: string,
  cfg: ConfigHooksHost,
  binding: string = HOOK_BINDING,
  origem = "host",
): string {
  const boot = configBootHooks(cfg, binding, origem);
  return `(function(){try{globalThis[${JSON.stringify(HOOKS_CONFIG_GLOBAL)}]=${jsonParaExpressao(boot)};}catch(e){}${hooksTexto}\n;try{var h=globalThis[${JSON.stringify(HOOKS_MARCA)}];return h&&h.instalado===true;}catch(e){return false;}})()`;
}

function booleano(v: unknown): boolean {
  return v === true;
}

function recursosSanitizados(v: unknown): HooksRecursos {
  const o = v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  return {
    ws: booleano(o.ws),
    fetch: booleano(o.fetch),
    xhr: booleano(o.xhr),
    maps: booleano(o.maps),
    wsSend: booleano(o.wsSend),
    clones: booleano(o.clones),
  };
}

function textoCurto(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  if (t === "" || t.length > max) return null;
  return t;
}

function inteiroPositivo(v: unknown, max = 10_000): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const n = Math.trunc(v);
  return n >= 1 && n <= max ? n : null;
}

const EVENTOS_MAPA_POR_TIPO: Record<EventoHookMapa["tipoMapa"], readonly string[]> = {
  panorama: ["instalado", "pano", "pov", "links", "posicao"],
  map: ["instalado", "centro", "zoom"],
};

function numeroLimitado(v: unknown, min: number, max: number): number | null {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) return null;
  return v;
}

function arredHook(v: number, casas: number): number {
  const f = 10 ** casas;
  return Math.round(v * f) / f;
}

function normalizarHeadingHook(v: unknown): number | null {
  const n = numeroLimitado(v, -720, 720);
  if (n === null) return null;
  const normalizado = ((n % 360) + 360) % 360;
  return arredHook(normalizado === 360 ? 0 : normalizado, 3);
}

function interpretarLinkMapa(v: unknown): EventoHookMapaLink | null {
  if (v === null || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const heading = normalizarHeadingHook(o.heading);
  if (heading === null) return null;
  const link: EventoHookMapaLink = { heading };
  if (o.panoId !== undefined) {
    const panoId = normalizarPanoIdFlexivel(o.panoId);
    if (panoId !== null) link.panoId = panoId;
  }
  return link;
}

function interpretarEventoMapa(obj: Record<string, unknown>): EventoHookMapa | null {
  const tipoMapa = obj.tipoMapa === "panorama" || obj.tipoMapa === "map" ? obj.tipoMapa : null;
  if (tipoMapa === null) return null;
  const evento =
    typeof obj.evento === "string" && EVENTOS_MAPA_POR_TIPO[tipoMapa].includes(obj.evento)
      ? (obj.evento as EventoHookMapa["evento"])
      : null;
  if (evento === null) return null;
  const ev: EventoHookMapa = { tipo: "mapa", tipoMapa, evento };
  if (obj.panoId !== undefined) {
    const panoId = normalizarPanoIdFlexivel(obj.panoId);
    if (panoId === null) return null;
    ev.panoId = panoId;
  }
  if (obj.heading !== undefined) {
    const heading = normalizarHeadingHook(obj.heading);
    if (heading === null) return null;
    ev.heading = heading;
  }
  if (obj.pitch !== undefined) {
    const pitch = numeroLimitado(obj.pitch, -90, 90);
    if (pitch === null) return null;
    ev.pitch = arredHook(pitch, 3);
  }
  if (obj.zoom !== undefined) {
    const zoom = numeroLimitado(obj.zoom, -10, 30);
    if (zoom === null) return null;
    ev.zoom = arredHook(zoom, 3);
  }
  if (obj.lat !== undefined) {
    const lat = numeroLimitado(obj.lat, -90, 90);
    if (lat === null) return null;
    ev.lat = arredHook(lat, 6);
  }
  if (obj.lng !== undefined) {
    const lng = numeroLimitado(obj.lng, -180, 180);
    if (lng === null) return null;
    ev.lng = arredHook(lng, 6);
  }
  if (obj.instancias !== undefined) {
    if (typeof obj.instancias !== "number" || !Number.isFinite(obj.instancias)) return null;
    const inst = Math.trunc(obj.instancias);
    if (inst < 0 || inst > 64) return null;
    ev.instancias = inst;
  }
  if (evento === "links") {
    if (!Array.isArray(obj.links)) return null;
    const links: EventoHookMapaLink[] = [];
    for (const bruto of obj.links.slice(0, 16)) {
      const link = interpretarLinkMapa(bruto);
      if (link !== null) links.push(link);
    }
    ev.links = links;
  }
  if (tipoMapa === "panorama") {
    if (evento === "pano" && ev.panoId === undefined) return null;
    if (evento === "pov" && ev.heading === undefined && ev.pitch === undefined && ev.zoom === undefined) return null;
    if (evento === "posicao" && (ev.lat === undefined || ev.lng === undefined)) return null;
  } else {
    if (evento === "centro" && (ev.lat === undefined || ev.lng === undefined)) return null;
    if (evento === "zoom" && ev.zoom === undefined) return null;
  }
  return ev;
}

/**
 * Valida e normaliza um payload JSON recebido do binding de hooks.
 * Devolve `null` para lixo, tipo desconhecido, versao errada ou payload grande.
 */
export function interpretarEventoHook(payload: string): EventoHookHost | null {
  if (typeof payload !== "string" || payload === "" || payload.length > MAX_PAYLOAD_HOOK_CHARS) return null;
  let bruto: unknown;
  try {
    bruto = JSON.parse(payload);
  } catch {
    return null;
  }
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return null;
  const obj = bruto as Record<string, unknown>;
  if (obj.v !== undefined && obj.v !== HOOKS_VERSAO) return null;
  const tipo = obj.tipo;
  if (tipo === "pronto") {
    const versao = typeof obj.versao === "number" && Number.isFinite(obj.versao) ? obj.versao : null;
    if (versao === null) return null;
    const origem = textoCurto(obj.origem, 40) ?? "pagina";
    return {
      tipo: "pronto",
      versao,
      origem,
      config: normalizarConfigHooks(
        obj.config !== null && typeof obj.config === "object" && !Array.isArray(obj.config)
          ? (obj.config as Record<string, unknown>)
          : {},
      ),
      recursos: recursosSanitizados(obj.recursos),
    };
  }
  if (tipo === "pano") {
    const panoId = normalizarPanoIdFlexivel(obj.panoId);
    if (panoId === null) return null;
    const origem = textoCurto(obj.origem, 40);
    if (origem === null) return null;
    const evento: EventoHookPano = { tipo: "pano", panoId, origem };
    const rodada = inteiroPositivo(obj.rodada);
    const total = inteiroPositivo(obj.total);
    const modo = textoCurto(obj.modo, 20);
    if (rodada !== null) evento.rodada = rodada;
    if (total !== null) evento.total = total;
    if (modo !== null) evento.modo = modo;
    return evento;
  }
  if (tipo === "ws") {
    const direcao = obj.direcao === "recebido" || obj.direcao === "enviado" ? obj.direcao : null;
    if (direcao === null) return null;
    if (typeof obj.dados !== "string" || obj.dados === "" || obj.dados.length > MAX_DADOS_EVENTO) return null;
    const evento: EventoHookWs = { tipo: "ws", direcao, dados: obj.dados };
    const url = textoCurto(obj.url, 500);
    if (url !== null) evento.url = url;
    return evento;
  }
  if (tipo === "api") {
    const origem = obj.origem === "fetch" || obj.origem === "xhr" ? obj.origem : null;
    if (origem === null) return null;
    if (typeof obj.dados !== "string" || obj.dados === "" || obj.dados.length > MAX_DADOS_EVENTO) return null;
    const url = textoCurto(obj.url, 500);
    if (url === null) return null;
    const evento: EventoHookApi = { tipo: "api", origem, url, dados: obj.dados };
    if (typeof obj.status === "number" && Number.isFinite(obj.status)) {
      evento.status = Math.trunc(obj.status);
    }
    return evento;
  }
  if (tipo === "mapa") return interpretarEventoMapa(obj);
  return null;
}
