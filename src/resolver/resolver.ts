/**
 * Resolver de coordenadas por panoId (keyless).
 *
 * Fluxo:
 *  1. Valida a requisição (`v === 1`, `tipo === "resolve"`) e normaliza o
 *     `panoId` (canônico de 22 chars ou hex-ASCII de 44); inválido ->
 *     BAD_PANOID sem rede.
 *  2. Consulta o cache: `hit` devolve a entrada sem rede (fonte original,
 *     confiança da fonte). `expirado` guarda a entrada para fallback;
 *     `miss`/`corrompida` seguem sem fallback.
 *  3. `RateLimiter` (injetável; default `new RateLimiter()`):
 *     `await limiter.adquirir(1)` -> `fetchRotaB` (rota B keyless, única
 *     fonte de rede). Se `OVER_QUERY_LIMIT`: `await limiter.registrarErroQuota()`
 *     e tenta mais UMA vez. Chamadas concorrentes do mesmo `panoId` fazem
 *     single-flight: compartilham uma única busca/retentativas/cache.
 *  4. Sucesso: `registrarSucesso()`, grava no cache, devolve RespostaOk
 *     (`cache:"miss"`, `ts = agora.toISOString()`) e registra uma linha via
 *     `log` (só em sucesso).
 *  5. Falha: se `fallbackExpirado !== false` e havia entrada `expirado`,
 *     devolve-a como `cache:"hit"` com `confianca = confiancaPorFonte(fonte) * 0.5`;
 *     senão devolve o erro da última tentativa.
 *  6. Exceção inesperada interna -> RespostaErro TIMEOUT (o contrato não tem
 *     código INTERNAL); `resolver()` nunca lança.
 *
 * `confianca` (§4.3, heurística local): 0.9 = rota B keyless
 * (`keyless-rpc`), 0.5 = entrada `manual`; entrada expirada usada em fallback
 * vale `confiancaPorFonte(fonte) * 0.5`.
 *
 * No `cache:"hit"`, `ts` é o `ts` gravado na entrada (momento da resolução).
 * Sem imports de runtime Node e sem leitura de ambiente (bundleável para browser).
 */

import type { CacheResolver } from "./cache.js";
import {
  CONTRATO_VERSAO,
  type ErroCodigo,
  type Fonte,
  type RequisicaoResolve,
  type RespostaErro,
  type RespostaResolve,
} from "./contract.js";
import { fetchRotaB, fetchRotaC, type ResultadoMetadata } from "./metadata-client.js";
import { normalizePanoId } from "./pano.js";
import { RateLimiter } from "./ratelimit.js";

export interface OpcoesResolver {
  cache: CacheResolver;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  /** Relógio injetável (testes); default `() => new Date()`. */
  relogio?: () => Date;
  /** Usa entrada expirada do cache quando a rede falha; default `true`. */
  fallbackExpirado?: boolean;
  log?: (linha: Record<string, unknown>) => void;
  /** Rate limiter injetável (testes); default `new RateLimiter()`. */
  rateLimiter?: RateLimiter;
  /** Retentativas para UPSTREAM/TIMEOUT (default 2, ou seja, ate 3 tentativas). */
  retries?: number;
  /** Base do backoff exponencial entre retentativas em ms (default 250). */
  retryBaseMs?: number;
  /** Soneca injetável (testes); default `setTimeout`. */
  dormir?: (ms: number) => Promise<void>;
  /** Diagnostico de cada tentativa (status/motivo); nunca substitui o `log` de sucesso. */
  logTentativa?: (linha: Record<string, unknown>) => void;
  /** RNG injetavel para o jitter do backoff; default `Math.random`. */
  aleatorio?: () => number;
  /** Tenta a rota publica alternativa (photometa/v1) quando a rota B falha; default `true`. */
  rotasFallback?: boolean;
}

const MAX_RETRIES_PADRAO = 2;
const RETRY_BASE_MS_PADRAO = 250;
const RETRY_BACKOFF_MAX_MS = 3000;

