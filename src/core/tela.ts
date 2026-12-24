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
  /** Atributo href quando o elemento e um link (ex.: PLAY do Daily -> /challenge/<id>). */
  href?: string;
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
  /** Overlay "Waiting for teammate" (Team Duels) realmente visivel no topo. */
  esperaTeammate?: boolean;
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
  | "daily"
  | "fila"
  | "falha-fila"
  | "ready-check"
  | "resultado"
  | "rejoin"
  | "liga"
  | "desconhecida";

export type ResultadoPartida = "vitoria" | "derrota" | "empate";

export type AlvoBotao =
  | "play"
  | "play-again"
  | "rejoin"
  | "ready"
  | "select"
  | "quickplay"
  | "competitive"
  | "daily"
  | "retry"
  | "back"
  | "next"
  | "view-results"
  | "solo"
  | "team"
  | "find-teammate"
  | "remove"
  | "fila"
  | "join-division"
  | "continue";

const PADROES_BOTAO: Record<AlvoBotao, RegExp[]> = {
  play: [/^PLAY$/i, /^PLAY NOW$/i, /^JOGAR$/i, /^PLAY DUELS$/i, /^PLAY SOLO DUELS$/i, /^PLAY TEAM DUELS$/i],
  "play-again": [/^PLAY AGAIN$/i, /^PLAY NEXT DUEL$/i, /^JOGAR NOVAMENTE$/i, /^REMATCH$/i],
  rejoin: [/^REJOIN$/i, /^RECONNECT$/i, /^RECONECTAR$/i],
  ready: [/^READY$/i, /^ACCEPT$/i, /^ACCEPT MATCH$/i, /^PRONTO$/i, /^READY UP$/i],
  select: [/^SELECT$/i, /^SELECIONAR$/i, /^SELECT MODE$/i],
  quickplay: [/^QUICKPLAY\b/i, /^JOGO R[ÁA]PIDO\b/i],
  competitive: [/^COMPETITIVE\b/i, /^GET RANKED\b/i, /^RANQUEADA\b/i],
  daily: [/^DAILY CHALLENGE\b/i, /^DESAFIO DI[ÁA]RIO\b/i],
  retry: [/^GO BACK TO TRY AGAIN$/i, /^TRY AGAIN$/i, /^RETRY$/i, /^TENTAR NOVAMENTE$/i],
  back: [/^GO BACK$/i, /^BACK$/i, /^VOLTAR$/i],
  next: [/^NEXT$/i, /^PR[OÓ]XIMO$/i, /^PR[OÓ]XIMA$/i],
  "view-results": [/^VIEW RESULTS$/i, /^SEE RESULTS$/i, /^VER RESULTADOS$/i],
  solo: [/SOLO DUELS/i, /^SOLO$/i],
  team: [/TEAM DUELS/i, /^TEAM$/i, /^DUOS$/i],
  "find-teammate": [/^FIND (?:A )?TEAMMATE$/i, /^ENCONTRAR (?:UM )?COMPANHEIRO$/i],
  remove: [/^REMOVE$/i, /^REMOVER$/i],
  fila: [/^CANCEL$/i, /^LEAVE QUEUE$/i, /^CANCEL SEARCH$/i],
  "join-division": [/^JOIN DIVISION$/i, /^ENTRAR NA DIVIS[ÁA]O$/i],
  continue: [/^CONTINUE$/i, /^CONTINUAR$/i],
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

/** Procura um botao pelo alvo cujo href case com o padrao (ex.: card Daily). */
export function encontrarBotaoHref(snapshot: SnapshotTelaDom, alvo: AlvoBotao, padraoHref: RegExp): BotaoDom | null {
  const padroes = PADROES_BOTAO[alvo];
  for (const b of snapshot.botoes) {
    if (b.desabilitado) continue;
    const href = typeof b.href === "string" ? b.href.trim() : "";
    if (href === "" || !padraoHref.test(href)) continue;
    const t = textoNormalizado(b.texto);
    if (t === "") continue;
    for (const p of padroes) {
      if (p.test(t)) return b;
    }
  }
  return null;
}

/**
 * Link/botao que inicia o Daily Challenge em /daily-challenges: o PLAY e um
 * <a href="/challenge/<id>?autoJoin=1">. A pagina de Daily concluido tambem tem
 * um botao PLAY, mas e de placement duels (sem href /challenge/) — nunca clicar.
 */
export function encontrarLinkDaily(snapshot: SnapshotTelaDom): BotaoDom | null {
  let primeiro: BotaoDom | null = null;
  for (const b of snapshot.botoes) {
    if (b.desabilitado) continue;
    const href = typeof b.href === "string" ? b.href.trim() : "";
    if (href === "" || !/\/challenge\/[^/?#]+/i.test(href)) continue;
    if (textoNormalizado(b.texto) === "") continue;
    if (encontrarBotao({ ...snapshot, botoes: [b] }, "play") !== null) return b;
    if (primeiro === null) primeiro = b;
  }
  return primeiro;
}

/** Tela de resumo final do Daily (/challenge/<id>): "YOUR SCORE ... OF ... POINTS". */
export function dailyResumo(snapshot: SnapshotTelaDom): boolean {
  return /\bYOUR SCORE\b/i.test(snapshot.texto) || /\bCLAIM REWARD\b/i.test(snapshot.texto);
}

/** /daily-challenges sem link de challenge: Daily de hoje ja concluido. */
export function dailyConcluido(snapshot: SnapshotTelaDom): boolean {
  return (
    /\b(READY TO DUEL|PLACEMENT DUELS?)\b/i.test(snapshot.texto) ||
    /\bDAILY CHALLENGE\s+TODAY\b/i.test(snapshot.texto)
  );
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

/**
 * Telas de liga do Competitive (Steam, ao vivo 24/12): "Welcome to the solo
 * league! ... JOIN DIVISION" e o modal "POST-GAME ... CONTINUE" (qualified
 * for + Leaderboard); sem botoes de liga e com "QUALIFIED FOR" + "LEADERBOARD"
 * + "SUBSCRIBE TO PLAY" e a pagina da liga em si (conta free sem duelos).
 */
export function telaLigaCompetitive(snapshot: SnapshotTelaDom): boolean {
  if (encontrarBotao(snapshot, "join-division") !== null) return true;
  if (encontrarBotao(snapshot, "continue") !== null) {
    return /\b(QUALIFIED FOR|LEADERBOARD|SOLO LEAGUE)\b/i.test(snapshot.texto);
  }
  return (
    /\bQUALIFIED FOR\b/i.test(snapshot.texto) &&
    /\bLEADERBOARD\b/i.test(snapshot.texto) &&
    /\bSUBSCRIBE TO PLAY\b/i.test(snapshot.texto)
  );
}

export function classificarTela(snapshot: SnapshotTelaDom): TelaAutoplay {
  if (!snapshot.ok) return "desconhecida";
  // Daily em andamento (/challenge/<id>): depois do palpite a tela mostra
  // NEXT/VIEW RESULTS mesmo com o mapa de resultado no DOM (miniMapa true);
  // precisa vir antes de pano para o autoplay avancar as rodadas.
  if (
    /\/challenge(\/|$|\?)/i.test(snapshot.rota) &&
    (encontrarBotao(snapshot, "view-results") !== null || encontrarBotao(snapshot, "next") !== null)
  ) {
    return "daily";
  }
  // Overlay "Waiting for teammate" (Team Duels) na frente: o resultado/partida
  // por baixo pode continuar no DOM com VICTORY/Play again; enquanto o overlay
  // esta visivel e ele que manda (lobby/timeout de teammate).
  if (snapshot.esperaTeammate === true) return "lobby";
  // Pano/partida em andamento vem antes de rejoin: no Quickplay Team Duels
  // (Steam, ao vivo 24/12) o lobby fica montado por baixo da partida com o
  // botao REJOIN no DOM; classificar como rejoin abortava a partida em curso.
  if (snapshot.guessPresente || snapshot.miniMapaPresente) return "pano";
  // Erro de matchmaking ("Failed to join the matchmaking") tem "matchmaking" no
  // texto, entao vem antes de fila/resultado; o host tenta recuperar.
  if (TEXTO_FALHA_FILA.test(snapshot.texto)) return "falha-fila";
  // Overlay de matchmaking ("WAITING FOR OPPONENT"): a tela de resultado antiga
  // continua no DOM por baixo, com VICTORY e PLAY AGAIN; o overlay vem antes.
  if (TEXTO_FILA.test(snapshot.texto)) return "fila";
  if (encontrarBotao(snapshot, "play-again") !== null || detectarResultado(snapshot) !== null) {
    return "resultado";
  }
  // Pos-placement do Competitive (ao vivo 24/12): "Welcome to the solo
  // league! BRONZE I JOIN DIVISION" -> modal "POST-GAME ... CONTINUE" ->
  // pagina da liga (qualified + Leaderboard + SUBSCRIBE TO PLAY).
  if (/\/multiplayer(\/|$|\?)/i.test(snapshot.rota) && telaLigaCompetitive(snapshot)) {
    return "liga";
  }
  // Resumo de rodada do Quickplay (ex.: Team Duels "Round 5 28 km ...") sem
  // mapa/guess no DOM ainda e partida em andamento, nao tela de rejoin.
  if (
    /(\/quickplay|\/multiplayer)(\/|$|\?)/i.test(snapshot.rota) &&
    (/\bROUND\s+\d+\b/i.test(snapshot.texto) || /\bTELEPORT TO TEAMMATE\b/i.test(snapshot.texto))
  ) {
    return "pano";
  }
  if (encontrarBotao(snapshot, "rejoin") !== null) return "rejoin";
  if (encontrarBotao(snapshot, "ready") !== null) return "ready-check";
  // Pagina do Daily Challenge (/daily-challenges): tem PLAY (link) e texto
  // proprio; precisa vir antes de lobby/home.
  if (/\/daily-challenges?(\/|$|\?)/i.test(snapshot.rota)) return "daily";
  if (encontrarBotao(snapshot, "play") !== null) return "lobby";
  if (snapshot.rota.includes("/quickplay") && encontrarBotao(snapshot, "fila") !== null) return "fila";
  if (encontrarBotao(snapshot, "select") !== null) return "selecao-modo";
  // Lobby do Quickplay (Solo/Team) em carregamento lento: o botao PLAY pode
  // faltar por alguns ticks; reconhecer pela rota + texto evita abortar por
  // tela-desconhecida (ao vivo 24/12 a primeira entrada em team-duels demorou).
  if (
    /\/steam\/quickplay\/(?:team-duels|duels)(?:\/|\?|$)/i.test(snapshot.rota) &&
    (encontrarBotao(snapshot, "find-teammate") !== null ||
      /\b(UNRANKED TEAM DUELS|WAITING FOR TEAMMATE)\b/i.test(snapshot.texto))
  ) {
    return "lobby";
  }
  // O item "Quickplay" da sidebar aparece sozinho em /steam/quickplay/* enquanto
  // o conteudo carrega; so e home fora de rota quickplay (ex.: /steam/home).
  if (encontrarBotao(snapshot, "quickplay") !== null && !/\/quickplay(\/|$)/i.test(snapshot.rota)) return "home";
  if (encontrarBotao(snapshot, "daily") !== null && /^\/steam(\/home)?\/?(\?|$)/i.test(snapshot.rota)) return "home";
  if (encontrarBotao(snapshot, "competitive") !== null && /^\/steam(\/home)?\/?(\?|$)/i.test(snapshot.rota)) {
    return "home";
  }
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
      href: typeof b.href === "string" ? b.href.trim().slice(0, 300) : "",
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
  const snapshot: SnapshotTelaDom = {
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
  if (typeof o.esperaTeammate === "boolean") snapshot.esperaTeammate = o.esperaTeammate;
  return snapshot;
}
