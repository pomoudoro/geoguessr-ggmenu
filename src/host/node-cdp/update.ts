/**
 * Auto-update via GitHub Releases (keyless, sem telemetria: o unico request e
 * ao proprio GitHub) + aplicacao local com backup e rollback.
 *
 * Fluxo:
 *   1. `verificarAtualizacao` consulta `/releases/latest` e compara a versao
 *      semver com a instalada (nunca rebaixa nem reinstala a mesma versao).
 *   2. `baixarAtualizacao` baixa o ZIP do release + `.sha256` + `.sig`,
 *      confere SHA-256 e assinatura Ed25519 com a chave fixada em
 *      `CHAVE_PUBLICA_GG`. Nada e extraido antes das duas conferencias.
 *   3. `aplicarAtualizacao` extrai em memoria (ZIP store/deflate, limite de
 *      tamanho e caminhos seguros), faz backup dos arquivos atuais em
 *      `<dataDir>/updates/backup-*` e so entao copia os novos. `node/` e
 *      `data/` nunca sao tocados (Node portatil em uso + dados do usuario).
 *   4. `rollbackAtualizacao` restaura o backup e remove arquivos novos.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { inflateRawSync } from "node:zlib";
import {
  CHAVE_PUBLICA_GG,
  lerHashSha256Sum,
  sha256Hex,
  verificarAssinaturaEd25519,
  verificarSha256,
} from "./assinatura.js";

export const REPO_GITHUB_PADRAO = "pomoudoro/geoguessr-ggmenu";
export const API_RELEASE_PADRAO = `https://api.github.com/repos/${REPO_GITHUB_PADRAO}/releases/latest`;

export const LIMITE_ZIP_BYTES = 300 * 1024 * 1024;
export const LIMITE_ENTRADAS_ZIP = 600;
export const LIMITE_DESCOMPACTADO_BYTES = 400 * 1024 * 1024;
export const LIMITE_POR_ARQUIVO_BYTES = 260 * 1024 * 1024;

// --- semver -----------------------------------------------------------------
const RE_SEMVER = /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

export interface VersaoSemver {
  major: number;
  minor: number;
  patch: number;
  pre: string | null;
}

export function parseSemver(texto: string): VersaoSemver | null {
  if (typeof texto !== "string") return null;
  const limpo = texto.trim();
  if (limpo.length > 60) return null;
  const m = RE_SEMVER.exec(limpo);
  if (m === null) return null;
  const major = Number.parseInt(m[1] ?? "", 10);
  const minor = Number.parseInt(m[2] ?? "", 10);
  const patch = Number.parseInt(m[3] ?? "", 10);
  if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor) || !Number.isSafeInteger(patch)) return null;
  return { major, minor, patch, pre: m[4] ?? null };
}

/** Compara duas versoes semver: -1 (a<b), 0 (iguais) ou 1 (a>b); null se invalida. */
export function compararVersoes(a: string, b: string): -1 | 0 | 1 | null {
  const va = parseSemver(a);
  const vb = parseSemver(b);
  if (va === null || vb === null) return null;
  for (const campo of ["major", "minor", "patch"] as const) {
    if (va[campo] !== vb[campo]) return va[campo] < vb[campo] ? -1 : 1;
  }
  if (va.pre === vb.pre) return 0;
  if (va.pre === null) return 1;
  if (vb.pre === null) return -1;
  return va.pre < vb.pre ? -1 : 1;
}

// --- release ----------------------------------------------------------------
export interface ReleaseInfo {
  tag: string;
  versao: string;
  zipNome: string;
  zipUrl: string;
  sha256Url: string;
  sigUrl: string;
  notas: string;
  publicadoEm: string | null;
}

export type ResultadoVerificacao =
  | { ok: true; disponivel: boolean; atual: string; ultima: string; release: ReleaseInfo | null }
  | { ok: false; motivo: string };

function urlHttpsSegura(bruto: unknown): string | null {
  if (typeof bruto !== "string") return null;
  const s = bruto.trim();
  if (s.length === 0 || s.length > 500) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:") return null;
    if (u.username !== "" || u.password !== "") return null;
    return u.toString();
  } catch {
    return null;
  }
}

/**
 * Interpreta o JSON de um release do GitHub e decide se ha atualizacao.
 * Exige ZIP `geoguessr-menu-vX.Y.Z.zip` + `.sha256` + `.sig` do mesmo release.
 */
