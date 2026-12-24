/**
 * Autoplay Quickplay (Solo / Team Duels 2v2): maquina de estados pura para
 * lobby -> fila -> ready-check -> partida -> resultado -> requeue, com
 * cooldown entre partidas, teto de partidas por hora, parada por sequencia de
 * derrotas, pausa/retomada e abort em tela desconhecida.
 *
 * O host executa as acoes decididas aqui (clique/navegacao) e registra os
 * eventos em log separado do log de teste do driver. Nada aqui toca DOM/rede.
 */

import {
  classificarTela,
  dailyConcluido,
  dailyResumo,
  detectarResultado,
  encontrarBotao,
  encontrarBotaoHref,
  encontrarLinkDaily,
  type AlvoBotao,
  type BotaoDom,
  type ResultadoPartida,
  type SnapshotTelaDom,
  type TelaAutoplay,
} from "./tela.js";

export type ModoAutoplay = "solo" | "team" | "daily" | "competitive";
export const MODOS_AUTOPLAY: readonly ModoAutoplay[] = ["solo", "team", "daily", "competitive"];

/** Como o modo legit conta o ciclo: por vitorias ou por partidas jogadas. */
export type ModoLegit = "vitorias" | "partidas";
export const MODOS_LEGIT: readonly ModoLegit[] = ["vitorias", "partidas"];

export interface ConfigAutoplay {
  on: boolean;
  mode: ModoAutoplay;
  requeue: boolean;
  max_hour: number;
  cooldown_s: number;
  max_loss: number;
  /** Modo legit (so Quickplay solo): cede 1 partida por ciclo com palpites errados. */
  legit: boolean;
  legit_mode: ModoLegit;
  /** Tamanho do ciclo: N vitorias ou N partidas ate ceder uma (1..20). */
  legit_cada: number;
}

export const AUTOPLAY_PADRAO: ConfigAutoplay = {
  on: false,
  mode: "solo",
  requeue: true,
  max_hour: 10,
  cooldown_s: 60,
  max_loss: 3,
  legit: false,
  legit_mode: "vitorias",
  legit_cada: 3,
};

export type FaseAutoplay =
  | "parado"
  | "aguardando"
  | "na-fila"
  | "em-partida"
  | "cooldown"
  | "pausado"
  | "abortado";

export interface EstadoAutoplay {
  fase: FaseAutoplay;
  pausado: boolean;
  partidas: number;
  vitorias: number;
  derrotas: number;
  empates: number;
  sequenciaDerrotas: number;
  /** Epoch ms de conclusao das partidas recentes (janela de 1 hora). */
  finsMs: number[];
  motivoParada: string | null;
  cooldownAteMs: number;
  telasDesconhecidasSeguidas: number;
  /**
   * true depois de ver a primeira tela conhecida (home, lobby, pano...).
   * Enquanto false, telas desconhecidas (ex.: "Loading..." na abertura do app)
   * sao transitorias de boot e nao contam para o abort `tela-desconhecida`.
   */
  viuTelaConhecida: boolean;
  rejoinTentativas: number;
  ultimoAlvo: AlvoBotao | null;
  ultimaAcaoEm: number | null;
  ultimoResultadoChave: string | null;
  cliques: number;
  /** Falhas seguidas de clique (backoff exponencial limitado a 3 s). */
  tentativasFalha: number;
  /** Epoch ms ate quando o autoplay espera antes de tentar clicar de novo. */
  bloqueioAteMs: number;
  /** Modo legit: vitorias acumuladas desde a ultima partida cedida. */
  legitVitoriasCiclo: number;
  /** Modo legit: partidas jogadas desde a ultima partida cedida. */
  legitPartidasCiclo: number;
  /** Modo legit: total de partidas cedidas de proposito. */
  legitCedidas: number;
  /** Modo legit: true quando a partida em andamento sera cedida. */
  legitPartidaCedida: boolean;
  /** Modo legit: chave (gameId/rota) da partida cuja decisao ja foi tomada. */
  legitPartidaChave: string | null;
  /** A1: tentativas de recuperacao da tela "Failed to join the matchmaking". */
  falhaFilaTentativas: number;
  /** A1: epoch ms em que a fila atual comecou (para timeout de matchmaking). */
  filaDesdeMs: number | null;
  /** A1: ultima tela classificada e quando ela comecou (deteccao de tela travada). */
  telaAtual: TelaAutoplay | null;
  telaDesdeMs: number | null;
  /** A1: recargas de pagina ja tentadas na recuperacao atual (max 2). */
  recargasTentativas: number;
  /** Team Duels: epoch ms em que o overlay "Waiting for teammate" apareceu. */
  teamEsperaDesdeMs: number | null;
  /** Team Duels: true depois de desistir do teammate que demorou (voltar -> REMOVE -> FIND TEAMMATE). */
  teamTroca: boolean;
}

/** Timeout maximo na fila antes de recarregar/desistir (A1). */
export const FILA_TIMEOUT_MS = 180_000;
/** Tempo maximo parado em home/lobby/selecao/ready/daily antes de recarregar (A1). */
export const TELA_TRAVADA_MS = 45_000;
/** Tentativas maximas de recuperacao em "Failed to join the matchmaking". */
export const MAX_FALHA_FILA = 5;
/** Recargas de pagina maximas por recuperacao (rejoin/fila/tela travada). */
export const MAX_RECARGAS = 2;

/** Passos de aquecimento de sessao antes de enfileirar a primeira partida. */
export const PASSOS_PRE_AQUECIMENTO = ["home", "perfil", "daily"] as const;
export type PassoPreAquecimento = (typeof PASSOS_PRE_AQUECIMENTO)[number];

export interface PlanoPreAquecimento {
  passos: PassoPreAquecimento[];
  esperaMs: number;
  motivo: string;
}

/**
 * Planeja o pre-aquecimento da sessao (home -> perfil -> daily) antes de
 * clicar PLAY: passos que a rota atual ja cobre sao pulados e a espera e uma
 * pausa humana curta (1.2..2.8 s). Puro; o host executa a espera e loga.
 */
export function planejarPreAquecimento(
  rotaAtual: string | null | undefined,
  aleatorio: () => number = Math.random,
): PlanoPreAquecimento {
  const rota = typeof rotaAtual === "string" ? rotaAtual.toLowerCase() : "";
  const passos: PassoPreAquecimento[] = [];
  if (!/^https?:\/\/[^/]+\/?$/.test(rota) && rota !== "" && rota !== "/" && !/\/home(\/|$|\?)/.test(rota)) passos.push("home");
  if (!/\/(me|profile|perfil)(\/|$|\?)/.test(rota)) passos.push("perfil");
  if (!/daily/.test(rota)) passos.push("daily");
  let r = 0;
  try {
    r = aleatorio();
    if (!Number.isFinite(r)) r = 0;
  } catch {
    r = 0;
  }
  const esperaMs = Math.round(1200 + Math.min(1, Math.max(0, r)) * 1600);
  return { passos, esperaMs, motivo: "pre-aquecimento antes da fila" };
}

