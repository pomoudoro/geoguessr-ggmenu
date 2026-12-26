/**
 * Parsing puro do host Node-CDP.
 *
 * Sem I/O e sem dependências externas: recebe texto (frames WS, corpos HTTP,
 * respostas de /json/list) e devolve panoIds canônicos, metadados de rodada,
 * alvos selecionados e expressões JS prontas para `Runtime.evaluate`.
 *
 * Formas de panoId medidas na captura de 2026-12-16 (ver src/resolver/pano.ts):
 * - canônica: 22 chars `[A-Za-z0-9_-]` (location-health, rota B);
 * - hex-ASCII: 44 chars hex que decodificam para a canônica
 *   (`duel.state.rounds[].panorama.panoId`).
 */

import { normalizePanoId } from "../../resolver/pano.js";
import type { Idioma } from "../../core/i18n.js";

/** 44 chars hex em qualquer posição de uma string (panorama.panoId serializado). */
const HEX44 = /[0-9a-fA-F]{44}/g;

/** Fallback para corpo não-JSON: campo `panoId` com valor já canônico. */
const CAMPO_PANO_REGEX = /"panoId"\s*:\s*"([A-Za-z0-9_-]{22})"/g;

/** Chaves (case-sensitive no walk por campo) que carregam panoId. */
const CAMPOS_PANO: ReadonlySet<string> = new Set(["panoId", "panoramaId", "pano_id", "pano", "panorama"]);

/** Chaves (comparadas em lowercase) que carregam o número da rodada. */
const CAMPOS_RODADA: ReadonlySet<string> = new Set(["roundnumber", "currentroundnumber", "round"]);

/** Chaves (lowercase) que carregam o total de rodadas. */
const CAMPOS_TOTAL: ReadonlySet<string> = new Set(["totalrounds", "numberofrounds", "total_rounds"]);

/** Chaves (lowercase) que carregam o modo de jogo. */
const CAMPOS_MODO: ReadonlySet<string> = new Set(["modo", "mode", "variant", "gamemode"]);

/**
 * Normaliza um valor de panoId vindo de JSON (hex-44 ou canônico).
 * Devolve `null` para não-string, vazio ou forma não reconhecida.
 */
export function decodificarValorPanoId(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const texto = valor.trim();
  if (texto === "") return null;
  return normalizePanoId(texto);
}

/**
 * Aceita tanto `{ panoId: ... }` quanto o valor direto.
 * Usado quando o formato do payload varia entre rotas.
 */
export function normalizarPanoIdFlexivel(valor: unknown): string | null {
  if (valor !== null && typeof valor === "object" && !Array.isArray(valor)) {
    return decodificarValorPanoId((valor as Record<string, unknown>).panoId);
  }
  return decodificarValorPanoId(valor);
}

/**
 * Walk recursivo de JSON já parseado. Para em não-objetos, com limite de
 * profundidade para não estourar em payloads patológicos.
 */
function caminhar(valor: unknown, visitar: (chave: string | null, v: unknown) => void, profundidade = 0): void {
  if (profundidade > 48 || valor === null || typeof valor !== "object") return;
  if (Array.isArray(valor)) {
    for (const item of valor) caminhar(item, visitar, profundidade + 1);
    return;
  }
  for (const [chave, v] of Object.entries(valor as Record<string, unknown>)) {
    visitar(chave, v);
    caminhar(v, visitar, profundidade + 1);
  }
}

/**
 * Extrai panoIds distintos de um frame WebSocket.
 *
 * Ordem: campos de panoId conhecidos (incluindo hex-44), depois qualquer
 * string que contenha um bloco hex-44. Frame não-JSON cai para regex.
 */
export function extrairPanoIdsDeFrameWS(texto: string): string[] {
  const saida: string[] = [];
  const vistos = new Set<string>();
  const adicionar = (pano: string | null): void => {
    if (pano !== null && !vistos.has(pano)) { vistos.add(pano); saida.push(pano); }
  };
  if (typeof texto !== "string" || texto === "") return saida;
  let json: unknown;
  let parseou = false;
  try { json = JSON.parse(texto); parseou = true; } catch { parseou = false; }
  if (parseou) {
    caminhar(json, (chave, v) => {
      if (chave !== null && CAMPOS_PANO.has(chave) && typeof v === "string") adicionar(decodificarValorPanoId(v));
    });
    caminhar(json, (_chave, v) => {
      if (typeof v !== "string") return;
      const achados = v.match(HEX44);
      if (achados === null) return;
      for (const hex of achados) adicionar(normalizePanoId(hex));
    });
    return saida;
  }
  const achados = texto.match(HEX44);
  if (achados !== null) for (const hex of achados) adicionar(normalizePanoId(hex));
  for (const m of texto.matchAll(CAMPO_PANO_REGEX)) adicionar(normalizePanoId(m[1] ?? ""));
  return saida;
}

/**
 * Extrai o panoId de um corpo de `location-health/loaded` (JSON ou não).
 * O corpo real observado é `{"message":"OK"}`; o panoId vem do postData —
 * a função serve para os dois lados.
 */
export function extrairPanoIdDeLocationHealth(texto: string): string | null {
  if (typeof texto !== "string" || texto === "") return null;
  const estado: { achado: string | null } = { achado: null };
  try {
    const json: unknown = JSON.parse(texto);
    caminhar(json, (chave, v) => {
      if (estado.achado !== null) return;
      if (chave === null || !CAMPOS_PANO.has(chave) || typeof v !== "string") return;
      const pano = decodificarValorPanoId(v);
      if (pano !== null) estado.achado = pano;
    });
    if (estado.achado !== null) return estado.achado;
  } catch { /* corpo não-JSON: tenta regex */ }
  for (const m of texto.matchAll(CAMPO_PANO_REGEX)) {
    const pano = normalizePanoId(m[1] ?? "");
    if (pano !== null) return pano;
  }
  return null;
}

/** Chaves (lowercase) de query string que carregam panoId em URLs de Street View/clones. */
const CHAVES_PANO_URL: ReadonlySet<string> = new Set([
  "panoid",
  "pano_id",
  "pano",
  "panoramaid",
  "panorama_id",
  "panorama",
]);

/** Chaves (lowercase) de campo JSON que carregam panoId em clones (OpenGuessr/WorldGuessr/Geotastic/FreeGuessr). */
const CHAVES_PANO_JSON: ReadonlySet<string> = new Set([
  "panoid",
  "pano_id",
  "panoramaid",
  "panorama_id",
  "pano",
  "panorama",
]);

