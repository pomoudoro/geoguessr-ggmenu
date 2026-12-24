/**
 * GameState v2: estado de partida (Duelos Solo e Team Duels 2v2) derivado dos
 * frames WebSocket do GeoGuessr, com merge incremental e criterios de
 * avaliacao do modo Team Duels.
 *
 * Puro e browser-safe: nao importa `node:*`, nao toca DOM nem rede.
 */
import { normalizePanoId } from "../resolver/pano.js";
const OPCOES_PADRAO = {
    isTeamDuels: false,
    disableHealing: false,
    healingRounds: [],
    maxNumberOfRounds: null,
    roundTime: null,
    isRated: null,
    competitiveGameMode: null,
    roundsWithoutDamageMultiplier: null,
    roundWinMultiplierIncrement: null,
    initialHealth: null,
    mapSlug: null,
    mapName: null,
};
function objeto(v) {
    return v !== null && typeof v === "object" && !Array.isArray(v)
        ? v
        : null;
}
function numero(v) {
    return typeof v === "number" && Number.isFinite(v) ? v : null;
}
function texto(v, max = 160) {
    if (typeof v !== "string")
        return null;
    const t = v.trim();
    return t === "" ? null : t.slice(0, max);
}
function booleano(v) {
    return typeof v === "boolean" ? v : null;
}
function inteiroNaoNeg(v) {
    const n = numero(v);
    return n === null ? null : Math.max(0, Math.trunc(n));
}
function tentarJson(v) {
    if (typeof v !== "string")
        return v;
    const t = v.trim();
    if (t === "" || (t[0] !== "{" && t[0] !== "["))
        return v;
    try {
        return JSON.parse(t);
    }
    catch {
        return v;
    }
}
function epochDe(v) {
    if (typeof v === "number" && Number.isFinite(v))
        return v > 1e12 ? Math.trunc(v) : null;
    if (typeof v !== "string" || v.trim() === "")
        return null;
    const ms = Date.parse(v);
    return Number.isFinite(ms) ? ms : null;
}
function acharEstadoDuelo(raiz) {
    const duel = objeto(tentarJson(raiz.duel ?? raiz.payload));
    if (duel !== null) {
        const estado = objeto(duel.state ?? duel.estado);
        if (estado !== null)
            return estado;
    }
    const estado = objeto(raiz.state ?? raiz.estado);
    if (estado !== null && (Array.isArray(estado.teams) || Array.isArray(estado.times) || Array.isArray(estado.rounds))) {
        return estado;
    }
    const payload = tentarJson(raiz.payload);
    const p = objeto(payload);
    if (p !== null && p !== raiz) {
        const interno = objeto(p.duel)?.state ?? p.state;
        const est = objeto(interno);
        if (est !== null)
            return est;
    }
    return null;
}
function desembrulhar(bruto, profundidade = 0) {
    if (profundidade > 8)
        return null;
    const valor = tentarJson(bruto);
    if (Array.isArray(valor)) {
        for (const item of valor) {
            const r = desembrulhar(item, profundidade + 1);
            if (r !== null)
                return r;
        }
        return null;
    }
    const obj = objeto(valor);
    if (obj === null)
        return null;
    const codigo = texto(obj.code ?? obj.codigo ?? obj.event ?? obj.evento, 80);
    const gameId = texto(obj.gameId, 80) ??
        texto(objeto(obj.duel)?.gameId, 80) ??
        texto(objeto(objeto(obj.duel)?.state)?.gameId, 80);
    const estadoDuelo = acharEstadoDuelo(obj);
    if (estadoDuelo !== null) {
        return { codigo, gameId, raiz: obj, estadoDuelo };
    }
    const payload = tentarJson(obj.payload);
    if (payload !== obj && payload !== undefined) {
        const interno = desembrulhar(payload, profundidade + 1);
        if (interno !== null) {
            return {
                codigo: interno.codigo ?? codigo,
                gameId: interno.gameId ?? gameId,
                raiz: interno.raiz,
                estadoDuelo: interno.estadoDuelo,
            };
        }
    }
    if (codigo !== null && /^(Matchmaking|Duel|Subscribed)/i.test(codigo)) {
        return { codigo, gameId, raiz: obj, estadoDuelo: null };
    }
    return null;
}
function parseOpcoes(estado) {
    if (estado === null)
        return { ...OPCOES_PADRAO, healingRounds: [] };
    const opt = objeto(estado.options) ?? {};
    const mv = objeto(opt.movementOptions) ?? objeto(estado.movementOptions) ?? {};
    const mapa = objeto(opt.map) ?? {};
    const cura = Array.isArray(opt.healingRounds)
        ? opt.healingRounds.map((n) => numero(n)).filter((n) => n !== null).map((n) => Math.trunc(n))
        : [];
    void mv;
    return {
        isTeamDuels: booleano(opt.isTeamDuels ?? estado.isTeamDuels) === true,
        disableHealing: booleano(opt.disableHealing) === true,
        healingRounds: cura,
        maxNumberOfRounds: numero(opt.maxNumberOfRounds ?? estado.maxNumberOfRounds),
        roundTime: numero(opt.roundTime),
        isRated: booleano(opt.isRated),
        competitiveGameMode: texto(opt.competitiveGameMode, 60),
        roundsWithoutDamageMultiplier: numero(opt.roundsWithoutDamageMultiplier),
        roundWinMultiplierIncrement: numero(opt.roundWinMultiplierIncrement),
        initialHealth: numero(opt.initialHealth ?? estado.initialHealth),
        mapSlug: texto(opt.mapSlug ?? mapa.slug, 80),
        mapName: texto(mapa.name, 120),
    };
}
function parseMovimento(estado) {
    if (estado === null)
        return "unknown";
    const opt = objeto(estado.options) ?? {};
    const mv = objeto(opt.movementOptions) ?? objeto(estado.movementOptions);
    if (mv === null)
        return "unknown";
    const proibeMover = booleano(mv.forbidMoving);
    const proibeZoom = booleano(mv.forbidZooming);
    const proibeRot = booleano(mv.forbidRotating);
    if (proibeMover === true && proibeZoom === true && proibeRot === true)
        return "nmpz";
    if (proibeMover === true)
        return "nomove";
    if (proibeMover === false)
        return "move";
    return "unknown";
}
function parseJogador(bruto) {
    const p = objeto(bruto);
    if (p === null)
        return null;
    const palpites = Array.isArray(p.guesses) ? p.guesses : [];
    let melhor = null;
    for (const g of palpites) {
        const dist = numero(objeto(g)?.distance);
        if (dist !== null && (melhor === null || dist < melhor))
            melhor = dist;
    }
    return {
        playerId: texto(p.playerId ?? p.id, 80),
        countryCode: texto(p.countryCode, 8)?.toUpperCase() ?? null,
        isSteam: booleano(p.isSteam) === true,
        helpRequested: booleano(p.helpRequested) === true,
        palpites: palpites.length,
        melhorErroM: melhor,
    };
}
function parseResultadoRodada(bruto) {
    const r = objeto(bruto);
    if (r === null)
        return null;
    return {
        rodada: numero(r.roundNumber ?? r.rodada),
        pontos: numero(r.score ?? r.pontos),
        vidaAntes: numero(r.healthBefore),
        vidaDepois: numero(r.healthAfter),
        dano: numero(r.damageDealt),
        multiplicador: numero(r.multiplier),
    };
}
function parseTimes(estado) {
    if (estado === null)
        return [];
    const bruto = Array.isArray(estado.teams) ? estado.teams : Array.isArray(estado.times) ? estado.times : [];
    const times = [];
    for (const item of bruto) {
        const t = objeto(item);
        if (t === null)
            continue;
        const players = Array.isArray(t.players)
            ? t.players.map((p) => parseJogador(p)).filter((p) => p !== null)
            : [];
        const rr = Array.isArray(t.roundResults)
            ? t.roundResults.map((r) => parseResultadoRodada(r)).filter((r) => r !== null)
            : [];
        times.push({
            id: texto(t.id, 80),
            name: texto(t.name ?? t.nome, 40) ?? `time-${times.length + 1}`,
            health: numero(t.health ?? t.vida),
            currentMultiplier: numero(t.currentMultiplier ?? t.multiplier),
            players,
            roundResults: rr,
        });
    }
    return times;
}
function parseRodadas(estado) {
    if (estado === null)
        return [];
    const bruto = Array.isArray(estado.rounds) ? estado.rounds : Array.isArray(estado.rodadas) ? estado.rodadas : [];
    const rodadas = [];
    for (const item of bruto) {
        const r = objeto(item);
        if (r === null)
            continue;
        const pano = objeto(r.panorama) ?? objeto(r.panoramaInfo) ?? {};
        const panoBruto = pano.panoId ?? r.panoId;
        let panoId = null;
        if (typeof panoBruto === "string" && panoBruto.trim() !== "") {
            panoId = normalizePanoId(panoBruto) ?? texto(panoBruto, 128);
        }
        rodadas.push({
            roundNumber: numero(r.roundNumber ?? r.rodada),
            panoId,
            lat: numero(pano.lat),
            lng: numero(pano.lng),
            countryCode: texto(pano.countryCode, 8)?.toUpperCase() ?? null,
            isHealingRound: booleano(r.isHealingRound) === true,
            multiplier: numero(r.multiplier),
            damageMultiplier: numero(r.damageMultiplier),
            startTimeMs: epochDe(r.startTime),
        });
    }
    return rodadas;
}
function parseResultado(estado) {
    if (estado === null)
        return null;
    const r = estado.result;
    if (typeof r === "string" && r.trim() !== "")
        return r.trim().slice(0, 80);
    const obj = objeto(r);
    if (obj !== null) {
        const v = obj.winner ?? obj.winningTeamName ?? obj.winningTeamId ?? obj.outcome ?? obj.result;
        if (typeof v === "string" && v.trim() !== "")
            return v.trim().slice(0, 80);
        if (typeof v === "number" && Number.isFinite(v))
            return String(v);
    }
    return null;
}
function classificarModo(times, opcoes, status) {
    if (times.length > 0) {
        const temDoisPorTime = times.some((t) => t.players.length >= 2);
        if (opcoes.isTeamDuels || temDoisPorTime)
            return "team-duel";
        if (times.length === 2)
            return "solo-duel";
        return "outro";
    }
    if (status !== null)
        return "outro";
    return "desconhecido";
}
function extrairSelecaoMatchmaking(raiz) {
    const codigo = texto(raiz.code ?? raiz.codigo, 80) ?? "";
    const payload = objeto(tentarJson(raiz.payload)) ?? {};
    if (/^MatchmakingJoined$/i.test(codigo)) {
        return { emFila: true, modo: "matchmaking", gameId: null };
    }
    if (/^MatchmakingMatched$/i.test(codigo)) {
        return {
            emFila: false,
            modo: "matchmaking",
            gameId: texto(payload.gameId ?? raiz.gameId, 80),
        };
    }
    return { emFila: false, modo: "desconhecido", gameId: null };
}
/**
 * Extrai o GameState v2 de um frame WS (string JSON ou objeto ja parseado).
 * Devolve `null` quando o frame nao e de partida/matchmaking reconhecido.
 */