export function estadoAutoplayInicial(): EstadoAutoplay {
  return {
    fase: "parado",
    pausado: false,
    partidas: 0,
    vitorias: 0,
    derrotas: 0,
    empates: 0,
    sequenciaDerrotas: 0,
    finsMs: [],
    motivoParada: null,
    cooldownAteMs: 0,
    telasDesconhecidasSeguidas: 0,
    viuTelaConhecida: false,
    rejoinTentativas: 0,
    ultimoAlvo: null,
    ultimaAcaoEm: null,
    ultimoResultadoChave: null,
    cliques: 0,
    tentativasFalha: 0,
    bloqueioAteMs: 0,
    legitVitoriasCiclo: 0,
    legitPartidasCiclo: 0,
    legitCedidas: 0,
    legitPartidaCedida: false,
    legitPartidaChave: null,
    falhaFilaTentativas: 0,
    filaDesdeMs: null,
    telaAtual: null,
    telaDesdeMs: null,
    recargasTentativas: 0,
    teamEsperaDesdeMs: null,
    teamTroca: false,
  };
}

/** Subconjunto do GameState v2 suficiente para inferir resultado no autoplay. */
export interface GameStateResumoAutoplay {
  resultado?: string | null;
  /** true entre MatchmakingJoined e MatchmakingMatched (fila do Quickplay). */
  emFila?: boolean;
  /** id da partida no servidor (muda a cada duelo). */
  gameId?: string | null;
  /** solo-duel | team-duel | matchmaking | outro | desconhecido. */
  modo?: string | null;
  /** true quando o duelo e ranqueado (isRated). */
  ranqueado?: boolean | null;
}

export interface EntradaAutoplay {
  snapshot: SnapshotTelaDom;
  gameState?: GameStateResumoAutoplay | null;
  agoraMs: number;
  /** Resultado explicito (testes); quando ausente, inferido da tela/WS. */
  resultado?: ResultadoPartida | null;
}

export type TipoAcaoAutoplay = "nada" | "clicar" | "esperar" | "parar" | "recarregar";

export interface DecisaoAutoplay {
  acao: TipoAcaoAutoplay;
  alvo: AlvoBotao | null;
  motivo: string;
  tela: TelaAutoplay;
  ponto: { x: number; y: number } | null;
  esperaMs: number;
  resultadoRegistrado: ResultadoPartida | null;
}

export interface ResultadoDecisaoAutoplay {
  estado: EstadoAutoplay;
  decisao: DecisaoAutoplay;
}

const INTERVALO_MESMO_ALVO_MS = 1500;
/** Janela maior no requeue: o jogo ja entrou na fila e a tela de resultado demora a sair. */
const INTERVALO_REQUEUE_MS = 5000;
const INTERVALO_REJOIN_MS = 2200;
/** Intervalo entre cliques em FIND TEAMMATE enquanto nao ha companheiro na party. */
const INTERVALO_BUSCAR_TEAMMATE_MS = 3000;
/** Tempo maximo no overlay "Waiting for teammate" antes de voltar, sair do time e procurar outro. */
export const TEAMMATE_ESPERA_TIMEOUT_MS = 20_000;
const MAX_REJOIN = 3;
const MAX_TELAS_DESCONHECIDAS = 3;
/** Tempo minimo na tela de resultado antes de clicar PLAY AGAIN (nunca no mesmo tick). */
export const DWELL_RESULTADO_MS = 1800;
/** Backoff maximo entre tentativas de clique apos falha. */
export const BACKOFF_CLIQUE_MAX_MS = 3000;
const BACKOFF_CLIQUE_BASE_MS = 400;
const AUTOPLAY_ESTADO_VERSAO = 1;
/** Chave de resultado mais velha que isso e descartada no restore (guarda de chave obsoleta). */
const VALIDADE_CHAVE_RESULTADO_MS = 15 * 60 * 1000;

function copiarEstado(e: EstadoAutoplay): EstadoAutoplay {
  return { ...e, finsMs: [...e.finsMs] };
}

function limitarInteiro(v: unknown, padrao: number, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) return padrao;
  return Math.min(max, Math.max(min, Math.trunc(v)));
}

export function normalizarConfigAutoplay(bruto: Partial<ConfigAutoplay> | null | undefined): ConfigAutoplay {
  const b = bruto ?? {};
  return {
    on: b.on === true,
    mode:
      b.mode === "team"
        ? "team"
        : b.mode === "daily"
          ? "daily"
          : b.mode === "competitive"
            ? "competitive"
            : "solo",
    requeue: b.requeue !== false,
    max_hour: limitarInteiro(b.max_hour, AUTOPLAY_PADRAO.max_hour, 1, 60),
    cooldown_s: limitarInteiro(b.cooldown_s, AUTOPLAY_PADRAO.cooldown_s, 0, 900),
    max_loss: limitarInteiro(b.max_loss, AUTOPLAY_PADRAO.max_loss, 0, 10),
    legit: b.legit === true,
    legit_mode: b.legit_mode === "partidas" ? "partidas" : "vitorias",
    legit_cada: limitarInteiro(b.legit_cada, AUTOPLAY_PADRAO.legit_cada, 1, 20),
  };
}

/**
 * Decide se a proxima partida deve ser cedida de proposito (derrota
 * "humana": palpites errados com todo o resto da automacao normal).
 * - `vitorias`: cede quando o ciclo acumulou `legit_cada` vitorias.
 * - `partidas`: cede a `legit_cada`-esima partida de cada ciclo.
 * So vale no Quickplay solo; no team o modo legit nao age.
 */
export function deveCederPartida(
  configBruta: Partial<ConfigAutoplay> | null | undefined,
  estado: Pick<EstadoAutoplay, "legitVitoriasCiclo" | "legitPartidasCiclo">,
): boolean {
  const cfg = normalizarConfigAutoplay(configBruta);
  if (!cfg.legit || cfg.mode !== "solo") return false;
  if (cfg.legit_mode === "partidas") return estado.legitPartidasCiclo + 1 >= cfg.legit_cada;
  return estado.legitVitoriasCiclo >= cfg.legit_cada;
}

const ROTA_MODO_NAO_SUPORTADO = /\/(competitive|ranked|battle-royale)(\/|$|\?)/i;
/** Rotas do Quickplay (solo/team): nunca caem na guarda por isRated/texto. */
const ROTA_QUICKPLAY = /\/quickplay(\/|$|\?)/i;
/** Rotas do Daily Challenge (pagina /daily-challenges e /challenge/<id>). */
const ROTA_DAILY = /\/(daily-challenges?|challenge)(\/|$|\?)/i;
/**
 * Texto de modo ranqueado no conteudo principal. "COMPETITIVE" sozinho NAO
 * conta: a sidebar do Steam mostra "Competitive" em toda pagina, o que gerava
 * falso positivo em telas desconhecidas (ao vivo 24/12/2026).
 */
const TEXTO_MODO_RANKED = /\b(RANKED|BATTLE ROYALE|COMPETITIVE (?:SOLO |TEAM )?DUELS|COMPETITIVE (?:SOLO|TEAM|1V1))\b/i;
/**
 * Dentro de /quickplay/* e /daily* o texto da pagina convive com a sidebar
 * ("Competitive GET RANKED SUBSCRIBERS ONLY" em toda tela Steam), entao so
 * texto explicito de duelo ranqueado conta — "GET RANKED" da sidebar nao.
 */