/** Limite de texto analisado por `extrairPanoIdsDeTexto` (frames/corpos grandes são recortados). */
const MAX_TEXTO_PANO = 524_288;
const REGEX_URL_TEXTO = /https?:\/\/[^\s"'<>\\]+/g;
const REGEX_PARAM_PANO = /(?:^|[?&])(?:panoid|pano_id|pano|panoramaid|panorama_id|panorama)=([A-Za-z0-9_%-]{1,160})/gi;

/**
 * Extrai um panoId canônico de uma URL (absoluta ou relativa).
 *
 * Cobre: tiles `streetviewpixels-pa.googleapis.com/...?panoid=<id>` (OpenGuessr),
 * embeds `maps/embed/v1/streetview?...&panoramaId=<id>` / `map_action=pano&pano=<id>`
 * (OpenGuessr/Geotastic), `getPanoramaDownloadLinks.php?panoId=<id>` (Geotastic)
 * e o wrapper de iframe do FreeGuessr (`?k=<apiKey>&p=<panoId>&l=lat,lng`).
 *
 * No wrapper, `k` só identifica o formato — o valor da API key nunca é lido
 * nem copiado; `p` só é aceito quando `k` também está presente.
 */
export function extrairPanoIdDeUrl(url: string): string | null {
  if (typeof url !== "string" || url === "" || url.length > 4096) return null;
  let u: URL;
  try {
    u = new URL(url, "https://gg.invalid/");
  } catch {
    return null;
  }
  let temK = false;
  let valorP: string | null = null;
  for (const [chave, valor] of u.searchParams) {
    const k = chave.toLowerCase();
    if (k === "k") {
      temK = true;
      continue;
    }
    if (k === "p") {
      if (valorP === null) valorP = valor;
      continue;
    }
    if (!CHAVES_PANO_URL.has(k)) continue;
    const pano = normalizarPanoIdFlexivel(valor);
    if (pano !== null) return pano;
  }
  if (temK && valorP !== null) return normalizarPanoIdFlexivel(valorP);
  return null;
}

/**
 * Extrai panoIds distintos de um texto genérico (frame WS, corpo de
 * fetch/XHR, JSON serializado) — usado pelos adapters de clones no main hook.
 *
 * Ordem: campos JSON conhecidos/hex-44 (`extrairPanoIdsDeFrameWS`), campos
 * JSON de pano em qualquer caixa, URLs absolutas no texto e pares
 * `panoid=`/`panoramaId=`/`pano=` mesmo sem URL completa. Tudo passa por
 * `normalizePanoId`/`normalizarPanoIdFlexivel`, então só sai panoId canônico.
 */
export function extrairPanoIdsDeTexto(texto: string, limite = 4): string[] {
  const saida: string[] = [];
  const max = typeof limite === "number" && Number.isFinite(limite) && limite > 0 ? Math.min(8, Math.trunc(limite)) : 4;
  if (typeof texto !== "string" || texto === "") return saida;
  const recorte = texto.length > MAX_TEXTO_PANO ? texto.slice(0, MAX_TEXTO_PANO) : texto;
  const vistos = new Set<string>();
  const adicionar = (pano: string | null): void => {
    if (pano === null || vistos.has(pano) || saida.length >= max) return;
    vistos.add(pano);
    saida.push(pano);
  };
  for (const id of extrairPanoIdsDeFrameWS(recorte)) {
    adicionar(id);
    if (saida.length >= max) return saida;
  }
  let json: unknown;
  let parseou = false;
  try {
    json = JSON.parse(recorte);
    parseou = true;
  } catch {
    parseou = false;
  }
  if (parseou) {
    caminhar(json, (chave, v) => {
      if (chave === null || typeof v !== "string") return;
      if (!CHAVES_PANO_JSON.has(chave.toLowerCase())) return;
      adicionar(decodificarValorPanoId(v));
    });
    if (saida.length >= max) return saida;
  }
  for (const m of recorte.matchAll(REGEX_URL_TEXTO)) {
    const url = (m[0] ?? "").replace(/\\u0026/gi, "&").replace(/&amp;/gi, "&").replace(/\\\//g, "/");
    adicionar(extrairPanoIdDeUrl(url));
    if (saida.length >= max) return saida;
  }
  for (const m of recorte.matchAll(REGEX_PARAM_PANO)) {
    let valor = m[1] ?? "";
    try {
      valor = decodeURIComponent(valor);
    } catch {
      /* mantém o valor bruto */
    }
    adicionar(normalizarPanoIdFlexivel(valor));
    if (saida.length >= max) return saida;
  }
  return saida;
}

/** Metadados de rodada inferidos de frames WS / estado do duelo. */
export interface MetaRodada { rodada?: number; total?: number; modo?: string; }

/**
 * Funde metadados de rodada first-wins: copia `atual` e preenche apenas os
 * campos ausentes (`undefined`) com valores definidos de `nova` — nunca
 * sobrescreve um campo já definido. `mudou` é true só se algum campo entrou.
 *
 * Usado pelo host para enriquecer um pano já agendado quando o frame WS
 * (`DuelStarted`/`DuelNewRound`) chega depois do `location-health/loaded`.
 */
export function mesclarMetaRodada(atual: MetaRodada, nova: MetaRodada): { meta: MetaRodada; mudou: boolean } {
  const meta: MetaRodada = { ...atual };
  let mudou = false;
  if (meta.rodada === undefined && nova.rodada !== undefined) { meta.rodada = nova.rodada; mudou = true; }
  if (meta.total === undefined && nova.total !== undefined) { meta.total = nova.total; mudou = true; }
  if (meta.modo === undefined && nova.modo !== undefined) { meta.modo = nova.modo; mudou = true; }
  return { meta, mudou };
}

/**
 * Extrai rodada/total/modo de um frame JSON.
 *
 * - rodada: `currentRoundNumber` quando presente (prioridade: em
 *   `DuelNewRound` o array `rounds` traz rodadas antigas antes do campo
 *   atual); senão a primeira chave de CAMPOS_RODADA com inteiro >= 1;
 * - total: primeira chave de CAMPOS_TOTAL, ou o tamanho do array `rounds`;
 * - modo: literal `move`/`nomove` (CAMPOS_MODO) ou `forbidMoving` booleano.
 */
export function extrairMetaDaRodada(texto: string): MetaRodada {
  const meta: MetaRodada = {};
  if (typeof texto !== "string" || texto === "") return meta;
  let json: unknown;
  try { json = JSON.parse(texto); } catch { return meta; }
  const estado: {
    rodadaAtual: number | null; rodada: number | null; total: number | null;
    modo: string | null; proibido: boolean | null;
  } = { rodadaAtual: null, rodada: null, total: null, modo: null, proibido: null };
  caminhar(json, (chave, v) => {
    if (chave === null) return;
    const k = chave.toLowerCase();
    if (typeof v === "number" && Number.isFinite(v) && v >= 1) {
      if (estado.rodadaAtual === null && k === "currentroundnumber") estado.rodadaAtual = Math.trunc(v);
      if (estado.rodada === null && CAMPOS_RODADA.has(k)) estado.rodada = Math.trunc(v);
    }
    if (estado.total === null && CAMPOS_TOTAL.has(k) && typeof v === "number" && Number.isFinite(v) && v > 0) estado.total = Math.trunc(v);
    if (estado.total === null && k === "rounds" && Array.isArray(v) && v.length > 0) estado.total = v.length;
    if (estado.modo === null && CAMPOS_MODO.has(k) && typeof v === "string") {
      const m = v.trim().toLowerCase();
      if (m === "move" || m === "nomove") estado.modo = m;
    }
    if (estado.proibido === null && k === "forbidmoving" && typeof v === "boolean") estado.proibido = v;
  });
  const rodada = estado.rodadaAtual ?? estado.rodada;
  if (rodada !== null) meta.rodada = rodada;
  if (estado.total !== null) meta.total = estado.total;
  const modo = estado.modo ?? (estado.proibido === true ? "nomove" : estado.proibido === false ? "move" : null);
  if (modo !== null) meta.modo = modo;
  return meta;
}

/** Evento de duelo relevante para o orcamento de tempo (WS). */
export interface EventoDueloWS {
  codigo: string | null;
  /** Duracao do timer pos-palpite informada pelo frame (`duracaoRodadaS`/`roundTime`). */
  duracaoRodadaS: number | null;
}

function tentarJsonObj(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const t = v.trim();
  if (t === "" || (t[0] !== "{" && t[0] !== "[")) return v;
  try { return JSON.parse(t) as unknown; } catch { return v; }
}

/**
 * Extrai o codigo do evento de duelo (`DuelStarted`, `DuelPlayerGuessed`,
 * `DuelNewRound`, `DuelRoundTimedOut`, `DuelFinished`...) e a duracao do
 * timer quando presente no frame WS (inclusive payload JSON serializado).
 */
export function extrairEventoDueloWS(texto: string): EventoDueloWS {
  const saida: EventoDueloWS = { codigo: null, duracaoRodadaS: null };
  if (typeof texto !== "string" || texto === "") return saida;
  let raiz: unknown;
  try { raiz = JSON.parse(texto); } catch { return saida; }
  const visitar = (valor: unknown, profundidade: number): void => {
    if (profundidade > 10 || valor === null || typeof valor !== "object") return;
    if (Array.isArray(valor)) {
      for (const item of valor) visitar(item, profundidade + 1);
      return;
    }
    const obj = valor as Record<string, unknown>;
    for (const [chave, v] of Object.entries(obj)) {
      const k = chave.toLowerCase();
      if (typeof v === "string") {
        if ((k === "code" || k === "codigo" || k === "event" || k === "evento") && saida.codigo === null) {
          const c = v.trim();
          if (/^[A-Za-z]+$/.test(c) && c.length <= 80) saida.codigo = c;
        }
        const interno = tentarJsonObj(v);
        if (interno !== v) visitar(interno, profundidade + 1);
      } else if (typeof v === "number" && Number.isFinite(v)) {
        if ((k === "duracaorodadas" || k === "roundtime") && v > 0 && v <= 600 && saida.duracaoRodadaS === null) {
          saida.duracaoRodadaS = Math.round(v);
        }
      } else if (v !== null && typeof v === "object") {
        visitar(v, profundidade + 1);
      }
    }
  };
  visitar(raiz, 0);
  return saida;
}

const REGEX_EMOTE_CHAT = /^:[a-z0-9_+-]{1,24}:$/;

export interface EventoEmoteWS {
  id: string | null;
  topic: string;
  emote: string;
  sourceId: string;
  roomId: string | null;
  contexto: string | null;
}

/**
 * Extrai uma mensagem de emote do chat (`ChatMessage` no topico
 * `chat:InGame:EmotesOnly:<roomId>`, payload JSON com `payloadType:"Emote"`,
 * `textPayload:":gg:"` e `sourceId`). `payload` pode vir como string JSON.
 * Devolve `null` para qualquer outro frame.
 */
export function extrairEmoteChatWS(texto: string): EventoEmoteWS | null {
  if (typeof texto !== "string" || texto === "") return null;
  let raiz: unknown;
  try {
    raiz = JSON.parse(texto);
  } catch {
    return null;
  }
  if (raiz === null || typeof raiz !== "object" || Array.isArray(raiz)) return null;
  const obj = raiz as Record<string, unknown>;
  if (obj.code !== "ChatMessage") return null;
  const topic = typeof obj.topic === "string" ? obj.topic : "";
  if (!/^chat:/i.test(topic)) return null;
  const payload = tentarJsonObj(obj.payload);
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) return null;
  const p = payload as Record<string, unknown>;
  if (p.payloadType !== "Emote") return null;
  const emoteBruto = typeof p.textPayload === "string" ? p.textPayload.trim().toLowerCase() : "";
  if (!REGEX_EMOTE_CHAT.test(emoteBruto)) return null;
  const sourceId = typeof p.sourceId === "string" ? p.sourceId.trim() : "";
  if (sourceId === "" || sourceId.length > 64) return null;
  const id = typeof p.id === "string" && p.id !== "" ? p.id.slice(0, 64) : null;
  const roomId = typeof p.roomId === "string" && p.roomId !== "" ? p.roomId.slice(0, 64) : null;
  const contexto = typeof p.context === "string" && p.context !== "" ? p.context.slice(0, 40) : null;
  return { id, topic: topic.slice(0, 120), emote: emoteBruto, sourceId, roomId, contexto };
}

/** Normaliza um emote sintetico na forma `:nome:` (minusculo, 1..24 chars). */
export function normalizarEmoteSintetico(v: unknown): string | null {
  if (typeof v !== "string") return null;
  let t = v.trim().toLowerCase();
  if (t === "" || t.length > 26) return null;
  if (!t.startsWith(":")) t = `:${t}`;
  if (!t.endsWith(":")) t = `${t}:`;
  return REGEX_EMOTE_CHAT.test(t) ? t : null;
}

function idAleatorioCurto(): string {
  const alfabeto = "abcdefghijklmnopqrstuvwxyz0123456789";
  let saida = "";
  try {
    const c = (globalThis as { crypto?: { getRandomValues?: (b: Uint8Array) => Uint8Array } }).crypto;
    if (c !== undefined && c !== null && typeof c.getRandomValues === "function") {
      const buf = new Uint8Array(10);
      c.getRandomValues(buf);
      for (let i = 0; i < buf.length; i++) {
        saida += alfabeto[(buf[i] ?? 0) % alfabeto.length] ?? "a";
      }
      return saida;
    }
  } catch {
    // cai no fallback pseudoaleatorio
  }
  for (let i = 0; i < 10; i++) saida += alfabeto[Math.floor(Math.random() * alfabeto.length)] ?? "a";
  return saida;
}

const REGEX_IDENTIFICADOR_CHAT = /^[A-Za-z0-9_-]{4,64}$/;
const REGEX_TOPIC_CHAT = /^chat:[A-Za-z0-9:_-]{1,100}$/;

export interface EntradaFrameEmoteSintetico {
  emote: string;
  sourceId: string;
  roomId: string;
  topic?: string | null;
  contexto?: string | null;
  id?: string | null;
  /** Epoch ms para `timestamp`/`sentAt` deterministicos em teste. */
  agoraMs?: number | null;
}

/**
 * Monta o frame `ChatMessage`/`Emote` sintetico no formato observado do
 * servidor (Fase 4): outer `code/topic/payload(JSON)/accessToken/client/timestamp`
 * e inner com `payloadType:"Emote"`, `sourceId`, `roomId` e `context`.
 * Devolve o texto JSON ou `null` se algum campo violar o contrato.
 */
export function construirFrameEmoteSintetico(entrada: EntradaFrameEmoteSintetico): string | null {
  if (entrada === null || typeof entrada !== "object") return null;
  const emote = normalizarEmoteSintetico(entrada.emote);
  if (emote === null) return null;
  const sourceId = typeof entrada.sourceId === "string" ? entrada.sourceId.trim() : "";
  const roomId = typeof entrada.roomId === "string" ? entrada.roomId.trim() : "";
  if (!REGEX_IDENTIFICADOR_CHAT.test(sourceId) || !REGEX_IDENTIFICADOR_CHAT.test(roomId)) return null;
  const contextoBruto =
    typeof entrada.contexto === "string" && entrada.contexto.trim() !== "" ? entrada.contexto.trim() : "InGame";
  const contexto = /^[A-Za-z0-9_-]{1,40}$/.test(contextoBruto) ? contextoBruto : "InGame";
  const topicBruto = typeof entrada.topic === "string" ? entrada.topic.trim() : "";
  const topic = topicBruto !== "" ? topicBruto : `chat:${contexto}:EmotesOnly:${roomId}`;
  if (topic.length > 120 || !REGEX_TOPIC_CHAT.test(topic)) return null;
  const idBruto = typeof entrada.id === "string" ? entrada.id.trim() : "";
  const id = idBruto !== "" ? (/^[A-Za-z0-9]{4,24}$/.test(idBruto) ? idBruto : null) : idAleatorioCurto();
  if (id === null) return null;
  const agoraMs =
    typeof entrada.agoraMs === "number" && Number.isFinite(entrada.agoraMs) ? Math.trunc(entrada.agoraMs) : Date.now();
  let iso: string;
  try {
    iso = new Date(agoraMs).toISOString();
  } catch {
    iso = new Date().toISOString();
  }
  const payload = JSON.stringify({
    id,
    payloadType: "Emote",
    textPayload: emote,
    invitePayload: null,
    recipientType: "Game",
    recipientId: null,
    sourceType: "User",
    sourceId,
    sentAt: iso,
    roomId,
    context: contexto,
    channel: null,
    clubPayload: null,
    reactionPayload: null,
    pollPayload: null,
    highlightPayload: null,
  });
  return JSON.stringify({
    code: "ChatMessage",
    topic,
    payload,
    accessToken: null,
    client: "Unknown",
    timestamp: iso,
  });
}

/**
 * Valida um frame de envio sintetico contra o contrato minimo (browser-safe):
 * JSON objeto, `code === "ChatMessage"`, `topic` `chat:` e payload `Emote`
 * com `textPayload` `:emote:` e `sourceId` curto. Rejeita payload grande.
 */
export function validarFrameEmoteSintetico(texto: string): boolean {
  if (typeof texto !== "string" || texto === "" || texto.length > 16_384) return false;
  let raiz: unknown;
  try {
    raiz = JSON.parse(texto);
  } catch {
    return false;
  }
  if (raiz === null || typeof raiz !== "object" || Array.isArray(raiz)) return false;
  const obj = raiz as Record<string, unknown>;
  if (obj.code !== "ChatMessage") return false;
  const topic = typeof obj.topic === "string" ? obj.topic : "";
  if (!/^chat:/i.test(topic) || topic.length > 120) return false;
  const payload = tentarJsonObj(obj.payload);
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) return false;
  const p = payload as Record<string, unknown>;
  if (p.payloadType !== "Emote") return false;
  const emote = typeof p.textPayload === "string" ? p.textPayload.trim().toLowerCase() : "";
  if (!REGEX_EMOTE_CHAT.test(emote)) return false;
  const sourceId = typeof p.sourceId === "string" ? p.sourceId.trim() : "";
  return sourceId !== "" && sourceId.length <= 64;
}

