import assert from "node:assert/strict";
import { test } from "node:test";
import {
  avaliarTeamDuelsV2,
  clonarGameStateV2,
  extrairGameStateV2,
  mesclarGameStateV2,
  resumoGameStateV2,
  type GameStateV2,
} from "../src/core/gamestate.js";
import {
  classificarTela,
  compactarTituloEspacado,
  dailyConcluido,
  dailyResumo,
  detectarResultado,
  encontrarBotao,
  encontrarBotaoHref,
  encontrarLinkDaily,
  lerTimerRodadaDom,
  normalizarSnapshotTela,
  rotaDeHref,
  snapshotVazio,
  telaLigaCompetitive,
  type BotaoDom,
  type DocumentoTimerLike,
  type SnapshotTelaDom,
} from "../src/core/tela.js";
import { SondaModo } from "../src/core/mode-probe.js";
import { gerarIdHost } from "../src/core/ui.js";
import {
  RANGES_HUMANO_SCORE,
  criarPersonalidadeSessao,
  dentroJanelaHorario,
  distanciaParaPontuacao,
  janelaRangeHumano,
  perfilErroDoModo,
  regrasSessaoDeConfig,
  sortearOffsetRangeM,
  sortearPontuacaoRange,
  normalizarScoreHumano,
  CEDIDO_OFFSET_MAX_M,
  CEDIDO_OFFSET_MIN_M,
  DURACAO_POS_PALPITE_PADRAO_S,
  MARGEM_SEGURANCA_TIMER_S,
  PERFIS_HUMANIZADORES,
  RESERVA_EXECUTOR_FINAL_MS,
  SessaoHumanizada,
  interpretarTextoTimer,
  limitarPausaPrazo,
  nivelPorPrazo,
  perfilClickHumano,
  planejarAcoesPano,
  planejarOrcamentoTempo,
  planejarPalpiteHumano,
  podeAcaoOpcional,
  pontuacaoPlausivel,
  resolverPerfilHumano,
  sortearAtrasoHumanoMs,
  sortearOffsetM,
  sortearPontoCedido,
  sortearPontoHumano,
  sortearPressMs,
  sortearPressUrgenciaMs,
  trajetoriaBezier,
  trajetoriaBezierRapida,
} from "../src/core/humanizer.js";
import {
  AUTOPLAY_PADRAO,
  DWELL_RESULTADO_MS,
  FILA_TIMEOUT_MS,
  MAX_FALHA_FILA,
  MAX_RECARGAS,
  TEAMMATE_ESPERA_TIMEOUT_MS,
  TELA_TRAVADA_MS,
  decidirAutoplay,
  deveCederPartida,
  estadoAutoplayInicial,
  inferirResultado,
  normalizarConfigAutoplay,
  pausarAutoplay,
  registrarFalhaClique,
  registrarSucessoClique,
  resumoAutoplay,
  restaurarEstadoAutoplay,
  retomarAutoplay,
  serializarEstadoAutoplay,
  type ConfigAutoplay,
  type EstadoAutoplay,
} from "../src/core/autoplay.js";
import { haversineM } from "../src/core/nucleo.js";

const T0 = new Date("2026-12-17T12:00:00.000Z");
const PANO = "8gzc_5BP-ACBDvCSGoGFkw";
const HEX44 = Buffer.from(PANO, "latin1").toString("hex").toUpperCase();

function rngSeq(...valores: number[]): () => number {
  let i = 0;
  return () => {
    const v = valores[Math.min(i, valores.length - 1)] ?? 0;
    i++;
    return v;
  };
}

function rngConst(v: number): () => number {
  return () => v;
}

// ---------------------------------------------------------------------------
// GameState v2
// ---------------------------------------------------------------------------

interface TimeFrame {
  name: string;
  health?: number;
  mult?: number;
  players?: number;
}

interface RodadaFrame {
  roundNumber: number;
  panoId?: string;
  lat?: number;
  lng?: number;
  isHealingRound?: boolean;
  multiplier?: number;
  damageMultiplier?: number;
}

function frameDuelo(opc: {
  code?: string;
  gameId?: string;
  times?: TimeFrame[];
  rounds?: RodadaFrame[];
  movement?: { forbidMoving?: boolean; forbidZooming?: boolean; forbidRotating?: boolean };
  isTeamDuels?: boolean;
  disableHealing?: boolean;
  healingRounds?: number[];
  maxNumberOfRounds?: number;
  roundTime?: number;
  competitiveGameMode?: string;
  isRated?: boolean;
  currentRoundNumber?: number;
  status?: string;
  result?: unknown;
}): Record<string, unknown> {
  const times = (opc.times ?? [
    { name: "blue", health: 6000, mult: 1, players: 1 },
    { name: "red", health: 6000, mult: 1, players: 1 },
  ]).map((t, idx) => ({
    id: `time-${idx}`,
    name: t.name,
    health: t.health ?? 6000,
    currentMultiplier: t.mult ?? 1,
    players: Array.from({ length: t.players ?? 1 }, (_, p) => ({
      playerId: `p-${idx}-${p}`,
      guesses: [],
      countryCode: "br",
      helpRequested: false,
      isSteam: true,
    })),
    roundResults: [],
  }));
  const rounds = (opc.rounds ?? [{ roundNumber: 1, multiplier: 1, damageMultiplier: 1 }]).map((r) => ({
    roundNumber: r.roundNumber,
    panorama: {
      panoId: r.panoId ?? HEX44,
      lat: r.lat ?? 37.826655,
      lng: r.lng ?? -122.42289,
      countryCode: "",
    },
    isHealingRound: r.isHealingRound === true,
    multiplier: r.multiplier ?? 1,
    damageMultiplier: r.damageMultiplier ?? 1,
    startTime: null,
  }));
  const gameId = opc.gameId ?? "g-solo";
  return {
    code: opc.code ?? "DuelStarted",
    gameId,
    duel: {
      state: {
        gameId,
        teams: times,
        rounds,
        currentRoundNumber: opc.currentRoundNumber ?? 1,
        status: opc.status ?? "Created",
        result: opc.result ?? null,
        options: {
          initialHealth: 6000,
          roundTime: opc.roundTime ?? 15,
          maxNumberOfRounds: opc.maxNumberOfRounds ?? 0,
          healingRounds: opc.healingRounds ?? [5],
          movementOptions: {
            forbidMoving: opc.movement?.forbidMoving ?? false,
            forbidZooming: opc.movement?.forbidZooming ?? false,
            forbidRotating: opc.movement?.forbidRotating ?? false,
            speedLimit: false,
          },
          mapSlug: "mapa-teste",
          map: { name: "Mapa Teste", slug: "mapa-teste" },
          disableHealing: opc.disableHealing ?? true,
          isTeamDuels: opc.isTeamDuels === true,
          competitiveGameMode: opc.competitiveGameMode ?? "StandardDuels",
          isRated: opc.isRated,
          roundsWithoutDamageMultiplier: 1,
        },
      },
    },
  };
}

test("GameState v2: DuelStarted solo, movimento, resumo e opcoes", () => {
  const gs = extrairGameStateV2(frameDuelo({}), T0);
  assert.ok(gs !== null);
  assert.equal(gs.versao, 2);
  assert.equal(gs.codigo, "DuelStarted");
  assert.equal(gs.gameId, "g-solo");
  assert.equal(gs.modo, "solo-duel");
  assert.equal(gs.movimento, "move");
  assert.equal(gs.status, "Created");
  assert.equal(gs.times.length, 2);
  assert.equal(gs.times[0]?.name, "blue");
  assert.equal(gs.times[0]?.health, 6000);
  assert.equal(gs.times[0]?.players.length, 1);
  assert.equal(gs.rodadas.length, 1);
  assert.equal(gs.rodadaAtual, 1);
  assert.equal(gs.totalRodadas, 1);
  assert.equal(gs.rodada?.panoId, PANO);
  assert.equal(gs.rodada?.lat, 37.826655);
  assert.equal(gs.multiplicadorAtual, 1);
  assert.equal(gs.opcoes.isTeamDuels, false);
  assert.equal(gs.opcoes.disableHealing, true);
  assert.deepEqual(gs.opcoes.healingRounds, [5]);
  assert.equal(gs.opcoes.competitiveGameMode, "StandardDuels");
  assert.equal(gs.opcoes.mapName, "Mapa Teste");
  assert.equal(gs.epochMs, T0.getTime());
  assert.equal(gs.atualizadoEm, T0.toISOString());

  const nmpz = extrairGameStateV2(
    frameDuelo({ movement: { forbidMoving: true, forbidZooming: true, forbidRotating: true } }),
    T0,
  );
  assert.equal(nmpz?.movimento, "nmpz");
  const nm = extrairGameStateV2(
    frameDuelo({ movement: { forbidMoving: true, forbidZooming: false, forbidRotating: false } }),
    T0,
  );
  assert.equal(nm?.movimento, "nomove");

  const resumo = resumoGameStateV2(gs);
  assert.equal(resumo.modo, "solo-duel");
  assert.equal(resumo.multiplicador, 1);
  assert.equal(resumo.times.length, 2);
  assert.deepEqual(resumo.times[0], { nome: "blue", vida: 6000, multiplicador: 1, jogadores: 1 });
  assert.equal(resumo.semCura, true);
  assert.equal(resumo.duracaoRodadaS, 15);
  assert.equal(resumo.competitivo, "StandardDuels");
  assert.equal(resumo.ranqueado, null);
  const ranqueado = extrairGameStateV2(
    frameDuelo({ isRated: true, competitiveGameMode: "StandardDuels" }),
    T0,
  );
  assert.ok(ranqueado !== null);
  assert.equal(ranqueado.opcoes.isRated, true);
  assert.equal(resumoGameStateV2(ranqueado).ranqueado, true);
  const quickplay = extrairGameStateV2(frameDuelo({ isRated: false }), T0);
  assert.ok(quickplay !== null);
  assert.equal(resumoGameStateV2(quickplay).ranqueado, false);

  assert.equal(extrairGameStateV2({ code: "HeartBeat", t: 1 }, T0), null);
  assert.equal(extrairGameStateV2("nao e json", T0), null);
});

test("GameState v2: matchmaking, merge incremental, reset por gameId e clone", () => {
  const solo = extrairGameStateV2(frameDuelo({ gameId: "g1" }), T0);
  assert.ok(solo !== null);

  const joined = extrairGameStateV2(
    { code: "MatchmakingJoined", topic: "matchmaking:x", payload: JSON.stringify({ gameModes: ["StandardDuels"] }) },
    T0,
  );
  assert.ok(joined !== null);
  assert.equal(joined.modo, "matchmaking");
  assert.equal(joined.emFila, true);
  const aposFila = mesclarGameStateV2(solo, joined);
  assert.equal(aposFila.emFila, true);
  assert.equal(aposFila.modo, "matchmaking");
  assert.equal(aposFila.times.length, 0);
  assert.equal(aposFila.rodadas.length, 0);
  assert.equal(aposFila.rodada, null);

  const matched = extrairGameStateV2(
    { code: "MatchmakingMatched", payload: JSON.stringify({ gameId: "g2", gameServerNodeId: "node" }) },
    T0,
  );
  assert.equal(matched?.emFila, false);
  assert.equal(matched?.gameId, "g2");
  assert.equal(matched?.modo, "matchmaking");

  const rodada4 = extrairGameStateV2(
    frameDuelo({
      code: "DuelNewRound",
      gameId: "g1",
      currentRoundNumber: 4,
      times: [
        { name: "blue", mult: 2, players: 1 },
        { name: "red", mult: 2, players: 1 },
      ],
      rounds: [{ roundNumber: 4, panoId: HEX44, multiplier: 2, damageMultiplier: 2 }],
    }),
    new Date(T0.getTime() + 5000),
  );
  assert.ok(rodada4 !== null);
  const merged = mesclarGameStateV2(solo, rodada4);
  assert.equal(merged.gameId, "g1");
  assert.equal(merged.codigo, "DuelNewRound");
  assert.equal(merged.rodadaAtual, 4);
  assert.equal(merged.multiplicadorAtual, 2);
  assert.equal(merged.rodada?.multiplier, 2);
  assert.equal(merged.times.length, 2, "times preservados do estado anterior");
  assert.equal(merged.opcoes.healingRounds[0], 5, "opcoes preservadas");

  const outroJogo = extrairGameStateV2(
    frameDuelo({ gameId: "g-outro", times: [{ name: "blue", players: 2 }, { name: "red", players: 2 }], isTeamDuels: true }),
    T0,
  );
  assert.ok(outroJogo !== null);
  const reset = mesclarGameStateV2(merged, outroJogo);
  assert.equal(reset.gameId, "g-outro");
  assert.equal(reset.modo, "team-duel");
  assert.equal(reset.rodadas.length, 1);

  const clone = clonarGameStateV2(merged);
  clone.times[0]!.players[0]!.countryCode = "xx";
  clone.rodadas[0]!.lat = -90;
  clone.opcoes.healingRounds.push(99);
  assert.equal(merged.times[0]?.players[0]?.countryCode, "BR");
  assert.notEqual(merged.rodadas[0]?.lat, -90);
  assert.deepEqual(merged.opcoes.healingRounds, [5]);
});

test("Team Duels 2v2: criterios completos, multiplicador divergente, cura e solo", () => {
  const teamValido = extrairGameStateV2(
    frameDuelo({
      gameId: "g-team",
      isTeamDuels: true,
      disableHealing: true,
      healingRounds: [],
      maxNumberOfRounds: 8,
      times: [
        { name: "blue", health: 6000, mult: 1.5, players: 2 },
        { name: "red", health: 6000, mult: 1.5, players: 2 },
      ],
      rounds: [
        { roundNumber: 1, multiplier: 1, damageMultiplier: 1 },
        { roundNumber: 2, multiplier: 1.5, damageMultiplier: 1.5 },
        { roundNumber: 4, multiplier: 2, damageMultiplier: 2 },
      ],
      currentRoundNumber: 4,
    }),
    T0,
  );
  assert.ok(teamValido !== null);
  assert.equal(teamValido.modo, "team-duel");
  assert.equal(teamValido.totalRodadas, 8);
  assert.equal(teamValido.movimento, "move");
  const av = avaliarTeamDuelsV2(teamValido);
  assert.equal(av.aplicavel, true);
  assert.equal(av.valido, true, JSON.stringify(av.criterios.filter((c) => !c.ok)));
  assert.equal(av.totalTimes, 2);
  assert.deepEqual(av.jogadoresPorTime, [2, 2]);
  assert.deepEqual(av.vidas, [6000, 6000]);
  assert.equal(av.multiplicadorAtual, 1.5);
  assert.equal(av.rodadaMultiplicador2x, 4);
  assert.equal(av.criterios.every((c) => c.ok), true);

  const divergente = extrairGameStateV2(
    frameDuelo({
      gameId: "g-team",
      isTeamDuels: true,
      times: [
        { name: "blue", health: 5000, mult: 1.5, players: 2 },
        { name: "red", health: 6000, mult: 1.0, players: 2 },
      ],
    }),
    T0,
  );
  assert.ok(divergente !== null);
  const avDiv = avaliarTeamDuelsV2(divergente);
  assert.equal(avDiv.valido, false);
  assert.equal(avDiv.criterios.find((c) => c.id === "multiplicador_por_time")?.ok, false);
  assert.equal(avDiv.criterios.find((c) => c.id === "vida_por_time")?.ok, true);
  assert.equal(avDiv.criterios.find((c) => c.id === "dois_jogadores_por_time")?.ok, true);

  const comCura = extrairGameStateV2(
    frameDuelo({
      gameId: "g-team",
      isTeamDuels: true,
      disableHealing: false,
      healingRounds: [5],
      times: [
        { name: "blue", mult: 1, players: 2 },
        { name: "red", mult: 1, players: 2 },
      ],
      rounds: [{ roundNumber: 5, isHealingRound: true, multiplier: 2, damageMultiplier: 2 }],
    }),
    T0,
  );
  assert.ok(comCura !== null);
  const avCura = avaliarTeamDuelsV2(comCura);
  assert.equal(avCura.valido, false);
  assert.equal(avCura.criterios.find((c) => c.id === "sem_cura")?.ok, false);

  const solo = extrairGameStateV2(frameDuelo({}), T0);
  assert.ok(solo !== null);
  const avSolo = avaliarTeamDuelsV2(solo);
  assert.equal(avSolo.aplicavel, true);
  assert.equal(avSolo.valido, false);
  assert.equal(avSolo.criterios.find((c) => c.id === "dois_jogadores_por_time")?.ok, false);
});

// ---------------------------------------------------------------------------
// Tela (snapshot DOM + classificacao)
// ---------------------------------------------------------------------------

function botaoTela(
  texto: string,
  x: number,
  y: number,
  extra: Partial<BotaoDom> = {},
): BotaoDom {
  return {
    texto,
    x,
    y,
    largura: 100,
    altura: 40,
    desabilitado: false,
    testid: null,
    contexto: "",
    ...extra,
  };
}

function snapTela(over: Partial<SnapshotTelaDom> = {}): SnapshotTelaDom {
  return {
    ok: true,
    href: "https://www.geoguessr.com/steam/quickplay/duels",
    rota: "/steam/quickplay/duels",
    titulo: "GeoGuessr",
    texto: "",
    botoes: [],
    guessPresente: false,
    miniMapaPresente: false,
    corePresente: true,
    overlayPresente: true,
    viewport: { width: 1280, height: 720 },
    agoraMs: 1000,
    timerRodada: null,
    ...over,
  };
}

test("tela: rotaDeHref e normalizarSnapshotTela", () => {
  assert.equal(rotaDeHref("https://www.geoguessr.com/steam/quickplay/duels?x=1#y"), "/steam/quickplay/duels");
  assert.equal(rotaDeHref("/steam/quickplay/duels"), "/steam/quickplay/duels");
  assert.equal(rotaDeHref("about:blank"), "/");
  assert.equal(rotaDeHref(""), "/");
  assert.equal(rotaDeHref("   "), "/");

  const normalizado = normalizarSnapshotTela({
    ok: true,
    href: "https://www.geoguessr.com/steam/quickplay/duels",
    titulo: "  Geo   Guessr  ",
    texto: "  FINDING   A MATCH  ",
    botoes: [
      { texto: "  PLA Y ", x: 10, y: 20, largura: -5, altura: 30, desabilitado: true, contexto: " time  one " },
      { texto: "READY", x: "ruim", y: 20 },
      { texto: "", x: 1, y: 2 },
      "lixo",
    ],
    viewport: { width: 1280, height: 720 },
    agoraMs: 1234,
    guessPresente: false,
  });
  assert.ok(normalizado !== null);
  assert.equal(normalizado.rota, "/steam/quickplay/duels");
  assert.equal(normalizado.titulo, "Geo Guessr");
  assert.equal(normalizado.texto, "FINDING A MATCH");
  assert.equal(normalizado.botoes.length, 1);
  assert.equal(normalizado.botoes[0]?.texto, "PLA Y");
  assert.equal(normalizado.botoes[0]?.largura, 0);
  assert.equal(normalizado.botoes[0]?.desabilitado, true);
  assert.equal(normalizado.botoes[0]?.contexto, "time one");
  assert.equal(normalizado.agoraMs, 1234);
  assert.equal(normalizarSnapshotTela(null), null);
  assert.equal(normalizarSnapshotTela([]), null);
  const vazio = normalizarSnapshotTela({});
  assert.equal(vazio?.ok, false);
  assert.equal(vazio?.viewport, null);
  assert.equal(vazio?.agoraMs, null);
});

test("tela: lerTimerRodadaDom le mm:ss visivel e tolera ausencia/erro", () => {
  const el = (texto: string, rect = { width: 120, height: 48 }) => ({
    innerText: texto,
    textContent: texto,
    getBoundingClientRect: () => rect,
  });
  const doc = (
    els: unknown[],
    estilos: Record<string, { display?: string; visibility?: string; opacity?: string }> = {},
  ): DocumentoTimerLike =>
    ({
      querySelectorAll: (sel: string) => (sel === '[class*="_timer_"]' ? els : []),
      defaultView: {
        getComputedStyle: (e: unknown) =>
          estilos[String((e as { innerText?: string }).innerText ?? "")] ?? {
            display: "block",
            visibility: "visible",
            opacity: "1",
          },
      },
    }) as DocumentoTimerLike;

  assert.equal(lerTimerRodadaDom(null), null);
  assert.equal(lerTimerRodadaDom(undefined), null);
  assert.equal(lerTimerRodadaDom({} as DocumentoTimerLike), null);
  assert.equal(lerTimerRodadaDom(doc([])), null);
  assert.deepEqual(lerTimerRodadaDom(doc([el("00:15")])) , { texto: "00:15", restanteS: 15 });
  assert.deepEqual(lerTimerRodadaDom(doc([el("00:15", { width: 0, height: 0 }), el(" 00:09 ")])), {
    texto: "00:09",
    restanteS: 9,
  });
  assert.equal(lerTimerRodadaDom(doc([el("00:12")], { "00:12": { display: "none" } })), null);
  assert.equal(lerTimerRodadaDom(doc([el("00:11")], { "00:11": { visibility: "hidden" } })), null);
  assert.equal(lerTimerRodadaDom(doc([el("00:10")], { "00:10": { opacity: "0" } })), null);
  assert.deepEqual(
    lerTimerRodadaDom(doc([el("lixo"), el("00:08")], { lixo: { visibility: "hidden" } })),
    { texto: "00:08", restanteS: 8 },
  );
  assert.equal(
    lerTimerRodadaDom({
      querySelectorAll: () => {
        throw new Error("sem DOM");
      },
    } as unknown as DocumentoTimerLike),
    null,
  );

  const snap = normalizarSnapshotTela({
    ok: true,
    href: "https://www.geoguessr.com/steam/quickplay/duels",
    timerRodada: { texto: " 00:07 ", restanteS: 999 },
    botoes: [],
  });
  assert.ok(snap !== null);
  assert.deepEqual(snap!.timerRodada, { texto: "00:07", restanteS: 7 });
  assert.equal(snapshotVazio().timerRodada, null);
  const semTimer = normalizarSnapshotTela({ ok: true, timerRodada: { texto: "14s", restanteS: 14 } });
  assert.equal(semTimer!.timerRodada, null);
  const ausente = normalizarSnapshotTela({ ok: true });
  assert.equal(ausente!.timerRodada, null);
});

