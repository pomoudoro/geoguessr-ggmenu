/**
 * Bridge do isolated world (content script `document_end`, depois de
 * `core.js`).
 *
 * Fluxo:
 *  - escuta os eventos de pano do main hook (`window.postMessage`, canal
 *    `gg-ext-v1`, validando `source === window` e o formato do panoId);
 *  - entrega `pano` ao Core (`__GG_CORE__.entregarPano`, bundle inalterado);
 *  - pede a resolução ao service worker pelo port `gg-resolve` (Resolver
 *    keyless, rota B) e entrega `__GG_CORE__.entregarResposta`;
 *  - publica o diagnóstico da ponte em `document.documentElement.dataset.ggExt`
 *    (`data-gg-ext`, JSON pequeno, sem segredo) para inspeção via CDP.
 *
 * Sem API key. Todo caminho assíncrono tem catch/timeout: 0 unhandledrejection.
 */

import type { RespostaResolve } from "../../resolver/contract.js";
import { normalizePanoId } from "../../resolver/pano.js";

const CANAL = "gg-ext-v1";
const MARCA = "__ggExt";
const NOME_PORT = "gg-resolve";
const TIMEOUT_RESOLVE_MS = 12_000;
const MAX_TENTATIVAS_REENVIO = 2;
const VERSAO_BRIDGE = "gg-ext-1.3.1";

interface ApiCoreMin {
  readonly versao?: string;
  entregarPano(entrada: unknown): unknown;
  entregarResposta(entrada: unknown): unknown;
  entregarGameState?(frame: unknown): unknown;
  entregarEventoHud?(entrada: unknown): unknown;
  estado(): EstadoCoreMin | null;
}

interface ResultadoWsAck {
  ok: boolean;
  motivo: string;
  enviados?: number;
  conexoes?: number;
  bytes?: number;
}

interface EstadoCoreMin {
  ativo?: boolean;
  morto?: boolean;
  status?: string;
  pano?: { panoId?: string | null; rodada?: number | null; total?: number | null; modo?: string | null } | null;
  resposta?: {
    ok?: boolean;
    lat?: number | null;
    lng?: number | null;
    fonte?: string | null;
    confianca?: number | null;
    latencia_ms?: number | null;
    erro?: string | null;
    pais?: string | null;
    onde?: string | null;
    cache?: string | null;
  } | null;
  contadores?: Record<string, number>;
}

interface EventoPano {
  panoId: string;
  origem: string;
  rodada?: number;
  total?: number;
  modo?: string;
}

interface MetaPano {
  rodada?: number;
  total?: number;
  modo?: string;
}

interface Pendente {
  reqId: number;
  panoId: string;
  inicioMs: number;
  tentativas: number;
  timer: ReturnType<typeof setTimeout>;
}

interface DiagBridge {
  v: number;
  extensao: string;
  iniciadoEm: string;
  panoId: string | null;
  panoEventos: number;
  origem: string | null;
  reqId: number | null;
  portConectado: boolean;
  swPronto: boolean;
  swVersao: string | null;
  respostas: number;
  respostasOk: number;
  erros: number;
  ultimoErro: string | null;
  ultimaResposta: Record<string, unknown> | null;
  core: Record<string, unknown> | null;
  /** Contador S4 do escopo do Core/bridge: `unhandledrejection` no isolated world. */
  unhandledRejection: number;
  /** Contador S4 do escopo do Core/bridge: `error` no isolated world. */
  windowErrors: number;
  ts: string;
}

const diag: DiagBridge = {
  v: 1,
  extensao: VERSAO_BRIDGE,
  iniciadoEm: new Date().toISOString(),
  panoId: null,
  panoEventos: 0,
  origem: null,
  reqId: null,
  portConectado: false,
  swPronto: false,
  swVersao: null,
  respostas: 0,
  respostasOk: 0,
  erros: 0,
  ultimoErro: null,
  ultimaResposta: null,
  core: null,
  unhandledRejection: 0,
  windowErrors: 0,
  ts: new Date().toISOString(),
};