/** Alvo de `/json/list` do CDP. */
export interface AlvoCDP { targetId: string; type: string; url: string; }

/** Alvos escolhidos: página do host (app.asar) e iframe do jogo. */
export interface AlvosSelecionados { host?: AlvoCDP; iframe?: AlvoCDP; }

/**
 * Escolhe o alvo do host (page file://.../app.asar) e o alvo do jogo
 * (URL geoguessr.com), preferindo `type: "iframe"` e rotas quickplay/duel.
 */
export function selecionarAlvos(targets: readonly AlvoCDP[]): AlvosSelecionados {
  const alvos: AlvosSelecionados = {};
  const lista = Array.isArray(targets) ? targets : [];
  const host = lista.find((t) => t.type === "page" && typeof t.url === "string" && /^file:\/\//i.test(t.url) && /app\.asar/i.test(t.url));
  if (host !== undefined) alvos.host = host;
  const candidatos = lista.filter((t) => typeof t.url === "string" && t.url.toLowerCase().includes("www.geoguessr.com"));
  if (candidatos.length > 0) {
    const pontuar = (t: AlvoCDP): number => {
      let p = t.type === "iframe" ? 0 : 10;
      if (/quickplay|duel/i.test(t.url)) p += 0;
      else if (/\/steam\//i.test(t.url)) p += 1;
      else p += 2;
      return p;
    };
    const ordenados = [...candidatos].sort((a, b) => pontuar(a) - pontuar(b));
    const primeiro = ordenados[0];
    if (primeiro !== undefined) alvos.iframe = primeiro;
  }
  return alvos;
}

/**
 * Serializa para expressão JS segura: escapa `<` e os separadores de linha
 * U+2028/U+2029, que quebram `Runtime.evaluate` sem serem JSON válidos.
 */
export function jsonParaExpressao(obj: unknown): string {
  let json: string | undefined;
  try { json = JSON.stringify(obj); } catch { json = undefined; }
  const base = json === undefined ? "null" : json;
  return base.replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

/** Expressão que entrega um pano ao core da página. */
export function montarExpressaoEntregarPano(pano: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarPano === "function" ? core.entregarPano(${jsonParaExpressao(pano)}) : null; })()`;
}

/** Expressão que entrega uma resposta (lat/lng) ao core da página. */
export function montarExpressaoEntregarResposta(resposta: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarResposta === "function" ? core.entregarResposta(${jsonParaExpressao(resposta)}) : null; })()`;
}

/**
 * Como `montarExpressaoEntregarResposta`, mas devolve também `tReadyMs`
 * (epoch ms da página) imediatamente após `entregarResposta`: é o instante em
 * que o Core registra o `setTimeout(delay + U[0, jitter])` do AUTO-PIN. Usado
 * no caminho com gate de rodada pronta para medir `t_ready → t_pin`.
 */
export function montarExpressaoEntregarRespostaArmada(resposta: unknown): string {
  return `(() => { const core = window.__GG_CORE__; if (!core || typeof core.entregarResposta !== "function") return { entregue: false, tReadyMs: null, respostaOk: false }; const est = core.entregarResposta(${jsonParaExpressao(resposta)}); const t = Date.now(); return { entregue: est !== null && est !== undefined, tReadyMs: t, respostaOk: !!(est && est.resposta && est.resposta.ok === true) }; })()`;
}

/** Expressão que entrega o rótulo de local (`onde`) de um pano ao core da página. */
export function montarExpressaoEntregarOnde(onde: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarOnde === "function" ? core.entregarOnde(${jsonParaExpressao(onde)}) : null; })()`;
}

/** Expressão que entrega pistas de OCR/heuristica ao core da pagina. */
export function montarExpressaoEntregarPistas(entrada: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarPistas === "function" ? core.entregarPistas(${jsonParaExpressao(entrada)}) : null; })()`;
}