const TEXTO_MODO_RANKED_ROTA_LIVRE =
  /\b(RANKED (?:SOLO |TEAM )?DUELS?|BATTLE ROYALE|COMPETITIVE (?:SOLO |TEAM )?DUELS|COMPETITIVE (?:SOLO|TEAM|1V1))\b/i;
const TEXTO_QUICKPLAY = /\b(UNRANKED|QUICKPLAY DUELS|SOLO DUELS|TEAM DUELS)\b/i;

/**
 * Guarda de modos fora do Quickplay/Daily (Competitive/Ranked, Battle Royale e
 * estados de duelo nao suportados): melhor parar com motivo claro do que
 * clicar as cegas.
 *
 * `isRated` (`ranqueado`) NAO basta dentro de /quickplay: ao vivo (24/12/2026)
 * o Quickplay Solo Duels vem com `isRated: true` e `competitiveGameMode:
 * "StandardDuels"` (rating proprio de Quickplay), na mesma rota
 * `/steam/quickplay/duels`; por isso a rota explicita manda. Fora do Quickplay
 * e do Daily, `isRated` e a rota ranked continuam bloqueando.
 */
function motivoModoNaoSuportado(
  cfg: ConfigAutoplay,
  estado: EstadoAutoplay,
  tela: TelaAutoplay,
  snapshot: SnapshotTelaDom,
  gameState: GameStateResumoAutoplay | null,
): string | null {
  const rota = typeof snapshot.rota === "string" ? snapshot.rota : "";
  if (cfg.mode === "competitive") {
    // Competitive opt-in: /multiplayer/duels (rota real do Steam, ao vivo
    // 24/12) e a home para chegar la sao permitidos, mesmo com isRated e
    // texto "RANKED"; Quickplay/Daily e Battle Royale continuam fora.
    if (/\/battle-royale(\/|$|\?)/i.test(rota)) return "modo-ranked";
    if (ROTA_QUICKPLAY.test(rota) || ROTA_DAILY.test(rota)) return "modo-nao-suportado";
    if (gameState !== null && typeof gameState.modo === "string" && gameState.modo.trim().toLowerCase() === "outro") {
      return "modo-nao-suportado";
    }
    return null;
  }
  if (ROTA_MODO_NAO_SUPORTADO.test(rota) || /\/multiplayer(\/|$|\?)/i.test(rota)) return "modo-ranked";
  const rotaLivre = ROTA_QUICKPLAY.test(rota) || ROTA_DAILY.test(rota);
  if (!rotaLivre && gameState !== null && gameState.ranqueado === true) return "modo-ranked";
  if (gameState !== null && typeof gameState.modo === "string" && gameState.modo.trim().toLowerCase() === "outro") {
    return "modo-nao-suportado";
  }
  const texto = typeof snapshot.texto === "string" ? snapshot.texto : "";
  // Dentro de /quickplay/* e /daily-challenges|/challenge/* o isRated do
  // Quickplay Solo nao bloqueia, mas texto explicito de ranked (ex.: "RANKED
  // SOLO DUELS") continua parando; o "GET RANKED" da sidebar e ignorado.
  if (rotaLivre) {
    if (texto !== "" && TEXTO_MODO_RANKED_ROTA_LIVRE.test(texto)) return "modo-ranked";
    return null;
  }
  if (!estado.viuTelaConhecida || texto === "") return null;
  const rotaHome = /^\/steam(\/home)?\/?(\?|$)/i.test(rota);
  if (tela === "desconhecida" && !rotaHome && TEXTO_MODO_RANKED.test(texto)) return "modo-ranked";
  if (tela === "lobby" && TEXTO_MODO_RANKED.test(texto) && !TEXTO_QUICKPLAY.test(texto)) return "modo-ranked";
  return null;
}

/** Infer e resultado da partida: tela de resultado primeiro, depois string do WS. */
export function inferirResultado(
  snapshot: SnapshotTelaDom | null | undefined,
  gameState?: GameStateResumoAutoplay | null,
): ResultadoPartida | null {
  if (snapshot) {
    const daTela = detectarResultado(snapshot);
    if (daTela !== null) return daTela;
  }
  const r = typeof gameState?.resultado === "string" ? gameState.resultado.trim().toLowerCase() : "";
  if (r === "") return null;
  if (/^(loss|lost|defeat|derrota|lose)$/.test(r)) return "derrota";
  if (/^(draw|tie|empate)$/.test(r)) return "empate";
  if (/^(win|won|victory|vitoria|vitória|blue|red|team1|team2|0|1)$/.test(r)) return "vitoria";
  if (/(lose|loss|lost|defeat|derrota)/.test(r)) return "derrota";
  if (/(win|won|victory|vitoria|vitória)/.test(r)) return "vitoria";
  if (/(draw|tie|empate)/.test(r)) return "empate";
  return null;
}

function chaveResultado(snapshot: SnapshotTelaDom): string {
  const botoes = snapshot.botoes
    .slice(0, 6)
    .map((b) => b.texto)
    .join(",");
  return `${snapshot.rota}|${snapshot.titulo}|${botoes}|${snapshot.texto.slice(0, 80)}`;
}

function contextoModo(modo: ModoAutoplay): RegExp | null {
  if (modo === "team") return /TEAM|DUOS/i;
  if (modo === "daily") return /DAILY/i;
  if (modo === "competitive") return null;
  return /SOLO/i;
}

/** Overlay "Waiting for teammate" visivel (usa a flag de oclusao do probe quando presente). */
function esperaTeammateVisivel(snapshot: SnapshotTelaDom): boolean {
  if (typeof snapshot.esperaTeammate === "boolean") return snapshot.esperaTeammate;
  return /\bWAITING FOR TEAMMATE\b/i.test(snapshot.texto);
}

function decidirClicar(
  estado: EstadoAutoplay,
  alvo: AlvoBotao,
  botao: BotaoDom,
  motivo: string,
  agoraMs: number,
  intervaloMs: number,
): DecisaoAutoplay {
  const mesmoAlvo = estado.ultimoAlvo === alvo && estado.ultimaAcaoEm !== null;
  if (mesmoAlvo && estado.ultimaAcaoEm !== null && agoraMs - estado.ultimaAcaoEm < intervaloMs) {
    return {
      acao: "esperar",
      alvo,
      motivo: `aguardando ${intervaloMs} ms para repetir ${alvo}`,
      tela: "desconhecida",
      ponto: null,
      esperaMs: intervaloMs - (agoraMs - estado.ultimaAcaoEm),
      resultadoRegistrado: null,
    };
  }
  estado.ultimoAlvo = alvo;
  estado.ultimaAcaoEm = agoraMs;
  estado.cliques++;
  return {
    acao: "clicar",
    alvo,
    motivo,
    tela: "desconhecida",
    ponto: { x: botao.x + botao.largura / 2, y: botao.y + botao.altura / 2 },
    esperaMs: 0,
    resultadoRegistrado: null,
  };
}

