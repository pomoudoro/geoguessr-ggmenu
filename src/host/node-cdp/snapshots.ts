/**
 * Snapshots de rodada: PNG (Page.captureScreenshot) + metadados JSON em
 * `data/snapshots/`, com poda por quantidade para nao crescer sem limite.
 */

import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const MAX_SNAPSHOTS_PADRAO = 30;
const MAX_PNG_BYTES = 8 * 1024 * 1024;

export function nomeArquivoSnapshot(agoraMs: number, rodada: number | null, tipo: string): string {
  const d = new Date(Number.isFinite(agoraMs) ? agoraMs : Date.now());
  const iso = d.toISOString();
  const selo = iso.slice(0, 19).replace(/[-:]/g, "").replace("T", "-");
  const r = rodada !== null && Number.isFinite(rodada) ? `r${Math.max(0, Math.trunc(rodada))}` : "r-";
  const t = (typeof tipo === "string" ? tipo : "rodada").replace(/[^a-z0-9_-]/gi, "").slice(0, 24) || "rodada";
  return `snap-${selo}-${r}-${t}`;
}

/** Remove snapshots antigos (pares .png/.json), mantendo os `max` mais recentes. */
export function podarSnapshots(dir: string, max: number = MAX_SNAPSHOTS_PADRAO): string[] {
  const limite = Number.isFinite(max) && max >= 0 ? Math.trunc(max) : MAX_SNAPSHOTS_PADRAO;
  if (!existsSync(dir)) return [];
  let arquivos: string[];
  try {
    arquivos = readdirSync(dir).filter((f) => /^snap-.*\.png$/.test(f)).sort();
  } catch {
    return [];
  }
  const remover = arquivos.length > limite ? arquivos.slice(0, arquivos.length - limite) : [];
  const removidos: string[] = [];
  for (const png of remover) {
    const base = png.replace(/\.png$/, "");
    try {
      rmSync(join(dir, png), { force: true });
      rmSync(join(dir, `${base}.json`), { force: true });
      removidos.push(png);
    } catch {
      /* poda best-effort */
    }
  }
  return removidos;
}

export interface ResultadoSnapshot {
  ok: boolean;
  png: string | null;
  meta: string | null;
  motivo: string | null;
}

/** Salva PNG base64 + sidecar JSON; valida tamanho e poda a pasta. */
export function salvarSnapshot(
  dir: string,
  entrada: {
    agoraMs?: number;
    rodada?: number | null;
    tipo?: string;
    pngBase64: string;
    meta?: Record<string, unknown>;
    max?: number;
  },
): ResultadoSnapshot {
  const base64 = typeof entrada.pngBase64 === "string" ? entrada.pngBase64.trim() : "";
  if (base64 === "") return { ok: false, png: null, meta: null, motivo: "png vazio" };
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(base64)) return { ok: false, png: null, meta: null, motivo: "base64 invalido" };
  const limpo = base64.replace(/\s+/g, "");
  let bytes: Buffer;
  try {
    bytes = Buffer.from(limpo, "base64");
  } catch {
    return { ok: false, png: null, meta: null, motivo: "base64 invalido" };
  }
  if (bytes.length === 0) return { ok: false, png: null, meta: null, motivo: "png vazio" };
  if (bytes.length > MAX_PNG_BYTES) return { ok: false, png: null, meta: null, motivo: "png grande demais" };
  const agoraMs = typeof entrada.agoraMs === "number" && Number.isFinite(entrada.agoraMs) ? entrada.agoraMs : Date.now();
  const nome = nomeArquivoSnapshot(agoraMs, entrada.rodada ?? null, entrada.tipo ?? "rodada");
  try {
    mkdirSync(dir, { recursive: true });
    const png = join(dir, `${nome}.png`);
    const meta = join(dir, `${nome}.json`);
    writeFileSync(png, bytes);
    writeFileSync(
      meta,
      JSON.stringify({ ts: new Date(agoraMs).toISOString(), rodada: entrada.rodada ?? null, tipo: entrada.tipo ?? "rodada", bytes: bytes.length, ...(entrada.meta ?? {}) }, null, 2),
      "utf8",
    );
    podarSnapshots(dir, entrada.max ?? MAX_SNAPSHOTS_PADRAO);
    return { ok: true, png, meta, motivo: null };
  } catch (erro) {
    return { ok: false, png: null, meta: null, motivo: erro instanceof Error ? erro.message : String(erro) };
  }
}
