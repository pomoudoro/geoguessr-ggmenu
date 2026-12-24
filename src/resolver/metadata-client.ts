/**
 * Cliente da rota B do Resolver: `GetMetadata` keyless
 * (RPC interno do Maps; shape medido na Fase 0,
 * `evidence/2026-12-16/fase0-anexos.txt` §3). Única fonte de rede: sem key.
 *
 * Mapeamento de erros para `ErroCodigo` (contract.ts):
 *  - timeout (AbortController, default 10 s) ou erro de rede -> TIMEOUT.
 *  - HTTP 429 -> OVER_QUERY_LIMIT.
 *  - qualquer outro HTTP != 200 (403, 5xx, etc.) -> UPSTREAM.
 *  - HTTP 200: o prefixo anti-XSSI `)]}'` é removido antes do JSON.parse.
 *  - JSON inválido, shape ausente (`[1][0][5][0][1][0]` = `[_,_,lat,lng]`
 *    com números finitos) ou coordenadas não finitas -> UPSTREAM.
 *  - país = `[1][0][5][0][1][4]` se string `/^[A-Z]{2}$/`, senão null (panos
 *    sem token de país, ex.: 1B5eQeo_WrfGr4lLaZpoug, são válidos).
 *
 * Probe único de 2026-12-17 com panoId inexistente `AAAAAAAAAAAAAAAAAAAAAA`
 * (`evidence/2026-12-16/fase1/probe-pano-desconhecido.txt`): HTTP 200 com
 * corpo `[[0],[[[2],[2,"AAAA…"],null,…,["<jwt>"]]]]` — sem coordenadas e sem
 * marcador textual de "não encontrado". O corpo não indica claramente
 * NOT_FOUND, então shape ausente continua mapeado para UPSTREAM (não há
 * distinção confiável entre pano inexistente e resposta degradada).
 *
 * `latencia_ms` é medido internamente (performance.now) como inteiro >= 0.
 */

import type { ErroCodigo, Fonte, StatusMetadata } from "./contract.js";

export type ResultadoMetadata =
  | {
      ok: true;
      lat: number;
      lng: number;
      status: StatusMetadata;
      fonte: Fonte;
      pais: string | null;
      latencia_ms: number;
      /** Rota publica que respondeu: `b` (GetMetadata RPC) ou `c` (photometa/v1). */
      rota?: "b" | "c";
    }
  | {
      ok: false;
      erro: ErroCodigo;
      latencia_ms: number;
      /** HTTP status quando houve resposta; ausente em timeout/rede. */
      status?: number;
      /** Classificacao da falha: `http` (status != 200), `shape` (corpo invalido) ou `rede`. */
      motivo?: "http" | "shape" | "rede" | "quota";
    };