export function avaliarRelease(bruto: unknown, versaoAtual: string): ResultadoVerificacao {
  if (parseSemver(versaoAtual) === null) return { ok: false, motivo: "versao-atual-invalida" };
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) {
    return { ok: false, motivo: "release-invalido" };
  }
  const o = bruto as Record<string, unknown>;
  if (typeof o.tag_name !== "string") return { ok: false, motivo: "release-sem-tag" };
  const v = parseSemver(o.tag_name);
  if (v === null) return { ok: false, motivo: "tag-invalida" };
  if (o.draft === true) return { ok: false, motivo: "release-rascunho" };
  if (o.prerelease === true) return { ok: false, motivo: "release-prerelease" };
  const versao = o.tag_name.trim().replace(/^v/i, "");
  const cmp = compararVersoes(versao, versaoAtual);
  if (cmp === null) return { ok: false, motivo: "versao-invalida" };
  if (cmp <= 0) return { ok: true, disponivel: false, atual: versaoAtual, ultima: versao, release: null };
  if (!Array.isArray(o.assets)) return { ok: false, motivo: "release-sem-assets" };
  const assets = o.assets.filter((a): a is Record<string, unknown> => a !== null && typeof a === "object" && !Array.isArray(a));
  const zipEsperado = `geoguessr-menu-v${versao}.zip`;
  const porNome = new Map<string, Record<string, unknown>>();
  for (const a of assets) {
    if (typeof a.name === "string") porNome.set(a.name, a);
  }
  const zipNome = porNome.has(zipEsperado)
    ? zipEsperado
    : [...porNome.keys()].find((n) => /^geoguessr-menu-v\d+\.\d+\.\d+\.zip$/.test(n)) ?? null;
  if (zipNome === null) return { ok: false, motivo: "release-sem-zip" };
  const az = porNome.get(zipNome);
  const ah = porNome.get(`${zipNome}.sha256`);
  const as = porNome.get(`${zipNome}.sig`);
  if (az === undefined || ah === undefined || as === undefined) return { ok: false, motivo: "release-sem-verificacao" };
  const zipUrl = urlHttpsSegura(az.browser_download_url);
  const sha256Url = urlHttpsSegura(ah.browser_download_url);
  const sigUrl = urlHttpsSegura(as.browser_download_url);
  if (zipUrl === null || sha256Url === null || sigUrl === null) return { ok: false, motivo: "release-url-invalida" };
  const notas = typeof o.body === "string" ? o.body.slice(0, 4000) : "";
  const publicadoEm = typeof o.published_at === "string" ? o.published_at.slice(0, 40) : null;
  return {
    ok: true,
    disponivel: true,
    atual: versaoAtual,
    ultima: versao,
    release: { tag: o.tag_name.trim(), versao, zipNome, zipUrl, sha256Url, sigUrl, notas, publicadoEm },
  };
}

async function baixarTexto(
  fetchImpl: typeof fetch,
  url: string,
  timeoutMs: number,
  maxBytes: number,
  accept: string,
): Promise<{ ok: true; texto: string } | { ok: false; motivo: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetchImpl(url, {
      method: "GET",
      headers: { accept, "user-agent": "GeoGuessrMenu" },
      signal: ctrl.signal,
    });
    if (!resp.ok) return { ok: false, motivo: `http-${resp.status}` };
    const texto = await resp.text();
    if (texto.length > maxBytes) return { ok: false, motivo: "resposta-grande" };
    return { ok: true, texto };
  } catch (erro) {
    const nome = erro !== null && typeof erro === "object" && "name" in erro ? String((erro as { name?: unknown }).name) : "";
    return { ok: false, motivo: nome === "AbortError" ? "timeout" : "rede" };
  } finally {
    clearTimeout(timer);
  }
}

