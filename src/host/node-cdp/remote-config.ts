/**
 * Configuracao remota assinada (seletores de auto-pin + aliases de rota).
 *
 * Cadeia de resolucao:
 *   1. busca o envelope `gg-assinado-v1` em `URL_CONFIG_REMOTA_PADRAO` (GitHub
 *      raw do proprio repositorio; sem telemetria e sem enviar dados);
 *   2. valida a assinatura Ed25519 com a chave fixada (`CHAVE_PUBLICA_GG`) e o
 *      schema (`validarConfigRemota`); se valido, grava no cache local;
 *   3. se a busca/verificacao falhar, usa o cache local SOMENTE se ele tambem
 *      verificar a assinatura;
 *   4. ultimo fallback: configuracao embutida vazia (`CONFIG_REMOTA_PADRAO`).
 *
 * Nunca aceita JSON sem assinatura valida, nem cache adulterado. Os aliases de
 * rota so podem reescrever prefixos para rotas canonicas conhecidas (allow-list),
 * entao um conteudo assinado nunca consegue injetar destino arbitrario.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { abrirEnvelopeAssinado, CHAVE_PUBLICA_GG } from "./assinatura.js";
import { validarSeletoresAuto, type SeletoresAuto } from "./dom.js";
import type { SnapshotTelaDom } from "../../core/tela.js";

export const URL_CONFIG_REMOTA_PADRAO =
  "https://raw.githubusercontent.com/pomoudoro/geoguessr-ggmenu/main/config/remoto.json";

/** Limite de tamanho do envelope remoto/cache (bytes). */
export const LIMITE_CONFIG_REMOTA_BYTES = 128 * 1024;

/** Prefixos canonicos que um alias remoto pode usar como destino. */
export const ROTAS_CANONICAS = [
  "/steam",
  "/quickplay",
  "/daily-challenges",
  "/challenge",
  "/multiplayer",
  "/multiplayer/duels",
  "/battle-royale",
  "/competitive",
  "/ranked",
] as const;

export interface AliasRota {
  /** Prefixo da rota real (ex.: "/novo-quickplay"). */
  de: string;
  /** Prefixo canonico de destino (um de ROTAS_CANONICAS). */
  para: string;
}

export interface ConfigRemota {
  versao: number;
  geradoEm: string | null;
  seletores: SeletoresAuto | null;
  rotas: AliasRota[];
}

export const CONFIG_REMOTA_PADRAO: ConfigRemota = {
  versao: 0,
  geradoEm: null,
  seletores: null,
  rotas: [],
};

const RE_ALIAS_DE = /^\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/;
const MAX_ALIASES = 32;

export function normalizarRotasRemotas(bruto: unknown): AliasRota[] | null {
  if (bruto === undefined || bruto === null) return [];
  if (!Array.isArray(bruto) || bruto.length > MAX_ALIASES) return null;
  const out: AliasRota[] = [];
  const vistos = new Set<string>();
  for (const item of bruto) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) return null;
    const o = item as Record<string, unknown>;
    if (typeof o.de !== "string" || typeof o.para !== "string") return null;
    const de = o.de.trim();
    const para = o.para.trim();
    if (de.length < 2 || de.length > 120) return null;
    if (!RE_ALIAS_DE.test(de) || de.includes("..") || de.includes("//")) return null;
    if (!(ROTAS_CANONICAS as readonly string[]).includes(para)) return null;
    if (vistos.has(de)) return null;
    vistos.add(de);
    out.push({ de, para });
  }
  return out;
}

/** Valida o payload da config remota (puro). Qualquer campo invalido rejeita tudo. */
export function validarConfigRemota(bruto: unknown): ConfigRemota | null {
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return null;
  const o = bruto as Record<string, unknown>;
  if (typeof o.versao !== "number" || !Number.isInteger(o.versao) || o.versao < 1 || o.versao > 1000) {
    return null;
  }
  let geradoEm: string | null = null;
  if (o.geradoEm !== undefined && o.geradoEm !== null) {
    if (typeof o.geradoEm !== "string") return null;
    const g = o.geradoEm.trim();
    if (g.length > 40 || /\s/.test(g)) return null;
    geradoEm = g === "" ? null : g;
  }
  let seletores: SeletoresAuto | null = null;
  if (o.seletores !== undefined && o.seletores !== null) {
    seletores = validarSeletoresAuto(o.seletores);
    if (seletores === null) return null;
  }
  const rotas = normalizarRotasRemotas(o.rotas);
  if (rotas === null) return null;
  return { versao: o.versao, geradoEm, seletores, rotas };
}