function parar(estado: EstadoAutoplay, motivo: string, agoraMs: number, tela: TelaAutoplay): ResultadoDecisaoAutoplay {
  const novo = copiarEstado(estado);
  novo.fase = "abortado";
  novo.motivoParada = motivo;
  novo.ultimaAcaoEm = agoraMs;
  return {
    estado: novo,
    decisao: {
      acao: "parar",
      alvo: null,
      motivo,
      tela,
      ponto: null,
      esperaMs: 0,
      resultadoRegistrado: null,
    },
  };
}

/** Telas em que ficar parado tempo demais indica travamento (recarrega). */
const TELAS_TRAVADAS: ReadonlySet<TelaAutoplay> = new Set(["home", "lobby", "selecao-modo", "ready-check", "daily"]);

function decisaoRecarregar(estado: EstadoAutoplay, motivo: string, tela: TelaAutoplay): ResultadoDecisaoAutoplay {
  return {
    estado,
    decisao: {
      acao: "recarregar",
      alvo: null,
      motivo,
      tela,
      ponto: null,
      esperaMs: 0,
      resultadoRegistrado: null,
    },
  };
}

/** Acompanha a tela atual e desde quando ela esta estavel (deteccao de travamento). */
function acompanharTela(estado: EstadoAutoplay, tela: TelaAutoplay, agoraMs: number): void {
  if (tela === "desconhecida") return;
  if (estado.telaAtual !== tela) {
    estado.telaAtual = tela;
    estado.telaDesdeMs = agoraMs;
  } else if (estado.telaDesdeMs === null) {
    estado.telaDesdeMs = agoraMs;
  }
}

/** Timeout de matchmaking: recarrega ate MAX_RECARGAS e depois para com fila-timeout. */
function lidarFila(estado: EstadoAutoplay, agoraMs: number): ResultadoDecisaoAutoplay | null {
  if (estado.filaDesdeMs === null) {
    estado.filaDesdeMs = agoraMs;
    return null;
  }
  if (agoraMs - estado.filaDesdeMs < FILA_TIMEOUT_MS) return null;
  if (estado.recargasTentativas < MAX_RECARGAS) {
    estado.recargasTentativas++;
    estado.filaDesdeMs = null;
    estado.telaAtual = null;
    estado.telaDesdeMs = null;
    estado.ultimoAlvo = null;
    estado.ultimaAcaoEm = null;
    estado.fase = "na-fila";
    return decisaoRecarregar(estado, "fila-timeout", "fila");
  }
  return parar(estado, "fila-timeout", agoraMs, "fila");
}

/**
 * Avalia um snapshot de tela e devolve a proxima acao + estado atualizado.
 * Funcao pura: nao muta `estado` nem `config`.
 */
