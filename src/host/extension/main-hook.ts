/**
 * Hook de main world da extensao (content script `world:"MAIN"`,
 * `run_at:"document_start"`).
 *
 * Delega a observacao (WebSocket, fetch/XHR, clones open-source) ao nucleo
 * compartilhado `src/host/hooks/` — o mesmo usado pelo host CDP — e mantem o
 * protocolo passthrough da extensao:
 *  - cada panoId detectado e anunciado ao isolated world por `window.postMessage`
 *    no canal `gg-ext-v1` (`{__ggExt:"gg-ext-v1", tipo:"pano", eventos:[...]}`);
 *  - o bridge responde `tipo:"hello"` e o hook reenvia os ultimos eventos
 *    (replay) para cobrir a janela entre `document_start` e `document_end`.
 *
 * Tudo em try/catch: nunca lanca nem altera o retorno/ordem das APIs do jogo.
 * Sem API key, sem eval, sem rede.
 */

import { instalarHooks, type HooksApi, type JanelaHooks } from "../hooks/nucleo.js";
import { HOOKS_MARCA, type EventoHook } from "../hooks/tipos.js";

const CANAL = "gg-ext-v1";
const MARCA = "__ggExt";
const MAX_RECENTES = 16;
const MAX_FRAME_WS_CHARS = 16_384;
const MOTIVOS_WS = new Set([
  "enviado",
  "ws-send-desligado",
  "sem-conexao",
  "conexao-fechada",
  "invalido",
  "falha-envio",
  "sem-hook",
]);

interface EventoPano {
  panoId: string;
  origem: string;
  rodada?: number;
  total?: number;
  modo?: string;
}

const recentes: EventoPano[] = [];
const vistos = new Set<string>();

function postar(dados: Record<string, unknown>): void {
  try {
    window.postMessage({ [MARCA]: CANAL, ...dados }, "*");
  } catch {
    // janela indisponivel
  }
}

function anunciar(candidatos: readonly EventoPano[]): void {
  const novos: EventoPano[] = [];
  for (const ev of candidatos) {
    if (typeof ev.panoId !== "string" || ev.panoId === "") continue;
    const chave = `${ev.panoId}|${ev.origem}|${ev.rodada ?? ""}|${ev.total ?? ""}|${ev.modo ?? ""}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    if (vistos.size > 256) {
      for (const k of vistos) {
        if (vistos.size <= 128) break;
        vistos.delete(k);
      }
    }
    recentes.push(ev);
    if (recentes.length > MAX_RECENTES) recentes.shift();
    novos.push(ev);
  }
  if (novos.length > 0) postar({ tipo: "pano", eventos: novos });
}

function emitirHooks(ev: EventoHook): void {
  try {
    if (ev.tipo === "pano") {
      const evento: EventoPano = { panoId: ev.panoId, origem: ev.origem };
      if (ev.rodada !== undefined) evento.rodada = ev.rodada;
      if (ev.total !== undefined) evento.total = ev.total;
      if (ev.modo !== undefined) evento.modo = ev.modo;
      anunciar([evento]);
      return;
    }
    if (ev.tipo === "pronto") {
      postar({ tipo: "pronto", versao: ev.versao, config: ev.config, recursos: ev.recursos });
      return;
    }
    postar({ tipo: "hook", evento: ev });
  } catch {
    // transporte da extensao nunca derruba a pagina
  }
}

interface AckWs {
  ok: boolean;
  motivo: string;
  enviados: number;
  conexoes: number;
  bytes?: number;
}

function respostaWsNormalizada(r: unknown): AckWs {
  const falha = (motivo: string): AckWs => ({ ok: false, motivo, enviados: 0, conexoes: 0 });
  if (r === null || typeof r !== "object" || Array.isArray(r)) return falha("sem-hook");
  const o = r as Record<string, unknown>;
  const motivo = typeof o.motivo === "string" && MOTIVOS_WS.has(o.motivo) ? o.motivo : o.ok === true ? "enviado" : "falha-envio";
  const n = (v: unknown): number =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(1000, Math.trunc(v)) : 0;
  const saida: AckWs = {
    ok: o.ok === true && motivo === "enviado",
    motivo,
    enviados: n(o.enviados),
    conexoes: n(o.conexoes),
  };
  if (typeof o.bytes === "number" && Number.isFinite(o.bytes) && o.bytes >= 0) {
    saida.bytes = Math.min(100_000, Math.trunc(o.bytes));
  }
  return saida;
}

function tratarEnvioWs(api: HooksApi | null, dados: Record<string, unknown>): void {
  const reqId = dados.reqId;
  if (typeof reqId !== "number" || !Number.isInteger(reqId) || reqId <= 0 || reqId > 1_000_000_000) return;
  const frame = dados.frame;
  const finalizar = (r: AckWs): void => {
    postar({
      tipo: "ws-send-ack",
      reqId: Math.trunc(reqId),
      ok: r.ok,
      motivo: r.motivo,
      enviados: r.enviados,
      conexoes: r.conexoes,
      ...(r.bytes !== undefined ? { bytes: r.bytes } : {}),
    });
  };
  if (typeof frame !== "string" || frame === "" || frame.length > MAX_FRAME_WS_CHARS) {
    finalizar({ ok: false, motivo: "invalido", enviados: 0, conexoes: 0 });
    return;
  }
  if (api === null || typeof api.enviarWs !== "function") {
    finalizar({ ok: false, motivo: "sem-hook", enviados: 0, conexoes: 0 });
    return;
  }
  try {
    finalizar(respostaWsNormalizada(api.enviarWs(frame)));
  } catch {
    finalizar({ ok: false, motivo: "falha-envio", enviados: 0, conexoes: 0 });
  }
}

function instalarListenerHello(obterApi: () => HooksApi | null): void {
  try {
    window.addEventListener("message", (ev) => {
      try {
        if (ev.source !== window) return;
        const dados = ev.data as Record<string, unknown> | null;
        if (dados === null || typeof dados !== "object" || dados[MARCA] !== CANAL) return;
        if (dados.tipo === "hello") {
          if (recentes.length > 0) postar({ tipo: "pano", eventos: recentes.slice(-MAX_RECENTES), replay: true });
          return;
        }
        if (dados.tipo === "ws-send") tratarEnvioWs(obterApi(), dados);
      } catch {
        // mensagem ignorada
      }
    });
  } catch {
    // sem listener de hello
  }
}

let hooksApi: HooksApi | null = null;
try {
  hooksApi = instalarHooks({
    win: window as unknown as JanelaHooks,
    origem: "extensao",
    emitir: emitirHooks,
  });
} catch {
  // mantem a pagina sem hooks
}
function obterApiHooks(): HooksApi | null {
  if (hooksApi !== null) return hooksApi;
  try {
    const bruto = (window as unknown as Record<string, unknown>)[HOOKS_MARCA];
    if (bruto !== null && typeof bruto === "object") return bruto as HooksApi;
  } catch {
    // sem api
  }
  return null;
}
instalarListenerHello(obterApiHooks);