export function extrairGameStateV2(bruto, agora = new Date()) {
    const msg = desembrulhar(bruto);
    if (msg === null)
        return null;
    const codigo = msg.codigo ?? "";
    if (/^Subscribed$/i.test(codigo) && msg.estadoDuelo === null)
        return null;
    if (!/^(Duel|Matchmaking)/i.test(codigo) && msg.estadoDuelo === null)
        return null;
    const estado = msg.estadoDuelo;
    const mm = extrairSelecaoMatchmaking(msg.raiz);
    const opcoes = parseOpcoes(estado);
    const times = parseTimes(estado);
    const rodadas = parseRodadas(estado);
    const status = texto(estado?.status, 40);
    const rodadaAtualBruta = numero(estado?.currentRoundNumber);
    const rodadaAtual = rodadaAtualBruta !== null
        ? Math.max(0, Math.trunc(rodadaAtualBruta))
        : rodadas.length > 0
            ? Math.max(...rodadas.map((r) => r.roundNumber ?? 0))
            : null;
    const totalRodadas = opcoes.maxNumberOfRounds !== null && opcoes.maxNumberOfRounds > 0
        ? Math.trunc(opcoes.maxNumberOfRounds)
        : rodadas.length > 0
            ? rodadas.length
            : null;
    const rodada = rodadaAtual !== null && rodadaAtual > 0
        ? rodadas.find((r) => r.roundNumber === rodadaAtual) ?? null
        : (rodadas.at(-1) ?? null);
    const multiplicadoresTimes = times
        .map((t) => t.currentMultiplier)
        .filter((n) => n !== null);
    const multiplicadorAtual = multiplicadoresTimes.length > 0
        ? multiplicadoresTimes[0] ?? null
        : (rodada?.multiplier ?? null);
    const modo = mm.emFila || /^Matchmaking/i.test(codigo)
        ? mm.modo
        : classificarModo(times, opcoes, status);
    return {
        versao: 2,
        codigo: codigo || "desconhecido",
        gameId: msg.gameId ?? mm.gameId ?? null,
        modo,
        movimento: parseMovimento(estado),
        status,
        resultado: parseResultado(estado),
        emFila: mm.emFila,
        times,
        rodadas,
        rodadaAtual,
        totalRodadas,
        rodada,
        multiplicadorAtual,
        opcoes,
        atualizadoEm: agora.toISOString(),
        epochMs: agora.getTime(),
    };
}
/** Funde um novo estado ao anterior (first-wins em campos ausentes; reset em nova fila/partida). */
export function mesclarGameStateV2(anterior, novo) {
    if (anterior === null)
        return clonarGameStateV2(novo);
    const mesmoJogo = novo.gameId === null || anterior.gameId === null || novo.gameId === anterior.gameId;
    if (novo.codigo === "MatchmakingJoined" && anterior.codigo !== "MatchmakingJoined") {
        return { ...clonarGameStateV2(novo), gameId: null, modo: "matchmaking" };
    }
    if (!mesmoJogo) {
        return clonarGameStateV2(novo);
    }
    const temDueloNovo = novo.times.length > 0 || novo.rodadas.length > 0 || novo.status !== null;
    if (novo.codigo === "MatchmakingJoined" && !temDueloNovo) {
        return {
            ...clonarGameStateV2(anterior),
            ...clonarGameStateV2(novo),
            times: [],
            rodadas: [],
            rodada: null,
            rodadaAtual: null,
            totalRodadas: null,
            multiplicadorAtual: null,
            status: null,
            resultado: null,
            opcoes: { ...OPCOES_PADRAO, healingRounds: [] },
        };
    }
    if (!temDueloNovo) {
        return {
            ...clonarGameStateV2(anterior),
            codigo: novo.codigo,
            gameId: novo.gameId ?? anterior.gameId,
            modo: novo.modo !== "desconhecido" ? novo.modo : anterior.modo,
            emFila: novo.emFila,
            atualizadoEm: novo.atualizadoEm,
            epochMs: novo.epochMs,
        };
    }
    const base = clonarGameStateV2(anterior);
    const times = novo.times.length > 0 ? novo.times : base.times;
    const rodadas = novo.rodadas.length > 0 ? novo.rodadas : base.rodadas;
    const opcoes = novo.rodadas.length > 0 || novo.times.length > 0 || novo.opcoes.competitiveGameMode !== null
        ? { ...novo.opcoes }
        : { ...base.opcoes };
    const status = novo.status ?? base.status;
    const modo = classificarModo(times, opcoes, status);
    const rodadaAtual = novo.rodadaAtual ?? base.rodadaAtual;
    const totalRodadas = novo.totalRodadas ?? base.totalRodadas;
    let rodada = novo.rodada;
    if (rodada === null && rodadaAtual !== null) {
        rodada = rodadas.find((r) => r.roundNumber === rodadaAtual) ?? null;
    }
    if (rodada === null)
        rodada = base.rodada;
    const multNovo = novo.times.map((t) => t.currentMultiplier).find((n) => n !== null);
    return {
        ...base,
        codigo: novo.codigo,
        gameId: novo.gameId ?? base.gameId,
        modo,
        movimento: novo.movimento !== "unknown" ? novo.movimento : base.movimento,
        status,
        resultado: novo.resultado ?? base.resultado,
        emFila: novo.emFila,
        times,
        rodadas,
        rodadaAtual,
        totalRodadas,
        rodada,
        multiplicadorAtual: multNovo ?? novo.multiplicadorAtual ?? base.multiplicadorAtual,
        opcoes,
        atualizadoEm: novo.atualizadoEm,
        epochMs: novo.epochMs,
    };
}
export function clonarGameStateV2(estado) {
    return {
        ...estado,
        times: estado.times.map((t) => ({
            ...t,
            players: t.players.map((p) => ({ ...p })),
            roundResults: t.roundResults.map((r) => ({ ...r })),
        })),
        rodadas: estado.rodadas.map((r) => ({ ...r })),
        rodada: estado.rodada ? { ...estado.rodada } : null,
        opcoes: { ...estado.opcoes, healingRounds: [...estado.opcoes.healingRounds] },
    };
}
export function resumoGameStateV2(estado) {
    return {
        codigo: estado.codigo,
        gameId: estado.gameId,
        modo: estado.modo,
        movimento: estado.movimento,
        status: estado.status,
        resultado: estado.resultado,
        emFila: estado.emFila,
        rodadaAtual: estado.rodadaAtual,
        totalRodadas: estado.totalRodadas,
        multiplicador: estado.multiplicadorAtual,
        times: estado.times.map((t) => ({
            nome: t.name,
            vida: t.health,
            multiplicador: t.currentMultiplier,
            jogadores: t.players.length,
        })),
        competitivo: estado.opcoes.competitiveGameMode,
        ranqueado: estado.opcoes.isRated,
        semCura: estado.opcoes.disableHealing || estado.opcoes.healingRounds.length === 0,
        duracaoRodadaS: estado.opcoes.roundTime,
    };
}
/**
 * Criterios Team Duels 2v2 observados no WS real (DuelStarted/DuelNewRound):
 * 2 times, 2 jogadores por time, vida por time, multiplicador por time,
 * sem cura (disableHealing=true), StandardDuels e multiplicadores por rodada.
 */