export function decidirAutoplay(
  estadoAtual: EstadoAutoplay,
  configBruta: Partial<ConfigAutoplay> | null | undefined,
  entrada: EntradaAutoplay,
): ResultadoDecisaoAutoplay {
  const cfg = normalizarConfigAutoplay(configBruta);
  const agoraMs = Number.isFinite(entrada.agoraMs) ? entrada.agoraMs : Date.now();
  const snapshot = entrada.snapshot;
  const tela: TelaAutoplay = snapshot.ok ? classificarTela(snapshot) : "desconhecida";
  const estado = copiarEstado(estadoAtual);

  const resultadoBase = (motivo: string, esperaMs = 0): ResultadoDecisaoAutoplay => ({
    estado,
    decisao: {
      acao: "esperar",
      alvo: null,
      motivo,
      tela,
      ponto: null,
      esperaMs,
      resultadoRegistrado: null,
    },
  });

  if (cfg.on !== true) {
    estado.fase = "parado";
    return {
      estado,
      decisao: { acao: "nada", alvo: null, motivo: "autoplay desligado", tela, ponto: null, esperaMs: 0, resultadoRegistrado: null },
    };
  }
  if (estado.pausado) {
    estado.fase = "pausado";
    return {
      estado,
      decisao: { acao: "nada", alvo: null, motivo: "autoplay pausado (F7)", tela, ponto: null, esperaMs: 0, resultadoRegistrado: null },
    };
  }
  if (estado.fase === "abortado" && estado.motivoParada !== null) {
    return {
      estado,
      decisao: { acao: "parar", alvo: null, motivo: estado.motivoParada, tela, ponto: null, esperaMs: 0, resultadoRegistrado: null },
    };
  }
  const motivoGuarda = motivoModoNaoSuportado(cfg, estado, tela, snapshot, entrada.gameState ?? null);
  if (motivoGuarda !== null) {
    return parar(estado, motivoGuarda, agoraMs, tela);
  }

  if (tela !== "desconhecida") estado.viuTelaConhecida = true;
  acompanharTela(estado, tela, agoraMs);
  if (tela !== "desconhecida" && tela !== "falha-fila") estado.falhaFilaTentativas = 0;

  // Janela movel de 1 hora para o teto de partidas/hora.
  estado.finsMs = estado.finsMs.filter((ms) => agoraMs - ms < 3_600_000);

  if (tela === "pano") {
    estado.telasDesconhecidasSeguidas = 0;
    estado.rejoinTentativas = 0;
    estado.fase = "em-partida";
    estado.cooldownAteMs = 0;
    // Partida em andamento: recuperacao zerada (progresso real).
    estado.falhaFilaTentativas = 0;
    estado.filaDesdeMs = null;
    estado.recargasTentativas = 0;
    estado.teamEsperaDesdeMs = null;
    estado.teamTroca = false;
    // Nova partida em andamento: o proximo resultado sera contado de novo.
    estado.ultimoResultadoChave = null;
    // Modo legit: decide uma unica vez por partida (gameId ou rota como chave)
    // se esta partida sera cedida; o resultado limpa a chave e recalcula.
    const gameId = typeof entrada.gameState?.gameId === "string" ? entrada.gameState.gameId.trim() : "";
    const chavePartida = gameId !== "" ? `g:${gameId}` : `p:${snapshot.rota}`;
    if (estado.legitPartidaChave !== chavePartida) {
      estado.legitPartidaChave = chavePartida;
      estado.legitPartidaCedida = deveCederPartida(cfg, estado);
    }
    return {
      estado,
      decisao: { acao: "nada", alvo: null, motivo: "rodada em andamento (pino/submit pelo Core)", tela, ponto: null, esperaMs: 0, resultadoRegistrado: null },
    };
  }

  // Fila confirmada pelo WS (MatchmakingJoined): a tela de resultado antiga
  // pode continuar visivel por baixo do overlay de matchmaking; nao clicar
  // PLAY AGAIN de novo enquanto o jogo ja esta procurando partida.
  // Excecoes: overlay "Waiting for teammate" e lobby do Team Duels (o FIND
  // TEAMMATE e o PLAY marcam emFila no WS, mas depois do Go back o WS continua
  // emFila=true enquanto a tela ja mostra o lobby com REMOVE/FIND TEAMMATE;
  // ali quem manda sao os botoes da tela). Depois de desistir do teammate
  // (teamTroca) o emFila residual tambem nao pode travar a saida do time.
  if (
    entrada.gameState?.emFila === true &&
    !(cfg.mode === "team" && (tela === "lobby" || estado.teamTroca))
  ) {
    estado.viuTelaConhecida = true;
    estado.telasDesconhecidasSeguidas = 0;
    estado.rejoinTentativas = 0;
    estado.fase = "na-fila";
    estado.cooldownAteMs = 0;
    estado.falhaFilaTentativas = 0;
    acompanharTela(estado, "fila", agoraMs);
    const recarga = lidarFila(estado, agoraMs);
    if (recarga !== null) return recarga;
    return {
      estado,
      decisao: {
        acao: "nada",
        alvo: null,
        motivo: "aguardando matchmaking (ws em fila)",
        tela: "fila",
        ponto: null,
        esperaMs: 0,
        resultadoRegistrado: null,
      },
    };
  }

  if (estado.bloqueioAteMs > agoraMs) {
    return resultadoBase("aguardando backoff pos-falha de clique", estado.bloqueioAteMs - agoraMs);
  }
  if (estado.fase === "cooldown" && agoraMs < estado.cooldownAteMs) {
    return resultadoBase("cooldown entre partidas", estado.cooldownAteMs - agoraMs);
  }

  // Tela travada (home/lobby/selecao/ready/daily parados demais): recarrega
  // ate MAX_RECARGAS e depois desiste com tela-travada.
  // No Team Duels o lobby fica na mesma tela durante FIND TEAMMATE, espera do
  // teammate e troca de time; quem controla o tempo ali e o timeout proprio.
  if (
    !(cfg.mode === "team" && tela === "lobby") &&
    TELAS_TRAVADAS.has(tela) &&
    estado.telaAtual === tela &&
    estado.telaDesdeMs !== null &&
    agoraMs - estado.telaDesdeMs >= TELA_TRAVADA_MS
  ) {
    if (estado.recargasTentativas < MAX_RECARGAS) {
      estado.recargasTentativas++;
      estado.telaAtual = null;
      estado.telaDesdeMs = null;
      estado.ultimoAlvo = null;
      estado.ultimaAcaoEm = null;
      return decisaoRecarregar(estado, "tela-travada", tela);
    }
    return parar(estado, "tela-travada", agoraMs, tela);
  }

  switch (tela) {
    case "falha-fila": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.fase = "aguardando";
      if (estado.falhaFilaTentativas >= MAX_FALHA_FILA) {
        return parar(estado, "falha-fila", agoraMs, tela);
      }
      for (const alvo of ["retry", "back"] as const) {
        const botao = encontrarBotao(snapshot, alvo);
        if (botao === null) continue;
        if (estado.ultimoAlvo === alvo && estado.ultimaAcaoEm !== null && agoraMs - estado.ultimaAcaoEm < INTERVALO_MESMO_ALVO_MS) {
          return resultadoBase(
            "aguardando para repetir recuperacao de fila",
            INTERVALO_MESMO_ALVO_MS - (agoraMs - estado.ultimaAcaoEm),
          );
        }
        estado.falhaFilaTentativas++;
        const d = decidirClicar(estado, alvo, botao, `recuperar falha de fila (${estado.falhaFilaTentativas}/${MAX_FALHA_FILA})`, agoraMs, 0);
        return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
      }
      if (estado.recargasTentativas < MAX_RECARGAS) {
        estado.recargasTentativas++;
        estado.falhaFilaTentativas++;
        estado.ultimoAlvo = null;
        estado.ultimaAcaoEm = null;
        estado.filaDesdeMs = null;
        estado.telaAtual = null;
        estado.telaDesdeMs = null;
        return decisaoRecarregar(estado, "falha-fila", tela);
      }
      return parar(estado, "falha-fila", agoraMs, tela);
    }
    case "daily": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.fase = "aguardando";
      if (cfg.mode !== "daily") return parar(estado, "modo-nao-suportado", agoraMs, tela);
      if (/\/challenge(\/|$|\?)/i.test(snapshot.rota)) {
        if (dailyResumo(snapshot)) {
          const chave = `daily|${chaveResultado(snapshot)}`;
          if (estado.ultimoResultadoChave !== chave) {
            estado.ultimoResultadoChave = chave;
            estado.partidas++;
            estado.finsMs.push(agoraMs);
            estado.legitPartidaChave = null;
            estado.legitPartidaCedida = false;
          }
          return parar(estado, "daily-concluido", agoraMs, tela);
        }
        const alvo: AlvoBotao | null =
          encontrarBotao(snapshot, "view-results") !== null
            ? "view-results"
            : encontrarBotao(snapshot, "next") !== null
              ? "next"
              : null;
        if (alvo !== null) {
          const botao = encontrarBotao(snapshot, alvo);
          if (botao === null) return resultadoBase(`daily sem botao ${alvo}`);
          const d = decidirClicar(
            estado,
            alvo,
            botao,
            alvo === "view-results" ? "ver resultado do daily" : "proxima rodada do daily",
            agoraMs,
            INTERVALO_MESMO_ALVO_MS,
          );
          return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
        }
        return resultadoBase("daily aguardando rodada");
      }
      const link = encontrarLinkDaily(snapshot);
      if (link !== null) {
        const d = decidirClicar(estado, "play", link, "iniciar daily challenge", agoraMs, INTERVALO_MESMO_ALVO_MS);
        return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
      }
      if (dailyConcluido(snapshot)) {
        return parar(estado, "daily-concluido", agoraMs, tela);
      }
      return resultadoBase("daily sem link de challenge (aguardando carregar)");
    }
    case "ready-check": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.filaDesdeMs = null;
      estado.fase = "aguardando";
      const botao = encontrarBotao(snapshot, "ready");
      if (botao === null) return resultadoBase("ready-check sem botao READY");
      const d = decidirClicar(estado, "ready", botao, "aceitar ready-check", agoraMs, INTERVALO_MESMO_ALVO_MS);
      return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
    }
    case "rejoin": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.fase = "em-partida";
      const botao = encontrarBotao(snapshot, "rejoin");
      if (botao === null) return resultadoBase("tela rejoin sem botao");
      if (estado.rejoinTentativas >= MAX_REJOIN) {
        return parar(estado, "rejoin-falhou", agoraMs, tela);
      }
      const mesmoAlvo = estado.ultimoAlvo === "rejoin" && estado.ultimaAcaoEm !== null;
      if (mesmoAlvo && estado.ultimaAcaoEm !== null && agoraMs - estado.ultimaAcaoEm < INTERVALO_REJOIN_MS) {
        return resultadoBase("aguardando para tentar rejoin novamente", INTERVALO_REJOIN_MS - (agoraMs - estado.ultimaAcaoEm));
      }
      estado.rejoinTentativas++;
      const d = decidirClicar(estado, "rejoin", botao, `rejoin tentativa ${estado.rejoinTentativas}/${MAX_REJOIN}`, agoraMs, 0);
      return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
    }
    case "resultado": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.falhaFilaTentativas = 0;
      estado.filaDesdeMs = null;
      estado.recargasTentativas = 0;
      estado.teamEsperaDesdeMs = null;
      // Depois de desistir do teammate que demorou (ex.: Play again caiu no
      // overlay "Waiting for teammate" sobre o resultado e voltou para o
      // resultado), o GO BACK do resultado sai da party -> selecao de modo ->
      // Team Duels -> FIND TEAMMATE de novo. Nao clicar Play again no mesmo time.
      if (cfg.mode === "team" && estado.teamTroca) {
        const voltar = encontrarBotao(snapshot, "back");
        if (voltar === null) return resultadoBase("resultado sem botao de voltar para trocar de teammate");
        const d = decidirClicar(estado, "back", voltar, "sair do time que demorou", agoraMs, INTERVALO_MESMO_ALVO_MS);
        return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
      }
      estado.teamTroca = false;
      const chave = chaveResultado(snapshot);
      const novoResultado = estado.ultimoResultadoChave !== chave;
      let resultadoRegistrado: ResultadoPartida | null = null;
      if (novoResultado) {
        const resultado = entrada.resultado ?? inferirResultado(snapshot, entrada.gameState ?? null);
        const eraCedida = estado.legitPartidaCedida === true;
        estado.ultimoResultadoChave = chave;
        estado.partidas++;
        estado.finsMs.push(agoraMs);
        if (resultado === "vitoria") {
          estado.vitorias++;
          estado.sequenciaDerrotas = 0;
        } else if (resultado === "derrota") {
          estado.derrotas++;
          estado.sequenciaDerrotas++;
        } else if (resultado === "empate") {
          estado.empates++;
        }
        // Modo legit: a partida cedida fecha o ciclo (zera contadores e soma
        // em legitCedidas); partida normal avanca os dois ciclos, mas so
        // quando o legit esta ativo no Quickplay solo (team/desligado nao mexe).
        estado.legitPartidaChave = null;
        estado.legitPartidaCedida = false;
        if (eraCedida) {
          estado.legitCedidas++;
          estado.legitVitoriasCiclo = 0;
          estado.legitPartidasCiclo = 0;
        } else if (cfg.legit && cfg.mode === "solo") {
          estado.legitPartidasCiclo++;
          if (resultado === "vitoria") estado.legitVitoriasCiclo++;
        }
        resultadoRegistrado = resultado;
        if (cfg.max_loss > 0 && estado.sequenciaDerrotas >= cfg.max_loss) {
          const r = parar(estado, "sequencia-derrotas", agoraMs, tela);
          r.decisao.resultadoRegistrado = resultadoRegistrado;
          return r;
        }
        if (estado.finsMs.length >= cfg.max_hour) {
          const r = parar(estado, "limite-hora", agoraMs, tela);
          r.decisao.resultadoRegistrado = resultadoRegistrado;
          return r;
        }
      }
      if (!cfg.requeue) {
        const r = parar(estado, "requeue-desligado", agoraMs, tela);
        r.decisao.acao = "nada";
        r.estado.fase = "parado";
        r.decisao.resultadoRegistrado = resultadoRegistrado;
        return r;
      }
      const alvo: AlvoBotao = encontrarBotao(snapshot, "play-again") !== null ? "play-again" : "play";
      if (novoResultado) {
        // Cooldown antes de enfileirar de novo; o clique sai no proximo tick.
        // Arma mesmo se o botao ainda nao renderizou (senao o 1o tick sem botao
        // consumiria o resultado e o requeue sairia sem cooldown). Sempre espera
        // ao menos DWELL_RESULTADO_MS (nunca clica PLAY AGAIN no mesmo tick).
        const esperaMs = Math.max(cfg.cooldown_s * 1000, DWELL_RESULTADO_MS);
        estado.fase = "cooldown";
        estado.cooldownAteMs = agoraMs + esperaMs;
        const r = resultadoBase("cooldown pos-partida", esperaMs);
        r.decisao.resultadoRegistrado = resultadoRegistrado;
        r.estado = estado;
        return r;
      }
      const botao = encontrarBotao(snapshot, alvo, contextoModo(cfg.mode));
      if (botao === null) return resultadoBase("resultado sem botao de requeue");
      const d = decidirClicar(estado, alvo, botao, "requeue pos-partida", agoraMs, INTERVALO_REQUEUE_MS);
      estado.fase = d.acao === "clicar" ? "na-fila" : estado.fase;
      return { estado, decisao: { ...d, tela, resultadoRegistrado } };
    }
    case "selecao-modo": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.fase = "aguardando";
      const botao = encontrarBotao(snapshot, "select", contextoModo(cfg.mode));
      if (botao === null) return resultadoBase("selecao de modo sem botao SELECT");
      const d = decidirClicar(estado, "select", botao, `selecionar quickplay ${cfg.mode}`, agoraMs, INTERVALO_MESMO_ALVO_MS);
      return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
    }
    case "liga": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.fase = "aguardando";
      if (cfg.mode !== "competitive") return parar(estado, "modo-nao-suportado", agoraMs, tela);
      const entrar = encontrarBotao(snapshot, "join-division");
      if (entrar !== null) {
        const d = decidirClicar(estado, "join-division", entrar, "entrar na divisao competitive", agoraMs, INTERVALO_MESMO_ALVO_MS);
        return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
      }
      const continuar = encontrarBotao(snapshot, "continue");
      if (continuar !== null) {
        const d = decidirClicar(estado, "continue", continuar, "fechar pos-jogo da liga competitive", agoraMs, INTERVALO_MESMO_ALVO_MS);
        return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
      }
      // Pagina da liga (qualified + Leaderboard + SUBSCRIBE TO PLAY): a conta
      // free concluiu o placement e nao tem mais duelos liberados; para com
      // motivo claro em vez de alternar home <-> liga para sempre.
      return parar(estado, "competitive-liga", agoraMs, tela);
    }
    case "home": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.fase = "aguardando";
      if (cfg.mode === "daily") {
        const botao =
          encontrarBotaoHref(snapshot, "daily", /\/daily-challenges?(\/|$|\?)/i) ?? encontrarBotao(snapshot, "daily");
        if (botao === null) return resultadoBase("home sem card Daily Challenge");
        const d = decidirClicar(estado, "daily", botao, "abrir daily challenge", agoraMs, INTERVALO_MESMO_ALVO_MS);
        return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
      }
      if (cfg.mode === "competitive") {
        const botao =
          encontrarBotaoHref(snapshot, "competitive", /\/multiplayer\/duels?(\/|$|\?)/i) ??
          encontrarBotao(snapshot, "competitive");
        if (botao === null) return resultadoBase("home sem card Competitive");
        const d = decidirClicar(estado, "competitive", botao, "abrir competitive", agoraMs, INTERVALO_MESMO_ALVO_MS);
        return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
      }
      const botao = encontrarBotao(snapshot, "quickplay");
      if (botao === null) return resultadoBase("home sem card Quickplay");
      const d = decidirClicar(estado, "quickplay", botao, "abrir quickplay", agoraMs, INTERVALO_MESMO_ALVO_MS);
      return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
    }
    case "lobby": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.fase = "aguardando";
      estado.ultimoResultadoChave = null;
      // Lobby nao e fila: zera o relogio de timeout de matchmaking (no Team
      // Duels o FIND TEAMMATE chega a marcar emFila no WS antes do PLAY).
      estado.filaDesdeMs = null;
      if (cfg.mode === "team") {
        const aguardandoTeammate = esperaTeammateVisivel(snapshot);
        if (aguardandoTeammate && !estado.teamTroca) {
          // Overlay "Waiting for teammate" (party em formacao depois do PLAY):
          // aguarda o companheiro aceitar; se demorar demais, volta (Go back),
          // sai daquele time (REMOVE) e procura outro.
          if (estado.teamEsperaDesdeMs === null) estado.teamEsperaDesdeMs = agoraMs;
          const esperandoMs = Math.max(0, agoraMs - estado.teamEsperaDesdeMs);
          if (esperandoMs < TEAMMATE_ESPERA_TIMEOUT_MS) {
            return resultadoBase("aguardando companheiro de time", TEAMMATE_ESPERA_TIMEOUT_MS - esperandoMs);
          }
          estado.teamEsperaDesdeMs = null;
          const voltar = encontrarBotao(snapshot, "back");
          if (voltar === null) return resultadoBase("aguardando botao de voltar para trocar de teammate");
          estado.teamTroca = true;
          const d = decidirClicar(estado, "back", voltar, "teammate demorou; voltar e trocar de time", agoraMs, 0);
          return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
        }
        if (aguardandoTeammate && estado.teamTroca) {
          // Overlay ainda visivel depois do Go back: tenta voltar de novo.
          const voltar = encontrarBotao(snapshot, "back");
          if (voltar !== null) {
            const d = decidirClicar(estado, "back", voltar, "saindo da espera do teammate", agoraMs, INTERVALO_MESMO_ALVO_MS);
            return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
          }
          return resultadoBase("aguardando sair da espera do teammate");
        }
        estado.teamEsperaDesdeMs = null;
        if (estado.teamTroca) {
          const remover = encontrarBotao(snapshot, "remove");
          if (remover !== null) {
            const d = decidirClicar(estado, "remove", remover, "sair do time que demorou", agoraMs, INTERVALO_MESMO_ALVO_MS);
            return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
          }
          // Sem REMOVE: teammate ja saiu, volta a procurar outro.
          estado.teamTroca = false;
        }
        // Sem companheiro na party (sem botao REMOVE): clicar FIND TEAMMATE
        // primeiro; o PLAY so entra na fila depois que o companheiro aparece.
        if (encontrarBotao(snapshot, "remove") === null) {
          const procurar = encontrarBotao(snapshot, "find-teammate");
          if (procurar !== null) {
            const d = decidirClicar(
              estado,
              "find-teammate",
              procurar,
              "procurar companheiro de time",
              agoraMs,
              INTERVALO_BUSCAR_TEAMMATE_MS,
            );
            return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
          }
        }
        // PLAY ja clicado e o WS confirma matchmaking: aguardar o inicio da
        // partida. A tela do lobby demora alguns segundos para trocar (ou para
        // mostrar o overlay "Waiting for teammate"); sem isso o PLAY era
        // clicado de novo a cada 1.5 s.
        if (entrada.gameState?.emFila === true && estado.ultimoAlvo === "play") {
          return resultadoBase("aguardando inicio da partida em equipe");
        }
      }
      const botao = encontrarBotao(snapshot, "play", contextoModo(cfg.mode));
      if (botao === null) return resultadoBase("lobby sem botao PLAY");
      const d = decidirClicar(estado, "play", botao, `entrar na fila ${cfg.mode}`, agoraMs, INTERVALO_MESMO_ALVO_MS);
      return { estado, decisao: { ...d, tela, resultadoRegistrado: null } };
    }
    case "fila": {
      estado.telasDesconhecidasSeguidas = 0;
      estado.rejoinTentativas = 0;
      estado.fase = "na-fila";
      estado.falhaFilaTentativas = 0;
      const recarga = lidarFila(estado, agoraMs);
      if (recarga !== null) return recarga;
      return {
        estado,
        decisao: { acao: "nada", alvo: null, motivo: "aguardando matchmaking", tela, ponto: null, esperaMs: 0, resultadoRegistrado: null },
      };
    }
    case "desconhecida":
    default: {
      // Abertura do app: /steam -> "Loading..." -> /steam/home leva alguns
      // segundos; nao abortar antes de ver a primeira tela conhecida.
      if (!estado.viuTelaConhecida) {
        return resultadoBase("tela inicial ainda carregando (aguardando primeira tela conhecida)");
      }
      estado.telasDesconhecidasSeguidas++;
      if (estado.telasDesconhecidasSeguidas >= MAX_TELAS_DESCONHECIDAS) {
        return parar(estado, "tela-desconhecida", agoraMs, "desconhecida");
      }
      return resultadoBase(
        `tela desconhecida (${estado.telasDesconhecidasSeguidas}/${MAX_TELAS_DESCONHECIDAS})`,
      );
    }
  }
}

