/**
 * Contrato Resolver <-> Core (keyless).
 *
 * Requisição (Core -> Resolver):
 *   { v: 1, tipo: "resolve", panoId, reqId }
 *
 * Resposta OK:
 *   { v: 1, reqId, ok: true, panoId, lat, lng, pais, fonte, latencia_ms, cache, confianca, status, ts }
 *
 * Resposta de erro:
 *   { v: 1, reqId, ok: false, erro, latencia_ms }
 *
 * O Resolver é 100% keyless: as fontes de rede são rotas públicas do Maps sem
 * API key (rota B `GetMetadata` RPC e fallback rota C `photometa/v1`).
 * `manual` cobre entradas postas no cache pelo Core.
 */

export const CONTRATO_VERSAO = 1 as const;

export type VersaoContrato = typeof CONTRATO_VERSAO;

/** Origem da coordenada (§4.3): rota B keyless ou entrada manual. */
export const FONTES = ["keyless-rpc", "manual"] as const;
export type Fonte = (typeof FONTES)[number];

/** `status` de sucesso do contrato keyless: a rota B só devolve coordenada válida como OK. */
export const STATUS_METADATA = ["OK"] as const;
export type StatusMetadata = (typeof STATUS_METADATA)[number];

/** Códigos de erro do contrato (§4.3, keyless). */
export type ErroCodigo =
  | "OVER_QUERY_LIMIT"
  | "NOT_FOUND"
  | "TIMEOUT"
  | "BAD_PANOID"
  | "UPSTREAM";

/**
 * Cache do ponto de vista da resposta: `hit` = entrada válida usada;
 * `miss` = refetch (ausente, expirada ou corrompida).
 */
export type CacheResposta = "hit" | "miss";

export interface RequisicaoResolve {
  v: VersaoContrato;
  tipo: "resolve";
  panoId: string;
  reqId: number;
}

export interface RespostaOk {
  v: VersaoContrato;
  reqId: number;
  ok: true;
  panoId: string;
  lat: number;
  lng: number;
  /**
   * País em ISO-3166 alpha-2 maiúsculo (ex.: "FR"), extraído do mesmo corpo
   * da rota B (`[1][0][5][0][1][4]`). `null` quando ausente ou inválido;
   * nunca é motivo de erro.
   */
  pais: string | null;
  fonte: Fonte;
  /** Medido no Resolver: início do tratamento da requisição até a resposta ao Core. */
  latencia_ms: number;
  cache: CacheResposta;
  /** 0.9 = rota B keyless (`keyless-rpc`); 0.5 = entrada `manual`; expirado em fallback ×0.5. */
  confianca: number;
  status: StatusMetadata;
  /** ISO 8601 UTC, ex.: "2026-12-16T14:02:11Z". */
  ts: string;
}

export interface RespostaErro {
  v: VersaoContrato;
  reqId: number;
  ok: false;
  erro: ErroCodigo;
  latencia_ms: number;
}

export type RespostaResolve = RespostaOk | RespostaErro;