/** GET unico em `/releases/latest` (sem telemetria; envia apenas o request ao GitHub). */
export async function verificarAtualizacao(opcoes: {
  fetchImpl: typeof fetch;
  versaoAtual: string;
  apiUrl?: string;
  timeoutMs?: number;
}): Promise<ResultadoVerificacao> {
  if (parseSemver(opcoes.versaoAtual) === null) return { ok: false, motivo: "versao-atual-invalida" };
  const url = opcoes.apiUrl ?? API_RELEASE_PADRAO;
  if (!/^https:\/\/api\.github\.com\//i.test(url) && !/^https:\/\/github\.com\//i.test(url)) {
    return { ok: false, motivo: "api-url-invalida" };
  }
  const r = await baixarTexto(opcoes.fetchImpl, url, opcoes.timeoutMs ?? 8000, 512 * 1024, "application/vnd.github+json");
  if (!r.ok) return { ok: false, motivo: r.motivo };
  let json: unknown;
  try {
    json = JSON.parse(r.texto) as unknown;
  } catch {
    return { ok: false, motivo: "json-invalido" };
  }
  return avaliarRelease(json, opcoes.versaoAtual);
}

// --- download + verificacao -------------------------------------------------
export interface PacoteBaixado {
  bytes: Buffer;
  sha256: string;
  assinatura: string;
  release: ReleaseInfo;
}

export type ResultadoDownload =
  | { ok: true; pacote: PacoteBaixado }
  | { ok: false; motivo: string };