export type ResultadoAbrirConfigRemota =
  | { ok: true; config: ConfigRemota; corpo: string }
  | { ok: false; motivo: string };

export function abrirConfigRemotaAssinada(
  texto: string,
  chavePublicaB64: string = CHAVE_PUBLICA_GG,
): ResultadoAbrirConfigRemota {
  const env = abrirEnvelopeAssinado(texto, chavePublicaB64);
  if (!env.ok) return { ok: false, motivo: env.motivo };
  const config = validarConfigRemota(env.json);
  if (config === null) return { ok: false, motivo: "config-invalida" };
  return { ok: true, config, corpo: env.corpo };
}

/** Reescreve o inicio de uma rota (path/rota relativa) conforme os aliases. */
export function reescreverRota(rota: string, rotas: readonly AliasRota[]): string {
  if (typeof rota !== "string" || rota === "" || rotas.length === 0) return rota;
  for (const a of rotas) {
    if (rota === a.de) return a.para;
    if (rota.startsWith(a.de + "/") || rota.startsWith(a.de + "?")) {
      return a.para + rota.slice(a.de.length);
    }
  }
  return rota;
}

/** Reescreve a rota dentro de um href relativo (`/x`) ou absoluto (`https://host/x`). */
export function reescreverHref(href: string, rotas: readonly AliasRota[]): string {
  if (typeof href !== "string" || href === "" || rotas.length === 0) return href;
  if (href.startsWith("/")) return reescreverRota(href, rotas);
  const m = /^([a-z][a-z0-9+.-]*:\/\/[^/]+)(\/.*)?$/i.exec(href);
  if (m === null) return href;
  const base = m[1] ?? "";
  const caminho = m[2];
  if (caminho === undefined) return href;
  return base + reescreverRota(caminho, rotas);
}

/**
 * Aplica os aliases remotos ao snapshot antes da classificacao/autoplay:
 * `rota`, `href` e `href` dos botoes passam a usar o prefixo canonico, sem
 * alterar texto, posicoes ou qualquer outro campo. Sem aliases, devolve o
 * proprio snapshot (sem copia).
 */
export function aplicarRotasRemotas(snapshot: SnapshotTelaDom, rotas: readonly AliasRota[]): SnapshotTelaDom {
  if (rotas.length === 0) return snapshot;
  const rota = reescreverRota(snapshot.rota, rotas);
  const href = reescreverHref(snapshot.href, rotas);
  const botoes = snapshot.botoes.map((b) => {
    if (typeof b.href !== "string" || b.href === "") return b;
    const novo = reescreverHref(b.href, rotas);
    return novo === b.href ? b : { ...b, href: novo };
  });
  if (rota === snapshot.rota && href === snapshot.href && botoes.every((b, i) => b === snapshot.botoes[i])) {
    return snapshot;
  }
  return { ...snapshot, rota, href, botoes };
}

export type ResultadoCacheConfigRemota =
  | { ok: true; config: ConfigRemota; corpo: string }
  | { ok: false; motivo: string };

/** Le e verifica o cache local (`cachePath`). Nunca aceita cache sem assinatura valida. */
export function lerConfigRemotaCache(
  cachePath: string,
  chavePublicaB64: string = CHAVE_PUBLICA_GG,
): ResultadoCacheConfigRemota {
  try {
    if (!existsSync(cachePath)) return { ok: false, motivo: "cache-ausente" };
    const buf = readFileSync(cachePath);
    if (buf.length > LIMITE_CONFIG_REMOTA_BYTES) return { ok: false, motivo: "cache-grande" };
    const r = abrirConfigRemotaAssinada(buf.toString("utf8"), chavePublicaB64);
    if (!r.ok) return { ok: false, motivo: `cache-${r.motivo}` };
    return { ok: true, config: r.config, corpo: r.corpo };
  } catch {
    return { ok: false, motivo: "cache-ilegivel" };
  }
}