// S4: contabiliza rejeições não tratadas e erros do escopo do Core (isolated
// world) desde o primeiro instante do bridge; nunca repassa ao console do host.
try {
  window.addEventListener("unhandledrejection", (ev) => {
    try {
      diag.unhandledRejection++;
      diag.ultimoErro = `unhandledrejection: ${mensagemErro(ev.reason)}`;
      postarDiag();
    } catch {
      // contador best-effort
    }
  });
  window.addEventListener("error", (ev) => {
    try {
      if (ev.filename && ev.filename.startsWith("chrome-extension://")) {
        diag.windowErrors++;
        diag.ultimoErro = `error: ${String(ev.message).slice(0, 160)}`;
        postarDiag();
      }
    } catch {
      // contador best-effort
    }
  });
} catch {
  // sem window: segue sem contadores
}

let port: chrome.Port | null = null;
let seq = 0;
let panoAtual: string | null = null;
const pendentes = new Map<number, Pendente>();
const metaPorPano = new Map<string, MetaPano>();
const respostasPorPano = new Map<string, RespostaResolve>();
const vistos = new Set<string>();
const reentreguesComMeta = new Set<string>();
const MAX_FRAME_WS_CHARS = 16_384;
const TIMEOUT_WS_SEND_MS = 3000;
const MOTIVOS_WS = new Set([
  "enviado",
  "ws-send-desligado",
  "sem-conexao",
  "conexao-fechada",
  "invalido",
  "falha-envio",
  "sem-hook",
  "timeout",
]);
let wsSeq = 0;
const wsPendentes = new Map<number, { resolver: (r: ResultadoWsAck) => void; timer: ReturnType<typeof setTimeout> }>();

function mensagemErro(erro: unknown): string {
  const texto = erro instanceof Error ? erro.message : String(erro);
  return texto.slice(0, 200);
}

function obterCore(): ApiCoreMin | null {
  try {
    const bruto = (globalThis as unknown as { __GG_CORE__?: unknown }).__GG_CORE__;
    if (bruto === null || typeof bruto !== "object") return null;
    return bruto as ApiCoreMin;
  } catch {
    return null;
  }
}

function snapshotCore(): void {
  try {
    const core = obterCore();
    if (core === null) {
      diag.core = null;
      return;
    }
    const est = typeof core.estado === "function" ? core.estado() : null;
    if (est === null || est === undefined) {
      diag.core = null;
      return;
    }
    const c = est.contadores ?? {};
    const r = est.resposta ?? null;
    diag.core = {
      versao: typeof core.versao === "string" ? core.versao : null,
      ativo: est.ativo === true,
      morto: est.morto === true,
      status: est.status ?? null,
      panoId: est.pano?.panoId ?? null,
      panoRodada: est.pano?.rodada ?? null,
      panoTotal: est.pano?.total ?? null,
      panoModo: est.pano?.modo ?? null,
      respostaOk: r?.ok === true,
      respostaErro: r?.erro ?? null,
      respostaFonte: r?.fonte ?? null,
      respostaPais: r?.pais ?? null,
      respostaCoord:
        r?.ok === true && typeof r.lat === "number" && typeof r.lng === "number"
          ? { lat: r.lat, lng: r.lng }
          : null,
      respostaOnde: r?.onde ?? null,
      contadores: {
        eventos: Number(c.eventos ?? 0),
        panos: Number(c.panos ?? 0),
        ok: Number(c.ok ?? 0),
        erro: Number(c.erro ?? 0),
        autoPins: Number(c.autoPins ?? 0),
        errosInternos: Number(c.errosInternos ?? 0),
      },
    };
  } catch {
    diag.core = null;
  }
}

function postarDiag(): void {
  try {
    diag.ts = new Date().toISOString();
    const el = document.documentElement;
    if (el === null) return;
    el.dataset.ggExt = JSON.stringify(diag);
  } catch {
    // sem DOM ainda
  }
}

function registrarErro(onde: string, erro: unknown): void {
  diag.erros++;
  diag.ultimoErro = `${onde}: ${mensagemErro(erro)}`;
  try {
    console.warn("[gg-ext] erro", onde, mensagemErro(erro));
  } catch {
    // console indisponível
  }
  postarDiag();
}

function postarMainWorld(dados: Record<string, unknown>): void {
  try {
    window.postMessage({ [MARCA]: CANAL, ...dados }, "*");
  } catch {
    // janela indisponível
  }
}

function origemSegura(): string | null {
  try {
    return location.href.slice(0, 2048);
  } catch {
    return null;
  }
}

