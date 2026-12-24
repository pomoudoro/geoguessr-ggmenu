/**
 * Lógica da CLI `npm run test:resolver` (keyless).
 *
 * Roda os panos de uma fixture `{panos:[{panoId, raw?}]}` contra a ground truth
 * `raw/<panoId>.json` (wrapper da rota B keyless, `GetMetadata`) e grava:
 *  - o JSON de saída (`--out`), com uma linha por pano e o agregado;
 *  - uma linha em `<dir do out>/manifest.jsonl` com sha256/bytes do arquivo.
 *
 * Modos:
 *  - `--offline`: sem rede. O `fetch` injetado no `Resolver` é um replay da
 *    rota B: extrai o panoId do `init.body` e devolve 200 com o `body_raw` do
 *    raw correspondente; pano sem raw não chama o resolver e sai com
 *    `motivo:"raw_ausente"`.
 *  - `--online`: chama o resolver para todos os panos, inclusive os sem raw.
 *    Usa `io.fetchImpl` quando injetado (testes nunca tocam a rede real);
 *    sem injeção, o `fetch` global do ambiente.
 *
 * Ground truth (`raw/<panoId>.json`, wrapper keyless):
 * `{v:1, panoId, fonte:"keyless-rpc", recorded_at, endpoint, request_body,
 *   http_status:200, wire_bytes, body_sha256, pais, body_raw}`.
 * Válido exige `body_raw` string, `body_sha256` = sha256 de `body_raw`,
 * `http_status === 200`, `fonte === "keyless-rpc"`, `panoId` (quando string)
 * igual ao esperado, e coordenadas via `extrairCoordenadasRotaB(body_raw)`.
 *
 * Medição: `erro_m` = haversine (R = 6371000, mesma fórmula de
 * `evidence/2026-12-16/analyze.mjs`) entre a resposta do resolver e a ground
 * truth, calculado em float cheio; o campo exibido é arredondado a 2 casas.
 * `erro_vs_reveal_m` compara a resposta do resolver com o reveal do jogo
 * (`<dir da fixture>/reveals.json`, se existir e for válido), arredondado a
 * 2 casas para exibição; é registrado sem exigir < 1 m e é `null` sem reveal.
 * `aceito = ok && fonte === "keyless-rpc" && gtValida && erro_m < 1.0` (float
 * cheio). `aceite = aceitos === total && total >= 10`.
 * `p50_latencia_ms` considera apenas latências de respostas `ok === true`.
 *
 * Exit codes: 0 = `aceite`; 1 = rodou e não aceitou; 2 = erro de uso, falha de
 * leitura da fixture ou falha ao gravar saída/manifesto.
 */

import { createHash } from "node:crypto";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, normalize, relative, resolve } from "node:path";
import { CacheResolver, MemoryStorage } from "./cache.js";
import {
  CONTRATO_VERSAO,
  type CacheResposta,
  type ErroCodigo,
  type Fonte,
  type RequisicaoResolve,
  type RespostaResolve,
  type StatusMetadata,
} from "./contract.js";
import { extrairCoordenadasRotaB } from "./metadata-client.js";
import { normalizePanoId } from "./pano.js";
import { Resolver, type OpcoesResolver } from "./resolver.js";

/** Raio médio da Terra usado em `analyze.mjs` (Fase 0). */
export const R_TERRA_M = 6371000;
/** Limiar de aceite contra a ground truth (§10, Fase 1). */
export const LIMIAR_ACEITE_M = 1.0;
/** Mínimo de panos para o aceite (fixture oficial tem 10). */
export const MINIMO_PANOS_ACEITE = 10;
/** Teto de `--timeout-ms` (10 min por requisição). */
export const TIMEOUT_MAX_MS = 600_000;

export const CRITERIO_KEYLESS =
  "10/10 keyless-rpc com erro_m < 1.0 vs raw/<panoId>.json (sem API key); erro_vs_reveal_m registrado sem exigir < 1 m";