test("tela: classificarTela, encontrarBotao com contexto e detectarResultado", () => {
  const lobby = snapTela({
    botoes: [
      botaoTela("PLAY", 500, 100, { contexto: "TEAM DUELS 2v2" }),
      botaoTela("PLAY", 100, 100, { contexto: "SOLO DUELS" }),
    ],
  });
  assert.equal(classificarTela(lobby), "lobby");
  const solo = encontrarBotao(lobby, "play", /SOLO/i);
  assert.equal(solo?.x, 100);
  const team = encontrarBotao(lobby, "play", /TEAM/i);
  assert.equal(team?.x, 500);
  assert.equal(encontrarBotao(lobby, "play"), lobby.botoes[0]);
  const comDesabilitado = snapTela({
    botoes: [
      botaoTela("PLAY", 10, 10, { desabilitado: true }),
      botaoTela("PLAY", 20, 20),
    ],
  });
  assert.equal(encontrarBotao(comDesabilitado, "play")?.x, 20);

  assert.equal(classificarTela(snapTela({ guessPresente: true })), "pano");
  assert.equal(classificarTela(snapTela({ miniMapaPresente: true })), "pano");
  assert.equal(
    classificarTela(snapTela({ guessPresente: true, botoes: [botaoTela("REJOIN", 1, 1)] })),
    "pano",
    "partida em andamento vence o REJOIN do lobby montado por baixo (Team Duels ao vivo)",
  );
  assert.equal(
    classificarTela(snapTela({ rota: "/steam/quickplay/duels", botoes: [botaoTela("REJOIN", 1, 1)] })),
    "rejoin",
  );
  assert.equal(
    classificarTela(snapTela({ botoes: [botaoTela("PLAY AGAIN", 10, 10)], texto: "VICTORY" })),
    "resultado",
  );
  assert.equal(classificarTela(snapTela({ texto: "YOU WON 5000" })), "resultado");
  assert.equal(classificarTela(snapTela({ botoes: [botaoTela("ACCEPT MATCH", 10, 10)] })), "ready-check");
  assert.equal(classificarTela(snapTela({ texto: "FINDING A MATCH..." })), "fila");
  assert.equal(
    classificarTela(snapTela({ rota: "/steam/quickplay/duels", botoes: [botaoTela("CANCEL", 1, 1)] })),
    "fila",
  );
  assert.equal(classificarTela(snapTela({ texto: "carregando" })), "desconhecida");
  assert.equal(classificarTela({ ...snapTela(), ok: false, guessPresente: true }), "desconhecida");

  assert.equal(detectarResultado(snapTela({ texto: "VICTORY" })), "vitoria");
  assert.equal(detectarResultado(snapTela({ texto: "DEFEAT" })), "derrota");
  assert.equal(detectarResultado(snapTela({ texto: "DRAW" })), "empate");
  assert.equal(detectarResultado(snapTela({ texto: "VICTORY DEFEAT" })), null);
  assert.equal(detectarResultado(snapTela({ texto: "PLACAR 3000" })), null);
});

test("tela: resultado real do GeoGuessr (letras espacadas e botoes-icone com rotulo)", () => {
  assert.equal(
    compactarTituloEspacado("V I C T O R Y ! + 6 Rating Breakdown"),
    "VICTORY ! + 6 Rating Breakdown",
  );
  assert.equal(compactarTituloEspacado("58% Win ratio 12% Guessed first"), "58% Win ratio 12% Guessed first");
  const resultadoReal = snapTela({
    rota: "/steam/quickplay/duels",
    texto:
      "GeoGuessr Singleplayer V I C T O R Y ! + 6 Rating Breakdown Replay Report Player Play again 58% Win ratio 17% Guessed first",
    botoes: [
      botaoTela("Quickplay", 0, 733),
      botaoTela("Breakdown", 1053, 700),
      botaoTela("Play again", 1326, 756, { largura: 67, altura: 17 }),
    ],
  });
  assert.equal(detectarResultado(resultadoReal), "vitoria");
  assert.equal(classificarTela(resultadoReal), "resultado");
  assert.equal(classificarTela(snapTela({ texto: "D E F E A T ! + 2 Rating Breakdown", botoes: [] })), "resultado");
  assert.equal(detectarResultado(snapTela({ texto: "D E F E A T ! + 2 Rating Breakdown" })), "derrota");
  assert.equal(detectarResultado(snapTela({ texto: "D R A W ! Rating Breakdown" })), "empate");
  assert.equal(detectarResultado(snapTela({ texto: "58% Win ratio 12% Guessed first" })), null);
  assert.equal(detectarResultado(snapTela({ texto: "Player Report Replay" })), null);
});

test("tela: overlay de matchmaking sobre resultado antigo classifica fila", () => {
  const filaOverlay = snapTela({
    rota: "/steam/quickplay/duels",
    texto:
      "GeoGuessr Singleplayer V I C T O R Y ! + 5 Rating Breakdown Replay Report Player Play again QUICKPLAY DUELS WAITING FOR OPPONENT BRAZIL REMEMBER",
    botoes: [
      botaoTela("Quickplay", 0, 733),
      botaoTela("Play again", 1326, 756, { largura: 67, altura: 17 }),
      botaoTela("Daily challenge", 40, 454),
    ],
  });
  assert.equal(classificarTela(filaOverlay), "fila");
  const r = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, cooldown_s: 10 }, {
    snapshot: filaOverlay,
    agoraMs: 5000,
  });
  assert.equal(r.decisao.acao, "nada");
  assert.equal(r.decisao.tela, "fila");
  assert.equal(r.estado.fase, "na-fila");
  assert.equal(r.estado.partidas, 0, "nao conta o resultado antigo sob o overlay");
});

test("tela: falha ao entrar na fila (Failed to join the matchmaking) nao vira fila e recupera", () => {
  const falha = snapTela({
    rota: "/steam/quickplay/duels",
    texto: "POST-GAME Failed to join the matchmaking GO BACK TO TRY AGAIN GO BACK",
    botoes: [botaoTela("Go back", 960, 531)],
  });
  assert.equal(classificarTela(falha), "falha-fila");
  assert.notEqual(classificarTela(falha), "fila");
  let estado: EstadoAutoplay = { ...estadoAutoplayInicial(), viuTelaConhecida: true };
  let r = decidirAutoplay(estado, { ...CFG_AUTO, cooldown_s: 10 }, { snapshot: falha, agoraMs: 1000 });
  assert.equal(r.decisao.tela, "falha-fila");
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.decisao.alvo, "back");
  assert.equal(r.estado.falhaFilaTentativas, 1);
  estado = r.estado;
  r = decidirAutoplay(estado, { ...CFG_AUTO, cooldown_s: 10 }, { snapshot: falha, agoraMs: 1500 });
  assert.equal(r.decisao.acao, "esperar");
  assert.equal(r.estado.falhaFilaTentativas, 1);
  estado = r.estado;
  for (let i = 2; i <= MAX_FALHA_FILA; i++) {
    r = decidirAutoplay(estado, { ...CFG_AUTO, cooldown_s: 10 }, { snapshot: falha, agoraMs: 1000 + i * 2000 });
    assert.equal(r.decisao.acao, "clicar");
    assert.equal(r.estado.falhaFilaTentativas, i);
    estado = r.estado;
  }
  r = decidirAutoplay(estado, { ...CFG_AUTO, cooldown_s: 10 }, { snapshot: falha, agoraMs: 1000 + (MAX_FALHA_FILA + 1) * 2000 });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.estado.motivoParada, "falha-fila");
});

test("tela/Autoplay: home -> quickplay e selecao de modo (SELECT solo/team)", () => {
  const home = snapTela({
    rota: "/steam/home",
    texto: "World Quickplay FREE TO PLAY Jump in a quick match",
    botoes: [
      botaoTela("Quickplay", 0, 733, { largura: 120, altura: 40 }),
      botaoTela("Daily challenge", 0, 403),
    ],
  });
  assert.equal(classificarTela(home), "home");
  const cascaDuels = snapTela({
    rota: "/steam/quickplay/duels",
    texto: "GeoGuessr Singleplayer Multiplayer Party COMMUNITY SHOP",
    botoes: [botaoTela("Quickplay", 0, 733, { largura: 80, altura: 102 })],
  });
  assert.equal(classificarTela(cascaDuels), "desconhecida", "sidebar Quickplay em rota quickplay nao e home");
  const cascaHome = snapTela({
    rota: "/steam/home",
    texto: "World Quickplay FREE TO PLAY",
    botoes: [botaoTela("Quickplay", 0, 733, { largura: 80, altura: 102 })],
  });
  assert.equal(classificarTela(cascaHome), "home");
  const rHome = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, cooldown_s: 0 }, {
    snapshot: home,
    agoraMs: 1000,
  });
  assert.equal(rHome.decisao.acao, "clicar");
  assert.equal(rHome.decisao.alvo, "quickplay");
  assert.equal(rHome.decisao.tela, "home");
  assert.deepEqual(rHome.decisao.ponto, { x: 60, y: 753 });

  const selecao = snapTela({
    rota: "/steam/quickplay",
    texto: "SELECT GAME MODE Unranked SOLO DUELS Unranked TEAM DUELS World Quickplay",
    botoes: [
      botaoTela("SELECT", 990, 820, {
        largura: 80,
        altura: 16,
        contexto: "Unranked SOLO DUELS Test your skills against another player in an intense Duel! SELECT",
      }),
      botaoTela("SELECT", 1390, 820, {
        largura: 80,
        altura: 16,
        contexto: "Unranked TEAM DUELS Join forces with a friend and face off against random opponents! SELECT",
      }),
      botaoTela("Quickplay", 0, 733, { largura: 120, altura: 40, contexto: "World Quickplay" }),
    ],
  });
  assert.equal(classificarTela(selecao), "selecao-modo");
  const rSolo = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, mode: "solo", cooldown_s: 0 }, {
    snapshot: selecao,
    agoraMs: 2000,
  });
  assert.equal(rSolo.decisao.acao, "clicar");
  assert.equal(rSolo.decisao.alvo, "select");
  assert.equal(rSolo.decisao.tela, "selecao-modo");
  assert.deepEqual(rSolo.decisao.ponto, { x: 1030, y: 828 });
  const rTeam = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, mode: "team", cooldown_s: 0 }, {
    snapshot: selecao,
    agoraMs: 2000,
  });
  assert.equal(rTeam.decisao.acao, "clicar");
  assert.equal(rTeam.decisao.alvo, "select");
  assert.deepEqual(rTeam.decisao.ponto, { x: 1430, y: 828 });

  // Sem contexto no DOM e com dois SELECT, team espera em vez de clicar no solo.
  const selecaoSemContexto = snapTela({
    rota: "/steam/quickplay",
    texto: "SELECT GAME MODE Unranked SOLO DUELS Unranked TEAM DUELS",
    botoes: [botaoTela("SELECT", 990, 820), botaoTela("SELECT", 1390, 820)],
  });
  const rTeamSemCtx = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, mode: "team", cooldown_s: 0 }, {
    snapshot: selecaoSemContexto,
    agoraMs: 2000,
  });
  assert.equal(rTeamSemCtx.decisao.acao, "esperar");
  assert.equal(rTeamSemCtx.decisao.alvo, null);
  assert.match(rTeamSemCtx.decisao.motivo, /sem botao SELECT/);
  const lobbyUnico = snapTela({
    rota: "/steam/quickplay/duels",
    texto: "TEAM DUELS",
    botoes: [botaoTela("PLAY", 100, 100)],
  });
  const rTeamLobbyUnico = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, mode: "team", cooldown_s: 0 }, {
    snapshot: lobbyUnico,
    agoraMs: 2000,
  });
  assert.equal(rTeamLobbyUnico.decisao.acao, "clicar");
  assert.equal(rTeamLobbyUnico.decisao.alvo, "play");

  // Boot do app: "Loading..." antes da primeira tela conhecida nao conta e nao aborta.
  const desconhecida = decidirAutoplay(estadoAutoplayInicial(), CFG_AUTO, {
    snapshot: snapTela({ texto: "carregando", botoes: [] }),
    agoraMs: 500,
  });
  assert.equal(desconhecida.decisao.acao, "esperar");
  assert.equal(desconhecida.estado.telasDesconhecidasSeguidas, 0);
  assert.equal(desconhecida.estado.viuTelaConhecida, false);
  let boot = desconhecida.estado;
  for (let i = 1; i <= 4; i++) {
    const r = decidirAutoplay(boot, CFG_AUTO, {
      snapshot: snapTela({ texto: "carregando", botoes: [] }),
      agoraMs: 500 + i * 2000,
    });
    assert.equal(r.decisao.acao, "esperar");
    assert.equal(r.estado.telasDesconhecidasSeguidas, 0);
    assert.equal(r.estado.fase !== "abortado", true);
    boot = r.estado;
  }
  const depois = decidirAutoplay(boot, CFG_AUTO, { snapshot: selecao, agoraMs: 9000 });
  assert.equal(depois.estado.telasDesconhecidasSeguidas, 0);
  assert.equal(depois.estado.viuTelaConhecida, true);
  const aposHome = decidirAutoplay(depois.estado, CFG_AUTO, { snapshot: home, agoraMs: 9500 });
  assert.equal(aposHome.estado.telasDesconhecidasSeguidas, 0);
  const desconhecidaDepois = decidirAutoplay(aposHome.estado, CFG_AUTO, {
    snapshot: snapTela({ texto: "carregando", botoes: [] }),
    agoraMs: 10_000,
  });
  assert.equal(desconhecidaDepois.estado.telasDesconhecidasSeguidas, 1);
});

// ---------------------------------------------------------------------------
// Sonda de modo
// ---------------------------------------------------------------------------

test("SondaModo: registra WS, DOM, transicoes, team-duels e resultado; drena", () => {
  const sonda = new SondaModo();
  assert.deepEqual(sonda.drenar(), []);
  const r0 = sonda.registrarDom(
    snapTela({ botoes: [botaoTela("PLAY", 100, 100, { contexto: "SOLO DUELS" })] }),
    1000,
  );
  assert.equal(r0.tela, "lobby");
  assert.equal(r0.mudou, true);
  let fila = sonda.drenar();
  assert.ok(fila.length >= 2, "dom + primeira transicao");
  assert.equal(fila[0]?.tipo, "dom");
  assert.ok(fila.some((r) => r.tipo === "transicao" && r.resumo.includes("tela:desconhecida->lobby")));
  assert.deepEqual(sonda.drenar(), []);

  const teamFrame = frameDuelo({
    gameId: "g-team",
    isTeamDuels: true,
    healingRounds: [],
    disableHealing: true,
    times: [
      { name: "blue", health: 6000, mult: 1.5, players: 2 },
      { name: "red", health: 6000, mult: 1.5, players: 2 },
    ],
  });
  const ws1 = sonda.registrarWs(teamFrame, 2000);
  assert.equal(ws1.mudou, true);
  assert.equal(ws1.estado?.modo, "team-duel");
  assert.equal(sonda.estado.timeDuplas, true);
  assert.equal(sonda.estado.eventosWs, 1);
  assert.equal(sonda.estado.avaliacaoTeamDuels?.valido, true);
  fila = sonda.drenar();
  assert.ok(fila.some((r) => r.tipo === "ws"));
  assert.ok(fila.some((r) => r.tipo === "team-duels" && r.resumo === "2v2 valido"));
  assert.ok(fila.some((r) => r.tipo === "transicao" && r.resumo.includes("modo:lobby->team-duel") === false));
  assert.ok(fila.some((r) => r.tipo === "transicao" && r.resumo.includes("desconhecido->team-duel")));

  const wsIgnorado = sonda.registrarWs({ code: "HeartBeat" }, 2500);
  assert.equal(wsIgnorado.mudou, false);
  assert.deepEqual(sonda.drenar(), [], "frame irrelevante nao gera registro");

  const pano = sonda.registrarDom(snapTela({ guessPresente: true }), 3000);
  assert.equal(pano.tela, "pano");
  assert.equal(pano.mudou, true);
  sonda.drenar();

  sonda.registrarResultado("vitoria", 4000);
  fila = sonda.drenar();
  assert.equal(fila.length, 1);
  assert.equal(fila[0]?.tipo, "modo");
  assert.equal(fila[0]?.resumo, "resultado vitoria");

  const domFalho = sonda.registrarDom({ ...snapTela(), ok: false, rota: "/" }, 5000);
  assert.equal(domFalho.mudou, false);
  assert.equal(sonda.drenar()[0]?.resumo, "sonda DOM falhou");

  const resumo = sonda.resumo();
  assert.equal(resumo.timeDuplas, true);
  assert.equal(resumo.teamDuelsValido, true);
  assert.equal(resumo.eventosDom, 2);
  assert.equal(resumo.eventosWs, 1);
  assert.equal(resumo.gameId, "g-team");
  assert.ok((resumo.transicoes as number) >= 3);
});

// ---------------------------------------------------------------------------
// Humanizer v1
// ---------------------------------------------------------------------------

test("Humanizer: perfis, offset espacial e cauda rara (nunca 0 m)", () => {
  assert.deepEqual(Object.keys(PERFIS_HUMANIZADORES).sort(), ["move", "nmpz", "nomove"]);
  assert.deepEqual(
    [PERFIS_HUMANIZADORES.move.offsetMinM, PERFIS_HUMANIZADORES.move.offsetMaxM],
    [20, 80],
  );
  assert.deepEqual(
    [PERFIS_HUMANIZADORES.nomove.offsetMinM, PERFIS_HUMANIZADORES.nomove.offsetMaxM],
    [60, 200],
  );
  assert.deepEqual(
    [PERFIS_HUMANIZADORES.nmpz.offsetMinM, PERFIS_HUMANIZADORES.nmpz.offsetMaxM],
    [100, 400],
  );

  assert.equal(sortearOffsetM("move", rngSeq(0.5, 0)), 20);
  assert.equal(sortearOffsetM("move", rngSeq(0.5, 1)), 80);
  assert.equal(sortearOffsetM("move", rngSeq(0.5, 0.5)), 50);
  assert.equal(sortearOffsetM("nomove", rngSeq(0.5, 0)), 60);
  assert.equal(sortearOffsetM("nomove", rngSeq(0.5, 1)), 200);
  assert.equal(sortearOffsetM("nomove", rngSeq(0.5, 0.5)), 130);
  assert.equal(sortearOffsetM("nmpz", rngSeq(0.5, 0)), 100);
  assert.equal(sortearOffsetM("nmpz", rngSeq(0.5, 1)), 400);
  assert.equal(sortearOffsetM("nmpz", rngSeq(0.5, 0.5)), 250);

  for (const perfil of ["move", "nomove", "nmpz"] as const) {
    assert.equal(sortearOffsetM(perfil, rngSeq(0.01, 0)), 500, `cauda min ${perfil}`);
    assert.equal(sortearOffsetM(perfil, rngSeq(0.01, 1)), 3000, `cauda max ${perfil}`);
    assert.equal(sortearOffsetM(perfil, rngConst(0)), 500, `rng 0 cai na cauda minima ${perfil}`);
    assert.equal(
      sortearOffsetM(perfil, rngConst(1)),
      PERFIS_HUMANIZADORES[perfil].offsetMaxM,
      `rng 1 fica no teto da faixa ${perfil}`,
    );
    for (let k = 0; k < 20; k++) {
      const r = k / 20;
      assert.ok(sortearOffsetM(perfil, rngSeq(0.5, r)) > 0, "nunca 0 m");
      assert.ok(sortearOffsetM(perfil, rngSeq(0.01, r)) > 0, "nunca 0 m na cauda");
    }
  }

  const ponto = sortearPontoHumano(-2.45, 29.09, "move", rngSeq(0.5, 0.5, 0));
  assert.equal(ponto.offsetM, 50);
  assert.equal(ponto.perfil, "move");
  assert.ok(ponto.lat > -2.45, "bearing 0 desloca para o norte");
  assert.ok(Math.abs(ponto.lng - 29.09) < 1e-6);
  const dist = haversineM({ lat: -2.45, lng: 29.09 }, { lat: ponto.lat, lng: ponto.lng });
  assert.ok(Math.abs(dist - 50) < 0.5, `distancia ~50 m, veio ${dist}`);

  const anti = sortearPontoHumano(0, 0, "nmpz", rngConst(0.5));
  assert.ok(anti.offsetM >= 100 && anti.offsetM <= 400);
  assert.ok(anti.lat !== 0 || anti.lng !== 0);
  assert.ok(Number.isFinite(anti.lat) && anti.lat >= -85 && anti.lat <= 85);
  assert.ok(Number.isFinite(anti.lng) && anti.lng >= -180 && anti.lng <= 180);
});

test("Humanizer: resolverPerfilHumano e timing/press", () => {
  assert.equal(resolverPerfilHumano("move", null, "nmpz"), "move");
  assert.equal(resolverPerfilHumano("nomove", "move", "move"), "nomove");
  assert.equal(resolverPerfilHumano("auto", null, "nmpz"), "nmpz");
  assert.equal(resolverPerfilHumano("auto", null, "nomove"), "nomove");
  assert.equal(resolverPerfilHumano("auto", "nomove", "move"), "move");
  assert.equal(resolverPerfilHumano("auto", "nmpz", null), "nmpz");
  assert.equal(resolverPerfilHumano("auto", "move", null), "move");
  assert.equal(resolverPerfilHumano("auto", null, null), "move");

  for (const perfil of ["move", "nomove", "nmpz"] as const) {
    for (const r of [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1]) {
      const atraso = sortearAtrasoHumanoMs(perfil, rngConst(r));
      assert.ok(Number.isInteger(atraso), "atraso inteiro");
      assert.ok(atraso >= 1500 && atraso <= 6000, `atraso ${atraso} em [1500,6000]`);
      const press = sortearPressMs(perfil, rngConst(r));
      assert.ok(Number.isInteger(press));
      assert.ok(press >= 60 && press <= 140, `press ${press} em [60,140]`);
    }
  }
  assert.equal(sortearPressMs("move", rngConst(0)), 60);
  assert.equal(sortearPressMs("move", rngConst(0.5)), 100);
  assert.equal(sortearPressMs("move", rngConst(1)), 140);
  assert.equal(sortearAtrasoHumanoMs("move", rngConst(0)), 6000);
  assert.equal(sortearAtrasoHumanoMs("move", rngConst(1)), 3000);
  const amostras = Array.from({ length: 20 }, (_, i) => sortearAtrasoHumanoMs("move", rngConst((i + 0.5) / 20)));
  assert.ok(new Set(amostras).size > 5, "timing variavel, nao fixo");
  assert.ok(amostras.some((ms) => ms !== 400 && ms !== 460));
});