function conectar(): chrome.Port | null {
  if (port !== null) return port;
  try {
    const p = chrome.runtime.connect({ name: NOME_PORT });
    port = p;
    diag.portConectado = true;
    p.onMessage.addListener((msg: unknown) => {
      try {
        aoMensagemSw(p, msg);
      } catch (erro) {
        registrarErro("onMessage-sw", erro);
      }
    });
    p.onDisconnect.addListener(() => {
      try {
        aoDesconectar(p);
      } catch (erro) {
        registrarErro("onDisconnect-sw", erro);
      }
    });
    postarDiag();
    return p;
  } catch (erro) {
    registrarErro("connect", erro);
    return null;
  }
}

function aoDesconectar(p: chrome.Port): void {
  if (port !== p) return;
  port = null;
  diag.portConectado = false;
  diag.swPronto = false;
  postarDiag();
  // SW pode ter sido encerrado pelo idle: reconecta e reenvia pendências (cap 2).
  if (pendentes.size > 0) {
    const novo = conectar();
    if (novo !== null) {
      for (const pend of pendentes.values()) {
        if (pend.tentativas >= MAX_TENTATIVAS_REENVIO) continue;
        pend.tentativas++;
        enviarResolve(novo, pend.reqId, pend.panoId);
      }
    }
  }
}

function enviarResolve(p: chrome.Port, reqId: number, panoId: string): void {
  try {
    p.postMessage({ v: 1, tipo: "resolve", panoId, reqId });
  } catch (erro) {
    registrarErro("postMessage-resolve", erro);
  }
}

interface RespostaSw {
  tipo?: unknown;
  reqId?: unknown;
  panoId?: unknown;
  resposta?: unknown;
}

function respostaValida(bruta: unknown, reqId: number, panoId: string): RespostaResolve | null {
  if (bruta === null || typeof bruta !== "object" || Array.isArray(bruta)) return null;
  const r = bruta as Record<string, unknown>;
  if (r.v !== 1 || r.reqId !== reqId) return null;
  if (typeof r.panoId === "string" && r.panoId !== panoId) return null;
  if (r.ok === true) {
    const lat = r.lat;
    const lng = r.lng;
    if (typeof lat !== "number" || !Number.isFinite(lat) || typeof lng !== "number" || !Number.isFinite(lng)) return null;
    return {
      v: 1,
      reqId,
      ok: true,
      panoId,
      lat,
      lng,
      pais: typeof r.pais === "string" ? r.pais : null,
      fonte: r.fonte === "manual" ? "manual" : "keyless-rpc",
      latencia_ms: typeof r.latencia_ms === "number" && Number.isFinite(r.latencia_ms) ? Math.max(0, Math.round(r.latencia_ms)) : 0,
      cache: r.cache === "hit" ? "hit" : "miss",
      confianca: typeof r.confianca === "number" && Number.isFinite(r.confianca) ? r.confianca : 0.9,
      status: "OK",
      ts: typeof r.ts === "string" && r.ts !== "" ? r.ts : new Date().toISOString(),
    };
  }
  if (r.ok === false) {
    const erro = typeof r.erro === "string" ? r.erro : "UPSTREAM";
    const codigos = new Set(["OVER_QUERY_LIMIT", "NOT_FOUND", "TIMEOUT", "BAD_PANOID", "UPSTREAM"]);
    return {
      v: 1,
      reqId,
      ok: false,
      erro: (codigos.has(erro) ? erro : "UPSTREAM") as "OVER_QUERY_LIMIT" | "NOT_FOUND" | "TIMEOUT" | "BAD_PANOID" | "UPSTREAM",
      latencia_ms: typeof r.latencia_ms === "number" && Number.isFinite(r.latencia_ms) ? Math.max(0, Math.round(r.latencia_ms)) : 0,
    };
  }
  return null;
}

function montarPayloadResposta(panoId: string, resposta: RespostaResolve): Record<string, unknown> {
  if (!resposta.ok) {
    return { panoId, ok: false, erro: resposta.erro, latencia_ms: resposta.latencia_ms };
  }
  return {
    panoId,
    ok: true,
    lat: resposta.lat,
    lng: resposta.lng,
    pais: resposta.pais,
    fonte: resposta.fonte,
    confianca: resposta.confianca,
    latencia_ms: resposta.latencia_ms,
    cache: resposta.cache,
    status: resposta.status,
    ts: resposta.ts,
  };
}