export const USO = [
  "Uso: npm run test:resolver -- --fixture <rounds.json> --out <arquivo.json>",
  "                              (--online | --offline) [--timeout-ms <int>]",
  "",
  "  --fixture <arquivo>  fixture {panos:[{panoId, raw?}]} (obrigatório)",
  "  --out <arquivo>      JSON de saída (obrigatório)",
  "  --online | --offline modo de execução, exclusivo (obrigatório)",
  "  --timeout-ms <int>   timeout por requisição, em ms (1..600000)",
  "  --help               esta mensagem",
  "",
].join("\n");

export type ModoCli = "online" | "offline";

export interface OpcoesExecucao {
  ajuda: false;
  fixture: string;
  out: string;
  modo: ModoCli;
  timeoutMs?: number;
}

export interface OpcoesAjuda {
  ajuda: true;
}

export type OpcoesCli = OpcoesExecucao | OpcoesAjuda;

export type ResultadoParseArgs =
  | { ok: true; opcoes: OpcoesCli }
  | { ok: false; erro: string };

export type MotivoGt = "raw_ausente" | "sha_invalido" | "corpo_invalido";
export type Motivo = MotivoGt | `resolver_${ErroCodigo}` | null;

export interface ResumoGroundTruth {
  presente: boolean;
  sha_ok: boolean;
  lat: number | null;
  lng: number | null;
  recorded_at: string | null;
}

export interface GroundTruth {
  /** `null` quando o raw não existe. */
  gt: ResumoGroundTruth | null;
  /** `null` quando a ground truth é válida. */
  motivo: MotivoGt | null;
  /** Corpo cru, presente quando dá para replayar (usado no modo offline). */
  bodyRaw: string | null;
}

export interface PanoFixture {
  panoId: string;
  raw?: string;
}

export interface Fixture {
  panos: PanoFixture[];
}

/** Coordenada de reveal do jogo (`reveals.json`, opcional). */
export interface Reveal {
  lat: number;
  lng: number;
}

export interface LinhaPano {
  reqId: number;
  panoId: string;
  ok: boolean;
  erro: ErroCodigo | null;
  lat: number | null;
  lng: number | null;
  lat_6: number | null;
  lng_6: number | null;
  fonte: Fonte | null;
  status: StatusMetadata | null;
  cache: CacheResposta | null;
  confianca: number | null;
  latencia_ms: number | null;
  gt: ResumoGroundTruth | null;
  erro_m: number | null;
  erro_m_lt_1m: boolean | null;
  /** Distância (m) da resposta ao reveal do pano; `null` sem reveal. */
  erro_vs_reveal_m: number | null;
  aceito: boolean;
  motivo: Motivo;
}

export interface SaidaCli {
  v: 1;
  ts: string;
  modo: ModoCli;
  fixture: string;
  total: number;
  resolvidos: number;
  aceitos: number;
  p50_latencia_ms: number | null;
  aceite: boolean;
  criterio: string;
  panos: LinhaPano[];
}

export interface IoCli {
  escreverSaida?: (texto: string) => void;
  escreverErro?: (texto: string) => void;
  /** Injetado no resolver online (testes usam fetch fake; nunca rede real). */
  fetchImpl?: typeof fetch;
}

/** Distância em metros entre dois pontos (haversine, R = 6371000). */
export function haversineM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number): number => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_TERRA_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Mediana; média dos dois centrais quando par. Arredondada a 1 casa. */
export function mediana(valores: readonly number[]): number | null {
  if (valores.length === 0) return null;
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = ordenados.length / 2;
  const bruto =
    ordenados.length % 2 === 1
      ? ordenados[Math.floor(meio)]!
      : (ordenados[meio - 1]! + ordenados[meio]!) / 2;
  return Math.round(bruto * 10) / 10;
}

