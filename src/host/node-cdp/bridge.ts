/**
 * Ponte local de chat/automacao: HTTP em 127.0.0.1 com allow-list de acoes
 * (`emoji`, `pausar`, `retomar`, `status`), corpo JSON <= 4 KB, token opcional
 * e rate limit por minuto. Loga cada chamada via `aoLog`.
 */

import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

export const ACOES_PONTE = ["emoji", "ws-send", "pausar", "retomar", "status"] as const;
export type AcaoPonte = (typeof ACOES_PONTE)[number];
export const LIMITE_CORPO_PONTE_BYTES = 4096;
export const LIMITE_PONTE_POR_MINUTO_PADRAO = 30;

export function acaoPonteValida(v: unknown): v is AcaoPonte {
  return typeof v === "string" && (ACOES_PONTE as readonly string[]).includes(v);
}

export class LimiteTaxaPonte {
  readonly #max: number;
  readonly #janelaMs: number;
  readonly #agora: () => number;
  #marcas: number[] = [];

  constructor(max: number = LIMITE_PONTE_POR_MINUTO_PADRAO, janelaMs = 60_000, agora: () => number = Date.now) {
    this.#max = Number.isFinite(max) && max > 0 ? Math.trunc(max) : LIMITE_PONTE_POR_MINUTO_PADRAO;
    this.#janelaMs = Number.isFinite(janelaMs) && janelaMs > 0 ? janelaMs : 60_000;
    this.#agora = agora;
  }

  permitir(): boolean {
    const agora = this.#agora();
    this.#marcas = this.#marcas.filter((m) => agora - m < this.#janelaMs);
    if (this.#marcas.length >= this.#max) return false;
    this.#marcas.push(agora);
    return true;
  }
}

export function tokenPonteValido(
  cabecalhos: Record<string, string | string[] | undefined>,
  token: string | null,
): boolean {
  if (token === null || token === "") return true;
  const bruto = cabecalhos["x-bridge-token"] ?? cabecalhos["authorization"];
  const valor = Array.isArray(bruto) ? bruto[0] : bruto;
  if (typeof valor !== "string") return false;
  const limpo = valor.startsWith("Bearer ") ? valor.slice(7).trim() : valor.trim();
  return limpo === token;
}

export type ResultadoValidacaoPonte =
  | { ok: true; acao: AcaoPonte; dados: Record<string, unknown> }
  | { ok: false; status: number; erro: string };

/** Valida metodo, tamanho, token, rate limit, JSON e allow-list (puro). */
export function validarRequisicaoPonte(entrada: {
  metodo: string | undefined;
  corpo: string;
  bytes?: number;
  cabecalhos?: Record<string, string | string[] | undefined>;
  token: string | null;
  limite: LimiteTaxaPonte;
}): ResultadoValidacaoPonte {
  if (entrada.metodo !== "POST") return { ok: false, status: 405, erro: "metodo nao permitido" };
  const bytes = entrada.bytes ?? Buffer.byteLength(entrada.corpo, "utf8");
  if (bytes > LIMITE_CORPO_PONTE_BYTES) return { ok: false, status: 413, erro: "corpo maior que 4 KB" };
  if (!tokenPonteValido(entrada.cabecalhos ?? {}, entrada.token)) {
    return { ok: false, status: 401, erro: "token invalido" };
  }
  if (!entrada.limite.permitir()) return { ok: false, status: 429, erro: "rate limit" };
  let obj: unknown;
  try {
    obj = JSON.parse(entrada.corpo === "" ? "{}" : entrada.corpo) as unknown;
  } catch {
    return { ok: false, status: 400, erro: "json invalido" };
  }
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
    return { ok: false, status: 400, erro: "corpo deve ser objeto JSON" };
  }
  const dados = obj as Record<string, unknown>;
  if (!acaoPonteValida(dados.acao)) {
    return { ok: false, status: 400, erro: "acao nao permitida" };
  }
  return { ok: true, acao: dados.acao, dados };
}

function responder(res: ServerResponse, status: number, corpo: Record<string, unknown>): void {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(texto);
}

export interface ServidorPonte {
  porta: number;
  url: string;
  fechar(): Promise<void>;
}