test("Humanizer: trajetoria Bezier, press e acoes por modo", () => {
  const inicio = { x: 0, y: 0 };
  const fim = { x: 100, y: 0 };
  const traj = trajetoriaBezier(inicio, fim, "move", rngConst(0.5));
  assert.equal(traj.overshoot, false);
  assert.equal(traj.passos, 17);
  assert.equal(traj.pontos.length, 17);
  assert.equal(traj.pontos[0]?.esperaMs, 0);
  assert.ok((traj.pontos[0]?.x ?? -1) > 0 && (traj.pontos[0]?.x ?? 999) < 20, "primeiro passo sai perto da origem");
  assert.equal(traj.pontos.at(-1)?.x, 100);
  assert.equal(traj.pontos.at(-1)?.y, 0);
  assert.ok(traj.pontos.every((p) => p.esperaMs >= 0));
  assert.ok(traj.duracaoMs >= 180 && traj.duracaoMs <= 1040);
  assert.equal(
    traj.duracaoMs,
    traj.pontos.reduce((soma, p) => soma + p.esperaMs, 0),
  );

  const comOver = trajetoriaBezier(inicio, fim, "move", rngConst(0.1));
  assert.equal(comOver.overshoot, true);
  assert.equal(comOver.passos, 10);
  assert.equal(comOver.pontos.length, 10);
  assert.equal(comOver.pontos.at(-1)?.x, 100);
  assert.equal(comOver.pontos.at(-1)?.y, 0);
  assert.ok(comOver.pontos.some((p) => p.x > 100), "passa do alvo e volta (overshoot)");

  for (const perfil of ["move", "nomove", "nmpz"] as const) {
    for (let k = 0; k < 10; k++) {
      const t = trajetoriaBezier(inicio, { x: 400, y: -200 }, perfil, rngConst(k / 10));
      assert.ok(t.passos >= 8 && t.passos <= 28, `passos ${t.passos}`);
      assert.equal(t.pontos.at(-1)?.x, 400);
      assert.equal(t.pontos.at(-1)?.y, -200);
      assert.equal(t.pontos[0]?.esperaMs, 0);
    }
  }

  assert.deepEqual(planejarAcoesPano("nmpz", rngConst(0.5)), []);
  assert.deepEqual(planejarAcoesPano("nmpz", rngConst(0.2)), []);

  // NM: 0..2 acoes (pan/zoom, inclui zoom-out), nunca drag/scan/andar.
  for (let k = 0; k < 80; k++) {
    const nmv = planejarAcoesPano("nomove", rngConst(k / 80));
    assert.ok(nmv.length >= 0 && nmv.length <= 2, `nm acoes ${nmv.length}`);
    assert.ok(nmv.every((a) => a.tipo === "pan" || a.tipo === "zoom"));
    for (const a of nmv) {
      assert.ok(typeof a.pausaMs === "number" && a.pausaMs >= 120 && a.pausaMs <= 650);
    }
  }

  // Varredura pseudo-aleatoria: viewer com personas (0..4 acoes), gestos variados,
  // teto de 1 scan360 e 1 andar, micro-pausas e retorno ~50%.
  let semente = 123456789;
  const rnd = (): number => {
    semente = (Math.imul(semente, 1664525) + 1013904223) >>> 0;
    return semente / 0x1_0000_0000;
  };
  let viuScan = 0;
  let viuAndar = 0;
  let viuDoisPassos = 0;
  let viuVolta = 0;
  let totalZooms = 0;
  let viuZoomAntes = 0;
  let viuDragOnly = 0;
  let viuZoomOut = 0;
  let viuZero = 0;
  let viuQuatro = 0;
  let totalAcoes = 0;
  for (let k = 0; k < 600; k++) {
    const mv = planejarAcoesPano("move", rnd);
    assert.ok(mv.length >= 0 && mv.length <= 4, `move 0..4 acoes (k=${k}, len=${mv.length})`);
    assert.ok(mv.filter((a) => a.tipo === "scan360").length <= 1, "no maximo 1 scan360");
    assert.ok(mv.filter((a) => a.tipo === "andar").length <= 1, "no maximo 1 andar");
    for (const a of mv) {
      assert.ok(typeof a.pausaMs === "number" && a.pausaMs >= 120 && a.pausaMs <= 650, `pausa ${a.pausaMs}`);
    }
    totalAcoes += mv.length;
    if (mv.length === 0) viuZero++;
    if (mv.length === 4) viuQuatro++;
    if (mv.some((a) => a.tipo === "scan360")) viuScan++;
    const andar = mv.find((a) => a.tipo === "andar");
    if (andar !== undefined) {
      viuAndar++;
      if (andar.passos === 2) viuDoisPassos++;
    }
    for (const z of mv.filter((a) => a.tipo === "zoom")) {
      totalZooms++;
      if (z.retorno === true) viuVolta++;
      if (z.deltaZoom < 0) viuZoomOut++;
    }
    if (mv[0]?.tipo === "zoom") viuZoomAntes++;
    if (mv.some((a) => a.variacao === "drag-only")) viuDragOnly++;

    const nmv = planejarAcoesPano("nomove", rnd);
    assert.ok(nmv.length >= 0 && nmv.length <= 2);
    assert.ok(nmv.every((a) => a.tipo === "pan" || a.tipo === "zoom"));
  }
  assert.ok(totalAcoes > 0);
  assert.ok(viuScan > 40, `scan360 aparece (${viuScan}/600)`);
  assert.ok(viuAndar > 40, `keyboard walk aparece (${viuAndar}/600)`);
  assert.ok(viuDoisPassos > 5, `as vezes anda 2 passos (${viuDoisPassos})`);
  assert.ok(viuZero > 5, `persona quiet as vezes fica sem acao (${viuZero})`);
  assert.ok(viuQuatro > 15, `persona explorer chega a 4 acoes (${viuQuatro})`);
  assert.ok(viuDragOnly > 20, `drag-only aparece (${viuDragOnly})`);
  assert.ok(viuZoomOut > 30, `zoom-out aparece (${viuZoomOut})`);
  assert.ok(viuZoomAntes > 100, `ordem varia (${viuZoomAntes})`);
  const razaoRetorno = viuVolta / Math.max(1, totalZooms);
  assert.ok(razaoRetorno > 0.35 && razaoRetorno < 0.65, `zoom com retorno ~50% (${viuVolta}/${totalZooms})`);
});

test("Humanizer: planejarPalpiteHumano (direto, 1 ou 2 cliques proximos)", () => {
  assert.deepEqual(planejarPalpiteHumano("move", rngConst(0.2)).intermediarios, []);
  assert.deepEqual(planejarPalpiteHumano(undefined, rngConst(0.1)).intermediarios, []);

  const um = planejarPalpiteHumano("move", rngSeq(0.5, 0.5, 0.5, 0.5));
  assert.equal(um.intermediarios.length, 1);
  assert.equal(um.intermediarios[0]?.dx, -31);
  assert.equal(um.intermediarios[0]?.dy, 0);
  assert.equal(um.intermediarios[0]?.pausaMs, 720);

  const dois = planejarPalpiteHumano("move", rngSeq(0.9, 0.5, 0.5, 0.25, 0.5, 0.5, 0.75, 0.5));
  assert.equal(dois.intermediarios.length, 2);
  for (const toque of dois.intermediarios) {
    assert.ok(toque.dx !== 0 || toque.dy !== 0, "toque nunca e o proprio alvo");
    assert.ok(Math.abs(toque.dx) <= 79 && Math.abs(toque.dy) <= 79, "offset perto do alvo");
    assert.ok(toque.pausaMs >= 340 && toque.pausaMs <= 1100, `pausa ${toque.pausaMs}`);
  }
  // Media das amostras: as tres modalidades aparecem.
  let diretos = 0;
  let umToque = 0;
  let doisToques = 0;
  for (let i = 0; i < 99; i++) {
    const p = planejarPalpiteHumano("move", () => ((i * 37) % 100) / 100);
    if (p.intermediarios.length === 0) diretos++;
    else if (p.intermediarios.length === 1) umToque++;
    else doisToques++;
  }
  assert.ok(diretos > 0 && umToque > 0 && doisToques > 0, `distribuicao ${diretos}/${umToque}/${doisToques}`);
  assert.ok(Math.abs(diretos - 33) < 12 && Math.abs(umToque - 39) < 12 && Math.abs(doisToques - 26) < 12);
});

test("Humanizer: planejarPalpiteHumano gestos (zoom + arrasto em ~80% dos palpites)", () => {
  const comGesto = planejarPalpiteHumano("move", rngConst(0.5));
  assert.ok(comGesto.gestos !== null && comGesto.gestos !== undefined);
  assert.equal(comGesto.gestos.zoomDelta, -160);
  assert.equal(comGesto.gestos.pausaAposZoomMs, 800);
  assert.equal(comGesto.gestos.arrasto.dx, -36);
  assert.equal(comGesto.gestos.arrasto.dy, 0);
  assert.equal(comGesto.gestos.pausaAposArrastoMs, 575);

  const semGesto = planejarPalpiteHumano("move", rngConst(0.9));
  assert.equal(semGesto.gestos, null);

  let com = 0;
  let sem = 0;
  for (let i = 0; i < 99; i++) {
    const p = planejarPalpiteHumano("move", () => ((i * 37) % 100) / 100);
    if (p.gestos === null || p.gestos === undefined) {
      sem++;
      continue;
    }
    com++;
    assert.ok(p.gestos.zoomDelta === -160 || p.gestos.zoomDelta === -240, `zoom ${p.gestos.zoomDelta}`);
    assert.ok(p.gestos.pausaAposZoomMs >= 550 && p.gestos.pausaAposZoomMs <= 1050);
    assert.ok(p.gestos.pausaAposArrastoMs >= 350 && p.gestos.pausaAposArrastoMs <= 800);
    const dist = Math.hypot(p.gestos.arrasto.dx, p.gestos.arrasto.dy);
    assert.ok(dist >= 12 && dist <= 55, `arrasto ${dist}`);
  }
  assert.ok(com > 50 && sem > 5, `gestos ${com} com / ${sem} sem`);
});

test("Humanizer: interpretarTextoTimer aceita mm:ss e rejeita lixo", () => {
  assert.equal(interpretarTextoTimer("00:15"), 15);
  assert.equal(interpretarTextoTimer(" 0:07 "), 7);
  assert.equal(interpretarTextoTimer("01:30"), 90);
  assert.equal(interpretarTextoTimer("00:60"), null);
  assert.equal(interpretarTextoTimer("15"), null);
  assert.equal(interpretarTextoTimer("00:15s"), null);
  assert.equal(interpretarTextoTimer(""), null);
  assert.equal(interpretarTextoTimer(null), null);
  assert.equal(interpretarTextoTimer(undefined), null);
});

test("Humanizer: planejarOrcamentoTempo (sem timer, normal, pressa, emergencia, insta guess)", () => {
  const sem = planejarOrcamentoTempo({ agoraMs: 1000 });
  assert.equal(sem.nivel, "normal");
  assert.equal(sem.restanteS, null);
  assert.equal(sem.prazoMs, null);
  assert.equal(sem.permiteGestos, true);
  assert.equal(sem.permiteIntermediarios, true);
  assert.equal(sem.permiteCamera, true);
  assert.equal(sem.pausaMaxMs, 2500);
  assert.equal(sem.motivo, "sem timer ativo");
  assert.equal(MARGEM_SEGURANCA_TIMER_S, 2.5);
  assert.equal(DURACAO_POS_PALPITE_PADRAO_S, 15);

  const normal = planejarOrcamentoTempo({ restanteS: 15, agoraMs: 1000 });
  assert.equal(normal.nivel, "normal");
  assert.equal(normal.restanteS, 15);
  assert.equal(normal.margemS, MARGEM_SEGURANCA_TIMER_S);
  assert.equal(normal.prazoMs, 1000 + 12_500);
  assert.equal(normal.permiteCamera, true);
  assert.equal(normal.permiteGestos, true);
  assert.equal(normal.permiteIntermediarios, true);
  assert.equal(normal.pausaMaxMs, 2500);
  assert.match(normal.motivo, /^timer 15\.0s · util 12\.5s$/);

  const pressa = planejarOrcamentoTempo({ restanteS: 8, agoraMs: 1000 });
  assert.equal(pressa.nivel, "pressa");
  assert.equal(pressa.prazoMs, 6500);
  assert.equal(pressa.permiteCamera, false);
  assert.equal(pressa.permiteGestos, false);
  assert.equal(pressa.permiteIntermediarios, false);
  assert.equal(pressa.pausaMaxMs, 300);

  const emerg = planejarOrcamentoTempo({ restanteS: 5, agoraMs: 1000 });
  assert.equal(emerg.nivel, "emergencia");
  assert.equal(emerg.pausaMaxMs, 0);
  assert.equal(emerg.permiteCamera, false);
  assert.equal(emerg.permiteGestos, false);
  assert.equal(emerg.permiteIntermediarios, false);

  // Insta guess sem timer no DOM: 6 s decorridos de 15 s -> restam 9 s (pressa).
  const insta = planejarOrcamentoTempo({ agoraMs: 10_000, oponentePalpitouMs: 4000, duracaoPosPalpiteS: 15 });
  assert.equal(insta.restanteS, 9);
  assert.equal(insta.nivel, "pressa");
  assert.match(insta.motivo, /^insta-guess 9\.0s/);
  // O menor entre o timer lido e o insta guess vence.
  const ambos = planejarOrcamentoTempo({ restanteS: 12, agoraMs: 10_000, oponentePalpitouMs: 4000 });
  assert.equal(ambos.restanteS, 9);
  assert.match(ambos.motivo, /insta-guess/);
  const timerMenor = planejarOrcamentoTempo({ restanteS: 4, agoraMs: 10_000, oponentePalpitouMs: 4000 });
  assert.equal(timerMenor.restanteS, 4);
  assert.match(timerMenor.motivo, /^timer/);
  assert.equal(timerMenor.nivel, "emergencia");
  // Insta guess antigo (fora da janela) e ignorado.
  const velho = planejarOrcamentoTempo({ agoraMs: 60_000, oponentePalpitouMs: 4000 });
  assert.equal(velho.restanteS, null);
  assert.equal(velho.nivel, "normal");
  // Restante negativo/zero -> emergencia com prazo agora.
  const zerado = planejarOrcamentoTempo({ restanteS: -3, agoraMs: 1000 });
  assert.equal(zerado.restanteS, 0);
  assert.equal(zerado.prazoMs, 1000);
  assert.equal(zerado.nivel, "emergencia");
  // Margem customizada.
  const semMargem = planejarOrcamentoTempo({ restanteS: 10, agoraMs: 1000, margemS: 0 });
  assert.equal(semMargem.nivel, "normal");
  assert.equal(semMargem.prazoMs, 11_000);
  assert.equal(planejarOrcamentoTempo({ restanteS: 8, agoraMs: 1000, margemS: 0 }).nivel, "pressa");
});

test("Humanizer: podeAcaoOpcional, nivelPorPrazo e limitarPausaPrazo", () => {
  assert.equal(RESERVA_EXECUTOR_FINAL_MS, 1800);
  assert.equal(podeAcaoOpcional(null, 1000, 5000), true);
  assert.equal(podeAcaoOpcional(undefined, 1000, 5000), true);
  assert.equal(podeAcaoOpcional(10_000, 1000, 3000), true);
  assert.equal(podeAcaoOpcional(10_000, 8000, 1000), false);
  assert.equal(podeAcaoOpcional(10_000, 1000, 3000, 500), true);
  assert.equal(podeAcaoOpcional(10_000, 8000, 1000, 500), true);

  assert.equal(nivelPorPrazo(null, 1000), "normal");
  assert.equal(nivelPorPrazo(undefined, 1000), "normal");
  assert.equal(nivelPorPrazo(8000, 1000), "normal");
  assert.equal(nivelPorPrazo(7000, 1000), "pressa");
  assert.equal(nivelPorPrazo(3500, 1000), "pressa");
  assert.equal(nivelPorPrazo(3499, 1000), "emergencia");

  assert.equal(limitarPausaPrazo(800, null, 1000), 800);
  assert.equal(limitarPausaPrazo(800, 10_000, 1000), 800);
  assert.equal(limitarPausaPrazo(800, 1300, 1000), 300);
  assert.equal(limitarPausaPrazo(800, 900, 1000), 0);
  assert.equal(limitarPausaPrazo(800, 1300, 1000, 120), 300);
  assert.equal(limitarPausaPrazo(800, 1050, 1000, 120), 120);
  assert.equal(limitarPausaPrazo(Number.NaN, 1300, 1000), 0);
});

test("Humanizer: clique rapido (pressa/emergencia) encurta trajetoria e press sem perder o alvo", () => {
  assert.equal(perfilClickHumano("normal").overshootPossivel, true);
  assert.equal(perfilClickHumano("pressa").overshootPossivel, false);
  assert.equal(perfilClickHumano("pressa").pausaPossivel, false);
  assert.equal(perfilClickHumano("emergencia").pressMaxMs, 55);
  assert.equal(sortearPressUrgenciaMs("normal", rngConst(0)), 60);
  assert.equal(sortearPressUrgenciaMs("normal", rngConst(1)), 140);
  assert.equal(sortearPressUrgenciaMs("pressa", rngConst(0)), 40);
  assert.equal(sortearPressUrgenciaMs("pressa", rngConst(1)), 80);
  assert.equal(sortearPressUrgenciaMs("emergencia", rngConst(0)), 25);
  assert.equal(sortearPressUrgenciaMs("emergencia", rngConst(1)), 55);

  const inicio = { x: 100, y: 100 };
  const fim = { x: 640, y: 420 };
  const normal = trajetoriaBezier(inicio, fim, "move", rngConst(0.5));
  const pressa = trajetoriaBezierRapida(inicio, fim, "pressa", rngConst(0.5));
  const emerg = trajetoriaBezierRapida(inicio, fim, "emergencia", rngConst(0.5));
  assert.ok(normal.passos >= 8, `normal passos ${normal.passos}`);
  assert.ok(pressa.passos >= 4 && pressa.passos <= 8, `pressa passos ${pressa.passos}`);
  assert.ok(emerg.passos >= 2 && emerg.passos <= 4, `emerg passos ${emerg.passos}`);
  assert.ok(pressa.duracaoMs < normal.duracaoMs, `${pressa.duracaoMs} < ${normal.duracaoMs}`);
  assert.ok(emerg.duracaoMs < pressa.duracaoMs, `${emerg.duracaoMs} < ${pressa.duracaoMs}`);
  assert.ok(pressa.duracaoMs <= 450, `pressa duracao ${pressa.duracaoMs}`);
  assert.ok(emerg.duracaoMs <= 200, `emerg duracao ${emerg.duracaoMs}`);
  for (const traj of [pressa, emerg]) {
    const ultimo = traj.pontos.at(-1);
    assert.ok(ultimo !== undefined);
    assert.equal(ultimo.x, fim.x);
    assert.equal(ultimo.y, fim.y);
    assert.equal(traj.overshoot, false);
    assert.equal(traj.pausaEm, null);
    const soma = traj.pontos.reduce((a, p) => a + p.esperaMs, 0);
    assert.equal(soma, traj.duracaoMs);
    assert.equal(traj.passos, traj.pontos.length);
  }
});

test("Humanizer: pontuacao plausivel e SessaoHumanizada (limites, derrotas, dia, pausas)", () => {
  assert.equal(pontuacaoPlausivel(0), 5000);
  assert.equal(pontuacaoPlausivel(-1), 0);
  assert.equal(pontuacaoPlausivel(Number.NaN), 0);
  assert.ok(pontuacaoPlausivel(100) > pontuacaoPlausivel(1000));
  assert.ok(pontuacaoPlausivel(1000) > pontuacaoPlausivel(50_000_000));
  assert.ok(pontuacaoPlausivel(50_000_000) >= 0);
  assert.equal(pontuacaoPlausivel(10, 0), Math.round(5000 * Math.exp((-10 * 10) / 18_499_075)));

  const s1 = new SessaoHumanizada({ maxDiario: 2, maxDerrotasSeguidas: 3 }, T0);
  assert.equal(s1.podeContinuar(T0).ok, true);
  assert.equal(s1.registrarResultado("vitoria", T0).partidas, 1);
  const dois = s1.registrarResultado("derrota", T0);
  assert.equal(dois.partidas, 2);
  assert.equal(dois.sequenciaDerrotas, 1);
  assert.equal(dois.paradaPor, "limite-diario");
  const p1 = s1.podeContinuar(T0);
  assert.equal(p1.ok, false);
  assert.equal(p1.motivo, "limite-diario");
  const depoisDoDia = new Date("2026-12-18T00:00:01.000Z");
  assert.equal(s1.podeContinuar(depoisDoDia).ok, true);
  assert.equal(s1.snapshot(depoisDoDia).partidas, 0);
  assert.equal(s1.snapshot(depoisDoDia).paradaPor, null);

  const s2 = new SessaoHumanizada({ maxDiario: 10, maxDerrotasSeguidas: 2 }, T0);
  s2.registrarResultado("derrota", T0);
  assert.equal(s2.podeContinuar(T0).ok, true);
  s2.registrarResultado("vitoria", T0);
  assert.equal(s2.snapshot(T0).sequenciaDerrotas, 0);
  s2.registrarResultado("derrota", T0);
  assert.equal(s2.podeContinuar(T0).ok, true, "vitoria zerou a sequencia");
  s2.registrarResultado("derrota", T0);
  const parado = s2.podeContinuar(T0);
  assert.equal(parado.ok, false);
  assert.equal(parado.motivo, "sequencia-derrotas");
  assert.equal(parado.estado.derrotas, 3);
  assert.equal(parado.estado.vitorias, 1);

  assert.equal(s2.regras.maxDiario, 10);
  assert.equal(s2.sortearPausaMs(rngConst(0)), 0 + 15_000);
  assert.equal(s2.sortearPausaMs(rngConst(1)), 45_000);

  const s3 = new SessaoHumanizada(
    {
      pausaMinMs: 1000,
      pausaMaxMs: 2000,
      pausaLongaAposPartidas: 2,
      pausaLongaMinMs: 5000,
      pausaLongaMaxMs: 6000,
    },
    T0,
  );
  assert.equal(s3.sortearPausaMs(rngConst(0)), 1000);
  s3.registrarResultado("vitoria", T0);
  assert.equal(s3.sortearPausaMs(rngConst(0)), 1000);
  s3.registrarResultado("vitoria", T0);
  assert.equal(s3.sortearPausaMs(rngConst(0)), 6000);
  assert.equal(s3.sortearPausaMs(rngConst(1)), 8000);
});