export function parseArgs(argv: readonly string[]): ResultadoParseArgs {
  let fixture: string | undefined;
  let out: string | undefined;
  let online = false;
  let offline = false;
  let timeoutMs: number | undefined;
  let ajuda = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--help") {
      ajuda = true;
      continue;
    }
    if (arg === "--online") {
      online = true;
      continue;
    }
    if (arg === "--offline") {
      offline = true;
      continue;
    }
    if (arg === "--fixture" || arg === "--out" || arg === "--timeout-ms") {
      const valor = argv[i + 1];
      if (valor === undefined || valor.startsWith("--")) {
        return { ok: false, erro: `falta valor para ${arg}` };
      }
      i += 1;
      if (arg === "--fixture") {
        fixture = valor;
      } else if (arg === "--out") {
        out = valor;
      } else {
        const numero = Number(valor);
        if (!/^\d+$/.test(valor) || numero <= 0 || numero > TIMEOUT_MAX_MS) {
          return {
            ok: false,
            erro: `--timeout-ms inválido: ${valor} (1..${TIMEOUT_MAX_MS})`,
          };
        }
        timeoutMs = numero;
      }
      continue;
    }
    if (arg.startsWith("-")) {
      return { ok: false, erro: `flag desconhecida: ${arg}` };
    }
    return { ok: false, erro: `argumento posicional não suportado: ${arg}` };
  }

  if (ajuda) return { ok: true, opcoes: { ajuda: true } };
  if (online === offline) {
    return { ok: false, erro: "exatamente uma de --online/--offline é obrigatória" };
  }
  if (fixture === undefined) return { ok: false, erro: "--fixture é obrigatório" };
  if (out === undefined) return { ok: false, erro: "--out é obrigatório" };

  const modo: ModoCli = online ? "online" : "offline";

  return {
    ok: true,
    opcoes: {
      ajuda: false,
      fixture,
      out,
      modo,
      ...(timeoutMs !== undefined ? { timeoutMs } : {}),
    },
  };
}

/** Lê e valida a fixture; lança `Error` com mensagem curta quando inválida. */
export function lerFixture(caminho: string): Fixture {
  let texto: string;
  try {
    texto = readFileSync(caminho, "utf8");
  } catch {
    throw new Error(`não foi possível ler ${caminho}`);
  }

  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    throw new Error(`fixture não é JSON válido: ${caminho}`);
  }

  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
    throw new Error("fixture inválida: esperado objeto {panos:[...]}");
  }
  const panosBrutos = (bruto as { panos?: unknown }).panos;
  if (!Array.isArray(panosBrutos)) {
    throw new Error("fixture inválida: campo 'panos' ausente ou não é array");
  }

  const panos: PanoFixture[] = [];
  for (const item of panosBrutos) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      throw new Error("fixture inválida: item de 'panos' não é objeto");
    }
    const { panoId, raw } = item as { panoId?: unknown; raw?: unknown };
    if (typeof panoId !== "string" || panoId.length === 0) {
      throw new Error("fixture inválida: panoId ausente ou não é string");
    }
    if (raw !== undefined && typeof raw !== "string") {
      throw new Error(`fixture inválida: raw de ${panoId} não é string`);
    }
    if (typeof raw === "string" && raw.trim() === "") {
      throw new Error(`fixture inválida: raw de ${panoId} está vazio`);
    }
    panos.push({ panoId, ...(typeof raw === "string" ? { raw } : {}) });
  }
  return { panos };
}

/**
 * Resolve o caminho do raw relativo ao diretório da fixture.
 * Rejeita `..` e absoluto fora do diretório da fixture.
 */
export function resolverCaminhoRaw(
  dirFixture: string,
  panoId: string,
  declarado?: string,
): { ok: true; caminho: string } | { ok: false; erro: string } {
  const base = resolve(dirFixture);
  if (declarado !== undefined && declarado.trim() === "") {
    return { ok: false, erro: `caminho raw vazio para ${panoId}` };
  }
  const bruto = declarado ?? join("raw", `${panoId}.json`);

  if (isAbsolute(bruto)) {
    const absoluto = normalize(bruto);
    if (!estaDentro(base, absoluto)) {
      return { ok: false, erro: `caminho raw fora do diretório da fixture: ${bruto}` };
    }
    return { ok: true, caminho: absoluto };
  }

  if (bruto.split(/[\\/]+/).includes("..")) {
    return { ok: false, erro: `caminho raw com ".." não é permitido: ${bruto}` };
  }

  const caminho = resolve(base, bruto);
  if (!estaDentro(base, caminho)) {
    return { ok: false, erro: `caminho raw fora do diretório da fixture: ${bruto}` };
  }
  return { ok: true, caminho };
}