export function iniciarServidorPonte(opcoes: {
  porta: number;
  token?: string | null;
  aoAcao: (acao: AcaoPonte, dados: Record<string, unknown>) => Promise<unknown> | unknown;
  aoLog?: (linha: Record<string, unknown>) => void;
  maxPorMinuto?: number;
  agora?: () => number;
}): Promise<ServidorPonte> {
  if (!Number.isInteger(opcoes.porta) || opcoes.porta < 0 || opcoes.porta > 65535) {
    return Promise.reject(new Error(`porta da ponte invalida: ${opcoes.porta}`));
  }
  const token = typeof opcoes.token === "string" && opcoes.token.trim() !== "" ? opcoes.token.trim() : null;
  const limite = new LimiteTaxaPonte(opcoes.maxPorMinuto ?? LIMITE_PONTE_POR_MINUTO_PADRAO, 60_000, opcoes.agora ?? Date.now);
  const registrar = (linha: Record<string, unknown>): void => {
    try {
      opcoes.aoLog?.(linha);
    } catch {
      /* log nunca quebra a ponte */
    }
  };
  return new Promise((resolve, reject) => {
    const servidor: Server = createServer((req: IncomingMessage, res: ServerResponse) => {
      const metodo = req.method;
      const url = (req.url ?? "/").split("?")[0] ?? "/";
      if (url !== "/acao" && url !== "/" && url !== "/status") {
        responder(res, 404, { ok: false, erro: "nao encontrado" });
        return;
      }
      if (metodo === "GET" && (url === "/status" || url === "/")) {
        const cabecalhos = req.headers as Record<string, string | string[] | undefined>;
        if (!tokenPonteValido(cabecalhos, token)) {
          responder(res, 401, { ok: false, erro: "token invalido" });
          return;
        }
        Promise.resolve(opcoes.aoAcao("status", {}))
          .then((resultado) => {
            responder(res, 200, { ok: true, acao: "status", resultado: resultado ?? null });
          })
          .catch(() => responder(res, 500, { ok: false, erro: "falha no status" }));
        return;
      }
      const partes: Buffer[] = [];
      let bytes = 0;
      let estourado = false;
      req.on("data", (chunk: Buffer) => {
        bytes += chunk.length;
        if (bytes > LIMITE_CORPO_PONTE_BYTES) {
          estourado = true;
          responder(res, 413, { ok: false, erro: "corpo maior que 4 KB" });
          req.destroy();
          return;
        }
        partes.push(chunk);
      });
      req.on("end", () => {
        if (estourado) return;
        const corpo = Buffer.concat(partes).toString("utf8");
        const v = validarRequisicaoPonte({
          metodo,
          corpo,
          bytes,
          cabecalhos: req.headers as Record<string, string | string[] | undefined>,
          token,
          limite,
        });
        if (!v.ok) {
          registrar({ evento: "ponte-acao", acao: null, ok: false, status: v.status, motivo: v.erro, ip: req.socket.remoteAddress ?? null });
          responder(res, v.status, { ok: false, erro: v.erro });
          return;
        }
        Promise.resolve()
          .then(() => opcoes.aoAcao(v.acao, v.dados))
          .then((resultado) => {
            registrar({ evento: "ponte-acao", acao: v.acao, ok: true, status: 200, ip: req.socket.remoteAddress ?? null });
            responder(res, 200, { ok: true, acao: v.acao, resultado: resultado ?? null });
          })
          .catch((erro) => {
            const motivo = erro instanceof Error ? erro.message : String(erro);
            registrar({ evento: "ponte-acao", acao: v.acao, ok: false, status: 500, motivo: motivo.slice(0, 200), ip: req.socket.remoteAddress ?? null });
            responder(res, 500, { ok: false, erro: "falha ao executar acao" });
          });
      });
      req.on("error", () => {
        if (!estourado) responder(res, 400, { ok: false, erro: "requisicao invalida" });
      });
    });
    servidor.once("error", (erro) => reject(erro));
    servidor.listen(opcoes.porta, "127.0.0.1", () => {
      const end = servidor.address();
      const porta = end !== null && typeof end === "object" ? end.port : opcoes.porta;
      resolve({
        porta,
        url: `http://127.0.0.1:${porta}/`,
        fechar: () =>
          new Promise<void>((ok) => {
            try {
              servidor.close(() => ok());
            } catch {
              ok();
            }
          }),
      });
    });
  });
}