export interface OpcoesRotaB {
  panoId: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export const URL_ROTA_B =
  "https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata";
/**
 * Rota C keyless (fallback publico): `photometa/v1` do Google Maps, o mesmo
 * endpoint que o web app usa para metadados por panoId. Devolve o mesmo shape
 * da rota B (coords em `[1][0][5][0][1][0]`, pais em `[1][0][5][0][1][4]`).
 */
export const URL_ROTA_C_BASE =
  "https://www.google.com/maps/photometa/v1?authuser=0&hl=en&gl=us&pb=";
export const ROTA_C_PB_PREFIXO =
  "!1m4!1smaps_sv.tactile!11m2!2m1!1b1!2m2!1sen!2sus!3m3!1m2!1e2!2s";
export const ROTA_C_PB_SUFIXO =
  "!4m57!1e1!1e2!1e3!1e4!1e5!1e6!1e8!1e12!2m1!1e1!4m1!1i48!5m1!1e1!5m1!1e2!6m1!1e1!6m1!1e2" +
  "!9m36!1m3!1e2!2b1!3e2!1m3!1e2!2b0!3e3!1m3!1e3!2b1!3e2!1m3!1e3!2b0!3e3!1m3!1e8!2b0!3e3" +
  "!1m3!1e1!2b0!3e3!1m3!1e4!2b0!3e3!1m3!1e10!2b1!3e2!1m3!1e10!2b0!3e3";
const TIMEOUT_PADRAO_MS = 10_000;

type SaidaFetch =
  | { tipo: "resposta"; status: number; texto: string }
  | { tipo: "timeout" }
  | { tipo: "rede" };

function medirMs(inicio: number): number {
  return Math.max(0, Math.round(performance.now() - inicio));
}

async function requisitar(
  url: string,
  init: RequestInit,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<SaidaFetch> {
  const controlador = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<SaidaFetch>((resolve) => {
    timer = setTimeout(() => {
      controlador.abort();
      resolve({ tipo: "timeout" });
    }, timeoutMs);
  });
  const pedido = (async (): Promise<SaidaFetch> => {
    try {
      const resp = await fetchImpl(url, { ...init, signal: controlador.signal });
      const texto = await resp.text();
      return { tipo: "resposta", status: resp.status, texto };
    } catch {
      return { tipo: "rede" };
    }
  })();
  try {
    return await Promise.race([pedido, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function parseJson(texto: string): unknown {
  try {
    return JSON.parse(texto) as unknown;
  } catch {
    return undefined;
  }
}

function removerPrefixoXssi(texto: string): string {
  const t = texto.trimStart();
  if (!t.startsWith(")]}'")) return texto;
  const quebra = t.indexOf("\n");
  if (quebra !== -1) return t.slice(quebra + 1);
  return t.slice(4).replace(/^,\s*/, "");
}

function pegarIndice(valor: unknown, indices: readonly number[]): unknown {
  let atual = valor;
  for (const i of indices) {
    if (!Array.isArray(atual)) return undefined;
    atual = atual[i];
  }
  return atual;
}

/**
 * Extrai `{lat, lng, pais}` do corpo cru da rota B (com ou sem prefixo
 * anti-XSSI). Devolve `null` para JSON inválido, shape ausente, coordenadas
 * não finitas ou raiz que não seja array.
 */
export function extrairCoordenadasRotaB(
  texto: string,
): { lat: number; lng: number; pais: string | null } | null {
  const json = parseJson(removerPrefixoXssi(texto));
  if (!Array.isArray(json)) return null;
  const coord = pegarIndice(json, [1, 0, 5, 0, 1, 0]);
  if (!Array.isArray(coord)) return null;
  const lat: unknown = coord[2];
  const lng: unknown = coord[3];
  if (
    typeof lat !== "number" ||
    !Number.isFinite(lat) ||
    typeof lng !== "number" ||
    !Number.isFinite(lng)
  ) {
    return null;
  }

  const tokenPais = pegarIndice(json, [1, 0, 5, 0, 1, 4]);
  const pais = typeof tokenPais === "string" && /^[A-Z]{2}$/.test(tokenPais) ? tokenPais : null;
  return { lat, lng, pais };
}

/** Monta a URL da rota C keyless para um panoId canonico. */
export function montarUrlRotaC(panoId: string): string {
  return `${URL_ROTA_C_BASE}${ROTA_C_PB_PREFIXO}${encodeURIComponent(panoId)}${ROTA_C_PB_SUFIXO}`;
}

/** Rota C (photometa/v1, GET keyless). Mesmo mapeamento de erro da rota B. */
export async function fetchRotaC(opts: OpcoesRotaB): Promise<ResultadoMetadata> {
  const inicio = performance.now();
  const saida = await requisitar(
    montarUrlRotaC(opts.panoId),
    {
      method: "GET",
      headers: {
        accept: "application/json",
        Referer: "https://www.google.com/maps/",
      },
    },
    opts.fetchImpl ?? fetch,
    opts.timeoutMs ?? TIMEOUT_PADRAO_MS,
  );
  const latencia_ms = medirMs(inicio);
  if (saida.tipo !== "resposta") return { ok: false, erro: "TIMEOUT", latencia_ms, motivo: "rede" };
  if (saida.status === 429) {
    return { ok: false, erro: "OVER_QUERY_LIMIT", latencia_ms, status: saida.status, motivo: "quota" };
  }
  if (saida.status !== 200) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "http" };
  }
  const dados = extrairCoordenadasRotaB(saida.texto);
  if (dados === null) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "shape" };
  }
  return {
    ok: true,
    lat: dados.lat,
    lng: dados.lng,
    status: "OK",
    fonte: "keyless-rpc",
    pais: dados.pais,
    latencia_ms,
    rota: "c",
  };
}

export async function fetchRotaB(opts: OpcoesRotaB): Promise<ResultadoMetadata> {
  const inicio = performance.now();
  const body =
    `[["apiv3",null,null,null,"US",null,null,null,null,null,[[0]]],["en","US"],` +
    `[[[2,${JSON.stringify(opts.panoId)}]]],[6]]`;
  const saida = await requisitar(
    URL_ROTA_B,
    {
      method: "POST",
      headers: {
        "content-type": "application/json+protobuf",
        "x-user-agent": "grpc-web-javascript/0.1",
        Referer: "https://www.google.com/maps/",
      },
      body,
    },
    opts.fetchImpl ?? fetch,
    opts.timeoutMs ?? TIMEOUT_PADRAO_MS,
  );
  const latencia_ms = medirMs(inicio);

  if (saida.tipo !== "resposta") return { ok: false, erro: "TIMEOUT", latencia_ms, motivo: "rede" };
  if (saida.status === 429) {
    return { ok: false, erro: "OVER_QUERY_LIMIT", latencia_ms, status: saida.status, motivo: "quota" };
  }
  if (saida.status !== 200) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "http" };
  }

  const dados = extrairCoordenadasRotaB(saida.texto);
  if (dados === null) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "shape" };
  }
  return {
    ok: true,
    lat: dados.lat,
    lng: dados.lng,
    status: "OK",
    fonte: "keyless-rpc",
    pais: dados.pais,
    latencia_ms,
    rota: "b",
  };
}