async function baixarBytes(
  fetchImpl: typeof fetch,
  url: string,
  timeoutMs: number,
  maxBytes: number,
): Promise<{ ok: true; bytes: Buffer } | { ok: false; motivo: string }> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const resp = await fetchImpl(url, {
      method: "GET",
      redirect: "follow",
      headers: { accept: "application/octet-stream", "user-agent": "GeoGuessrMenu" },
      signal: ctrl.signal,
    });
    if (!resp.ok) return { ok: false, motivo: `http-${resp.status}` };
    const tam = Number(resp.headers?.get?.("content-length") ?? "");
    if (Number.isFinite(tam) && tam > maxBytes) return { ok: false, motivo: "pacote-grande" };
    const buf = Buffer.from(await resp.arrayBuffer());
    if (buf.length === 0) return { ok: false, motivo: "pacote-vazio" };
    if (buf.length > maxBytes) return { ok: false, motivo: "pacote-grande" };
    return { ok: true, bytes: buf };
  } catch (erro) {
    const nome = erro !== null && typeof erro === "object" && "name" in erro ? String((erro as { name?: unknown }).name) : "";
    return { ok: false, motivo: nome === "AbortError" ? "timeout" : "rede" };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Verifica um pacote ZIP contra SHA-256 e assinatura Ed25519 (ambos
 * obrigatorios). O SHA-256 vem do `.sha256` do release e a assinatura cobre os
 * bytes exatos do ZIP.
 */
export function verificarPacoteZip(opcoes: {
  bytes: Uint8Array;
  sha256Texto: string;
  assinaturaB64: string;
  chavePublicaB64?: string;
}): { ok: true; sha256: string } | { ok: false; motivo: string } {
  if (!(opcoes.bytes instanceof Uint8Array) || opcoes.bytes.length === 0) return { ok: false, motivo: "pacote-vazio" };
  const esperado = lerHashSha256Sum(opcoes.sha256Texto);
  if (esperado === null) return { ok: false, motivo: "sha256-invalido" };
  if (!verificarSha256(opcoes.bytes, esperado)) return { ok: false, motivo: "hash-divergente" };
  if (!verificarAssinaturaEd25519(opcoes.bytes, opcoes.assinaturaB64, opcoes.chavePublicaB64 ?? CHAVE_PUBLICA_GG)) {
    return { ok: false, motivo: "assinatura-invalida" };
  }
  return { ok: true, sha256: esperado };
}

/** Baixa ZIP + `.sha256` + `.sig` do release e exige as duas verificacoes. */
export async function baixarAtualizacao(opcoes: {
  fetchImpl: typeof fetch;
  release: ReleaseInfo;
  timeoutMs?: number;
  maxBytes?: number;
  chavePublicaB64?: string;
}): Promise<ResultadoDownload> {
  const rel = opcoes.release;
  const maxBytes = opcoes.maxBytes ?? LIMITE_ZIP_BYTES;
  const timeoutMs = opcoes.timeoutMs ?? 120_000;
  const hash = await baixarTexto(opcoes.fetchImpl, rel.sha256Url, 8000, 4096, "text/plain");
  if (!hash.ok) return { ok: false, motivo: `sha256-${hash.motivo}` };
  const sig = await baixarTexto(opcoes.fetchImpl, rel.sigUrl, 8000, 4096, "text/plain");
  if (!sig.ok) return { ok: false, motivo: `sig-${sig.motivo}` };
  const zip = await baixarBytes(opcoes.fetchImpl, rel.zipUrl, timeoutMs, maxBytes);
  if (!zip.ok) return { ok: false, motivo: zip.motivo };
  const assinatura = sig.texto.trim();
  const v = verificarPacoteZip({
    bytes: zip.bytes,
    sha256Texto: hash.texto,
    assinaturaB64: assinatura,
    chavePublicaB64: opcoes.chavePublicaB64,
  });
  if (!v.ok) return { ok: false, motivo: v.motivo };
  return { ok: true, pacote: { bytes: zip.bytes, sha256: v.sha256, assinatura, release: rel } };
}

// --- ZIP (leitura pura, store/deflate) --------------------------------------
const TABELA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32Zip(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABELA_CRC[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export interface EntradaZip {
  nome: string;
  dados: Buffer;
}

export type ResultadoExtrairZip = { ok: true; entradas: EntradaZip[] } | { ok: false; motivo: string };

function nomeZipSeguro(nome: string): boolean {
  if (nome === "" || nome.length > 260) return false;
  if (nome.startsWith("/") || nome.startsWith("\\") || nome.includes("\\")) return false;
  if (nome.includes("\0") || nome.includes(":")) return false;
  const partes = nome.split("/");
  for (const p of partes) {
    if (p === "" || p === "." || p === "..") return false;
  }
  return true;
}

/** Extrai um ZIP em memoria (somente store/deflate, com limites e CRC). */
export function extrairZip(bytes: Uint8Array): ResultadoExtrairZip {
  if (!(bytes instanceof Uint8Array) || bytes.length < 22) return { ok: false, motivo: "zip-invalido" };
  if (bytes.length > LIMITE_ZIP_BYTES) return { ok: false, motivo: "pacote-grande" };
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minEocd = Math.max(0, buf.length - 65557);
  let eocd = -1;
  for (let i = buf.length - 22; i >= minEocd; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return { ok: false, motivo: "zip-invalido" };
  const total = buf.readUInt16LE(eocd + 10);
  const cdTam = buf.readUInt32LE(eocd + 12);
  const cdOff = buf.readUInt32LE(eocd + 16);
  if (total === 0 || total > LIMITE_ENTRADAS_ZIP) return { ok: false, motivo: "zip-entradas" };
  if (cdOff + cdTam > buf.length) return { ok: false, motivo: "zip-invalido" };
  const entradas: EntradaZip[] = [];
  let p = cdOff;
  let totalDescomp = 0;
  for (let n = 0; n < total; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) return { ok: false, motivo: "zip-invalido" };
    const metodo = buf.readUInt16LE(p + 10);
    const crcEsperado = buf.readUInt32LE(p + 16);
    const compTam = buf.readUInt32LE(p + 20);
    const origTam = buf.readUInt32LE(p + 24);
    const nomeLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    if (p + 46 + nomeLen + extraLen + commentLen > buf.length) return { ok: false, motivo: "zip-invalido" };
    const nome = buf.subarray(p + 46, p + 46 + nomeLen).toString("utf8");
    p += 46 + nomeLen + extraLen + commentLen;
    if (nome.endsWith("/")) continue;
    if (!nomeZipSeguro(nome)) return { ok: false, motivo: "zip-caminho-inseguro" };
    if (origTam > LIMITE_POR_ARQUIVO_BYTES) return { ok: false, motivo: "zip-grande" };
    totalDescomp += origTam;
    if (totalDescomp > LIMITE_DESCOMPACTADO_BYTES) return { ok: false, motivo: "zip-grande" };
    if (localOff + 30 > buf.length || buf.readUInt32LE(localOff) !== 0x04034b50) return { ok: false, motivo: "zip-invalido" };
    const lNome = buf.readUInt16LE(localOff + 26);
    const lExtra = buf.readUInt16LE(localOff + 28);
    const dadosOff = localOff + 30 + lNome + lExtra;
    if (dadosOff + compTam > buf.length) return { ok: false, motivo: "zip-invalido" };
    const comprimido = buf.subarray(dadosOff, dadosOff + compTam);
    let dados: Buffer;
    if (metodo === 0) {
      if (compTam !== origTam) return { ok: false, motivo: "zip-invalido" };
      dados = Buffer.from(comprimido);
    } else if (metodo === 8) {
      try {
        dados = inflateRawSync(comprimido, { maxOutputLength: Math.max(1, origTam) });
      } catch {
        return { ok: false, motivo: "zip-deflate" };
      }
      if (dados.length !== origTam) return { ok: false, motivo: "zip-invalido" };
    } else {
      return { ok: false, motivo: "zip-metodo" };
    }
    if (crc32Zip(dados) !== crcEsperado) return { ok: false, motivo: "zip-crc" };
    entradas.push({ nome, dados });
  }
  if (entradas.length === 0) return { ok: false, motivo: "zip-vazio" };
  return { ok: true, entradas };
}

/** Remove o diretorio raiz comum (`geoguessr-menu-vX.Y.Z/`) das entradas. */
export function normalizarEntradasPacote(entradas: readonly EntradaZip[]): EntradaZip[] | null {
  if (entradas.length === 0) return null;
  const prefixos = new Set(entradas.map((e) => e.nome.split("/")[0] ?? ""));
  if (prefixos.size !== 1) return [...entradas];
  const raiz = [...prefixos][0] ?? "";
  if (!/^geoguessr-menu-v\d+\.\d+\.\d+$/.test(raiz)) return [...entradas];
  const out: EntradaZip[] = [];
  for (const e of entradas) {
    const idx = e.nome.indexOf("/");
    if (idx < 0) continue;
    const rel = e.nome.slice(idx + 1);
    if (!nomeZipSeguro(rel)) return null;
    out.push({ nome: rel, dados: e.dados });
  }
  return out;
}

// --- estado local / download salvo ------------------------------------------
export interface BaixadoInfo {
  versao: string;
  arquivo: string;
  sha256: string;
  assinatura: string;
  baixadoEm: string;
}

export interface InstaladoInfo {
  versaoAnterior: string;
  versaoNova: string;
  backupDir: string;
  arquivos: string[];
  aplicadoEm: string;
}

export interface EstadoUpdates {
  disponivel: { versao: string; notas: string; verificadoEm: string } | null;
  baixado: BaixadoInfo | null;
  instalado: InstaladoInfo | null;
  ultimaAcao: string | null;
  atualizadoEm: string | null;
}

const ESTADO_PADRAO: EstadoUpdates = {
  disponivel: null,
  baixado: null,
  instalado: null,
  ultimaAcao: null,
  atualizadoEm: null,
};

function dirUpdates(dataDir: string): string {
  return join(dataDir, "updates");
}

function caminhoEstado(dataDir: string): string {
  return join(dirUpdates(dataDir), "estado.json");
}

function objetoPlano(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

export function lerEstadoUpdates(dataDir: string): EstadoUpdates {
  try {
    const bruto: unknown = JSON.parse(readFileSync(caminhoEstado(dataDir), "utf8"));
    const o = objetoPlano(bruto);
    if (o === null) return { ...ESTADO_PADRAO };
    const disp = objetoPlano(o.disponivel);
    const baix = objetoPlano(o.baixado);
    const inst = objetoPlano(o.instalado);
    return {
      disponivel:
        disp !== null && typeof disp.versao === "string" && typeof disp.notas === "string" && typeof disp.verificadoEm === "string"
          ? { versao: disp.versao, notas: disp.notas, verificadoEm: disp.verificadoEm }
          : null,
      baixado:
        baix !== null &&
        typeof baix.versao === "string" &&
        typeof baix.arquivo === "string" &&
        typeof baix.sha256 === "string" &&
        typeof baix.assinatura === "string" &&
        typeof baix.baixadoEm === "string"
          ? {
              versao: baix.versao,
              arquivo: baix.arquivo,
              sha256: baix.sha256,
              assinatura: baix.assinatura,
              baixadoEm: baix.baixadoEm,
            }
          : null,
      instalado:
        inst !== null &&
        typeof inst.versaoAnterior === "string" &&
        typeof inst.versaoNova === "string" &&
        typeof inst.backupDir === "string" &&
        Array.isArray(inst.arquivos) &&
        inst.arquivos.every((a) => typeof a === "string")
          ? {
              versaoAnterior: inst.versaoAnterior,
              versaoNova: inst.versaoNova,
              backupDir: inst.backupDir,
              arquivos: inst.arquivos as string[],
              aplicadoEm: typeof inst.aplicadoEm === "string" ? inst.aplicadoEm : "",
            }
          : null,
      ultimaAcao: typeof o.ultimaAcao === "string" ? o.ultimaAcao : null,
      atualizadoEm: typeof o.atualizadoEm === "string" ? o.atualizadoEm : null,
    };
  } catch {
    return { ...ESTADO_PADRAO };
  }
}

export function salvarEstadoUpdates(dataDir: string, estado: EstadoUpdates): boolean {
  try {
    mkdirSync(dirUpdates(dataDir), { recursive: true });
    const destino = caminhoEstado(dataDir);
    const tmp = `${destino}.tmp-${process.pid}-${Date.now()}`;
    writeFileSync(tmp, JSON.stringify(estado, null, 2), "utf8");
    renameSync(tmp, destino);
    return true;
  } catch {
    return false;
  }
}

/** Salva o pacote verificado em `<dataDir>/updates/` e registra no estado. */
export function salvarPacoteBaixado(dataDir: string, pacote: PacoteBaixado, agora: Date = new Date()): BaixadoInfo | null {
  try {
    const dir = dirUpdates(dataDir);
    mkdirSync(dir, { recursive: true });
    const arquivo = join(dir, `geoguessr-menu-v${pacote.release.versao}.zip`);
    const tmp = `${arquivo}.tmp-${process.pid}-${Date.now()}`;
    writeFileSync(tmp, pacote.bytes);
    renameSync(tmp, arquivo);
    const info: BaixadoInfo = {
      versao: pacote.release.versao,
      arquivo,
      sha256: pacote.sha256,
      assinatura: pacote.assinatura,
      baixadoEm: agora.toISOString(),
    };
    const estado = lerEstadoUpdates(dataDir);
    estado.baixado = info;
    estado.ultimaAcao = "baixado";
    estado.atualizadoEm = agora.toISOString();
    salvarEstadoUpdates(dataDir, estado);
    return info;
  } catch {
    return null;
  }
}

// --- aplicar / rollback -----------------------------------------------------
const PREFIXOS_PROTEGIDOS = ["node/", "data/", "updates/"];

export interface ResultadoAplicacao {
  ok: boolean;
  motivo?: string;
  versaoNova?: string;
  versaoAnterior?: string;
  arquivos?: number;
  backupDir?: string;
  rollback?: boolean;
}

function copiarArquivo(origem: string, destino: string): void {
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, readFileSync(origem));
}

/**
 * Aplica um ZIP ja baixado sobre `raizPacote`. Exige SHA-256/assinatura
 * (quando informados; o fluxo do host sempre informa os dois).
 */
export function aplicarAtualizacao(opcoes: {
  dataDir: string;
  raizPacote: string;
  zipPath: string;
  versaoNova: string;
  versaoAnterior: string;
  sha256Esperado?: string;
  assinaturaB64?: string;
  chavePublicaB64?: string;
  agora?: Date;
}): ResultadoAplicacao {
  let bytes: Buffer;
  try {
    bytes = readFileSync(opcoes.zipPath);
  } catch {
    return { ok: false, motivo: "zip-ausente" };
  }
  if (typeof opcoes.sha256Esperado === "string" && !verificarSha256(bytes, opcoes.sha256Esperado)) {
    return { ok: false, motivo: "hash-divergente" };
  }
  if (typeof opcoes.assinaturaB64 === "string") {
    if (!verificarAssinaturaEd25519(bytes, opcoes.assinaturaB64, opcoes.chavePublicaB64 ?? CHAVE_PUBLICA_GG)) {
      return { ok: false, motivo: "assinatura-invalida" };
    }
  }
  const extraido = extrairZip(bytes);
  if (!extraido.ok) return { ok: false, motivo: extraido.motivo };
  const normal = normalizarEntradasPacote(extraido.entradas);
  if (normal === null) return { ok: false, motivo: "pacote-invalido" };
  const arquivos = normal.filter((e) => !PREFIXOS_PROTEGIDOS.some((pre) => e.nome.startsWith(pre)));
  const nomes = new Set(arquivos.map((a) => a.nome));
  for (const obrig of ["package.json", "dist/host/node-cdp/cli.js", "dist/core/core.js"]) {
    if (!nomes.has(obrig)) return { ok: false, motivo: "pacote-invalido" };
  }
  const agora = opcoes.agora ?? new Date();
  const selo = `${agora.getTime()}-${process.pid}`;
  const backupDir = join(dirUpdates(opcoes.dataDir), `backup-${opcoes.versaoAnterior}-${selo}`);
  const estado = lerEstadoUpdates(opcoes.dataDir);
  const instalado: InstaladoInfo = {
    versaoAnterior: opcoes.versaoAnterior,
    versaoNova: opcoes.versaoNova,
    backupDir,
    arquivos: arquivos.map((a) => a.nome),
    aplicadoEm: agora.toISOString(),
  };
  // Backup dos arquivos existentes antes de qualquer escrita.
  try {
    mkdirSync(backupDir, { recursive: true });
    for (const a of arquivos) {
      const alvo = join(opcoes.raizPacote, a.nome);
      if (existsSync(alvo)) copiarArquivo(alvo, join(backupDir, a.nome));
    }
  } catch {
    return { ok: false, motivo: "backup-falhou" };
  }
  estado.instalado = instalado;
  estado.ultimaAcao = "aplicando";
  estado.atualizadoEm = agora.toISOString();
  salvarEstadoUpdates(opcoes.dataDir, estado);
  try {
    for (const a of arquivos) {
      const alvo = join(opcoes.raizPacote, a.nome);
      mkdirSync(dirname(alvo), { recursive: true });
      const tmp = `${alvo}.tmp-${selo}`;
      writeFileSync(tmp, a.dados);
      renameSync(tmp, alvo);
    }
  } catch {
    // Falha no meio da copia: restaura o backup imediatamente.
    const rb = rollbackAtualizacao({ dataDir: opcoes.dataDir, raizPacote: opcoes.raizPacote, agora });
    return { ok: false, motivo: "copia-falhou", rollback: rb.ok };
  }
  estado.ultimaAcao = "aplicado";
  estado.baixado = null;
  estado.disponivel = null;
  estado.atualizadoEm = agora.toISOString();
  salvarEstadoUpdates(opcoes.dataDir, estado);
  return {
    ok: true,
    versaoNova: opcoes.versaoNova,
    versaoAnterior: opcoes.versaoAnterior,
    arquivos: arquivos.length,
    backupDir,
  };
}

/** Desfaz a ultima atualizacao aplicada, restaurando o backup. */
export function rollbackAtualizacao(opcoes: {
  dataDir: string;
  raizPacote: string;
  agora?: Date;
}): { ok: boolean; motivo?: string; versaoRestaurada?: string; arquivos?: number } {
  const estado = lerEstadoUpdates(opcoes.dataDir);
  const inst = estado.instalado;
  if (inst === null) return { ok: false, motivo: "sem-atualizacao" };
  const backupDir = inst.backupDir;
  let restaurados = 0;
  try {
    for (const rel of inst.arquivos) {
      if (rel.includes("..") || rel.startsWith("/") || rel.startsWith("\\") || rel.includes("\\")) {
        return { ok: false, motivo: "estado-invalido" };
      }
      const alvo = join(opcoes.raizPacote, rel);
      const backup = join(backupDir, rel);
      if (existsSync(backup)) {
        copiarArquivo(backup, alvo);
        restaurados++;
      } else {
        rmSync(alvo, { force: true });
      }
    }
    rmSync(backupDir, { recursive: true, force: true });
  } catch {
    return { ok: false, motivo: "rollback-falhou" };
  }
  const agora = opcoes.agora ?? new Date();
  estado.instalado = null;
  estado.ultimaAcao = "rollback";
  estado.atualizadoEm = agora.toISOString();
  salvarEstadoUpdates(opcoes.dataDir, estado);
  return { ok: true, versaoRestaurada: inst.versaoAnterior, arquivos: restaurados };
}

/** Detecta versao do pacote instalado (`package.json` na raiz). */
export function lerVersaoPacote(raizPacote: string): string | null {
  try {
    const json: unknown = JSON.parse(readFileSync(join(raizPacote, "package.json"), "utf8"));
    if (json === null || typeof json !== "object") return null;
    const v = (json as { version?: unknown }).version;
    return typeof v === "string" && parseSemver(v) !== null ? v.trim() : null;
  } catch {
    return null;
  }
}

/** Limpa arquivos temporarios antigos de update (best-effort). */
export function hashCurto(bytes: Uint8Array): string {
  return sha256Hex(bytes).slice(0, 12);
}