/** Pausa (F7): guarda a fase atual e impede qualquer acao enquanto pausado. */
export function pausarAutoplay(estado: EstadoAutoplay): EstadoAutoplay {
  const novo = copiarEstado(estado);
  if (novo.fase !== "abortado" && novo.fase !== "parado") novo.fase = "pausado";
  novo.pausado = true;
  return novo;
}

/** Retoma apos pausa; zera cooldown para reagir na hora. Abortado nao retoma. */
export function retomarAutoplay(estado: EstadoAutoplay): EstadoAutoplay {
  const novo = copiarEstado(estado);
  if (novo.fase === "abortado") return novo;
  novo.pausado = false;
  novo.fase = "aguardando";
  novo.cooldownAteMs = 0;
  novo.ultimoAlvo = null;
  novo.ultimaAcaoEm = null;
  return novo;
}

/**
 * Resumo do autoplay para o Core/painel/logs. Com `config`, `legitCedendo`
 * tambem projeta a proxima partida (importante porque o Core pode agendar o
 * auto-pin antes do primeiro tick de pano da partida nova).
 */
export function resumoAutoplay(
  estado: EstadoAutoplay,
  configBruta?: Partial<ConfigAutoplay> | null,
): Record<string, unknown> {
  const cfg = configBruta === undefined ? null : normalizarConfigAutoplay(configBruta);
  const legitCedendo =
    estado.legitPartidaChave !== null
      ? estado.legitPartidaCedida === true
      : cfg !== null
        ? deveCederPartida(cfg, estado)
        : estado.legitPartidaCedida === true;
  return {
    fase: estado.fase,
    pausado: estado.pausado,
    partidas: estado.partidas,
    vitorias: estado.vitorias,
    derrotas: estado.derrotas,
    empates: estado.empates,
    sequenciaDerrotas: estado.sequenciaDerrotas,
    partidasUltimaHora: estado.finsMs.length,
    motivoParada: estado.motivoParada,
    cooldownAteMs: estado.cooldownAteMs,
    telasDesconhecidasSeguidas: estado.telasDesconhecidasSeguidas,
    rejoinTentativas: estado.rejoinTentativas,
    ultimoAlvo: estado.ultimoAlvo,
    cliques: estado.cliques,
    tentativasFalha: estado.tentativasFalha,
    bloqueioAteMs: estado.bloqueioAteMs,
    legitVitoriasCiclo: estado.legitVitoriasCiclo,
    legitPartidasCiclo: estado.legitPartidasCiclo,
    legitCedidas: estado.legitCedidas,
    legitCedendo,
    falhaFilaTentativas: estado.falhaFilaTentativas,
    filaDesdeMs: estado.filaDesdeMs,
    telaAtual: estado.telaAtual,
    telaDesdeMs: estado.telaDesdeMs,
    recargasTentativas: estado.recargasTentativas,
    teamEsperaDesdeMs: estado.teamEsperaDesdeMs,
    teamTroca: estado.teamTroca,
  };
}