function estaDentro(base: string, alvo: string): boolean {
  const rel = relative(base, alvo);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

/**
 * Lê e valida a ground truth `raw/<panoId>.json` (wrapper keyless da rota B):
 * `{v, panoId, fonte:"keyless-rpc", recorded_at, endpoint, request_body,
 *   http_status:200, wire_bytes, body_sha256, pais, body_raw}`.
 * `panoId` do wrapper, quando string, deve bater com `panoIdEsperado`.
 * Motivos: `raw_ausente` | `sha_invalido` | `corpo_invalido`.
 */
export function carregarGroundTruth(caminho: string, panoIdEsperado?: string): GroundTruth {
  let texto: string;
  try {
    texto = readFileSync(caminho, "utf8");
  } catch {
    return { gt: null, motivo: "raw_ausente", bodyRaw: null };
  }

  const vazio = (shaOk: boolean): ResumoGroundTruth => ({
    presente: true,
    sha_ok: shaOk,
    lat: null,
    lng: null,
    recorded_at: null,
  });

  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return { gt: vazio(false), motivo: "corpo_invalido", bodyRaw: null };
  }
  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) {
    return { gt: vazio(false), motivo: "corpo_invalido", bodyRaw: null };
  }

  const r = bruto as Record<string, unknown>;
  const recordedAt = typeof r.recorded_at === "string" ? r.recorded_at : null;
  const bodyRaw = typeof r.body_raw === "string" ? r.body_raw : null;
  const shaOk =
    bodyRaw !== null &&
    typeof r.body_sha256 === "string" &&
    /^[0-9a-f]{64}$/.test(r.body_sha256) &&
    sha256Hex(bodyRaw) === r.body_sha256;

  if (bodyRaw === null) {
    return {
      gt: { presente: true, sha_ok: false, lat: null, lng: null, recorded_at: recordedAt },
      motivo: "corpo_invalido",
      bodyRaw: null,
    };
  }

  const coord = extrairCoordenadasRotaB(bodyRaw);
  const esperado =
    panoIdEsperado === undefined ? undefined : (normalizePanoId(panoIdEsperado) ?? panoIdEsperado);
  const panoIdWrapperOk =
    typeof r.panoId !== "string" || esperado === undefined || r.panoId === esperado;
  const wrapperOk = panoIdWrapperOk && r.http_status === 200 && r.fonte === "keyless-rpc";

  const gt: ResumoGroundTruth = {
    presente: true,
    sha_ok: shaOk,
    lat: coord?.lat ?? null,
    lng: coord?.lng ?? null,
    recorded_at: recordedAt,
  };

  if (!shaOk) return { gt, motivo: "sha_invalido", bodyRaw };
  if (!wrapperOk || coord === null) return { gt, motivo: "corpo_invalido", bodyRaw };
  return { gt, motivo: null, bodyRaw };
}

function sha256Hex(texto: string): string {
  return createHash("sha256").update(texto, "utf8").digest("hex");
}

/**
 * `fetch` de replay das rotas B e C: na rota B extrai o panoId do `init.body`
 * (`[[[2,"<panoId>"]]]`); na rota C (`photometa/v1`) extrai de `!2s<panoId>!4m57`
 * na URL. Devolve 200 com o `body_raw` do pano; ausente -> 404.
 */