// ---------------------------------------------------------------------------
// Autoplay Quickplay
// ---------------------------------------------------------------------------

const CFG_AUTO: ConfigAutoplay = {
  on: true,
  mode: "solo",
  requeue: true,
  max_hour: 10,
  cooldown_s: 60,
  max_loss: 3,
  legit: false,
  legit_mode: "vitorias",
  legit_cada: 3,
};

function snapLobby(): SnapshotTelaDom {
  return snapTela({
    botoes: [
      botaoTela("PLAY", 500, 100, { contexto: "TEAM DUELS 2v2" }),
      botaoTela("PLAY", 100, 100, { contexto: "SOLO DUELS" }),
    ],
  });
}

function snapResultado(texto: string, x = 400): SnapshotTelaDom {
  return snapTela({
    texto,
    botoes: [botaoTela("PLAY AGAIN", x, 300, { largura: 120, altura: 44, contexto: "SOLO DUELS" })],
  });
}

test("Autoplay: normalizacao de config e inferencia de resultado", () => {
  assert.deepEqual(AUTOPLAY_PADRAO, {
    on: false,
    mode: "solo",
    requeue: true,
    max_hour: 10,
    cooldown_s: 60,
    max_loss: 3,
    legit: false,
    legit_mode: "vitorias",
    legit_cada: 3,
  });
  assert.deepEqual(normalizarConfigAutoplay(undefined), AUTOPLAY_PADRAO);
  assert.deepEqual(
    normalizarConfigAutoplay({ on: true, mode: "team", requeue: false, max_hour: 999, cooldown_s: -5, max_loss: 99 }),
    {
      on: true,
      mode: "team",
      requeue: false,
      max_hour: 60,
      cooldown_s: 0,
      max_loss: 10,
      legit: false,
      legit_mode: "vitorias",
      legit_cada: 3,
    },
  );
  assert.equal(normalizarConfigAutoplay({ mode: "x" as never }).mode, "solo");
  assert.equal(normalizarConfigAutoplay({ max_hour: 0 }).max_hour, 1);
  assert.equal(normalizarConfigAutoplay({ max_hour: Number.NaN }).max_hour, 10);
  assert.equal(normalizarConfigAutoplay({ legit: true, legit_mode: "partidas", legit_cada: 0 }).legit_cada, 1);
  assert.equal(normalizarConfigAutoplay({ legit: true, legit_mode: "partidas", legit_cada: 99 }).legit_cada, 20);
  assert.equal(normalizarConfigAutoplay({ legit_mode: "x" as never }).legit_mode, "vitorias");
  assert.equal(normalizarConfigAutoplay({ legit: undefined }).legit, false);

  assert.equal(inferirResultado(snapTela({ texto: "VICTORY" }), null), "vitoria");
  assert.equal(inferirResultado(snapTela({ texto: "DEFEAT" }), null), "derrota");
  assert.equal(inferirResultado(snapTela({ texto: "DRAW" }), null), "empate");
  assert.equal(inferirResultado(snapTela({ texto: "sem pista" }), { resultado: "won" }), "vitoria");
  assert.equal(inferirResultado(snapTela({ texto: "sem pista" }), { resultado: "team-2-won" }), "vitoria");
  assert.equal(inferirResultado(snapTela({ texto: "sem pista" }), { resultado: "Team 2 Won" }), "vitoria");
  assert.equal(inferirResultado(snapTela({ texto: "sem pista" }), { resultado: "team-2-lost" }), "derrota");
  assert.equal(inferirResultado(snapTela({ texto: "sem pista" }), { resultado: "team-1-lost" }), "derrota");
  assert.equal(inferirResultado(snapTela({ texto: "sem pista" }), { resultado: "tie" }), "empate");
  assert.equal(inferirResultado(snapTela({ texto: "sem pista" }), { resultado: "em andamento" }), null);
  assert.equal(inferirResultado(null, null), null);
});

test("Autoplay Team Duels: resultado 2v2, cooldown e PLAY AGAIN no contexto TEAM", () => {
  const snap = snapTela({
    texto: "V I C T O R Y ! QUICKPLAY TEAM DUELS",
    botoes: [
      botaoTela("PLAY AGAIN", 100, 300, { contexto: "SOLO DUELS" }),
      botaoTela("PLAY AGAIN", 700, 300, { contexto: "TEAM DUELS" }),
    ],
  });
  const cfg = { ...CFG_AUTO, mode: "team" as const, cooldown_s: 10 };
  const r1 = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: snap, agoraMs: 1000 });
  assert.equal(r1.decisao.tela, "resultado");
  assert.equal(r1.decisao.acao, "esperar");
  assert.equal(r1.decisao.resultadoRegistrado, "vitoria");
  assert.equal(r1.estado.vitorias, 1);
  assert.equal(r1.estado.partidas, 1);
  assert.equal(r1.estado.fase, "cooldown");
  assert.equal(r1.estado.cooldownAteMs, 11_000);

  const r2 = decidirAutoplay(r1.estado, cfg, { snapshot: snap, agoraMs: 5000 });
  assert.equal(r2.decisao.acao, "esperar");
  assert.equal(r2.decisao.esperaMs, 6000);
  assert.equal(r2.estado.partidas, 1, "mesmo resultado nao conta duas vezes");

  const r3 = decidirAutoplay(r1.estado, cfg, { snapshot: snap, agoraMs: 11_000 });
  assert.equal(r3.decisao.acao, "clicar");
  assert.equal(r3.decisao.alvo, "play-again");
  assert.deepEqual(r3.decisao.ponto, { x: 750, y: 320 });
  assert.equal(r3.estado.fase, "na-fila");
});

test("Autoplay: WS emFila segura o requeue mesmo com tela de resultado visivel", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 10 };
  const snap = snapResultado("VICTORY", 400);
  const r1 = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: snap, agoraMs: 1000 });
  assert.equal(r1.estado.fase, "cooldown");
  const emFila = decidirAutoplay(r1.estado, cfg, {
    snapshot: snap,
    gameState: { emFila: true },
    agoraMs: 20_000,
  });
  assert.equal(emFila.decisao.acao, "nada");
  assert.equal(emFila.decisao.tela, "fila");
  assert.equal(emFila.estado.fase, "na-fila");
  assert.equal(emFila.estado.cooldownAteMs, 0);
  assert.equal(emFila.estado.partidas, 1);
  assert.equal(emFila.estado.vitorias, 1);

  // Pano em andamento vence um emFila residual (stale).
  const pano = decidirAutoplay({ ...emFila.estado, ultimoResultadoChave: null }, cfg, {
    snapshot: snapTela({ guessPresente: true }),
    gameState: { emFila: true },
    agoraMs: 21_000,
  });
  assert.equal(pano.decisao.tela, "pano");
  assert.equal(pano.estado.fase, "em-partida");
});

test("Autoplay: desligado, pausado e lobby -> PLAY solo/team com rate limit", () => {
  const inicial = estadoAutoplayInicial();
  const desligado = decidirAutoplay(inicial, { ...CFG_AUTO, on: false }, {
    snapshot: snapLobby(),
    agoraMs: 1000,
  });
  assert.equal(desligado.decisao.acao, "nada");
  assert.equal(desligado.estado.fase, "parado");
  assert.equal(inicial.fase, "parado", "estado de entrada nao e mutado");

  const solo = decidirAutoplay(inicial, CFG_AUTO, { snapshot: snapLobby(), agoraMs: 1000 });
  assert.equal(solo.decisao.acao, "clicar");
  assert.equal(solo.decisao.alvo, "play");
  assert.deepEqual(solo.decisao.ponto, { x: 150, y: 120 });
  assert.equal(solo.decisao.tela, "lobby");
  assert.equal(solo.estado.fase, "aguardando");
  assert.equal(solo.estado.cliques, 1);
  assert.equal(solo.estado.ultimoAlvo, "play");
  assert.equal(solo.estado.ultimaAcaoEm, 1000);
  assert.equal(inicial.ultimaAcaoEm, null);

  const bloqueado = decidirAutoplay(solo.estado, CFG_AUTO, { snapshot: snapLobby(), agoraMs: 1500 });
  assert.equal(bloqueado.decisao.acao, "esperar");
  assert.equal(bloqueado.decisao.esperaMs, 1000);
  assert.equal(bloqueado.estado.cliques, 1);

  const liberado = decidirAutoplay(solo.estado, CFG_AUTO, { snapshot: snapLobby(), agoraMs: 2500 });
  assert.equal(liberado.decisao.acao, "clicar");
  assert.equal(liberado.estado.cliques, 2);

  const team = decidirAutoplay(inicial, { ...CFG_AUTO, mode: "team" }, { snapshot: snapLobby(), agoraMs: 1000 });
  assert.equal(team.decisao.acao, "clicar");
  assert.deepEqual(team.decisao.ponto, { x: 550, y: 120 });

  const lobbySemPlay = decidirAutoplay(solo.estado, CFG_AUTO, {
    snapshot: snapTela({ botoes: [botaoTela("PLAY", 1, 1, { desabilitado: true })] }),
    agoraMs: 1000,
  });
  assert.equal(lobbySemPlay.decisao.acao, "esperar");
  assert.match(lobbySemPlay.decisao.motivo, /tela desconhecida \(1\/3\)/);

  const fila = decidirAutoplay(solo.estado, CFG_AUTO, {
    snapshot: snapTela({ texto: "FINDING A MATCH..." }),
    agoraMs: 2000,
  });
  assert.equal(fila.decisao.acao, "nada");
  assert.equal(fila.estado.fase, "na-fila");

  const pano = decidirAutoplay(solo.estado, CFG_AUTO, {
    snapshot: snapTela({ guessPresente: true }),
    agoraMs: 2000,
  });
  assert.equal(pano.decisao.acao, "nada");
  assert.equal(pano.estado.fase, "em-partida");

  const readySnap = snapTela({ botoes: [botaoTela("READY", 300, 200)] });
  assert.equal(classificarTela(readySnap), "ready-check");
  const ready = decidirAutoplay(solo.estado, CFG_AUTO, { snapshot: readySnap, agoraMs: 2000 });
  assert.equal(ready.decisao.acao, "clicar");
  assert.equal(ready.decisao.alvo, "ready");
  assert.deepEqual(ready.decisao.ponto, { x: 350, y: 220 });
  assert.equal(ready.decisao.tela, "ready-check");
});

test("Autoplay: rejoin tenta 3 vezes e aborta", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const snap = snapTela({ botoes: [botaoTela("REJOIN", 200, 200)] });
  let estado: EstadoAutoplay = estadoAutoplayInicial();
  let r = decidirAutoplay(estado, cfg, { snapshot: snap, agoraMs: 1000 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.decisao.alvo, "rejoin");
  assert.equal(r.estado.rejoinTentativas, 1);
  estado = r.estado;

  r = decidirAutoplay(estado, cfg, { snapshot: snap, agoraMs: 1500 });
  assert.equal(r.decisao.acao, "esperar");
  assert.equal(r.decisao.esperaMs, 1700);
  assert.equal(r.estado.rejoinTentativas, 1);

  r = decidirAutoplay(estado, cfg, { snapshot: snap, agoraMs: 3200 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.estado.rejoinTentativas, 2);
  estado = r.estado;

  r = decidirAutoplay(estado, cfg, { snapshot: snap, agoraMs: 5400 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.estado.rejoinTentativas, 3);
  estado = r.estado;

  r = decidirAutoplay(estado, cfg, { snapshot: snap, agoraMs: 7600 });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.estado.fase, "abortado");
  assert.equal(r.estado.motivoParada, "rejoin-falhou");
  estado = r.estado;

  r = decidirAutoplay(estado, cfg, { snapshot: snap, agoraMs: 10_000 });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.decisao.motivo, "rejoin-falhou");
  assert.equal(r.estado.fase, "abortado");
});

test("Autoplay: resultado registra 1x, cooldown, requeue e inferencia por GameState", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 60 };
  const snap = snapResultado("VICTORY");
  let r = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snap,
    agoraMs: 1000,
    resultado: "vitoria",
  });
  assert.equal(r.decisao.acao, "esperar");
  assert.equal(r.decisao.motivo, "cooldown pos-partida");
  assert.equal(r.decisao.esperaMs, 60_000);
  assert.equal(r.decisao.resultadoRegistrado, "vitoria");
  assert.equal(r.estado.fase, "cooldown");
  assert.equal(r.estado.cooldownAteMs, 61_000);
  assert.equal(r.estado.partidas, 1);
  assert.equal(r.estado.vitorias, 1);
  assert.equal(r.estado.sequenciaDerrotas, 0);
  assert.equal(r.estado.ultimoResultadoChave !== null, true);

  const durante = decidirAutoplay(r.estado, cfg, { snapshot: snap, agoraMs: 2000 });
  assert.equal(durante.decisao.acao, "esperar");
  assert.equal(durante.decisao.motivo, "cooldown entre partidas");
  assert.equal(durante.decisao.esperaMs, 59_000);
  assert.equal(durante.decisao.resultadoRegistrado, null);
  assert.equal(durante.estado.partidas, 1, "nao conta de novo");
  assert.equal(durante.estado.vitorias, 1);

  const fim = decidirAutoplay(r.estado, cfg, { snapshot: snap, agoraMs: 61_000 });
  assert.equal(fim.decisao.acao, "clicar");
  assert.equal(fim.decisao.alvo, "play-again");
  assert.deepEqual(fim.decisao.ponto, { x: 460, y: 322 });
  assert.equal(fim.decisao.resultadoRegistrado, null);
  assert.equal(fim.estado.partidas, 1, "clique de requeue nao duplica contagem");
  assert.equal(fim.estado.fase, "na-fila");
  assert.equal(fim.estado.finsMs.length, 1);

  const aposClique = decidirAutoplay(fim.estado, cfg, { snapshot: snap, agoraMs: 61_500 });
  assert.equal(aposClique.decisao.acao, "esperar", "rate limit do mesmo alvo");
  assert.equal(aposClique.estado.partidas, 1);
  const aindaTransicao = decidirAutoplay(aposClique.estado, cfg, { snapshot: snap, agoraMs: 65_500 });
  assert.equal(aindaTransicao.decisao.acao, "esperar", "janela de transicao do requeue (5 s)");
  assert.equal(aindaTransicao.decisao.esperaMs, 500);
  assert.equal(aindaTransicao.estado.partidas, 1);
  const retry = decidirAutoplay(aindaTransicao.estado, cfg, { snapshot: snap, agoraMs: 66_000 });
  assert.equal(retry.decisao.acao, "clicar", "re-tenta se a tela de resultado persistir");
  assert.equal(retry.estado.partidas, 1, "retry nao duplica contagem");

  // Resultado visto antes do botao renderizar: cooldown arma mesmo sem botao
  // (chave estavel = 6 primeiros botoes do topo + texto; botao entra depois).
  const topo = ["Singleplayer", "Multiplayer", "Party", "COMMUNITY", "SHOP", "News"].map((t, i) =>
    botaoTela(t, 10 + i, 0, { contexto: "topo" }),
  );
  const semBotao = snapTela({ texto: "VICTORY", botoes: topo });
  const armou = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: semBotao, agoraMs: 1000 });
  assert.equal(armou.decisao.acao, "esperar");
  assert.equal(armou.decisao.motivo, "cooldown pos-partida");
  assert.equal(armou.decisao.resultadoRegistrado, "vitoria");
  assert.equal(armou.estado.fase, "cooldown");
  assert.equal(armou.estado.cooldownAteMs, 61_000);
  assert.equal(armou.estado.partidas, 1);
  const duranteSemBotao = decidirAutoplay(armou.estado, cfg, { snapshot: semBotao, agoraMs: 30_000 });
  assert.equal(duranteSemBotao.decisao.acao, "esperar");
  assert.equal(duranteSemBotao.decisao.motivo, "cooldown entre partidas");
  assert.equal(duranteSemBotao.estado.partidas, 1);
  const comBotao = snapTela({
    texto: "VICTORY",
    botoes: [...topo, botaoTela("PLAY AGAIN", 400, 300, { largura: 120, altura: 44, contexto: "SOLO DUELS" })],
  });
  const aposCooldown = decidirAutoplay(duranteSemBotao.estado, cfg, { snapshot: comBotao, agoraMs: 61_000 });
  assert.equal(aposCooldown.decisao.acao, "clicar");
  assert.equal(aposCooldown.decisao.alvo, "play-again");
  assert.equal(aposCooldown.decisao.motivo, "requeue pos-partida");
  assert.deepEqual(aposCooldown.decisao.ponto, { x: 460, y: 322 });
  assert.equal(aposCooldown.estado.partidas, 1, "clique de requeue nao duplica contagem");
  assert.equal(aposCooldown.estado.fase, "na-fila");

  const porEstado = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, cooldown_s: 0 }, {
    snapshot: snapTela({ botoes: [botaoTela("PLAY AGAIN", 10, 10)], texto: "FIM" }),
    agoraMs: 1000,
    gameState: { resultado: "victory" },
  });
  assert.equal(porEstado.decisao.resultadoRegistrado, "vitoria");
  assert.equal(porEstado.estado.vitorias, 1);

  const derrotaExplicita = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, cooldown_s: 0 }, {
    snapshot: snapTela({ botoes: [botaoTela("PLAY AGAIN", 10, 10)], texto: "FIM" }),
    agoraMs: 1000,
    resultado: "derrota",
  });
  assert.equal(derrotaExplicita.decisao.resultadoRegistrado, "derrota");
  assert.equal(derrotaExplicita.estado.derrotas, 1);
  assert.equal(derrotaExplicita.estado.sequenciaDerrotas, 1);

  const semResultado = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, cooldown_s: 0 }, {
    snapshot: snapTela({ botoes: [botaoTela("PLAY AGAIN", 10, 10)], texto: "FIM" }),
    agoraMs: 1000,
  });
  assert.equal(semResultado.decisao.resultadoRegistrado, null);
  assert.equal(semResultado.estado.partidas, 1);
  assert.equal(semResultado.estado.vitorias, 0);
  assert.equal(semResultado.estado.derrotas, 0);
  assert.equal(semResultado.estado.empates, 0);
});

test("Autoplay: requeue desligado, teto por hora e sequencia de derrotas", () => {
  const semRequeue = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, requeue: false, cooldown_s: 0 }, {
    snapshot: snapResultado("VICTORY"),
    agoraMs: 1000,
  });
  assert.equal(semRequeue.decisao.acao, "nada");
  assert.equal(semRequeue.decisao.motivo, "requeue-desligado");
  assert.equal(semRequeue.estado.fase, "parado");
  assert.equal(semRequeue.estado.partidas, 1);
  assert.equal(semRequeue.decisao.resultadoRegistrado, "vitoria");

  const limite = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, max_hour: 1, cooldown_s: 0 }, {
    snapshot: snapResultado("VICTORY", 400),
    agoraMs: 1000,
  });
  assert.equal(limite.decisao.acao, "parar");
  assert.equal(limite.estado.fase, "abortado");
  assert.equal(limite.estado.motivoParada, "limite-hora");
  assert.equal(limite.decisao.resultadoRegistrado, "vitoria");
  assert.equal(limite.estado.partidas, 1);
  assert.equal(limite.estado.finsMs.length, 1);

  const cfgDerrota = { ...CFG_AUTO, max_loss: 2, cooldown_s: 0, max_hour: 10 };
  const d1Arm = decidirAutoplay(estadoAutoplayInicial(), cfgDerrota, {
    snapshot: snapResultado("DEFEAT", 400),
    agoraMs: 1000,
  });
  assert.equal(d1Arm.decisao.acao, "esperar", "nunca clica PLAY AGAIN no mesmo tick do resultado");
  assert.equal(d1Arm.decisao.motivo, "cooldown pos-partida");
  assert.equal(d1Arm.decisao.esperaMs, DWELL_RESULTADO_MS);
  assert.equal(d1Arm.estado.derrotas, 1);
  assert.equal(d1Arm.estado.sequenciaDerrotas, 1);
  assert.equal(d1Arm.estado.fase, "cooldown");
  const d1 = decidirAutoplay(d1Arm.estado, cfgDerrota, {
    snapshot: snapResultado("DEFEAT", 400),
    agoraMs: 1000 + DWELL_RESULTADO_MS,
  });
  assert.equal(d1.decisao.acao, "clicar");
  assert.equal(d1.decisao.alvo, "play-again");
  assert.equal(d1.estado.derrotas, 1, "retry nao duplica contagem");
  assert.equal(d1.estado.sequenciaDerrotas, 1);
  assert.equal(d1.estado.fase, "na-fila");

  const entrePartidas = decidirAutoplay(d1.estado, cfgDerrota, {
    snapshot: snapTela({ guessPresente: true }),
    agoraMs: 4500,
  });
  assert.equal(entrePartidas.estado.fase, "em-partida");
  assert.equal(entrePartidas.estado.ultimoResultadoChave, null);
  const d2 = decidirAutoplay(entrePartidas.estado, cfgDerrota, {
    snapshot: snapResultado("DEFEAT", 520),
    agoraMs: 5000,
  });
  assert.equal(d2.decisao.acao, "parar");
  assert.equal(d2.estado.fase, "abortado");
  assert.equal(d2.estado.motivoParada, "sequencia-derrotas");
  assert.equal(d2.estado.derrotas, 2);
  assert.equal(d2.decisao.resultadoRegistrado, "derrota");

  const vitoria = decidirAutoplay(d1.estado, cfgDerrota, {
    snapshot: snapResultado("VICTORY", 520),
    agoraMs: 5000,
  });
  assert.equal(vitoria.estado.sequenciaDerrotas, 0);
  assert.equal(vitoria.estado.vitorias, 1);
  assert.equal(vitoria.estado.fase, "cooldown", "resultado arma dwell/cooldown antes do requeue");

  const semCorte = decidirAutoplay(estadoAutoplayInicial(), { ...cfgDerrota, max_loss: 0 }, {
    snapshot: snapResultado("DEFEAT", 400),
    agoraMs: 1000,
  });
  assert.notEqual(semCorte.estado.motivoParada, "sequencia-derrotas");
});