export function avaliarTeamDuelsV2(estado) {
    const times = estado.times;
    const criterios = [];
    const aplicavel = times.length > 0 || estado.opcoes.isTeamDuels || estado.modo === "team-duel";
    const doisTimes = times.length === 2;
    criterios.push({
        id: "dois_times",
        ok: doisTimes,
        detalhe: `${times.length} time(s)`,
    });
    const porTime = times.map((t) => t.players.length);
    criterios.push({
        id: "dois_jogadores_por_time",
        ok: doisTimes && porTime.every((n) => n === 2),
        detalhe: `jogadores por time: ${porTime.join("/") || "—"}`,
    });
    const vidas = times.map((t) => t.health);
    criterios.push({
        id: "vida_por_time",
        ok: doisTimes && vidas.every((v) => v !== null && v >= 0),
        detalhe: `vida: ${vidas.map((v) => (v === null ? "—" : String(v))).join(" / ") || "—"}`,
    });
    const mults = times.map((t) => t.currentMultiplier);
    const multsIguais = mults.length > 0 &&
        mults.every((m) => m !== null && m > 0) &&
        mults.every((m) => m === mults[0]);
    criterios.push({
        id: "multiplicador_por_time",
        ok: multsIguais,
        detalhe: `multiplicador: ${mults.map((m) => (m === null ? "—" : String(m))).join(" / ") || "—"}`,
    });
    const semCura = estado.opcoes.disableHealing === true ||
        estado.opcoes.healingRounds.length === 0 ||
        (estado.rodadas.length > 0 && estado.rodadas.every((r) => !r.isHealingRound));
    criterios.push({
        id: "sem_cura",
        ok: aplicavel ? semCura : false,
        detalhe: `disableHealing=${String(estado.opcoes.disableHealing)} · healingRounds=[${estado.opcoes.healingRounds.join(",")}]`,
    });
    const competitivoOk = estado.opcoes.competitiveGameMode === null ||
        /^(StandardDuels|TeamDuels)$/i.test(estado.opcoes.competitiveGameMode);
    criterios.push({
        id: "modo_competitivo",
        ok: aplicavel ? competitivoOk : false,
        detalhe: `competitiveGameMode=${estado.opcoes.competitiveGameMode ?? "—"}`,
    });
    const rodadasComMult = estado.rodadas.filter((r) => r.multiplier !== null);
    const rodadasOk = estado.rodadas.length === 0 ||
        (rodadasComMult.length === estado.rodadas.length &&
            rodadasComMult.every((r) => (r.multiplier ?? 0) >= 1 && (r.damageMultiplier ?? 1) >= 0));
    criterios.push({
        id: "multiplicador_por_rodada",
        ok: aplicavel ? rodadasOk : false,
        detalhe: `${rodadasComMult.length}/${estado.rodadas.length} rodadas com multiplicador`,
    });
    const primeira2x = estado.rodadas.find((r) => (r.multiplier ?? 0) >= 2);
    return {
        aplicavel,
        valido: aplicavel && criterios.every((c) => c.ok),
        criterios,
        totalTimes: times.length,
        jogadoresPorTime: porTime,
        vidas,
        multiplicadorAtual: estado.multiplicadorAtual,
        rodadaMultiplicador2x: primeira2x?.roundNumber ?? null,
        modo: estado.modo,
    };
}