/** Grava o envelope verificado no cache local (escrita atomica via arquivo temporario). */
export function salvarConfigRemotaCache(cachePath: string, envelopeTexto: string): boolean {
  try {
    mkdirSync(dirname(cachePath), { recursive: true });
    const tmp = `${cachePath}.tmp-${process.pid}-${Date.now()}`;
    writeFileSync(tmp, envelopeTexto, "utf8");
    renameSync(tmp, cachePath);
    return true;
  } catch {
    return false;
  }
}

export type ResultadoBuscaConfigRemota =
  | { ok: true; config: ConfigRemota; texto: string }
  | { ok: false; motivo: string };

/** Busca o envelope remoto (GET unico, timeout, limite de bytes) e verifica assinatura/schema. */
export async function buscarConfigRemota(opcoes: {
  fetchImpl: typeof fetch;
  url: string;
  timeoutMs?: number;
  chavePublicaB64?: string;
}): Promise<ResultadoBuscaConfigRemota> {
  const url = opcoes.url;
  if (typeof url !== "string" || !/^https?:\/\//i.test(url) || url.length > 400) {
    return { ok: false, motivo: "url-invalida" };
  }
  const timeoutMs = opcoes.timeoutMs ?? 4000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await opcoes.fetchImpl(url, {
      method: "GET",
      headers: { accept: "application/json", "user-agent": "GeoGuessrMenu" },
      signal: ctrl.signal,
    });
    if (!resp.ok) return { ok: false, motivo: `http-${resp.status}` };
    const texto = await resp.text();
    if (texto.length > LIMITE_CONFIG_REMOTA_BYTES) return { ok: false, motivo: "resposta-grande" };
    const r = abrirConfigRemotaAssinada(texto, opcoes.chavePublicaB64 ?? CHAVE_PUBLICA_GG);
    if (!r.ok) return { ok: false, motivo: r.motivo };
    return { ok: true, config: r.config, texto };
  } catch (erro) {
    const nome = erro !== null && typeof erro === "object" && "name" in erro ? String((erro as { name?: unknown }).name) : "";
    return { ok: false, motivo: nome === "AbortError" ? "timeout" : "rede" };
  } finally {
    clearTimeout(timer);
  }
}

export interface ResultadoConfigRemota {
  config: ConfigRemota;
  fonte: "remota" | "cache" | "padrao";
  /** Motivo da falha na busca remota (quando nao veio da rede). */
  motivo: string | null;
  /** Cache local atualizado com a resposta remota. */
  cacheSalvo: boolean;
}

/**
 * Resolve a config remota: remota assinada -> cache local assinado -> padrao.
 * Nunca lanca; falha de rede/assinatura vira fallback com motivo.
 */
export async function resolverConfigRemota(opcoes: {
  fetchImpl: typeof fetch;
  url?: string;
  cachePath: string | null;
  timeoutMs?: number;
  chavePublicaB64?: string;
}): Promise<ResultadoConfigRemota> {
  const chave = opcoes.chavePublicaB64 ?? CHAVE_PUBLICA_GG;
  const busca = await buscarConfigRemota({
    fetchImpl: opcoes.fetchImpl,
    url: opcoes.url ?? URL_CONFIG_REMOTA_PADRAO,
    timeoutMs: opcoes.timeoutMs,
    chavePublicaB64: chave,
  });
  if (busca.ok) {
    const cacheSalvo = opcoes.cachePath !== null ? salvarConfigRemotaCache(opcoes.cachePath, busca.texto) : false;
    return { config: busca.config, fonte: "remota", motivo: null, cacheSalvo };
  }
  if (opcoes.cachePath !== null) {
    const cache = lerConfigRemotaCache(opcoes.cachePath, chave);
    if (cache.ok) return { config: cache.config, fonte: "cache", motivo: busca.motivo, cacheSalvo: false };
  }
  return { config: CONFIG_REMOTA_PADRAO, fonte: "padrao", motivo: busca.motivo, cacheSalvo: false };
}
