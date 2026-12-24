/**
 * Snapshot DOM da tela do jogo e classificacao pura da tela para o
 * autoplay/sonda de modo. Browser-safe; o host coleta o snapshot via CDP.
 */

import { interpretarTextoTimer } from "./humanizer.js";

export interface LeituraTimerRodadaDom {
  texto: string;
  restanteS: number;
}

export interface ElementoTimerLike {
  textContent?: string | null;
  innerText?: string | null;
  getBoundingClientRect?: () => { width: number; height: number };
}

export interface DocumentoTimerLike {
  querySelectorAll?: (sel: string) => ArrayLike<ElementoTimerLike>;
  defaultView?: { getComputedStyle?: (el: Element) => { display?: string; visibility?: string; opacity?: string } } | null;
}

export interface BotaoDom {
  texto: string;
  x: number;
  y: number;
  largura: number;
  altura: number;
  desabilitado: boolean;
  testid: string | null;
  /** Texto do bloco pai (ex.: "SOLO DUELS" / "TEAM DUELS") para desambiguar PLAY. */
  contexto: string;
}

export interface SnapshotTelaDom {
  ok: boolean;
  href: string;
  rota: string;
  titulo: string;
  texto: string;
  botoes: BotaoDom[];
  guessPresente: boolean;
  miniMapaPresente: boolean;
  corePresente: boolean;
  overlayPresente: boolean;
  viewport: { width: number; height: number } | null;
  agoraMs: number | null;
  /** Timer pos-palpite visivel (mm:ss), quando a rodada esta em contagem. */
  timerRodada: LeituraTimerRodadaDom | null;
}

export type TelaAutoplay =
  | "pano"
  | "lobby"
  | "selecao-modo"
  | "home"
  | "fila"
  | "ready-check"
  | "resultado"
  | "rejoin"
  | "desconhecida";

export type ResultadoPartida = "vitoria" | "derrota" | "empate";

export type AlvoBotao =
  | "play"
  | "play-again"
  | "rejoin"
  | "ready"
  | "select"
  | "quickplay"
  | "solo"
  | "team"
  | "fila";

const PADROES_BOTAO: Record<AlvoBotao, RegExp[]> = {
  play: [/^PLAY$/i, /^PLAY NOW$/i, /^JOGAR$/i, /^PLAY DUELS$/i, /^PLAY SOLO DUELS$/i, /^PLAY TEAM DUELS$/i],
  "play-again": [/^PLAY AGAIN$/i, /^JOGAR NOVAMENTE$/i, /^REMATCH$/i],
  rejoin: [/^REJOIN$/i, /^RECONNECT$/i, /^RECONECTAR$/i],
  ready: [/^READY$/i, /^ACCEPT$/i, /^ACCEPT MATCH$/i, /^PRONTO$/i, /^READY UP$/i],
  select: [/^SELECT$/i, /^SELECIONAR$/i, /^SELECT MODE$/i],
  quickplay: [/^QUICKPLAY\b/i, /^JOGO R[ÁA]PIDO\b/i],
  solo: [/SOLO DUELS/i, /^SOLO$/i],
  team: [/TEAM DUELS/i, /^TEAM$/i, /^DUOS$/i],
  fila: [/^CANCEL$/i, /^LEAVE QUEUE$/i, /^CANCEL SEARCH$/i],
};

const TEXTO_FILA =
  /\b(FINDING A MATCH|FINDING PLAYERS|SEARCHING FOR|IN QUEUE|MATCHMAKING|WAITING FOR PLAYERS|WAITING FOR OPPONENT|WAITING FOR AN OPPONENT|LOOKING FOR MATCH|PROCURANDO PARTIDA|NA FILA)\b/i;
/** Tela de erro do Quickplay ("Failed to join the matchmaking"): contem "matchmaking" mas nao e fila. */
const TEXTO_FALHA_FILA =
  /\b(FAILED TO JOIN (?:THE )?MATCHMAKING|COULD NOT JOIN (?:THE )?MATCHMAKING|FALHA AO ENTRAR NA FILA)\b/i;
const TEXTO_VITORIA = /\b(VICTORY|YOU WIN|YOU WON|WINNER|VITORIA|VITÓRIA|VENCEU)\b/i;
const TEXTO_DERROTA = /\b(DEFEAT|YOU LOST|YOU LOSE|LOSER|DERROTA|PERDEU)\b/i;
const TEXTO_EMPATE = /\b(DRAW|TIE|EMPATE)\b/i;

/**
 * Colapsa titulos com letras espacadas (ex.: "V I C T O R Y !" do resultado
 * do GeoGuessr, onde cada letra e um span animado) para "VICTORY !".
 */