/** Expressão que entrega o resultado do modelo local de pais ao core da pagina. */
export function montarExpressaoEntregarIa(entrada: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarIa === "function" ? core.entregarIa(${jsonParaExpressao(entrada)}) : null; })()`;
}

/** Expressão que lê a fila de auto-pins do host, sem consumir. */
export function montarExpressaoLerAutoPins(): string {
  return "(globalThis.__ggAutoPinsHost || [])";
}

/** Expressão que consome as filas de auto-pins (host + core) de uma vez. */
export function montarExpressaoConsumirAutoPins(): string {
  return `(() => { const host = Array.isArray(globalThis.__ggAutoPinsHost) ? globalThis.__ggAutoPinsHost : []; globalThis.__ggAutoPinsHost = []; const core = window.__GG_CORE__; const pins = core && typeof core.consumirAutoPins === "function" ? core.consumirAutoPins() : []; return { host, core: pins }; })()`;
}

/** Nome do binding CDP que acorda o host quando o Core dispara um AUTO-PIN. */
export const AUTO_PIN_BINDING = "__ggAutoPinHostNotify";
/** Binding CDP usado pelos hooks de main world (eventos pagina -> host). */
export const HOOK_BINDING = "__ggHooksHostNotify";

export interface ConfigAutoHost {
  pin: boolean;
  submit: boolean;
  only_move: boolean;
  delay: number;
  jitter: number;
}

/**
 * Expressão que instala `globalThis.__ggAutoPin` para receber pins do host.
 * Com o binding CDP presente, o pedido vai direto pelo payload do binding
 * (`Runtime.bindingCalled`), sem round-trip de `Runtime.evaluate` antes do
 * clique; sem binding, o hook enfileira em `__ggAutoPinsHost` (fallback do
 * polling que consome via `montarExpressaoConsumirAutoPins`).
 */
export function montarExpressaoInstalarAutoPin(binding: string = AUTO_PIN_BINDING): string {
  const nome = binding.replace(/[^A-Za-z0-9_$]/g, "") || AUTO_PIN_BINDING;
  return `(() => { globalThis.__ggAutoPinsHost = Array.isArray(globalThis.__ggAutoPinsHost) ? globalThis.__ggAutoPinsHost : []; globalThis.__ggAutoPin = (p) => { try { const avisar = globalThis[${JSON.stringify(nome)}]; if (typeof avisar === "function") { const q = Object.assign({}, p, { disparadoMs: Date.now() }); avisar(JSON.stringify(q)); return; } } catch {} try { globalThis.__ggAutoPinsHost.push(p); } catch {} }; return true; })()`;
}

/** Expressão que entrega um palpite ao core (opcionalmente só se o pano atual bater). */
export function montarExpressaoEntregarPalpite(palpite: unknown, panoId: string | null = null): string {
  const guarda =
    typeof panoId === "string" && panoId !== ""
      ? ` const est = typeof core.estado === "function" ? core.estado() : null; if (!est || !est.pano || est.pano.panoId !== ${jsonParaExpressao(panoId)}) return null;`
      : "";
  return `(() => { const core = window.__GG_CORE__; if (!core || typeof core.entregarPalpite !== "function") return null;${guarda} return core.entregarPalpite(${jsonParaExpressao(palpite)}); })()`;
}

export interface ConfigHumanHost {
  on: boolean;
  perfil: string;
  offset?: boolean;
  mouse?: boolean;
  actions?: boolean;
  max_daily?: number;
  range?: string;
  range_min?: number;
  range_max?: number;
  janela_inicio?: number;
  janela_fim?: number;
  fadiga_apos?: number;
  max_derrotas?: number;
  pausa_min?: number;
  pausa_max?: number;
  pausa_longa_min?: number;
  pausa_longa_max?: number;
  pausa_longa_apos?: number;
}

export interface ConfigPlayHost {
  on: boolean;
  mode: string;
  requeue: boolean;
  max_hour: number;
  cooldown_s: number;
  max_loss: number;
  legit?: boolean;
  legit_mode?: string;
  legit_cada?: number;
}

export interface ConfigCustomHost {
  on: boolean;
  mode: string;
  chance: number;
  cooldown_s: number;
}

export interface ConfigCfgHost {
  streamer?: boolean;
  lang?: Idioma;
  injecao?: boolean;
  card?: boolean;
}

/** Expressão que fixa as configs AUTO/HUMAN/PLAY/CUSTOM/CFG efetivas no Core após cada injeção e devolve a config efetiva. */
export function montarExpressaoAplicarConfigAuto(
  auto: ConfigAutoHost,
  human?: ConfigHumanHost,
  play?: ConfigPlayHost,
  custom?: ConfigCustomHost,
  cfg?: ConfigCfgHost,
): string {
  const partes = [`auto: ${jsonParaExpressao(auto)}`];
  if (human !== undefined) partes.push(`human: ${jsonParaExpressao(human)}`);
  if (play !== undefined) partes.push(`play: ${jsonParaExpressao(play)}`);
  if (custom !== undefined) partes.push(`custom: ${jsonParaExpressao(custom)}`);
  if (cfg !== undefined) partes.push(`cfg: ${jsonParaExpressao(cfg)}`);
  const patch = `{ ${partes.join(", ")} }`;
  return `(() => { const core = window.__GG_CORE__; if (!core || typeof core.setConfig !== "function") return null; core.setConfig(${patch}); return typeof core.config === "function" ? core.config() : null; })()`;
}

/** Expressão que entrega um frame WS bruto ao GameState v2 do Core. */
export function montarExpressaoEntregarGameState(frame: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarGameState === "function" ? core.entregarGameState(${jsonParaExpressao(frame)}) : null; })()`;
}