function entregarRespostaCore(panoId: string, resposta: RespostaResolve): void {
  const core = obterCore();
  const payload = montarPayloadResposta(panoId, resposta);
  diag.respostas++;
  diag.ultimaResposta = payload;
  if (resposta.ok) diag.respostasOk++;
  if (core !== null) {
    try {
      core.entregarResposta(payload);
    } catch (erro) {
      registrarErro("entregarResposta", erro);
    }
  }
  snapshotCore();
  postarDiag();
}

function aoMensagemSw(p: chrome.Port, bruto: unknown): void {
  if (port !== p) return;
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return;
  const msg = bruto as RespostaSw;
  if (msg.tipo === "sw-pronto") {
    diag.swPronto = true;
    diag.swVersao = typeof (bruto as { versao?: unknown }).versao === "string" ? ((bruto as { versao?: string }).versao ?? null) : null;
    postarDiag();
    return;
  }
  if (msg.tipo !== "resolve-resposta") return;
  const reqId = typeof msg.reqId === "number" && Number.isFinite(msg.reqId) ? Math.trunc(msg.reqId) : null;
  if (reqId === null) return;
  const pend = pendentes.get(reqId);
  if (pend === undefined) return;
  const resposta = respostaValida(msg.resposta, reqId, pend.panoId);
  if (resposta === null) {
    registrarErro("resposta-invalida", `reqId=${reqId}`);
    return;
  }
  clearTimeout(pend.timer);
  pendentes.delete(reqId);
  respostasPorPano.set(pend.panoId, resposta);
  if (respostasPorPano.size > 64) {
    for (const k of respostasPorPano.keys()) {
      if (respostasPorPano.size <= 32) break;
      respostasPorPano.delete(k);
    }
  }
  if (pend.panoId === panoAtual) entregarRespostaCore(pend.panoId, resposta);
}

function aoTimeout(reqId: number): void {
  const pend = pendentes.get(reqId);
  if (pend === undefined) return;
  pendentes.delete(reqId);
  const latencia = Math.max(0, Date.now() - pend.inicioMs);
  registrarErro("timeout-resolve", `reqId=${reqId} pano=${pend.panoId}`);
  if (pend.panoId === panoAtual) {
    entregarRespostaCore(pend.panoId, { v: 1, reqId, ok: false, erro: "TIMEOUT", latencia_ms: latencia });
  }
}

function solicitarResolve(panoId: string): void {
  const reqId = ++seq;
  diag.reqId = reqId;
  const p = conectar();
  if (p === null) {
    // sem port: entrega TIMEOUT local imediatamente (o próximo pano tenta de novo)
    diag.erros++;
    diag.ultimoErro = "connect: sem port para resolver";
    respostasPorPano.set(panoId, { v: 1, reqId, ok: false, erro: "TIMEOUT", latencia_ms: 0 });
    entregarRespostaCore(panoId, { v: 1, reqId, ok: false, erro: "TIMEOUT", latencia_ms: 0 });
    return;
  }
  const pend: Pendente = {
    reqId,
    panoId,
    inicioMs: Date.now(),
    tentativas: 0,
    timer: setTimeout(() => {
      try {
        aoTimeout(reqId);
      } catch (erro) {
        registrarErro("timeout-cb", erro);
      }
    }, TIMEOUT_RESOLVE_MS),
  };
  pendentes.set(reqId, pend);
  postarDiag();
  enviarResolve(p, reqId, panoId);
}

function entregarPanoCore(panoId: string, core: ApiCoreMin): void {
  const meta = metaPorPano.get(panoId) ?? {};
  const entrada: Record<string, unknown> = { panoId };
  if (meta.rodada !== undefined) entrada.rodada = meta.rodada;
  if (meta.total !== undefined) entrada.total = meta.total;
  if (meta.modo !== undefined) entrada.modo = meta.modo;
  const url = origemSegura();
  if (url !== null) entrada.url = url;
  try {
    core.entregarPano(entrada);
  } catch (erro) {
    registrarErro("entregarPano", erro);
  }
}

function parseEvento(bruto: unknown): EventoPano | null {
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return null;
  const e = bruto as Record<string, unknown>;
  const panoId = normalizePanoId(typeof e.panoId === "string" ? e.panoId.trim() : "");
  if (panoId === null) return null;
  const saida: EventoPano = {
    panoId,
    origem: typeof e.origem === "string" && e.origem !== "" ? e.origem.slice(0, 24) : "?",
  };
  if (typeof e.rodada === "number" && Number.isFinite(e.rodada) && e.rodada >= 0) saida.rodada = Math.trunc(e.rodada);
  if (typeof e.total === "number" && Number.isFinite(e.total) && e.total > 0) saida.total = Math.trunc(e.total);
  if (typeof e.modo === "string" && e.modo !== "") saida.modo = e.modo.slice(0, 24);
  return saida;
}

