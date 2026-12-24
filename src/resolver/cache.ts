import { FONTES, STATUS_METADATA, type Fonte, type StatusMetadata } from "./contract.js";

export const TTL_PADRAO_HORAS = 24;
export const TTL_MIN_HORAS = 1;
export const TTL_MAX_HORAS = 168;

const MS_POR_HORA = 3_600_000;
const FONTES_VALIDAS: ReadonlySet<string> = new Set(FONTES);
const STATUS_VALIDOS: ReadonlySet<string> = new Set(STATUS_METADATA);

/** Entrada do cache por panoId (§4.3). */
export interface EntradaCache {
  lat: number;
  lng: number;
  /** País ISO-3166 alpha-2 maiúsculo (ex.: "FR"); `null` quando ausente/inválido (inclui entradas legadas). */
  pais: string | null;
  fonte: Fonte;
  status: StatusMetadata;
  /** ISO 8601 UTC do momento da resolução. */
  ts: string;
  /** ISO 8601 UTC de expiração (`ts` + TTL). */
  expira_em: string;
}

export type EstadoCache = "hit" | "expirado" | "miss" | "corrompida";

export interface ConsultaCache {
  estado: EstadoCache;
  /** Presente em `hit` e `expirado`. */
  entrada?: EntradaCache;
}

/** Key-value bruto; validação e serialização ficam em `CacheResolver`. */
export interface CacheStorage {
  ler(panoId: string): string | null;
  gravar(panoId: string, bruto: string): void;
}

export class MemoryStorage implements CacheStorage {
  readonly #dados = new Map<string, string>();

  ler(panoId: string): string | null {
    return this.#dados.get(panoId) ?? null;
  }

  gravar(panoId: string, bruto: string): void {
    this.#dados.set(panoId, bruto);
  }

  get tamanho(): number {
    return this.#dados.size;
  }
}

export interface OpcoesCache {
  /** TTL em horas; default 24, faixa 1..168 (§4.3). */
  ttlHoras?: number;
}

export interface DadosResolucao {
  lat: number;
  lng: number;
  /** País ISO-3166 alpha-2 maiúsculo; ausente ou fora do formato vira `null`. */
  pais?: string | null;
  fonte: Fonte;
  status: StatusMetadata;
}

export class CacheResolver {
  readonly ttlHoras: number;
  readonly #storage: CacheStorage;

  constructor(storage: CacheStorage, opcoes: OpcoesCache = {}) {
    this.#storage = storage;
    this.ttlHoras = normalizarTtl(opcoes.ttlHoras ?? TTL_PADRAO_HORAS);
  }

  /**
   * Consulta sem tocar a rede.
   * - `hit`: entrada válida (`expira_em` no futuro).
   * - `expirado`: entrada válida mas vencida (devolvida para fallback offline).
   * - `miss`: ausente.
   * - `corrompida`: JSON/shape inválido ou erro de leitura; nunca lança.
   */
  get(panoId: string, agora: Date = new Date()): ConsultaCache {
    let bruto: string | null;
    try {
      bruto = this.#storage.ler(panoId);
    } catch {
      return { estado: "corrompida" };
    }
    if (bruto === null) return { estado: "miss" };

    let dados: unknown;
    try {
      dados = JSON.parse(bruto);
    } catch {
      return { estado: "corrompida" };
    }

    const entrada = validarEntrada(dados);
    if (entrada === null) return { estado: "corrompida" };

    const expiraMs = Date.parse(entrada.expira_em);
    return expiraMs > agora.getTime()
      ? { estado: "hit", entrada }
      : { estado: "expirado", entrada };
  }

  /** Grava a entrada com `ts = agora` e `expira_em = agora + ttlHoras`. */
  set(panoId: string, dados: DadosResolucao, agora: Date = new Date()): EntradaCache {
    validarDados(dados);
    const entrada: EntradaCache = {
      lat: dados.lat,
      lng: dados.lng,
      pais: normalizarPais(dados.pais),
      fonte: dados.fonte,
      status: dados.status,
      ts: agora.toISOString(),
      expira_em: new Date(agora.getTime() + this.ttlHoras * MS_POR_HORA).toISOString(),
    };
    this.#storage.gravar(panoId, JSON.stringify(entrada));
    return entrada;
  }
}

function normalizarTtl(horas: number): number {
  if (!Number.isFinite(horas)) return TTL_PADRAO_HORAS;
  return Math.min(TTL_MAX_HORAS, Math.max(TTL_MIN_HORAS, horas));
}

function validarDados(dados: DadosResolucao): void {
  if (!Number.isFinite(dados.lat) || dados.lat < -90 || dados.lat > 90) {
    throw new RangeError(`lat inválida: ${dados.lat}`);
  }
  if (!Number.isFinite(dados.lng) || dados.lng < -180 || dados.lng > 180) {
    throw new RangeError(`lng inválida: ${dados.lng}`);
  }
  if (!FONTES_VALIDAS.has(dados.fonte)) {
    throw new RangeError(`fonte inválida: ${dados.fonte}`);
  }
  if (!STATUS_VALIDOS.has(dados.status)) {
    throw new RangeError(`status inválido: ${dados.status}`);
  }
}

function normalizarPais(valor: unknown): string | null {
  return typeof valor === "string" && /^[A-Z]{2}$/.test(valor) ? valor : null;
}

function validarEntrada(valor: unknown): EntradaCache | null {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) return null;
  const e = valor as Record<string, unknown>;
  if (typeof e.lat !== "number" || !Number.isFinite(e.lat) || e.lat < -90 || e.lat > 90) return null;
  if (typeof e.lng !== "number" || !Number.isFinite(e.lng) || e.lng < -180 || e.lng > 180) return null;
  if (typeof e.fonte !== "string" || !FONTES_VALIDAS.has(e.fonte)) return null;
  if (typeof e.status !== "string" || !STATUS_VALIDOS.has(e.status)) return null;
  if (typeof e.ts !== "string" || Number.isNaN(Date.parse(e.ts))) return null;
  if (typeof e.expira_em !== "string" || Number.isNaN(Date.parse(e.expira_em))) return null;
  return {
    lat: e.lat,
    lng: e.lng,
    // Legado sem `pais` (ou com valor inválido) continua válido, com null.
    pais: normalizarPais(e.pais),
    fonte: e.fonte as Fonte,
    status: e.status as StatusMetadata,
    ts: e.ts,
    expira_em: e.expira_em,
  };
}