/** Expressão que entrega o resumo do Autoplay do host ao Core (cabeçalho/diagnóstico). */
export function montarExpressaoEntregarAutoplay(resumo: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarAutoplay === "function" ? core.entregarAutoplay(${jsonParaExpressao(resumo)}) : null; })()`;
}

/** Expressão que pede envio sintetico de frame WS aos hooks (`__GG_HOOKS__.enviarWs`). */
export function montarExpressaoEnviarWsSintetico(frame: unknown): string {
  return `(() => { try { const h = window.__GG_HOOKS__; if (!h || typeof h.enviarWs !== "function") return { ok: false, motivo: "sem-hook" }; return h.enviarWs(${jsonParaExpressao(frame)}); } catch (e) { return { ok: false, motivo: "invalido" }; } })()`;
}

/** Expressão que entrega um evento HUD transitorio ao Core. */
export function montarExpressaoEntregarEventoHud(entrada: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarEventoHud === "function" ? core.entregarEventoHud(${jsonParaExpressao(entrada)}) : null; })()`;
}

/** Nome do binding CDP que avisa o host quando o Core pede uma ação do onboarding. */
export const ONBOARDING_BINDING = "__ggOnboardingHostNotify";

/** Expressão que entrega o estado do onboarding (Steam/jogo, atualização) ao Core. */
export function montarExpressaoEntregarOnboarding(entrada: unknown): string {
  return `(() => { const core = window.__GG_CORE__; return core && typeof core.entregarOnboarding === "function" ? core.entregarOnboarding(${jsonParaExpressao(entrada)}) : null; })()`;
}