/**
 * Registra falha no clique de uma acao do autoplay: desfaz o rate-limit e o
 * contador de cliques daquela tentativa, arma backoff exponencial (400 ms,
 * 800, 1600, 3200 -> teto 3 s) e devolve o estado novo.
 */
export function registrarFalhaClique(
  estadoAtual: EstadoAutoplay,
  agoraMs: number,
  _motivo?: string | null,
): EstadoAutoplay {
  const agora = Number.isFinite(agoraMs) ? agoraMs : Date.now();
  const novo = copiarEstado(estadoAtual);
  novo.cliques = Math.max(0, novo.cliques - 1);
  novo.ultimoAlvo = null;
  novo.ultimaAcaoEm = null;
  if (novo.fase === "na-fila") novo.fase = "aguardando";
  novo.tentativasFalha = Math.min(10, Math.max(0, novo.tentativasFalha) + 1);
  const espera = Math.min(BACKOFF_CLIQUE_MAX_MS, BACKOFF_CLIQUE_BASE_MS * 2 ** (novo.tentativasFalha - 1));
  novo.bloqueioAteMs = agora + espera;
  return novo;
}

/** Registra sucesso de clique: zera falhas e libera o backoff. */
export function registrarSucessoClique(estadoAtual: EstadoAutoplay): EstadoAutoplay {
  if (estadoAtual.tentativasFalha === 0 && estadoAtual.bloqueioAteMs === 0) return copiarEstado(estadoAtual);
  const novo = copiarEstado(estadoAtual);
  novo.tentativasFalha = 0;
  novo.bloqueioAteMs = 0;
  return novo;
}

