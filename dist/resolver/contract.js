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
export const CONTRATO_VERSAO = 1;
/** Origem da coordenada (§4.3): rota B keyless ou entrada manual. */
export const FONTES = ["keyless-rpc", "manual"];
/** `status` de sucesso do contrato keyless: a rota B só devolve coordenada válida como OK. */
export const STATUS_METADATA = ["OK"];