function mesclarMeta(atual: MetaPano, evento: EventoPano): { meta: MetaPano; mudou: boolean } {
  const meta: MetaPano = { ...atual };
  let mudou = false;
  if (meta.rodada === undefined && evento.rodada !== undefined) {
    meta.rodada = evento.rodada;
    mudou = true;
  }
  if (meta.total === undefined && evento.total !== undefined) {
    meta.total = evento.total;
    mudou = true;
  }
  if (meta.modo === undefined && evento.modo !== undefined) {
    meta.modo = evento.modo;
    mudou = true;
  }
  return { meta, mudou };
}

function tratarPano(evento: EventoPano): void {
  const core = obterCore();
  if (core === null) return;
  let estado: EstadoCoreMin | null = null;
  try {
    estado = core.estado();
  } catch {
    estado = null;
  }
  if (estado === null || estado === undefined || estado.ativo !== true || estado.morto === true) return;

  const metaAntes = metaPorPano.get(evento.panoId) ?? {};
  const { meta, mudou } = mesclarMeta(metaAntes, evento);
  if (mudou) metaPorPano.set(evento.panoId, meta);
  const atual = typeof estado.pano?.panoId === "string" ? estado.pano.panoId : null;

  if (evento.panoId === atual && evento.panoId === panoAtual) {
    // Pano atual: se a meta chegou depois (ex.: WS após location-health),
    // reentrega pano + resposta conhecida sem chamar o resolver de novo.
    if (mudou && !reentreguesComMeta.has(evento.panoId)) {
      reentreguesComMeta.add(evento.panoId);
      entregarPanoCore(evento.panoId, core);
      const conhecida = respostasPorPano.get(evento.panoId);
      if (conhecida !== undefined) entregarRespostaCore(evento.panoId, conhecida);
      else snapshotCore();
      postarDiag();
    }
    return;
  }
  if (vistos.has(evento.panoId)) return;
  vistos.add(evento.panoId);
  if (vistos.size > 256) {
    for (const k of vistos) {
      if (vistos.size <= 128) break;
      vistos.delete(k);
    }
  }
  panoAtual = evento.panoId;
  diag.panoId = evento.panoId;
  diag.origem = evento.origem;
  diag.panoEventos++;
  entregarPanoCore(evento.panoId, core);
  snapshotCore();
  solicitarResolve(evento.panoId);
  postarDiag();
}

function processarEventos(lista: unknown): void {
  if (!Array.isArray(lista)) return;
  let n = 0;
  for (const bruto of lista) {
    if (n >= 8) break;
    n++;
    try {
      const ev = parseEvento(bruto);
      if (ev !== null) tratarPano(ev);
    } catch (erro) {
      registrarErro("evento-pano", erro);
    }
  }
}

/**
 * Eventos crus dos hooks (ws/api) chegam do main hook pelo canal da extensao.
 * Entrega o frame ao Core (`entregarGameState`) quando disponivel; o Core
 * valida e mescla apenas o que for estado de partida.
 */
function entregarEventoHudCore(entrada: { texto: string; tom: "info" | "ok" | "erro" }): void {
  const core = obterCore();
  if (core === null || typeof core.entregarEventoHud !== "function") return;
  try {
    core.entregarEventoHud(entrada);
  } catch (erro) {
    registrarErro("entregarEventoHud", erro);
  }
}

function ackWsNormalizado(bruto: unknown): ResultadoWsAck | null {
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return null;
  const o = bruto as Record<string, unknown>;
  const motivo = typeof o.motivo === "string" && MOTIVOS_WS.has(o.motivo) ? o.motivo : o.ok === true ? "enviado" : "falha-envio";
  const n = (v: unknown): number =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(1000, Math.trunc(v)) : 0;
  const ack: ResultadoWsAck = {
    ok: o.ok === true && motivo === "enviado",
    motivo,
    enviados: n(o.enviados),
    conexoes: n(o.conexoes),
  };
  if (typeof o.bytes === "number" && Number.isFinite(o.bytes) && o.bytes >= 0) ack.bytes = Math.min(100_000, Math.trunc(o.bytes));
  return ack;
}