export interface EstadoAutoplayPersistido {
  versao: number;
  salvoEmMs: number;
  estado: EstadoAutoplay;
}

/** Serializa o estado do autoplay para retomar apos reinicio do host. */
export function serializarEstadoAutoplay(estado: EstadoAutoplay, agoraMs: number = Date.now()): EstadoAutoplayPersistido {
  const agora = Number.isFinite(agoraMs) ? agoraMs : Date.now();
  const copia = copiarEstado(estado);
  copia.finsMs = copia.finsMs.filter((ms) => Number.isFinite(ms) && agora - ms < 3_600_000);
  return { versao: AUTOPLAY_ESTADO_VERSAO, salvoEmMs: agora, estado: copia };
}

function inteiroNaoNegativo(v: unknown, padrao = 0): number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.trunc(v) : padrao;
}

/**
 * Restaura o estado persistido com guardas:
 * - campos numericos sanitizados; `finsMs` so os ultimos 60 min;
 * - estado transitorio zerado (pausa, cooldown,backoff, bloqueios, ultimoAlvo);
 * - `fase` sempre recomeca em "aguardando"/"parado" (nunca "em-partida" ou "abortado");
 * - `motivoParada` limpo para o host decidir de novo (limites continuam valendo
 *   pelos contadores preservados: `finsMs` e `sequenciaDerrotas`);
 * - `ultimoResultadoChave` so e preservado se salvo ha < 15 min (guarda contra
 *   chave obsoleta; se a tela de resultado antiga ainda estiver aberta, evita
 *   contar a mesma partida duas vezes).
 * Entrada invalida devolve `estadoAutoplayInicial()`.
 */
export function restaurarEstadoAutoplay(
  bruto: unknown,
  agoraMs: number = Date.now(),
  opcoes: { preservarResultadoChave?: boolean } = {},
): EstadoAutoplay {
  const base = estadoAutoplayInicial();
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return base;
  const agora = Number.isFinite(agoraMs) ? agoraMs : Date.now();
  const wrapper = bruto as Record<string, unknown>;
  const ehWrapper =
    typeof wrapper.versao === "number" &&
    wrapper.estado !== null &&
    typeof wrapper.estado === "object" &&
    !Array.isArray(wrapper.estado);
  const e = (ehWrapper ? wrapper.estado : bruto) as Record<string, unknown>;
  if (e === null || typeof e !== "object" || Array.isArray(e)) return base;
  const salvoEmMs = ehWrapper ? inteiroNaoNegativo(wrapper.salvoEmMs, 0) : 0;
  const idadeMs = salvoEmMs > 0 ? Math.max(0, agora - salvoEmMs) : Number.POSITIVE_INFINITY;
  const finsBrutos = Array.isArray(e.finsMs) ? e.finsMs : [];
  const finsMs = finsBrutos
    .filter((ms): ms is number => typeof ms === "number" && Number.isFinite(ms))
    .filter((ms) => agora - ms < 3_600_000 && agora - ms > -60_000)
    .slice(-120);
  let ultimoResultadoChave: string | null = null;
  if (
    opcoes.preservarResultadoChave !== false &&
    typeof e.ultimoResultadoChave === "string" &&
    e.ultimoResultadoChave !== "" &&
    idadeMs <= VALIDADE_CHAVE_RESULTADO_MS
  ) {
    ultimoResultadoChave = e.ultimoResultadoChave.slice(0, 400);
  }
  const pausado = e.pausado === true;
  const faseBruta = typeof e.fase === "string" && e.fase !== "" ? e.fase : "parado";
  const fase: FaseAutoplay = pausado
    ? "pausado"
    : faseBruta === "parado"
      ? "parado"
      : "aguardando";
  return {
    fase,
    pausado,
    partidas: inteiroNaoNegativo(e.partidas),
    vitorias: inteiroNaoNegativo(e.vitorias),
    derrotas: inteiroNaoNegativo(e.derrotas),
    empates: inteiroNaoNegativo(e.empates),
    sequenciaDerrotas: inteiroNaoNegativo(e.sequenciaDerrotas),
    finsMs,
    motivoParada: null,
    cooldownAteMs: 0,
    telasDesconhecidasSeguidas: 0,
    viuTelaConhecida: e.viuTelaConhecida === true,
    rejoinTentativas: 0,
    ultimoAlvo: null,
    ultimaAcaoEm: null,
    ultimoResultadoChave,
    cliques: inteiroNaoNegativo(e.cliques),
    tentativasFalha: 0,
    bloqueioAteMs: 0,
    legitVitoriasCiclo: inteiroNaoNegativo(e.legitVitoriasCiclo),
    legitPartidasCiclo: inteiroNaoNegativo(e.legitPartidasCiclo),
    legitCedidas: inteiroNaoNegativo(e.legitCedidas),
    // Decisao de partida e transitoria: o primeiro pano recalcula pelo ciclo.
    legitPartidaCedida: false,
    legitPartidaChave: null,
    falhaFilaTentativas: 0,
    filaDesdeMs: null,
    telaAtual: null,
    telaDesdeMs: null,
    recargasTentativas: 0,
    teamEsperaDesdeMs: null,
    teamTroca: false,
  };
}