test("Autoplay: tela desconhecida aborta, pano limpa contador, pausa/retomada F7 e resumo", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const desconhecida = snapTela({ texto: "carregando", botoes: [] });
  // Antes da primeira tela conhecida (boot do app) tela desconhecida nao conta.
  let r = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: desconhecida, agoraMs: 1000 });
  assert.equal(r.decisao.acao, "esperar");
  assert.equal(r.estado.telasDesconhecidasSeguidas, 0);
  assert.equal(r.estado.viuTelaConhecida, false);
  let estado = r.estado;
  r = decidirAutoplay(estado, cfg, { snapshot: snapTela({ guessPresente: true }), agoraMs: 3000 });
  assert.equal(r.estado.telasDesconhecidasSeguidas, 0);
  assert.equal(r.estado.viuTelaConhecida, true);
  assert.equal(r.estado.fase, "em-partida");
  estado = r.estado;
  r = decidirAutoplay(estado, cfg, { snapshot: desconhecida, agoraMs: 4000 });
  assert.equal(r.estado.telasDesconhecidasSeguidas, 1);
  estado = r.estado;
  r = decidirAutoplay(estado, cfg, { snapshot: desconhecida, agoraMs: 5000 });
  estado = r.estado;
  assert.equal(r.estado.telasDesconhecidasSeguidas, 2);
  r = decidirAutoplay(estado, cfg, { snapshot: desconhecida, agoraMs: 6000 });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.estado.fase, "abortado");
  assert.equal(r.estado.motivoParada, "tela-desconhecida");

  const emCooldown: EstadoAutoplay = {
    ...estadoAutoplayInicial(),
    fase: "cooldown",
    cooldownAteMs: 5000,
    partidas: 2,
    vitorias: 1,
    derrotas: 1,
    sequenciaDerrotas: 1,
    finsMs: [1000, 2000],
    ultimoAlvo: "play-again",
    ultimaAcaoEm: 2000,
  };
  const pausado = pausarAutoplay(emCooldown);
  assert.equal(pausado.pausado, true);
  assert.equal(pausado.fase, "pausado");
  assert.equal(pausado.cooldownAteMs, 5000, "pausa preserva cooldown");
  const durantePausa = decidirAutoplay(pausado, cfg, { snapshot: snapLobby(), agoraMs: 6000 });
  assert.equal(durantePausa.decisao.acao, "nada");
  assert.equal(durantePausa.decisao.motivo, "autoplay pausado (F7)");
  assert.equal(durantePausa.estado.fase, "pausado");

  const retomado = retomarAutoplay(pausado);
  assert.equal(retomado.pausado, false);
  assert.equal(retomado.fase, "aguardando");
  assert.equal(retomado.cooldownAteMs, 0);
  assert.equal(retomado.ultimoAlvo, null);
  assert.equal(retomado.ultimaAcaoEm, null);
  assert.equal(retomado.partidas, 2);
  const aposRetomar = decidirAutoplay(retomado, cfg, { snapshot: snapLobby(), agoraMs: 6000 });
  assert.equal(aposRetomar.decisao.acao, "clicar");
  assert.equal(aposRetomar.decisao.alvo, "play");

  const abortado = pausarAutoplay({ ...emCooldown, fase: "abortado", motivoParada: "limite-hora" });
  assert.equal(retomarAutoplay(abortado).fase, "abortado");
  assert.equal(retomarAutoplay(abortado).pausado, true);

  const resumo = resumoAutoplay(emCooldown);
  assert.equal(resumo.fase, "cooldown");
  assert.equal(resumo.partidas, 2);
  assert.equal(resumo.partidasUltimaHora, 2);
  assert.equal(resumo.vitorias, 1);
  assert.equal(resumo.derrotas, 1);
  assert.equal(resumo.ultimoAlvo, "play-again");
  assert.equal(resumo.cooldownAteMs, 5000);
  assert.equal(emCooldown.finsMs.length, 2, "resumo nao muta");
});

test("Autoplay: falha de clique faz backoff exponencial (teto 3 s) e sucesso zera", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const r1 = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: snapLobby(), agoraMs: 1000 });
  assert.equal(r1.decisao.acao, "clicar");
  assert.equal(r1.estado.cliques, 1);

  const f1 = registrarFalhaClique(r1.estado, 1000, "timeout");
  assert.equal(f1.cliques, 0, "reverte contador de cliques da tentativa falha");
  assert.equal(f1.ultimoAlvo, null);
  assert.equal(f1.ultimaAcaoEm, null);
  assert.equal(f1.tentativasFalha, 1);
  assert.equal(f1.bloqueioAteMs, 1400);

  const durante = decidirAutoplay(f1, cfg, { snapshot: snapLobby(), agoraMs: 1200 });
  assert.equal(durante.decisao.acao, "esperar");
  assert.equal(durante.decisao.motivo, "aguardando backoff pos-falha de clique");
  assert.equal(durante.decisao.esperaMs, 200);
  assert.equal(durante.estado.cliques, 0);

  const depois = decidirAutoplay(f1, cfg, { snapshot: snapLobby(), agoraMs: 1400 });
  assert.equal(depois.decisao.acao, "clicar");
  assert.equal(depois.estado.cliques, 1);

  const f2 = registrarFalhaClique(depois.estado, 1400);
  assert.equal(f2.tentativasFalha, 2);
  assert.equal(f2.bloqueioAteMs, 1400 + 800);
  const f3 = registrarFalhaClique(f2, 2200);
  assert.equal(f3.tentativasFalha, 3);
  assert.equal(f3.bloqueioAteMs, 2200 + 1600);
  const f4 = registrarFalhaClique(f3, 3800);
  assert.equal(f4.tentativasFalha, 4);
  assert.equal(f4.bloqueioAteMs, 3800 + 3000, "teto de 3 s");
  const f5 = registrarFalhaClique(f4, 6800);
  assert.equal(f5.bloqueioAteMs, 6800 + 3000, "continua no teto");

  const ok = registrarSucessoClique(f5);
  assert.equal(ok.tentativasFalha, 0);
  assert.equal(ok.bloqueioAteMs, 0);

  // Falha no requeue volta fase "na-fila" para "aguardando" e re-tenta com backoff.
  const arm = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: snapResultado("VICTORY"), agoraMs: 1000 });
  const clique = decidirAutoplay(arm.estado, cfg, { snapshot: snapResultado("VICTORY"), agoraMs: 2800 });
  assert.equal(clique.decisao.acao, "clicar");
  assert.equal(clique.estado.fase, "na-fila");
  const falhou = registrarFalhaClique(clique.estado, 2800);
  assert.equal(falhou.fase, "aguardando");
  assert.equal(falhou.bloqueioAteMs, 3200);
});

test("Autoplay: persistencia serializa/restaura contadores, guarda de chave obsoleta e transitorios", () => {
  const agora = 1_000_000_000;
  const cfg = { ...CFG_AUTO, cooldown_s: 5 };
  let r = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapResultado("DEFEAT"),
    agoraMs: agora - 10_000,
  });
  r = decidirAutoplay(r.estado, cfg, { snapshot: snapTela({ guessPresente: true }), agoraMs: agora - 8_000 });
  r = decidirAutoplay(r.estado, cfg, {
    snapshot: snapResultado("VICTORY", 420),
    agoraMs: agora,
  });
  assert.equal(r.estado.vitorias, 1);
  assert.equal(r.estado.derrotas, 1);

  const salvo = serializarEstadoAutoplay({ ...r.estado, bloqueioAteMs: agora + 999, tentativasFalha: 2 }, agora);
  assert.equal(salvo.versao, 1);
  assert.equal(salvo.salvoEmMs, agora);
  assert.equal(salvo.estado.partidas, 2);

  const restaurado = restaurarEstadoAutoplay(salvo, agora + 5000);
  assert.equal(restaurado.partidas, 2);
  assert.equal(restaurado.vitorias, 1);
  assert.equal(restaurado.derrotas, 1);
  assert.equal(restaurado.finsMs.length, 2);
  assert.equal(restaurado.fase, "aguardando");
  assert.equal(restaurado.pausado, false);
  assert.equal(restaurado.motivoParada, null);
  assert.equal(restaurado.ultimoAlvo, null);
  assert.equal(restaurado.ultimaAcaoEm, null);
  assert.equal(restaurado.tentativasFalha, 0);
  assert.equal(restaurado.bloqueioAteMs, 0);
  assert.equal(restaurado.ultimoResultadoChave, r.estado.ultimoResultadoChave, "chave fresca evita dupla contagem");

  // Chave antiga (> 15 min) e descartada no restore.
  const antigo = restaurarEstadoAutoplay(salvo, agora + 16 * 60 * 1000);
  assert.equal(antigo.ultimoResultadoChave, null);
  // 16 min ainda conta na janela de 1 h; depois de 1 h sao podados.
  assert.equal(antigo.finsMs.length, 2);
  assert.equal(restaurarEstadoAutoplay(salvo, agora + 61 * 60 * 1000).finsMs.length, 0);
  // pausado continua pausado (respeita F7 persistido); nunca restaura "em-partida"/"abortado".
  const pausado = restaurarEstadoAutoplay(
    { versao: 1, salvoEmMs: agora, estado: { ...salvo.estado, pausado: true, fase: "em-partida" } },
    agora + 1000,
  );
  assert.equal(pausado.pausado, true);
  assert.equal(pausado.fase, "pausado");
  const abortado = restaurarEstadoAutoplay(
    { versao: 1, salvoEmMs: agora, estado: { ...salvo.estado, fase: "abortado", motivoParada: "limite-hora" } },
    agora + 1000,
  );
  assert.equal(abortado.fase, "aguardando");
  assert.equal(abortado.motivoParada, null);
  assert.equal(abortado.partidas, 2);
  // Lixo -> estado inicial; aceita tambem objeto plano sem wrapper (sem chave preservada).
  assert.deepEqual(restaurarEstadoAutoplay(null, agora), estadoAutoplayInicial());
  assert.deepEqual(restaurarEstadoAutoplay("x", agora), estadoAutoplayInicial());
  assert.deepEqual(restaurarEstadoAutoplay([], agora), estadoAutoplayInicial());
  const plano = restaurarEstadoAutoplay({ ...r.estado, ultimoResultadoChave: "k" }, agora);
  assert.equal(plano.ultimoResultadoChave, null);
  assert.equal(plano.partidas, 2);
});

function jogarPartidaLegit(
  estado: EstadoAutoplay,
  cfg: ConfigAutoplay,
  gameId: string,
  resultado: "vitoria" | "derrota",
  agoraMs: number,
): { pano: ReturnType<typeof decidirAutoplay>; fim: ReturnType<typeof decidirAutoplay> } {
  const pano = decidirAutoplay(estado, cfg, {
    snapshot: snapTela({ guessPresente: true }),
    gameState: { gameId },
    agoraMs,
  });
  const fim = decidirAutoplay(pano.estado, cfg, {
    snapshot: snapResultado(resultado === "vitoria" ? "VICTORY" : "DEFEAT"),
    gameState: { gameId },
    agoraMs: agoraMs + 1000,
  });
  return { pano, fim };
}

test("Modo legit: deveCederPartida por vitorias/partidas e so no Quickplay solo", () => {
  const base = estadoAutoplayInicial();
  const cfgV = { ...CFG_AUTO, legit: true, legit_mode: "vitorias" as const, legit_cada: 3 };
  assert.equal(deveCederPartida(cfgV, base), false);
  assert.equal(deveCederPartida({ ...cfgV, legit: false }, { ...base, legitVitoriasCiclo: 3 }), false);
  assert.equal(deveCederPartida({ ...cfgV, mode: "team" as const }, { ...base, legitVitoriasCiclo: 3 }), false);
  assert.equal(deveCederPartida(cfgV, { ...base, legitVitoriasCiclo: 2 }), false);
  assert.equal(deveCederPartida(cfgV, { ...base, legitVitoriasCiclo: 3 }), true);

  const cfgP = { ...CFG_AUTO, legit: true, legit_mode: "partidas" as const, legit_cada: 3 };
  assert.equal(deveCederPartida(cfgP, base), false);
  assert.equal(deveCederPartida(cfgP, { ...base, legitPartidasCiclo: 1 }), false);
  assert.equal(deveCederPartida(cfgP, { ...base, legitPartidasCiclo: 2 }), true);
  assert.equal(deveCederPartida({ ...cfgP, legit_cada: 1 }, base), true);
});

test("Humanizer: sortearPontoCedido cai entre 1500 e 4500 km e fica dentro do globo", () => {
  const alvo = { lat: -2.4509, lng: 29.091 };
  for (const r of [0, 0.25, 0.5, 0.75, 0.9999]) {
    const p = sortearPontoCedido(alvo.lat, alvo.lng, rngConst(r));
    assert.ok(p.offsetM >= CEDIDO_OFFSET_MIN_M && p.offsetM <= CEDIDO_OFFSET_MAX_M);
    const dist = haversineM(alvo, { lat: p.lat, lng: p.lng });
    assert.ok(dist > 1_400_000 && dist <= 4_700_000, `dist ${dist}`);
    assert.ok(Number.isFinite(p.lat) && Math.abs(p.lat) <= 90);
    assert.ok(Number.isFinite(p.lng) && Math.abs(p.lng) <= 180);
  }
  const a = sortearPontoCedido(alvo.lat, alvo.lng, rngSeq(0.1, 0.2));
  const b = sortearPontoCedido(alvo.lat, alvo.lng, rngSeq(0.1, 0.2));
  assert.deepEqual(a, b, "deterministico com o mesmo rng");
  const polo = sortearPontoCedido(89, 10, rngSeq(0.5, 0.999));
  assert.ok(Number.isFinite(polo.lat) && Math.abs(polo.lat) <= 90);
  assert.ok(haversineM({ lat: 89, lng: 10 }, { lat: polo.lat, lng: polo.lng }) > 1_000_000, "rumo refletido perto do polo");
});

test("Modo legit (vitorias): cede apos N vitorias, mantem decisao no rejoin e zera ciclo", () => {
  const cfg = { ...CFG_AUTO, legit: true, legit_mode: "vitorias" as const, legit_cada: 3, cooldown_s: 0 };
  let estado = estadoAutoplayInicial();
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, false);

  let m = jogarPartidaLegit(estado, cfg, "g1", "vitoria", 1_000);
  assert.equal(m.pano.estado.legitPartidaCedida, false);
  assert.equal(m.pano.estado.legitPartidaChave, "g:g1");
  estado = m.fim.estado;
  assert.equal(estado.legitVitoriasCiclo, 1);
  assert.equal(estado.legitPartidasCiclo, 1);
  assert.equal(estado.legitCedidas, 0);
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, false);

  m = jogarPartidaLegit(estado, cfg, "g2", "vitoria", 5_000);
  estado = m.fim.estado;
  assert.equal(estado.legitVitoriasCiclo, 2);
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, false);

  m = jogarPartidaLegit(estado, cfg, "g3", "vitoria", 9_000);
  estado = m.fim.estado;
  assert.equal(estado.legitVitoriasCiclo, 3);
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, true, "projeta a proxima partida como cedida");

  // Partida cedida: decisao travada por gameId (rejoin nao recalcula).
  const panoCedido = decidirAutoplay(estado, cfg, {
    snapshot: snapTela({ guessPresente: true }),
    gameState: { gameId: "g4" },
    agoraMs: 13_000,
  });
  assert.equal(panoCedido.estado.legitPartidaChave, "g:g4");
  assert.equal(panoCedido.estado.legitPartidaCedida, true);
  assert.equal(resumoAutoplay(panoCedido.estado, cfg).legitCedendo, true);
  const rejoin = decidirAutoplay(panoCedido.estado, cfg, {
    snapshot: snapTela({ guessPresente: true }),
    gameState: { gameId: "g4" },
    agoraMs: 14_000,
  });
  assert.equal(rejoin.estado.legitPartidaCedida, true, "mesmo gameId mantem a decisao");
  assert.equal(rejoin.estado.cliques, panoCedido.estado.cliques);

  const fimCedido = decidirAutoplay(rejoin.estado, cfg, {
    snapshot: snapResultado("DEFEAT"),
    gameState: { gameId: "g4" },
    agoraMs: 20_000,
  });
  estado = fimCedido.estado;
  assert.equal(fimCedido.decisao.resultadoRegistrado, "derrota");
  assert.equal(estado.legitCedidas, 1);
  assert.equal(estado.legitVitoriasCiclo, 0);
  assert.equal(estado.legitPartidasCiclo, 0);
  assert.equal(estado.legitPartidaChave, null);
  assert.equal(estado.legitPartidaCedida, false);
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, false, "ciclo novo nao cede de imediato");

  // Derrota natural nao zera o ciclo de vitorias.
  let s = estadoAutoplayInicial();
  const cfg2 = { ...cfg, legit_cada: 2 };
  s = jogarPartidaLegit(s, cfg2, "h1", "vitoria", 1_000).fim.estado;
  s = jogarPartidaLegit(s, cfg2, "h2", "derrota", 5_000).fim.estado;
  assert.equal(s.legitVitoriasCiclo, 1);
  assert.equal(s.legitPartidasCiclo, 2);
  assert.equal(resumoAutoplay(s, cfg2).legitCedendo, false);
  s = jogarPartidaLegit(s, cfg2, "h3", "vitoria", 9_000).fim.estado;
  assert.equal(s.legitVitoriasCiclo, 2);
  assert.equal(s.legitPartidasCiclo, 3);
  assert.equal(resumoAutoplay(s, cfg2).legitCedendo, true);
  assert.equal(jogarPartidaLegit(s, cfg2, "h4", "derrota", 13_000).pano.estado.legitPartidaCedida, true);
});

test("Modo legit (partidas): cede a N-esima partida; team e legit desligado nao avancam ciclo", () => {
  const cfg = { ...CFG_AUTO, legit: true, legit_mode: "partidas" as const, legit_cada: 3, cooldown_s: 0 };
  let estado = estadoAutoplayInicial();
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, false);

  let m = jogarPartidaLegit(estado, cfg, "p1", "vitoria", 1_000);
  assert.equal(m.pano.estado.legitPartidaCedida, false);
  estado = m.fim.estado;
  assert.equal(estado.legitPartidasCiclo, 1);
  assert.equal(estado.legitVitoriasCiclo, 1);
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, false);

  m = jogarPartidaLegit(estado, cfg, "p2", "derrota", 5_000);
  assert.equal(m.pano.estado.legitPartidaCedida, false);
  estado = m.fim.estado;
  assert.equal(estado.legitPartidasCiclo, 2);
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, true, "3a partida do ciclo sera cedida");

  m = jogarPartidaLegit(estado, cfg, "p3", "derrota", 9_000);
  assert.equal(m.pano.estado.legitPartidaCedida, true);
  estado = m.fim.estado;
  assert.equal(estado.legitCedidas, 1);
  assert.equal(estado.legitPartidasCiclo, 0);
  assert.equal(estado.legitVitoriasCiclo, 0);
  assert.equal(resumoAutoplay(estado, cfg).legitCedendo, false);

  const cfgTeam = { ...cfg, mode: "team" as const };
  assert.equal(deveCederPartida(cfgTeam, { ...estado, legitPartidasCiclo: 99 }), false);
  let t = estadoAutoplayInicial();
  for (const [i, id] of ["t1", "t2"].entries()) {
    const tm = jogarPartidaLegit(t, cfgTeam, id, "vitoria", 1_000 + i * 4_000);
    assert.equal(tm.pano.estado.legitPartidaCedida, false);
    t = tm.fim.estado;
  }
  assert.equal(t.legitVitoriasCiclo, 0);
  assert.equal(t.legitPartidasCiclo, 0);
  assert.equal(t.legitCedidas, 0);
  assert.equal(resumoAutoplay(t, cfgTeam).legitCedendo, false);

  const off = jogarPartidaLegit(estadoAutoplayInicial(), CFG_AUTO, "o1", "vitoria", 1_000).fim.estado;
  assert.equal(off.legitVitoriasCiclo, 0);
  assert.equal(off.legitPartidasCiclo, 0);
  assert.equal(off.legitCedidas, 0);

  const cfg1 = { ...cfg, legit_cada: 1 };
  const um = jogarPartidaLegit(estadoAutoplayInicial(), cfg1, "u1", "derrota", 1_000);
  assert.equal(um.pano.estado.legitPartidaCedida, true);
  const depoisUm = um.fim.estado;
  assert.equal(depoisUm.legitCedidas, 1);
  assert.equal(resumoAutoplay(depoisUm, cfg1).legitCedendo, true, "cada=1 cede toda partida");
});

test("Modo legit: restore sanitiza contadores e zera a decisao transitoria", () => {
  const agora = 2_000_000_000;
  const estado: EstadoAutoplay = {
    ...estadoAutoplayInicial(),
    legitVitoriasCiclo: 2,
    legitPartidasCiclo: 5,
    legitCedidas: 3,
    legitPartidaCedida: true,
    legitPartidaChave: "g:x",
    fase: "em-partida",
  };
  const salvo = serializarEstadoAutoplay(estado, agora);
  const restaurado = restaurarEstadoAutoplay(salvo, agora + 1000);
  assert.equal(restaurado.legitVitoriasCiclo, 2);
  assert.equal(restaurado.legitPartidasCiclo, 5);
  assert.equal(restaurado.legitCedidas, 3);
  assert.equal(restaurado.legitPartidaCedida, false);
  assert.equal(restaurado.legitPartidaChave, null);
  assert.equal(restaurado.fase, "aguardando");
  const lixo = restaurarEstadoAutoplay(
    {
      versao: 1,
      salvoEmMs: agora,
      estado: { ...estadoAutoplayInicial(), legitVitoriasCiclo: -1, legitPartidasCiclo: "x", legitCedidas: 2.9 },
    },
    agora + 1000,
  );
  assert.equal(lixo.legitVitoriasCiclo, 0);
  assert.equal(lixo.legitPartidasCiclo, 0);
  assert.equal(lixo.legitCedidas, 2);
});