/**
 * Pede ao main hook (mesmo canal da extensao) o envio sintetico de um frame WS
 * ja montado; o hook valida e responde `ws-send-ack`. Entrega o resultado ao
 * Core como evento HUD transitorio. Origin-agnostico: nao conhece hospedeiros.
 */
function solicitarEnvioWs(frame: unknown): Promise<ResultadoWsAck> {
  const invalido: ResultadoWsAck = { ok: false, motivo: "invalido", enviados: 0, conexoes: 0 };
  if (typeof frame !== "string" || frame === "" || frame.length > MAX_FRAME_WS_CHARS) return Promise.resolve(invalido);
  try {
    const reqId = ++wsSeq;
    return new Promise<ResultadoWsAck>((resolver) => {
      const timer = setTimeout(() => {
        wsPendentes.delete(reqId);
        resolver({ ok: false, motivo: "timeout", enviados: 0, conexoes: 0 });
      }, TIMEOUT_WS_SEND_MS);
      wsPendentes.set(reqId, { resolver, timer });
      postarMainWorld({ tipo: "ws-send", reqId, frame });
    });
  } catch {
    return Promise.resolve({ ok: false, motivo: "sem-hook", enviados: 0, conexoes: 0 });
  }
}

function processarAckWs(bruto: unknown): void {
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return;
  const dados = bruto as Record<string, unknown>;
  const reqId = typeof dados.reqId === "number" && Number.isFinite(dados.reqId) ? Math.trunc(dados.reqId) : null;
  if (reqId === null) return;
  const pend = wsPendentes.get(reqId);
  if (pend === undefined) return;
  clearTimeout(pend.timer);
  wsPendentes.delete(reqId);
  const ack = ackWsNormalizado(dados) ?? { ok: false, motivo: "falha-envio", enviados: 0, conexoes: 0 };
  entregarEventoHudCore(
    ack.ok
      ? { texto: "Emote enviado via WS", tom: "ok" }
      : { texto: `ws-send recusado (${ack.motivo})`, tom: "erro" },
  );
  pend.resolver(ack);
}

try {
  (globalThis as unknown as Record<string, unknown>).__GG_EXT_ENVIAR_WS__ = solicitarEnvioWs;
} catch {
  // sem global para expor a funcao
}

function processarHook(bruto: unknown): void {
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return;
  const ev = bruto as Record<string, unknown>;
  if (ev.tipo === "mapa") {
    // Evento do hook google.maps (`__GG_MAPS__`): o panorama informa troca de
    // pano; demais eventos ficam fora do bridge (sem API direta no isolated).
    if (ev.tipoMapa !== "panorama" || ev.evento !== "pano") return;
    if (typeof ev.panoId !== "string") return;
    const panoId = normalizePanoId(ev.panoId.trim());
    if (panoId === null) return;
    tratarPano({ panoId, origem: "maps" });
    return;
  }
  if (ev.tipo !== "ws" && ev.tipo !== "api") return;
  if (ev.tipo === "ws" && ev.direcao !== "recebido") return;
  if (typeof ev.dados !== "string" || ev.dados === "" || ev.dados.length > 180_000) return;
  const core = obterCore();
  if (core === null || typeof core.entregarGameState !== "function") return;
  try {
    core.entregarGameState(ev.dados);
  } catch (erro) {
    registrarErro("entregarGameState", erro);
  }
}

try {
  window.addEventListener("message", (ev) => {
    try {
      if (ev.source !== window) return;
      const dados = ev.data as Record<string, unknown> | null;
      if (dados === null || typeof dados !== "object" || dados[MARCA] !== CANAL) return;
      if (dados.tipo === "pano") processarEventos(dados.eventos);
      else if (dados.tipo === "hook") processarHook(dados.evento);
      else if (dados.tipo === "ws-send-ack") processarAckWs(dados);
    } catch (erro) {
      registrarErro("message", erro);
    }
  });
  // Avisa o main hook que o bridge está pronto; ele reenvia os últimos panos.
  conectar();
  postarMainWorld({ tipo: "hello" });
  snapshotCore();
  postarDiag();
  setTimeout(() => {
    try {
      postarMainWorld({ tipo: "hello" });
    } catch {
      // ignora
    }
  }, 1500);
} catch (erro) {
  registrarErro("boot", erro);
}