export function criarFetchOffline(corpos: ReadonlyMap<string, string>): typeof fetch {
  const fake = async (
    input: string | URL | Request,
    init?: RequestInit,
  ): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    let pano: string | null = null;
    const corpoBruto = init?.body;
    if (typeof corpoBruto === "string") {
      const casa = /\[2,("(?:[^"\\]|\\.)*")\]/.exec(corpoBruto);
      if (casa !== null) {
        try {
          const panoJson: unknown = JSON.parse(casa[1]!);
          if (typeof panoJson === "string") pano = panoJson;
        } catch {
          /* cai no 400 */
        }
      }
    } else if (url.includes("/maps/photometa/v1")) {
      const casaUrl = /!2s([^!]+)!4m57/.exec(url);
      if (casaUrl !== null) {
        try {
          pano = decodeURIComponent(casaUrl[1]!);
        } catch {
          pano = casaUrl[1]!;
        }
      }
    }
    if (pano === null) return new Response("", { status: 400 });
    const corpo = corpos.get(pano);
    if (corpo === undefined) return new Response("", { status: 404 });
    return new Response(corpo, {
      status: 200,
      headers: { "content-type": "application/json+protobuf" },
    });
  };
  return fake as unknown as typeof fetch;
}

/**
 * Lê `<dirFixture>/reveals.json` (`{v:1, fonte, reveals:[{panoId, lat, lng,
 * pais, origem, ts}]}`) se existir. Arquivo ausente ou inválido é ignorado
 * (mapa vazio); itens inválidos são pulados sem lançar.
 */
export function carregarReveals(dirFixture: string): Map<string, Reveal> {
  const mapa = new Map<string, Reveal>();
  let texto: string;
  try {
    texto = readFileSync(join(dirFixture, "reveals.json"), "utf8");
  } catch {
    return mapa;
  }
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto);
  } catch {
    return mapa;
  }
  if (typeof bruto !== "object" || bruto === null || Array.isArray(bruto)) return mapa;
  const reveals = (bruto as { reveals?: unknown }).reveals;
  if (!Array.isArray(reveals)) return mapa;
  for (const item of reveals) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
    const { panoId, lat, lng } = item as { panoId?: unknown; lat?: unknown; lng?: unknown };
    if (typeof panoId !== "string") continue;
    const canonico = normalizePanoId(panoId);
    if (canonico === null) continue;
    if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90) continue;
    if (typeof lng !== "number" || !Number.isFinite(lng) || lng < -180 || lng > 180) continue;
    mapa.set(canonico, { lat, lng });
  }
  return mapa;
}

function arredondar(valor: number, casas: number): number {
  const fator = 10 ** casas;
  return Math.round(valor * fator) / fator;
}

function montarLinha(
  reqId: number,
  panoId: string,
  resposta: RespostaResolve | null,
  groundTruth: GroundTruth,
  reveal: Reveal | undefined,
): LinhaPano {
  const gt = groundTruth.gt;
  const latGt = gt?.lat ?? null;
  const lngGt = gt?.lng ?? null;
  const gtValida =
    groundTruth.motivo === null && gt !== null && gt.sha_ok && latGt !== null && lngGt !== null;

  if (resposta === null) {
    // Offline sem raw (ou raw sem corpo): o resolver não foi chamado.
    return {
      reqId,
      panoId,
      ok: false,
      erro: null,
      lat: null,
      lng: null,
      lat_6: null,
      lng_6: null,
      fonte: null,
      status: null,
      cache: null,
      confianca: null,
      latencia_ms: null,
      gt,
      erro_m: null,
      erro_m_lt_1m: null,
      erro_vs_reveal_m: null,
      aceito: false,
      motivo: groundTruth.motivo ?? "raw_ausente",
    };
  }

  if (!resposta.ok) {
    return {
      reqId,
      panoId,
      ok: false,
      erro: resposta.erro,
      lat: null,
      lng: null,
      lat_6: null,
      lng_6: null,
      fonte: null,
      status: null,
      cache: null,
      confianca: null,
      latencia_ms: resposta.latencia_ms,
      gt,
      erro_m: null,
      erro_m_lt_1m: null,
      erro_vs_reveal_m: null,
      aceito: false,
      motivo: `resolver_${resposta.erro}`,
    };
  }

  const erroMFull =
    gtValida && latGt !== null && lngGt !== null
      ? haversineM(resposta.lat, resposta.lng, latGt, lngGt)
      : null;
  const erroMLt1m = erroMFull === null ? null : erroMFull < LIMIAR_ACEITE_M;
  const erroVsRevealFull =
    reveal !== undefined ? haversineM(resposta.lat, resposta.lng, reveal.lat, reveal.lng) : null;
  const aceito =
    resposta.fonte === "keyless-rpc" &&
    gtValida &&
    erroMFull !== null &&
    erroMFull < LIMIAR_ACEITE_M;

  return {
    reqId,
    panoId,
    ok: true,
    erro: null,
    lat: resposta.lat,
    lng: resposta.lng,
    lat_6: arredondar(resposta.lat, 6),
    lng_6: arredondar(resposta.lng, 6),
    fonte: resposta.fonte,
    status: resposta.status,
    cache: resposta.cache,
    confianca: resposta.confianca,
    latencia_ms: resposta.latencia_ms,
    gt,
    erro_m: erroMFull === null ? null : arredondar(erroMFull, 2),
    erro_m_lt_1m: erroMLt1m,
    erro_vs_reveal_m: erroVsRevealFull === null ? null : arredondar(erroVsRevealFull, 2),
    aceito,
    motivo: groundTruth.motivo,
  };
}