test("Autoplay: guarda para ranked/competitive/battle royale e modo nao suportado", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const rankedRota = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapTela({ rota: "/steam/competitive", texto: "COMPETITIVE" }),
    agoraMs: 1_000,
  });
  assert.equal(rankedRota.decisao.acao, "parar");
  assert.equal(rankedRota.decisao.motivo, "modo-ranked");
  assert.equal(rankedRota.estado.fase, "abortado");

  const rankedWs = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapTela({ rota: "/steam/lobby", texto: "VICTORY", botoes: [botaoTela("PLAY AGAIN", 400, 300)] }),
    gameState: { ranqueado: true, modo: "solo-duel", gameId: "r1" },
    agoraMs: 1_000,
  });
  assert.equal(rankedWs.decisao.acao, "parar");
  assert.equal(rankedWs.decisao.motivo, "modo-ranked");
  assert.equal(rankedWs.estado.partidas, 0, "nao registra resultado de partida ranked");

  const modoOutro = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapTela({ texto: "lobby" }),
    gameState: { modo: "outro" },
    agoraMs: 1_000,
  });
  assert.equal(modoOutro.decisao.acao, "parar");
  assert.equal(modoOutro.decisao.motivo, "modo-nao-suportado");

  const conhecido = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapLobby(),
    agoraMs: 1_000,
  });
  const desconhecidaRanked = decidirAutoplay(conhecido.estado, cfg, {
    snapshot: snapTela({ rota: "/steam/algum-lugar", texto: "PLAY RANKED DUELS", botoes: [] }),
    agoraMs: 2_000,
  });
  assert.equal(desconhecidaRanked.decisao.acao, "parar");
  assert.equal(desconhecidaRanked.decisao.motivo, "modo-ranked");

  const home = decidirAutoplay(conhecido.estado, cfg, {
    snapshot: snapTela({
      rota: "/steam/home",
      texto: "COMPETITIVE World Quickplay",
      botoes: [botaoTela("Quickplay", 0, 733, { largura: 120, altura: 40 })],
    }),
    agoraMs: 2_000,
  });
  assert.equal(home.decisao.acao, "clicar");
  assert.equal(home.decisao.alvo, "quickplay");

  const quickplay = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapTela({
      rota: "/steam/quickplay",
      texto: "SELECT GAME MODE Unranked SOLO DUELS Unranked TEAM DUELS",
      botoes: [
        botaoTela("SELECT", 990, 820, { contexto: "Unranked SOLO DUELS SELECT" }),
        botaoTela("SELECT", 1390, 820, { contexto: "Unranked TEAM DUELS SELECT" }),
      ],
    }),
    gameState: { ranqueado: false, modo: "solo-duel" },
    agoraMs: 1_000,
  });
  assert.equal(quickplay.decisao.acao, "clicar");
  assert.equal(quickplay.decisao.alvo, "select");

  const lobbyRanked = decidirAutoplay(conhecido.estado, cfg, {
    snapshot: snapTela({
      rota: "/steam/lobby",
      texto: "RANKED DUELS",
      botoes: [botaoTela("PLAY", 100, 100, { contexto: "RANKED SOLO" })],
    }),
    agoraMs: 5_000,
  });
  assert.equal(lobbyRanked.decisao.acao, "parar");
  assert.equal(lobbyRanked.decisao.motivo, "modo-ranked");
  const lobbyQuick = decidirAutoplay(conhecido.estado, cfg, {
    snapshot: snapTela({
      rota: "/steam/lobby",
      texto: "UNRANKED SOLO DUELS",
      botoes: [botaoTela("PLAY", 100, 100, { contexto: "SOLO DUELS" })],
    }),
    agoraMs: 5_000,
  });
  assert.equal(lobbyQuick.decisao.acao, "clicar");
  assert.equal(lobbyQuick.decisao.alvo, "play");
});

test("Autoplay: Quickplay em /steam/quickplay/* nao e confundido com Competitive da sidebar (ao vivo 24/12)", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const selecao = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapTela({
      rota: "/steam/quickplay",
      texto: "SELECT GAME MODE Unranked SOLO DUELS Unranked TEAM DUELS Daily challenge Competitive World Quickplay",
      botoes: [
        botaoTela("SELECT", 1029, 828, { contexto: "Unranked SOLO DUELS Test your skills SELECT" }),
        botaoTela("SELECT", 1427, 828, { contexto: "Unranked TEAM DUELS Join forces SELECT" }),
      ],
    }),
    agoraMs: 1_000,
  });
  assert.equal(selecao.decisao.acao, "clicar");
  assert.equal(selecao.decisao.alvo, "select");

  // Transicao real: /steam/quickplay/duels carrega com a sidebar (texto tem
  // "Competitive") e sem botao PLAY por ~1 s; antes a guarda abortava aqui.
  const carregando = decidirAutoplay(selecao.estado, cfg, {
    snapshot: snapTela({
      rota: "/steam/quickplay/duels",
      texto:
        "GeoGuessr Singleplayer Multiplayer Party COMMUNITY SHOP PlayerOne Subscribe to play without limits! Getting started Daily challenge Competitive World Quickplay",
      botoes: [botaoTela("Quickplay", 40, 729)],
    }),
    gameState: { ranqueado: false, modo: "desconhecido" },
    agoraMs: 2_000,
  });
  assert.equal(carregando.decisao.acao, "esperar");
  assert.notEqual(carregando.decisao.acao, "parar");
  assert.equal(carregando.estado.fase, "aguardando");
  assert.equal(carregando.estado.motivoParada, null);

  const lobby = decidirAutoplay(carregando.estado, cfg, {
    snapshot: snapTela({
      rota: "/steam/quickplay/duels",
      texto:
        "0% Win ratio 0% Guessed first SUBSCRIBE TO PLAY WITHOUT LIMITS! VIEW PLANS PLAY Daily challenge Competitive World Quickplay",
      botoes: [botaoTela("PLAY", 1778, 367, { contexto: "Quickplay" })],
    }),
    gameState: { ranqueado: false, modo: "solo-duel" },
    agoraMs: 3_000,
  });
  assert.equal(lobby.decisao.acao, "clicar");
  assert.equal(lobby.decisao.alvo, "play");
  assert.equal(lobby.decisao.tela, "lobby");

  // Sinal explicito continua valendo mesmo dentro de rota quickplay.
  const rankedDentro = decidirAutoplay(carregando.estado, cfg, {
    snapshot: snapTela({ rota: "/steam/quickplay/duels", texto: "RANKED SOLO DUELS" }),
    gameState: { ranqueado: true, modo: "solo-duel" },
    agoraMs: 4_000,
  });
  assert.equal(rankedDentro.decisao.acao, "parar");
  assert.equal(rankedDentro.decisao.motivo, "modo-ranked");

  // Sidebar real do Steam Edition (ao vivo 24/12): "Competitive GET RANKED
  // SUBSCRIBERS ONLY" em toda tela, inclusive /steam/quickplay e /daily-challenges.
  const sidebarLive = "Daily challenge new in 9 hr Competitive GET RANKED GET RANKED SUBSCRIBERS ONLY World Quickplay";
  const selecaoSidebar = decidirAutoplay(estadoAutoplayInicial(), cfg, {
    snapshot: snapTela({
      rota: "/steam/quickplay",
      texto: `SELECT GAME MODE Unranked SOLO DUELS Unranked TEAM DUELS ${sidebarLive}`,
      botoes: [
        botaoTela("SELECT", 1029, 828, { contexto: "Unranked SOLO DUELS Test your skills SELECT" }),
        botaoTela("SELECT", 1427, 828, { contexto: "Unranked TEAM DUELS Join forces SELECT" }),
      ],
    }),
    agoraMs: 1_000,
  });
  assert.equal(selecaoSidebar.decisao.acao, "clicar");
  assert.equal(selecaoSidebar.decisao.alvo, "select");

  const dailySidebar = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, mode: "daily", cooldown_s: 0 }, {
    snapshot: snapTela({
      rota: "/daily-challenges",
      texto: `DAILY CHALLENGE 5 rounds FREE ${sidebarLive}`,
      botoes: [botaoTela("PLAY", 300, 500, { href: "/challenge/abc123?autoJoin=1" })],
    }),
    agoraMs: 1_000,
  });
  assert.equal(dailySidebar.decisao.acao, "clicar");
  assert.equal(dailySidebar.decisao.alvo, "play");
});

test("Autoplay Team Duels 2v2 (ao vivo 24/12): REJOIN por baixo da partida, resumo de rodada, lobby e FIND TEAMMATE", () => {
  const cfgTeam = { ...CFG_AUTO, mode: "team" as const, cooldown_s: 0 };

  // Partida em andamento no Team Duels: o lobby fica montado por baixo com
  // REJOIN/FIND TEAMMATE e o HUD da partida tem GUESS + pano.
  const emPartida = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto:
      "UNRANKED TEAM DUELS *** REMOVE PlayerOne REJOIN FIND TEAMMATE 4257 ***/Del x2 x2 4916 Teleport to teammate",
    botoes: [
      botaoTela("REJOIN", 284, 624),
      botaoTela("FIND TEAMMATE", 284, 680),
      botaoTela("GUESS", 1581, 1031),
    ],
    guessPresente: true,
  });
  assert.equal(classificarTela(emPartida), "pano");
  const decisaoPartida = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, { snapshot: emPartida, agoraMs: 1_000 });
  assert.equal(decisaoPartida.decisao.acao, "nada");
  assert.equal(decisaoPartida.estado.fase, "em-partida");

  // Resumo de rodada (sem mapa/guess no snapshot): ainda e partida em curso,
  // nao tela de rejoin.
  const resumoRodada = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "REJOIN FIND TEAMMATE Round 5 28 km 1,087 km 4926 4926 x2.0 4290",
    botoes: [botaoTela("REJOIN", 284, 624), botaoTela("FIND TEAMMATE", 284, 680)],
  });
  assert.equal(classificarTela(resumoRodada), "pano");

  // Resultado real do Team Duels: VICTORY espacado + "Play again".
  const resultado = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "V I C T O R Y ! Breakdown Replay Report Player Play again UNRANKED TEAM DUELS *** PlayerOne",
    botoes: [botaoTela("Play again", 1434, 707)],
  });
  assert.equal(classificarTela(resultado), "resultado");
  assert.equal(detectarResultado(resultado), "vitoria");

  // Lobby em carregamento lento (sem PLAY ainda): rota + FIND TEAMMATE/UNRANKED
  // TEAM DUELS reconhece lobby e nao aborta por tela-desconhecida.
  const lobbyCarregando = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "UNRANKED TEAM DUELS + PlayerOne PLAY FIND TEAMMATE",
    botoes: [botaoTela("FIND TEAMMATE", 284, 680)],
  });
  assert.equal(classificarTela(lobbyCarregando), "lobby");

  // Sem companheiro (sem REMOVE): clica FIND TEAMMATE primeiro.
  const semTeammate = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, { snapshot: lobbyCarregando, agoraMs: 1_000 });
  assert.equal(semTeammate.decisao.acao, "clicar");
  assert.equal(semTeammate.decisao.alvo, "find-teammate");
  assert.deepEqual(semTeammate.decisao.ponto, { x: 334, y: 700 });

  // Repetir FIND TEAMMATE respeita o intervalo de 3 s.
  const repetir = decidirAutoplay(semTeammate.estado, cfgTeam, { snapshot: lobbyCarregando, agoraMs: 2_500 });
  assert.equal(repetir.decisao.acao, "esperar");

  // Com companheiro (REMOVE) e PLAY: clica PLAY.
  const comTeammate = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "UNRANKED TEAM DUELS *** REMOVE PlayerOne PLAY FIND TEAMMATE",
    botoes: [
      botaoTela("REMOVE", 1499, 783),
      botaoTela("PLAY", 284, 624, { contexto: "UNRANKED TEAM DUELS *** PlayerOne PLAY FIND TEAMMATE" }),
      botaoTela("FIND TEAMMATE", 284, 680, { contexto: "UNRANKED TEAM DUELS *** PlayerOne PLAY FIND TEAMMATE" }),
    ],
  });
  assert.equal(classificarTela(comTeammate), "lobby");
  const decidido = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, { snapshot: comTeammate, agoraMs: 1_000 });
  assert.equal(decidido.decisao.acao, "clicar");
  assert.equal(decidido.decisao.alvo, "play");

  // Overlay "Waiting for teammate": aguarda em vez de clicar PLAY de novo.
  const esperando = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "UNRANKED TEAM DUELS Waiting for teammate Teammate. PlayerOne REMEMBER",
    botoes: [
      botaoTela("REMOVE", 1499, 783),
      botaoTela("PLAY", 284, 624, { contexto: "UNRANKED TEAM DUELS" }),
      botaoTela("FIND TEAMMATE", 284, 680, { contexto: "UNRANKED TEAM DUELS" }),
    ],
  });
  assert.equal(classificarTela(esperando), "lobby");
  const aguardando = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, { snapshot: esperando, agoraMs: 1_000 });
  assert.equal(aguardando.decisao.acao, "esperar");
  assert.match(aguardando.decisao.motivo, /companheiro/);

  // O WS pode marcar emFila enquanto o overlay "Waiting for teammate" espera o
  // companheiro; nesse caso nao pode cair no timeout generico de fila.
  const aguardandoWs = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, {
    snapshot: esperando,
    gameState: { emFila: true },
    agoraMs: 1_000,
  });
  assert.equal(aguardandoWs.decisao.acao, "esperar");
  assert.match(aguardandoWs.decisao.motivo, /companheiro/);
  assert.equal(aguardandoWs.estado.filaDesdeMs, null);

  // Lobby zera o relogio de fila acumulado do FIND TEAMMATE.
  const comFilaAntiga: EstadoAutoplay = {
    ...estadoAutoplayInicial(),
    fase: "na-fila",
    filaDesdeMs: 500,
    ultimoAlvo: "find-teammate",
    ultimaAcaoEm: 400,
  };
  const lobbyDepoisFila = decidirAutoplay(comFilaAntiga, cfgTeam, { snapshot: lobbyCarregando, agoraMs: 5_000 });
  assert.equal(lobbyDepoisFila.decisao.acao, "clicar");
  assert.equal(lobbyDepoisFila.decisao.alvo, "find-teammate");
  assert.equal(lobbyDepoisFila.estado.filaDesdeMs, null);

  // Solo continua clicando PLAY direto (sem passar por FIND TEAMMATE).
  const soloLobby = snapTela({
    rota: "/steam/quickplay/duels",
    texto: "UNRANKED SOLO DUELS PlayerOne PLAY FIND TEAMMATE",
    botoes: [
      botaoTela("PLAY", 284, 624, { contexto: "UNRANKED SOLO DUELS" }),
      botaoTela("FIND TEAMMATE", 284, 680, { contexto: "UNRANKED SOLO DUELS" }),
    ],
  });
  const soloDecidido = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, cooldown_s: 0 }, {
    snapshot: soloLobby,
    agoraMs: 1_000,
  });
  assert.equal(soloDecidido.decisao.acao, "clicar");
  assert.equal(soloDecidido.decisao.alvo, "play");
});

test("Autoplay Competitive (ao vivo 24/12): card GET RANKED, /multiplayer/duels, rodadas e PLAY NEXT DUEL", () => {
  const cfgComp = { ...CFG_AUTO, mode: "competitive" as const, cooldown_s: 0, max_hour: 20 };

  // Home: card "Competitive GET RANKED" aponta para /multiplayer/duels.
  const home = snapTela({
    rota: "/steam/home",
    texto: "GeoGuessr Singleplayer Multiplayer Party Daily challenge Competitive GET RANKED World Quickplay",
    botoes: [
      botaoTela("Competitive GET RANKED", 600, 500, { href: "/multiplayer/duels" }),
      botaoTela("Quickplay", 400, 500, { href: "/steam/quickplay" }),
    ],
  });
  assert.equal(classificarTela(home), "home");
  const doHome = decidirAutoplay(estadoAutoplayInicial(), cfgComp, { snapshot: home, agoraMs: 1_000 });
  assert.equal(doHome.decisao.acao, "clicar");
  assert.equal(doHome.decisao.alvo, "competitive");
  assert.deepEqual(doHome.decisao.ponto, { x: 650, y: 520 });

  // Transicao: /multiplayer/duels carrega com "Competitive" na sidebar e sem
  // PLAY; no modo competitive nao aborta. Solo/daily continuam bloqueando.
  const carregando = snapTela({
    rota: "/multiplayer/duels",
    texto:
      "GeoGuessr Singleplayer Multiplayer Party COMMUNITY SHOP Daily challenge Competitive GET RANKED World Quickplay",
  });
  const noCarregando = decidirAutoplay(doHome.estado, cfgComp, { snapshot: carregando, agoraMs: 2_000 });
  assert.notEqual(noCarregando.decisao.acao, "parar");
  const soloBloqueia = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, cooldown_s: 0 }, {
    snapshot: carregando,
    agoraMs: 2_000,
    gameState: { modo: "solo-duel", ranqueado: true },
  });
  assert.equal(soloBloqueia.decisao.acao, "parar");
  assert.equal(soloBloqueia.decisao.motivo, "modo-ranked");
  const dailyBloqueia = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, mode: "daily", cooldown_s: 0 }, {
    snapshot: carregando,
    agoraMs: 2_000,
  });
  assert.equal(dailyBloqueia.decisao.motivo, "modo-ranked");
  // Battle Royale e Quickplay continuam fora do competitive.
  const royale = decidirAutoplay(estadoAutoplayInicial(), cfgComp, {
    snapshot: snapTela({
      rota: "/battle-royale/abc",
      texto: "BATTLE ROYALE",
      botoes: [botaoTela("PLAY", 1, 1)],
    }),
    agoraMs: 2_000,
  });
  assert.equal(royale.decisao.motivo, "modo-ranked");
  const quickplayNoComp = decidirAutoplay(estadoAutoplayInicial(), cfgComp, {
    snapshot: snapTela({ rota: "/steam/quickplay/duels", texto: "PLAY", botoes: [botaoTela("PLAY", 284, 624)] }),
    agoraMs: 2_000,
  });
  assert.equal(quickplayNoComp.decisao.motivo, "modo-nao-suportado");

  // Lobby real do duels: "DUELS Play 3 duels to get ranked ... PLAY ... UNRANKED".
  const lobby = snapTela({
    rota: "/multiplayer/duels",
    texto:
      "DUELS Play 3 duels to get ranked PlayerOne Unknown player DUEL 1 DUEL 2 DUEL 3 PLAY RANKS CHAMPION MASTER GOLD SILVER BRONZE UNRANKED",
    botoes: [botaoTela("PLAY", 960, 900)],
  });
  assert.equal(classificarTela(lobby), "lobby");
  const doLobby = decidirAutoplay(estadoAutoplayInicial(), cfgComp, { snapshot: lobby, agoraMs: 3_000 });
  assert.equal(doLobby.decisao.acao, "clicar");
  assert.equal(doLobby.decisao.alvo, "play");
  assert.equal(doLobby.decisao.motivo, "entrar na fila competitive");

  // Duels ranqueados: mesmo com isRated/ranqueado e texto RANKED nao aborta.
  const emDuel = snapTela({
    rota: "/multiplayer/duels",
    texto:
      "PlayerOne 6000 HP Round 1 15 Competitive RANKED DUEL 1 DUEL 2 DUEL 3",
    botoes: [botaoTela("GUESS", 1600, 1030)],
    guessPresente: true,
  });
  assert.equal(classificarTela(emDuel), "pano");
  const noDuel = decidirAutoplay(estadoAutoplayInicial(), cfgComp, {
    snapshot: emDuel,
    gameState: { modo: "solo-duel", ranqueado: true },
    agoraMs: 4_000,
  });
  assert.equal(noDuel.decisao.acao, "nada");
  assert.equal(noDuel.estado.fase, "em-partida");
  const textoRanked = decidirAutoplay(estadoAutoplayInicial(), cfgComp, {
    snapshot: snapTela({ rota: "/multiplayer/duels", texto: "COMPETITIVE GET RANKED 1V1 DUELS" }),
    gameState: { modo: "solo-duel", ranqueado: true },
    agoraMs: 4_000,
  });
  assert.notEqual(textoRanked.decisao.acao, "parar");

  // Resumo de rodada no /multiplayer/duels (sem mapa/guess ainda) e pano, nao rejoin.
  const resumoRodada = snapTela({
    rota: "/multiplayer/duels",
    texto: "Round 1 3 km 6.1 km 4984 0 4984 4984 x3.0 4290",
    botoes: [botaoTela("REJOIN", 900, 700)],
  });
  assert.equal(classificarTela(resumoRodada), "pano");

  // Resultado do duelo: VICTORY/DEFEAT + PLAY NEXT DUEL (sem PLAY AGAIN).
  const resultado = snapTela({
    rota: "/multiplayer/duels",
    texto:
      "POST-GAME CLOSE VICTORY! VICTORY! PlayerOne 1ST geotraveler42 2ND DUEL 1 DUEL 2 DUEL 3 PLAY NEXT DUEL GAME SUMMARY RANKS CHAMPION MASTER GOLD SILVER BRONZE UNRANKED",
    botoes: [
      botaoTela("CLOSE", 1852, 24, { largura: 44, altura: 44 }),
      botaoTela("PLAY NEXT DUEL", 751, 945, { largura: 256, altura: 42 }),
      botaoTela("GAME SUMMARY", 801, 999, { largura: 155, altura: 37 }),
    ],
  });
  assert.equal(classificarTela(resultado), "resultado");
  assert.equal(detectarResultado(resultado), "vitoria");
  const r1 = decidirAutoplay(estadoAutoplayInicial(), cfgComp, { snapshot: resultado, agoraMs: 10_000 });
  assert.equal(r1.estado.fase, "cooldown");
  assert.equal(r1.decisao.resultadoRegistrado, "vitoria");
  assert.equal(r1.estado.partidas, 1);
  assert.equal(r1.estado.vitorias, 1);
  const r2 = decidirAutoplay(r1.estado, cfgComp, { snapshot: resultado, agoraMs: 12_000 });
  assert.equal(r2.decisao.acao, "clicar");
  assert.equal(r2.decisao.alvo, "play-again");
  assert.deepEqual(r2.decisao.ponto, { x: 879, y: 966 });

  // Derrota no duelo tambem segue para PLAY NEXT DUEL (serie de 3 duelos).
  const derrota = snapTela({
    rota: "/multiplayer/duels",
    texto:
      "POST-GAME CLOSE DEFEAT! DEFEAT! MerryPeninsula876 1ST PlayerOne 2ND DUEL 1 DUEL 2 DUEL 3 PLAY NEXT DUEL GAME SUMMARY RANKS UNRANKED",
    botoes: [botaoTela("PLAY NEXT DUEL", 751, 945, { largura: 256, altura: 42 })],
  });
  assert.equal(detectarResultado(derrota), "derrota");
  const d1 = decidirAutoplay(estadoAutoplayInicial(), cfgComp, { snapshot: derrota, agoraMs: 20_000 });
  assert.equal(d1.decisao.resultadoRegistrado, "derrota");
  const d2 = decidirAutoplay(d1.estado, cfgComp, { snapshot: derrota, agoraMs: 22_000 });
  assert.equal(d2.decisao.acao, "clicar");
  assert.equal(d2.decisao.alvo, "play-again");
});