/**
 * Expressão que instala `globalThis.__ggOnboardingHost(acao)` para o Core
 * pedir ações ao host (ex.: `"update"`). Com o binding CDP presente o pedido
 * vira `Runtime.bindingCalled`; sem binding devolve `false` (sem fila local).
 */
export function montarExpressaoInstalarOnboarding(binding: string = ONBOARDING_BINDING): string {
  const nome = binding.replace(/[^A-Za-z0-9_$]/g, "") || ONBOARDING_BINDING;
  return `(() => { globalThis.__ggOnboardingHost = (acao) => { try { if (acao !== "update" && acao !== "extensao") return false; const avisar = globalThis[${JSON.stringify(nome)}]; if (typeof avisar === "function") { avisar(JSON.stringify({ acao, ts: Date.now() })); return true; } } catch {} return false; }; return true; })()`;
}

/** Nome do binding CDP que avisa o host quando o Core liga/desliga a injeção profunda. */
export const INJECAO_BINDING = "__ggInjecaoHostNotify";

/**
 * Expressão que instala `globalThis.__ggInjecaoHost(ativo)` para o Core
 * pedir ao host a troca da injeção profunda em tempo de execução. Com o
 * binding CDP presente o pedido vira `Runtime.bindingCalled`; sem binding
 * devolve `false` (o toggle local do Core continua valendo).
 */
export function montarExpressaoInstalarInjecao(binding: string = INJECAO_BINDING): string {
  const nome = binding.replace(/[^A-Za-z0-9_$]/g, "") || INJECAO_BINDING;
  return `(() => { globalThis.__ggInjecaoHost = (ativo) => { try { if (typeof ativo !== "boolean") return false; const avisar = globalThis[${JSON.stringify(nome)}]; if (typeof avisar === "function") { avisar(JSON.stringify({ ativo, ts: Date.now() })); return true; } } catch {} return false; }; return true; })()`;
}

/** Expressão que consulta pausa (F7) e GameState resumido no Core. */
export function montarExpressaoConsultarAutoplay(): string {
  return `(() => { const core = window.__GG_CORE__; if (!core) return { core: false, pausado: false, jogo: null }; return { core: true, pausado: typeof core.pausadoAutoplay === "function" ? core.pausadoAutoplay() === true : false, jogo: typeof core.gamestate === "function" ? core.gamestate() : null }; })()`;
}

/**
 * Expressão que coleta um snapshot da tela do jogo (rota, texto, botões
 * visíveis com centro/contexto, presença de GUESS/mini-mapa/Core). Roda no
 * contexto do iframe e nunca lança: falha vira `{ ok: false }`.
 */