/** Opções do `Resolver` derivadas da CLI (o `fetchImpl` é específico do modo). */
export function opcoesResolverPara(
  opcoes: OpcoesExecucao,
  cache: CacheResolver,
): OpcoesResolver {
  const timeout = opcoes.timeoutMs !== undefined ? { timeoutMs: opcoes.timeoutMs } : {};
  return { cache, ...timeout };
}

function criarResolver(
  opcoes: OpcoesExecucao,
  corpos: ReadonlyMap<string, string>,
  fetchImpl: typeof fetch | undefined,
): Resolver {
  const cache = new CacheResolver(new MemoryStorage());
  const base = opcoesResolverPara(opcoes, cache);
  if (opcoes.modo === "offline") {
    return new Resolver({ ...base, fetchImpl: criarFetchOffline(corpos) });
  }
  return new Resolver({ ...base, ...(fetchImpl !== undefined ? { fetchImpl } : {}) });
}

/**
 * Executa a CLI. Devolve o exit code (0 aceite, 1 não aceitou, 2 erro de
 * uso/fixture/escrita) e nunca lança.
 */
export async function runCli(argv: readonly string[], io: IoCli = {}): Promise<number> {
  const escreverSaida = io.escreverSaida ?? ((texto: string): void => void process.stdout.write(texto));
  const escreverErro = io.escreverErro ?? ((texto: string): void => void process.stderr.write(texto));

  const parse = parseArgs(argv);
  if (!parse.ok) {
    escreverErro(`erro: ${parse.erro}\n`);
    return 2;
  }
  if (parse.opcoes.ajuda) {
    escreverSaida(USO);
    return 0;
  }
  const opcoes = parse.opcoes;

  let fixture: Fixture;
  const fixtureAbs = resolve(opcoes.fixture);
  const dirFixture = dirname(fixtureAbs);
  try {
    fixture = lerFixture(fixtureAbs);
  } catch (erro) {
    escreverErro(`erro: falha ao ler fixture: ${mensagem(erro)}\n`);
    return 2;
  }

  // Ground truth e caminhos resolvidos antes de qualquer chamada.
  const preparados: Array<{ panoId: string; groundTruth: GroundTruth }> = [];
  for (const pano of fixture.panos) {
    const caminho = resolverCaminhoRaw(dirFixture, pano.panoId, pano.raw);
    if (!caminho.ok) {
      escreverErro(`erro: ${caminho.erro}\n`);
      return 2;
    }
    preparados.push({
      panoId: pano.panoId,
      groundTruth: carregarGroundTruth(caminho.caminho, pano.panoId),
    });
  }

  const reveals = carregarReveals(dirFixture);

  const corpos = new Map<string, string>();
  for (const { panoId, groundTruth } of preparados) {
    if (groundTruth.bodyRaw === null) continue;
    corpos.set(normalizePanoId(panoId) ?? panoId, groundTruth.bodyRaw);
  }

  const resolver = criarResolver(opcoes, corpos, io.fetchImpl);
  const linhas: LinhaPano[] = [];
  const latencias: number[] = [];

  for (const [indice, { panoId, groundTruth }] of preparados.entries()) {
    const reqId = indice + 1;
    const requisicao: RequisicaoResolve = {
      v: CONTRATO_VERSAO,
      tipo: "resolve",
      panoId,
      reqId,
    };

    let resposta: RespostaResolve | null = null;
    const podeChamar = opcoes.modo === "online" || groundTruth.bodyRaw !== null;
    if (podeChamar) {
      try {
        resposta = await resolver.resolver(requisicao);
      } catch {
        // O Resolver não lança; se lançar, a linha vira erro isolado.
        resposta = { v: CONTRATO_VERSAO, reqId, ok: false, erro: "TIMEOUT", latencia_ms: 0 };
      }
    }

    if (resposta !== null && resposta.ok) latencias.push(resposta.latencia_ms);
    const reveal = reveals.get(normalizePanoId(panoId) ?? panoId);
    const linha = montarLinha(reqId, panoId, resposta, groundTruth, reveal);
    linhas.push(linha);

    escreverSaida(
      `[${reqId}] ${panoId} ok=${linha.ok} fonte=${linha.fonte ?? "-"} ` +
        `erro=${linha.erro ?? "-"} erro_m=${linha.erro_m === null ? "-" : linha.erro_m.toFixed(2)} ` +
        `latencia_ms=${linha.latencia_ms ?? "-"} ` +
        `reveal_m=${linha.erro_vs_reveal_m === null ? "-" : linha.erro_vs_reveal_m.toFixed(2)}\n`,
    );
  }

  const total = linhas.length;
  const resolvidos = linhas.filter((linha) => linha.ok).length;
  const aceitos = linhas.filter((linha) => linha.aceito).length;
  // p50 só das respostas ok: erro não distorce a mediana.
  const p50 = mediana(latencias);
  // Aceite keyless: linha aceita = ok + fonte keyless-rpc + gt válida +
  // erro_m < 1.0 em float cheio. Sem raw, `aceitos` fica 0 e o aceite é false.
  const aceite = aceitos === total && total >= MINIMO_PANOS_ACEITE;

  const saida: SaidaCli = {
    v: 1,
    ts: new Date().toISOString(),
    modo: opcoes.modo,
    fixture: opcoes.fixture,
    total,
    resolvidos,
    aceitos,
    p50_latencia_ms: p50,
    aceite,
    criterio: CRITERIO_KEYLESS,
    panos: linhas,
  };

  const outAbs = resolve(opcoes.out);
  const buf = Buffer.from(`${JSON.stringify(saida, null, 2)}\n`, "utf8");
  const sha256 = createHash("sha256").update(buf).digest("hex");

  try {
    mkdirSync(dirname(outAbs), { recursive: true });
    writeFileSync(outAbs, buf);
  } catch (erro) {
    escreverErro(`erro: falha ao gravar ${opcoes.out}: ${mensagem(erro)}\n`);
    return 2;
  }

  try {
    const manifest = join(dirname(outAbs), "manifest.jsonl");
    const linhaManifest = {
      ts: saida.ts,
      arquivo: opcoes.out,
      sha256,
      bytes: buf.length,
      modo: opcoes.modo,
      total,
      resolvidos,
      aceitos,
      aceite,
    };
    appendFileSync(manifest, `${JSON.stringify(linhaManifest)}\n`, "utf8");
  } catch (erro) {
    escreverErro(`erro: falha ao gravar manifest.jsonl: ${mensagem(erro)}\n`);
    return 2;
  }

  escreverSaida(
    `TOTAL=${total} resolvidos=${resolvidos} aceitos=${aceitos} aceite=${aceite} ` +
      `p50_latencia_ms=${p50 === null ? "null" : p50.toFixed(1)}\n`,
  );

  return aceite ? 0 : 1;
}

function mensagem(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}