test("Autoplay Competitive: pos-placement JOIN DIVISION -> CONTINUE -> liga para com competitive-liga", () => {
  const cfgComp = { ...CFG_AUTO, mode: "competitive" as const, cooldown_s: 0, max_hour: 20 };

  // Fim da serie de 3 duelos (placement): "Welcome to the solo league! BRONZE I JOIN DIVISION".
  const boasVindas = snapTela({
    rota: "/multiplayer/duels",
    texto: "POST-GAME Welcome to the solo league! BRONZE I JOIN DIVISION",
    botoes: [botaoTela("JOIN DIVISION", 901, 690, { largura: 117, altura: 33 })],
  });
  assert.equal(telaLigaCompetitive(boasVindas), true);
  assert.equal(classificarTela(boasVindas), "liga");
  const r1 = decidirAutoplay(estadoAutoplayInicial(), cfgComp, { snapshot: boasVindas, agoraMs: 1_000 });
  assert.equal(r1.decisao.acao, "clicar");
  assert.equal(r1.decisao.alvo, "join-division");
  assert.equal(r1.decisao.motivo, "entrar na divisao competitive");
  assert.deepEqual(r1.decisao.ponto, { x: 959.5, y: 706.5 });

  // Modal "You have qualified for BRONZE I ... Access granted ... CONTINUE".
  const modal = snapTela({
    rota: "/multiplayer/duels",
    texto:
      "POST-GAME Access granted to new features! You have qualified for BRONZE I PlayerOne SUBSCRIBE TO PLAY Leaderboard THIS WEEK ENDS IN 03:08:28:44 CONTINUE",
    botoes: [
      botaoTela("SUBSCRIBE TO PLAY", 470, 857, { href: "/steam/subscribe?source=free-placement-placed-new" }),
      botaoTela("CONTINUE", 893, 775, { largura: 135, altura: 47 }),
    ],
  });
  assert.equal(classificarTela(modal), "liga");
  const r2 = decidirAutoplay(r1.estado, cfgComp, { snapshot: modal, agoraMs: 5_000 });
  assert.equal(r2.decisao.acao, "clicar");
  assert.equal(r2.decisao.alvo, "continue");

  // Pagina da liga depois do CONTINUE: qualified + Leaderboard + SUBSCRIBE TO
  // PLAY, sem JOIN DIVISION/CONTINUE -> conta free sem duelos, para claro.
  const paginaLiga = snapTela({
    rota: "/multiplayer/duels",
    texto:
      "You have qualified for BRONZE I PlayerOne SUBSCRIBE TO PLAY Leaderboard THIS WEEK ENDS IN NAME WIN STREAK GAMES PLAYED WINS POINTS View plans",
    botoes: [
      botaoTela("SUBSCRIBE TO PLAY", 470, 857, { href: "/steam/subscribe?source=free-placement-placed-new" }),
      botaoTela("View plans", 1094, 800, { href: "/steam/subscribe?source=free-placement-teaser" }),
    ],
  });
  assert.equal(classificarTela(paginaLiga), "liga");
  const r3 = decidirAutoplay(r2.estado, cfgComp, { snapshot: paginaLiga, agoraMs: 9_000 });
  assert.equal(r3.decisao.acao, "parar");
  assert.equal(r3.decisao.motivo, "competitive-liga");
  assert.equal(r3.estado.fase, "abortado");

  // Home depois do placement: card "Competitive BRONZE I" continua abrindo
  // /multiplayer/duels (que agora cai na pagina da liga e para).
  const homeRanked = snapTela({
    rota: "/steam/home",
    texto: "Daily Challenge Competitive BRONZE I BRONZE I World Quickplay FREE TO PLAY",
    botoes: [botaoTela("Competitive BRONZE I BRONZE I", 16, 424, { largura: 224, altura: 102, href: "/multiplayer/duels" })],
  });
  assert.equal(classificarTela(homeRanked), "home");
  const r4 = decidirAutoplay(estadoAutoplayInicial(), cfgComp, { snapshot: homeRanked, agoraMs: 1_000 });
  assert.equal(r4.decisao.acao, "clicar");
  assert.equal(r4.decisao.alvo, "competitive");
});

test("Autoplay Team Duels: teammate demora -> Go back -> REMOVE -> FIND TEAMMATE", () => {
  const cfgTeam = { ...CFG_AUTO, mode: "team" as const, cooldown_s: 0 };
  // Overlay "Waiting for teammate" cobre o lobby, mas o botao Go back do canto
  // superior fica clicavel (confirmado ao vivo 24/12).
  const esperando = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "UNRANKED TEAM DUELS Waiting for teammate Joeliuus PlayerOne REMEMBER",
    botoes: [
      botaoTela("Go back", 16, 80, { largura: 48, altura: 48 }),
      botaoTela("REMOVE", 1499, 783),
      botaoTela("PLAY", 284, 786, { contexto: "UNRANKED TEAM DUELS" }),
      botaoTela("FIND TEAMMATE", 284, 842, { contexto: "UNRANKED TEAM DUELS" }),
    ],
  });
  assert.equal(classificarTela(esperando), "lobby");

  let r = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, { snapshot: esperando, agoraMs: 1_000 });
  assert.equal(r.decisao.acao, "esperar");
  assert.match(r.decisao.motivo, /companheiro/);
  assert.equal(r.estado.teamEsperaDesdeMs, 1_000);

  const quase = decidirAutoplay(r.estado, cfgTeam, {
    snapshot: esperando,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS - 1,
  });
  assert.equal(quase.decisao.acao, "esperar");
  assert.equal(quase.estado.teamEsperaDesdeMs, 1_000);

  // Timeout: clica Go back para sair do overlay de espera.
  const expirou = decidirAutoplay(quase.estado, cfgTeam, {
    snapshot: esperando,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS,
  });
  assert.equal(expirou.decisao.acao, "clicar");
  assert.equal(expirou.decisao.alvo, "back");
  assert.deepEqual(expirou.decisao.ponto, { x: 40, y: 104 });
  assert.equal(expirou.estado.teamTroca, true);
  assert.equal(expirou.estado.teamEsperaDesdeMs, null);
  assert.equal(expirou.decisao.tela, "lobby");

  // Overlay ainda visivel no tick seguinte: respeita o intervalo antes de repetir Go back.
  const aindaEspera = decidirAutoplay(expirou.estado, cfgTeam, {
    snapshot: esperando,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 500,
  });
  assert.equal(aindaEspera.decisao.acao, "esperar");
  const repeteBack = decidirAutoplay(aindaEspera.estado, cfgTeam, {
    snapshot: esperando,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 2_000,
  });
  assert.equal(repeteBack.decisao.acao, "clicar");
  assert.equal(repeteBack.decisao.alvo, "back");

  // Depois do Go back: lobby normal com o teammate ainda na party (REMOVE).
  const lobbyComTeammate = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "UNRANKED TEAM DUELS Joeliuus REMOVE PlayerOne PLAY FIND TEAMMATE",
    botoes: [
      botaoTela("REMOVE", 1499, 783),
      botaoTela("PLAY", 284, 786, { contexto: "UNRANKED TEAM DUELS Joeliuus PlayerOne PLAY FIND TEAMMATE" }),
      botaoTela("FIND TEAMMATE", 284, 842, { contexto: "UNRANKED TEAM DUELS Joeliuus PlayerOne PLAY FIND TEAMMATE" }),
    ],
  });
  assert.equal(classificarTela(lobbyComTeammate), "lobby");
  const remover = decidirAutoplay(expirou.estado, cfgTeam, {
    snapshot: lobbyComTeammate,
    // O WS fica emFila=true depois do PLAY cancelado com Go back; no lobby do
    // Team Duels os botoes da tela (REMOVE) mandam, nao o emFila residual.
    gameState: { emFila: true },
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 3_000,
  });
  assert.equal(remover.decisao.acao, "clicar");
  assert.equal(remover.decisao.alvo, "remove");
  assert.notEqual(remover.decisao.tela, "fila");
  assert.deepEqual(remover.decisao.ponto, { x: 1549, y: 803 });
  assert.equal(remover.estado.teamTroca, true);

  // REMOVE feito: sem teammate na party -> volta a clicar FIND TEAMMATE e limpa a troca.
  const lobbySemTeammate = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto: "UNRANKED TEAM DUELS + PlayerOne PLAY FIND TEAMMATE",
    botoes: [
      botaoTela("PLAY", 284, 786, { contexto: "UNRANKED TEAM DUELS PlayerOne PLAY FIND TEAMMATE" }),
      botaoTela("FIND TEAMMATE", 284, 842, { contexto: "UNRANKED TEAM DUELS PlayerOne PLAY FIND TEAMMATE" }),
    ],
  });
  const procurar = decidirAutoplay(remover.estado, cfgTeam, {
    snapshot: lobbySemTeammate,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 4_000,
  });
  assert.equal(procurar.decisao.acao, "clicar");
  assert.equal(procurar.decisao.alvo, "find-teammate");
  assert.equal(procurar.estado.teamTroca, false);

  // Teammate novo aparece (REMOVE) -> PLAY.
  const play = decidirAutoplay(procurar.estado, cfgTeam, {
    snapshot: lobbyComTeammate,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 6_000,
  });
  assert.equal(play.decisao.acao, "clicar");
  assert.equal(play.decisao.alvo, "play");

  // PLAY ja clicado e WS confirma emFila: nao clica PLAY de novo enquanto o
  // lobby ainda esta na tela (a partida vai iniciar ou mostrar o overlay).
  const iniciando = decidirAutoplay(play.estado, cfgTeam, {
    snapshot: lobbyComTeammate,
    gameState: { emFila: true },
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 7_000,
  });
  assert.equal(iniciando.decisao.acao, "esperar");
  assert.match(iniciando.decisao.motivo, /inicio da partida/);

  // Se o teammate ainda nao tinha sido encontrado (ultimoAlvo != play), o
  // emFila residual nao bloqueia o PLAY.
  const playSemStale = decidirAutoplay(
    { ...play.estado, ultimoAlvo: "find-teammate" },
    cfgTeam,
    {
      snapshot: lobbyComTeammate,
      gameState: { emFila: true },
      agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 8_000,
    },
  );
  assert.equal(playSemStale.decisao.acao, "clicar");
  assert.equal(playSemStale.decisao.alvo, "play");

  // Overlay "Waiting for teammate" sobreposto ao resultado (Play again): o
  // probe marca esperaTeammate=true e o overlay manda (lobby), nao resultado.
  const esperaSobreResultado = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto:
      "V I C T O R Y ! Play again GO BACK UNRANKED TEAM DUELS Waiting for teammate VoltzyWoltzy PlayerOne",
    botoes: [
      botaoTela("Play again", 1434, 707),
      botaoTela("Go back", 16, 80, { largura: 48, altura: 48 }),
    ],
    esperaTeammate: true,
  });
  assert.equal(classificarTela(esperaSobreResultado), "lobby");
  const aguardandoSobreResultado = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, {
    snapshot: esperaSobreResultado,
    agoraMs: 1_000,
  });
  assert.equal(aguardandoSobreResultado.decisao.acao, "esperar");
  assert.equal(aguardandoSobreResultado.estado.teamEsperaDesdeMs, 1_000);

  const expirouResultado = decidirAutoplay(aguardandoSobreResultado.estado, cfgTeam, {
    snapshot: esperaSobreResultado,
    gameState: { emFila: true },
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS,
  });
  assert.equal(expirouResultado.decisao.acao, "clicar");
  assert.equal(expirouResultado.decisao.alvo, "back");
  assert.equal(expirouResultado.estado.teamTroca, true);

  // Resultado real do Team Duels: a barra da party menciona "Waiting for
  // teammate", mas o overlay nao esta na frente (esperaTeammate=false).
  const resultadoReal = snapTela({
    rota: "/steam/quickplay/team-duels",
    texto:
      "V I C T O R Y ! Breakdown Replay Report Player Play again POST-GAME UNRANKED TEAM DUELS Waiting for teammate VoltzyWoltzy PlayerOne",
    botoes: [
      botaoTela("GO BACK", 16, 80, { largura: 115, altura: 48 }),
      botaoTela("Play again", 1434, 707),
    ],
    esperaTeammate: false,
  });
  assert.equal(classificarTela(resultadoReal), "resultado");
  const resultadoNormal = decidirAutoplay(estadoAutoplayInicial(), cfgTeam, {
    snapshot: resultadoReal,
    agoraMs: 1_000,
  });
  assert.equal(resultadoNormal.decisao.tela, "resultado");
  assert.equal(resultadoNormal.estado.partidas, 1);
  assert.equal(resultadoNormal.estado.teamEsperaDesdeMs, null);

  // Depois do timeout, o GO BACK do resultado sai do time (nao Play again),
  // mesmo com emFila residual do WS.
  const sairDoResultado = decidirAutoplay(expirouResultado.estado, cfgTeam, {
    snapshot: resultadoReal,
    gameState: { emFila: true },
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 2_000,
  });
  assert.equal(sairDoResultado.decisao.acao, "clicar");
  assert.equal(sairDoResultado.decisao.alvo, "back");
  assert.equal(sairDoResultado.estado.teamTroca, true);

  // GO BACK -> selecao de modo -> SELECT team -> lobby sem teammate -> FIND TEAMMATE.
  const selecaoQuickplay = snapTela({
    rota: "/steam/quickplay",
    texto: "SELECT GAME MODE Unranked Solo Duels Team Duels",
    botoes: [
      botaoTela("Select", 992, 811, { contexto: "SOLO DUELS" }),
      botaoTela("Select", 1390, 811, { contexto: "TEAM DUELS" }),
    ],
  });
  assert.equal(classificarTela(selecaoQuickplay), "selecao-modo");
  const selecionou = decidirAutoplay(sairDoResultado.estado, cfgTeam, {
    snapshot: selecaoQuickplay,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 4_000,
  });
  assert.equal(selecionou.decisao.acao, "clicar");
  assert.equal(selecionou.decisao.alvo, "select");
  assert.equal(selecionou.estado.teamTroca, true);
  const lobbyNovo = decidirAutoplay(selecionou.estado, cfgTeam, {
    snapshot: lobbySemTeammate,
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 6_000,
  });
  assert.equal(lobbyNovo.decisao.acao, "clicar");
  assert.equal(lobbyNovo.decisao.alvo, "find-teammate");
  assert.equal(lobbyNovo.estado.teamTroca, false);

  // Timeout de teammate que entra mas nao aceita: clicar PLAY nao pode ficar
  // preso esperando para sempre; se aceitar, o pano zera os campos de troca.
  const pano = decidirAutoplay(play.estado, cfgTeam, {
    snapshot: snapTela({ rota: "/steam/quickplay/team-duels", guessPresente: true }),
    agoraMs: 1_000 + TEAMMATE_ESPERA_TIMEOUT_MS + 7_000,
  });
  assert.equal(pano.estado.fase, "em-partida");
  assert.equal(pano.estado.teamEsperaDesdeMs, null);
  assert.equal(pano.estado.teamTroca, false);

  // Lobby do Team Duels nao sofre tela-travada (o proprio fluxo de teammate
  // pode passar de 45 s entre procurar, esperar e trocar).
  const paradoHaMuitoTempo: EstadoAutoplay = {
    ...estadoAutoplayInicial(),
    viuTelaConhecida: true,
    telaAtual: "lobby",
    telaDesdeMs: 1_000,
  };
  const travada = decidirAutoplay(paradoHaMuitoTempo, cfgTeam, {
    snapshot: esperando,
    agoraMs: 1_000 + TELA_TRAVADA_MS + 5_000,
  });
  assert.notEqual(travada.decisao.acao, "recarregar");
  assert.equal(travada.decisao.acao, "esperar");
  assert.equal(travada.estado.recargasTentativas, 0);

  // A mesma espera em Solo continua sujeita a tela-travada.
  const soloTravada = decidirAutoplay(paradoHaMuitoTempo, { ...CFG_AUTO, cooldown_s: 0 }, {
    snapshot: snapLobby(),
    agoraMs: 1_000 + TELA_TRAVADA_MS + 5_000,
  });
  assert.equal(soloTravada.decisao.acao, "recarregar");
  assert.equal(soloTravada.decisao.motivo, "tela-travada");
});

test("tela/Autoplay Daily: href no snapshot, link do challenge e paginas concluida/resumo", () => {
  const normal = normalizarSnapshotTela({
    ok: true,
    href: "https://www.geoguessr.com/daily-challenges",
    texto: "DAILY CHALLENGE",
    botoes: [
      { texto: "PLAY", x: 10, y: 20, largura: 120, altura: 44, href: "/challenge/abc123?autoJoin=1" },
      { texto: "SEM HREF", x: 10, y: 80, largura: 120, altura: 44 },
    ],
  });
  assert.ok(normal !== null);
  assert.equal(normal?.botoes[0]?.href, "/challenge/abc123?autoJoin=1");
  assert.equal(normal?.botoes[1]?.href, "");

  const disponivel = snapTela({
    rota: "/daily-challenges",
    texto: "DAILY CHALLENGE 5 rounds FREE",
    botoes: [
      botaoTela("Yesterday", 10, 10, { href: "/daily-challenges/2026-12-23" }),
      botaoTela("PLAY", 300, 500, { href: "/challenge/abc123?autoJoin=1" }),
    ],
  });
  assert.equal(classificarTela(disponivel), "daily");
  const link = encontrarLinkDaily(disponivel);
  assert.ok(link !== null);
  assert.equal(link?.texto, "PLAY");
  assert.equal(encontrarBotaoHref(disponivel, "daily", /\/daily-challenges?(\/|$|\?)/i), null);
  assert.equal(dailyConcluido(disponivel), false);
  assert.equal(dailyResumo(disponivel), false);

  const concluido = snapTela({
    rota: "/daily-challenges",
    texto:
      "DAILY CHALLENGE TODAY ROUND 0 2 0 183 14 TOTAL 199 WINTER WONDERLAND What's next: Ready to duel? Play 3 placement duels and see where you rank! PLAY 1 DAYS STREAK",
    botoes: [botaoTela("PLAY", 1164, 1004, { contexto: "Ready to duel? Play 3 placement duels" })],
  });
  assert.equal(classificarTela(concluido), "daily");
  assert.equal(encontrarLinkDaily(concluido), null, "PLAY de placement duels nao e link de /challenge/");
  assert.equal(dailyConcluido(concluido), true);

  const posPalpite = snapTela({
    rota: "/challenge/abc123",
    miniMapaPresente: true,
    guessPresente: false,
    texto: "ROUND 0 2 0 183 14 TOTAL 199 TIME 0:02 DISTANCE 8,803 km SCORE 14",
    botoes: [botaoTela("DETECT ALL CLUES", 191, 900), botaoTela("VIEW RESULTS", 1166, 1000)],
  });
  assert.equal(classificarTela(posPalpite), "daily", "pos-palpite com NEXT/VIEW RESULTS vence pano");

  const rodada = snapTela({
    rota: "/challenge/abc123",
    miniMapaPresente: true,
    guessPresente: true,
    texto: "ROUND 0 2 3 4 5 TOTAL 2 GUESS",
    botoes: [botaoTela("GUESS", 1312, 1031)],
  });
  assert.equal(classificarTela(rodada), "pano");

  const resumo = snapTela({
    rota: "/challenge/abc123",
    texto: "YOUR SCORE 199 OF 25,000 POINTS + 151 XP You earned a Bronze medal CLAIM REWARD BREAKDOWN NEXT",
    botoes: [botaoTela("CLAIM REWARD", 500, 600), botaoTela("NEXT", 1184, 1000)],
  });
  assert.equal(classificarTela(resumo), "daily");
  assert.equal(dailyResumo(resumo), true);
  assert.equal(dailyConcluido(resumo), false);
});