function dormirPadrao(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function deveRetentar(erro: ErroCodigo): boolean {
  return erro === "UPSTREAM" || erro === "TIMEOUT";
}

/** Fator aplicado à confiança da entrada expirada usada em fallback offline. */
const FATOR_CONFIANCA_FALLBACK_EXPIRADO = 0.5;

/** Confiança heurística local por fonte (§4.3). */
export function confiancaPorFonte(fonte: Fonte): number {
  switch (fonte) {
    case "keyless-rpc":
      return 0.9;
    case "manual":
      return 0.5;
  }
}

function respostaErro(reqId: number, erro: ErroCodigo, latencia_ms: number): RespostaErro {
  return { v: CONTRATO_VERSAO, reqId, ok: false, erro, latencia_ms };
}

interface ResultadoRede {
  tentativa: ResultadoMetadata;
  ts: string;
  latencia_ms: number;
}

export class Resolver {
  readonly #cache: CacheResolver;
  readonly #fetchImpl: typeof fetch | undefined;
  readonly #timeoutMs: number | undefined;
  readonly #relogio: () => Date;
  readonly #fallbackExpirado: boolean;
  readonly #log: ((linha: Record<string, unknown>) => void) | undefined;
  readonly #rateLimiter: RateLimiter;
  readonly #retries: number;
  readonly #retryBaseMs: number;
  readonly #dormir: (ms: number) => Promise<void>;
  readonly #logTentativa: ((linha: Record<string, unknown>) => void) | undefined;
  readonly #aleatorio: () => number;
  readonly #rotasFallback: boolean;
  /** Single-flight por panoId: resolve uma vez para chamadas concorrentes do mesmo pano. */
  readonly #voos = new Map<string, Promise<ResultadoRede>>();

  constructor(opcoes: OpcoesResolver) {
    this.#cache = opcoes.cache;
    this.#fetchImpl = opcoes.fetchImpl;
    this.#timeoutMs = opcoes.timeoutMs;
    this.#relogio = opcoes.relogio ?? (() => new Date());
    this.#fallbackExpirado = opcoes.fallbackExpirado !== false;
    this.#log = opcoes.log;
    this.#rateLimiter = opcoes.rateLimiter ?? new RateLimiter();
    const retries = opcoes.retries;
    this.#retries =
      typeof retries === "number" && Number.isFinite(retries)
        ? Math.min(4, Math.max(0, Math.trunc(retries)))
        : MAX_RETRIES_PADRAO;
    const base = opcoes.retryBaseMs;
    this.#retryBaseMs =
      typeof base === "number" && Number.isFinite(base) && base >= 0 ? base : RETRY_BASE_MS_PADRAO;
    this.#dormir = opcoes.dormir ?? dormirPadrao;
    this.#logTentativa = opcoes.logTentativa;
    this.#aleatorio = opcoes.aleatorio ?? Math.random;
    this.#rotasFallback = opcoes.rotasFallback !== false;
  }

  #jitter01(): number {
    try {
      const r = this.#aleatorio();
      return Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0;
    } catch {
      return 0;
    }
  }

  async resolver(req: RequisicaoResolve): Promise<RespostaResolve> {
    const inicio = performance.now();
    const medir = (): number => Math.max(0, Math.round(performance.now() - inicio));
    let reqId = 0;

    try {
      // 1. Validação da requisição e normalização do panoId.
      const bruta = req as unknown;
      if (typeof bruta !== "object" || bruta === null) {
        return respostaErro(reqId, "BAD_PANOID", medir());
      }
      const r = bruta as { v?: unknown; tipo?: unknown; panoId?: unknown; reqId?: unknown };
      if (typeof r.reqId === "number") reqId = r.reqId;
      if (r.v !== CONTRATO_VERSAO || r.tipo !== "resolve" || typeof r.panoId !== "string") {
        return respostaErro(reqId, "BAD_PANOID", medir());
      }
      const panoId = normalizePanoId(r.panoId);
      if (panoId === null) {
        return respostaErro(reqId, "BAD_PANOID", medir());
      }

      // 2. Cache: hit válido devolve sem rede.
      const agora = this.#relogio();
      const consulta = this.#cache.get(panoId, agora);
      if (consulta.estado === "hit" && consulta.entrada !== undefined) {
        const entrada = consulta.entrada;
        return {
          v: CONTRATO_VERSAO,
          reqId,
          ok: true,
          panoId,
          lat: entrada.lat,
          lng: entrada.lng,
          pais: entrada.pais ?? null,
          fonte: entrada.fonte,
          latencia_ms: medir(),
          cache: "hit",
          confianca: confiancaPorFonte(entrada.fonte),
          status: entrada.status,
          ts: entrada.ts,
        };
      }
      const entradaExpirada = consulta.estado === "expirado" ? consulta.entrada : undefined;

      // 3. Rede: rota B keyless, com rate limit, uma retentativa em quota,
      //    ate `#retries` retentativas com backoff+jitter em UPSTREAM/TIMEOUT
      //    e single-flight por panoId (chamadas concorrentes do mesmo pano
      //    compartilham uma unica busca/cache/log de rede).
      const rede = await this.#resolverNaRede(panoId, agora);
      const tentativa = rede.tentativa;

      // 4. Sucesso: ja gravado no cache e logado uma unica vez pelo voo; responde.
      if (tentativa.ok) {
        const { lat, lng, fonte, status, pais } = tentativa;
        const latencia_ms = rede.latencia_ms;
        const ts = rede.ts;
        const confianca = confiancaPorFonte(fonte);
        return {
          v: CONTRATO_VERSAO,
          reqId,
          ok: true,
          panoId,
          lat,
          lng,
          pais,
          fonte,
          latencia_ms,
          cache: "miss",
          confianca,
          status,
          ts,
        };
      }

      // 5. Falha: fallback offline para entrada expirada, senão erro.
      if (this.#fallbackExpirado && entradaExpirada !== undefined) {
        return {
          v: CONTRATO_VERSAO,
          reqId,
          ok: true,
          panoId,
          lat: entradaExpirada.lat,
          lng: entradaExpirada.lng,
          pais: entradaExpirada.pais ?? null,
          fonte: entradaExpirada.fonte,
          latencia_ms: medir(),
          cache: "hit",
          confianca: confiancaPorFonte(entradaExpirada.fonte) * FATOR_CONFIANCA_FALLBACK_EXPIRADO,
          status: entradaExpirada.status,
          ts: entradaExpirada.ts,
        };
      }

      return respostaErro(reqId, tentativa.erro, medir());
    } catch {
      // 6. Exceção inesperada (relógio/cache/storage/limiter): nunca lançar.
      return respostaErro(reqId, "TIMEOUT", medir());
    }
  }

  /** Single-flight: chamadas concorrentes do mesmo pano aguardam o mesmo voo. */
  async #resolverNaRede(panoId: string, agora: Date): Promise<ResultadoRede> {
    const existente = this.#voos.get(panoId);
    if (existente !== undefined) return existente;
    const voo = this.#executarNaRede(panoId, agora);
    this.#voos.set(panoId, voo);
    try {
      return await voo;
    } finally {
      if (this.#voos.get(panoId) === voo) this.#voos.delete(panoId);
    }
  }

  async #executarNaRede(panoId: string, agora: Date): Promise<ResultadoRede> {
    const inicio = performance.now();
    const limiter = this.#rateLimiter;
    await limiter.adquirir(1);
    const registrarTentativa = (
      n: number,
      t: ResultadoMetadata,
      retentando: boolean,
      rota: "b" | "c" = "b",
    ): void => {
      if (this.#logTentativa === undefined) return;
      try {
        this.#logTentativa({
          ts: this.#relogio().toISOString(),
          panoId,
          tentativa: n,
          rota,
          ok: t.ok,
          erro: t.ok ? null : t.erro,
          status: t.ok ? null : (t.status ?? null),
          motivo: t.ok ? null : (t.motivo ?? null),
          retentando,
        });
      } catch {
        /* diagnostico nunca quebra a resolucao */
      }
    };
    let nTentativa = 0;
    let tentativa = await this.#buscarRotaB(panoId);
    registrarTentativa(
      nTentativa,
      tentativa,
      !tentativa.ok &&
        (tentativa.erro === "OVER_QUERY_LIMIT" || (deveRetentar(tentativa.erro) && this.#retries > 0)),
    );
    if (!tentativa.ok && tentativa.erro === "OVER_QUERY_LIMIT") {
      await limiter.registrarErroQuota();
      nTentativa++;
      tentativa = await this.#buscarRotaB(panoId);
      registrarTentativa(nTentativa, tentativa, !tentativa.ok && deveRetentar(tentativa.erro));
    }
    let usadas = 0;
    while (!tentativa.ok && deveRetentar(tentativa.erro) && usadas < this.#retries) {
      usadas++;
      const exponencial = Math.min(RETRY_BACKOFF_MAX_MS, this.#retryBaseMs * 2 ** (usadas - 1));
      const esperaMs = Math.max(0, Math.round(exponencial * (0.75 + 0.5 * this.#jitter01())));
      if (esperaMs > 0) await this.#dormir(esperaMs);
      await limiter.adquirir(1);
      nTentativa++;
      tentativa = await this.#buscarRotaB(panoId);
      registrarTentativa(nTentativa, tentativa, !tentativa.ok && usadas < this.#retries);
    }
    // Fallback free: se a rota B (GetMetadata) falhou (inclusive quota/upstream/timeout),
    // tenta a rota publica alternativa photometa/v1 antes de cair no cache expirado.
    if (!tentativa.ok && this.#rotasFallback) {
      await limiter.adquirir(1);
      nTentativa++;
      const alternativa = await this.#buscarRotaC(panoId);
      registrarTentativa(nTentativa, alternativa, false, "c");
      if (alternativa.ok) tentativa = alternativa;
    }
    const ts = agora.toISOString();
    const latencia_ms = Math.max(0, Math.round(performance.now() - inicio));
    if (tentativa.ok) {
      limiter.registrarSucesso();
      const { lat, lng, fonte, status, pais } = tentativa;
      this.#cache.set(panoId, { lat, lng, fonte, status, pais }, agora);
      const confianca = confiancaPorFonte(fonte);
      try {
        this.#log?.({ ts, panoId, lat, lng, pais, fonte, latencia_ms, cache: "miss", confianca });
      } catch {
        // Log é observabilidade: callback que lança não invalida a resolução.
      }
    }
    return { tentativa, ts, latencia_ms };
  }

  #buscarRotaB(panoId: string): Promise<ResultadoMetadata> {
    return fetchRotaB({ panoId, fetchImpl: this.#fetchImpl, timeoutMs: this.#timeoutMs });
  }

  #buscarRotaC(panoId: string): Promise<ResultadoMetadata> {
    return fetchRotaC({ panoId, fetchImpl: this.#fetchImpl, timeoutMs: this.#timeoutMs });
  }
}
