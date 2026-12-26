/**
 * Contrato compartilhado dos hooks de main world (host CDP + extensao).
 *
 * Puro e browser-safe: sem `node:*`, sem DOM/rede. Os tipos daqui atravessam
 * a fronteira pagina -> host pelo binding `Runtime.addBinding` (JSON) e pelo
 * canal `gg-ext-v1` da extensao.
 */

export const HOOKS_VERSAO = 1 as const;
export const HOOKS_MARCA = "__GG_HOOKS__" as const;
export const HOOKS_CONFIG_GLOBAL = "__GG_HOOKS_CONFIG__" as const;

export interface HooksConfig {
  /** Observa frames recebidos de WebSocket (panoId/meta/eventos). */
  ws: boolean;
  /** Instrumenta fetch/XMLHttpRequest (corpos de health, respostas e URLs). */
  fetch: boolean;
  /** Instrumenta `google.maps`/StreetViewPanorama no boot (Fase 3). */
  maps: boolean;
  /** Permite envio sintetico por WebSocket (Fase 4). */
  wsSend: boolean;
  /** Adaptadores genericos para clones open-source (OpenGuessr etc.). */
  clones: boolean;
  /** Limite de caracteres de um frame WS analisado. */
  maxFrameChars: number;
  /** Limite de caracteres de um corpo de resposta analisado. */
  maxTexto: number;
}

export interface HooksConfigParcial {
  ws?: unknown;
  fetch?: unknown;
  maps?: unknown;
  wsSend?: unknown;
  clones?: unknown;
  maxFrameChars?: unknown;
  maxTexto?: unknown;
}

export interface HooksRecursos {
  ws: boolean;
  fetch: boolean;
  xhr: boolean;
  maps: boolean;
  /** `config.wsSend` ligado e hook de WebSocket instalado (Fase 4). */
  wsSend: boolean;
  clones: boolean;
}

export interface EventoHookPronto {
  tipo: "pronto";
  versao: number;
  origem: string;
  config: HooksConfig;
  recursos: HooksRecursos;
}

export interface EventoHookPano {
  tipo: "pano";
  panoId: string;
  origem: string;
  rodada?: number;
  total?: number;
  modo?: string;
}

/** Frame bruto de WebSocket (recebido ou enviado pelo jogo), texto JSON. */
export interface EventoHookWs {
  tipo: "ws";
  direcao: "recebido" | "enviado";
  dados: string;
  /** Origem/path da conexao (sem query string). */
  url?: string;
}

/** Resposta de API do jogo (fetch/XHR) observada no main world. */
export interface EventoHookApi {
  tipo: "api";
  origem: "fetch" | "xhr";
  /** URL sem query string/hash (nao carrega tokens). */
  url: string;
  dados: string;
  status?: number;
}

/** Link de deslocamento do Street View (direcao relativa ao norte). */
export interface EventoHookMapaLink {
  heading: number;
  panoId?: string;
}

/**
 * Evento enxuto da instrumentacao `google.maps`/StreetViewPanorama (Fase 3).
 * Sem geometria pesada: apenas estado escalar e links limitados.
 */
export interface EventoHookMapa {
  tipo: "mapa";
  tipoMapa: "panorama" | "map";
  evento: "instalado" | "pano" | "pov" | "links" | "posicao" | "centro" | "zoom";
  panoId?: string;
  heading?: number;
  pitch?: number;
  zoom?: number;
  lat?: number;
  lng?: number;
  links?: EventoHookMapaLink[];
  instancias?: number;
}

export type EventoHook =
  | EventoHookPronto
  | EventoHookPano
  | EventoHookWs
  | EventoHookApi
  | EventoHookMapa;

/**
 * Teto de caracteres de `dados` em eventos `ws`/`api`. Mantem o payload JSON
 * do binding bem abaixo de `MAX_PAYLOAD_HOOK_CHARS` mesmo com escapes.
 */
export const MAX_DADOS_EVENTO = 180_000;

/** Evento recebido pelo host (sempre com `tipo` validado). */
export type EventoHookHost = EventoHook;

const MAX_FRAME_PADRAO = 262_144;
const MAX_TEXTO_PADRAO = 700_000;

function booleano(v: unknown, padrao: boolean): boolean {
  return typeof v === "boolean" ? v : padrao;
}

function inteiroLimite(v: unknown, padrao: number, minimo: number, maximo: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return padrao;
  const n = Math.trunc(v);
  if (n < minimo || n > maximo) return padrao;
  return n;
}

export function normalizarConfigHooks(parcial?: HooksConfigParcial | null): HooksConfig {
  const p: HooksConfigParcial = parcial !== null && typeof parcial === "object" ? parcial : {};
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

export function copiarConfigHooks(cfg: HooksConfig): HooksConfig {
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