test("Autoplay Daily: home -> PLAY do challenge -> NEXT/VIEW RESULTS -> resumo para daily-concluido", () => {
  const cfg: ConfigAutoplay = { ...CFG_AUTO, mode: "daily", cooldown_s: 0 };
  const home = snapTela({
    rota: "/steam/home",
    texto: "Daily Challenge new in 9 hr Quickplay Competitive World",
    botoes: [
      botaoTela("Daily Challenge", 10, 10, { href: "/steam/home" }),
      botaoTela("Daily Challenge new in 9 hr new in 09:32:53", 100, 500, { href: "/daily-challenges" }),
      botaoTela("Quickplay", 100, 700, { href: "/steam/quickplay" }),
    ],
  });
  assert.equal(classificarTela(home), "home");
  let r = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: home, agoraMs: 1000 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.decisao.alvo, "daily");
  assert.deepEqual(r.decisao.ponto, { x: 150, y: 520 }, "prefere o card com href /daily-challenges");

  const dailyPage = snapTela({
    rota: "/daily-challenges",
    texto: "DAILY CHALLENGE 5 rounds FREE",
    botoes: [botaoTela("PLAY", 200, 300, { href: "/challenge/xyz?autoJoin=1" })],
  });
  r = decidirAutoplay(r.estado, cfg, { snapshot: dailyPage, agoraMs: 3000 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.decisao.alvo, "play");
  assert.equal(r.decisao.tela, "daily");
  assert.match(r.decisao.motivo, /daily challenge/);

  const pano = snapTela({
    rota: "/challenge/xyz",
    miniMapaPresente: true,
    guessPresente: true,
    texto: "ROUND 0 2 3 4 5 TOTAL 0 GUESS",
    botoes: [botaoTela("GUESS", 100, 100)],
  });
  r = decidirAutoplay(r.estado, cfg, { snapshot: pano, agoraMs: 5000 });
  assert.equal(r.decisao.tela, "pano");
  assert.equal(r.decisao.acao, "nada");
  assert.equal(r.estado.fase, "em-partida");
  assert.equal(r.estado.filaDesdeMs, null);

  const pos1 = snapTela({
    rota: "/challenge/xyz",
    miniMapaPresente: true,
    guessPresente: false,
    texto: "ROUND 0 2 3 4 5 TOTAL 0 SCORE 2 NEXT",
    botoes: [botaoTela("NEXT", 1184, 1000)],
  });
  r = decidirAutoplay(r.estado, cfg, { snapshot: pos1, agoraMs: 7000 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.decisao.alvo, "next");
  assert.equal(r.decisao.tela, "daily");

  const posFinal = snapTela({
    rota: "/challenge/xyz",
    miniMapaPresente: true,
    guessPresente: false,
    texto: "ROUND 0 2 0 183 14 TOTAL 199 SCORE 14 VIEW RESULTS",
    botoes: [botaoTela("VIEW RESULTS", 1166, 1000)],
  });
  r = decidirAutoplay(r.estado, cfg, { snapshot: posFinal, agoraMs: 9000 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.decisao.alvo, "view-results");

  const resumo = snapTela({
    rota: "/challenge/xyz",
    texto: "YOUR SCORE 199 OF 25,000 POINTS + 151 XP You earned a Bronze medal CLAIM REWARD BREAKDOWN NEXT",
    botoes: [botaoTela("CLAIM REWARD", 500, 600), botaoTela("NEXT", 1184, 1000)],
  });
  r = decidirAutoplay(r.estado, cfg, { snapshot: resumo, agoraMs: 11_000 });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.decisao.motivo, "daily-concluido");
  assert.equal(r.decisao.tela, "daily");
  assert.equal(r.estado.fase, "abortado");
  assert.equal(r.estado.motivoParada, "daily-concluido");
  assert.equal(r.estado.partidas, 1, "daily concluido conta 1 partida");
  assert.equal(r.estado.vitorias, 0, "daily nao infla vitorias/derrotas");
  assert.equal(r.estado.derrotas, 0);
  const repetido = decidirAutoplay(r.estado, cfg, { snapshot: resumo, agoraMs: 12_000 });
  assert.equal(repetido.decisao.acao, "parar");
  assert.equal(repetido.decisao.motivo, "daily-concluido");
  assert.equal(repetido.estado.partidas, 1, "nao conta duas vezes");

  const concluido = snapTela({
    rota: "/daily-challenges",
    texto:
      "DAILY CHALLENGE TODAY ROUND 0 2 0 183 14 TOTAL 199 What's next: Ready to duel? Play 3 placement duels and see where you rank! PLAY 1 DAYS STREAK",
    botoes: [botaoTela("PLAY", 1164, 1004, { contexto: "Ready to duel? Play 3 placement duels" })],
  });
  const paradoConcluido = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: concluido, agoraMs: 1000 });
  assert.equal(paradoConcluido.decisao.acao, "parar");
  assert.equal(paradoConcluido.decisao.motivo, "daily-concluido");
  assert.equal(paradoConcluido.decisao.alvo, null, "nunca clica PLAY de placement duels");

  const modoErrado = decidirAutoplay(estadoAutoplayInicial(), { ...CFG_AUTO, mode: "solo" }, {
    snapshot: dailyPage,
    agoraMs: 1000,
  });
  assert.equal(modoErrado.decisao.acao, "parar");
  assert.equal(modoErrado.decisao.motivo, "modo-nao-suportado");

  const carregando = snapTela({ rota: "/daily-challenges", texto: "DAILY CHALLENGE", botoes: [] });
  const espera = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: carregando, agoraMs: 1000 });
  assert.equal(espera.decisao.acao, "esperar");
});

test("Autoplay A1: falha-fila usa retry/back, recarrega sem botao e para apos limite", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const comBotoes = snapTela({
    rota: "/steam/quickplay/duels",
    texto: "Failed to join the matchmaking GO BACK TO TRY AGAIN GO BACK",
    botoes: [
      botaoTela("GO BACK TO TRY AGAIN", 300, 500),
      botaoTela("GO BACK", 700, 500),
    ],
  });
  let r = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: comBotoes, agoraMs: 1000 });
  assert.equal(r.decisao.tela, "falha-fila");
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.decisao.alvo, "retry");
  assert.equal(r.estado.falhaFilaTentativas, 1);

  const semBotoes = snapTela({
    rota: "/steam/quickplay/duels",
    texto: "Failed to join the matchmaking",
    botoes: [],
  });
  let estado: EstadoAutoplay = { ...estadoAutoplayInicial(), viuTelaConhecida: true };
  r = decidirAutoplay(estado, cfg, { snapshot: semBotoes, agoraMs: 1000 });
  assert.equal(r.decisao.acao, "recarregar");
  assert.equal(r.decisao.motivo, "falha-fila");
  assert.equal(r.estado.recargasTentativas, 1);
  assert.equal(r.estado.falhaFilaTentativas, 1);
  estado = r.estado;
  r = decidirAutoplay(estado, cfg, { snapshot: semBotoes, agoraMs: 2000 });
  assert.equal(r.decisao.acao, "recarregar");
  assert.equal(r.estado.recargasTentativas, 2);
  estado = r.estado;
  r = decidirAutoplay(estado, cfg, { snapshot: semBotoes, agoraMs: 3000 });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.decisao.motivo, "falha-fila");
  assert.equal(r.estado.fase, "abortado");
});

test("Autoplay A1: timeout de fila recarrega 2x, para com fila-timeout e pano zera recuperacao", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const fila = snapTela({
    rota: "/steam/quickplay/duels",
    texto: "FINDING A MATCH...",
    botoes: [],
  });
  let r = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: fila, agoraMs: 1000 });
  assert.equal(r.decisao.acao, "nada");
  assert.equal(r.estado.fase, "na-fila");
  assert.equal(r.estado.filaDesdeMs, 1000);

  const quase = decidirAutoplay(r.estado, cfg, { snapshot: fila, agoraMs: 1000 + FILA_TIMEOUT_MS - 1 });
  assert.equal(quase.decisao.acao, "nada");
  assert.equal(quase.estado.filaDesdeMs, 1000);

  r = decidirAutoplay(r.estado, cfg, { snapshot: fila, agoraMs: 1000 + FILA_TIMEOUT_MS });
  assert.equal(r.decisao.acao, "recarregar");
  assert.equal(r.decisao.motivo, "fila-timeout");
  assert.equal(r.decisao.tela, "fila");
  assert.equal(r.estado.recargasTentativas, 1);
  assert.equal(r.estado.filaDesdeMs, null);

  // Recarga 1: ainda em fila, comeca nova contagem.
  let t = 1000 + FILA_TIMEOUT_MS + 1000;
  r = decidirAutoplay(r.estado, cfg, { snapshot: fila, agoraMs: t });
  assert.equal(r.estado.filaDesdeMs, t);
  r = decidirAutoplay(r.estado, cfg, { snapshot: fila, agoraMs: t + FILA_TIMEOUT_MS });
  assert.equal(r.decisao.acao, "recarregar");
  assert.equal(r.estado.recargasTentativas, 2);
  t = t + FILA_TIMEOUT_MS + 1000;
  r = decidirAutoplay(r.estado, cfg, { snapshot: fila, agoraMs: t });
  r = decidirAutoplay(r.estado, cfg, { snapshot: fila, agoraMs: t + FILA_TIMEOUT_MS });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.decisao.motivo, "fila-timeout");
  assert.equal(r.estado.motivoParada, "fila-timeout");

  // WS emFila tambem respeita o timeout.
  const wsEstourado: EstadoAutoplay = {
    ...estadoAutoplayInicial(),
    viuTelaConhecida: true,
    recargasTentativas: MAX_RECARGAS,
    filaDesdeMs: 1000,
  };
  const ws = decidirAutoplay(wsEstourado, cfg, {
    snapshot: snapResultado("VICTORY"),
    gameState: { emFila: true },
    agoraMs: 1000 + FILA_TIMEOUT_MS,
  });
  assert.equal(ws.decisao.acao, "parar");
  assert.equal(ws.decisao.motivo, "fila-timeout");

  // Pano em andamento zera contadores de recuperacao.
  const recuperando: EstadoAutoplay = {
    ...estadoAutoplayInicial(),
    viuTelaConhecida: true,
    recargasTentativas: 2,
    falhaFilaTentativas: 3,
    filaDesdeMs: 500,
  };
  const pano = decidirAutoplay(recuperando, cfg, {
    snapshot: snapTela({ guessPresente: true }),
    agoraMs: 2000,
  });
  assert.equal(pano.estado.recargasTentativas, 0);
  assert.equal(pano.estado.falhaFilaTentativas, 0);
  assert.equal(pano.estado.filaDesdeMs, null);
});

test("Autoplay A1: tela travada recarrega ate 2x e para com tela-travada", () => {
  const cfg = { ...CFG_AUTO, cooldown_s: 0 };
  const lobby = snapLobby();
  let r = decidirAutoplay(estadoAutoplayInicial(), cfg, { snapshot: lobby, agoraMs: 1000 });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.estado.telaAtual, "lobby");
  assert.equal(r.estado.telaDesdeMs, 1000);

  const antes = decidirAutoplay(r.estado, cfg, { snapshot: lobby, agoraMs: 1000 + TELA_TRAVADA_MS - 1 });
  assert.notEqual(antes.decisao.acao, "recarregar");

  r = decidirAutoplay(r.estado, cfg, { snapshot: lobby, agoraMs: 1000 + TELA_TRAVADA_MS });
  assert.equal(r.decisao.acao, "recarregar");
  assert.equal(r.decisao.motivo, "tela-travada");
  assert.equal(r.estado.recargasTentativas, 1);
  assert.equal(r.estado.telaAtual, null);
  assert.equal(r.estado.telaDesdeMs, null);

  let t = 1000 + TELA_TRAVADA_MS + 1000;
  r = decidirAutoplay(r.estado, cfg, { snapshot: lobby, agoraMs: t });
  assert.equal(r.decisao.acao, "clicar");
  assert.equal(r.estado.telaDesdeMs, t);
  r = decidirAutoplay(r.estado, cfg, { snapshot: lobby, agoraMs: t + TELA_TRAVADA_MS });
  assert.equal(r.decisao.acao, "recarregar");
  assert.equal(r.estado.recargasTentativas, 2);

  t = t + TELA_TRAVADA_MS + 1000;
  r = decidirAutoplay(r.estado, cfg, { snapshot: lobby, agoraMs: t });
  r = decidirAutoplay(r.estado, cfg, { snapshot: lobby, agoraMs: t + TELA_TRAVADA_MS });
  assert.equal(r.decisao.acao, "parar");
  assert.equal(r.decisao.motivo, "tela-travada");
  assert.equal(r.estado.fase, "abortado");

  // daily concluido para na hora (nao espera timeout de tela travada).
  const concluido = snapTela({
    rota: "/daily-challenges",
    texto: "YOUR SCORE 199 OF 25,000 POINTS Ready to duel? Play 3 placement duels",
    botoes: [botaoTela("PLAY", 100, 100)],
  });
  const daily = decidirAutoplay(
    { ...estadoAutoplayInicial(), telaAtual: "daily", telaDesdeMs: 0 },
    { ...CFG_AUTO, mode: "daily" },
    { snapshot: concluido, agoraMs: 1000 },
  );
  assert.equal(daily.decisao.acao, "parar");
  assert.equal(daily.decisao.motivo, "daily-concluido");
});

test("Autoplay A1: persistencia dos campos de recuperacao e resumo", () => {
  const agora = 2_000_000_000;
  const base = estadoAutoplayInicial();
  assert.equal(base.falhaFilaTentativas, 0);
  assert.equal(base.filaDesdeMs, null);
  assert.equal(base.telaAtual, null);
  assert.equal(base.telaDesdeMs, null);
  assert.equal(base.recargasTentativas, 0);
  const sujo: EstadoAutoplay = {
    ...base,
    fase: "na-fila",
    falhaFilaTentativas: 3,
    filaDesdeMs: agora - 1000,
    telaAtual: "fila",
    telaDesdeMs: agora - 1000,
    recargasTentativas: 2,
  };
  const salvo = serializarEstadoAutoplay(sujo, agora);
  assert.equal(salvo.estado.falhaFilaTentativas, 3);
  assert.equal(salvo.estado.filaDesdeMs, agora - 1000);
  assert.equal(salvo.estado.telaAtual, "fila");
  assert.equal(salvo.estado.telaDesdeMs, agora - 1000);
  assert.equal(salvo.estado.recargasTentativas, 2);
  const restaurado = restaurarEstadoAutoplay(salvo, agora + 1000);
  assert.equal(restaurado.falhaFilaTentativas, 0);
  assert.equal(restaurado.filaDesdeMs, null);
  assert.equal(restaurado.telaAtual, null);
  assert.equal(restaurado.telaDesdeMs, null);
  assert.equal(restaurado.recargasTentativas, 0);
  const resumo = resumoAutoplay(sujo);
  assert.equal(resumo.falhaFilaTentativas, 3);
  assert.equal(resumo.filaDesdeMs, agora - 1000);
  assert.equal(resumo.telaAtual, "fila");
  assert.equal(resumo.telaDesdeMs, agora - 1000);
  assert.equal(resumo.recargasTentativas, 2);
});

test("SessaoHumanizada: janela de horario, cansaco e restauracao do dia", () => {
  const sessao = new SessaoHumanizada(
    { janelaInicioH: 10, janelaFimH: 20, fadigaAposPartidas: 2, pausaMinMs: 1000, pausaMaxMs: 1000 },
    new Date("2026-12-17T09:00:00.000Z"),
  );
  const fora = sessao.podeContinuar(new Date("2026-12-17T09:30:00.000Z"));
  assert.equal(fora.ok, false);
  assert.equal(fora.motivo, "fora-da-janela");
  const dentro = sessao.podeContinuar(new Date("2026-12-17T12:00:00.000Z"));
  assert.equal(dentro.ok, true);
  const tarde = sessao.podeContinuar(new Date("2026-12-17T20:00:00.000Z"));
  assert.equal(tarde.ok, false, "fim da janela e exclusivo");

  const s2 = new SessaoHumanizada(
    { fadigaAposPartidas: 2, pausaMinMs: 1000, pausaMaxMs: 1000, pausaLongaAposPartidas: 99 },
    T0,
  );
  assert.equal(s2.sortearPausaMs(rngConst(0)), 1000);
  s2.registrarResultado("vitoria", T0);
  s2.registrarResultado("vitoria", T0);
  assert.equal(s2.sortearPausaMs(rngConst(0)), 1000, "ate N partidas sem fadiga");
  s2.registrarResultado("vitoria", T0);
  assert.equal(s2.sortearPausaMs(rngConst(0)), 1250);
  s2.registrarResultado("vitoria", T0);
  assert.equal(s2.sortearPausaMs(rngConst(0)), 1500);

  const snap = s2.snapshot(T0);
  const s3 = new SessaoHumanizada({ fadigaAposPartidas: 2 }, T0);
  const restaurado = s3.restaurar(snap, T0);
  assert.equal(restaurado.partidas, 4);
  assert.equal(restaurado.vitorias, 4);
  const outroDia = s3.restaurar(snap, new Date("2026-12-18T00:00:01.000Z"));
  assert.equal(outroDia.partidas, 0);
  assert.equal(s3.restaurar("lixo", T0).partidas, 0);
});

test("S3 humanizer: range por score, perfis de erro, personalidade e regras de sessao", () => {
  // distanciaParaPontuacao e inversa de pontuacaoPlausivel
  for (const score of [500, 2500, 4300, 4999]) {
    const d = distanciaParaPontuacao(score);
    const p = pontuacaoPlausivel(d);
    assert.ok(Math.abs(p - score) <= 1.5, "score " + score + " -> " + p);
  }
  assert.equal(distanciaParaPontuacao(5000), 0);
  assert.equal(distanciaParaPontuacao(0), 18_499_075);

  // janelas nomeadas e custom
  assert.equal(janelaRangeHumano("off"), null);
  assert.deepEqual(janelaRangeHumano("alto"), { min: 4300, max: 4800 });
  assert.deepEqual(janelaRangeHumano("medio"), { min: 2800, max: 4300 });
  assert.deepEqual(janelaRangeHumano("baixo"), { min: 1000, max: 2800 });
  assert.deepEqual(janelaRangeHumano("custom", 4900, 1200), { min: 1200, max: 4900 });
  assert.deepEqual(janelaRangeHumano("custom", "abc", 4700), { min: 3500, max: 4700 });
  assert.equal(normalizarScoreHumano(1234, 3500), 1250);
  assert.equal(normalizarScoreHumano(99999, 3500), 5000);
  assert.equal(normalizarScoreHumano("x", 3500), 3500);
  assert.deepEqual(RANGES_HUMANO_SCORE.alto, { min: 4300, max: 4800 });

  // distribuicao dentro da janela por perfil de erro
  const janela = { min: 1000, max: 3000 };
  for (const perfil of ["cuidadoso", "equilibrado", "erratico"] as const) {
    let soma = 0;
    let n = 0;
    for (let i = 0; i < 200; i++) {
      const v = sortearPontuacaoRange(janela, () => (i + 0.5) / 200, perfil);
      assert.ok(v >= 1000 && v <= 3000, perfil + " dentro da janela");
      soma += v;
      n++;
    }
    const media = soma / n;
    if (perfil === "cuidadoso") assert.ok(media > 2100, "cuidadoso puxa para cima: " + media);
    if (perfil === "erratico") assert.ok(media < 1900, "erratico puxa para baixo: " + media);
    if (perfil === "equilibrado") assert.ok(Math.abs(media - 2000) < 30, "equilibrado ~uniforme: " + media);
  }
  assert.equal(perfilErroDoModo("nomove"), "cuidadoso");
  assert.equal(perfilErroDoModo("nmpz"), "erratico");
  assert.equal(perfilErroDoModo("move"), "equilibrado");

  assert.equal(sortearOffsetRangeM("off", 0, 0), null);
  const off = sortearOffsetRangeM("alto", 0, 0, rngConst(0.5), "equilibrado");
  assert.ok(off !== null);
  assert.ok(off.offsetM > 0);
  assert.ok(off.pontuacaoAlvo >= 4300 && off.pontuacaoAlvo <= 4800);
  const ponto = sortearPontoHumano(10, 20, "move", rngConst(0.5), { range: "baixo" });
  assert.ok(ponto.pontuacaoAlvo !== null && ponto.pontuacaoAlvo !== undefined);
  assert.ok(ponto.pontuacaoAlvo >= 1000 && ponto.pontuacaoAlvo <= 2800);
  const pontoSemRange = sortearPontoHumano(10, 20, "move", rngConst(0.5), { range: "off" });
  assert.equal(pontoSemRange.pontuacaoAlvo, null);

  // personalidade estavel por semente e dentro das faixas
  const pers = criarPersonalidadeSessao(0.42);
  assert.deepEqual(criarPersonalidadeSessao(0.42), pers);
  assert.ok(pers.fatorReacao >= 0.88 && pers.fatorReacao <= 1.12);
  assert.ok(pers.fatorMouse >= 0.9 && pers.fatorMouse <= 1.12);
  assert.ok(pers.fatorCamera >= 0.85 && pers.fatorCamera <= 1.15);
  assert.ok(pers.fatorPausa >= 0.9 && pers.fatorPausa <= 1.1);
  const a = sortearAtrasoHumanoMs("move", rngConst(0.5), 1);
  const b = sortearAtrasoHumanoMs("move", rngConst(0.5), 1.3);
  const c = sortearAtrasoHumanoMs("move", rngConst(0.5), 99);
  assert.ok(b > a);
  assert.equal(c, b, "fator limitado a 1.3");

  // regras snake_case -> sessao
  const regras = regrasSessaoDeConfig({
    max_daily: 8, max_derrotas: 4, pausa_min: 5, pausa_max: 10,
    pausa_longa_min: 30, pausa_longa_max: 60, pausa_longa_apos: 3,
    janela_inicio: 9, janela_fim: 18, fadiga_apos: 2,
  });
  assert.deepEqual(regras, {
    maxDiario: 8, maxDerrotasSeguidas: 4, pausaMinMs: 5000, pausaMaxMs: 10000,
    pausaLongaMinMs: 30000, pausaLongaMaxMs: 60000, pausaLongaAposPartidas: 3,
    janelaInicioH: 9, janelaFimH: 18, fadigaAposPartidas: 2,
  });
  assert.deepEqual(regrasSessaoDeConfig(null), {});
  assert.equal(dentroJanelaHorario(new Date("2026-12-17T12:00:00Z"), 9, 18), true);
  assert.equal(dentroJanelaHorario(new Date("2026-12-17T08:59:00Z"), 9, 18), false);
  assert.equal(dentroJanelaHorario(new Date("2026-12-17T23:00:00Z"), 18, 9), true, "fim <= inicio desliga");

  const sessao = new SessaoHumanizada(regras, new Date("2026-12-17T09:00:00Z"));
  assert.equal(sessao.podeContinuar(new Date("2026-12-17T12:00:00Z")).ok, true);
  sessao.registrarResultado("vitoria", new Date("2026-12-17T12:00:00Z"));
  sessao.atualizarRegras({ ...regras, maxDerrotasSeguidas: 2, pausaMinMs: 20000, pausaMaxMs: 20000 });
  assert.equal(sessao.snapshot(new Date("2026-12-17T12:01:00Z")).partidas, 1, "atualizar regras preserva contadores");
  assert.equal(sessao.regras.pausaMinMs, 20000);
  assert.equal(sessao.sortearPausaMs(rngConst(0)), 20000);
});

test("A2: gerarIdHost aleatorio, unico e com prefixo r", () => {
  const ids = new Set<string>();
  for (let i = 0; i < 50; i++) {
    const id = gerarIdHost();
    assert.match(id, /^r[0-9a-f]{16}$/);
    ids.add(id);
  }
  assert.ok(ids.size >= 49, "ids aleatorios nao repetem");
  assert.notEqual(gerarIdHost(), "gg-core-root");
});
