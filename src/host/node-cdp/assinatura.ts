/**
 * Verificacao de integridade das atualizacoes e da configuracao remota.
 *
 * - Ed25519 (Node `crypto` nativo; sem dependencias externas nem chave privada
 *   no repositorio): a chave publica fica fixada em `CHAVE_PUBLICA_GG`.
 * - SHA-256 para conferir o pacote baixado antes de assinar/extrair.
 * - Envelope assinado `gg-assinado-v1`: o `corpo` e uma string JSON assinada
 *   byte a byte, entao nao existe ambiguidade de canonicalizacao.
 *
 * A chave privada correspondente fica FORA do repositorio (por padrao em
 * `~/.opencode/keys/ggmenu-ed25519.pem`) e e usada apenas por
 * `tools/assinatura.mjs` para gerar `.sig` e `config/remoto.json`.
 */
import { createHash, createPublicKey, timingSafeEqual, verify, type KeyObject } from "node:crypto";

/** Chave publica Ed25519 crua (32 bytes em base64) do canal de update. */
export const CHAVE_PUBLICA_GG = "FP6KECouyj3i1tL1PhJcUk+XxdQuCyXhND6hjB+7rbc=";

export const FORMATO_ENVELOPE = "gg-assinado-v1";

/** Prefixo DER de uma chave publica SPKI Ed25519 (RFC 8410). */
const PREFIXO_SPKI_ED25519 = Buffer.from("302a300506032b6570032100", "hex");

const RE_BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;

export function decodificarBase64Estrito(texto: string): Buffer | null {
  if (typeof texto !== "string") return null;
  const limpo = texto.trim();
  if (limpo === "" || limpo.length % 4 !== 0 || !RE_BASE64.test(limpo)) return null;
  try {
    const buf = Buffer.from(limpo, "base64");
    return buf.length === 0 ? null : buf;
  } catch {
    return null;
  }
}

/** Monta a chave publica Ed25519 (SPKI DER) a partir dos 32 bytes crus em base64. */
export function chavePublicaDeBase64(publicaB64: string): KeyObject | null {
  const crua = decodificarBase64Estrito(publicaB64);
  if (crua === null || crua.length !== 32) return null;
  try {
    return createPublicKey({
      key: Buffer.concat([PREFIXO_SPKI_ED25519, crua]),
      format: "der",
      type: "spki",
    });
  } catch {
    return null;
  }
}

/**
 * Verifica uma assinatura Ed25519 destacada (base64) sobre `mensagem`.
 * Qualquer erro de formato/chave/assinatura devolve `false` sem lancar.
 */
export function verificarAssinaturaEd25519(
  mensagem: Uint8Array | string,
  assinaturaB64: string,
  chavePublicaB64: string = CHAVE_PUBLICA_GG,
): boolean {
  try {
    const chave = chavePublicaDeBase64(chavePublicaB64);
    if (chave === null) return false;
    const assinatura = decodificarBase64Estrito(assinaturaB64);
    if (assinatura === null || assinatura.length !== 64) return false;
    const dados = typeof mensagem === "string" ? Buffer.from(mensagem, "utf8") : Buffer.from(mensagem);
    return verify(null, dados, chave, assinatura) === true;
  } catch {
    return false;
  }
}

export function sha256Hex(dados: Uint8Array | string): string {
  return createHash("sha256").update(dados).digest("hex");
}

/** Compara SHA-256 em tempo constante (hex com 64 caracteres, com ou sem maiusculas). */
export function verificarSha256(dados: Uint8Array | string, esperadoHex: string): boolean {
  if (typeof esperadoHex !== "string") return false;
  const esperado = esperadoHex.trim().toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(esperado)) return false;
  const obtido = sha256Hex(dados);
  try {
    return timingSafeEqual(Buffer.from(obtido, "hex"), Buffer.from(esperado, "hex"));
  } catch {
    return false;
  }
}

/**
 * Le o texto de um arquivo `.sha256` (formato `sha256sum`: "<hex>  <nome>" ou
 * apenas o hex) e devolve o hash em minusculas, ou `null` se invalido.
 */
export function lerHashSha256Sum(texto: string): string | null {
  if (typeof texto !== "string") return null;
  const linha = texto.split(/\r?\n/).map((l) => l.trim()).find((l) => l !== "");
  if (linha === undefined) return null;
  const m = /^([0-9a-fA-F]{64})(?:\s+\*?(.+))?$/.exec(linha);
  if (m === null) return null;
  return (m[1] ?? "").toLowerCase();
}

export interface EnvelopeAssinado {
  formato: typeof FORMATO_ENVELOPE;
  corpo: string;
  assinatura: string;
}

export type ResultadoAbrirEnvelope =
  | { ok: true; corpo: string; json: unknown }
  | { ok: false; motivo: string };

/** Abre e verifica um envelope assinado (`gg-assinado-v1`). */
export function abrirEnvelopeAssinado(texto: string, chavePublicaB64: string = CHAVE_PUBLICA_GG): ResultadoAbrirEnvelope {
  let bruto: unknown;
  try {
    bruto = JSON.parse(texto) as unknown;
  } catch {
    return { ok: false, motivo: "json-invalido" };
  }
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) {
    return { ok: false, motivo: "formato-invalido" };
  }
  const o = bruto as Record<string, unknown>;
  if (o.formato !== FORMATO_ENVELOPE) return { ok: false, motivo: "formato-invalido" };
  if (typeof o.corpo !== "string" || o.corpo.trim() === "") return { ok: false, motivo: "corpo-invalido" };
  if (typeof o.assinatura !== "string" || o.assinatura.trim() === "") {
    return { ok: false, motivo: "assinatura-invalida" };
  }
  if (!verificarAssinaturaEd25519(o.corpo, o.assinatura, chavePublicaB64)) {
    return { ok: false, motivo: "assinatura-invalida" };
  }
  let json: unknown;
  try {
    json = JSON.parse(o.corpo) as unknown;
  } catch {
    return { ok: false, motivo: "corpo-invalido" };
  }
  return { ok: true, corpo: o.corpo, json };
}