export function compactarTituloEspacado(texto: string): string {
  let atual = texto;
  for (let i = 0; i < 12; i++) {
    const proximo = atual.replace(/\b([A-Za-zÀ-ÿ])\s+(?=[A-Za-zÀ-ÿ]\b)/g, "$1");
    if (proximo === atual) break;
    atual = proximo;
  }
  return atual;
}

export function rotaDeHref(href: string): string {
  if (typeof href !== "string" || href.trim() === "") return "/";
  const limpo = href.trim().split("#")[0]?.split("?")[0] ?? "/";
  if (/^(about|data|javascript|chrome|chrome-error|devtools|edge|view-source):/i.test(limpo)) return "/";
  const m = limpo.match(/^[a-z][a-z0-9+.-]*:\/\/[^/]+(\/.*)?$/i);
  if (m !== null) return m[1] ?? "/";
  if (limpo.startsWith("/")) return limpo;
  try {
    const u = new URL(href);
    return u.pathname;
  } catch {
    return limpo;
  }
}

export function textoNormalizado(v: string): string {
  return v.replace(/\s+/g, " ").trim();
}

/**
 * Procura um botao pelo alvo. `contexto` opcional prefere botoes cujo bloco pai
 * contenha o texto (ex.: "TEAM" para o PLAY de Team Duels).
 */
export function encontrarBotao(
  snapshot: SnapshotTelaDom,
  alvo: AlvoBotao,
  contexto: RegExp | null = null,
): BotaoDom | null {
  const padroes = PADROES_BOTAO[alvo];
  let primeiro: BotaoDom | null = null;
  let candidatos = 0;
  for (const b of snapshot.botoes) {
    if (b.desabilitado) continue;
    const t = textoNormalizado(b.texto);
    if (t === "") continue;
    let casa = false;
    for (const p of padroes) {
      if (p.test(t)) {
        casa = true;
        break;
      }
    }
    if (!casa) continue;
    candidatos++;
    if (contexto === null) return b;
    if (contexto.test(textoNormalizado(b.contexto ?? ""))) return b;
    if (primeiro === null) primeiro = b;
  }
  // Com contexto e mais de um candidato (ex.: SELECT solo + team sem contexto
  // no DOM), nao cai no primeiro as cegas: melhor esperar do que clicar no modo
  // errado. Com um unico candidato (ex.: PLAY unico no lobby), o fallback vale.
  if (contexto !== null && candidatos > 1) return null;
  return primeiro;
}

export function detectarResultado(snapshot: SnapshotTelaDom): ResultadoPartida | null {
  const texto = snapshot.texto;
  const compacto = compactarTituloEspacado(texto);
  const v = TEXTO_VITORIA.test(texto) || TEXTO_VITORIA.test(compacto);
  const d = TEXTO_DERROTA.test(texto) || TEXTO_DERROTA.test(compacto);
  const e = TEXTO_EMPATE.test(texto) || TEXTO_EMPATE.test(compacto);
  if (v && !d) return "vitoria";
  if (d && !v) return "derrota";
  if (e && !v && !d) return "empate";
  return null;
}

/**
 * Le o timer pos-palpite da rodada no DOM (`[class*="_timer_"]` visivel com
 * texto "mm:ss"). Tolerante a ausencia (inicio de rodada/timeout) e a erros.
 */
export function lerTimerRodadaDom(doc: DocumentoTimerLike | Document | null | undefined): LeituraTimerRodadaDom | null {
  const d = doc as DocumentoTimerLike | null | undefined;
  if (d === null || d === undefined || typeof d.querySelectorAll !== "function") return null;
  let lista: ArrayLike<ElementoTimerLike>;
  try {
    lista = d.querySelectorAll('[class*="_timer_"]');
  } catch {
    return null;
  }
  let win: DocumentoTimerLike["defaultView"] = null;
  try {
    win = d.defaultView ?? null;
  } catch {
    win = null;
  }
  for (let i = 0; lista !== null && i < lista.length && i < 12; i++) {
    const el = lista[i];
    if (el === undefined || el === null) continue;
    const bruto = typeof el.innerText === "string" && el.innerText !== "" ? el.innerText : el.textContent;
    const texto = textoNormalizado(typeof bruto === "string" ? bruto : "").slice(0, 12);
    const restanteS = interpretarTextoTimer(texto);
    if (restanteS === null) continue;
    try {
      if (typeof el.getBoundingClientRect === "function") {
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
      }
    } catch {
      /* sem rect: aceita */
    }
    if (win !== null && typeof win.getComputedStyle === "function") {
      try {
        const cs = win.getComputedStyle(el as unknown as Element);
        if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      } catch {
        /* sem estilo: aceita */
      }
    }
    return { texto, restanteS };
  }
  return null;
}