export function montarExpressaoSondaTela(opcoes: { guessTexto?: string } = {}): string {
  const guessTexto = jsonParaExpressao(opcoes.guessTexto ?? "GUESS");
  return `(() => { try {
    const norm = (s) => String(s == null ? "" : s).replace(/\\s+/g, " ").trim();
    const botoes = [];
    const vistos = new Set();
    const els = document.querySelectorAll('button, [role="button"], a');
    for (const el of els) {
      if (botoes.length >= 48) break;
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      if (r.bottom < 0 || r.right < 0 || r.top > (window.innerHeight || 0) || r.left > (window.innerWidth || 0)) continue;
      let texto = norm(el.innerText || el.textContent || el.getAttribute("aria-label") || "").slice(0, 120);
      if (texto === "") {
        const avo = el.parentElement ? el.parentElement.parentElement : null;
        const rotulo = avo ? avo.querySelector('[class*="_buttonText_"]') : null;
        texto = norm(rotulo ? rotulo.innerText || rotulo.textContent || "" : "").slice(0, 120);
      }
      if (texto === "") continue;
      const chave = texto + "|" + Math.round(r.left) + "|" + Math.round(r.top);
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      let contexto = "";
      let p = el.parentElement;
      for (let i = 0; p && i < 5; i++, p = p.parentElement) {
        const t = norm(p.innerText || "").slice(0, 160);
        if (t !== "" && t !== texto) { contexto = t; break; }
      }
      const desabilitado = el.disabled === true || el.getAttribute("aria-disabled") === "true" || el.hasAttribute("disabled");
      const testid = el.getAttribute("data-testid");
      const href = el.getAttribute("href") || "";
      botoes.push({ texto, x: r.left, y: r.top, largura: r.width, altura: r.height, desabilitado, testid, contexto, href });
    }
    const textoPagina = norm(document.body ? document.body.innerText : "").slice(0, 4000);
    // Overlay "Waiting for teammate" realmente na frente (Team Duels): o
    // resultado/partida por baixo pode continuar no DOM com VICTORY/Play again.
    let esperaTeammate = false;
    try {
      const waits = document.querySelectorAll('[class*="_waitingMessage_"]');
      for (const el of waits) {
        const wr = el.getBoundingClientRect();
        if (wr.width < 4 || wr.height < 4) continue;
        const wcs = getComputedStyle(el);
        if (wcs.display === "none" || wcs.visibility === "hidden" || Number(wcs.opacity) === 0) continue;
        const wtop = document.elementFromPoint(wr.left + wr.width / 2, wr.top + wr.height / 2);
        if (wtop && (wtop === el || el.contains(wtop))) { esperaTeammate = true; break; }
      }
    } catch (e) { esperaTeammate = false; }
    const alvoGuess = String(${guessTexto}).toUpperCase();
    const guessPresente = botoes.some((b) => norm(b.texto).toUpperCase() === alvoGuess) || !!document.querySelector('[data-testid="guess-button"]');
    const miniMapaPresente = !!document.querySelector("div.gm-style canvas");
    let timerRodada = null;
    try {
      const tels = document.querySelectorAll('[class*="_timer_"]');
      for (const el of tels) {
        const tr = el.getBoundingClientRect();
        if (tr.width < 4 || tr.height < 4) continue;
        const tcs = getComputedStyle(el);
        if (tcs.display === "none" || tcs.visibility === "hidden" || Number(tcs.opacity) === 0) continue;
        const tt = norm(el.innerText || el.textContent || "");
        const mt = tt.match(/^(\\d{1,3}):([0-5]\\d)$/);
        if (mt) { timerRodada = { texto: tt, restanteS: Number(mt[1]) * 60 + Number(mt[2]) }; break; }
      }
    } catch (e) { timerRodada = null; }
    return { ok: true, href: String(location.href || ""), titulo: String(document.title || ""), texto: textoPagina, botoes, guessPresente, miniMapaPresente, esperaTeammate, timerRodada, corePresente: !!(window.__GG_CORE__), overlayPresente: !!(typeof document.querySelector === "function" && document.querySelector("[data-gg-host]")), viewport: { width: window.innerWidth || 0, height: window.innerHeight || 0 }, agoraMs: Date.now() };
  } catch (e) {
    return { ok: false, href: "", titulo: "", texto: "", botoes: [], guessPresente: false, miniMapaPresente: false, esperaTeammate: false, timerRodada: null, corePresente: false, overlayPresente: false, viewport: null, agoraMs: null };
  } })()`;
}

/** Expressao leve (sem varrer botoes) que le apenas o timer pos-palpite visivel. */
export function montarExpressaoLerTimerRodada(): string {
  return `(() => { try {
    const norm = (s) => String(s == null ? "" : s).replace(/\\s+/g, " ").trim();
    let timer = null;
    const els = document.querySelectorAll('[class*="_timer_"]');
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      const t = norm(el.innerText || el.textContent || "");
      const m = t.match(/^(\\d{1,3}):([0-5]\\d)$/);
      if (m) { timer = { texto: t, restanteS: Number(m[1]) * 60 + Number(m[2]) }; break; }
    }
    return { ok: true, timer, agoraMs: Date.now() };
  } catch (e) {
    return { ok: false, timer: null, agoraMs: Date.now() };
  } })()`;
}

/**
 * Fallback de clique quando `Input.dispatchMouseEvent` falha (janela oculta
 * ou timeout): acha o elemento em (x,y) via `elementFromPoint`, dispara a
 * sequencia pointer/mouse/click com as mesmas coordenadas e, se nada foi
 * tratado, tenta `el.click()`. Nunca lanca: devolve `{ ok, tag, texto, motivo }`.
 */
export function montarExpressaoCliqueDom(x: number, y: number): string {
  const px = Number.isFinite(x) ? Math.round(x) : 0;
  const py = Number.isFinite(y) ? Math.round(y) : 0;
  return `(() => { try {
    const x = ${px}, y = ${py};
    const alvo = document.elementFromPoint(x, y);
    if (!alvo) return { ok: false, motivo: "sem elemento no ponto", tag: null, texto: "" };
    const clicavel = alvo.closest ? (alvo.closest('button, [role="button"], a, [data-testid]') || alvo) : alvo;
    const r = clicavel.getBoundingClientRect ? clicavel.getBoundingClientRect() : { left: x, top: y, width: 0, height: 0 };
    const base = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: 1 };
    const ptr = (tipo, extra) => { try { return new PointerEvent(tipo, Object.assign({ pointerId: 1, pointerType: "mouse", isPrimary: true, width: 1, height: 1 }, base, extra || {})); } catch (e) { return null; } };
    const mouse = (tipo, extra) => new MouseEvent(tipo, Object.assign({}, base, extra || {}));
    let tratado = false;
    try {
      const pd = ptr("pointerdown"); if (pd) tratado = !clicavel.dispatchEvent(pd) || tratado;
      const md = mouse("mousedown"); if (!clicavel.dispatchEvent(md)) tratado = true;
      const pu = ptr("pointerup", { buttons: 0 }); if (pu) clicavel.dispatchEvent(pu);
      const mu = mouse("mouseup", { buttons: 0 }); clicavel.dispatchEvent(mu);
      const ck = mouse("click", { buttons: 0, detail: 1 }); const naoCancelado = clicavel.dispatchEvent(ck);
      if (naoCancelado && typeof clicavel.click === "function" && clicavel.tagName && /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(clicavel.tagName)) {
        clicavel.click();
      }
    } catch (e) { return { ok: false, motivo: "dispatch falhou: " + String(e && e.message || e), tag: clicavel.tagName || null, texto: "" }; }
    const texto = String(clicavel.innerText || clicavel.textContent || clicavel.getAttribute("aria-label") || "").replace(/\\s+/g, " ").trim().slice(0, 80);
    return { ok: true, tag: String(clicavel.tagName || ""), texto, x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), tratado, pontoTag: String(alvo.tagName || "") };
  } catch (e) {
    return { ok: false, motivo: String(e && e.message || e), tag: null, texto: "" };
  } })()`;
}