export function classificarTela(snapshot: SnapshotTelaDom): TelaAutoplay {
  if (!snapshot.ok) return "desconhecida";
  if (encontrarBotao(snapshot, "rejoin") !== null) return "rejoin";
  if (snapshot.guessPresente || snapshot.miniMapaPresente) return "pano";
  // Overlay de matchmaking ("WAITING FOR OPPONENT"): a tela de resultado antiga
  // continua no DOM por baixo, com VICTORY e PLAY AGAIN; o overlay vem antes.
  if (!TEXTO_FALHA_FILA.test(snapshot.texto) && TEXTO_FILA.test(snapshot.texto)) return "fila";
  if (encontrarBotao(snapshot, "play-again") !== null || detectarResultado(snapshot) !== null) {
    return "resultado";
  }
  if (encontrarBotao(snapshot, "ready") !== null) return "ready-check";
  if (encontrarBotao(snapshot, "play") !== null) return "lobby";
  if (snapshot.rota.includes("/quickplay") && encontrarBotao(snapshot, "fila") !== null) return "fila";
  if (encontrarBotao(snapshot, "select") !== null) return "selecao-modo";
  // O item "Quickplay" da sidebar aparece sozinho em /steam/quickplay/* enquanto
  // o conteudo carrega; so e home fora de rota quickplay (ex.: /steam/home).
  if (encontrarBotao(snapshot, "quickplay") !== null && !/\/quickplay(\/|$)/i.test(snapshot.rota)) return "home";
  return "desconhecida";
}

export function snapshotVazio(href = ""): SnapshotTelaDom {
  return {
    ok: false,
    href,
    rota: rotaDeHref(href),
    titulo: "",
    texto: "",
    botoes: [],
    guessPresente: false,
    miniMapaPresente: false,
    corePresente: false,
    overlayPresente: false,
    viewport: null,
    agoraMs: null,
    timerRodada: null,
  };
}

/** Normaliza o retorno bruto da expressao `montarExpressaoSondaTela`. */
export function normalizarSnapshotTela(bruto: unknown): SnapshotTelaDom | null {
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return null;
  const o = bruto as Record<string, unknown>;
  const href = typeof o.href === "string" ? o.href.slice(0, 500) : "";
  const vp = o.viewport !== null && typeof o.viewport === "object" && !Array.isArray(o.viewport)
    ? (o.viewport as Record<string, unknown>)
    : null;
  const vw = typeof vp?.width === "number" && Number.isFinite(vp.width) ? vp.width : null;
  const vh = typeof vp?.height === "number" && Number.isFinite(vp.height) ? vp.height : null;
  const botoesBrutos = Array.isArray(o.botoes) ? o.botoes : [];
  const botoes: BotaoDom[] = [];
  for (const item of botoesBrutos) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) continue;
    const b = item as Record<string, unknown>;
    const texto = typeof b.texto === "string" ? textoNormalizado(b.texto).slice(0, 120) : "";
    const x = typeof b.x === "number" && Number.isFinite(b.x) ? b.x : null;
    const y = typeof b.y === "number" && Number.isFinite(b.y) ? b.y : null;
    if (texto === "" || x === null || y === null) continue;
    botoes.push({
      texto,
      x,
      y,
      largura: typeof b.largura === "number" && Number.isFinite(b.largura) ? Math.max(0, b.largura) : 0,
      altura: typeof b.altura === "number" && Number.isFinite(b.altura) ? Math.max(0, b.altura) : 0,
      desabilitado: b.desabilitado === true,
      testid: typeof b.testid === "string" ? b.testid.slice(0, 80) : null,
      contexto: typeof b.contexto === "string" ? textoNormalizado(b.contexto).slice(0, 120) : "",
    });
    if (botoes.length >= 48) break;
  }
  let timerRodada: LeituraTimerRodadaDom | null = null;
  const tb = o.timerRodada;
  if (tb !== null && typeof tb === "object" && !Array.isArray(tb)) {
    const t = tb as Record<string, unknown>;
    const texto = typeof t.texto === "string" ? textoNormalizado(t.texto).slice(0, 12) : "";
    const restanteS = interpretarTextoTimer(texto);
    if (restanteS !== null) timerRodada = { texto, restanteS };
  }
  return {
    ok: o.ok === true,
    href,
    rota: rotaDeHref(href),
    titulo: typeof o.titulo === "string" ? textoNormalizado(o.titulo).slice(0, 160) : "",
    texto: typeof o.texto === "string" ? textoNormalizado(o.texto).slice(0, 4000) : "",
    botoes,
    guessPresente: o.guessPresente === true,
    miniMapaPresente: o.miniMapaPresente === true,
    corePresente: o.corePresente === true,
    overlayPresente: o.overlayPresente === true,
    viewport: vw !== null && vh !== null ? { width: vw, height: vh } : null,
    agoraMs: typeof o.agoraMs === "number" && Number.isFinite(o.agoraMs) ? o.agoraMs : null,
    timerRodada,
  };
}