/** Visibilidade/foco da janela do jogo (diagnostico de oclusao). */
export function montarExpressaoVisibilidade(): string {
  return `(() => { try {
    return { hidden: document.hidden === true, visibilidade: String(document.visibilityState || ""), focada: typeof document.hasFocus === "function" ? document.hasFocus() === true : null, largura: window.innerWidth || 0, altura: window.innerHeight || 0, agoraMs: Date.now() };
  } catch (e) { return null; } })()`;
}

/** Descobre o playerId proprio pelas chaves do localStorage do jogo. */
export function montarExpressaoDescobrirSelfId(): string {
  return `(() => { try {
    const prefs = ["__GEOGUESSR_DAILY_STREAK_PROGRESS__:", "__GEOGUESSR_PREV_PROGRESS__", "gg_player_id", "playerId"];
    for (let i = 0; i < localStorage.length; i++) {
      const k = String(localStorage.key(i) || "");
      for (const p of prefs) {
        if (k.startsWith(p)) {
          const v = k.slice(p.length).trim();
          if (/^[a-f0-9]{16,40}$/i.test(v)) return v;
        }
      }
    }
    for (let i = 0; i < localStorage.length; i++) {
      const k = String(localStorage.key(i) || "");
      if (!/PROGRESS|PLAYER|USER/i.test(k)) continue;
      const m = k.match(/([a-f0-9]{24})/i);
      if (m) return m[1];
    }
    return null;
  } catch (e) { return null; } })()`;
}

/** Estado do picker de emojis: aberto e centro do botao que o abre. */
export function montarExpressaoEstadoPickerEmote(): string {
  return `(() => { try {
    const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
    const wheels = [...document.querySelectorAll('[class*="_wheel_"]')].filter((el) => {
      if (!vis(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width >= 150 && r.height >= 150;
    });
    const btn = [...document.querySelectorAll('[class*="_collapsedButton_"]')].filter(vis)[0] || null;
    const r = btn ? btn.getBoundingClientRect() : null;
    return {
      ok: true,
      aberto: wheels.length > 0,
      botao: r && r.width > 4 && r.height > 4 ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null
    };
  } catch (e) { return { ok: false, aberto: false, botao: null }; } })()`;
}

/** Slots habilitados do picker de emojis (hotkey + centro) e botao de fechar. */
export function montarExpressaoSlotsEmote(): string {
  return `(() => { try {
    const vis = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
    const wheel = [...document.querySelectorAll('[class*="_wheel_"]')].filter((el) => {
      if (!vis(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width >= 150 && r.height >= 150;
    })[0] || null;
    const vistos = new Set();
    const slots = [];
    if (wheel) {
      for (const c of wheel.querySelectorAll('[class*="_emoteContainer_"]')) {
        if (!vis(c)) continue;
        if (/(?:^|\\s)_disabled_/.test(String(c.className || ""))) continue;
        const hk = c.querySelector('[class*="_hotkey_"]');
        const hotkey = hk ? String(hk.textContent || "").trim().slice(0, 3) : "";
        if (!/^[0-9]{1,2}$/.test(hotkey) || vistos.has(hotkey)) continue;
        const imgs = [...c.querySelectorAll("img")].filter((i) => {
          if (!vis(i)) return false;
          const ir = i.getBoundingClientRect();
          return ir.width >= 24 && ir.height >= 24;
        });
        const img = imgs[0] || null;
        const alvo = img || c;
        const r = alvo.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) continue;
        if (r.left < 0 || r.top < 0 || r.right > (window.innerWidth || 1920) || r.bottom > (window.innerHeight || 1080)) continue;
        vistos.add(hotkey);
        slots.push({
          hotkey,
          x: Math.round(r.x + r.width / 2),
          y: Math.round(r.y + r.height / 2),
          w: Math.round(r.width),
          h: Math.round(r.height),
          src: img ? String(img.currentSrc || img.src || "").slice(-90) : ""
        });
      }
    }
    const close = [...document.querySelectorAll('[class*="_closeButton_"]')].filter(vis)[0] || null;
    const cr = close ? close.getBoundingClientRect() : null;
    slots.sort((a, b) => Number(a.hotkey) - Number(b.hotkey));
    return {
      ok: true,
      aberto: !!wheel,
      slots,
      fechar: cr && cr.width > 4 && cr.height > 4 ? { x: Math.round(cr.x + cr.width / 2), y: Math.round(cr.y + cr.height / 2) } : null
    };
  } catch (e) { return { ok: false, aberto: false, slots: [], fechar: null }; } })()`;
}

/**
 * Expressão de prontidão para o preparador do host: pergunta ao próprio Core
 * (config/estado efetivos) se a próxima entrega de resposta vai agendar um
 * AUTO-PIN. Espelha `decidirAutoPano` + `respostaAceitavel` sem alterar estado.
 */
export function montarExpressaoProntidaoAuto(panoId: string, coordsOk: boolean): string {
  return `(() => {
    const core = window.__GG_CORE__;
    if (!core || typeof core.config !== "function" || typeof core.estado !== "function") return { pronto: false, armado: false, motivo: "sem core" };
    let cfg, est;
    try { cfg = core.config(); est = core.estado(); } catch { return { pronto: false, armado: false, motivo: "core erro" }; }
    const armado = !!(cfg && cfg.auto && cfg.auto.pin === true);
    if (!est || est.ativo !== true || est.morto === true) return { pronto: false, armado, motivo: "core inativo" };
    if (!cfg.loc || cfg.loc.on !== true) return { pronto: false, armado, motivo: "loc.on desligado" };
    if (!armado) return { pronto: false, armado: false, motivo: "auto.pin desligado" };
    if (${coordsOk ? "true" : "false"} !== true) return { pronto: false, armado, motivo: "sem coordenada" };
    const atual = est.pano && typeof est.pano.panoId === "string" ? est.pano.panoId : null;
    if (atual !== ${jsonParaExpressao(panoId)}) return { pronto: false, armado, motivo: "pano diferente" };
    if (est.resposta && est.resposta.ok === true) return { pronto: false, armado, motivo: "resposta ja ok" };
    const modo = est.pano && typeof est.pano.modo === "string" ? est.pano.modo.trim().toLowerCase() : "";
    if (cfg.auto.only_move === true && modo !== "move") return { pronto: false, armado, motivo: "only_move: modo " + JSON.stringify(modo) };
    return { pronto: true, armado, motivo: "elegivel", modo, atrasoMaxMs: Number(cfg.auto.delay) + Number(cfg.auto.jitter) };
  })()`;
}

/** Expressão que confirma a presença do core injetado na página. */
export function montarExpressaoVerificarCore(): string {
  return "!!(window.__GG_CORE__ && typeof window.__GG_CORE__.entregarPano === 'function' && typeof window.__GG_CORE__.entregarResposta === 'function')";
}
