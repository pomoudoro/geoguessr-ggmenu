/**
 * Host Steam via CDP puro (Node 24). Anexa ao GeoGuessr.exe
 * (--remote-debugging-port=9222), captura panoIds de frames WS e de
 * location-health/loaded, resolve keyless pelo Resolver e injeta o bundle
 * do Core num isolated world do iframe www.geoguessr.com.
 * NÃO usa MCP, não usa API key, não adiciona dependências.
 */
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { normalizarIdioma } from "../../core/i18n.js";
import { CacheResolver } from "../../resolver/cache.js";
import { FileStorage } from "../../resolver/cache-file.js";
import { Resolver } from "../../resolver/resolver.js";
import { ClienteCDP } from "./cdp.js";
import { MAX_CORPO_FETCH, configFetchHost, deveBloquearFetch, extrairMetadataResposta, extrairPanoIdDaRequisicaoFetch, metadataTemCoordenadas, montarPadroesFetch, respostaOkDeMetadata, reescritaPermitidaFetch, urlPermitidaFetch, urlSanitizadaFetch, } from "./fetch-intercept.js";
import { estadoMapaCalibracao, expandirMiniMapaDom, executarAutoPinNoDom, geoParaPixelMiniMapa, geoParaPixelMiniMapaTransformado, interpretarEstadoMapa, interpretarSetasPano, montarExpressaoEstadoMapaMiniMapa, montarExpressaoRestaurarMapaMiniMapa, montarExpressaoSetasPano, pixelCliqueEfetivo, pixelParaGeoMiniMapa, pixelParaGeoMiniMapaTransformado, sondarMiniMapaDom, validarPinoAuto, validarSeletoresAuto, } from "./dom.js";
import { decodificarPngBase64 } from "./png.js";
import { ScreencastLocal } from "./screencast.js";
import { OcrLocal } from "./ocr.js";
import { GeoClipLocal, dirGeoClipPadrao, instalarGeoClip, removerGeoClip, statusGeoClip, } from "./geoclip.js";
import { BuscadorOnde, ONDE_CHROME_PADRAO, ONDE_TIMEOUT_PADRAO_MS, escolherPortaOnde } from "./onde.js";
import { CONFIG_REMOTA_PADRAO, URL_CONFIG_REMOTA_PADRAO, aplicarRotasRemotas, resolverConfigRemota, } from "./remote-config.js";
import { API_RELEASE_PADRAO, aplicarAtualizacao, baixarAtualizacao, lerEstadoUpdates, lerVersaoPacote, rollbackAtualizacao, salvarEstadoUpdates, salvarPacoteBaixado, verificarAtualizacao, } from "./update.js";
import { AUTO_PIN_BINDING, HOOK_BINDING, INJECAO_BINDING, ONBOARDING_BINDING, construirFrameEmoteSintetico, extrairEmoteChatWS, extrairEventoDueloWS, extrairMetaDaRodada, extrairPanoIdDeLocationHealth, extrairPanoIdsDeFrameWS, extrairPanoIdsDeTexto, mesclarMetaRodada, montarExpressaoAplicarConfigAuto, montarExpressaoCliqueDom, montarExpressaoConsumirAutoPins, montarExpressaoConsultarAutoplay, montarExpressaoDescobrirSelfId, montarExpressaoEntregarEventoHud, montarExpressaoEnviarWsSintetico, montarExpressaoVisibilidade, montarExpressaoEntregarAutoplay, montarExpressaoEntregarGameState, montarExpressaoEntregarIa, montarExpressaoEntregarOnde, montarExpressaoEntregarOnboarding, montarExpressaoEntregarPalpite, montarExpressaoEntregarPistas, montarExpressaoEntregarPano, montarExpressaoEntregarResposta, montarExpressaoEntregarRespostaArmada, montarExpressaoEstadoPickerEmote, montarExpressaoInstalarAutoPin, montarExpressaoInstalarInjecao, montarExpressaoInstalarOnboarding, montarExpressaoLerTimerRodada, montarExpressaoProntidaoAuto, montarExpressaoSlotsEmote, montarExpressaoSondaTela, montarExpressaoVerificarCore, normalizarEmoteSintetico, normalizarPanoIdFlexivel, selecionarAlvos, } from "./parse.js";
import { EMOJI_GG, EMOJI_POR_HOTKEY, escolherSlotEmoji, normalizarConfigEmoji, normalizarEmote, planejarReacaoEmoji, podeEnviarEmojiAgora, } from "./emoji.js";
import { normalizarSnapshotTela } from "../../core/tela.js";
import { extrairGameStateV2 } from "../../core/gamestate.js";
import { SondaModo } from "../../core/mode-probe.js";
import { CAMINHO_HOOKS_RELATIVO, HOOKS_RELEASE_TIMEOUT_MS, configHooksHost, interpretarEventoHook, montarExpressaoInstalarHooksAgora, montarFonteBootHooks, urlRecebeHooks, } from "./hooks.js";
import { decidirAutoplay, estadoAutoplayInicial, normalizarConfigAutoplay, pausarAutoplay, planejarPreAquecimento, registrarFalhaClique, registrarSucessoClique, resumoAutoplay, restaurarEstadoAutoplay, retomarAutoplay, serializarEstadoAutoplay, } from "../../core/autoplay.js";
import { DURACAO_POS_PALPITE_PADRAO_S, limitarPausaPrazo, nivelPorPrazo, planejarAcoesPano, planejarOrcamentoTempo, planejarPalpiteHumano, podeAcaoOpcional, RESERVA_EXECUTOR_CAMERA_MS, RANGES_HUMANO_SCORE, normalizarScoreHumano, regrasSessaoDeConfig, resolverPerfilHumano, SessaoHumanizada, sortearAtrasoHumanoMs, sortearPressMs, sortearPressUrgenciaMs, trajetoriaBezier, trajetoriaBezierRapida, } from "../../core/humanizer.js";
import { distanciaHaversineM, montarRegistroTelemetria, pontuacaoPlausivelM, } from "./telemetry.js";
import { escreverDashboardHtml, iniciarServidorDashboard, validarPatchConfigHub, } from "./dashboard.js";
import { iniciarServidorPonte } from "./bridge.js";
import { enviarWebhook, urlWebhookValida } from "./webhook.js";
import { salvarSnapshot } from "./snapshots.js";
const HUMAN_CONFIG_PADRAO = {
    on: true,
    perfil: "auto",
    offset: true,
    mouse: true,
    actions: true,
    max_daily: 30,
    range: "off",
    range_min: 3500,
    range_max: 4700,
    janela_inicio: 0,
    janela_fim: 24,
    fadiga_apos: 10,
    max_derrotas: 3,
    pausa_min: 15,
    pausa_max: 45,
    pausa_longa_min: 60,
    pausa_longa_max: 180,
    pausa_longa_apos: 5,
};
function clampIntV(v, padrao, min, max) {
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
    if (!Number.isFinite(n))
        return padrao;
    return Math.min(max, Math.max(min, Math.trunc(n)));
}
function normalizarHumanConfigHost(bruto) {
    const b = { ...HUMAN_CONFIG_PADRAO, ...bruto, on: true };
    const perfil = b.perfil === "move" || b.perfil === "nomove" || b.perfil === "nmpz" ? b.perfil : "auto";
    const rangeCandidato = String(b.range ?? "off");
    const range = rangeCandidato === "alto" || rangeCandidato === "medio" || rangeCandidato === "baixo" || rangeCandidato === "custom"
        ? rangeCandidato
        : "off";
    let rangeMin = normalizarScoreHumano(b.range_min, 3500);
    let rangeMax = normalizarScoreHumano(b.range_max, 4700);
    if (range === "alto" || range === "medio" || range === "baixo") {
        rangeMin = RANGES_HUMANO_SCORE[range].min;
        rangeMax = RANGES_HUMANO_SCORE[range].max;
    }
    else if (rangeMin > rangeMax) {
        [rangeMin, rangeMax] = [rangeMax, rangeMin];
    }
    const pausaMin = clampIntV(b.pausa_min, 15, 0, 600);
    const pausaMax = Math.max(pausaMin, clampIntV(b.pausa_max, 45, 0, 600));
    const plMin = clampIntV(b.pausa_longa_min, 60, 0, 1800);
    const plMax = Math.max(plMin, clampIntV(b.pausa_longa_max, 180, 0, 1800));
    const ji = clampIntV(b.janela_inicio, 0, 0, 24);
    const jf = clampIntV(b.janela_fim, 24, 0, 24);
    return {
        on: true,
        perfil,
        offset: b.offset !== false,
        mouse: b.mouse !== false,
        actions: b.actions !== false,
        max_daily: clampIntV(b.max_daily, 30, 1, 200),
        range,
        range_min: rangeMin,
        range_max: rangeMax,
        janela_inicio: ji,
        janela_fim: jf,
        fadiga_apos: clampIntV(b.fadiga_apos, 10, 0, 100),
        max_derrotas: clampIntV(b.max_derrotas, 3, 1, 10),
        pausa_min: pausaMin,
        pausa_max: pausaMax,
        pausa_longa_min: plMin,
        pausa_longa_max: plMax,
        pausa_longa_apos: clampIntV(b.pausa_longa_apos, 5, 1, 50),
    };
}
function regrasDaSessaoHumana(cfg) {
    return regrasSessaoDeConfig(cfg ?? undefined);
}
function mensagem(erro) {
    if (erro instanceof Error)
        return erro.message;
    return String(erro);
}
/** Intervalo do polling de fallback da fila AUTO-PIN (o binding acorda antes). */
const AUTO_POLL_MS = 25;
/** Pausa entre mousePressed e mouseReleased do clique sintético (auto-probe usou 100 ms). */
const CLIQUE_PRESS_MS = 20;
/** Espera por reset do mini-mapa (rodada anterior expandida) antes de aceitar mapa já expandido. */
const ESPERA_RESET_MINI_MS = 150;
/**
 * Orçamento do gate de rodada ao vivo (mini-mapa + GUESS) quando o Core vai
 * agendar AUTO-PIN. No Duels Solo a UI viva aparece ~4 s após `DuelStarted`.
 */
const AUTO_READY_PRAZO_MS = 12000;
/**
 * Espera após o mini-mapa expandir antes de armar o timer do Core: deixa o
 * renderer assentar os tiles/render do mapa (o setTimeout dispara na hora e o
 * binding chega sem atraso de main thread ocupada).
 */
const AUTO_SETTLE_POS_EXPANSAO_MS = 1000;
/** Atrasa o ONDE (Chrome aux) para não disputar o event loop com o timer AUTO. */
const AUTO_ONDE_ATRASO_MS = 1200;
/** Espera o pano renderizar antes do screenshot de OCR/IA (fora do caminho crítico). */
const PANO_EXTRAS_ATRASO_MS = 450;
/** Janela de dedupe de frames WS identicos (CDP Network x hooks). */
const JANELA_DEDUPE_WS_MS = 1500;
function interpretarProjecaoMaps(valor) {
    if (valor === null || typeof valor !== "object" || Array.isArray(valor))
        return null;
    const o = valor;
    if (typeof o.x !== "number" || !Number.isFinite(o.x))
        return null;
    if (typeof o.y !== "number" || !Number.isFinite(o.y))
        return null;
    if (typeof o.clampado !== "boolean")
        return null;
    const fonte = typeof o.fonte === "string" ? o.fonte.slice(0, 32) : "";
    return { x: o.x, y: o.y, clampado: o.clampado, fonte };
}
function interpretarGeoMaps(valor) {
    if (valor === null || typeof valor !== "object" || Array.isArray(valor))
        return null;
    const o = valor;
    if (typeof o.lat !== "number" || !Number.isFinite(o.lat) || o.lat < -90 || o.lat > 90)
        return null;
    if (typeof o.lng !== "number" || !Number.isFinite(o.lng) || o.lng < -180 || o.lng > 180)
        return null;
    return { lat: o.lat, lng: o.lng };
}
function interpretarSetasMaps(valor) {
    if (!Array.isArray(valor))
        return [];
    const saida = [];
    for (const bruto of valor.slice(0, 16)) {
        if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto))
            continue;
        const o = bruto;
        if (typeof o.x !== "number" || !Number.isFinite(o.x) || o.x < -10000 || o.x > 20000)
            continue;
        if (typeof o.y !== "number" || !Number.isFinite(o.y) || o.y < -10000 || o.y > 20000)
            continue;
        const label = typeof o.label === "string" && o.label.trim() !== "" ? o.label.trim().slice(0, 40) : "Go (maps)";
        saida.push({ label, x: Math.round(o.x), y: Math.round(o.y) });
    }
    return saida;
}
class HostSteam {
    #porta;
    #corePath;
    #cacheDir;
    #logDir;
    #selectorsPath;
    #durationMs;
    #connectTimeoutMs;
    #once;
    #hooksConfig;
    #injecaoAtiva;
    #mapsDirect;
    /** Ultimo estado de panorama/mapa vindo dos eventos `mapa` dos hooks. */
    #mapsPano = null;
    #mapsMapa = null;
    #mapsLogMs = 0;
    #mapsPanoLog = null;
    #mapsDiretoEstado = "desconhecido";
    #fetchConfig;
    #fetchPadroes;
    #fetchSessoes = new Set();
    #fetchPausas = new Map();
    /** Metadados (lat/lng/pais/rodada) capturados de respostas de API/Maps, por panoId. */
    #fetchMetas = new Map();
    /** Dedupe de corpos de API entre hooks (fetch/XHR) e `Fetch.enable` do CDP. */
    #corposApiVistos = new Map();
    #hookTextoInjetado;
    #hookPathCustom;
    #hookReleaseTimeoutMs;
    #hookTexto = "";
    #sinal;
    #fetchImpl;
    #wsImpl;
    #resolverInjetado;
    #logCustom;
    #sleepCustom;
    #coreInjetado;
    #ondeAtivo;
    #chromePath;
    #mapsPorta;
    #ondeTimeoutMs;
    #buscadorInjetado;
    #autoConfig;
    #humanAtivo;
    #humanConfig;
    #probeAtivo;
    #autoplayConfig;
    #emojiConfig;
    #streamerAtivo;
    #cardAtivo;
    #lang;
    #webhookUrl;
    #bridgePorta;
    #bridgeToken;
    #dashboardPorta;
    #snapshotsAtivo;
    #dataDir;
    #configRemotaAtiva;
    #configRemotaUrl;
    #configRemotaCachePath;
    #chavePublicaRemota;
    #chavePublicaUpdate;
    #updateApiUrl;
    #raizPacote;
    #versaoAtual;
    #configRemota = CONFIG_REMOTA_PADRAO;
    #seletoresRemotos = null;
    #seletoresLocais = null;
    #rotasRemotas = [];
    #configRemotaEstado = { fonte: "local", versao: 0, rotas: 0, seletores: false, motivo: null, atualizadoEm: null };
    #updateEmAndamento = false;
    #ocrAtivo;
    #iaAtivo;
    #ocrTimeoutMs;
    #iaTimeoutMs;
    #geoclipDir;
    #ocr;
    #ia;
    #screencast;
    #extrasEmAndamento = new Set();
    #geoclipInstalando = false;
    #playerId = null;
    #selfIdDescoberto = false;
    #emojiTimer = null;
    #emojiPendente = null;
    #emojiEnviando = false;
    #ultimaReacaoMs = null;
    #ultimoEnvioEmojiMs = 0;
    #ultimoEnvioEmojiCodigo = null;
    #autoplayClicando = false;
    #logArquivo = null;
    #probeArquivo = null;
    #autoplayArquivo = null;
    #heatmapEstado = null;
    #sonda = new SondaModo();
    #autoplayEstado = estadoAutoplayInicial();
    #autoplayFinalizado = false;
    #sessaoHumana = null;
    #preAquecimentoFeito = false;
    #visibilidadeAnterior = null;
    #dashboardServidor = null;
    #bridgeServidor = null;
    #errosRecentesMs = [];
    #ultimoWebhookErroMs = 0;
    #logsRecentes = [];
    #inicioRodadaMs = null;
    #emojisEnviadosRodada = 0;
    #emotesOponenteRodada = 0;
    #rodadasTelemetriaPartida = [];
    #ultimaUrgenciaRodada = null;
    #ultimaRodadaNumero = null;
    /** true depois de ver um pano/rodada neste host (distingue resultado antigo no boot). */
    #viuPanoNesteHost = false;
    #uiTimer = null;
    #uiPollando = false;
    #pausaCore = null;
    #mouseAtual = { x: 0, y: 0 };
    #mouseIniciado = false;
    #coreTexto = "";
    #resolver = null;
    #seletores = null;
    #cdp = null;
    #buscadorOnde = null;
    #ondesAgendados = new Set();
    #ondes = 0;
    #sessoes = new Map();
    #registrandoSessoes = new Map();
    #bindingSessoes = new Set();
    #hookSessoes = new Set();
    #hookBindingSessoes = new Set();
    /** Identificador de `Page.addScriptToEvaluateOnNewDocument` por sessao (para remover ao desligar). */
    #hookBootScripts = new Map();
    #hookInstalando = new Map();
    /** Dedupe de frames WS entre CDP Network e hooks (hash -> epoch ms). */
    #framesWsVistos = new Map();
    /** Ultimos frames WS enviados pelo jogo (validacao de acoes sinteticas Fase 4). */
    #wsEnviados = [];
    /** Ultimo ChatMessage/Emote recebido (topico/sala/contexto) para envio sintetico Fase 4. */
    #ultimoEmoteChat = null;
    #autoProntos = new Map();
    /** Janela curta apos andar com as setas: ignora o panoId do proprio deslocamento. */
    #ignorarPanoAteMs = 0;
    /** Insta guess do oponente: instante em que o WS avisou palpite alheio nesta rodada. */
    #oponentePalpitouMs = null;
    /** Instante em que NOS clicamos GUESS nesta rodada (DuelPlayerGuessed proprio). */
    #nossoPalpiteMs = null;
    /** Duracao do timer pos-palpite informada pelo servidor (s). */
    #duracaoPosPalpiteS = DURACAO_POS_PALPITE_PADRAO_S;
    /** Ultima leitura do timer pos-palpite da rodada (extrapolada entre ticks). */
    #timerRodada = null;
    #autoPayloads = [];
    #autoDrenando = false;
    #autoDrenarPedido = false;
    #contextId = null;
    #sessaoCtx = null;
    #garantindo = null;
    #vistos = new Map();
    #metas = new Map();
    #respostas = new Map();
    #ultimoPano = null;
    #healthReq = new Set();
    #fila = Promise.resolve();
    #reqId = 0;
    #panos = 0;
    #entregues = 0;
    #autoPins = 0;
    #pollTimer = null;
    #pollando = false;
    #durationTimer = null;
    #acordarFecha = null;
    #encerrar = false;
    #encerrarMotivo = null;
    #motivoFalha = null;
    constructor(opcoes) {
        this.#porta = opcoes.porta ?? 9222;
        this.#corePath = opcoes.corePath ?? "dist/core/core.js";
        this.#cacheDir = opcoes.cacheDir ?? "data/cache";
        this.#logDir = opcoes.logDir ?? "data/logs";
        this.#selectorsPath = opcoes.selectorsPath ?? null;
        this.#durationMs = opcoes.durationMs ?? 0;
        this.#connectTimeoutMs = opcoes.connectTimeoutMs ?? 15000;
        this.#once = opcoes.once === true;
        this.#hooksConfig = configHooksHost({
            hooks: opcoes.hooks,
            fetchIntercept: opcoes.fetchIntercept,
            mapsHook: opcoes.mapsHook,
            wsSend: opcoes.wsSend,
        });
        this.#injecaoAtiva = opcoes.injecao !== false;
        this.#mapsDirect = opcoes.mapsDirect === true;
        const fetchAtivo = opcoes.fetchIntercept !== false;
        this.#fetchConfig = configFetchHost({
            observar: fetchAtivo,
            bloquearTelemetria: fetchAtivo && opcoes.fetchBlockTelemetry === true,
            bloquearScripts: fetchAtivo && opcoes.fetchBlockScripts === true,
            reescrever: fetchAtivo && opcoes.fetchRewrite === true,
            reescritas: opcoes.fetchRewrites ?? null,
            urlsBloqueadas: opcoes.fetchBlockUrls ?? null,
            timeoutMs: opcoes.fetchTimeoutMs,
        });
        this.#fetchPadroes = montarPadroesFetch(this.#fetchConfig);
        this.#hookTextoInjetado = typeof opcoes.hooksTexto === "string" ? opcoes.hooksTexto : null;
        const hp = typeof opcoes.hooksPath === "string" ? opcoes.hooksPath.trim() : "";
        this.#hookPathCustom = hp !== "" ? hp : null;
        const hrt = opcoes.hooksReleaseTimeoutMs;
        this.#hookReleaseTimeoutMs =
            typeof hrt === "number" && Number.isFinite(hrt) ? Math.max(100, Math.min(30_000, Math.trunc(hrt))) : HOOKS_RELEASE_TIMEOUT_MS;
        this.#sinal = opcoes.sinal ?? null;
        this.#fetchImpl = opcoes.fetchImpl ?? fetch;
        this.#wsImpl = opcoes.WebSocketImpl ?? WebSocket;
        this.#resolverInjetado = opcoes.resolver ?? null;
        this.#logCustom = opcoes.log ?? null;
        this.#sleepCustom = opcoes.sleep ?? null;
        this.#coreInjetado = opcoes.coreTexto ?? null;
        this.#ondeAtivo = opcoes.onde !== false;
        this.#chromePath = opcoes.chromePath ?? ONDE_CHROME_PADRAO;
        this.#mapsPorta =
            opcoes.mapsPort === undefined || opcoes.mapsPort === 0 ? escolherPortaOnde() : opcoes.mapsPort;
        this.#ondeTimeoutMs = opcoes.ondeTimeoutMs ?? ONDE_TIMEOUT_PADRAO_MS;
        this.#buscadorInjetado = opcoes.buscadorOnde ?? null;
        const delay = opcoes.autoDelay;
        const jitter = opcoes.autoJitter;
        this.#autoConfig = {
            pin: opcoes.autoPin === true,
            submit: opcoes.autoSubmit === true,
            only_move: opcoes.autoOnlyMove !== false,
            delay: typeof delay === "number" && Number.isFinite(delay) && delay >= 0 ? delay : 400,
            jitter: typeof jitter === "number" && Number.isFinite(jitter) && jitter >= 0 ? jitter : 120,
        };
        this.#humanAtivo = opcoes.human === true;
        const perfilBruto = typeof opcoes.humanProfile === "string" ? opcoes.humanProfile : "auto";
        const perfil = perfilBruto === "move" || perfilBruto === "nomove" || perfilBruto === "nmpz" ? perfilBruto : "auto";
        this.#humanConfig = this.#humanAtivo
            ? normalizarHumanConfigHost({
                perfil,
                offset: opcoes.humanOffset,
                mouse: opcoes.humanMouse,
                actions: opcoes.humanActions,
                max_daily: opcoes.humanMaxDaily,
                range: opcoes.humanRange,
                range_min: opcoes.humanRangeMin,
                range_max: opcoes.humanRangeMax,
                janela_inicio: opcoes.humanJanelaInicio,
                janela_fim: opcoes.humanJanelaFim,
                fadiga_apos: opcoes.humanFadigaApos,
                max_derrotas: opcoes.humanMaxDerrotas,
                pausa_min: opcoes.humanPausaMin,
                pausa_max: opcoes.humanPausaMax,
                pausa_longa_min: opcoes.humanPausaLongaMin,
                pausa_longa_max: opcoes.humanPausaLongaMax,
                pausa_longa_apos: opcoes.humanPausaLongaApos,
            })
            : null;
        this.#probeAtivo = opcoes.probe === true;
        this.#autoplayConfig = normalizarConfigAutoplay({
            on: opcoes.autoplay === true,
            mode: opcoes.autoplayMode === "team"
                ? "team"
                : opcoes.autoplayMode === "daily"
                    ? "daily"
                    : opcoes.autoplayMode === "competitive"
                        ? "competitive"
                        : "solo",
            requeue: opcoes.autoplayRequeue !== false,
            max_hour: opcoes.autoplayMaxHour,
            cooldown_s: opcoes.autoplayCooldownS,
            max_loss: opcoes.autoplayMaxLoss,
            legit: opcoes.autoplayLegit === true,
            legit_mode: opcoes.autoplayLegitMode === "partidas" ? "partidas" : "vitorias",
            legit_cada: opcoes.autoplayLegitCada,
        });
        this.#emojiConfig = normalizarConfigEmoji({
            on: opcoes.emojiReact === true,
            mode: opcoes.emojiMode,
            chance: opcoes.emojiChance,
            cooldown_s: opcoes.emojiCooldownS,
        });
        const pid = typeof opcoes.playerId === "string" ? opcoes.playerId.trim() : "";
        this.#playerId = pid !== "" ? pid : null;
        this.#streamerAtivo = opcoes.streamer === true;
        this.#cardAtivo = opcoes.card !== false;
        this.#lang = normalizarIdioma(opcoes.lang) ?? "pt";
        const wurl = typeof opcoes.webhookUrl === "string" ? opcoes.webhookUrl.trim() : "";
        this.#webhookUrl = wurl !== "" && urlWebhookValida(wurl) ? wurl : null;
        this.#bridgePorta =
            typeof opcoes.bridgePort === "number" && Number.isInteger(opcoes.bridgePort) && opcoes.bridgePort >= 0 && opcoes.bridgePort <= 65535
                ? opcoes.bridgePort
                : 0;
        const btok = typeof opcoes.bridgeToken === "string" ? opcoes.bridgeToken.trim() : "";
        this.#bridgeToken = btok !== "" ? btok : null;
        this.#dashboardPorta =
            typeof opcoes.dashboardPort === "number" &&
                Number.isInteger(opcoes.dashboardPort) &&
                opcoes.dashboardPort >= 0 &&
                opcoes.dashboardPort <= 65535
                ? opcoes.dashboardPort
                : 0;
        this.#snapshotsAtivo = opcoes.snapshots === true;
        const dd = typeof opcoes.dataDir === "string" ? opcoes.dataDir.trim() : "";
        this.#dataDir = dd !== "" ? dd : "data";
        this.#configRemotaAtiva = opcoes.remoteConfig === true;
        const rcu = typeof opcoes.remoteConfigUrl === "string" ? opcoes.remoteConfigUrl.trim() : "";
        this.#configRemotaUrl = rcu !== "" ? rcu : URL_CONFIG_REMOTA_PADRAO;
        this.#configRemotaCachePath = join(this.#dataDir, "remote-config.json");
        this.#chavePublicaRemota = typeof opcoes.chavePublicaRemota === "string" && opcoes.chavePublicaRemota.trim() !== "" ? opcoes.chavePublicaRemota.trim() : null;
        this.#chavePublicaUpdate = typeof opcoes.chavePublicaUpdate === "string" && opcoes.chavePublicaUpdate.trim() !== "" ? opcoes.chavePublicaUpdate.trim() : null;
        const uau = typeof opcoes.updateApiUrl === "string" ? opcoes.updateApiUrl.trim() : "";
        this.#updateApiUrl = uau !== "" ? uau : API_RELEASE_PADRAO;
        const rp = typeof opcoes.raizPacote === "string" ? opcoes.raizPacote.trim() : "";
        this.#raizPacote = rp !== "" ? rp : process.cwd();
        const va = typeof opcoes.versaoAtual === "string" ? opcoes.versaoAtual.trim() : "";
        this.#versaoAtual = va !== "" ? va : lerVersaoPacote(this.#raizPacote) ?? "0.0.0";
        this.#ocrAtivo = opcoes.ocr === true;
        this.#iaAtivo = opcoes.ia === true;
        this.#ocrTimeoutMs = clampIntV(opcoes.ocrTimeoutMs, 20_000, 500, 120_000);
        this.#iaTimeoutMs = clampIntV(opcoes.iaTimeoutMs, 120_000, 1000, 300_000);
        const gcd = typeof opcoes.geoclipDir === "string" ? opcoes.geoclipDir.trim() : "";
        this.#geoclipDir = gcd !== "" ? gcd : dirGeoClipPadrao(this.#dataDir);
        this.#ocr = opcoes.ocrLocal ?? new OcrLocal();
        this.#ia = opcoes.geoclipLocal ?? new GeoClipLocal({ dir: this.#geoclipDir });
        this.#screencast = opcoes.screencast === true ? new ScreencastLocal(opcoes.screencastConfig ?? null) : null;
        if (this.#humanAtivo || this.#autoplayConfig.on) {
            this.#sessaoHumana = new SessaoHumanizada(regrasDaSessaoHumana(this.#humanConfig));
        }
    }
    #guardarLogRecente(linha) {
        this.#logsRecentes.push(linha);
        if (this.#logsRecentes.length > 40)
            this.#logsRecentes.splice(0, this.#logsRecentes.length - 40);
    }
    #log(evento, dados = {}) {
        if (evento === "error" && this.#webhookUrl !== null) {
            const agora = Date.now();
            this.#errosRecentesMs = this.#errosRecentesMs.filter((ms) => agora - ms < 60_000);
            this.#errosRecentesMs.push(agora);
            const n = this.#errosRecentesMs.length;
            if (n >= 3 && agora - this.#ultimoWebhookErroMs >= 60_000) {
                this.#ultimoWebhookErroMs = agora;
                this.#notificarWebhook("erros-repetidos", { errosNaJanela: n, ultimo: dados });
            }
        }
        const linha = { ts: new Date().toISOString(), evento, ...dados };
        this.#guardarLogRecente(linha);
        if (this.#logCustom !== null) {
            try {
                this.#logCustom(linha);
            }
            catch {
                /* nunca derruba */
            }
            return;
        }
        try {
            if (this.#logArquivo === null) {
                const selo = new Date().toISOString().replace(/[:.]/g, "-");
                this.#logArquivo = join(this.#logDir, `host-${selo}.jsonl`);
            }
            mkdirSync(this.#logDir, { recursive: true });
            appendFileSync(this.#logArquivo, JSON.stringify(linha) + "\n", "utf8");
        }
        catch {
            /* log nunca derruba o host */
        }
    }
    /** Log separado da operacao (`probe-*.jsonl` / `autoplay-*.jsonl`), longe do log do driver. */
    #logSeparado(tipo, evento, dados = {}) {
        const linha = { ts: new Date().toISOString(), evento, ...dados };
        this.#guardarLogRecente({ ...linha, canal: tipo });
        if (this.#logCustom !== null) {
            try {
                this.#logCustom({ ...linha, canal: tipo });
            }
            catch {
                /* nunca derruba */
            }
            return;
        }
        try {
            let arquivo = tipo === "probe" ? this.#probeArquivo : this.#autoplayArquivo;
            if (arquivo === null) {
                const selo = new Date().toISOString().replace(/[:.]/g, "-");
                arquivo = join(this.#logDir, `${tipo}-${selo}.jsonl`);
                if (tipo === "probe")
                    this.#probeArquivo = arquivo;
                else
                    this.#autoplayArquivo = arquivo;
            }
            mkdirSync(this.#logDir, { recursive: true });
            appendFileSync(arquivo, JSON.stringify(linha) + "\n", "utf8");
        }
        catch {
            /* log nunca derruba o host */
        }
    }
    #drenarSonda() {
        const registros = this.#sonda.drenar();
        for (const registro of registros) {
            this.#logSeparado("probe", "sonda", { ...registro });
        }
    }
    /** POST JSON best-effort em paradas/erros; nunca lanca nem bloqueia o host. */
    #notificarWebhook(evento, dados = {}) {
        const url = this.#webhookUrl;
        if (url === null)
            return;
        void enviarWebhook(url, { evento, ts: new Date().toISOString(), ...dados }, { fetchImpl: this.#fetchImpl })
            .then((r) => {
            this.#log("webhook", { evento, ok: r.ok, status: r.status, erro: r.erro });
        })
            .catch(() => undefined);
    }
    /** Persiste estado do autoplay + sessao humanizada em `<dataDir>/*.json`. */
    #salvarEstadoPersistido() {
        if (this.#logCustom !== null) {
            // Testes com log injetado normalmente nao querem tocar em disco; ainda
            // assim persistem se dataDir foi explicitamente configurado.
            if (this.#dataDir === "data")
                return;
        }
        if (!this.#autoplayConfig.on && this.#sessaoHumana === null)
            return;
        try {
            mkdirSync(this.#dataDir, { recursive: true });
            if (this.#autoplayConfig.on) {
                const arqAuto = join(this.#dataDir, "autoplay-state.json");
                writeFileSync(arqAuto, JSON.stringify(serializarEstadoAutoplay(this.#autoplayEstado, Date.now())), "utf8");
            }
            if (this.#sessaoHumana !== null) {
                const arqSessao = join(this.#dataDir, "sessao-humana.json");
                writeFileSync(arqSessao, JSON.stringify(this.#sessaoHumana.snapshot(new Date())), "utf8");
            }
        }
        catch (erro) {
            this.#log("error", { onde: "persistencia", motivo: mensagem(erro) });
        }
    }
    /** Anexa uma linha JSONL em `<logDir>/telemetria.jsonl`. */
    #anexarTelemetria(registro) {
        try {
            mkdirSync(this.#logDir, { recursive: true });
            appendFileSync(join(this.#logDir, "telemetria.jsonl"), JSON.stringify(registro) + "\n", "utf8");
        }
        catch (erro) {
            this.#log("error", { onde: "telemetria", motivo: mensagem(erro) });
        }
    }
    /**
     * Descarrega a telemetria das rodadas da partida: o resultado (quando
     * conhecido) vai no ultimo registro; cada rodada vira uma linha JSONL.
     */
    #registrarTelemetriaResultado(resultado, agoraMs) {
        const pendentes = this.#rodadasTelemetriaPartida;
        this.#rodadasTelemetriaPartida = [];
        if (pendentes.length === 0) {
            // Sem rodada coletada (ex.: tela de resultado antiga no boot): nao grava lixo.
            if (resultado === null)
                return;
            return;
        }
        for (let i = 0; i < pendentes.length; i++) {
            const r = pendentes[i];
            if (r === undefined)
                continue;
            const registro = {
                ...r,
                pontuacao: r.pontuacao ?? pontuacaoPlausivelM(r.distanciaM),
                resultado: resultado ?? r.resultado,
            };
            this.#anexarTelemetria(registro);
        }
    }
    /** Snapshot PNG + JSON da rodada (best-effort; so quando `--snapshots`). */
    async #salvarSnapshotRodada(tipo, rodada, meta = {}) {
        if (!this.#snapshotsAtivo || this.#encerrar)
            return;
        const cdp = this.#cdp;
        const page = this.#sessaoPagina();
        if (cdp === null || page === null)
            return;
        try {
            const r = await cdp.enviarBruto("Page.captureScreenshot", { format: "png", captureBeyondViewport: false }, page.sessionId, 4000);
            if (r.error !== undefined) {
                this.#log("snapshot", { tipo, rodada, ok: false, motivo: r.error.message ?? "erro" });
                return;
            }
            const data = r.result?.data;
            if (typeof data !== "string" || data.length === 0) {
                this.#log("snapshot", { tipo, rodada, ok: false, motivo: "sem dados" });
                return;
            }
            const res = salvarSnapshot(join(this.#dataDir, "snapshots"), {
                agoraMs: Date.now(),
                rodada,
                tipo,
                pngBase64: data,
                meta: { panoId: this.#ultimoPano, ...meta },
            });
            this.#log("snapshot", { tipo, rodada, ok: res.ok, png: res.png, meta: res.meta, motivo: res.motivo });
        }
        catch (erro) {
            this.#log("snapshot", { tipo, rodada, ok: false, motivo: mensagem(erro) });
        }
    }
    /**
     * Captura o pano atual em PNG para OCR/IA. Recorta a regiao central da
     * janela (fora do HUD/painel) quando o layout esta disponivel; qualquer
     * falha/timeout vira `{ok:false}` e nunca derruba o host.
     */
    async #capturarPngPano() {
        const cdp = this.#cdp;
        const page = this.#sessaoPagina();
        if (cdp === null || page === null)
            return { ok: false, motivo: "sem sessao de pagina" };
        if (this.#screencast !== null && this.#screencast.ativa && this.#screencast.sessao === page.sessionId) {
            const quadro = this.#screencast.quadroFresco(Date.now());
            if (quadro !== null)
                return { ok: true, png: quadro.png, origem: "screencast", idadeMs: quadro.idadeMs };
        }
        let clip;
        try {
            const m = await cdp.enviarBruto("Page.getLayoutMetrics", {}, page.sessionId, 2500);
            const r = (m.result ?? {});
            const vp = (r.cssVisualViewport ?? r.cssLayoutViewport ?? r.visualViewport ?? r.layoutViewport ?? null);
            if (vp !== null) {
                const w = typeof vp.clientWidth === "number" ? vp.clientWidth : 0;
                const h = typeof vp.clientHeight === "number" ? vp.clientHeight : 0;
                if (w >= 320 && h >= 240) {
                    // Regiao central: 84% da largura e 76% da altura (corta HUD superior,
                    // minimapa e painel lateral sem perder o conteudo do pano).
                    clip = {
                        x: Math.round(w * 0.08),
                        y: Math.round(h * 0.1),
                        width: Math.round(w * 0.84),
                        height: Math.round(h * 0.76),
                        scale: 1,
                    };
                }
            }
        }
        catch {
            clip = undefined;
        }
        const params = {
            format: "png",
            captureBeyondViewport: false,
            fromSurface: true,
        };
        if (clip !== undefined)
            params.clip = clip;
        try {
            const resp = await cdp.enviarBruto("Page.captureScreenshot", params, page.sessionId, 6000);
            if (resp.error !== undefined) {
                // Fallback sem clip em caso de recorte invalido/layout mudando.
                if (clip !== undefined) {
                    const resp2 = await cdp.enviarBruto("Page.captureScreenshot", { format: "png", captureBeyondViewport: false, fromSurface: true }, page.sessionId, 6000);
                    if (resp2.error === undefined && typeof resp2.result?.data === "string" && resp2.result.data !== "") {
                        return { ok: true, png: Buffer.from(resp2.result.data, "base64"), origem: "screenshot" };
                    }
                }
                return { ok: false, motivo: resp.error.message ?? "erro CDP" };
            }
            const data = resp.result?.data;
            if (typeof data !== "string" || data.length === 0)
                return { ok: false, motivo: "sem dados" };
            return { ok: true, png: Buffer.from(data, "base64"), origem: "screenshot" };
        }
        catch (erro) {
            return { ok: false, motivo: mensagem(erro) };
        }
    }
    /** Agenda OCR/IA para o pano entregue, fora da fila critica do host. */
    #agendarExtrasPano(panoId, rodada) {
        if (!this.#ocrAtivo && !this.#iaAtivo)
            return;
        if (this.#extrasEmAndamento.has(panoId))
            return;
        this.#extrasEmAndamento.add(panoId);
        void (async () => {
            try {
                if (PANO_EXTRAS_ATRASO_MS > 0)
                    await this.#dormir(PANO_EXTRAS_ATRASO_MS);
                if (this.#encerrar)
                    return;
                if (panoId !== this.#ultimoPano) {
                    this.#log("extras-pulado", { panoId, rodada, motivo: "pano-desatualizado" });
                    return;
                }
                await this.#processarExtrasPano(panoId, rodada);
            }
            catch (erro) {
                this.#log("error", { onde: "extras-pano", panoId, motivo: mensagem(erro) });
            }
            finally {
                this.#extrasEmAndamento.delete(panoId);
            }
        })();
    }
    async #processarExtrasPano(panoId, rodada) {
        const inicioMs = Date.now();
        const cap = await this.#capturarPngPano();
        const capturaMs = Date.now() - inicioMs;
        if (!cap.ok) {
            this.#log("extras-captura", { panoId, rodada, ok: false, motivo: cap.motivo, capturaMs });
            return;
        }
        this.#log("extras-captura", {
            panoId,
            rodada,
            ok: true,
            origem: cap.origem,
            bytes: cap.png.length,
            capturaMs,
            ...(cap.idadeMs !== undefined ? { idadeMs: cap.idadeMs } : {}),
        });
        const tarefas = [];
        if (this.#ocrAtivo)
            tarefas.push(this.#executarOcrPano(panoId, rodada, cap.png));
        if (this.#iaAtivo)
            tarefas.push(this.#executarIaPano(panoId, rodada, cap.png));
        await Promise.allSettled(tarefas);
    }
    async #executarOcrPano(panoId, rodada, png) {
        let r;
        try {
            r = await this.#ocr.reconhecer(png, { timeoutMs: this.#ocrTimeoutMs });
        }
        catch (erro) {
            r = {
                ok: false,
                texto: "",
                confianca: null,
                duracao_ms: null,
                idiomas: [],
                erro: mensagem(erro).slice(0, 160),
            };
        }
        if (!r.ok) {
            this.#log("ocr", {
                panoId,
                rodada,
                ok: false,
                motivo: r.erro ?? "ocr-falhou",
                duracao_ms: r.duracao_ms,
                entregue: false,
            });
            return;
        }
        if (r.texto.trim() === "") {
            this.#log("ocr", {
                panoId,
                rodada,
                ok: true,
                chars: 0,
                confianca: r.confianca,
                duracao_ms: r.duracao_ms,
                entregue: false,
                motivo: "sem-texto",
            });
            return;
        }
        const av = await this.#avaliar(montarExpressaoEntregarPistas({
            panoId,
            texto: r.texto,
            fonte: "ocr",
            confianca: r.confianca,
            duracao_ms: r.duracao_ms,
            ts: new Date().toISOString(),
        }));
        const entregue = av.ok && av.valor !== null && av.valor !== undefined;
        this.#log("ocr", {
            panoId,
            rodada,
            ok: true,
            chars: r.texto.length,
            confianca: r.confianca,
            duracao_ms: r.duracao_ms,
            entregue,
            motivo: entregue ? null : av.motivo,
        });
    }
    async #executarIaPano(panoId, rodada, png) {
        let r;
        try {
            r = await this.#ia.reconhecer(png, { topK: 3, timeoutMs: this.#iaTimeoutMs });
        }
        catch (erro) {
            r = {
                ok: false,
                candidatos: [],
                erro: mensagem(erro).slice(0, 160),
                duracao_ms: 0,
                modelo: "geoclip",
            };
        }
        const top = r.candidatos[0];
        const av = await this.#avaliar(montarExpressaoEntregarIa({
            panoId,
            ok: r.ok,
            candidatos: r.candidatos,
            erro: r.erro,
            duracao_ms: r.duracao_ms,
            modelo: r.modelo,
            ts: new Date().toISOString(),
        }));
        const entregue = av.ok && av.valor !== null && av.valor !== undefined;
        this.#log("ia", {
            panoId,
            rodada,
            ok: r.ok,
            candidatos: r.candidatos.length,
            top_pais: top?.pais ?? null,
            top_prob: top ? Math.round(top.prob * 1000) / 1000 : null,
            erro: r.erro,
            duracao_ms: r.duracao_ms,
            entregue,
            motivo: entregue ? null : av.motivo,
        });
    }
    #statusGeoClipHub() {
        const st = statusGeoClip(this.#geoclipDir);
        return {
            instalado: st.instalado,
            parcial: st.parcial,
            bytes: st.bytes,
            total_bytes: st.total_bytes,
            faltando: st.faltando,
            versao: st.versao,
            licenca: st.licenca,
            instalando: this.#geoclipInstalando,
            caminho: st.caminho,
        };
    }
    /** Regenera o snapshot HTML do dashboard em `<dataDir>/dashboard.html`. */
    #regenerarDashboard() {
        if (this.#logCustom !== null && this.#dataDir === "data")
            return;
        try {
            escreverDashboardHtml(this.#logDir, join(this.#dataDir, "dashboard.html"), Date.now());
        }
        catch (erro) {
            this.#log("error", { onde: "dashboard", motivo: mensagem(erro) });
        }
    }
    #dormir(ms) {
        if (this.#sleepCustom !== null)
            return this.#sleepCustom(ms);
        return new Promise((resolve) => {
            setTimeout(resolve, Math.max(0, ms));
        });
    }
    #customConfigHost() {
        return {
            on: this.#emojiConfig.on,
            mode: this.#emojiConfig.mode,
            chance: this.#emojiConfig.chance,
            cooldown_s: this.#emojiConfig.cooldown_s,
        };
    }
    #expressaoConfigCore() {
        return montarExpressaoAplicarConfigAuto(this.#autoConfig, this.#humanConfig ?? undefined, this.#autoplayConfig, this.#customConfigHost(), { streamer: this.#streamerAtivo, lang: this.#lang, injecao: this.#injecaoAtiva, card: this.#cardAtivo });
    }
    /** true quando a injeção profunda (hooks de main world) está efetivamente ligada. */
    #injecaoProfundaAtiva() {
        return this.#injecaoAtiva && this.#hooksConfig.ativo && this.#hookTexto !== "";
    }
    /** Reaplica AUTO/HUMAN/PLAY/CUSTOM/CFG no Core (usado pelo hub ao vivo). */
    async #sincronizarConfigCore() {
        const r = await this.#avaliar(this.#expressaoConfigCore(), true);
        if (!r.ok)
            this.#log("error", { onde: "config-core", motivo: r.motivo });
        return r;
    }
    #aplicarResultadoConfigRemota(r) {
        this.#configRemota = r.config;
        this.#rotasRemotas = r.config.rotas;
        this.#seletoresRemotos = r.config.seletores;
        this.#seletores = this.#seletoresRemotos ?? this.#seletoresLocais;
        this.#configRemotaEstado = {
            fonte: r.fonte,
            versao: r.config.versao,
            rotas: r.config.rotas.length,
            seletores: r.config.seletores !== null,
            motivo: r.motivo,
            atualizadoEm: new Date().toISOString(),
        };
    }
    /** Carrega config remota assinada (remota -> cache local -> padrao) antes de preparar. */
    async #carregarConfigRemotaInicial() {
        if (!this.#configRemotaAtiva) {
            this.#configRemota = CONFIG_REMOTA_PADRAO;
            this.#rotasRemotas = [];
            this.#seletoresRemotos = null;
            this.#configRemotaEstado = {
                fonte: "local",
                versao: 0,
                rotas: 0,
                seletores: false,
                motivo: "desligada",
                atualizadoEm: null,
            };
            return;
        }
        try {
            const r = await resolverConfigRemota({
                fetchImpl: this.#fetchImpl,
                url: this.#configRemotaUrl,
                cachePath: this.#configRemotaCachePath,
                chavePublicaB64: this.#chavePublicaRemota ?? undefined,
            });
            this.#aplicarResultadoConfigRemota(r);
            this.#log("remote-config", {
                fonte: r.fonte,
                versao: r.config.versao,
                rotas: r.config.rotas.length,
                seletores: r.config.seletores !== null,
                motivo: r.motivo,
                cacheSalvo: r.cacheSalvo,
            });
        }
        catch (erro) {
            this.#aplicarResultadoConfigRemota({
                config: CONFIG_REMOTA_PADRAO,
                fonte: "padrao",
                motivo: mensagem(erro),
                cacheSalvo: false,
            });
            this.#log("error", { onde: "remote-config", motivo: mensagem(erro) });
        }
    }
    async #atualizarConfigRemotaHub() {
        try {
            const r = await resolverConfigRemota({
                fetchImpl: this.#fetchImpl,
                url: this.#configRemotaUrl,
                cachePath: this.#configRemotaCachePath,
                chavePublicaB64: this.#chavePublicaRemota ?? undefined,
            });
            this.#aplicarResultadoConfigRemota(r);
            this.#log("remote-config", {
                fonte: r.fonte,
                versao: r.config.versao,
                rotas: r.config.rotas.length,
                seletores: r.config.seletores !== null,
                motivo: r.motivo,
                cacheSalvo: r.cacheSalvo,
                manual: true,
            });
            this.#regenerarDashboard();
            return { ok: true, ...this.#configRemotaEstado };
        }
        catch (erro) {
            this.#log("error", { onde: "remote-config", motivo: mensagem(erro) });
            return { ...this.#configRemotaEstado, ok: false, motivo: mensagem(erro) };
        }
    }
    async #verificarUpdateHub() {
        const res = await verificarAtualizacao({
            fetchImpl: this.#fetchImpl,
            versaoAtual: this.#versaoAtual,
            apiUrl: this.#updateApiUrl,
        });
        const estado = lerEstadoUpdates(this.#dataDir);
        const agoraIso = new Date().toISOString();
        if (!res.ok) {
            this.#log("update-check", { ok: false, motivo: res.motivo, atual: this.#versaoAtual });
            return { ok: false, motivo: res.motivo, atual: this.#versaoAtual, estado };
        }
        estado.disponivel =
            res.disponivel && res.release !== null ? { versao: res.release.versao, notas: res.release.notas, verificadoEm: agoraIso } : null;
        estado.ultimaAcao = "verificado";
        estado.atualizadoEm = agoraIso;
        salvarEstadoUpdates(this.#dataDir, estado);
        this.#log("update-check", {
            ok: true,
            atual: res.atual,
            ultima: res.ultima,
            disponivel: res.disponivel,
            versao: res.release?.versao ?? null,
        });
        this.#regenerarDashboard();
        return {
            ok: true,
            atual: res.atual,
            ultima: res.ultima,
            disponivel: res.disponivel,
            versao: res.release?.versao ?? null,
            notas: res.release?.notas ?? "",
            estado,
        };
    }
    /** Monta o payload do onboarding: deteccao de Steam/jogo + estado real de atualizacoes. */
    #entradaOnboarding(detectado) {
        const estado = lerEstadoUpdates(this.#dataDir);
        const versao = estado.disponivel?.versao ?? null;
        const entrada = { detectado, atualizacao: versao };
        if (versao === null && estado.atualizadoEm !== null)
            entrada.statusUpdate = "sem";
        return entrada;
    }
    /** Entrega o estado do onboarding ao Core (Steam/jogo, atualizacao disponivel). */
    async #entregarOnboardingNoCore(extra) {
        try {
            const entrada = { ...this.#entradaOnboarding(this.#sessaoAtual() !== null), ...(extra ?? {}) };
            await this.#avaliar(montarExpressaoEntregarOnboarding(entrada), true);
        }
        catch {
            /* onboarding e enriquecimento; nunca derruba o host */
        }
    }
    /** Pedido do Core (botao "Verificar atualizacao" do onboarding): consulta e entrega o resultado. */
    async #onboardingUpdatePedido() {
        try {
            const r = await this.#verificarUpdateHub();
            if (r.ok === true)
                await this.#entregarOnboardingNoCore();
            else
                await this.#entregarOnboardingNoCore({ atualizacao: null, statusUpdate: "erro" });
        }
        catch (erro) {
            this.#log("error", { onde: "onboarding-update", motivo: mensagem(erro) });
        }
    }
    async #instalarUpdateHub() {
        if (this.#updateEmAndamento)
            return { ok: false, motivo: "em-andamento" };
        this.#updateEmAndamento = true;
        const chave = this.#chavePublicaUpdate ?? undefined;
        try {
            const v = await verificarAtualizacao({
                fetchImpl: this.#fetchImpl,
                versaoAtual: this.#versaoAtual,
                apiUrl: this.#updateApiUrl,
            });
            if (!v.ok) {
                this.#log("update-instalar", { ok: false, motivo: v.motivo, etapa: "check" });
                return { ok: false, motivo: v.motivo, etapa: "check" };
            }
            if (!v.disponivel || v.release === null) {
                this.#log("update-instalar", { ok: true, atualizado: false, motivo: "sem-atualizacao", atual: v.atual, ultima: v.ultima });
                return { ok: true, atualizado: false, motivo: "sem-atualizacao", atual: v.atual, ultima: v.ultima };
            }
            const release = v.release;
            const d = await baixarAtualizacao({ fetchImpl: this.#fetchImpl, release, chavePublicaB64: chave });
            if (!d.ok) {
                this.#log("update-instalar", { ok: false, motivo: d.motivo, etapa: "download", versao: release.versao });
                return { ok: false, motivo: d.motivo, etapa: "download", versao: release.versao };
            }
            const salvo = salvarPacoteBaixado(this.#dataDir, d.pacote);
            if (salvo === null) {
                this.#log("update-instalar", { ok: false, motivo: "nao-foi-possivel-salvar", etapa: "salvar", versao: release.versao });
                return { ok: false, motivo: "nao-foi-possivel-salvar", etapa: "salvar", versao: release.versao };
            }
            const ap = aplicarAtualizacao({
                dataDir: this.#dataDir,
                raizPacote: this.#raizPacote,
                zipPath: salvo.arquivo,
                versaoNova: release.versao,
                versaoAnterior: this.#versaoAtual,
                sha256Esperado: salvo.sha256,
                assinaturaB64: salvo.assinatura,
                chavePublicaB64: chave,
            });
            if (ap.ok)
                this.#versaoAtual = release.versao;
            this.#log("update-instalar", {
                ok: ap.ok,
                motivo: ap.motivo ?? null,
                versaoAnterior: ap.versaoAnterior ?? this.#versaoAtual,
                versaoNova: release.versao,
                arquivos: ap.arquivos ?? 0,
                rollback: ap.rollback === true,
            });
            this.#regenerarDashboard();
            await this.#entregarOnboardingNoCore();
            return {
                ok: ap.ok,
                atualizado: ap.ok,
                motivo: ap.motivo ?? null,
                versaoAnterior: ap.versaoAnterior ?? null,
                versaoNova: release.versao,
                arquivos: ap.arquivos ?? 0,
                backupDir: ap.backupDir ?? null,
                rollback: ap.rollback === true,
                reiniciar: ap.ok,
            };
        }
        finally {
            this.#updateEmAndamento = false;
        }
    }
    async #rollbackUpdateHub() {
        const r = rollbackAtualizacao({ dataDir: this.#dataDir, raizPacote: this.#raizPacote });
        if (r.ok)
            this.#versaoAtual = r.versaoRestaurada ?? this.#versaoAtual;
        this.#log("update-rollback", {
            ok: r.ok,
            motivo: r.motivo ?? null,
            versaoRestaurada: r.versaoRestaurada ?? null,
            arquivos: r.arquivos ?? 0,
        });
        this.#regenerarDashboard();
        return {
            ok: r.ok,
            motivo: r.motivo ?? null,
            versaoRestaurada: r.versaoRestaurada ?? null,
            arquivos: r.arquivos ?? 0,
            reiniciar: r.ok,
        };
    }
    #emojiOcupado() {
        return this.#encerrar || this.#autoDrenando || this.#autoplayClicando || this.#emojiEnviando;
    }
    #contextoEmojiAgora(agoraMs, restanteS) {
        const restante = restanteS === undefined ? this.#restanteTimerCache(agoraMs) : restanteS;
        const orc = this.#orcamentoTempoAgora(restante, agoraMs);
        return {
            agoraMs,
            ultimaReacaoMs: this.#ultimaReacaoMs,
            urgencia: orc.nivel,
            restanteS: restante,
            ocupado: this.#emojiOcupado(),
        };
    }
    #agendarDescobrirSelfId() {
        if (this.#selfIdDescoberto)
            return;
        this.#selfIdDescoberto = true;
        void this.#avaliar(montarExpressaoDescobrirSelfId(), true)
            .then((r) => {
            if (r.ok && typeof r.valor === "string" && /^[a-f0-9]{16,40}$/i.test(r.valor)) {
                this.#playerId = r.valor;
                this.#log("emoji-self-id", { playerId: this.#playerId, fonte: "localStorage" });
            }
        })
            .catch(() => undefined);
    }
    /**
     * Processa um emote do chat (WS `ChatMessage`): ignora o proprio, loga o
     * oponente, planeja a reacao (modo/chance/cooldown/urgencia) e agenda o
     * envio humanizado. Revalida tudo no disparo do timer.
     */
    #processarEmoteChat(msg) {
        const agoraMs = Date.now();
        if (this.#playerId !== null && msg.sourceId === this.#playerId)
            return;
        // Eco do emoji que acabamos de enviar: aprende o proprio sourceId e ignora.
        const eco = this.#ultimoEnvioEmojiMs > 0 &&
            agoraMs - this.#ultimoEnvioEmojiMs <= 4500 &&
            (this.#ultimoEnvioEmojiCodigo === null || msg.emote === this.#ultimoEnvioEmojiCodigo);
        if (eco && this.#playerId === null) {
            this.#playerId = msg.sourceId;
            this.#log("emoji-self-id", { playerId: this.#playerId, fonte: "eco" });
            return;
        }
        this.#emotesOponenteRodada++;
        if (this.#emojiConfig.on) {
            this.#log("emoji-oponente", {
                emote: msg.emote,
                sourceId: msg.sourceId,
                roomId: msg.roomId,
                id: msg.id,
            });
        }
        if (!this.#emojiConfig.on)
            return;
        if (this.#playerId === null)
            this.#agendarDescobrirSelfId();
        if (this.#emojiPendente !== null) {
            this.#log("emoji-pulado", { motivo: "pendente", emote: msg.emote });
            return;
        }
        const ctx = this.#contextoEmojiAgora(agoraMs);
        const decisao = planejarReacaoEmoji({ emote: msg.emote, sourceId: msg.sourceId }, this.#playerId, this.#emojiConfig, ctx);
        if (decisao.acao === "skip") {
            this.#log("emoji-pulado", { motivo: decisao.motivo, emote: msg.emote, sourceId: msg.sourceId });
            return;
        }
        this.#emojiPendente = { msg, decisao, agendadoMs: agoraMs };
        this.#log("emoji-plano", {
            emote: msg.emote,
            alvo: decisao.emote,
            modo: decisao.modo,
            fallbackGg: decisao.fallbackGg,
            atrasoMs: decisao.atrasoMs,
        });
        this.#emojiTimer = setTimeout(() => {
            this.#emojiTimer = null;
            void this.#dispararEmojiPendente();
        }, decisao.atrasoMs);
    }
    async #dispararEmojiPendente() {
        const pend = this.#emojiPendente;
        if (pend === null)
            return;
        this.#emojiPendente = null;
        if (this.#encerrar || this.#emojiEnviando)
            return;
        let restanteFresh;
        try {
            restanteFresh = await this.#lerTimerRodadaAgora(Date.now());
        }
        catch {
            restanteFresh = null;
        }
        const ctx = this.#contextoEmojiAgora(Date.now(), restanteFresh);
        const pode = podeEnviarEmojiAgora(this.#emojiConfig, ctx);
        if (!pode.ok) {
            this.#log("emoji-reacao", {
                ok: false,
                emote: pend.decisao.emote,
                modo: pend.decisao.modo,
                alvo: pend.msg.emote,
                fallbackGg: pend.decisao.fallbackGg,
                atrasoMs: pend.decisao.atrasoMs,
                ms: Date.now() - pend.agendadoMs,
                motivo: pode.motivo,
            });
            return;
        }
        this.#emojiEnviando = true;
        try {
            const res = await this.#enviarEmojiPicker(pend.decisao);
            this.#ultimaReacaoMs = Date.now();
            if (res.ok) {
                this.#ultimoEnvioEmojiMs = this.#ultimaReacaoMs;
                this.#ultimoEnvioEmojiCodigo = res.codigo;
                this.#emojisEnviadosRodada++;
            }
            this.#log("emoji-reacao", {
                ok: res.ok,
                emote: res.codigo ?? pend.decisao.emote,
                slot: res.hotkey,
                modo: pend.decisao.modo,
                alvo: pend.msg.emote,
                fallbackGg: pend.decisao.fallbackGg,
                atrasoMs: pend.decisao.atrasoMs,
                ms: Date.now() - pend.agendadoMs,
                motivo: res.motivo,
            });
        }
        catch (erro) {
            this.#log("emoji-reacao", {
                ok: false,
                emote: pend.decisao.emote,
                modo: pend.decisao.modo,
                alvo: pend.msg.emote,
                motivo: mensagem(erro),
            });
        }
        finally {
            this.#emojiEnviando = false;
        }
    }
    /** Clique cru (mouse CDP) usado no picker de emojis; sem log auto-clique. */
    async #clicarEmoji(x, y) {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return { ok: false, motivo: "sem sessao CDP" };
        if (!Number.isFinite(x) || !Number.isFinite(y))
            return { ok: false, motivo: "coordenadas invalidas" };
        try {
            const mv = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "none", clickCount: 0 }, sessao, 2500);
            if (mv.error !== undefined)
                return { ok: false, motivo: `mouseMoved: ${mv.error.message ?? "erro"}` };
            await this.#dormir(30 + Math.round(Math.random() * 50));
            const pr = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1, buttons: 1 }, sessao, 2500);
            if (pr.error !== undefined)
                return { ok: false, motivo: `mousePressed: ${pr.error.message ?? "erro"}` };
            await this.#dormir(55 + Math.round(Math.random() * 45));
            const rl = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1, buttons: 0 }, sessao, 2500);
            if (rl.error !== undefined)
                return { ok: false, motivo: `mouseReleased: ${rl.error.message ?? "erro"}` };
            return { ok: true, motivo: null };
        }
        catch (erro) {
            return { ok: false, motivo: mensagem(erro) };
        }
    }
    /** Fecha o picker de emojis (botao X e, se preciso, Escape). Nunca lanca. */
    async #fecharPickerEmoji() {
        try {
            let fechar = null;
            let aberto = false;
            const a = await this.#avaliar(montarExpressaoSlotsEmote(), true);
            if (a.ok && a.valor !== null && typeof a.valor === "object") {
                const o = a.valor;
                aberto = o.aberto === true;
                if (o.fechar !== null && typeof o.fechar === "object") {
                    const f = o.fechar;
                    if (typeof f.x === "number" && typeof f.y === "number")
                        fechar = { x: f.x, y: f.y };
                }
            }
            if (!aberto)
                return;
            if (fechar !== null) {
                await this.#clicarEmoji(fechar.x, fechar.y);
                await this.#dormir(160);
            }
            const dep = await this.#avaliar(montarExpressaoEstadoPickerEmote(), true);
            if (dep.ok && dep.valor !== null && typeof dep.valor === "object") {
                if (dep.valor.aberto !== true)
                    return;
            }
            const cdp = this.#cdp;
            const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
            if (cdp !== null && sessao !== null) {
                const base = { key: "Escape", code: "Escape", windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 };
                await cdp.enviarBruto("Input.dispatchKeyEvent", { type: "keyDown", ...base }, sessao, 1500);
                await cdp.enviarBruto("Input.dispatchKeyEvent", { type: "keyUp", ...base }, sessao, 1500);
                await this.#dormir(120);
            }
        }
        catch {
            /* fechar picker e higiene: nunca derruba */
        }
    }
    /**
     * Envia um emoji pelo picker: abre (botao `_collapsedButton_`), le os slots
     * habilitados, revalida as guardas (sem-tempo/ocupado), clica no slot e
     * garante o picker fechado. Qualquer falha ou urgencia no meio fecha o
     * picker e devolve `ok:false` com motivo.
     */
    async #enviarEmojiPicker(decisao) {
        try {
            let aberto = false;
            let botao = null;
            const st = await this.#avaliar(montarExpressaoEstadoPickerEmote(), true);
            if (st.ok && st.valor !== null && typeof st.valor === "object") {
                const o = st.valor;
                aberto = o.aberto === true;
                if (o.botao !== null && typeof o.botao === "object") {
                    const b = o.botao;
                    if (typeof b.x === "number" && typeof b.y === "number")
                        botao = { x: b.x, y: b.y };
                }
            }
            if (!aberto) {
                if (botao === null)
                    return { ok: false, hotkey: null, codigo: null, motivo: "picker-botao-ausente" };
                const c = await this.#clicarEmoji(botao.x, botao.y);
                if (!c.ok)
                    return { ok: false, hotkey: null, codigo: null, motivo: `picker-clique: ${c.motivo}` };
                await this.#dormir(350 + Math.round(Math.random() * 250));
            }
            // Oponente pode ter palpitado enquanto o picker abria: revalida antes do slot.
            const guarda = podeEnviarEmojiAgora(this.#emojiConfig, this.#contextoEmojiAgora(Date.now()));
            if (!guarda.ok) {
                await this.#fecharPickerEmoji();
                return { ok: false, hotkey: null, codigo: null, motivo: guarda.motivo };
            }
            const sl = await this.#avaliar(montarExpressaoSlotsEmote(), true);
            let slots = [];
            if (sl.ok && sl.valor !== null && typeof sl.valor === "object") {
                const o = sl.valor;
                if (Array.isArray(o.slots)) {
                    for (const item of o.slots) {
                        if (item === null || typeof item !== "object")
                            continue;
                        const s = item;
                        if (typeof s.hotkey !== "string" || typeof s.x !== "number" || typeof s.y !== "number")
                            continue;
                        slots.push({
                            hotkey: s.hotkey,
                            x: s.x,
                            y: s.y,
                            w: typeof s.w === "number" ? s.w : undefined,
                            h: typeof s.h === "number" ? s.h : undefined,
                            src: typeof s.src === "string" ? s.src : undefined,
                        });
                    }
                }
            }
            if (slots.length === 0) {
                await this.#fecharPickerEmoji();
                return { ok: false, hotkey: null, codigo: null, motivo: "picker-sem-slots" };
            }
            const slot = escolherSlotEmoji(slots, decisao);
            if (slot === null) {
                await this.#fecharPickerEmoji();
                return { ok: false, hotkey: null, codigo: null, motivo: "picker-sem-slot" };
            }
            const codigo = decisao.emote ?? EMOJI_POR_HOTKEY[slot.hotkey] ?? `slot:${slot.hotkey}`;
            const guarda2 = podeEnviarEmojiAgora(this.#emojiConfig, this.#contextoEmojiAgora(Date.now()));
            if (!guarda2.ok) {
                await this.#fecharPickerEmoji();
                return { ok: false, hotkey: slot.hotkey, codigo, motivo: guarda2.motivo };
            }
            const clique = await this.#clicarEmoji(slot.x, slot.y);
            if (!clique.ok) {
                await this.#fecharPickerEmoji();
                return { ok: false, hotkey: slot.hotkey, codigo, motivo: `slot-clique: ${clique.motivo}` };
            }
            await this.#dormir(180 + Math.round(Math.random() * 160));
            const dep = await this.#avaliar(montarExpressaoEstadoPickerEmote(), true);
            const aindaAberto = dep.ok && dep.valor !== null && typeof dep.valor === "object" && dep.valor.aberto === true;
            if (aindaAberto) {
                await this.#fecharPickerEmoji();
                return { ok: false, hotkey: slot.hotkey, codigo, motivo: "picker-nao-fechou" };
            }
            return { ok: true, hotkey: slot.hotkey, codigo, motivo: null };
        }
        catch (erro) {
            await this.#fecharPickerEmoji();
            return { ok: false, hotkey: null, codigo: null, motivo: mensagem(erro) };
        }
    }
    /**
     * Estado de tempo da rodada pelos eventos WS: `DuelPlayerGuessed` sem palpite
     * nosso nesta rodada = insta guess do oponente (timer de 15 s comeca a correr).
     * `DuelNewRound`/`DuelStarted` resetam; timeout/fim limpam o timer.
     */
    #processarEventoDuelo(codigo) {
        if (codigo === "DuelStarted" || codigo === "DuelNewRound") {
            this.#oponentePalpitouMs = null;
            this.#nossoPalpiteMs = null;
            this.#timerRodada = null;
            this.#inicioRodadaMs = Date.now();
            this.#viuPanoNesteHost = true;
            this.#emojisEnviadosRodada = 0;
            this.#emotesOponenteRodada = 0;
            this.#ultimaUrgenciaRodada = null;
            if (this.#snapshotsAtivo) {
                const rodada = this.#metas.get(this.#ultimoPano ?? "")?.rodada ?? null;
                void this.#salvarSnapshotRodada(codigo === "DuelStarted" ? "inicio" : "nova-rodada", rodada, { codigo });
            }
            return;
        }
        if (codigo === "DuelRoundTimedOut" || codigo === "DuelFinished") {
            this.#oponentePalpitouMs = null;
            this.#nossoPalpiteMs = null;
            this.#timerRodada = null;
            if (this.#snapshotsAtivo && codigo === "DuelFinished") {
                void this.#salvarSnapshotRodada("fim-partida", this.#metas.get(this.#ultimoPano ?? "")?.rodada ?? null, { codigo });
            }
            return;
        }
        if (codigo === "DuelPlayerGuessed") {
            if (this.#nossoPalpiteMs !== null)
                return;
            if (this.#oponentePalpitouMs !== null)
                return;
            this.#oponentePalpitouMs = Date.now();
            this.#log("duel-oponente-palpitou", {
                duracaoPosPalpiteS: this.#duracaoPosPalpiteS,
                motivo: "insta guess do oponente: orcamento de tempo ativado",
            });
        }
    }
    /**
     * Le o timer pos-palpite agora (fresh read no DOM) e cai para a ultima
     * leitura extrapolada se o timer nao estiver visivel. Devolve segundos
     * restantes ou null.
     */
    async #lerTimerRodadaAgora(agoraMs) {
        let restanteFresh = null;
        try {
            const r = await this.#avaliar(montarExpressaoLerTimerRodada(), true);
            if (r.ok && r.valor !== null && typeof r.valor === "object" && !Array.isArray(r.valor)) {
                const o = r.valor;
                const t = o.timer;
                if (t !== null && typeof t === "object" && !Array.isArray(t)) {
                    const tv = t;
                    if (typeof tv.restanteS === "number" && Number.isFinite(tv.restanteS) && tv.restanteS >= 0) {
                        restanteFresh = tv.restanteS;
                        const obsMs = typeof o.agoraMs === "number" && Number.isFinite(o.agoraMs) ? o.agoraMs : agoraMs;
                        this.#timerRodada = { restanteS: restanteFresh, observadoMs: obsMs };
                    }
                }
            }
        }
        catch {
            restanteFresh = null;
        }
        if (restanteFresh !== null)
            return restanteFresh;
        if (this.#timerRodada !== null) {
            const decorrido = (agoraMs - this.#timerRodada.observadoMs) / 1000;
            if (decorrido >= 0 && decorrido <= 4) {
                return Math.max(0, this.#timerRodada.restanteS - decorrido);
            }
            this.#timerRodada = null;
        }
        return null;
    }
    #orcamentoTempoAgora(restanteS, agoraMs) {
        return planejarOrcamentoTempo({
            restanteS,
            agoraMs,
            oponentePalpitouMs: this.#oponentePalpitouMs,
            duracaoPosPalpiteS: this.#duracaoPosPalpiteS,
        });
    }
    /** Restante extrapolado da ultima leitura do timer (cache de #tickUi ou fresh read). */
    #restanteTimerCache(agoraMs) {
        if (this.#timerRodada === null)
            return null;
        const decorrido = (agoraMs - this.#timerRodada.observadoMs) / 1000;
        if (decorrido < 0 || decorrido > 4)
            return null;
        return Math.max(0, this.#timerRodada.restanteS - decorrido);
    }
    /**
     * Prazo efetivo para acoes opcionais (camera, gestos): o menor entre o prazo
     * base e o orcamento corrente (insta guess do oponente/timer em cache). O
     * oponente pode palpitar no meio da camera; o loop chama isto a cada acao.
     */
    #prazoEfetivoAgora(prazoBaseMs, agoraMs) {
        const orc = this.#orcamentoTempoAgora(this.#restanteTimerCache(agoraMs), agoraMs);
        if (orc.prazoMs === null)
            return prazoBaseMs;
        if (prazoBaseMs === null)
            return orc.prazoMs;
        return Math.min(prazoBaseMs, orc.prazoMs);
    }
    /** Pior urgencia entre o orcamento da rodada e o prazo restante no instante dado. */
    #nivelClique(orcamento, prazoMs, agoraMs) {
        const porPrazo = nivelPorPrazo(prazoMs, agoraMs);
        const porOrcamento = orcamento?.nivel ?? "normal";
        if (porOrcamento === "emergencia" || porPrazo === "emergencia")
            return "emergencia";
        if (porOrcamento === "pressa" || porPrazo === "pressa")
            return "pressa";
        return "normal";
    }
    #preparar() {
        if (this.#coreInjetado !== null) {
            this.#coreTexto = this.#coreInjetado;
        }
        else {
            try {
                this.#coreTexto = readFileSync(this.#corePath, "utf8");
            }
            catch (erro) {
                this.#motivoFalha = `core nao encontrado em ${this.#corePath}: ${mensagem(erro)}`;
                return false;
            }
        }
        if (this.#coreTexto.trim() === "") {
            this.#motivoFalha = `core vazio em ${this.#corePath}`;
            return false;
        }
        if (this.#resolverInjetado !== null) {
            this.#resolver = this.#resolverInjetado;
        }
        else {
            try {
                const storage = new FileStorage(this.#cacheDir);
                this.#resolver = new Resolver({
                    cache: new CacheResolver(storage),
                    log: (linha) => this.#log("resolver", linha),
                });
            }
            catch (erro) {
                this.#motivoFalha = `resolver: ${mensagem(erro)}`;
                return false;
            }
        }
        const caminho = this.#selectorsPath ?? (existsSync("data/selectors.json") ? "data/selectors.json" : null);
        let locais = null;
        if (caminho === null) {
            this.#log("selectors-local", { ok: false, motivo: "ausente" });
        }
        else {
            try {
                const bruto = JSON.parse(readFileSync(caminho, "utf8"));
                const validos = validarSeletoresAuto(bruto);
                if (validos !== null) {
                    locais = validos;
                }
                else {
                    this.#log("error", { onde: "selectors", motivo: "seletores invalidos", caminho });
                }
            }
            catch (erro) {
                this.#log("error", { onde: "selectors", motivo: mensagem(erro), caminho });
            }
        }
        this.#seletoresLocais = locais;
        const remotos = this.#seletoresRemotos;
        this.#seletores = remotos ?? locais;
        const ativos = this.#seletores;
        if (ativos !== null) {
            this.#log("selectors", {
                ok: true,
                fonte: remotos !== null ? "remota" : "local",
                caminho: remotos !== null ? "remota-assinada" : caminho,
                versao: ativos.versao,
                viewport: ativos.viewport,
                colapsado: ativos.miniMapa.colapsado,
                expandido: ativos.miniMapa.expandido,
                calibracao: ativos.calibracao,
            });
        }
        else {
            this.#log("selectors", { ok: false, motivo: "ausente" });
        }
        if (this.#ondeAtivo) {
            const buscador = this.#buscadorInjetado ??
                new BuscadorOnde({
                    chromePath: this.#chromePath,
                    porta: this.#mapsPorta,
                    timeoutMs: this.#ondeTimeoutMs,
                    log: (evento, dados) => this.#log(evento, dados),
                });
            this.#buscadorOnde = buscador;
            if (!buscador.disponivel) {
                this.#log("onde-desligado", {
                    motivo: buscador.motivoDesligado ?? "CHROME",
                    chromePath: this.#chromePath,
                });
            }
            else {
                this.#log("onde-config", {
                    porta: this.#mapsPorta,
                    timeoutMs: this.#ondeTimeoutMs,
                    chromePath: this.#chromePath,
                });
            }
        }
        else {
            this.#log("onde-desligado", { motivo: "FLAG" });
        }
        // Restaura estado do autoplay e da sessao humanizada (reinicio do host).
        if (this.#autoplayConfig.on) {
            const arqAuto = join(this.#dataDir, "autoplay-state.json");
            if (!existsSync(arqAuto)) {
                this.#log("autoplay-restore", { ok: false, motivo: "ausente", arquivo: arqAuto });
            }
            else {
                try {
                    const bruto = JSON.parse(readFileSync(arqAuto, "utf8"));
                    const agoraMs = Date.now();
                    this.#autoplayEstado = restaurarEstadoAutoplay(bruto, agoraMs, { preservarResultadoChave: true });
                    this.#log("autoplay-restore", {
                        ok: true,
                        arquivo: arqAuto,
                        estado: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                        partidas: this.#autoplayEstado.partidas,
                        vitorias: this.#autoplayEstado.vitorias,
                        derrotas: this.#autoplayEstado.derrotas,
                        empates: this.#autoplayEstado.empates,
                        sequenciaDerrotas: this.#autoplayEstado.sequenciaDerrotas,
                        legitVitoriasCiclo: this.#autoplayEstado.legitVitoriasCiclo,
                        legitPartidasCiclo: this.#autoplayEstado.legitPartidasCiclo,
                        legitCedidas: this.#autoplayEstado.legitCedidas,
                        finsMs: this.#autoplayEstado.finsMs.length,
                    });
                }
                catch (erro) {
                    this.#log("autoplay-restore", { ok: false, motivo: mensagem(erro), arquivo: arqAuto });
                }
            }
        }
        if (this.#sessaoHumana !== null) {
            const arqSessao = join(this.#dataDir, "sessao-humana.json");
            if (existsSync(arqSessao)) {
                try {
                    const bruto = JSON.parse(readFileSync(arqSessao, "utf8"));
                    const estado = this.#sessaoHumana.restaurar(bruto, new Date());
                    this.#log("sessao-restore", { ok: true, arquivo: arqSessao, estado });
                }
                catch (erro) {
                    this.#log("sessao-restore", { ok: false, motivo: mensagem(erro), arquivo: arqSessao });
                }
            }
            else {
                this.#log("sessao-restore", { ok: false, motivo: "ausente", arquivo: arqSessao });
            }
        }
        if (this.#streamerAtivo) {
            this.#log("streamer-config", { streamer: true, nota: "HUD/painel limpos no Core (cfg.streamer)" });
        }
        this.#prepararHooks();
        return true;
    }
    /**
     * Carrega o bundle de hooks de main world (default `dist/host/hooks/hooks.js`).
     * Ausencia do bundle nao falha o host: apenas desliga os hooks com log claro.
     */
    #prepararHooks() {
        if (!this.#hooksConfig.ativo) {
            this.#hookTexto = "";
            this.#log("hooks-config", { ativo: false, motivo: "flag" });
            return;
        }
        const resumo = {
            fetch: this.#hooksConfig.fetch,
            maps: this.#hooksConfig.maps,
            mapsDirect: this.#mapsDirect,
            wsSend: this.#hooksConfig.wsSend,
            clones: this.#hooksConfig.clones,
            injecao: this.#injecaoAtiva,
        };
        const logAtivo = (extra) => {
            if (this.#injecaoAtiva)
                this.#log("hooks-config", { ativo: true, ...extra, ...resumo });
            else
                this.#log("hooks-config", { ativo: false, motivo: "injecao-desligada", ...extra, ...resumo });
        };
        if (this.#hookTextoInjetado !== null) {
            if (this.#hookTextoInjetado.trim() === "") {
                this.#hookTexto = "";
                this.#log("hooks-config", { ativo: false, motivo: "texto-vazio", ...resumo });
                return;
            }
            this.#hookTexto = this.#hookTextoInjetado;
            logAtivo({ fonte: "injetado", bytes: this.#hookTexto.length });
            return;
        }
        const candidatos = [];
        if (this.#hookPathCustom !== null)
            candidatos.push(this.#hookPathCustom);
        candidatos.push(join(this.#raizPacote, CAMINHO_HOOKS_RELATIVO));
        try {
            candidatos.push(join(dirname(this.#corePath), "..", "host", "hooks", "hooks.js"));
        }
        catch {
            /* corePath atipico */
        }
        candidatos.push(join(process.cwd(), CAMINHO_HOOKS_RELATIVO));
        const tentados = new Set();
        for (const caminho of candidatos) {
            if (tentados.has(caminho))
                continue;
            tentados.add(caminho);
            try {
                if (!existsSync(caminho))
                    continue;
                const texto = readFileSync(caminho, "utf8");
                if (texto.trim() === "")
                    continue;
                this.#hookTexto = texto;
                logAtivo({ fonte: "arquivo", caminho, bytes: texto.length });
                return;
            }
            catch (erro) {
                this.#log("error", { onde: "hooks-bundle", caminho, motivo: mensagem(erro) });
            }
        }
        this.#hookTexto = "";
        this.#log("hooks-config", {
            ativo: false,
            motivo: "bundle-ausente",
            caminho: join(this.#raizPacote, CAMINHO_HOOKS_RELATIVO),
            ...resumo,
        });
    }
    #abrirWs(ws, timeoutMs) {
        return new Promise((resolve, reject) => {
            let pronto = false;
            const timer = setTimeout(() => {
                if (pronto)
                    return;
                pronto = true;
                try {
                    ws.close();
                }
                catch {
                    /* ignora */
                }
                reject(new Error("timeout abrindo WebSocket"));
            }, timeoutMs);
            ws.addEventListener("open", () => {
                if (pronto)
                    return;
                pronto = true;
                clearTimeout(timer);
                resolve();
            }, { once: true });
            ws.addEventListener("error", () => {
                if (pronto)
                    return;
                pronto = true;
                clearTimeout(timer);
                reject(new Error("erro ao abrir WebSocket"));
            }, { once: true });
        });
    }
    async #conectar() {
        const limite = Date.now() + this.#connectTimeoutMs;
        let ultimo = "CDP inacessivel";
        while (!this.#encerrar) {
            try {
                const resp = await this.#fetchImpl(`http://127.0.0.1:${this.#porta}/json/version`, {
                    signal: AbortSignal.timeout(1500),
                });
                if (!resp.ok)
                    throw new Error(`HTTP ${resp.status}`);
                const info = (await resp.json());
                const wsUrl = typeof info.webSocketDebuggerUrl === "string" ? info.webSocketDebuggerUrl : null;
                if (wsUrl === null)
                    throw new Error("webSocketDebuggerUrl ausente");
                const ws = new this.#wsImpl(wsUrl);
                await this.#abrirWs(ws, 3000);
                const cdp = new ClienteCDP(ws);
                this.#cdp = cdp;
                cdp.aoEvento = (ev) => this.#aoEvento(ev);
                cdp.aoFecharCb = () => this.#aoFecharWs();
                await this.#configurarCdp();
                this.#log("cdp", { url: wsUrl });
                return true;
            }
            catch (erro) {
                ultimo = mensagem(erro);
                try {
                    this.#cdp?.fechar();
                }
                catch {
                    /* ignora */
                }
                this.#cdp = null;
                if (Date.now() >= limite)
                    break;
                await this.#dormir(300);
            }
        }
        this.#motivoFalha = `CDP inacessivel em http://127.0.0.1:${this.#porta} (${ultimo})`;
        return false;
    }
    async #configurarCdp() {
        const cdp = this.#cdp;
        if (cdp === null)
            throw new Error("CDP ausente");
        await cdp.enviar("Target.setDiscoverTargets", { discover: true });
        // waitForDebuggerOnStart: true garante que o boot script dos hooks
        // (Page.addScriptToEvaluateOnNewDocument + Runtime.addBinding) seja
        // registrado ANTES de qualquer script da pagina rodar; o alvo e liberado
        // com Runtime.runIfWaitingForDebugger ao fim do registro (ou por timeout).
        await cdp.enviar("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
        let alvos = [];
        try {
            const r = await cdp.enviar("Target.getTargets", {});
            const infos = Array.isArray(r.targetInfos) ? r.targetInfos : [];
            alvos = infos
                .map((t) => {
                const o = (t ?? {});
                return {
                    targetId: typeof o.targetId === "string" ? o.targetId : "",
                    type: typeof o.type === "string" ? o.type : "",
                    url: typeof o.url === "string" ? o.url : "",
                };
            })
                .filter((t) => t.targetId !== "" && t.type !== "browser");
        }
        catch {
            alvos = [];
        }
        for (const alvo of alvos) {
            if (alvo.type !== "page" && alvo.type !== "iframe" && alvo.type !== "worker")
                continue;
            try {
                const r = await cdp.enviar("Target.attachToTarget", { targetId: alvo.targetId, flatten: true });
                const sid = typeof r.sessionId === "string" ? r.sessionId : null;
                if (sid !== null)
                    await this.#registrarSessao(sid, alvo);
            }
            catch {
                /* alvo pode ter sumido */
            }
        }
        this.#log("target", {
            alvos: alvos.slice(0, 20).map((a) => ({ id: a.targetId.slice(0, 8), type: a.type, url: a.url.slice(0, 120) })),
            selecionados: selecionarAlvos(alvos),
        });
    }
    async #registrarSessao(sid, alvo, aguardando = false) {
        const emAndamento = this.#registrandoSessoes.get(sid);
        if (emAndamento !== undefined) {
            await emAndamento;
            return;
        }
        const p = this.#registrarSessaoInterno(sid, alvo, aguardando)
            .catch((erro) => {
            this.#log("error", { onde: "registrarSessao", sessao: sid.slice(0, 8), motivo: mensagem(erro) });
        })
            .finally(() => {
            this.#registrandoSessoes.delete(sid);
        });
        this.#registrandoSessoes.set(sid, p);
        await p;
    }
    async #registrarSessaoInterno(sid, alvo, aguardando) {
        const existente = this.#sessoes.get(sid);
        if (existente !== undefined) {
            existente.url = alvo.url;
            existente.type = alvo.type;
            return;
        }
        const sessao = { sessionId: sid, targetId: alvo.targetId, type: alvo.type, url: alvo.url };
        this.#sessoes.set(sid, sessao);
        const cdp = this.#cdp;
        if (cdp === null)
            return;
        const ehPagina = alvo.type === "page" || alvo.type === "iframe";
        const ehWorker = alvo.type === "worker" || alvo.type === "shared_worker";
        if (ehPagina) {
            try {
                await cdp.enviar("Page.enable", {}, sid);
            }
            catch {
                /* ignora */
            }
        }
        if (ehPagina || ehWorker) {
            try {
                await cdp.enviar("Runtime.enable", {}, sid);
            }
            catch {
                /* ignora */
            }
            try {
                const rn = await cdp.enviarBruto("Network.enable", { maxTotalBufferSize: 100_000_000, maxResourceBufferSize: 100_000_000, maxPostDataSize: 65536 }, sid, 4000);
                if (rn.error !== undefined) {
                    this.#log("error", { onde: "Network.enable", sessao: sid.slice(0, 8), motivo: rn.error.message ?? "timeout" });
                }
            }
            catch (erro) {
                this.#log("error", { onde: "Network.enable", sessao: sid.slice(0, 8), motivo: mensagem(erro) });
            }
            if (ehPagina && this.#injecaoAtiva && this.#fetchPadroes.length > 0 && urlRecebeHooks(alvo.url)) {
                await this.#habilitarFetchSessao(sid);
            }
        }
        if (ehPagina) {
            // Auto-anexa iframes OOPIF e workers filhos desta pagina antes de
            // liberar o alvo (waitForDebuggerOnStart); o registro dos hooks roda
            // em seguida, ainda com o alvo pausado.
            try {
                await cdp.enviarBruto("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sid, 3000);
            }
            catch {
                /* alvo sem suporte a auto-attach de filhos */
            }
            if (this.#injecaoProfundaAtiva()) {
                if (urlRecebeHooks(alvo.url)) {
                    await this.#instalarHooksSessao(sid, aguardando);
                }
                else {
                    this.#log("hooks-sessao", { sessao: sid.slice(0, 8), ok: false, motivo: "url-fora-allowlist" });
                }
            }
            this.#log("frame", {
                sessao: sid.slice(0, 8),
                targetId: alvo.targetId.slice(0, 8),
                type: alvo.type,
                url: alvo.url.slice(0, 140),
            });
        }
        else if (ehWorker) {
            if (this.#injecaoProfundaAtiva() && urlRecebeHooks(alvo.url)) {
                await this.#instalarHooksWorkerSessao(sid, aguardando, cdp);
            }
        }
        if (alvo.type === "page" && this.#screencast !== null) {
            await this.#garantirScreencast();
        }
    }
    /**
     * Registra binding + boot script dos hooks numa sessao de pagina/iframe.
     * Em alvos novos (`aguardando=true`) o documento ainda nao existe: o boot
     * script roda no document_start quando o alvo for liberado. Em alvos
     * pre-existentes instala tambem no documento atual (idempotente).
     */
    async #instalarHooksSessao(sid, aguardando) {
        const cdp = this.#cdp;
        if (cdp === null)
            return;
        if (this.#hookSessoes.has(sid))
            return;
        const emAndamento = this.#hookInstalando.get(sid);
        if (emAndamento !== undefined) {
            await emAndamento;
            return;
        }
        const p = this.#instalarHooksSessaoInterno(sid, aguardando, cdp).finally(() => {
            this.#hookInstalando.delete(sid);
        });
        this.#hookInstalando.set(sid, p);
        await p;
    }
    /**
     * Workers nao tem `Page.addScriptToEvaluateOnNewDocument`: adiciona o
     * binding e avalia o bundle direto no global do worker (antes de
     * `Runtime.runIfWaitingForDebugger` quando o alvo esta pausado no start).
     */
    async #instalarHooksWorkerSessao(sid, aguardando, cdp) {
        if (!this.#injecaoAtiva || this.#hookSessoes.has(sid))
            return;
        const emAndamento = this.#hookInstalando.get(sid);
        if (emAndamento !== undefined) {
            await emAndamento;
            return;
        }
        const p = (async () => {
            try {
                if (!this.#injecaoAtiva)
                    return;
                if (!this.#hookBindingSessoes.has(sid)) {
                    const rb = await cdp.enviarBruto("Runtime.addBinding", { name: HOOK_BINDING }, sid, 2500);
                    if (rb.error !== undefined) {
                        this.#log("hooks-sessao", {
                            sessao: sid.slice(0, 8),
                            ok: false,
                            worker: true,
                            onde: "Runtime.addBinding",
                            motivo: rb.error.message ?? "erro",
                        });
                        return;
                    }
                    this.#hookBindingSessoes.add(sid);
                }
                const expr = montarExpressaoInstalarHooksAgora(this.#hookTexto, this.#hooksConfig);
                const ev = await cdp.enviarBruto("Runtime.evaluate", { expression: expr, returnByValue: true }, sid, 3000);
                const valor = ev.result?.result?.value;
                const ok = ev.error === undefined && ev.result?.exceptionDetails === undefined && valor === true && this.#injecaoAtiva;
                if (ok)
                    this.#hookSessoes.add(sid);
                this.#log("hooks-sessao", {
                    sessao: sid.slice(0, 8),
                    ok,
                    worker: true,
                    aguardando,
                    avaliadoAtual: ok,
                });
            }
            catch (erro) {
                this.#log("error", { onde: "instalarHooksWorker", sessao: sid.slice(0, 8), motivo: mensagem(erro) });
            }
        })().finally(() => {
            this.#hookInstalando.delete(sid);
        });
        this.#hookInstalando.set(sid, p);
        await p;
    }
    async #instalarHooksSessaoInterno(sid, aguardando, cdp) {
        try {
            if (!this.#injecaoAtiva)
                return;
            if (!this.#hookBindingSessoes.has(sid)) {
                const rb = await cdp.enviarBruto("Runtime.addBinding", { name: HOOK_BINDING }, sid, 2500);
                if (rb.error !== undefined) {
                    this.#log("hooks-sessao", {
                        sessao: sid.slice(0, 8),
                        ok: false,
                        onde: "Runtime.addBinding",
                        motivo: rb.error.message ?? "erro",
                    });
                    return;
                }
                this.#hookBindingSessoes.add(sid);
            }
            if (!this.#injecaoAtiva)
                return;
            const fonte = montarFonteBootHooks(this.#hookTexto, this.#hooksConfig);
            const rs = await cdp.enviarBruto("Page.addScriptToEvaluateOnNewDocument", { source: fonte }, sid, 3000);
            if (rs.error !== undefined) {
                this.#log("hooks-sessao", {
                    sessao: sid.slice(0, 8),
                    ok: false,
                    onde: "Page.addScriptToEvaluateOnNewDocument",
                    motivo: rs.error.message ?? "erro",
                });
                return;
            }
            const identificadorBruto = rs.result?.identifier;
            const identificador = typeof identificadorBruto === "string" && identificadorBruto !== "" ? identificadorBruto : null;
            if (identificador !== null)
                this.#hookBootScripts.set(sid, identificador);
            if (!this.#injecaoAtiva) {
                if (identificador !== null) {
                    try {
                        await cdp.enviarBruto("Page.removeScriptToEvaluateOnNewDocument", { identifier: identificador }, sid, 2000);
                    }
                    catch {
                        /* sessao pode ter sumido */
                    }
                    this.#hookBootScripts.delete(sid);
                }
                return;
            }
            this.#hookSessoes.add(sid);
            let avaliado = null;
            if (!aguardando) {
                try {
                    const expr = montarExpressaoInstalarHooksAgora(this.#hookTexto, this.#hooksConfig);
                    const ev = await cdp.enviarBruto("Runtime.evaluate", { expression: expr, returnByValue: true }, sid, 3000);
                    const valor = ev.result?.result?.value;
                    avaliado = ev.error === undefined && ev.result?.exceptionDetails === undefined && valor === true;
                }
                catch {
                    avaliado = false;
                }
            }
            this.#log("hooks-sessao", {
                sessao: sid.slice(0, 8),
                ok: true,
                boot: true,
                aguardando,
                avaliadoAtual: avaliado,
            });
        }
        catch (erro) {
            this.#log("error", { onde: "instalarHooksSessao", sessao: sid.slice(0, 8), motivo: mensagem(erro) });
        }
    }
    async #habilitarFetchSessao(sid) {
        if (!this.#injecaoAtiva || this.#fetchSessoes.has(sid) || this.#fetchPadroes.length === 0)
            return;
        const cdp = this.#cdp;
        if (cdp === null)
            return;
        try {
            const r = await cdp.enviarBruto("Fetch.enable", { patterns: this.#fetchPadroes }, sid, 3000);
            if (r.error !== undefined) {
                this.#log("fetch-sessao", { sessao: sid.slice(0, 8), ok: false, motivo: r.error.message ?? "erro" });
                return;
            }
            if (!this.#injecaoAtiva) {
                try {
                    await cdp.enviarBruto("Fetch.disable", {}, sid, 2000);
                }
                catch {
                    /* sessao pode ter sumido */
                }
                return;
            }
            this.#fetchSessoes.add(sid);
            this.#log("fetch-sessao", { sessao: sid.slice(0, 8), ok: true, padroes: this.#fetchPadroes.length });
        }
        catch (erro) {
            this.#log("error", { onde: "Fetch.enable", sessao: sid.slice(0, 8), motivo: mensagem(erro) });
        }
    }
    #limparFetchSessao(sid) {
        this.#fetchSessoes.delete(sid);
        for (const [chave, pausa] of this.#fetchPausas) {
            if (pausa.sessionId !== sid)
                continue;
            clearTimeout(pausa.timer);
            pausa.finalizada = true;
            this.#fetchPausas.delete(chave);
        }
    }
    #limparFetchPausas() {
        for (const pausa of this.#fetchPausas.values()) {
            clearTimeout(pausa.timer);
            pausa.finalizada = true;
        }
        this.#fetchPausas.clear();
        this.#fetchSessoes.clear();
    }
    /**
     * Desliga a injecao profunda nas sessoes ativas: solta pausas e chama
     * `Fetch.disable`, remove os boot scripts dos hooks e passa a ignorar
     * eventos dos hooks ja instalados no documento atual.
     */
    async #desligarInjecaoRuntime() {
        this.#injecaoAtiva = false;
        const cdp = this.#cdp;
        const pausas = [...this.#fetchPausas.values()];
        for (const pausa of pausas) {
            void this.#continuarFetchPausa(pausa, pausa.estagio === "response" ? "continuarResposta" : "continuar");
        }
        const sessoesFetch = [...this.#fetchSessoes];
        this.#limparFetchPausas();
        if (cdp !== null) {
            for (const sid of sessoesFetch) {
                try {
                    await cdp.enviarBruto("Fetch.disable", {}, sid, 2000);
                }
                catch {
                    /* sessao pode ter sumido */
                }
            }
            for (const [sid, identifier] of [...this.#hookBootScripts]) {
                try {
                    await cdp.enviarBruto("Page.removeScriptToEvaluateOnNewDocument", { identifier }, sid, 2000);
                }
                catch {
                    /* sessao pode ter sumido */
                }
            }
        }
        this.#hookBootScripts.clear();
        this.#hookSessoes.clear();
        this.#mapsDiretoEstado = "desconhecido";
    }
    /** Religa a injecao profunda nas sessoes ativas (instalacao de hooks e idempotente). */
    async #habilitarInjecaoRuntime() {
        this.#injecaoAtiva = true;
        const cdp = this.#cdp;
        if (cdp === null)
            return;
        for (const s of [...this.#sessoes.values()]) {
            if (!urlRecebeHooks(s.url))
                continue;
            const ehPagina = s.type === "page" || s.type === "iframe";
            const ehWorker = s.type === "worker" || s.type === "shared_worker";
            if (ehPagina && this.#fetchPadroes.length > 0) {
                await this.#habilitarFetchSessao(s.sessionId);
            }
            if (ehPagina && this.#injecaoProfundaAtiva()) {
                await this.#instalarHooksSessao(s.sessionId, false);
            }
            else if (ehWorker && this.#injecaoProfundaAtiva()) {
                await this.#instalarHooksWorkerSessao(s.sessionId, false, cdp);
            }
        }
    }
    /**
     * Troca a injecao profunda em tempo de execucao (painel CFG, hub ou CLI).
     * O Core isolado segue rodando; so hooks/Fetch/maps/ws-send sao ligados/desligados.
     */
    async #definirInjecaoAtiva(ativo, origem, sincronizarCore = true) {
        if (this.#injecaoAtiva === ativo)
            return false;
        if (ativo)
            await this.#habilitarInjecaoRuntime();
        else
            await this.#desligarInjecaoRuntime();
        this.#log("injecao", {
            ativo: this.#injecaoAtiva,
            origem,
            hooks: this.#injecaoProfundaAtiva(),
            fetch: this.#injecaoAtiva && this.#fetchSessoes.size > 0,
        });
        if (sincronizarCore && this.#cdp !== null)
            await this.#sincronizarConfigCore();
        this.#regenerarDashboard();
        return true;
    }
    #aoTimeoutFetchPausa(pausa) {
        if (pausa.finalizada)
            return;
        const acao = pausa.estagio === "response" ? "continuarResposta" : "continuar";
        this.#log("fetch-pausa-timeout", { rota: pausa.rota, estagio: pausa.estagio });
        void this.#continuarFetchPausa(pausa, acao).then((ok) => {
            if (!ok)
                this.#log("fetch-pausa-erro", { rota: pausa.rota, acao: "timeout" });
        });
    }
    /**
     * Finaliza uma pausa do `Fetch.enable` exatamente uma vez (marca antes do
     * await para o timer de fail-safe nunca continuar em dobro). Sempre tenta o
     * fallback mais permissivo (`continueRequest`) se o comando principal falhar.
     */
    async #continuarFetchPausa(pausa, acao, urlReescrita) {
        if (pausa.finalizada)
            return false;
        pausa.finalizada = true;
        clearTimeout(pausa.timer);
        if (this.#fetchPausas.get(pausa.chave) === pausa)
            this.#fetchPausas.delete(pausa.chave);
        const cdp = this.#cdp;
        if (cdp === null)
            return false;
        const sid = pausa.sessionId;
        const rid = pausa.requestId;
        let r;
        if (acao === "bloquear") {
            r = await cdp.enviarBruto("Fetch.failRequest", { requestId: rid, errorReason: "BlockedByClient" }, sid, 2000);
            if (r.error !== undefined) {
                r = await cdp.enviarBruto("Fetch.continueRequest", { requestId: rid }, sid, 2000);
            }
        }
        else if (acao === "continuarResposta") {
            r = await cdp.enviarBruto("Fetch.continueResponse", { requestId: rid }, sid, 2000);
            if (r.error !== undefined) {
                r = await cdp.enviarBruto("Fetch.continueRequest", { requestId: rid }, sid, 2000);
            }
        }
        else {
            const params = { requestId: rid };
            if (urlReescrita !== undefined)
                params.url = urlReescrita;
            r = await cdp.enviarBruto("Fetch.continueRequest", params, sid, 2000);
            if (r.error !== undefined && urlReescrita !== undefined) {
                r = await cdp.enviarBruto("Fetch.continueRequest", { requestId: rid }, sid, 2000);
            }
        }
        if (r.error !== undefined) {
            this.#log("fetch-pausa-erro", { rota: pausa.rota, acao, motivo: r.error.message ?? "erro" });
            return false;
        }
        return true;
    }
    async #lerCorpoFetch(sessionId, requestId, cdp) {
        const timeout = Math.max(80, Math.min(2000, this.#fetchConfig.timeoutMs - 100));
        try {
            const r = await cdp.enviarBruto("Fetch.getResponseBody", { requestId }, sessionId, timeout);
            if (r.error !== undefined || r.result === undefined)
                return null;
            const bruto = typeof r.result.body === "string" ? r.result.body : "";
            if (bruto === "")
                return null;
            const b64 = r.result.base64Encoded === true;
            if (b64 && bruto.length > Math.ceil(MAX_CORPO_FETCH * 1.4))
                return null;
            const texto = b64 ? Buffer.from(bruto, "base64").toString("utf8") : bruto;
            if (texto === "" || texto.length > MAX_CORPO_FETCH)
                return null;
            return texto;
        }
        catch {
            return null;
        }
    }
    async #processarFetchPausado(sessionId, params) {
        const cdp = this.#cdp;
        if (cdp === null)
            return;
        const requestId = typeof params.requestId === "string" ? params.requestId : "";
        if (requestId === "")
            return;
        const chave = `${sessionId}|${requestId}`;
        if (this.#fetchPausas.has(chave))
            return;
        const req = (params.request ?? {});
        const resp = (params.response ?? {});
        const url = typeof req.url === "string" ? req.url : "";
        const resourceType = typeof params.resourceType === "string" ? params.resourceType : "";
        // CDP real manda `responseStatusCode` no topo do evento; `response.status` e
        // aceito como sinonimo para fakes/testes.
        const statusBruto = params.responseStatusCode ?? resp.status;
        const responseStatusCode = typeof statusBruto === "number" && Number.isFinite(statusBruto) ? Math.trunc(statusBruto) : null;
        const responseErrorReason = typeof params.responseErrorReason === "string" ? params.responseErrorReason : null;
        const estagio = responseStatusCode !== null || responseErrorReason !== null ? "response" : "request";
        const pausa = {
            chave,
            sessionId,
            requestId,
            rota: urlSanitizadaFetch(url),
            estagio,
            timer: setTimeout(() => this.#aoTimeoutFetchPausa(pausa), this.#fetchConfig.timeoutMs),
            finalizada: false,
        };
        pausa.timer.unref?.();
        this.#fetchPausas.set(chave, pausa);
        try {
            if (estagio === "request") {
                if (deveBloquearFetch(url, this.#fetchConfig)) {
                    const ok = await this.#continuarFetchPausa(pausa, "bloquear");
                    this.#log("fetch-bloqueado", { rota: pausa.rota, tipo: resourceType, ok });
                    return;
                }
                const destino = reescritaPermitidaFetch(url, this.#fetchConfig);
                if (destino !== null) {
                    const ok = await this.#continuarFetchPausa(pausa, "continuar", destino);
                    this.#log("fetch-reescrita", { origem: pausa.rota, destino: urlSanitizadaFetch(destino), ok });
                    return;
                }
                await this.#continuarFetchPausa(pausa, "continuar");
                return;
            }
            const postData = typeof req.postData === "string" ? req.postData : null;
            let corpo = null;
            const podeObservar = this.#fetchConfig.observar && responseErrorReason === null && urlPermitidaFetch(url);
            if (podeObservar)
                corpo = await this.#lerCorpoFetch(sessionId, requestId, cdp);
            if (pausa.finalizada)
                return;
            await this.#continuarFetchPausa(pausa, "continuarResposta");
            if (corpo !== null && corpo !== "") {
                this.#processarCorpoJogo({
                    canal: "fetch-cdp",
                    origem: "fetch-cdp",
                    url,
                    dados: corpo,
                    status: responseStatusCode,
                    postData,
                });
            }
        }
        catch (erro) {
            if (!pausa.finalizada) {
                await this.#continuarFetchPausa(pausa, estagio === "response" ? "continuarResposta" : "continuar");
            }
            this.#log("error", { onde: "fetch-requestPaused", motivo: mensagem(erro) });
        }
    }
    #respostaApiDuplicada(corpo) {
        const agora = Date.now();
        const hash = createHash("sha1").update(corpo).digest("hex");
        const chave = `${corpo.length}|${hash}`;
        const anterior = this.#corposApiVistos.get(chave);
        if (anterior !== undefined && agora - anterior < JANELA_DEDUPE_WS_MS)
            return true;
        this.#corposApiVistos.set(chave, agora);
        if (this.#corposApiVistos.size > 512) {
            for (const [k, t] of this.#corposApiVistos) {
                if (this.#corposApiVistos.size <= 256)
                    break;
                if (agora - t > JANELA_DEDUPE_WS_MS || this.#corposApiVistos.size > 384)
                    this.#corposApiVistos.delete(k);
            }
        }
        return false;
    }
    /**
     * Guarda metadados interceptados (Maps/jogo) por panoId. Se o pano atual ja
     * foi entregue com erro, promove para RespostaOk e reentrega; se so faltou
     * `pais`, reenvia a resposta enriquecida sem rearmar AUTO-PIN.
     */
    #registrarMetaFetch(panoId, meta, origem, rota) {
        const normalizado = normalizarPanoIdFlexivel(panoId);
        if (normalizado === null)
            return;
        const anterior = this.#fetchMetas.get(normalizado);
        const fundida = {
            panoId: normalizado,
            panoIds: [...new Set([...(anterior?.panoIds ?? []), ...meta.panoIds, normalizado])].slice(0, 8),
            lat: meta.lat ?? anterior?.lat ?? null,
            lng: meta.lng ?? anterior?.lng ?? null,
            pais: meta.pais ?? anterior?.pais ?? null,
            rodada: meta.rodada ?? anterior?.rodada ?? null,
            total: meta.total ?? anterior?.total ?? null,
            modo: meta.modo ?? anterior?.modo ?? null,
            origem: meta.origem,
        };
        this.#fetchMetas.delete(normalizado);
        this.#fetchMetas.set(normalizado, fundida);
        while (this.#fetchMetas.size > 512) {
            const primeiro = this.#fetchMetas.keys().next().value;
            if (primeiro === undefined)
                break;
            this.#fetchMetas.delete(primeiro);
        }
        this.#log("fetch-meta", {
            panoId: normalizado,
            origem,
            rota,
            coordenadas: metadataTemCoordenadas(fundida),
            pais: fundida.pais,
            rodada: fundida.rodada,
        });
        const existente = this.#respostas.get(normalizado);
        if (existente === undefined || normalizado !== this.#ultimoPano)
            return;
        if (!existente.ok) {
            const nova = respostaOkDeMetadata(normalizado, fundida, ++this.#reqId, new Date());
            if (nova === null)
                return;
            this.#respostas.set(normalizado, nova);
            this.#log("resolve", {
                panoId: normalizado,
                reqId: nova.reqId,
                ok: true,
                lat: nova.lat,
                lng: nova.lng,
                pais: nova.pais,
                fonte: nova.fonte,
                confianca: nova.confianca,
                cache: nova.cache,
                latencia_ms: nova.latencia_ms,
                origem: "metadata",
                motivo: "upgrade-apos-erro",
            });
            this.#fila = this.#fila
                .then(() => this.#reenriquecer(normalizado))
                .catch((erro) => {
                this.#log("error", { onde: "reenriquecer", motivo: mensagem(erro) });
            });
            return;
        }
        if (existente.pais === null && fundida.pais !== null) {
            const atualizada = { ...existente, pais: fundida.pais };
            this.#respostas.set(normalizado, atualizada);
            this.#fila = this.#fila
                .then(() => this.#reenviarRespostaPais(normalizado, atualizada))
                .catch((erro) => {
                this.#log("error", { onde: "reenviarRespostaPais", motivo: mensagem(erro) });
            });
        }
    }
    async #reenviarRespostaPais(panoId, resposta) {
        if (this.#encerrar || !resposta.ok)
            return;
        const r = await this.#avaliar(montarExpressaoEntregarResposta(this.#montarRespostaPayload(panoId, resposta)));
        this.#log("fetch-meta-pais", {
            panoId,
            pais: resposta.pais,
            entregue: r.ok && r.valor !== null && r.valor !== undefined,
            motivo: r.ok ? null : r.motivo,
        });
    }
    /**
     * Processa corpo de API/WS (game state, panos, metadados) independente do
     * canal (hooks fetch/XHR ou `Fetch.enable` do CDP), com dedupe por hash.
     */
    #processarCorpoJogo(entrada) {
        try {
            const dados = entrada.dados;
            if (typeof dados !== "string" || dados === "")
                return;
            if (this.#respostaApiDuplicada(dados))
                return;
            const ids = extrairPanoIdsDeTexto(dados, 4);
            let estado = false;
            try {
                estado = extrairGameStateV2(dados) !== null;
            }
            catch {
                estado = false;
            }
            const rota = urlSanitizadaFetch(entrada.url);
            const panoReq = extrairPanoIdDaRequisicaoFetch(entrada.url, entrada.postData);
            const contextoPano = panoReq ?? (ids.length === 1 ? (ids[0] ?? null) : null);
            let metadata = null;
            try {
                metadata = extrairMetadataResposta(dados, { panoId: contextoPano });
            }
            catch {
                metadata = null;
            }
            let metadataAplicada = false;
            if (metadata !== null) {
                const panoMeta = metadata.panoId;
                if (panoMeta !== null && (metadataTemCoordenadas(metadata) || metadata.pais !== null)) {
                    this.#registrarMetaFetch(panoMeta, metadata, entrada.origem, rota);
                    metadataAplicada = true;
                }
            }
            const meta = extrairMetaDaRodada(dados);
            if (metadata !== null) {
                if (meta.rodada === undefined && metadata.rodada !== null)
                    meta.rodada = metadata.rodada;
                if (meta.total === undefined && metadata.total !== null)
                    meta.total = metadata.total;
                if (meta.modo === undefined && metadata.modo !== null)
                    meta.modo = metadata.modo;
            }
            if (ids.length > 0) {
                for (const id of ids)
                    this.#agendarPano(id, meta);
            }
            if (entrada.canal === "hooks") {
                if (ids.length > 0 || estado || metadataAplicada) {
                    this.#log("hooks-api", {
                        origem: entrada.origem,
                        rota: entrada.url.slice(0, 120),
                        chars: dados.length,
                        panos: ids.length,
                        estado,
                        metadata: metadataAplicada,
                    });
                }
            }
            else if (ids.length > 0 || estado || metadataAplicada) {
                this.#log("fetch-cdp", {
                    rota,
                    status: entrada.status,
                    chars: dados.length,
                    panos: ids.length,
                    estado,
                    metadata: metadataAplicada,
                    coordenadas: metadata !== null && metadataTemCoordenadas(metadata),
                    pais: metadata?.pais ?? null,
                    rodada: metadata?.rodada ?? null,
                    lat: metadata?.lat ?? null,
                    lng: metadata?.lng ?? null,
                });
            }
            if (estado)
                void this.#entregarGameStateNoCore(dados);
        }
        catch (erro) {
            this.#log("error", { onde: entrada.canal === "hooks" ? "hooks-api" : "fetch-cdp", motivo: mensagem(erro) });
        }
    }
    #sessaoAtual() {
        const candidatas = [...this.#sessoes.values()].filter((s) => s.url.toLowerCase().includes("www.geoguessr.com"));
        if (candidatas.length === 0)
            return null;
        const pontuar = (s) => {
            let p = s.type === "iframe" ? 0 : 10;
            if (/quickplay|duel/i.test(s.url))
                p += 0;
            else if (/\/steam\//i.test(s.url))
                p += 1;
            else
                p += 2;
            return p;
        };
        candidatas.sort((a, b) => pontuar(a) - pontuar(b));
        return candidatas[0] ?? null;
    }
    #invalidarContexto() {
        this.#contextId = null;
        this.#sessaoCtx = null;
    }
    async #garantirContexto(silenciar = false) {
        if (this.#contextId !== null)
            return this.#contextId;
        if (this.#garantindo !== null)
            return this.#garantindo;
        this.#garantindo = this.#criarContexto(silenciar);
        try {
            return await this.#garantindo;
        }
        finally {
            this.#garantindo = null;
        }
    }
    async #criarContexto(silenciar = false) {
        const sessao = this.#sessaoAtual();
        const cdp = this.#cdp;
        if (sessao === null || cdp === null)
            return null;
        this.#sessaoCtx = sessao.sessionId;
        const logErro = (dados) => {
            if (!silenciar)
                this.#log("error", dados);
        };
        try {
            if (!this.#bindingSessoes.has(sessao.sessionId)) {
                let algumBinding = false;
                for (const nome of [AUTO_PIN_BINDING, ONBOARDING_BINDING, INJECAO_BINDING]) {
                    const rb = await cdp.enviarBruto("Runtime.addBinding", { name: nome }, sessao.sessionId, 3000);
                    if (rb.error !== undefined) {
                        logErro({ onde: "Runtime.addBinding", motivo: rb.error.message ?? "erro" });
                    }
                    else {
                        algumBinding = true;
                    }
                }
                if (algumBinding)
                    this.#bindingSessoes.add(sessao.sessionId);
            }
            const arvore = await cdp.enviar("Page.getFrameTree", {}, sessao.sessionId);
            const ft = (arvore.frameTree ?? {});
            const frame = (ft.frame ?? {});
            const frameId = typeof frame.id === "string" ? frame.id : null;
            if (frameId === null) {
                logErro({ onde: "getFrameTree", motivo: "frameId ausente" });
                return null;
            }
            const mundo = await cdp.enviar("Page.createIsolatedWorld", { frameId, worldName: "gg-core", grantUniveralAccess: false }, sessao.sessionId);
            const ctx = typeof mundo.executionContextId === "number" ? mundo.executionContextId : null;
            if (ctx === null) {
                logErro({ onde: "createIsolatedWorld", motivo: "executionContextId ausente" });
                return null;
            }
            const hook = await cdp.enviarBruto("Runtime.evaluate", { expression: montarExpressaoInstalarAutoPin(), contextId: ctx, returnByValue: true }, sessao.sessionId);
            if (hook.error !== undefined || hook.result?.exceptionDetails !== undefined) {
                logErro({ onde: "instalarAutoPin", motivo: hook.error?.message ?? "exceptionDetails" });
                return null;
            }
            // Hook do onboarding e enriquecimento: falha nao impede a injecao do Core.
            const hookOnb = await cdp.enviarBruto("Runtime.evaluate", { expression: montarExpressaoInstalarOnboarding(), contextId: ctx, returnByValue: true }, sessao.sessionId);
            if (hookOnb.error !== undefined || hookOnb.result?.exceptionDetails !== undefined) {
                logErro({ onde: "instalarOnboarding", motivo: hookOnb.error?.message ?? "exceptionDetails" });
            }
            // Ponte Core -> host para ligar/desligar a injecao profunda em runtime.
            const hookInj = await cdp.enviarBruto("Runtime.evaluate", { expression: montarExpressaoInstalarInjecao(), contextId: ctx, returnByValue: true }, sessao.sessionId);
            if (hookInj.error !== undefined || hookInj.result?.exceptionDetails !== undefined) {
                logErro({ onde: "instalarInjecao", motivo: hookInj.error?.message ?? "exceptionDetails" });
            }
            const bundle = await cdp.enviarBruto("Runtime.evaluate", { expression: this.#coreTexto, contextId: ctx, returnByValue: false }, sessao.sessionId);
            if (bundle.error !== undefined || bundle.result?.exceptionDetails !== undefined) {
                logErro({
                    onde: "injetarCore",
                    motivo: bundle.error?.message ?? JSON.stringify(bundle.result?.exceptionDetails ?? {}).slice(0, 240),
                });
                return null;
            }
            const verif = await cdp.enviarBruto("Runtime.evaluate", { expression: montarExpressaoVerificarCore(), contextId: ctx, returnByValue: true }, sessao.sessionId);
            const valor = verif.result?.result?.value;
            if (valor !== true) {
                logErro({ onde: "verificarCore", motivo: "window.__GG_CORE__ ausente apos injecao" });
                return null;
            }
            // Config AUTO/HUMAN explicita a cada injecao: localStorage persistido nunca arma o AUTO sozinho.
            const cfg = await cdp.enviarBruto("Runtime.evaluate", {
                expression: this.#expressaoConfigCore(),
                contextId: ctx,
                returnByValue: true,
            }, sessao.sessionId);
            const cfgValor = cfg.result?.result?.value;
            if (cfg.error !== undefined || cfg.result?.exceptionDetails !== undefined || cfgValor === null || typeof cfgValor !== "object") {
                logErro({
                    onde: "auto-config",
                    motivo: cfg.error?.message ?? (cfg.result?.exceptionDetails !== undefined ? "exceptionDetails" : "config nula"),
                });
            }
            else {
                const efetivo = cfgValor.auto ?? null;
                const humanoEfetivo = cfgValor.human ?? null;
                this.#log("auto-config", { solicitado: { ...this.#autoConfig }, efetivo });
                if (this.#humanConfig !== null) {
                    this.#log("human-config", { solicitado: { ...this.#humanConfig }, efetivo: humanoEfetivo });
                }
                if (this.#autoplayConfig.on) {
                    this.#log("play-config", {
                        solicitado: { ...this.#autoplayConfig },
                        efetivo: cfgValor.play ?? null,
                    });
                }
                if (this.#emojiConfig.on) {
                    this.#log("emoji-config", { solicitado: { ...this.#emojiConfig }, efetivo: cfgValor.custom ?? null });
                }
                if (this.#streamerAtivo || this.#lang !== "pt") {
                    this.#log("streamer-config", {
                        solicitado: { streamer: this.#streamerAtivo, lang: this.#lang },
                        efetivo: cfgValor.cfg ?? null,
                    });
                }
            }
            // Estado inicial do onboarding (Steam/jogo + atualizacao): avalia direto no
            // contexto recem-criado (nao usar #avaliar aqui: invalidaria/recursaria em #garantirContexto).
            try {
                const onb = await cdp.enviarBruto("Runtime.evaluate", { expression: montarExpressaoEntregarOnboarding(this.#entradaOnboarding(true)), contextId: ctx, returnByValue: true }, sessao.sessionId);
                if (onb.error !== undefined || onb.result?.exceptionDetails !== undefined) {
                    logErro({ onde: "entregarOnboarding", motivo: onb.error?.message ?? "exceptionDetails" });
                }
            }
            catch {
                /* onboarding e enriquecimento */
            }
            this.#contextId = ctx;
            this.#log("core-injected", { sessao: sessao.sessionId.slice(0, 8), contextId: ctx, alvo: sessao.url });
            return ctx;
        }
        catch (erro) {
            logErro({ onde: "garantirContexto", motivo: mensagem(erro) });
            return null;
        }
    }
    async #avaliar(expressao, silenciar = false) {
        let ultimo = "sem contexto";
        for (let tentativa = 0; tentativa < 2; tentativa++) {
            const ctx = await this.#garantirContexto(silenciar);
            const cdp = this.#cdp;
            const sessao = this.#sessaoAtual();
            if (ctx === null || cdp === null || sessao === null)
                return { ok: false, motivo: ultimo };
            const r = await cdp.enviarBruto("Runtime.evaluate", { expression: expressao, contextId: ctx, returnByValue: true, awaitPromise: true }, sessao.sessionId);
            const detalhes = r.result?.exceptionDetails;
            if (r.error === undefined && detalhes === undefined) {
                const res = r.result?.result;
                return { ok: true, valor: res?.value, motivo: "" };
            }
            ultimo = r.error?.message ?? JSON.stringify(detalhes ?? {}).slice(0, 200);
            this.#invalidarContexto();
            if (!silenciar)
                this.#log("error", { onde: "Runtime.evaluate", motivo: ultimo });
        }
        return { ok: false, motivo: ultimo };
    }
    #agendarPano(panoBruto, meta) {
        const panoId = normalizarPanoIdFlexivel(panoBruto);
        if (panoId === null)
            return;
        if (this.#ignorarPanoAteMs > Date.now() && panoId !== this.#ultimoPano) {
            this.#log("pano-ignorado", { panoId, motivo: "deslocamento humano (setas)" });
            return;
        }
        if (this.#vistos.has(panoId)) {
            this.#fundirMetaTardia(panoId, meta);
            return;
        }
        this.#vistos.set(panoId, Date.now());
        if (this.#vistos.size > 512) {
            for (const [k] of this.#vistos) {
                this.#vistos.delete(k);
                this.#metas.delete(k);
                this.#respostas.delete(k);
                this.#fetchMetas.delete(k);
                if (this.#vistos.size <= 384)
                    break;
            }
        }
        this.#metas.set(panoId, { ...meta });
        this.#fila = this.#fila
            .then(() => this.#processarPano(panoId))
            .catch((erro) => {
            this.#log("error", { onde: "processarPano", motivo: mensagem(erro) });
        });
    }
    /**
     * Pano já agendado (tipicamente por `location-health/loaded` com `{}`):
     * funde só os campos ausentes e, se o pano atual já foi entregue, reenvia
     * pano + resposta com a meta completa (sem chamar o resolver de novo).
     */
    #fundirMetaTardia(panoId, meta) {
        const { meta: fundida, mudou } = mesclarMetaRodada(this.#metas.get(panoId) ?? {}, meta);
        if (!mudou)
            return;
        this.#metas.set(panoId, fundida);
        this.#log("meta-tardia", {
            panoId,
            rodada: fundida.rodada ?? null,
            total: fundida.total ?? null,
            modo: fundida.modo ?? null,
        });
        if (!this.#respostas.has(panoId) || panoId !== this.#ultimoPano)
            return;
        this.#fila = this.#fila
            .then(() => this.#reenriquecer(panoId))
            .catch((erro) => {
            this.#log("error", { onde: "reenriquecer", motivo: mensagem(erro) });
        });
    }
    /**
     * `onde` fora do caminho crítico: dispara o rótulo do Google Maps em
     * paralelo, sem segurar `#fila`, e entrega o resultado ao Core via
     * `entregarOnde`. Qualquer falha é só log; nunca relança nem faz retry.
     */
    /**
     * ONDE com atraso opcional quando o AUTO-PIN está armado: o Chrome auxiliar
     * (spawn/consulta) não pode atrasar o binding do timer nem o clique.
     */
    #agendarOndeAuto(panoId, lat, lng, rodada, adiar) {
        if (!adiar) {
            this.#agendarOnde(panoId, lat, lng, rodada);
            return;
        }
        const t = setTimeout(() => {
            this.#agendarOnde(panoId, lat, lng, rodada);
        }, AUTO_ONDE_ATRASO_MS);
        t.unref?.();
    }
    #agendarOnde(panoId, lat, lng, rodada = null) {
        const buscador = this.#buscadorOnde;
        if (!this.#ondeAtivo || buscador === null || !buscador.disponivel)
            return;
        if (this.#ondesAgendados.has(panoId))
            return;
        this.#ondesAgendados.add(panoId);
        if (this.#ondesAgendados.size > 512) {
            for (const k of this.#ondesAgendados) {
                if (this.#ondesAgendados.size <= 384)
                    break;
                this.#ondesAgendados.delete(k);
            }
        }
        void buscador
            .consultar(panoId, lat, lng)
            .then(async (r) => {
            if (r.ok) {
                const av = await this.#avaliar(montarExpressaoEntregarOnde({ panoId, texto: r.texto }));
                const entregue = av.ok && av.valor !== null && av.valor !== undefined;
                if (entregue)
                    this.#ondes++;
                else
                    this.#ondesAgendados.delete(panoId);
                this.#log("onde", {
                    panoId,
                    rodada,
                    texto: r.texto,
                    latencia_ms: r.latencia_ms,
                    cache: r.cache,
                    entregue,
                    motivo: entregue ? null : av.motivo,
                });
                return;
            }
            this.#log(r.motivo === "BLOQUEIO" ? "onde-bloqueio" : "onde-indisponivel", {
                panoId,
                rodada,
                motivo: r.motivo,
                latencia_ms: r.latencia_ms,
            });
        })
            .catch((erro) => {
            this.#log("error", { onde: "agendarOnde", motivo: mensagem(erro) });
        });
    }
    #montarPanoPayload(panoId, meta) {
        const panoPayload = { panoId };
        if (meta.rodada !== undefined)
            panoPayload.rodada = meta.rodada;
        if (meta.total !== undefined)
            panoPayload.total = meta.total;
        if (meta.modo !== undefined)
            panoPayload.modo = meta.modo;
        const sessao = this.#sessaoAtual();
        if (sessao !== null)
            panoPayload.url = sessao.url;
        return panoPayload;
    }
    #montarRespostaPayload(panoId, resposta) {
        if (!resposta.ok)
            return { panoId, ok: false, erro: resposta.erro, latencia_ms: resposta.latencia_ms };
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
    async #processarPano(panoId) {
        if (this.#encerrar)
            return;
        const resolver = this.#resolver;
        if (resolver === null)
            return;
        this.#panos++;
        const reqId = ++this.#reqId;
        this.#ultimoPano = panoId;
        const metaInicial = this.#metas.get(panoId) ?? {};
        this.#log("pano", {
            panoId,
            reqId,
            rodada: metaInicial.rodada ?? null,
            total: metaInicial.total ?? null,
            modo: metaInicial.modo ?? null,
        });
        let resposta;
        let origemResposta = "resolver";
        const metaFetchInicial = this.#fetchMetas.get(panoId);
        const porMetaInicial = respostaOkDeMetadata(panoId, metaFetchInicial, reqId);
        if (porMetaInicial !== null) {
            resposta = porMetaInicial;
            origemResposta = "metadata";
        }
        else {
            try {
                resposta = await resolver.resolver({ v: 1, tipo: "resolve", panoId, reqId });
            }
            catch (erro) {
                this.#log("error", { onde: "resolver", panoId, motivo: mensagem(erro) });
                return;
            }
            const metaAgora = this.#fetchMetas.get(panoId);
            if (!resposta.ok) {
                // Metadados capturados durante a resolucao (ou antes) tem prioridade
                // sobre a falha do Resolver.
                const porMeta = respostaOkDeMetadata(panoId, metaAgora, reqId);
                if (porMeta !== null) {
                    resposta = porMeta;
                    origemResposta = "metadata";
                }
            }
            else if (resposta.pais === null && metaAgora?.pais !== null && metaAgora?.pais !== undefined) {
                resposta = { ...resposta, pais: metaAgora.pais };
            }
        }
        if (resposta.ok) {
            this.#log("resolve", {
                panoId,
                reqId,
                ok: true,
                lat: resposta.lat,
                lng: resposta.lng,
                pais: resposta.pais,
                fonte: resposta.fonte,
                confianca: resposta.confianca,
                cache: resposta.cache,
                latencia_ms: resposta.latencia_ms,
                origem: origemResposta,
                origemMeta: origemResposta === "metadata" ? (this.#fetchMetas.get(panoId)?.origem ?? null) : null,
            });
        }
        else {
            this.#log("resolve", { panoId, reqId, ok: false, erro: resposta.erro, latencia_ms: resposta.latencia_ms });
        }
        if (this.#encerrar)
            return;
        // A meta pode ter chegado durante a resolução (~180 ms medidos no log ao vivo).
        const metaFinal = this.#metas.get(panoId) ?? metaInicial;
        this.#respostas.set(panoId, resposta);
        const r1 = await this.#avaliar(montarExpressaoEntregarPano(this.#montarPanoPayload(panoId, metaFinal)));
        const auto = await this.#entregarRespostaComAuto(panoId, resposta);
        const entreguePano = r1.ok && r1.valor !== null && r1.valor !== undefined;
        const entregueResposta = auto.entregue;
        this.#log("deliver", {
            panoId,
            reqId,
            rodada: metaFinal.rodada ?? null,
            total: metaFinal.total ?? null,
            modo: metaFinal.modo ?? null,
            entreguePano,
            entregueResposta,
            erroPano: r1.ok ? null : r1.motivo,
            erroResposta: auto.r.ok ? null : auto.r.motivo,
            autoArmado: auto.autoPronto,
            tReadyMs: auto.tReadyMs,
        });
        if (entregueResposta) {
            this.#entregues++;
            if (resposta.ok) {
                this.#agendarOndeAuto(panoId, resposta.lat, resposta.lng, metaFinal.rodada ?? null, auto.autoPronto);
            }
            if (entreguePano)
                this.#agendarExtrasPano(panoId, metaFinal.rodada ?? null);
            if (this.#once)
                this.#encerrarCom("once");
        }
        else if (entreguePano) {
            this.#agendarExtrasPano(panoId, metaFinal.rodada ?? null);
        }
    }
    /**
     * Reentrega pano + resposta cacheados para um pano cuja meta chegou depois
     * do `deliver`. Nunca chama o resolver de novo; roda só na `#fila`.
     */
    async #reenriquecer(panoId) {
        if (this.#encerrar)
            return;
        const resposta = this.#respostas.get(panoId);
        if (resposta === undefined)
            return;
        const metaFinal = this.#metas.get(panoId) ?? {};
        const r1 = await this.#avaliar(montarExpressaoEntregarPano(this.#montarPanoPayload(panoId, metaFinal)));
        const entreguePano = r1.ok && r1.valor !== null && r1.valor !== undefined;
        const dados = {
            panoId,
            rodada: metaFinal.rodada ?? null,
            total: metaFinal.total ?? null,
            modo: metaFinal.modo ?? null,
            entreguePano,
        };
        if (this.#encerrar)
            return;
        if (!resposta.ok) {
            this.#log("pano-enriquecido", { ...dados, entregueResposta: false, motivo: "resposta-erro" });
            return;
        }
        if (!entreguePano) {
            this.#log("pano-enriquecido", { ...dados, entregueResposta: false, motivo: r1.motivo });
            return;
        }
        const auto = await this.#entregarRespostaComAuto(panoId, resposta);
        const entregueResposta = auto.entregue;
        this.#log("pano-enriquecido", {
            ...dados,
            entregueResposta,
            motivo: entregueResposta ? null : auto.r.motivo,
            autoArmado: auto.autoPronto,
            tReadyMs: auto.tReadyMs,
        });
        if (entregueResposta && resposta.ok) {
            this.#agendarOndeAuto(panoId, resposta.lat, resposta.lng, metaFinal.rodada ?? null, auto.autoPronto);
        }
    }
    async #lerCorpoHealth(sessionId, requestId) {
        const cdp = this.#cdp;
        if (cdp === null)
            return;
        try {
            const r = await cdp.enviarBruto("Network.getResponseBody", { requestId }, sessionId);
            if (r.error !== undefined || r.result === undefined)
                return;
            const bruto = typeof r.result.body === "string" ? r.result.body : "";
            const body = r.result.base64Encoded === true ? Buffer.from(bruto, "base64").toString("utf8") : bruto;
            if (body === "")
                return;
            const id = extrairPanoIdDeLocationHealth(body);
            if (id !== null)
                this.#agendarPano(id, {});
        }
        catch {
            /* corpo pode ter sido descartado */
        }
    }
    #aoEvento(ev) {
        const { method, params, sessionId } = ev;
        try {
            if (method === "Page.screencastFrame") {
                const sc = this.#screencast;
                const cdp = this.#cdp;
                if (sc !== null && cdp !== null) {
                    void sc.aoFrame(cdp, sessionId ?? undefined, params).catch(() => undefined);
                }
                return;
            }
            if (method === "Target.attachedToTarget") {
                const info = (params.targetInfo ?? {});
                const sid = typeof params.sessionId === "string" ? params.sessionId : null;
                const targetId = typeof info.targetId === "string" ? info.targetId : "";
                const type = typeof info.type === "string" ? info.type : "";
                const url = typeof info.url === "string" ? info.url : "";
                if (sid !== null && targetId !== "") {
                    const aguardando = params.waitingForDebugger === true;
                    let liberado = false;
                    let timer = null;
                    const liberar = async () => {
                        if (liberado)
                            return;
                        liberado = true;
                        if (timer !== null) {
                            clearTimeout(timer);
                            timer = null;
                        }
                        try {
                            await this.#cdp?.enviarBruto("Runtime.runIfWaitingForDebugger", {}, sid, 3000);
                        }
                        catch {
                            /* alvo pode ter sumido */
                        }
                    };
                    if (aguardando) {
                        // Seguranca: nunca deixa o alvo preso no debugger se o registro falhar/travar.
                        timer = setTimeout(() => {
                            timer = null;
                            void liberar();
                        }, this.#hookReleaseTimeoutMs);
                        timer.unref?.();
                    }
                    void (async () => {
                        try {
                            await this.#registrarSessao(sid, { targetId, type, url }, aguardando);
                        }
                        finally {
                            if (aguardando)
                                await liberar();
                        }
                    })();
                }
                return;
            }
            if (method === "Target.targetInfoChanged") {
                const info = (params.targetInfo ?? {});
                const targetId = typeof info.targetId === "string" ? info.targetId : "";
                const url = typeof info.url === "string" ? info.url : "";
                const type = typeof info.type === "string" ? info.type : "";
                if (targetId === "")
                    return;
                for (const s of this.#sessoes.values()) {
                    if (s.targetId === targetId) {
                        const urlAnterior = s.url;
                        s.url = url;
                        if (type !== "")
                            s.type = type;
                        if (url !== urlAnterior &&
                            (s.type === "page" || s.type === "iframe") &&
                            this.#injecaoAtiva &&
                            this.#fetchPadroes.length > 0 &&
                            !this.#fetchSessoes.has(s.sessionId) &&
                            urlRecebeHooks(url)) {
                            void this.#habilitarFetchSessao(s.sessionId);
                        }
                        if (url !== urlAnterior &&
                            (s.type === "page" || s.type === "iframe") &&
                            this.#injecaoProfundaAtiva() &&
                            !this.#hookSessoes.has(s.sessionId) &&
                            urlRecebeHooks(url)) {
                            void this.#instalarHooksSessao(s.sessionId, false);
                        }
                    }
                }
                return;
            }
            if (method === "Target.detachedFromTarget") {
                const sid = typeof params.sessionId === "string" ? params.sessionId : null;
                if (sid !== null) {
                    this.#sessoes.delete(sid);
                    this.#bindingSessoes.delete(sid);
                    this.#hookSessoes.delete(sid);
                    this.#hookBindingSessoes.delete(sid);
                    this.#hookBootScripts.delete(sid);
                    this.#hookInstalando.delete(sid);
                    this.#limparFetchSessao(sid);
                    this.#screencast?.aoDessanexar(sid);
                    if (this.#sessaoCtx === sid)
                        this.#invalidarContexto();
                }
                return;
            }
            if (sessionId === null || !this.#sessoes.has(sessionId))
                return;
            if (method === "Fetch.requestPaused") {
                // So trata pausas de sessoes onde o Fetch.enable foi realmente aceito.
                if (this.#fetchSessoes.has(sessionId))
                    void this.#processarFetchPausado(sessionId, params);
                return;
            }
            if (method === "Runtime.bindingCalled") {
                const nome = typeof params.name === "string" ? params.name : "";
                if (nome === HOOK_BINDING) {
                    this.#processarMensagemHook(sessionId, typeof params.payload === "string" ? params.payload : "");
                    return;
                }
                if (nome === INJECAO_BINDING) {
                    const payloadInj = typeof params.payload === "string" ? params.payload : "";
                    let pedidoInj = null;
                    try {
                        pedidoInj = JSON.parse(payloadInj);
                    }
                    catch {
                        pedidoInj = null;
                    }
                    const ativoInj = pedidoInj !== null && typeof pedidoInj === "object" && !Array.isArray(pedidoInj)
                        ? pedidoInj.ativo
                        : null;
                    if (typeof ativoInj === "boolean")
                        void this.#definirInjecaoAtiva(ativoInj, "core");
                    return;
                }
                if (nome === ONBOARDING_BINDING) {
                    const payloadOnb = typeof params.payload === "string" ? params.payload : "";
                    let pedidoOnb = null;
                    try {
                        pedidoOnb = JSON.parse(payloadOnb);
                    }
                    catch {
                        pedidoOnb = null;
                    }
                    const acaoOnb = pedidoOnb !== null && typeof pedidoOnb === "object" && !Array.isArray(pedidoOnb)
                        ? pedidoOnb.acao
                        : null;
                    if (acaoOnb === "update")
                        void this.#onboardingUpdatePedido();
                    return;
                }
                if (nome !== AUTO_PIN_BINDING)
                    return;
                const payload = typeof params.payload === "string" ? params.payload : "";
                let pino = null;
                if (payload !== "") {
                    try {
                        pino = JSON.parse(payload);
                    }
                    catch {
                        pino = null;
                    }
                }
                // Caminho rápido: o pedido chega no payload do binding e é executado
                // sem round-trip de Runtime.evaluate; payload vazio/inválido cai no
                // fallback (consome a fila `__ggAutoPinsHost` da página).
                if (pino !== null && typeof pino === "object" && !Array.isArray(pino)) {
                    this.#autoPayloads.push(pino);
                }
                this.#solicitarAutoPins();
                return;
            }
            if (method === "Network.webSocketFrameReceived") {
                const resp = (params.response ?? {});
                const payload = typeof resp.payloadData === "string" ? resp.payloadData : "";
                this.#processarFrameWebSocket(payload, "recebido");
                return;
            }
            if (method === "Network.webSocketFrameSent") {
                const resp = (params.response ?? {});
                const payload = typeof resp.payloadData === "string" ? resp.payloadData : "";
                this.#processarFrameWebSocket(payload, "enviado");
                return;
            }
            if (method === "Network.requestWillBeSent") {
                const req = (params.request ?? {});
                const url = typeof req.url === "string" ? req.url : "";
                if (!/location-health\/loaded/i.test(url))
                    return;
                const requestId = typeof params.requestId === "string" ? params.requestId : null;
                if (requestId !== null)
                    this.#healthReq.add(`${sessionId}|${requestId}`);
                const postData = typeof req.postData === "string" ? req.postData : "";
                if (postData !== "") {
                    const id = extrairPanoIdDeLocationHealth(postData);
                    if (id !== null)
                        this.#agendarPano(id, {});
                }
                return;
            }
            if (method === "Network.responseReceived") {
                const resp = (params.response ?? {});
                const url = typeof resp.url === "string" ? resp.url : "";
                if (!/location-health\/loaded/i.test(url))
                    return;
                const requestId = typeof params.requestId === "string" ? params.requestId : null;
                if (requestId !== null)
                    this.#healthReq.add(`${sessionId}|${requestId}`);
                return;
            }
            if (method === "Network.loadingFinished") {
                const requestId = typeof params.requestId === "string" ? params.requestId : null;
                if (requestId === null)
                    return;
                const chave = `${sessionId}|${requestId}`;
                if (!this.#healthReq.has(chave))
                    return;
                this.#healthReq.delete(chave);
                void this.#lerCorpoHealth(sessionId, requestId);
                return;
            }
            if (method === "Runtime.executionContextsCleared" || method === "Page.frameNavigated") {
                if (this.#sessaoCtx === sessionId)
                    this.#invalidarContexto();
                return;
            }
            if (method === "Runtime.executionContextDestroyed") {
                if (typeof params.executionContextId === "number" && params.executionContextId === this.#contextId) {
                    this.#invalidarContexto();
                }
                return;
            }
        }
        catch (erro) {
            this.#log("error", { onde: method, motivo: mensagem(erro) });
        }
    }
    /** Eventos dos hooks de main world (binding `__ggHooksHostNotify`). */
    #processarMensagemHook(sessionId, payload) {
        if (!this.#injecaoAtiva)
            return;
        const ev = interpretarEventoHook(payload);
        if (ev === null)
            return;
        if (ev.tipo === "pronto") {
            this.#log("hooks", {
                ok: true,
                sessao: sessionId.slice(0, 8),
                versao: ev.versao,
                origem: ev.origem,
                config: ev.config,
                recursos: ev.recursos,
            });
            return;
        }
        if (ev.tipo === "pano") {
            const meta = {};
            if (ev.rodada !== undefined)
                meta.rodada = ev.rodada;
            if (ev.total !== undefined)
                meta.total = ev.total;
            if (ev.modo !== undefined)
                meta.modo = ev.modo;
            this.#agendarPano(ev.panoId, meta);
            return;
        }
        if (ev.tipo === "ws") {
            this.#processarFrameWebSocket(ev.dados, ev.direcao);
            return;
        }
        if (ev.tipo === "api") {
            this.#processarRespostaApi(ev);
            return;
        }
        if (ev.tipo === "mapa") {
            this.#processarEventoMapa(sessionId, ev);
        }
    }
    /**
     * Eventos do hook `google.maps` (`__GG_MAPS__`): guarda o ultimo estado de
     * panorama/mapa para diagnostico e usa o panoId do panorama como fonte de
     * pano (passa pelo mesmo dedupe/filtro de `#agendarPano`). Log `hooks-mapa`
     * e limitado a 1 por 500 ms, exceto `instalado` e troca de pano.
     */
    #processarEventoMapa(sessionId, ev) {
        const curta = sessionId.slice(0, 8);
        let forcar = ev.evento === "instalado";
        if (ev.tipoMapa === "panorama") {
            if (ev.evento === "pano" && ev.panoId !== undefined) {
                const mudouPano = ev.panoId !== this.#mapsPano?.panoId;
                this.#mapsPano = {
                    panoId: ev.panoId,
                    heading: ev.heading,
                    pitch: ev.pitch,
                    zoom: ev.zoom,
                    lat: mudouPano ? undefined : this.#mapsPano?.lat,
                    lng: mudouPano ? undefined : this.#mapsPano?.lng,
                    links: [],
                };
                this.#agendarPano(ev.panoId, {});
                if (ev.panoId !== this.#mapsPanoLog) {
                    this.#mapsPanoLog = ev.panoId;
                    forcar = true;
                }
            }
            else if (ev.evento === "pov" && this.#mapsPano !== null) {
                if (ev.heading !== undefined)
                    this.#mapsPano.heading = ev.heading;
                if (ev.pitch !== undefined)
                    this.#mapsPano.pitch = ev.pitch;
                if (ev.zoom !== undefined)
                    this.#mapsPano.zoom = ev.zoom;
            }
            else if (ev.evento === "links" && this.#mapsPano !== null) {
                this.#mapsPano.links = (ev.links ?? []).slice(0, 16);
            }
            else if (ev.evento === "posicao" && this.#mapsPano !== null) {
                if (ev.lat !== undefined)
                    this.#mapsPano.lat = ev.lat;
                if (ev.lng !== undefined)
                    this.#mapsPano.lng = ev.lng;
            }
        }
        else {
            const mapa = this.#mapsMapa ?? {};
            if (ev.lat !== undefined)
                mapa.lat = ev.lat;
            if (ev.lng !== undefined)
                mapa.lng = ev.lng;
            if (ev.zoom !== undefined)
                mapa.zoom = ev.zoom;
            this.#mapsMapa = mapa;
        }
        const agora = Date.now();
        if (!forcar && agora - this.#mapsLogMs < 500)
            return;
        this.#mapsLogMs = agora;
        this.#log("hooks-mapa", {
            sessao: curta,
            tipoMapa: ev.tipoMapa,
            eventoMapa: ev.evento,
            panoId: ev.panoId ?? null,
            heading: ev.heading ?? null,
            pitch: ev.pitch ?? null,
            zoom: ev.zoom ?? null,
            lat: ev.lat ?? null,
            lng: ev.lng ?? null,
            links: ev.links !== undefined ? ev.links.length : null,
            instancias: ev.instancias ?? null,
            fonte: "maps",
        });
    }
    /** Dedupe de frames WS vistos via CDP Network e via hooks no mesmo pano. */
    #frameWsDuplicado(direcao, payload) {
        const agora = Date.now();
        const hash = createHash("sha1").update(payload).digest("hex");
        const chave = `${direcao}|${payload.length}|${hash}`;
        const anterior = this.#framesWsVistos.get(chave);
        if (anterior !== undefined && agora - anterior < JANELA_DEDUPE_WS_MS)
            return true;
        this.#framesWsVistos.set(chave, agora);
        if (this.#framesWsVistos.size > 1024) {
            for (const [k, t] of this.#framesWsVistos) {
                if (this.#framesWsVistos.size <= 512)
                    break;
                if (agora - t > JANELA_DEDUPE_WS_MS || this.#framesWsVistos.size > 768)
                    this.#framesWsVistos.delete(k);
            }
        }
        return false;
    }
    /**
     * Processa um frame de WebSocket (recebido do jogo ou enviado pela pagina)
     * independente da origem: CDP `Network.webSocketFrame*` ou hook de main
     * world (binding), com dedupe entre os dois canais.
     */
    #processarFrameWebSocket(payload, direcao) {
        if (typeof payload !== "string" || payload === "" || payload.length > 400_000)
            return;
        if (this.#frameWsDuplicado(direcao, payload))
            return;
        if (direcao === "enviado") {
            this.#wsEnviados.push({ ts: Date.now(), dados: payload });
            if (this.#wsEnviados.length > 64)
                this.#wsEnviados.shift();
            return;
        }
        const ids = extrairPanoIdsDeFrameWS(payload);
        const eventoDuelo = extrairEventoDueloWS(payload);
        if (eventoDuelo.duracaoRodadaS !== null && eventoDuelo.duracaoRodadaS > 0) {
            this.#duracaoPosPalpiteS = eventoDuelo.duracaoRodadaS;
        }
        if (eventoDuelo.codigo !== null)
            this.#processarEventoDuelo(eventoDuelo.codigo);
        // O ultimo ChatMessage/Emote recebido alimenta o envio sintetico (Fase 4)
        // independente de emoji/autoplay/probe estarem ligados.
        const emoteRecebido = extrairEmoteChatWS(payload);
        if (emoteRecebido !== null) {
            this.#ultimoEmoteChat = {
                topic: emoteRecebido.topic,
                roomId: emoteRecebido.roomId,
                contexto: emoteRecebido.contexto,
                ts: Date.now(),
            };
            if (this.#emojiConfig.on || this.#autoplayConfig.on || this.#probeAtivo) {
                this.#processarEmoteChat(emoteRecebido);
            }
        }
        let entregarEstado = false;
        if (this.#probeAtivo || this.#autoplayConfig.on) {
            const r = this.#sonda.registrarWs(payload);
            this.#drenarSonda();
            if (r.estado !== null)
                entregarEstado = true;
        }
        if (!entregarEstado) {
            try {
                // Estado de partida chega ao Core mesmo sem probe/autoplay (card "Partida atual").
                if (extrairGameStateV2(payload) !== null)
                    entregarEstado = true;
            }
            catch {
                /* frame atipico */
            }
        }
        if (entregarEstado)
            void this.#entregarGameStateNoCore(payload);
        if (ids.length === 0)
            return;
        const meta = extrairMetaDaRodada(payload);
        for (const id of ids)
            this.#agendarPano(id, meta);
    }
    /** Resposta de API do jogo capturada pelos hooks (fetch/XHR). */
    #processarRespostaApi(ev) {
        this.#processarCorpoJogo({
            canal: "hooks",
            origem: ev.origem,
            url: ev.url,
            dados: ev.dados,
            status: typeof ev.status === "number" && Number.isFinite(ev.status) ? Math.trunc(ev.status) : null,
            postData: null,
        });
    }
    #solicitarAutoPins() {
        if (this.#encerrar)
            return;
        this.#autoDrenarPedido = true;
        if (this.#autoDrenando)
            return;
        void this.#drenarAutoPins();
    }
    async #drenarAutoPins() {
        if (this.#autoDrenando || this.#encerrar)
            return;
        this.#autoDrenando = true;
        try {
            while (!this.#encerrar) {
                const direto = this.#autoPayloads.shift();
                if (direto !== undefined) {
                    await this.#executarAutoPin(direto);
                    continue;
                }
                if (!this.#autoDrenarPedido)
                    break;
                this.#autoDrenarPedido = false;
                await this.#consumirAutoPins();
            }
        }
        catch (erro) {
            this.#log("error", { onde: "auto-pins", motivo: mensagem(erro) });
        }
        finally {
            this.#autoDrenando = false;
        }
        if ((this.#autoDrenarPedido || this.#autoPayloads.length > 0) && !this.#encerrar)
            this.#solicitarAutoPins();
    }
    async #consumirAutoPins() {
        const r = await this.#avaliar(montarExpressaoConsumirAutoPins(), true);
        if (!r.ok || r.valor === null || typeof r.valor !== "object")
            return;
        const obj = r.valor;
        const daHost = Array.isArray(obj.host) ? obj.host : [];
        const doCore = Array.isArray(obj.core) ? obj.core : [];
        for (const pino of [...daHost, ...doCore]) {
            if (this.#encerrar)
                return;
            await this.#executarAutoPin(pino);
        }
    }
    /** Sessao CDP do topo da janela (type=page), usada para screenshot da pagina. */
    #sessaoPagina() {
        const paginas = [...this.#sessoes.values()].filter((s) => s.type === "page");
        if (paginas.length === 0)
            return null;
        const geo = paginas.find((s) => s.url.toLowerCase().includes("geoguessr"));
        return geo ?? paginas[0] ?? null;
    }
    /** Inicia (ou realinha) o screencast na sessao de pagina atual; best-effort. */
    async #garantirScreencast() {
        const sc = this.#screencast;
        const cdp = this.#cdp;
        if (sc === null || cdp === null)
            return;
        const page = this.#sessaoPagina();
        if (page === null)
            return;
        if (sc.ativa && sc.sessao === page.sessionId)
            return;
        if (sc.ativa)
            await sc.parar(cdp);
        const ok = await sc.iniciar(cdp, page.sessionId);
        this.#log("screencast-inicio", { ok, sessao: page.sessionId.slice(0, 8), config: sc.config });
    }
    /** Encerra o screencast e limpa o frame em memoria (shutdown/reconexao). */
    async #pararScreencast(motivo) {
        const sc = this.#screencast;
        if (sc === null || !sc.ativa)
            return;
        const cdp = this.#cdp;
        if (cdp !== null)
            await sc.parar(cdp);
        else
            sc.limpar();
        this.#log("screencast-fim", { motivo, ...sc.resumo(Date.now()) });
    }
    /**
     * Fecha o screencast sem esperar resposta (usado antes de fechar o CDP em
     * `#encerrarCom`): `Page.stopScreencast` e enviado de forma sincrona pelo
     * cliente antes do socket fechar; o estado local e limpo na hora.
     */
    #solicitarFimScreencast(motivo) {
        const sc = this.#screencast;
        const cdp = this.#cdp;
        if (sc === null || cdp === null || !sc.ativa)
            return;
        try {
            void sc.parar(cdp);
            this.#log("screencast-fim", { motivo, ...sc.resumo(Date.now()) });
        }
        catch {
            sc.limpar();
        }
    }
    /** Avalia no mundo principal do iframe (para a instancia Google Maps). */
    async #avaliarMundoPrincipal(expressao) {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return null;
        try {
            const r = await cdp.enviarBruto("Runtime.evaluate", { expression: expressao, returnByValue: true }, sessao, 4000);
            if (r.error !== undefined || r.result?.exceptionDetails !== undefined)
                return null;
            const res = r.result?.result;
            return res?.value ?? null;
        }
        catch {
            return null;
        }
    }
    /** true quando o modo direto pode ser tentado (opt-in + hooks + maps hook + bundle). */
    #mapsDiretoAtivo() {
        return this.#injecaoAtiva && this.#mapsDirect && this.#hooksConfig.ativo && this.#hooksConfig.maps && this.#hookTexto !== "";
    }
    #exprMaps(corpo) {
        return `(function(){try{var m=globalThis.__GG_MAPS__;if(!m||m.instalado!==true)return null;${corpo}}catch(e){return null;}})()`;
    }
    /** Avalia um corpo na API `__GG_MAPS__` do mundo principal; null em qualquer falha. */
    async #avaliarMapsCorpo(corpo) {
        if (!this.#mapsDiretoAtivo())
            return null;
        try {
            return await this.#avaliarMundoPrincipal(this.#exprMaps(corpo));
        }
        catch {
            return null;
        }
    }
    /** Loga so na transicao direto ativo <-> fallback DOM (sem spam por acao). */
    #logMapsDireto(ok, onde, motivo = null) {
        const estado = ok ? "ativo" : "fallback";
        if (this.#mapsDiretoEstado === estado)
            return;
        this.#mapsDiretoEstado = estado;
        this.#log("maps-direto", { ok, onde, motivo, modo: "direto" });
    }
    async #estadoMapaMiniMapa() {
        if (this.#mapsDiretoAtivo()) {
            const valor = await this.#avaliarMapsCorpo(`var e=m.estadoMapa();if(!e||typeof e!=='object')return null;return {zoom:e.zoom,lat:e.lat,lng:e.lng};`);
            const estado = interpretarEstadoMapa(valor);
            if (estado !== null) {
                this.#logMapsDireto(true, "estado-mapa");
                return estado;
            }
            this.#logMapsDireto(false, "estado-mapa", "sem api/estado invalido");
        }
        const sel = this.#seletores;
        if (sel === null)
            return null;
        const valor = await this.#avaliarMundoPrincipal(montarExpressaoEstadoMapaMiniMapa(sel));
        return interpretarEstadoMapa(valor);
    }
    async #restaurarMapaMiniMapa(estado) {
        if (this.#mapsDiretoAtivo()) {
            const valor = await this.#avaliarMapsCorpo(`return m.restaurarMapa(${JSON.stringify({ zoom: estado.zoom, lat: estado.lat, lng: estado.lng })})===true;`);
            if (valor === true) {
                this.#logMapsDireto(true, "restaurar-mapa");
                return true;
            }
            this.#logMapsDireto(false, "restaurar-mapa", "restaurarMapa falhou");
        }
        const sel = this.#seletores;
        if (sel === null)
            return false;
        const valor = await this.#avaliarMundoPrincipal(montarExpressaoRestaurarMapaMiniMapa(sel, estado));
        return interpretarEstadoMapa(valor) !== null;
    }
    /** Zoom suave no mini-mapa via wheel do CDP (deltaY negativo = zoom in). */
    async #zoomMapaMiniMapa(x, y, deltaY) {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return { ok: false, motivo: "sem sessao CDP" };
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(deltaY) || deltaY === 0) {
            return { ok: false, motivo: "parametros invalidos" };
        }
        const curta = sessao.slice(0, 8);
        if (this.#mapsDiretoAtivo()) {
            const valor = await this.#avaliarMapsCorpo(`return m.zoomMapa(${deltaY})===true;`);
            if (valor === true) {
                this.#logMapsDireto(true, "zoom-mapa");
                this.#log("mapa-gesto", { tipo: "zoom", ok: true, deltaY, passos: 1, x, y, motivo: null, sessao: curta, via: "maps" });
                return { ok: true };
            }
            this.#logMapsDireto(false, "zoom-mapa", "zoomMapa falhou");
        }
        const pos = await this.#moverPonteiroSuave({ x, y }, sessao);
        if (!pos.ok)
            return { ok: false, motivo: pos.motivo ?? "mouseMoved" };
        await this.#dormir(Math.round(45 + Math.random() * 70));
        const n = Math.max(3, Math.min(5, Math.round(Math.abs(deltaY) / 36)));
        const pesos = [];
        let soma = 0;
        for (let i = 0; i < n; i++) {
            const w = 0.75 + Math.random() * 0.5;
            pesos.push(w);
            soma += w;
        }
        let enviado = 0;
        let ok = true;
        let motivo = null;
        for (let i = 0; i < n; i++) {
            if (this.#encerrar)
                return { ok: false, motivo: "encerrando" };
            const delta = i === n - 1 ? deltaY - enviado : Math.round((deltaY * (pesos[i] ?? 1)) / soma);
            enviado += delta;
            const wx = x + (Math.random() * 2 - 1) * 3;
            const wy = y + (Math.random() * 2 - 1) * 3;
            const r = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseWheel", x: wx, y: wy, deltaX: 0, deltaY: delta }, sessao, 3000);
            this.#mouseAtual = { x: wx, y: wy };
            if (r.error !== undefined) {
                ok = false;
                motivo = `mouseWheel: ${r.error.message ?? "erro"}`;
                break;
            }
            await this.#dormir(Math.round(55 + Math.random() * 45));
        }
        this.#log("mapa-gesto", { tipo: "zoom", ok, deltaY, passos: n, x, y, motivo, sessao: curta });
        return ok ? { ok: true } : { ok: false, motivo: motivo ?? "mouseWheel falhou" };
    }
    /** Arrasto suave (Bezier) no mini-mapa via CDP. */
    async #arrastarMapaMiniMapa(inicio, fim) {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return { ok: false, motivo: "sem sessao CDP" };
        const curta = sessao.slice(0, 8);
        if (this.#mapsDiretoAtivo()) {
            const dx = Math.round(fim.x - inicio.x);
            const dy = Math.round(fim.y - inicio.y);
            if (dx !== 0 || dy !== 0) {
                const valor = await this.#avaliarMapsCorpo(`return m.arrastarMapa(${dx},${dy})===true;`);
                if (valor === true) {
                    this.#logMapsDireto(true, "arrasto-mapa");
                    await this.#dormir(Math.round(40 + Math.random() * 80));
                    this.#log("human-acao", { tipo: "mapa-arrasto", ok: true, motivo: null, dx, dy, sessao: curta, via: "maps" });
                    return { ok: true };
                }
                this.#logMapsDireto(false, "arrasto-mapa", "arrastarMapa falhou");
            }
        }
        const r = await this.#arrastarCamera(inicio, fim, sessao, curta, "mapa-arrasto");
        return r.ok ? { ok: true } : { ok: false, motivo: r.motivo ?? "arrasto falhou" };
    }
    /** Screenshot PNG do retangulo expandido do mini-mapa decodificado em RGBA. */
    async #capturarMapa(rect) {
        const cdp = this.#cdp;
        const page = this.#sessaoPagina();
        if (cdp === null || page === null)
            return null;
        if (!Number.isFinite(rect.x) || !Number.isFinite(rect.y) || !(rect.width > 0) || !(rect.height > 0))
            return null;
        try {
            const r = await cdp.enviarBruto("Page.captureScreenshot", {
                format: "png",
                clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 },
                captureBeyondViewport: false,
            }, page.sessionId, 4000);
            if (r.error !== undefined)
                return null;
            const data = r.result?.data;
            if (typeof data !== "string" || data.length === 0)
                return null;
            return decodificarPngBase64(data);
        }
        catch {
            return null;
        }
    }
    #carregarHeatmap() {
        if (this.#heatmapEstado !== null)
            return this.#heatmapEstado;
        const colunas = 36;
        const linhas = 26;
        const base = {
            colunas,
            linhas,
            total: 0,
            totalAguaEvitada: 0,
            celulas: new Array(colunas * linhas).fill(0),
        };
        try {
            const arquivo = join(this.#logDir, "mapa-heatmap.json");
            if (existsSync(arquivo)) {
                const bruto = JSON.parse(readFileSync(arquivo, "utf8"));
                if (bruto.colunas === colunas &&
                    bruto.linhas === linhas &&
                    Array.isArray(bruto.celulas) &&
                    bruto.celulas.length === colunas * linhas) {
                    base.celulas = bruto.celulas.map((v) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.trunc(v) : 0));
                    base.total =
                        typeof bruto.total === "number" && Number.isFinite(bruto.total) && bruto.total >= 0
                            ? Math.trunc(bruto.total)
                            : base.celulas.reduce((a, b) => a + b, 0);
                    base.totalAguaEvitada =
                        typeof bruto.totalAguaEvitada === "number" && Number.isFinite(bruto.totalAguaEvitada) && bruto.totalAguaEvitada >= 0
                            ? Math.trunc(bruto.totalAguaEvitada)
                            : 0;
                }
            }
        }
        catch {
            /* recomeca heatmap */
        }
        this.#heatmapEstado = base;
        return base;
    }
    /** Loga cada clique do mapa (heatmap) e agrega a grade 36x26 em mapa-heatmap.json. */
    #registrarMapaCliques(panoId, rodada, cliques) {
        if (!Array.isArray(cliques) || cliques.length === 0)
            return;
        const rodadaNum = typeof rodada === "number" && Number.isFinite(rodada) ? rodada : null;
        for (const c of cliques) {
            this.#log("auto-mapa-clique", { panoId, rodada: rodadaNum, ...c });
        }
        const doMapa = cliques.filter((c) => c.tipo !== "guess" && c.fx !== null && c.fy !== null);
        if (doMapa.length === 0)
            return;
        try {
            mkdirSync(this.#logDir, { recursive: true });
            const arquivoCliques = join(this.#logDir, "mapa-cliques.jsonl");
            const linhas = doMapa.map((c) => JSON.stringify({
                ts: new Date(typeof c.epochMs === "number" ? c.epochMs : Date.now()).toISOString(),
                panoId,
                rodada: rodadaNum,
                tipo: c.tipo,
                indice: c.indice,
                fx: c.fx,
                fy: c.fy,
                x: c.x,
                y: c.y,
                geo: c.geo,
                agua: c.agua,
                ajustado: c.ajustado,
                ...(c.pedidoX !== undefined ? { pedidoX: c.pedidoX } : {}),
                ...(c.pedidoY !== undefined ? { pedidoY: c.pedidoY } : {}),
            }));
            appendFileSync(arquivoCliques, linhas.join("\n") + "\n", "utf8");
            const estado = this.#carregarHeatmap();
            for (const c of doMapa) {
                if (c.fx === null || c.fy === null)
                    continue;
                const col = Math.min(estado.colunas - 1, Math.max(0, Math.floor(c.fx * estado.colunas)));
                const row = Math.min(estado.linhas - 1, Math.max(0, Math.floor(c.fy * estado.linhas)));
                const idx = row * estado.colunas + col;
                estado.celulas[idx] = (estado.celulas[idx] ?? 0) + 1;
                estado.total++;
                if (c.ajustado && c.agua === true)
                    estado.totalAguaEvitada++;
            }
            const arquivoHeat = join(this.#logDir, "mapa-heatmap.json");
            writeFileSync(arquivoHeat, JSON.stringify({ atualizadoEm: new Date().toISOString(), ...estado }), "utf8");
        }
        catch (erro) {
            this.#log("error", { onde: "mapa-heatmap", motivo: mensagem(erro) });
        }
    }
    #depsAutoPin() {
        return {
            avaliar: async (expressao) => {
                const r = await this.#avaliar(expressao, true);
                return { ok: r.ok, valor: r.valor, motivo: r.motivo };
            },
            clicar: (x, y) => this.#clicarNoIframe(x, y),
            dormir: (ms) => this.#dormir(ms),
            estadoMapa: () => this.#estadoMapaMiniMapa(),
            capturarMapa: (rect) => this.#capturarMapa(rect),
        };
    }
    #depsAutoPinHumano(perfil, orcamento = null) {
        const prazoMs = orcamento?.prazoMs ?? null;
        const permiteOpcionais = orcamento === null || orcamento.permiteGestos !== false || orcamento.permiteIntermediarios !== false;
        return {
            avaliar: async (expressao) => {
                const r = await this.#avaliar(expressao, true);
                return { ok: r.ok, valor: r.valor, motivo: r.motivo };
            },
            clicar: (x, y) => {
                const nivel = this.#nivelClique(orcamento, prazoMs, Date.now());
                return this.#clicarHumanoNoIframe(x, y, perfil, nivel);
            },
            dormir: (ms) => this.#dormir(ms),
            palpite: permiteOpcionais ? planejarPalpiteHumano(perfil) : null,
            estadoMapa: () => this.#estadoMapaMiniMapa(),
            zoomMapa: (x, y, deltaY) => this.#zoomMapaMiniMapa(x, y, deltaY),
            arrastarMapa: (inicio, fim) => this.#arrastarMapaMiniMapa(inicio, fim),
            capturarMapa: (rect) => this.#capturarMapa(rect),
            restaurarMapa: (estado) => this.#restaurarMapaMiniMapa(estado),
            orcamento,
            prazoMs,
        };
    }
    #perfilHumanoAtual() {
        const bruto = this.#humanConfig?.perfil ?? "auto";
        const cfg = bruto === "move" || bruto === "nomove" || bruto === "nmpz" ? bruto : "auto";
        return resolverPerfilHumano(cfg, null, this.#sonda.estado.movimento);
    }
    #viewportAproximado() {
        const vp = this.#sonda.estado.ultimoSnapshot?.viewport ?? null;
        if (vp !== null && vp.width > 0 && vp.height > 0)
            return vp;
        return { width: 1280, height: 720 };
    }
    /**
     * Fallback de clique via DOM (pointer/mouse/click em `elementFromPoint`)
     * quando `Input.dispatchMouseEvent` falha (janela oculta/timeout). Loga
     * `rotulo` com `fallback:"dom"` e devolve ok com epochMs/releasedMs.
     */
    async #cliqueFallbackDom(x, y, rotulo, base) {
        const r = await this.#avaliar(montarExpressaoCliqueDom(x, y), true);
        const v = r.ok && r.valor !== null && typeof r.valor === "object" && !Array.isArray(r.valor)
            ? r.valor
            : null;
        const ok = v !== null && v.ok === true;
        const motivo = ok
            ? null
            : v !== null && typeof v.motivo === "string"
                ? v.motivo
                : r.motivo !== ""
                    ? r.motivo
                    : "fallback-dom falhou";
        const agora = Date.now();
        this.#log(rotulo, {
            ...base,
            ok,
            motivo,
            fallback: "dom",
            domTag: v?.tag ?? null,
            domTexto: v?.texto ?? null,
            domTratado: v?.tratado === true,
        });
        return ok
            ? { ok: true, epochMs: agora, releasedMs: Date.now(), fallback: "dom" }
            : { ok: false, motivo: motivo ?? "fallback-dom falhou" };
    }
    /**
     * Clique humanizado: trajetoria Bezier (8..25 passos com variacao de
     * velocidade, pausa e overshoot ocasional), press de 60..140 ms. Sob
     * pressa/emergencia (timer da rodada apertando) usa trajetoria enxuta e
     * press curto — nunca deixa de clicar. Actualiza `#mouseAtual` para a
     * proxima trajetoria partir de onde o cursor parou.
     */
    async #clicarHumanoNoIframe(x, y, perfil, nivel = "normal") {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return { ok: false, motivo: "sem sessao CDP" };
        if (!Number.isFinite(x) || !Number.isFinite(y))
            return { ok: false, motivo: "coordenadas invalidas" };
        if (!this.#mouseIniciado) {
            const vp = this.#viewportAproximado();
            this.#mouseAtual = { x: Math.max(20, vp.width * 0.35), y: Math.max(20, vp.height * 0.42) };
            this.#mouseIniciado = true;
        }
        const curta = sessao.slice(0, 8);
        const traj = nivel === "normal"
            ? trajetoriaBezier(this.#mouseAtual, { x, y }, perfil)
            : trajetoriaBezierRapida(this.#mouseAtual, { x, y }, nivel);
        const movedMs = Date.now();
        for (const pt of traj.pontos) {
            if (this.#encerrar)
                return { ok: false, motivo: "encerrando" };
            if (pt.esperaMs > 0)
                await this.#dormir(pt.esperaMs);
            const rm = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y, button: "left", clickCount: 0 }, sessao, 3000);
            this.#mouseAtual = { x: pt.x, y: pt.y };
            if (rm.error !== undefined) {
                const motivo = `mouseMoved: ${rm.error.message ?? "erro"}`;
                this.#mouseAtual = { x, y };
                return this.#cliqueFallbackDom(x, y, "human-clique", {
                    x, y, perfil, nivel, passos: traj.passos, pressMs: null, sessao: curta, motivoCdp: motivo,
                });
            }
        }
        const pressMs = nivel === "normal" ? sortearPressMs(perfil) : sortearPressUrgenciaMs(nivel);
        const pressedMs = Date.now();
        const r2 = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1, buttons: 1 }, sessao, 3000);
        if (r2.error !== undefined) {
            const motivo = `mousePressed: ${r2.error.message ?? "erro"}`;
            this.#mouseAtual = { x, y };
            return this.#cliqueFallbackDom(x, y, "human-clique", {
                x, y, perfil, nivel, passos: traj.passos, pressMs, sessao: curta, motivoCdp: motivo,
            });
        }
        await this.#dormir(pressMs);
        const r3 = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1, buttons: 0 }, sessao, 3000);
        const releasedMs = Date.now();
        const ok = r3.error === undefined;
        const motivo = ok ? null : `mouseReleased: ${r3.error?.message ?? "erro"}`;
        this.#mouseAtual = { x, y };
        if (!ok) {
            return this.#cliqueFallbackDom(x, y, "human-clique", {
                x, y, perfil, nivel, passos: traj.passos, duracaoMs: traj.duracaoMs, pressMs, overshoot: traj.overshoot, movedMs, pressedMs, releasedMs, sessao: curta, motivoCdp: motivo,
            });
        }
        this.#log("human-clique", {
            x,
            y,
            ok,
            motivo,
            perfil,
            nivel,
            passos: traj.passos,
            duracaoMs: traj.duracaoMs,
            pressMs,
            overshoot: traj.overshoot,
            movedMs,
            pressedMs,
            releasedMs,
            sessao: curta,
        });
        return { ok: true, epochMs: pressedMs, releasedMs };
    }
    /** Le as setas de deslocamento visiveis no Street View (path[role=button]). */
    async #escolherSetaPano() {
        if (this.#mapsDiretoAtivo()) {
            const valor = await this.#avaliarMapsCorpo(`var s=m.setasPano();if(!Array.isArray(s))return null;return s.slice(0,16);`);
            if (Array.isArray(valor)) {
                const diretas = interpretarSetasMaps(valor);
                if (diretas.length > 0) {
                    this.#logMapsDireto(true, "setas-pano");
                    return diretas[Math.floor(Math.random() * diretas.length)] ?? diretas[0] ?? null;
                }
            }
            else if (valor === null) {
                this.#logMapsDireto(false, "setas-pano", "sem api");
            }
        }
        const r = await this.#avaliar(montarExpressaoSetasPano(), true);
        if (!r.ok)
            return null;
        const setas = interpretarSetasPano(r.valor);
        if (setas.length === 0)
            return null;
        return setas[Math.floor(Math.random() * setas.length)] ?? setas[0] ?? null;
    }
    /** Area segura do pano (longe do HUD esquerdo, mini-mapa e GUESS). */
    #areaPano(vp) {
        return {
            xMin: Math.round(vp.width * 0.16),
            xMax: Math.round(vp.width * 0.65),
            yMin: Math.round(vp.height * 0.16),
            yMax: Math.round(vp.height * 0.78),
        };
    }
    #pontoPanoAleatorio(vp) {
        const a = this.#areaPano(vp);
        return {
            x: Math.round(a.xMin + Math.random() * (a.xMax - a.xMin)),
            y: Math.round(a.yMin + Math.random() * (a.yMax - a.yMin)),
        };
    }
    /** Move o cursor com trajetoria Bezier suave (sem clique). */
    async #moverPonteiroSuave(destino, sessao) {
        const cdp = this.#cdp;
        if (cdp === null)
            return { ok: false, motivo: "sem cdp" };
        if (!this.#mouseIniciado) {
            const vp = this.#viewportAproximado();
            this.#mouseAtual = { x: Math.max(20, vp.width * 0.35), y: Math.max(20, vp.height * 0.42) };
            this.#mouseIniciado = true;
        }
        const traj = trajetoriaBezier(this.#mouseAtual, destino, "move");
        for (const pt of traj.pontos) {
            if (this.#encerrar)
                return { ok: false, motivo: "encerrando" };
            if (pt.esperaMs > 0)
                await this.#dormir(pt.esperaMs);
            const r = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y, button: "none", buttons: 0, clickCount: 0 }, sessao, 3000);
            this.#mouseAtual = { x: pt.x, y: pt.y };
            if (r.error !== undefined)
                return { ok: false, motivo: `mouseMoved: ${r.error.message ?? "erro"}` };
        }
        this.#mouseAtual = { x: destino.x, y: destino.y };
        return { ok: true };
    }
    /**
     * Arrasta o pano com movimento fluido: press no inicio, trajetoria Bezier
     * com ease-in/out e micro-pausas, release garantido mesmo em falha (nunca
     * deixa o botao preso).
     */
    async #arrastarCamera(inicio, fim, sessao, curta, rotulo) {
        const cdp = this.#cdp;
        if (cdp === null)
            return { ok: false, motivo: "sem cdp" };
        if (this.#mapsDiretoAtivo()) {
            const dx = Math.round(fim.x - inicio.x);
            const dy = Math.round(fim.y - inicio.y);
            if (dx !== 0 || dy !== 0) {
                const valor = await this.#avaliarMapsCorpo(`var p=m.panorama();if(!p)return null;var r=p.rect;var w=r&&r.width>0?r.width:${this.#viewportAproximado().width};var z=typeof p.zoom==='number'?p.zoom:0;var hfov=Math.max(12,Math.min(175,90/Math.pow(2,z)));var deg=hfov/w;return m.girar(${-dx}*deg,${dy}*deg)===true;`);
                if (valor === true) {
                    const passos = Math.max(1, Math.min(40, Math.round(Math.hypot(dx, dy) / 45)));
                    const duracaoMs = Math.round(90 + passos * 18 + Math.random() * 40);
                    this.#logMapsDireto(true, "arrastar-camera");
                    await this.#dormir(Math.min(220, 50 + Math.round(duracaoMs / 4)));
                    return { ok: true, passos, duracaoMs };
                }
                this.#logMapsDireto(false, "arrastar-camera", "girar falhou");
            }
        }
        const pos = await this.#moverPonteiroSuave(inicio, sessao);
        if (!pos.ok)
            return { ok: false, motivo: pos.motivo ?? "mouseMoved" };
        await this.#dormir(Math.round(35 + Math.random() * 70));
        const press = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mousePressed", x: inicio.x, y: inicio.y, button: "left", buttons: 1, clickCount: 1 }, sessao, 3000);
        if (press.error !== undefined)
            return { ok: false, motivo: `mousePressed: ${press.error.message ?? "erro"}` };
        const soltar = async (x, y) => {
            try {
                const rel = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", buttons: 0, clickCount: 1 }, sessao, 3000);
                this.#mouseAtual = { x, y };
                return rel.error === undefined ? { ok: true } : { ok: false, motivo: `mouseReleased: ${rel.error.message ?? "erro"}` };
            }
            catch (erro) {
                return { ok: false, motivo: `mouseReleased: ${mensagem(erro)}` };
            }
        };
        const traj = trajetoriaBezier(inicio, fim, "move");
        let ultimo = inicio;
        for (const pt of traj.pontos) {
            if (this.#encerrar) {
                await soltar(ultimo.x, ultimo.y);
                return { ok: false, motivo: "encerrando" };
            }
            if (pt.esperaMs > 0)
                await this.#dormir(pt.esperaMs);
            const mv = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y, button: "left", buttons: 1, clickCount: 0 }, sessao, 3000);
            this.#mouseAtual = { x: pt.x, y: pt.y };
            ultimo = { x: pt.x, y: pt.y };
            if (mv.error !== undefined) {
                const motivo = `mouseMoved: ${mv.error.message ?? "erro"}`;
                this.#log("human-acao", { tipo: rotulo, fase: "arrasto", ok: false, motivo, sessao: curta });
                await soltar(ultimo.x, ultimo.y);
                return { ok: false, motivo };
            }
        }
        await this.#dormir(Math.round(18 + Math.random() * 45));
        const soltou = await soltar(fim.x, fim.y);
        if (!soltou.ok)
            return { ok: false, motivo: soltou.motivo };
        return { ok: true, passos: traj.passos, duracaoMs: traj.duracaoMs };
    }
    /** Zoom em passos pequenos de wheel (fluido). O retorno e chamado pelo executor. */
    async #zoomSuave(deltaZoom, x, y, sessao) {
        const cdp = this.#cdp;
        if (cdp === null)
            return { ok: false, motivo: "sem cdp" };
        if (this.#mapsDiretoAtivo() && Number.isFinite(deltaZoom) && deltaZoom !== 0) {
            const niveis = -Math.sign(deltaZoom) * Math.max(1, Math.min(4, Math.round(Math.abs(deltaZoom) / 120)));
            const valor = await this.#avaliarMapsCorpo(`return m.zoomPanorama(${niveis})===true;`);
            if (valor === true) {
                this.#logMapsDireto(true, "zoom-pano");
                await this.#dormir(Math.round(50 + Math.random() * 70));
                return { ok: true };
            }
            this.#logMapsDireto(false, "zoom-pano", "zoomPanorama falhou");
        }
        const rodar = async (total) => {
            const n = 3 + Math.floor(Math.random() * 4);
            const pesos = [];
            let soma = 0;
            for (let i = 0; i < n; i++) {
                const w = 0.7 + Math.random() * 0.6;
                pesos.push(w);
                soma += w;
            }
            let enviado = 0;
            for (let i = 0; i < n; i++) {
                if (this.#encerrar)
                    return { ok: false, motivo: "encerrando" };
                const delta = i === n - 1 ? total - enviado : Math.round((total * (pesos[i] ?? 1)) / soma);
                enviado += delta;
                const wx = Math.round(x + (Math.random() * 2 - 1) * 10);
                const wy = Math.round(y + (Math.random() * 2 - 1) * 8);
                const r = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseWheel", x: wx, y: wy, deltaX: 0, deltaY: delta }, sessao, 3000);
                this.#mouseAtual = { x: wx, y: wy };
                if (r.error !== undefined)
                    return { ok: false, motivo: `mouseWheel: ${r.error.message ?? "erro"}` };
                await this.#dormir(Math.round(45 + Math.random() * 85));
            }
            return { ok: true };
        };
        const pos = await this.#moverPonteiroSuave({ x, y }, sessao);
        if (!pos.ok)
            return { ok: false, motivo: pos.motivo ?? "mouseMoved" };
        await this.#dormir(Math.round(40 + Math.random() * 90));
        return rodar(deltaZoom);
    }
    /** Camera humanizada no inicio da rodada: olhar/360, zoom suave, andar de leve. */
    async #executarAcoesHumanas(perfil, prazoMs = null) {
        if (this.#humanConfig?.actions !== true)
            return;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (this.#cdp === null || sessao === null)
            return;
        const acoes = planejarAcoesPano(perfil);
        if (acoes.length === 0)
            return;
        const vp = this.#viewportAproximado();
        const area = this.#areaPano(vp);
        const cx = Math.round(vp.width / 2);
        const cy = Math.round(vp.height / 2);
        const curta = sessao.slice(0, 8);
        const limitarX = (v) => Math.max(area.xMin, Math.min(area.xMax, v));
        const limitarY = (v) => Math.max(area.yMin, Math.min(area.yMax, v));
        const inicioMs = Date.now();
        const resumo = [];
        const custoEstimadoMs = (acao) => {
            if (acao.tipo === "andar")
                return 700 + 1100 * Math.max(1, Math.min(2, Math.round(acao.passos ?? 1)));
            if (acao.tipo === "zoom")
                return acao.retorno === true ? 1900 : 1100;
            if (acao.tipo === "scan360")
                return 500 + 900 * Math.max(1, Math.min(4, Math.round(acao.giros ?? 3)));
            return 900;
        };
        let interrompida = null;
        let prazoFinalCamera = prazoMs;
        for (const acao of acoes) {
            if (this.#encerrar)
                return;
            prazoFinalCamera = this.#prazoEfetivoAgora(prazoMs, Date.now());
            if (!podeAcaoOpcional(prazoFinalCamera, Date.now(), custoEstimadoMs(acao), RESERVA_EXECUTOR_CAMERA_MS)) {
                interrompida = "sem-tempo";
                break;
            }
            try {
                if (acao.tipo === "andar") {
                    const totalPassos = Math.max(1, Math.min(2, Math.round(acao.passos ?? 1)));
                    for (let i = 0; i < totalPassos; i++) {
                        if (this.#encerrar)
                            break;
                        prazoFinalCamera = this.#prazoEfetivoAgora(prazoMs, Date.now());
                        if (!podeAcaoOpcional(prazoFinalCamera, Date.now(), 900, RESERVA_EXECUTOR_CAMERA_MS)) {
                            interrompida = "sem-tempo";
                            break;
                        }
                        let seta = await this.#escolherSetaPano();
                        if (seta === null) {
                            await this.#dormir(Math.round(320 + Math.random() * 280));
                            seta = await this.#escolherSetaPano();
                        }
                        if (seta !== null) {
                            const clique = await this.#clicarHumanoNoIframe(seta.x, seta.y, perfil, nivelPorPrazo(this.#prazoEfetivoAgora(prazoMs, Date.now()), Date.now()));
                            this.#log("human-acao", {
                                tipo: "andar",
                                passo: i + 1,
                                passos: totalPassos,
                                seta: seta.label,
                                x: seta.x,
                                y: seta.y,
                                ok: clique.ok,
                                motivo: clique.ok ? null : (clique.motivo ?? "erro"),
                                sessao: curta,
                            });
                            resumo.push(clique.ok ? `keyboard-walk(${i + 1}/${totalPassos})` : "andar-falha");
                            if (!clique.ok)
                                break;
                            // O proprio deslocamento gera location-health/panoId novo; nao
                            // deixa isso virar um segundo AUTO-PIN na mesma rodada.
                            this.#ignorarPanoAteMs = Date.now() + 7000;
                            await this.#dormir(Math.round(520 + Math.random() * 600));
                        }
                        else {
                            // Sem seta visivel (beco/DOM mudou): cai para um pan suave curto.
                            const inicio = this.#pontoPanoAleatorio(vp);
                            const fim = {
                                x: limitarX(inicio.x - Math.round(110 + Math.random() * 110)),
                                y: limitarY(inicio.y + Math.round((Math.random() * 2 - 1) * 50)),
                            };
                            const r = await this.#arrastarCamera(inicio, fim, sessao, curta, "andar-fallback");
                            this.#log("human-acao", {
                                tipo: "andar",
                                passo: i + 1,
                                passos: totalPassos,
                                ok: false,
                                motivo: "sem seta visivel; fallback pan suave",
                                fallbackOk: r.ok,
                                passosMouse: r.passos ?? 0,
                                sessao: curta,
                            });
                            resumo.push("andar-fallback");
                            if (!r.ok)
                                break;
                        }
                    }
                }
                else if (acao.tipo === "zoom") {
                    const zx = Math.round(cx + (Math.random() * 2 - 1) * Math.min(140, vp.width * 0.08));
                    const zy = Math.round(cy + (Math.random() * 2 - 1) * Math.min(90, vp.height * 0.09));
                    const ida = await this.#zoomSuave(acao.deltaZoom, zx, zy, sessao);
                    let ok = ida.ok;
                    let motivo = ida.motivo ?? null;
                    if (ok && acao.retorno === true) {
                        await this.#dormir(Math.round(300 + Math.random() * 550));
                        const volta = await this.#zoomSuave(-acao.deltaZoom, zx, zy, sessao);
                        ok = volta.ok;
                        motivo = volta.motivo ?? null;
                    }
                    this.#log("human-acao", {
                        tipo: acao.tipo,
                        deltaZoom: acao.deltaZoom,
                        retorno: acao.retorno === true,
                        x: zx,
                        y: zy,
                        ok,
                        motivo,
                        sessao: curta,
                    });
                    resumo.push(acao.retorno === true ? "zoom-ida-volta" : "zoom");
                }
                else if (acao.tipo === "scan360") {
                    const giros = Math.max(1, Math.min(4, Math.round(acao.giros ?? 3)));
                    let girosOk = 0;
                    let motivo = null;
                    const inicioX = Math.round(vp.width * 0.68);
                    const fimX = Math.round(vp.width * 0.26);
                    for (let i = 0; i < giros; i++) {
                        if (this.#encerrar)
                            break;
                        prazoFinalCamera = this.#prazoEfetivoAgora(prazoMs, Date.now());
                        if (!podeAcaoOpcional(prazoFinalCamera, Date.now(), 900, RESERVA_EXECUTOR_CAMERA_MS)) {
                            interrompida = "sem-tempo";
                            break;
                        }
                        const y = Math.round(area.yMin + (0.35 + Math.random() * 0.3) * (area.yMax - area.yMin));
                        const inicio = { x: inicioX + Math.round((Math.random() * 2 - 1) * 24), y };
                        const fim = {
                            x: fimX + Math.round((Math.random() * 2 - 1) * 24),
                            y: limitarY(y + Math.round((Math.random() * 2 - 1) * 32)),
                        };
                        const r = await this.#arrastarCamera(inicio, fim, sessao, curta, "scan360");
                        if (r.ok)
                            girosOk++;
                        else
                            motivo = r.motivo ?? "erro";
                        this.#log("human-acao", {
                            tipo: "scan360",
                            giro: i + 1,
                            giros,
                            passos: r.passos ?? 0,
                            duracaoMs: r.duracaoMs ?? 0,
                            ok: r.ok,
                            motivo: r.motivo ?? null,
                            sessao: curta,
                        });
                        if (!r.ok)
                            break;
                        await this.#dormir(Math.round(120 + Math.random() * 220));
                    }
                    resumo.push(girosOk === giros ? "scan360" : `scan360-${girosOk}/${giros}`);
                    if (motivo !== null && girosOk === 0) {
                        this.#log("human-camera-falha", { tipo: "scan360", motivo });
                    }
                }
                else {
                    const inicio = this.#pontoPanoAleatorio(vp);
                    const fim = {
                        x: limitarX(inicio.x + acao.dx),
                        y: limitarY(inicio.y + acao.dy),
                    };
                    const r = await this.#arrastarCamera(inicio, fim, sessao, curta, acao.tipo);
                    this.#log("human-acao", {
                        tipo: acao.tipo,
                        dx: fim.x - inicio.x,
                        dy: fim.y - inicio.y,
                        passos: r.passos ?? 0,
                        duracaoMs: r.duracaoMs ?? 0,
                        ok: r.ok,
                        motivo: r.motivo ?? null,
                        sessao: curta,
                    });
                    resumo.push(r.ok ? (acao.variacao ?? acao.tipo) : `${acao.tipo}-falha`);
                }
                if (acao.pausaMs !== undefined && acao.pausaMs > 0) {
                    prazoFinalCamera = this.#prazoEfetivoAgora(prazoMs, Date.now());
                    const pausa = limitarPausaPrazo(acao.pausaMs, prazoFinalCamera, Date.now(), 0);
                    if (pausa > 0)
                        await this.#dormir(pausa);
                }
            }
            catch (erro) {
                this.#log("human-acao", { tipo: acao.tipo, ok: false, motivo: mensagem(erro) });
            }
        }
        this.#log("human-camera", {
            perfil,
            acoes: acoes.map((a) => a.tipo),
            executadas: resumo,
            interrompida,
            prazoMs: prazoFinalCamera,
            duracaoMs: Date.now() - inicioMs,
            sessao: curta,
        });
    }
    async #entregarGameStateNoCore(payload) {
        try {
            await this.#avaliar(montarExpressaoEntregarGameState(payload), true);
        }
        catch {
            /* game state e enriquecimento; nunca derruba o host */
        }
    }
    /** Espelha o resumo do Autoplay do host no Core (cabeçalho e "Copiar diagnóstico"). */
    async #entregarAutoplayNoCore() {
        try {
            await this.#avaliar(montarExpressaoEntregarAutoplay(resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig)), true);
        }
        catch {
            /* resumo e enriquecimento; nunca derruba o host */
        }
    }
    /** Entrega um evento HUD transitorio ao Core (feedback curto de acoes, Fase 4). */
    async #entregarEventoHudNoCore(entrada) {
        try {
            await this.#avaliar(montarExpressaoEntregarEventoHud(entrada), true);
        }
        catch {
            /* evento HUD e transitorio; nunca derruba o host */
        }
    }
    /** Clique real (mouse) via `Input.dispatchMouseEvent` na sessão do iframe. */
    async #clicarNoIframe(x, y) {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return { ok: false, motivo: "sem sessao CDP" };
        if (!Number.isFinite(x) || !Number.isFinite(y))
            return { ok: false, motivo: "coordenadas invalidas" };
        const curta = sessao.slice(0, 8);
        const movedMs = Date.now();
        const r1 = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", clickCount: 0 }, sessao, 3000);
        if (r1.error !== undefined) {
            const motivo = `mouseMoved: ${r1.error.message ?? "erro"}`;
            return this.#cliqueFallbackDom(x, y, "auto-clique", {
                x, y, movedMs, pressedMs: null, releasedMs: null, sessao: curta, motivoCdp: motivo,
            });
        }
        const pressedMs = Date.now();
        const r2 = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1, buttons: 1 }, sessao, 3000);
        if (r2.error !== undefined) {
            const motivo = `mousePressed: ${r2.error.message ?? "erro"}`;
            return this.#cliqueFallbackDom(x, y, "auto-clique", {
                x, y, movedMs, pressedMs, releasedMs: null, sessao: curta, motivoCdp: motivo,
            });
        }
        await this.#dormir(CLIQUE_PRESS_MS);
        const r3 = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1, buttons: 0 }, sessao, 3000);
        const releasedMs = Date.now();
        const ok = r3.error === undefined;
        const motivo = ok ? null : `mouseReleased: ${r3.error?.message ?? "erro"}`;
        if (!ok) {
            return this.#cliqueFallbackDom(x, y, "auto-clique", {
                x, y, movedMs, pressedMs, releasedMs, sessao: curta, motivoCdp: motivo,
            });
        }
        this.#log("auto-clique", { x, y, ok, motivo, movedMs, pressedMs, releasedMs, sessao: curta });
        return { ok: true, epochMs: pressedMs, releasedMs };
    }
    /** Pré-posiciona o mouse (mouseMoved) durante o preparo, antes do timer. */
    async #moverMouseNoIframe(x, y) {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return { ok: false, motivo: "sem sessao CDP" };
        try {
            const r = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseMoved", x, y, button: "left", clickCount: 0 }, sessao, 3000);
            return r.error === undefined ? { ok: true, motivo: null } : { ok: false, motivo: r.error.message ?? "erro" };
        }
        catch (erro) {
            return { ok: false, motivo: mensagem(erro) };
        }
    }
    /**
     * Caminho rápido do AUTO-PIN: o mouse já foi pré-posicionado no alvo durante
     * o preparo; aqui só vão mousePressed -> pausa -> mouseReleased. `epochMs` é
     * capturado imediatamente antes de enviar o mousePressed (t_pin).
     */
    async #pressionarNoIframe(x, y) {
        const cdp = this.#cdp;
        const sessao = this.#sessaoCtx ?? this.#sessaoAtual()?.sessionId ?? null;
        if (cdp === null || sessao === null)
            return { ok: false, motivo: "sem sessao CDP" };
        if (!Number.isFinite(x) || !Number.isFinite(y))
            return { ok: false, motivo: "coordenadas invalidas" };
        const curta = sessao.slice(0, 8);
        const movedMs = Date.now();
        const pressedMs = Date.now();
        const r2 = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1, buttons: 1 }, sessao, 3000);
        if (r2.error !== undefined) {
            const motivo = `mousePressed: ${r2.error.message ?? "erro"}`;
            return this.#cliqueFallbackDom(x, y, "auto-clique", {
                x, y, movedMs, pressedMs, releasedMs: null, sessao: curta, rapido: true, motivoCdp: motivo,
            });
        }
        await this.#dormir(CLIQUE_PRESS_MS);
        const r3 = await cdp.enviarBruto("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1, buttons: 0 }, sessao, 3000);
        const releasedMs = Date.now();
        const ok = r3.error === undefined;
        const motivo = ok ? null : `mouseReleased: ${r3.error?.message ?? "erro"}`;
        if (!ok) {
            return this.#cliqueFallbackDom(x, y, "auto-clique", {
                x, y, movedMs, pressedMs, releasedMs, sessao: curta, rapido: true, motivoCdp: motivo,
            });
        }
        this.#log("auto-clique", { x, y, ok, motivo, movedMs, pressedMs, releasedMs, sessao: curta, rapido: true });
        return { ok: true, epochMs: pressedMs, releasedMs };
    }
    /**
     * Pergunta ao Core se a próxima entrega de resposta vai agendar AUTO-PIN
     * para este pano (config/estado efetivos, sem alterar estado). Loga
     * `auto-preparo` quando armado ou pronto.
     */
    async #avaliarProntidaoAuto(panoId, coordsOk) {
        const vazio = { pronto: false, armado: false, motivo: null, modo: null, atrasoMaxMs: null };
        if (this.#seletores === null || this.#encerrar)
            return vazio;
        const r = await this.#avaliar(montarExpressaoProntidaoAuto(panoId, coordsOk), true);
        if (!r.ok || r.valor === null || typeof r.valor !== "object")
            return vazio;
        const o = r.valor;
        const info = {
            pronto: o.pronto === true,
            armado: o.armado === true,
            motivo: typeof o.motivo === "string" ? o.motivo : null,
            modo: typeof o.modo === "string" ? o.modo : null,
            atrasoMaxMs: typeof o.atrasoMaxMs === "number" && Number.isFinite(o.atrasoMaxMs) ? o.atrasoMaxMs : null,
        };
        if (info.armado || info.pronto) {
            this.#log("auto-preparo", {
                panoId,
                armado: info.armado,
                pronto: info.pronto,
                motivo: info.motivo,
                modo: info.modo,
                atrasoMaxMs: info.atrasoMaxMs,
            });
        }
        return info;
    }
    /**
     * Entrega a resposta (lat/lng) ao Core. Se o Core não vai agendar AUTO-PIN
     * para este pano, entrega na hora (caminho de sempre). Se vai (`pronto`),
     * NÃO entrega ainda: espera a rodada ao vivo (mini-mapa + GUESS), pré-expande
     * o mini-mapa e só então entrega a resposta — o timer `delay + U[0, jitter]`
     * do Core só começa com a UI pronta e o pixel alvo já pré-calculado.
     */
    async #entregarRespostaComAuto(panoId, resposta) {
        const payload = this.#montarRespostaPayload(panoId, resposta);
        const info = await this.#avaliarProntidaoAuto(panoId, resposta.ok);
        if (!info.pronto || !resposta.ok || resposta.lat === null || resposta.lng === null || this.#encerrar) {
            const r = await this.#avaliar(montarExpressaoEntregarResposta(payload));
            const entregue = r.ok && r.valor !== null && r.valor !== undefined;
            return { r, entregue, autoPronto: false, tReadyMs: null, info };
        }
        const alvo = { lat: resposta.lat, lng: resposta.lng };
        const prep = await this.#prepararRodadaAuto(panoId, alvo);
        if (this.#encerrar) {
            return { r: { ok: false, motivo: "encerrando" }, entregue: false, autoPronto: false, tReadyMs: null, info };
        }
        // Entrega a resposta e captura o epoch (relógio da página) logo depois de
        // `agendarAuto` registrar o setTimeout: é o t_ready do timer delay+U.
        const rd = await this.#avaliar(montarExpressaoEntregarRespostaArmada(payload));
        const valor = rd.ok && rd.valor !== null && typeof rd.valor === "object"
            ? rd.valor
            : null;
        const entregue = valor !== null && valor.entregue === true;
        const tReadyMs = valor !== null && typeof valor.tReadyMs === "number" && Number.isFinite(valor.tReadyMs) ? valor.tReadyMs : null;
        if (!entregue || !prep.ok)
            this.#autoProntos.delete(panoId);
        if (prep.ok && entregue) {
            this.#log("rodada-pronta", {
                panoId,
                tReadyMs,
                gateMs: prep.gateMs,
                hostGateMs: prep.hostGateMs,
                hostMs: Date.now(),
                msGate: prep.msGate,
                msPrep: prep.msPrep,
                msGateAteArmado: tReadyMs !== null && prep.gateMs !== null ? tReadyMs - prep.gateMs : null,
                sondagens: prep.sondagens,
                alvo,
                pixel: prep.pixel,
                cursor: prep.cursor,
                rectExpandido: prep.rectExpandido,
                expansao: prep.expansao
                    ? {
                        ok: prep.expansao.ok,
                        motivo: prep.expansao.motivo,
                        jaExpandido: prep.expansao.jaExpandido,
                        expandiu: prep.expansao.expandiu,
                        clique: prep.expansao.clique,
                        rectExpandido: prep.expansao.rectExpandido,
                        sondagens: prep.expansao.sondagens,
                    }
                    : null,
            });
        }
        return {
            r: { ok: rd.ok, valor: rd.valor, motivo: rd.motivo },
            entregue,
            autoPronto: prep.ok && entregue,
            tReadyMs,
            info,
        };
    }
    /**
     * Gate de rodada ao vivo + pré-expansão do mini-mapa. Só aceita a rodada
     * quando o DOM tem mini-mapa (colapsado ou expandido) E o botão GUESS
     * visível, com Core vivo e `auto.pin` ligado. Colapsado: clica no centro
     * (expande + pino interino) e espera expandir/assentar. Expandido: espera
     * curto por reset (mapa da rodada anterior) e aceita se persistir. Em
     * sucesso guarda pixel/cursor do alvo em `#autoProntos`.
     */
    async #prepararRodadaAuto(panoId, alvo) {
        const seletores = this.#seletores;
        const deps = this.#depsAutoPin();
        const inicio = Date.now();
        const prazo = inicio + AUTO_READY_PRAZO_MS;
        let sondagens = 0;
        let gateMs = null;
        let hostGateMs = null;
        let viuExpandidoEm = 0;
        let ultimoExpandido = null;
        let ultimoMotivo = "timeout aguardando rodada ao vivo";
        const falhar = (motivo, comAutoExpandir) => {
            this.#autoProntos.delete(panoId);
            const ms = Date.now() - inicio;
            if (comAutoExpandir) {
                this.#log("auto-expandir-falha", {
                    panoId,
                    motivo,
                    rectExpandido: ultimoExpandido,
                    sondagens,
                    ms,
                });
            }
            this.#log("rodada-pronta-falha", {
                panoId,
                motivo,
                gateMs,
                hostGateMs,
                msGate: hostGateMs !== null ? hostGateMs - inicio : null,
                sondagens,
                ms,
                rectExpandido: ultimoExpandido,
            });
            return {
                ok: false,
                motivo,
                gateMs,
                hostGateMs,
                msGate: hostGateMs !== null ? hostGateMs - inicio : null,
                msPrep: 0,
                sondagens,
                expansao: null,
                rectExpandido: ultimoExpandido,
                pixel: null,
                cursor: null,
            };
        };
        if (seletores === null)
            return falhar("sem seletores", false);
        this.#log("auto-expandir", { panoId, fase: "gate", orcamentoMs: AUTO_READY_PRAZO_MS, modo: "rodada-pronta" });
        while (!this.#encerrar) {
            const s = await sondarMiniMapaDom(seletores, deps);
            sondagens++;
            if (!s.ok) {
                ultimoMotivo = s.motivo !== "" ? s.motivo : "sonda falhou";
            }
            else if (s.morto) {
                return falhar("core morto", true);
            }
            else if (!s.autoPin) {
                return falhar("auto.pin desligado", true);
            }
            else if (s.mini !== null && (s.tipo === "colapsado" || (s.tipo === "expandido" && s.guess.presente))) {
                // Colapsado: clicar no centro expande e cria o pino interino; em modos
                // como o desafio diario o botao GUESS so aparece depois desse clique,
                // entao o gate nao pode exigir GUESS visivel antes de expandir.
                const hostAmostraMs = Date.now();
                if (gateMs === null) {
                    gateMs = s.agoraMs;
                    hostGateMs = hostAmostraMs;
                }
                if (s.tipo === "colapsado" && s.mini !== null) {
                    const cx = s.mini.x + s.mini.width / 2;
                    const cy = s.mini.y + s.mini.height / 2;
                    this.#log("auto-expandir", {
                        panoId,
                        fase: "clique",
                        rectAntes: s.mini,
                        centro: { x: cx, y: cy },
                        sondagens,
                        ms: hostAmostraMs - inicio,
                        msGate: hostGateMs !== null ? hostGateMs - inicio : null,
                    });
                    const r = await expandirMiniMapaDom(seletores, deps);
                    sondagens += r.sondagens;
                    if (r.ok && r.rectExpandido !== null && r.expandiu) {
                        // Assenta o renderer (tiles/render do mapa) antes de armar o timer.
                        await this.#dormir(AUTO_SETTLE_POS_EXPANSAO_MS);
                        if (this.#encerrar)
                            return falhar("encerrando", true);
                    }
                    const out = await this.#registrarPreparoAuto(panoId, alvo, r, gateMs, hostGateMs, inicio, sondagens);
                    if (out.ok && out.pixel !== null) {
                        const mov = await this.#moverMouseNoIframe(out.pixel.x, out.pixel.y);
                        const pronto = this.#autoProntos.get(panoId);
                        if (pronto)
                            pronto.mousePre = mov.ok;
                        this.#log("auto-mapa-pronto", {
                            panoId,
                            jaExpandido: r.jaExpandido,
                            expandiu: r.expandiu,
                            cliqueExpandir: r.clique,
                            rectAntes: r.rectAntes,
                            rectExpandido: r.rectExpandido,
                            pixel: out.pixel,
                            cursor: out.cursor,
                            fonte: out.fonte ?? "dom",
                            mousePre: mov.ok,
                            sondagens,
                            ms: Date.now() - inicio,
                        });
                    }
                    else {
                        this.#log("auto-expandir-falha", {
                            panoId,
                            motivo: out.motivo,
                            cliqueExpandir: r.clique,
                            rectAntes: r.rectAntes,
                            rectExpandido: r.rectExpandido,
                            sondagens,
                            ms: Date.now() - inicio,
                        });
                        this.#log("rodada-pronta-falha", {
                            panoId,
                            motivo: out.motivo,
                            gateMs,
                            hostGateMs,
                            sondagens,
                            ms: Date.now() - inicio,
                            rectExpandido: r.rectExpandido,
                        });
                    }
                    return out;
                }
                // expandido + GUESS: espera curto por reset (mapa ainda expandido da
                // rodada anterior); se continuar expandido, aceita como já expandido.
                ultimoExpandido = s.mini;
                if (viuExpandidoEm === 0)
                    viuExpandidoEm = hostAmostraMs;
                if (hostAmostraMs - viuExpandidoEm >= ESPERA_RESET_MINI_MS) {
                    const r = {
                        ok: true,
                        motivo: "mini-mapa ja expandido",
                        jaExpandido: true,
                        expandiu: false,
                        clique: null,
                        rectExpandido: s.mini,
                        rectAntes: s.mini,
                        sondagens: 0,
                    };
                    await this.#dormir(AUTO_SETTLE_POS_EXPANSAO_MS);
                    if (this.#encerrar)
                        return falhar("encerrando", true);
                    const out = await this.#registrarPreparoAuto(panoId, alvo, r, gateMs, hostGateMs, inicio, sondagens);
                    if (out.ok && out.pixel !== null) {
                        const mov = await this.#moverMouseNoIframe(out.pixel.x, out.pixel.y);
                        const pronto = this.#autoProntos.get(panoId);
                        if (pronto)
                            pronto.mousePre = mov.ok;
                        this.#log("auto-mapa-pronto", {
                            panoId,
                            jaExpandido: true,
                            expandiu: false,
                            cliqueExpandir: null,
                            rectAntes: s.mini,
                            rectExpandido: s.mini,
                            pixel: out.pixel,
                            cursor: out.cursor,
                            fonte: out.fonte ?? "dom",
                            mousePre: mov.ok,
                            sondagens,
                            ms: Date.now() - inicio,
                            nota: "expandido antes do preparo",
                        });
                    }
                    else {
                        this.#log("auto-expandir-falha", {
                            panoId,
                            motivo: out.motivo,
                            rectExpandido: s.mini,
                            sondagens,
                            ms: Date.now() - inicio,
                        });
                        this.#log("rodada-pronta-falha", {
                            panoId,
                            motivo: out.motivo,
                            gateMs,
                            hostGateMs,
                            sondagens,
                            ms: Date.now() - inicio,
                            rectExpandido: s.mini,
                        });
                    }
                    return out;
                }
            }
            else if (s.tipo === "expandido" && s.mini !== null) {
                ultimoExpandido = s.mini;
                ultimoMotivo = "mini-mapa expandido sem GUESS visivel";
            }
            else if (s.tipo === "colapsado" && s.mini !== null) {
                ultimoMotivo = "mini-mapa colapsado sem GUESS visivel";
            }
            else if (s.candidatosMini > 0) {
                ultimoMotivo = `geometria desconhecida (${s.candidatosMini} canvas)`;
            }
            else {
                ultimoMotivo = "mini-mapa ausente";
            }
            if (Date.now() >= prazo)
                break;
            await this.#dormir(seletores.miniMapa.intervaloEsperaMs);
        }
        return falhar(this.#encerrar ? "encerrando" : ultimoMotivo, true);
    }
    /** Calcula pixel/cursor do alvo no retângulo expandido e registra o preparo. */
    async #registrarPreparoAuto(panoId, alvo, r, gateMs, hostGateMs, inicio, sondagens) {
        const base = {
            gateMs,
            hostGateMs,
            msGate: hostGateMs !== null ? hostGateMs - inicio : null,
            msPrep: Date.now() - (hostGateMs ?? inicio),
            sondagens,
            expansao: r,
        };
        if (!r.ok || r.rectExpandido === null || this.#seletores === null) {
            this.#autoProntos.delete(panoId);
            return {
                ...base,
                ok: false,
                motivo: r.ok ? "mini-mapa sem retangulo expandido" : r.motivo,
                rectExpandido: r.rectExpandido,
                pixel: null,
                cursor: null,
            };
        }
        const rectExpandido = r.rectExpandido;
        let pixel = null;
        let cursor = null;
        let fonte = "dom";
        // Modo direto opt-in: projeta/alvo pelo `__GG_MAPS__` (instancia real do
        // google.maps). So ativa com API valida; qualquer falha cai no DOM abaixo.
        if (this.#mapsDiretoAtivo()) {
            const rectJson = JSON.stringify(rectExpandido);
            const valorProj = await this.#avaliarMapsCorpo(`var p=m.projetar(${alvo.lat},${alvo.lng},${rectJson});if(!p)return null;return {x:p.x,y:p.y,clampado:p.clampado,fonte:p.fonte};`);
            const proj = interpretarProjecaoMaps(valorProj);
            if (proj === null) {
                this.#logMapsDireto(false, "projecao", valorProj === null ? "sem api" : "projecao invalida");
            }
            else {
                const efetivo = pixelCliqueEfetivo(proj.x, proj.y);
                const valorGeo = await this.#avaliarMapsCorpo(`var g=m.geoDePixel(${efetivo.x},${efetivo.y},${rectJson});if(!g)return null;return {lat:g.lat,lng:g.lng};`);
                const cursorMaps = interpretarGeoMaps(valorGeo);
                if (cursorMaps !== null) {
                    pixel = { x: efetivo.x, y: efetivo.y, clampado: proj.clampado };
                    cursor = cursorMaps;
                    fonte = "maps";
                    this.#logMapsDireto(true, "projecao");
                }
                else {
                    this.#logMapsDireto(false, "projecao", "geoDePixel falhou");
                }
            }
        }
        if (pixel === null || cursor === null) {
            const calibracao = this.#seletores.calibracao;
            const estadoCalibracao = estadoMapaCalibracao(calibracao, rectExpandido);
            const estadoVivo = await this.#estadoMapaMiniMapa();
            const usaTransformado = estadoCalibracao !== null && estadoVivo !== null;
            const bruto = usaTransformado
                ? geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, calibracao, rectExpandido, estadoVivo, estadoCalibracao)
                : geoParaPixelMiniMapa(alvo.lat, alvo.lng, calibracao, rectExpandido);
            // O Chromium entrega eventos de mouse com coordenada inteira (trunca a
            // fracao); usamos o mesmo pixel arredondado que o clique final vai usar.
            const efetivo = bruto !== null ? pixelCliqueEfetivo(bruto.x, bruto.y) : null;
            pixel =
                bruto !== null && efetivo !== null
                    ? {
                        x: efetivo.x,
                        y: efetivo.y,
                        clampado: bruto.clampado,
                    }
                    : null;
            cursor =
                pixel !== null
                    ? usaTransformado
                        ? pixelParaGeoMiniMapaTransformado(pixel.x, pixel.y, calibracao, rectExpandido, estadoVivo, estadoCalibracao)
                        : pixelParaGeoMiniMapa(pixel.x, pixel.y, calibracao, rectExpandido)
                    : null;
        }
        if (pixel === null || cursor === null) {
            this.#autoProntos.delete(panoId);
            return {
                ...base,
                ok: false,
                motivo: "projecao geografica invalida",
                rectExpandido: r.rectExpandido,
                pixel: null,
                cursor: null,
            };
        }
        const pronto = {
            panoId,
            alvo: { lat: alvo.lat, lng: alvo.lng },
            gateMs,
            hostGateMs,
            preparadoMs: Date.now(),
            expansao: r,
            rectExpandido: r.rectExpandido,
            pixel,
            cursor,
            mousePre: false,
        };
        this.#autoProntos.set(panoId, pronto);
        if (this.#autoProntos.size > 16) {
            for (const chave of this.#autoProntos.keys()) {
                if (this.#autoProntos.size <= 8)
                    break;
                if (chave !== panoId)
                    this.#autoProntos.delete(chave);
            }
        }
        return { ...base, ok: true, motivo: r.motivo, rectExpandido, pixel, cursor, fonte };
    }
    async #executarAutoPin(pinoBruto) {
        const recebidoMs = Date.now();
        const dados = pinoBruto !== null && typeof pinoBruto === "object" && !Array.isArray(pinoBruto)
            ? pinoBruto
            : { valor: pinoBruto };
        this.#autoPins++;
        const pino = validarPinoAuto(pinoBruto);
        const panoId = pino?.panoId ?? (typeof dados.panoId === "string" ? dados.panoId : null);
        const seletores = this.#seletores;
        const prep = panoId !== null ? this.#autoProntos.get(panoId) ?? null : null;
        let exec = null;
        let falha = null;
        if (this.#encerrar)
            return;
        if (seletores === null) {
            falha = "sem seletores";
        }
        else if (pino === null) {
            falha = "pino invalido";
        }
        else {
            const alvo = { lat: pino.lat, lng: pino.lng };
            const usaRapido = !this.#humanAtivo &&
                prep !== null &&
                pino.submit !== true &&
                prep.alvo.lat === alvo.lat &&
                prep.alvo.lng === alvo.lng;
            if (usaRapido && prep !== null) {
                // Caminho rápido (submit=false): mini-mapa já expandido, mouse
                // pré-posicionado e pixel/cursor pré-calculados no gate de
                // rodada-pronta. Entre o disparo do timer no Core e o mousePressed só
                // há bindingCalled -> mousePressed (sem mouseMoved nem evaluate).
                let clique = null;
                let motivoFalha = null;
                try {
                    const c = prep.mousePre
                        ? await this.#pressionarNoIframe(prep.pixel.x, prep.pixel.y)
                        : await this.#clicarNoIframe(prep.pixel.x, prep.pixel.y);
                    if (c.ok && typeof c.epochMs === "number" && Number.isFinite(c.epochMs)) {
                        clique = {
                            x: prep.pixel.x,
                            y: prep.pixel.y,
                            epochMs: c.epochMs,
                            ...(typeof c.releasedMs === "number" && Number.isFinite(c.releasedMs) ? { releasedMs: c.releasedMs } : {}),
                        };
                    }
                    else {
                        motivoFalha = c.ok ? "clique sem epochMs" : `clique no alvo falhou: ${c.motivo ?? "erro"}`;
                    }
                }
                catch (erro) {
                    motivoFalha = `clique no alvo lancou: ${mensagem(erro)}`;
                }
                exec = {
                    executado: clique !== null,
                    motivo: clique !== null ? "pino posicionado (submit=false)" : (motivoFalha ?? "clique falhou"),
                    pino,
                    alvo: { ...prep.alvo },
                    cursor: prep.cursor,
                    pixel: prep.pixel,
                    rectExpandido: prep.rectExpandido,
                    expansao: prep.expansao,
                    clique,
                    intermediarios: [],
                    gestosMapa: [],
                    cliquesMapa: [],
                    mascaraAgua: null,
                    submitSolicitado: false,
                    guess: { clicado: false, motivo: "submit desligado", clique: null, rect: null },
                    passos: clique !== null ? ["pre-expandido", "alvo"] : ["pre-expandido"],
                };
            }
            else if (this.#humanAtivo) {
                // Modo de operacao humanizado: sem o gate de timing do driver (400-520 ms).
                // O Core ja aplicou atraso humano (1.5-6 s) e offset espacial antes de
                // chamar __ggAutoPin; aqui vao acoes de pano + trajetoria Bezier + press 60-140 ms.
                try {
                    const perfil = this.#perfilHumanoAtual();
                    const inicioPinMs = Date.now();
                    const restanteInicial = await this.#lerTimerRodadaAgora(inicioPinMs);
                    const orcamentoInicial = this.#orcamentoTempoAgora(restanteInicial, Date.now());
                    if (orcamentoInicial.nivel !== "normal") {
                        this.#log("human-pressa", {
                            panoId,
                            perfil,
                            fase: "pre-camera",
                            nivel: orcamentoInicial.nivel,
                            restanteS: orcamentoInicial.restanteS,
                            prazoMs: orcamentoInicial.prazoMs,
                            permiteCamera: orcamentoInicial.permiteCamera,
                            permiteGestos: orcamentoInicial.permiteGestos,
                            permiteIntermediarios: orcamentoInicial.permiteIntermediarios,
                            pausaMaxMs: orcamentoInicial.pausaMaxMs,
                            motivo: orcamentoInicial.motivo,
                            recebidoMs,
                            msAtePin: inicioPinMs - recebidoMs,
                        });
                    }
                    if (orcamentoInicial.permiteCamera) {
                        await this.#executarAcoesHumanas(perfil, orcamentoInicial.prazoMs);
                    }
                    if (this.#encerrar) {
                        falha = "encerrando";
                    }
                    else {
                        const antesExecMs = Date.now();
                        const restanteExec = await this.#lerTimerRodadaAgora(antesExecMs);
                        const orcamentoExec = this.#orcamentoTempoAgora(restanteExec, Date.now());
                        if (orcamentoExec.nivel !== "normal" && orcamentoExec.nivel !== orcamentoInicial.nivel) {
                            this.#log("human-pressa", {
                                panoId,
                                perfil,
                                fase: "pre-executor",
                                nivel: orcamentoExec.nivel,
                                restanteS: orcamentoExec.restanteS,
                                prazoMs: orcamentoExec.prazoMs,
                                permiteCamera: orcamentoExec.permiteCamera,
                                permiteGestos: orcamentoExec.permiteGestos,
                                permiteIntermediarios: orcamentoExec.permiteIntermediarios,
                                pausaMaxMs: orcamentoExec.pausaMaxMs,
                                motivo: orcamentoExec.motivo,
                                recebidoMs,
                                msAtePin: antesExecMs - recebidoMs,
                            });
                        }
                        exec = await executarAutoPinNoDom(pinoBruto, seletores, this.#depsAutoPinHumano(perfil, orcamentoExec));
                        this.#ultimaUrgenciaRodada = orcamentoExec.nivel;
                        this.#log("humanizer", {
                            panoId,
                            perfil,
                            alvo,
                            submit: pino.submit,
                            acoes: true,
                            nivel: orcamentoExec.nivel,
                            restanteS: orcamentoExec.restanteS,
                            executado: exec.executado,
                            motivo: exec.motivo,
                            passos: exec.passos,
                            intermediarios: exec.intermediarios.length,
                            gestosMapa: exec.gestosMapa.map((g) => (g.ok ? g.tipo : `${g.tipo}-falha`)),
                            mascaraAgua: exec.mascaraAgua?.disponivel === true,
                            cliquesMapa: exec.cliquesMapa.length,
                        });
                    }
                }
                catch (erro) {
                    falha = `executor humanizado lancou: ${mensagem(erro)}`;
                }
            }
            else if (pino.submit !== true && prep === null) {
                // Sem rodada-pronta/preparo não clica: o gate vale também como
                // condição de segurança (nunca posiciona pino fora da janela).
                falha = "rodada-pronta ausente (sem preparo AUTO)";
            }
            else {
                try {
                    exec = await executarAutoPinNoDom(pinoBruto, seletores, this.#depsAutoPin());
                }
                catch (erro) {
                    falha = `executor lancou: ${mensagem(erro)}`;
                }
            }
        }
        const fimMs = Date.now();
        if (exec !== null && exec.submitSolicitado && exec.guess.clicado) {
            // Nosso GUESS ja foi clicado: o proximo DuelPlayerGuessed e o nosso.
            this.#nossoPalpiteMs = Date.now();
        }
        // Logs depois do clique: nada de I/O síncrono entre o binding e o
        // mousePressed no caminho rápido.
        this.#log("auto-pin", { ...dados, epochMs: recebidoMs });
        if (exec !== null) {
            this.#registrarMapaCliques(exec.pino?.panoId ?? panoId, dados.rodada, exec.cliquesMapa);
        }
        if (falha !== null || exec === null) {
            const motivo = falha ?? "sem execucao";
            this.#log("auto-pin-falha", { panoId, motivo, recebidoMs });
            this.#log("auto-pin-execucao", {
                panoId,
                executado: false,
                motivo,
                alvo: pino ? { lat: pino.lat, lng: pino.lng } : null,
                cursor: null,
                pixel: null,
                rectExpandido: null,
                expansao: null,
                clique: null,
                intermediarios: [],
                gestosMapa: [],
                cliquesMapa: [],
                mascaraAgua: null,
                submitSolicitado: pino?.submit === true,
                guess: { clicado: false, motivo: "nao executado", clique: null, rect: null },
                passos: [],
                recebidoMs,
                fimMs,
            });
            return;
        }
        if (exec.clique !== null) {
            this.#log("auto-pin-clique", {
                panoId: exec.pino?.panoId ?? panoId,
                alvo: exec.alvo,
                cursor: exec.cursor,
                pixel: exec.pixel,
                rectExpandido: exec.rectExpandido,
                clique: exec.clique,
                recebidoMs,
                msRecebidoAteClique: exec.clique.epochMs - recebidoMs,
                msRecebidoAteRelease: typeof exec.clique.releasedMs === "number" ? exec.clique.releasedMs - recebidoMs : null,
            });
        }
        if (exec.executado && exec.clique !== null) {
            const alvoPano = exec.pino?.panoId ?? panoId;
            const resp = alvoPano !== null ? this.#respostas.get(alvoPano) : undefined;
            const pais = resp !== undefined && resp.ok ? resp.pais : null;
            const geoResp = resp !== undefined && resp.ok ? { lat: resp.lat, lng: resp.lng } : null;
            const palpiteGeo = exec.cursor !== null ? { lat: exec.cursor.lat, lng: exec.cursor.lng } : null;
            // Verdade = coordenada resolvida do pano; `exec.alvo`/cursor sao o palpite humanizado.
            const dist = geoResp !== null && palpiteGeo !== null
                ? distanciaHaversineM(geoResp.lat, geoResp.lng, palpiteGeo.lat, palpiteGeo.lng)
                : null;
            const agoraRodadaMs = Date.now();
            const urgencia = this.#ultimaUrgenciaRodada ??
                this.#orcamentoTempoAgora(this.#restanteTimerCache(agoraRodadaMs), agoraRodadaMs).nivel;
            this.#ultimaUrgenciaRodada = urgencia;
            const metaPano = alvoPano !== null ? this.#metas.get(alvoPano) : undefined;
            const rodadaNum = typeof dados.rodada === "number" && Number.isFinite(dados.rodada)
                ? dados.rodada
                : metaPano?.rodada ?? this.#ultimaRodadaNumero;
            if (typeof rodadaNum === "number")
                this.#ultimaRodadaNumero = rodadaNum;
            this.#rodadasTelemetriaPartida.push(montarRegistroTelemetria({
                agoraMs: agoraRodadaMs,
                rodada: rodadaNum ?? null,
                panoId: alvoPano,
                pais,
                modo: metaPano?.modo ?? null,
                lat: geoResp?.lat ?? null,
                lng: geoResp?.lng ?? null,
                palpite: palpiteGeo,
                distanciaM: dist,
                urgencia,
                duracaoPalpiteMs: this.#inicioRodadaMs !== null ? Math.max(0, agoraRodadaMs - this.#inicioRodadaMs) : null,
                oponentePalpitouMs: this.#oponentePalpitouMs !== null && this.#inicioRodadaMs !== null
                    ? Math.max(0, this.#oponentePalpitouMs - this.#inicioRodadaMs)
                    : null,
                emojiReacoes: this.#emojisEnviadosRodada,
                oponenteEmotes: this.#emotesOponenteRodada,
                resultado: null,
            }));
            if (this.#rodadasTelemetriaPartida.length > 12)
                this.#rodadasTelemetriaPartida.shift();
        }
        if (exec.executado && exec.cursor !== null && exec.clique !== null) {
            const palpite = { lat: exec.cursor.lat, lng: exec.cursor.lng, auto: true };
            const alvoPano = exec.pino?.panoId ?? panoId;
            const pr = await this.#avaliar(montarExpressaoEntregarPalpite(palpite, alvoPano));
            const entregue = pr.ok && pr.valor !== null && pr.valor !== undefined;
            this.#log("auto-palpite", {
                panoId: alvoPano,
                palpite,
                entregue,
                motivo: entregue ? null : pr.motivo,
            });
        }
        if (exec.submitSolicitado) {
            this.#log("auto-guess", {
                panoId: exec.pino?.panoId ?? panoId,
                clicado: exec.guess.clicado,
                motivo: exec.guess.motivo,
                clique: exec.guess.clique,
                rect: exec.guess.rect,
            });
        }
        this.#log("auto-pin-execucao", {
            panoId,
            executado: exec.executado,
            motivo: exec.motivo,
            alvo: exec.alvo,
            cursor: exec.cursor,
            pixel: exec.pixel,
            rectExpandido: exec.rectExpandido,
            expansao: exec.expansao
                ? {
                    ok: exec.expansao.ok,
                    motivo: exec.expansao.motivo,
                    jaExpandido: exec.expansao.jaExpandido,
                    expandiu: exec.expansao.expandiu,
                    clique: exec.expansao.clique,
                    rectExpandido: exec.expansao.rectExpandido,
                    sondagens: exec.expansao.sondagens,
                }
                : null,
            clique: exec.clique,
            intermediarios: exec.intermediarios,
            gestosMapa: exec.gestosMapa,
            cliquesMapa: exec.cliquesMapa,
            mascaraAgua: exec.mascaraAgua,
            submitSolicitado: exec.submitSolicitado,
            guess: exec.guess,
            passos: exec.passos,
            recebidoMs,
            fimMs,
        });
        if (!exec.executado) {
            this.#log("auto-pin-falha", { panoId, motivo: exec.motivo, recebidoMs });
        }
    }
    #iniciarUi() {
        this.#pararUi();
        if (!this.#probeAtivo && !this.#autoplayConfig.on)
            return;
        this.#uiTimer = setInterval(() => {
            void this.#tickUi();
        }, 1000);
        void this.#tickUi();
    }
    #pararUi() {
        if (this.#uiTimer !== null) {
            clearInterval(this.#uiTimer);
            this.#uiTimer = null;
        }
    }
    /** Loga `visibilidade` somente quando hidden/foco/visibilityState/tamanho mudam. */
    async #checarVisibilidade() {
        try {
            const r = await this.#avaliar(montarExpressaoVisibilidade(), true);
            if (!r.ok || r.valor === null || typeof r.valor !== "object" || Array.isArray(r.valor))
                return;
            const o = r.valor;
            const chave = `${o.hidden === true}|${String(o.visibilidade ?? "")}|${String(o.focada)}|${String(o.largura ?? "")}x${String(o.altura ?? "")}`;
            if (chave === this.#visibilidadeAnterior)
                return;
            this.#visibilidadeAnterior = chave;
            this.#log("visibilidade", {
                hidden: o.hidden === true,
                visibilidade: typeof o.visibilidade === "string" ? o.visibilidade : null,
                focada: typeof o.focada === "boolean" ? o.focada : null,
                largura: typeof o.largura === "number" ? o.largura : null,
                altura: typeof o.altura === "number" ? o.altura : null,
            });
        }
        catch {
            /* diagnostico de oclusao nunca derruba o tick */
        }
    }
    /** Tick unico de sonda DOM + autoplay (roda a cada 1 s; nunca sobrepoe). */
    async #tickUi() {
        if (this.#encerrar || this.#uiPollando)
            return;
        if (!this.#probeAtivo && !this.#autoplayConfig.on)
            return;
        this.#uiPollando = true;
        try {
            await this.#checarVisibilidade();
            const sel = this.#seletores;
            const exp = montarExpressaoSondaTela(sel ? { guessTexto: sel.guess.texto } : {});
            const r = await this.#avaliar(exp, true);
            if (!r.ok)
                return;
            const normalizado = normalizarSnapshotTela(r.valor);
            if (normalizado === null)
                return;
            const snap = aplicarRotasRemotas(normalizado, this.#rotasRemotas);
            const agoraMs = snap.agoraMs ?? Date.now();
            // Cache do timer pos-palpite para extrapolar entre ticks de 1 s; leitura
            // fresca acontece no pin (ver #lerTimerRodadaAgora).
            if (snap.timerRodada !== null) {
                this.#timerRodada = { restanteS: snap.timerRodada.restanteS, observadoMs: agoraMs };
            }
            else {
                this.#timerRodada = null;
            }
            if (this.#probeAtivo) {
                this.#sonda.registrarDom(snap, agoraMs);
                this.#drenarSonda();
            }
            if (!this.#autoplayConfig.on)
                return;
            if (this.#autoplayFinalizado) {
                await this.#entregarAutoplayNoCore();
                return;
            }
            let pausadoCore = null;
            let jogoResumo = null;
            const cr = await this.#avaliar(montarExpressaoConsultarAutoplay(), true);
            if (cr.ok && cr.valor !== null && typeof cr.valor === "object") {
                const o = cr.valor;
                if (o.core === true) {
                    pausadoCore = o.pausado === true;
                    if (o.jogo !== null && typeof o.jogo === "object" && !Array.isArray(o.jogo)) {
                        jogoResumo = o.jogo;
                    }
                }
            }
            let mudouEstadoPersistido = false;
            if (pausadoCore !== this.#pausaCore) {
                const antesPausa = this.#pausaCore;
                this.#pausaCore = pausadoCore;
                if (pausadoCore === true)
                    this.#autoplayEstado = pausarAutoplay(this.#autoplayEstado);
                else if (pausadoCore === false && antesPausa === true)
                    this.#autoplayEstado = retomarAutoplay(this.#autoplayEstado);
                this.#logSeparado("autoplay", "pausa", { pausado: pausadoCore, fase: this.#autoplayEstado.fase });
                mudouEstadoPersistido = true;
            }
            const faseAntes = this.#autoplayEstado.fase;
            const estadoAntesDecisao = this.#autoplayEstado;
            const res = decidirAutoplay(this.#autoplayEstado, this.#autoplayConfig, {
                snapshot: snap,
                gameState: jogoResumo,
                agoraMs,
            });
            this.#autoplayEstado = res.estado;
            let d = res.decisao;
            // Boot em tela de resultado antiga (host reiniciado sem estado salvo):
            // marca a chave vista para nao contar partida fantasma nem gravar
            // telemetria/sessao; cooldown e requeue seguem normais.
            if (d.tela === "resultado" &&
                d.resultadoRegistrado !== null &&
                !this.#viuPanoNesteHost &&
                !this.#encerrar) {
                const chave = res.estado.ultimoResultadoChave;
                const fase = res.estado.fase;
                const cooldownAteMs = res.estado.cooldownAteMs;
                this.#autoplayEstado = { ...estadoAntesDecisao, ultimoResultadoChave: chave, fase, cooldownAteMs };
                d = { ...d, resultadoRegistrado: null };
                mudouEstadoPersistido = true;
                this.#logSeparado("autoplay", "resultado-antigo-boot", {
                    chave,
                    motivo: "tela de resultado anterior ao host; nao contabilizada",
                });
            }
            if (d.tela === "pano")
                this.#viuPanoNesteHost = true;
            // Sessao humanizada: resultado, pausa entre partidas e parada por limites.
            let paradaSessao = null;
            if (d.resultadoRegistrado !== null) {
                mudouEstadoPersistido = true;
                this.#registrarTelemetriaResultado(d.resultadoRegistrado, agoraMs);
                if (this.#snapshotsAtivo) {
                    void this.#salvarSnapshotRodada("resultado", null, { resultado: d.resultadoRegistrado });
                }
                if (this.#sessaoHumana !== null) {
                    const est = this.#sessaoHumana.registrarResultado(d.resultadoRegistrado, new Date(agoraMs));
                    const pode = this.#sessaoHumana.podeContinuar(new Date(agoraMs));
                    this.#logSeparado("autoplay", "sessao-resultado", {
                        resultado: d.resultadoRegistrado,
                        partidas: est.partidas,
                        vitorias: est.vitorias,
                        derrotas: est.derrotas,
                        empates: est.empates,
                        sequenciaDerrotas: est.sequenciaDerrotas,
                        podeContinuar: pode.ok,
                        motivo: pode.motivo,
                    });
                    if (!pode.ok &&
                        d.acao !== "parar" &&
                        this.#autoplayEstado.fase !== "parado" &&
                        this.#autoplayEstado.fase !== "abortado") {
                        paradaSessao = `sessao-${pode.motivo ?? "limite"}`;
                        this.#autoplayEstado = {
                            ...this.#autoplayEstado,
                            fase: "parado",
                            motivoParada: paradaSessao,
                            cooldownAteMs: 0,
                        };
                        this.#autoplayFinalizado = true;
                    }
                    else if (pode.ok && d.acao === "esperar" && this.#autoplayEstado.fase === "cooldown") {
                        const pausaMs = this.#sessaoHumana.sortearPausaMs();
                        if (pausaMs > 0) {
                            const ateMs = Math.max(this.#autoplayEstado.cooldownAteMs, agoraMs + pausaMs);
                            this.#autoplayEstado = { ...this.#autoplayEstado, cooldownAteMs: ateMs };
                            this.#logSeparado("autoplay", "sessao-pausa", {
                                pausaMs,
                                cooldownTotalMs: Math.max(0, ateMs - agoraMs),
                                partidas: est.partidas,
                                motivo: "pausa humanizada entre partidas",
                            });
                        }
                    }
                }
            }
            await this.#entregarAutoplayNoCore();
            if (d.resultadoRegistrado !== null && this.#probeAtivo) {
                this.#sonda.registrarResultado(d.resultadoRegistrado, agoraMs);
                this.#drenarSonda();
            }
            if (res.estado.fase !== faseAntes ||
                d.acao === "clicar" ||
                d.acao === "recarregar" ||
                d.acao === "parar" ||
                d.resultadoRegistrado !== null ||
                paradaSessao !== null) {
                this.#logSeparado("autoplay", "decisao", {
                    acao: paradaSessao !== null ? "parar" : d.acao,
                    alvo: d.alvo,
                    motivo: paradaSessao ?? d.motivo,
                    tela: d.tela,
                    fase: this.#autoplayEstado.fase,
                    resultado: d.resultadoRegistrado,
                    estado: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                });
            }
            if (paradaSessao !== null) {
                this.#logSeparado("autoplay", "parada", {
                    motivo: paradaSessao,
                    estado: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                });
                this.#notificarWebhook("autoplay-parada", {
                    motivo: paradaSessao,
                    estado: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                    tela: d.tela,
                });
                mudouEstadoPersistido = true;
                this.#regenerarDashboard();
            }
            else if (d.acao === "clicar" && d.ponto !== null && !this.#autoplayFinalizado) {
                if (d.alvo === "play" && !this.#preAquecimentoFeito) {
                    this.#preAquecimentoFeito = true;
                    const plano = planejarPreAquecimento(snap.rota);
                    this.#logSeparado("autoplay", "pre-aquecimento", {
                        passos: plano.passos,
                        esperaMs: plano.esperaMs,
                        motivo: plano.motivo,
                        rota: snap.rota,
                    });
                    if (plano.esperaMs > 0 && !this.#encerrar)
                        await this.#dormir(plano.esperaMs);
                }
                const x = d.ponto.x;
                const y = d.ponto.y;
                this.#autoplayClicando = true;
                let c;
                try {
                    c = this.#humanAtivo
                        ? await this.#clicarHumanoNoIframe(x, y, this.#perfilHumanoAtual())
                        : await this.#clicarNoIframe(x, y);
                }
                finally {
                    this.#autoplayClicando = false;
                }
                this.#logSeparado("autoplay", "clique", {
                    alvo: d.alvo,
                    motivo: d.motivo,
                    x,
                    y,
                    ok: c.ok,
                    motivoFalha: c.ok ? null : (c.motivo ?? "erro"),
                    humano: this.#humanAtivo,
                    fallback: c.fallback ?? null,
                });
                if (c.ok) {
                    const antesFalhas = this.#autoplayEstado.tentativasFalha;
                    this.#autoplayEstado = registrarSucessoClique(this.#autoplayEstado);
                    if (antesFalhas > 0) {
                        this.#logSeparado("autoplay", "clique-recuperado", { alvo: d.alvo, falhasAnteriores: antesFalhas });
                    }
                }
                else {
                    this.#autoplayEstado = registrarFalhaClique(this.#autoplayEstado, Date.now(), c.motivo ?? "erro");
                    this.#logSeparado("autoplay", "falha-clique", {
                        alvo: d.alvo,
                        motivo: c.motivo ?? "erro",
                        tentativasFalha: this.#autoplayEstado.tentativasFalha,
                        bloqueioAteMs: this.#autoplayEstado.bloqueioAteMs,
                        esperaMs: Math.max(0, this.#autoplayEstado.bloqueioAteMs - Date.now()),
                    });
                }
                mudouEstadoPersistido = true;
            }
            else if (d.acao === "recarregar" && !this.#autoplayFinalizado) {
                const sessao = this.#sessaoAtual();
                const cdp = this.#cdp;
                let ok = false;
                let via = null;
                if (cdp !== null && sessao !== null) {
                    try {
                        if (sessao.type === "iframe") {
                            // Page.reload so funciona no target top-level; o jogo fica num
                            // iframe, entao recarrega via Runtime.evaluate no proprio iframe.
                            await cdp.enviar("Runtime.evaluate", { expression: "(() => { location.reload(); return true; })()", returnByValue: true }, sessao.sessionId);
                            via = "runtime-reload";
                        }
                        else {
                            await cdp.enviar("Page.reload", { ignoreCache: false }, sessao.sessionId);
                            via = "page-reload";
                        }
                        ok = true;
                    }
                    catch (erro) {
                        this.#log("error", { onde: "autoplay-reload", motivo: mensagem(erro) });
                    }
                }
                if (!ok) {
                    const r = await this.#avaliar("(() => { location.reload(); return true; })()", true);
                    ok = r.ok;
                    if (ok)
                        via = "runtime-reload";
                }
                this.#invalidarContexto();
                this.#logSeparado("autoplay", "recarga", {
                    motivo: d.motivo,
                    tela: d.tela,
                    ok,
                    via,
                    sessao: sessao?.sessionId.slice(0, 8) ?? null,
                });
                mudouEstadoPersistido = true;
            }
            else if (d.acao === "parar") {
                this.#autoplayFinalizado = true;
                this.#logSeparado("autoplay", "parada", {
                    motivo: d.motivo,
                    estado: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                });
                this.#notificarWebhook("autoplay-parada", {
                    motivo: d.motivo,
                    estado: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                    tela: d.tela,
                });
                mudouEstadoPersistido = true;
                this.#regenerarDashboard();
            }
            if (mudouEstadoPersistido)
                this.#salvarEstadoPersistido();
        }
        catch (erro) {
            this.#log("error", { onde: "autoplay", motivo: mensagem(erro) });
        }
        finally {
            this.#uiPollando = false;
        }
    }
    #iniciarPolling() {
        this.#pararPolling();
        this.#pollTimer = setInterval(() => {
            this.#solicitarAutoPins();
        }, AUTO_POLL_MS);
        this.#solicitarAutoPins();
        this.#iniciarUi();
    }
    #pararPolling() {
        if (this.#pollTimer !== null) {
            clearInterval(this.#pollTimer);
            this.#pollTimer = null;
        }
        this.#pararUi();
        this.#autoDrenarPedido = false;
    }
    async #anexarListados() {
        const cdp = this.#cdp;
        if (cdp === null)
            return;
        try {
            const resp = await this.#fetchImpl(`http://127.0.0.1:${this.#porta}/json/list`, {
                signal: AbortSignal.timeout(1500),
            });
            if (!resp.ok)
                return;
            const lista = await resp.json();
            if (!Array.isArray(lista))
                return;
            for (const item of lista) {
                const o = (item ?? {});
                const id = typeof o.id === "string" ? o.id : null;
                const type = typeof o.type === "string" ? o.type : "";
                const url = typeof o.url === "string" ? o.url : "";
                if (id === null || !url.toLowerCase().includes("www.geoguessr.com"))
                    continue;
                if ([...this.#sessoes.values()].some((s) => s.targetId === id))
                    continue;
                try {
                    const r = await cdp.enviar("Target.attachToTarget", { targetId: id, flatten: true });
                    const sid = typeof r.sessionId === "string" ? r.sessionId : null;
                    if (sid !== null)
                        await this.#registrarSessao(sid, { targetId: id, type, url });
                }
                catch {
                    /* alvo pode sumir */
                }
            }
        }
        catch {
            /* /json/list indisponivel */
        }
    }
    async #esperarSessao() {
        while (!this.#encerrar) {
            if (this.#sessaoAtual() !== null)
                return true;
            await this.#anexarListados();
            if (this.#sessaoAtual() !== null)
                return true;
            await this.#dormir(500);
        }
        return false;
    }
    #aoFecharWs() {
        this.#invalidarContexto();
        this.#limparFetchPausas();
        const acordar = this.#acordarFecha;
        this.#acordarFecha = null;
        if (acordar !== null)
            acordar();
    }
    #aguardarFimDaSessaoWs() {
        if (this.#encerrar || this.#cdp === null || this.#cdp.fechado)
            return Promise.resolve();
        return new Promise((resolve) => {
            this.#acordarFecha = resolve;
        });
    }
    /** Inicia dashboard HTTP e ponte local (quando habilitados) e gera o HTML. */
    async #iniciarServidores() {
        if (this.#dashboardPorta > 0) {
            try {
                this.#dashboardServidor = await iniciarServidorDashboard({
                    logDir: this.#logDir,
                    porta: this.#dashboardPorta,
                    token: this.#bridgeToken,
                    maxPorMinuto: 90,
                    aoAcao: (acao, dados) => this.#acaoHub(acao, dados),
                });
                this.#log("dashboard", {
                    ok: true,
                    url: this.#dashboardServidor.url,
                    porta: this.#dashboardServidor.porta,
                    hub: true,
                    token: this.#bridgeToken !== null,
                });
            }
            catch (erro) {
                this.#log("error", { onde: "dashboard", motivo: mensagem(erro), porta: this.#dashboardPorta });
            }
        }
        if (this.#bridgePorta > 0) {
            try {
                this.#bridgeServidor = await iniciarServidorPonte({
                    porta: this.#bridgePorta,
                    token: this.#bridgeToken,
                    aoAcao: (acao, dados) => this.#acaoPonte(acao, dados),
                    aoLog: (linha) => {
                        const { evento: _evento, ts: _ts, ...resto } = linha;
                        this.#log("ponte-acao", resto);
                    },
                });
                this.#log("bridge", {
                    ok: true,
                    url: this.#bridgeServidor.url,
                    porta: this.#bridgeServidor.porta,
                    token: this.#bridgeToken !== null,
                });
            }
            catch (erro) {
                this.#log("error", { onde: "bridge", motivo: mensagem(erro), porta: this.#bridgePorta });
            }
        }
        this.#regenerarDashboard();
    }
    #statusHub() {
        const play = this.#autoplayConfig;
        return {
            ok: true,
            online: !this.#encerrar,
            pausado: this.#autoplayEstado.pausado,
            fase: this.#autoplayEstado.fase,
            autoplay: resumoAutoplay(this.#autoplayEstado, play),
            sessao: this.#sessaoHumana?.snapshot(new Date()) ?? null,
            streamer: this.#streamerAtivo,
            lang: this.#lang,
            injecao: this.#injecaoAtiva,
            card: this.#cardAtivo,
            legit: { legit: play.legit, legit_mode: play.legit_mode, legit_cada: play.legit_cada },
            config: {
                auto: { ...this.#autoConfig },
                human: this.#humanConfig === null ? null : { ...this.#humanConfig },
                humanAtivo: this.#humanAtivo,
                play: { ...play },
                custom: { ...this.#emojiConfig },
            },
            update: {
                versaoAtual: this.#versaoAtual,
                emAndamento: this.#updateEmAndamento,
                estado: lerEstadoUpdates(this.#dataDir),
            },
            configRemota: { ...this.#configRemotaEstado },
            extras: {
                ocr: { ativo: this.#ocrAtivo, status: this.#ocr.status(), timeout_ms: this.#ocrTimeoutMs },
                ia: { ativo: this.#iaAtivo, timeout_ms: this.#iaTimeoutMs, ...this.#statusGeoClipHub() },
                screencast: this.#screencast === null ? null : this.#screencast.resumo(Date.now()),
            },
            logs: this.#logsRecentes.slice(-20),
        };
    }
    #ativarAutoplayAgora() {
        this.#autoplayFinalizado = false;
        if (this.#autoplayEstado.fase === "abortado" ||
            (this.#autoplayEstado.fase === "parado" && this.#autoplayEstado.motivoParada !== null)) {
            this.#autoplayEstado = estadoAutoplayInicial();
            this.#pausaCore = null;
        }
        if (this.#sessaoHumana === null) {
            this.#sessaoHumana = new SessaoHumanizada(regrasDaSessaoHumana(this.#humanConfig));
        }
        else {
            this.#sessaoHumana.atualizarRegras(regrasDaSessaoHumana(this.#humanConfig));
        }
    }
    /** Aplica preset/overrides validados do hub nas configs do host (ainda sem tocar no Core). */
    #aplicarPatchConfigHub(patch) {
        let auto = { ...this.#autoConfig };
        let humanAtivo = this.#humanAtivo;
        let humanConfig = this.#humanConfig === null ? null : { ...this.#humanConfig };
        let emoji = { ...this.#emojiConfig };
        let streamer = this.#streamerAtivo;
        let card = this.#cardAtivo;
        let lang = this.#lang;
        let playBase = { ...this.#autoplayConfig };
        if (patch.preset === "legit") {
            auto = { pin: false, submit: false, only_move: true, delay: 400, jitter: 120 };
            humanAtivo = false;
            humanConfig = null;
            playBase = {
                ...playBase,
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
            emoji = { ...emoji, on: false };
        }
        else if (patch.preset === "auto-pin") {
            auto = { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 };
            humanConfig = normalizarHumanConfigHost({ perfil: "auto" });
            humanAtivo = true;
            playBase = {
                ...playBase,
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
            emoji = { ...emoji, on: false };
        }
        else if (patch.preset === "autoplay-solo") {
            auto = { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 };
            humanConfig = normalizarHumanConfigHost({ perfil: "auto" });
            humanAtivo = true;
            playBase = {
                ...playBase,
                on: true,
                mode: "solo",
                requeue: true,
                max_hour: 6,
                cooldown_s: 10,
                max_loss: 3,
                legit: false,
                legit_mode: "vitorias",
                legit_cada: 3,
            };
            emoji = { on: true, mode: "espelhar", chance: 50, cooldown_s: 20 };
        }
        else if (patch.preset === "competitive") {
            auto = { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 };
            humanConfig = normalizarHumanConfigHost({ ...HUMAN_CONFIG_PADRAO, perfil: "auto" });
            humanAtivo = true;
            playBase = {
                ...playBase,
                on: true,
                mode: "competitive",
                requeue: true,
                max_hour: 3,
                cooldown_s: 60,
                max_loss: 3,
                legit: false,
                legit_mode: "vitorias",
                legit_cada: 3,
            };
            emoji = { ...emoji, on: false };
        }
        if (patch.auto !== undefined) {
            auto = {
                pin: patch.auto.pin ?? auto.pin,
                submit: patch.auto.submit ?? auto.submit,
                only_move: patch.auto.only_move ?? auto.only_move,
                delay: patch.auto.delay ?? auto.delay,
                jitter: patch.auto.jitter ?? auto.jitter,
            };
        }
        if (patch.human !== undefined) {
            const ligar = patch.human.on ?? humanConfig !== null;
            if (ligar) {
                const baseHumano = humanConfig ?? HUMAN_CONFIG_PADRAO;
                const camposPatch = { ...patch.human };
                delete camposPatch.on;
                humanConfig = normalizarHumanConfigHost({ ...baseHumano, ...camposPatch, on: true });
                humanAtivo = true;
            }
            else {
                humanConfig = null;
                humanAtivo = false;
            }
        }
        if (patch.custom !== undefined) {
            emoji = normalizarConfigEmoji({ ...emoji, ...patch.custom });
        }
        if (patch.cfg !== undefined) {
            if (patch.cfg.lang !== undefined)
                lang = patch.cfg.lang;
            if (patch.cfg.streamer !== undefined)
                streamer = patch.cfg.streamer;
            if (patch.cfg.card !== undefined)
                card = patch.cfg.card;
        }
        const playAntes = this.#autoplayConfig.on;
        const playProximo = normalizarConfigAutoplay({ ...playBase, ...(patch.play ?? {}) });
        this.#autoConfig = auto;
        this.#humanAtivo = humanAtivo;
        this.#humanConfig = humanConfig;
        this.#emojiConfig = emoji;
        this.#streamerAtivo = streamer;
        this.#cardAtivo = card;
        this.#lang = lang;
        this.#autoplayConfig = playProximo;
        if (!playAntes && playProximo.on)
            this.#ativarAutoplayAgora();
        if (this.#humanAtivo && this.#sessaoHumana === null) {
            this.#sessaoHumana = new SessaoHumanizada(regrasDaSessaoHumana(this.#humanConfig));
        }
        else if (this.#sessaoHumana !== null) {
            this.#sessaoHumana.atualizarRegras(regrasDaSessaoHumana(this.#humanConfig));
        }
    }
    #resultadoEnvioWsNormalizado(valor, emote) {
        const base = { ok: false, motivo: "sem-hook", emote, enviados: 0, conexoes: 0 };
        if (valor === null || typeof valor !== "object" || Array.isArray(valor))
            return base;
        const o = valor;
        const motivos = new Set([
            "enviado",
            "ws-send-desligado",
            "sem-conexao",
            "conexao-fechada",
            "invalido",
            "falha-envio",
        ]);
        const motivo = typeof o.motivo === "string" && motivos.has(o.motivo) ? o.motivo : o.ok === true ? "enviado" : "falha-envio";
        const inteiro = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(1000, Math.trunc(v)) : 0;
        const saida = {
            ok: o.ok === true && motivo === "enviado",
            motivo,
            emote,
            enviados: inteiro(o.enviados),
            conexoes: inteiro(o.conexoes),
        };
        if (typeof o.bytes === "number" && Number.isFinite(o.bytes) && o.bytes >= 0) {
            saida.bytes = Math.min(100_000, Math.trunc(o.bytes));
        }
        return saida;
    }
    /**
     * Envio sintetico de `ChatMessage`/`Emote` pelo WebSocket observado (Fase 4).
     * Monta o frame a partir da forma real recebida e de allowlist derivada dos
     * frames observados; nunca loga topic/sourceId/roomId.
     */
    async #enviarWsSintetico(dados) {
        const emoteBruto = typeof dados.emote === "string" && dados.emote.trim() !== "" ? dados.emote : EMOJI_GG;
        const emote = normalizarEmoteSintetico(emoteBruto);
        if (emote === null)
            return { ok: false, motivo: "emote-invalido", emote: "?", enviados: 0, conexoes: 0 };
        if (!this.#injecaoProfundaAtiva() || !this.#hooksConfig.wsSend) {
            return { ok: false, motivo: "ws-send-desligado", emote, enviados: 0, conexoes: 0 };
        }
        if (this.#cdp === null)
            return { ok: false, motivo: "sem-conexao", emote, enviados: 0, conexoes: 0 };
        const ultimo = this.#ultimoEmoteChat;
        if (ultimo === null || ultimo.roomId === null || ultimo.roomId === "") {
            return { ok: false, motivo: "sem-sala", emote, enviados: 0, conexoes: 0 };
        }
        // Allowlist derivada da observacao: topico/sourceId so valem se vieram do
        // ultimo ChatMessage recebido ou de frames ChatMessage enviados pelo jogo.
        const padraoTopico = /^chat:[A-Za-z0-9:_-]{1,100}$/;
        const topicosPermitidos = new Set();
        const fontesPermitidas = new Set();
        if (padraoTopico.test(ultimo.topic))
            topicosPermitidos.add(ultimo.topic);
        for (const enviado of this.#wsEnviados) {
            const eco = extrairEmoteChatWS(enviado.dados);
            if (eco === null)
                continue;
            if (padraoTopico.test(eco.topic))
                topicosPermitidos.add(eco.topic);
            if (eco.sourceId !== "")
                fontesPermitidas.add(eco.sourceId);
        }
        if (topicosPermitidos.size === 0)
            return { ok: false, motivo: "sem-topico", emote, enviados: 0, conexoes: 0 };
        let sourceId = this.#playerId;
        if (sourceId !== null && sourceId !== "")
            fontesPermitidas.add(sourceId);
        if (sourceId === null) {
            try {
                const r = await this.#avaliar(montarExpressaoDescobrirSelfId(), true);
                if (r.ok && typeof r.valor === "string" && /^[a-f0-9]{16,40}$/i.test(r.valor)) {
                    sourceId = r.valor;
                    this.#playerId = r.valor;
                    fontesPermitidas.add(r.valor);
                }
            }
            catch {
                // sem selfId: segue para a recusa
            }
        }
        if (sourceId === null || !fontesPermitidas.has(sourceId)) {
            return { ok: false, motivo: "sem-self", emote, enviados: 0, conexoes: 0 };
        }
        const topic = ultimo.topic;
        if (!topicosPermitidos.has(topic))
            return { ok: false, motivo: "sem-topico", emote, enviados: 0, conexoes: 0 };
        const frame = construirFrameEmoteSintetico({
            emote,
            sourceId,
            roomId: ultimo.roomId,
            topic,
            contexto: ultimo.contexto,
        });
        if (frame === null)
            return { ok: false, motivo: "invalido", emote, enviados: 0, conexoes: 0 };
        let valor = null;
        try {
            valor = await this.#avaliarMundoPrincipal(montarExpressaoEnviarWsSintetico(frame));
        }
        catch {
            valor = null;
        }
        return this.#resultadoEnvioWsNormalizado(valor, emote);
    }
    /** Executa uma acao da central de controle local (dashboard). */
    async #acaoHub(acao, dados) {
        if (acao === "status")
            return this.#statusHub();
        if (acao === "logs")
            return { ok: true, linhas: this.#logsRecentes.slice(-40) };
        if (this.#encerrar)
            return { ok: false, motivo: "encerrando" };
        if (acao === "remote-config-refresh")
            return await this.#atualizarConfigRemotaHub();
        if (acao === "update-check") {
            const r = await this.#verificarUpdateHub();
            await this.#entregarOnboardingNoCore();
            return r;
        }
        if (acao === "update-instalar")
            return await this.#instalarUpdateHub();
        if (acao === "update-rollback")
            return await this.#rollbackUpdateHub();
        if (acao === "ocr-on" || acao === "ocr-off") {
            this.#ocrAtivo = acao === "ocr-on";
            this.#log("hub-acao", { acao, ok: true, ocr: this.#ocrAtivo });
            return this.#statusHub();
        }
        if (acao === "ia-on" || acao === "ia-off") {
            if (acao === "ia-on" && !statusGeoClip(this.#geoclipDir).completo) {
                this.#log("hub-acao", { acao, ok: false, motivo: "geoclip-nao-instalado" });
                return { ok: false, motivo: "geoclip-nao-instalado" };
            }
            this.#iaAtivo = acao === "ia-on";
            this.#log("hub-acao", { acao, ok: true, ia: this.#iaAtivo });
            return this.#statusHub();
        }
        if (acao === "geoclip-install") {
            if (this.#geoclipInstalando)
                return { ok: false, motivo: "instalacao-em-andamento" };
            this.#geoclipInstalando = true;
            this.#log("geoclip-install", { inicio: true, total_bytes: statusGeoClip(this.#geoclipDir).total_bytes });
            try {
                const r = await instalarGeoClip(this.#geoclipDir, {
                    fetchImpl: this.#fetchImpl,
                    timeoutMs: 600_000,
                    onProgresso: (p) => this.#log("geoclip-progresso", p),
                });
                this.#log("geoclip-install", { ok: r.ok, motivo: r.motivo, instalado: r.status.instalado });
                return {
                    ok: r.ok,
                    motivo: r.motivo,
                    instalado: r.status.instalado,
                    bytes: r.status.bytes,
                    total_bytes: r.status.total_bytes,
                    geoclip: this.#statusGeoClipHub(),
                };
            }
            finally {
                this.#geoclipInstalando = false;
            }
        }
        if (acao === "geoclip-remove") {
            if (this.#iaAtivo)
                this.#iaAtivo = false;
            const r = removerGeoClip(this.#geoclipDir);
            this.#log("geoclip-remove", { ok: r.ok, motivo: r.motivo });
            return { ...this.#statusHub(), geoclip: this.#statusGeoClipHub() };
        }
        if (acao === "pausar" || acao === "retomar" || acao === "emoji" || acao === "ws-send") {
            const r = await this.#acaoPonte(acao, dados);
            this.#log("hub-acao", { acao, ok: r.ok === true, motivo: typeof r.motivo === "string" ? r.motivo : null });
            return r;
        }
        let patch;
        if (acao === "autoplay-on") {
            patch = { play: { on: true } };
        }
        else if (acao === "autoplay-off") {
            patch = { play: { on: false } };
        }
        else {
            const v = validarPatchConfigHub(dados);
            if (!v.ok) {
                this.#log("hub-acao", { acao, ok: false, motivo: v.motivo });
                return { ok: false, motivo: v.motivo };
            }
            patch = v.patch;
        }
        this.#aplicarPatchConfigHub(patch);
        const injecaoPatch = patch.cfg?.injecao;
        if (typeof injecaoPatch === "boolean") {
            await this.#definirInjecaoAtiva(injecaoPatch, "hub", false);
        }
        if (this.#cdp !== null) {
            await this.#sincronizarConfigCore();
            await this.#entregarAutoplayNoCore();
            if (this.#probeAtivo || this.#autoplayConfig.on)
                this.#iniciarUi();
            else
                this.#pararUi();
        }
        this.#salvarEstadoPersistido();
        this.#regenerarDashboard();
        this.#log("hub-acao", {
            acao,
            ok: true,
            play: this.#autoplayConfig.on,
            legit: this.#autoplayConfig.legit,
            lang: this.#lang,
            injecao: this.#injecaoAtiva,
            card: this.#cardAtivo,
        });
        return this.#statusHub();
    }
    /** Executa uma acao autorizada pela ponte local (emoji/pausar/retomar/status). */
    async #acaoPonte(acao, dados) {
        if (acao === "status") {
            return {
                ok: true,
                online: !this.#encerrar,
                pausado: this.#autoplayEstado.pausado,
                fase: this.#autoplayEstado.fase,
                autoplay: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                sessao: this.#sessaoHumana?.snapshot(new Date()) ?? null,
                streamer: this.#streamerAtivo,
                injecao: this.#injecaoAtiva,
                card: this.#cardAtivo,
            };
        }
        if (acao === "pausar" || acao === "retomar") {
            if (!this.#autoplayConfig.on)
                return { ok: false, motivo: "autoplay-desligado" };
            const antes = this.#autoplayEstado.pausado;
            if (acao === "pausar") {
                this.#autoplayEstado = pausarAutoplay(this.#autoplayEstado);
            }
            else {
                if (this.#autoplayEstado.fase === "abortado")
                    return { ok: false, motivo: "abortado" };
                this.#autoplayEstado = retomarAutoplay(this.#autoplayEstado);
            }
            this.#logSeparado("autoplay", "pausa", {
                pausado: this.#autoplayEstado.pausado,
                fase: this.#autoplayEstado.fase,
                fonte: "ponte",
            });
            this.#salvarEstadoPersistido();
            await this.#entregarAutoplayNoCore();
            return { ok: true, pausado: this.#autoplayEstado.pausado, antes, fase: this.#autoplayEstado.fase };
        }
        if (acao === "ws-send") {
            if (this.#encerrar)
                return { ok: false, motivo: "encerrando" };
            const r = await this.#enviarWsSintetico(dados);
            this.#log("ponte-ws-send", {
                ok: r.ok,
                motivo: r.motivo,
                emote: r.emote,
                enviados: r.enviados,
                conexoes: r.conexoes,
                bytes: r.bytes ?? null,
            });
            await this.#entregarEventoHudNoCore(r.ok
                ? { texto: `Emote ${r.emote} enviado via WS`, tom: "ok" }
                : { texto: `ws-send recusado (${r.motivo})`, tom: "erro" });
            return r;
        }
        if (acao === "emoji") {
            if (this.#encerrar)
                return { ok: false, motivo: "encerrando" };
            const pedido = typeof dados.emote === "string" ? dados.emote.trim() : "";
            const emoteBruto = pedido === "" ? EMOJI_GG : pedido;
            const normalizado = normalizarEmote(emoteBruto.includes(":") ? emoteBruto : `:${emoteBruto}:`);
            if (normalizado === null)
                return { ok: false, motivo: "emote-invalido" };
            if (this.#emojiOcupado())
                return { ok: false, motivo: "ocupado" };
            const cfgAtiva = { ...this.#emojiConfig, on: true };
            const ctx = this.#contextoEmojiAgora(Date.now());
            const pode = podeEnviarEmojiAgora(cfgAtiva, ctx);
            if (!pode.ok)
                return { ok: false, motivo: pode.motivo };
            const decisao = {
                acao: "reagir",
                modo: "espelhar",
                emote: normalizado,
                hotkeyPreferida: normalizado === EMOJI_GG ? "1" : null,
                fallbackGg: normalizado !== EMOJI_GG,
                atrasoMs: 0,
            };
            this.#emojiEnviando = true;
            try {
                const res = await this.#enviarEmojiPicker(decisao);
                this.#ultimaReacaoMs = Date.now();
                if (res.ok) {
                    this.#ultimoEnvioEmojiMs = this.#ultimaReacaoMs;
                    this.#ultimoEnvioEmojiCodigo = res.codigo;
                    this.#emojisEnviadosRodada++;
                }
                this.#log("ponte-emoji", { ok: res.ok, emote: res.codigo ?? normalizado, slot: res.hotkey, motivo: res.motivo });
                return { ok: res.ok, emote: res.codigo ?? normalizado, slot: res.hotkey, motivo: res.motivo };
            }
            catch (erro) {
                return { ok: false, motivo: mensagem(erro) };
            }
            finally {
                this.#emojiEnviando = false;
            }
        }
        return { ok: false, motivo: "acao desconhecida" };
    }
    #encerrarCom(motivo) {
        if (this.#encerrar)
            return;
        this.#encerrar = true;
        this.#encerrarMotivo = motivo;
        if (this.#emojiTimer !== null) {
            clearTimeout(this.#emojiTimer);
            this.#emojiTimer = null;
        }
        this.#emojiPendente = null;
        this.#pararPolling();
        this.#solicitarFimScreencast(motivo);
        try {
            this.#cdp?.fechar();
        }
        catch {
            /* ja fechado */
        }
        const acordar = this.#acordarFecha;
        this.#acordarFecha = null;
        if (acordar !== null)
            acordar();
    }
    #resultado(codigo, motivo) {
        return {
            codigo,
            motivo,
            panos: this.#panos,
            entregues: this.#entregues,
            ondes: this.#ondes,
            autoPins: this.#autoPins,
            logArquivo: this.#logArquivo,
            probeArquivo: this.#probeArquivo,
            autoplayArquivo: this.#autoplayArquivo,
        };
    }
    async #finalizar(motivo, codigo) {
        this.#pararPolling();
        if (this.#emojiTimer !== null) {
            clearTimeout(this.#emojiTimer);
            this.#emojiTimer = null;
        }
        this.#emojiPendente = null;
        this.#limparFetchPausas();
        try {
            await this.#pararScreencast(motivo);
        }
        catch {
            /* cleanup do screencast nunca bloqueia o shutdown */
        }
        try {
            this.#cdp?.fechar();
        }
        catch {
            /* ja fechado */
        }
        const buscador = this.#buscadorOnde;
        this.#buscadorOnde = null;
        if (buscador !== null) {
            try {
                await buscador.fechar();
            }
            catch {
                /* cleanup do Chrome aux nunca bloqueia o shutdown */
            }
        }
        try {
            if (this.#rodadasTelemetriaPartida.length > 0)
                this.#registrarTelemetriaResultado(null, Date.now());
            this.#salvarEstadoPersistido();
        }
        catch {
            /* persistencia best-effort */
        }
        try {
            await this.#ocr.fechar();
        }
        catch {
            /* worker OCR ja encerrado */
        }
        try {
            await this.#ia.fechar();
        }
        catch {
            /* sessoes ONNX ja liberadas */
        }
        const dashSrv = this.#dashboardServidor;
        this.#dashboardServidor = null;
        if (dashSrv !== null) {
            try {
                await dashSrv.fechar();
            }
            catch {
                /* shutdown */
            }
        }
        const bridgeSrv = this.#bridgeServidor;
        this.#bridgeServidor = null;
        if (bridgeSrv !== null) {
            try {
                await bridgeSrv.fechar();
            }
            catch {
                /* shutdown */
            }
        }
        this.#regenerarDashboard();
        if (this.#webhookUrl !== null) {
            if (codigo === 2) {
                this.#notificarWebhook("host-erro", {
                    motivo,
                    codigo,
                    panos: this.#panos,
                    entregues: this.#entregues,
                    autoPins: this.#autoPins,
                });
            }
            else if (this.#autoplayConfig.on && !this.#autoplayFinalizado) {
                this.#notificarWebhook("autoplay-parada", {
                    motivo: `host-${motivo}`,
                    estado: resumoAutoplay(this.#autoplayEstado, this.#autoplayConfig),
                });
            }
        }
        this.#log("shutdown", {
            motivo,
            codigo,
            panos: this.#panos,
            entregues: this.#entregues,
            ondes: this.#ondes,
            autoPins: this.#autoPins,
            probeArquivo: this.#probeArquivo,
            autoplayArquivo: this.#autoplayArquivo,
        });
        return this.#resultado(codigo, codigo === 2 ? motivo : null);
    }
    async rodar() {
        await this.#carregarConfigRemotaInicial();
        if (!this.#preparar()) {
            const motivo = this.#motivoFalha ?? "preparacao falhou";
            this.#log("error", { onde: "preparar", motivo });
            return this.#resultado(2, motivo);
        }
        this.#log("start", {
            porta: this.#porta,
            corePath: this.#corePath,
            cacheDir: this.#cacheDir,
            logDir: this.#logDir,
            once: this.#once,
            injecao: this.#injecaoAtiva,
            hooks: this.#injecaoProfundaAtiva(),
            hooksConfig: {
                injecao: this.#injecaoAtiva,
                fetch: this.#hooksConfig.fetch,
                maps: this.#hooksConfig.maps,
                mapsDirect: this.#mapsDirect,
                wsSend: this.#hooksConfig.wsSend,
            },
            fetchCdp: {
                observar: this.#fetchConfig.observar,
                bloquearTelemetria: this.#fetchConfig.bloquearTelemetria,
                bloquearScripts: this.#fetchConfig.bloquearScripts,
                reescrever: this.#fetchConfig.reescrever,
                reescritas: this.#fetchConfig.reescritas.length,
                urlsBloqueadas: this.#fetchConfig.urlsBloqueadas.length,
                timeoutMs: this.#fetchConfig.timeoutMs,
                padroes: this.#fetchPadroes.length,
            },
            durationMs: this.#durationMs,
            connectTimeoutMs: this.#connectTimeoutMs,
            streamer: this.#streamerAtivo,
            card: this.#cardAtivo,
            snapshots: this.#snapshotsAtivo,
            dashboardPort: this.#dashboardPorta,
            bridgePort: this.#bridgePorta,
            ocr: this.#ocrAtivo,
            ia: this.#iaAtivo,
            screencast: this.#screencast !== null,
            screencastConfig: this.#screencast?.config ?? null,
        });
        await this.#iniciarServidores();
        const aoAbortar = () => this.#encerrarCom("sinal");
        if (this.#sinal !== null) {
            if (this.#sinal.aborted)
                return await this.#finalizar("sinal", 0);
            this.#sinal.addEventListener("abort", aoAbortar, { once: true });
        }
        if (this.#durationMs > 0) {
            this.#durationTimer = setTimeout(() => this.#encerrarCom("duration-ms"), this.#durationMs);
        }
        try {
            const conectou = await this.#conectar();
            if (!conectou) {
                const motivo = this.#motivoFalha ?? "CDP inacessivel";
                this.#log("error", { onde: "conectar", motivo });
                return await this.#finalizar(motivo, 2);
            }
            while (!this.#encerrar) {
                const achou = await this.#esperarSessao();
                if (!achou || this.#encerrar)
                    break;
                await this.#garantirContexto();
                this.#iniciarPolling();
                await this.#aguardarFimDaSessaoWs();
                this.#pararPolling();
                this.#invalidarContexto();
                if (this.#encerrar)
                    break;
                await this.#pararScreencast("reconexao");
                this.#sessaoCtx = null;
                this.#sessoes.clear();
                this.#healthReq.clear();
                this.#bindingSessoes.clear();
                this.#hookSessoes.clear();
                this.#hookBindingSessoes.clear();
                this.#hookBootScripts.clear();
                this.#hookInstalando.clear();
                this.#limparFetchPausas();
                this.#fetchMetas.clear();
                this.#corposApiVistos.clear();
                this.#framesWsVistos.clear();
                this.#wsEnviados = [];
                this.#ultimoEmoteChat = null;
                this.#log("error", { onde: "cdp", motivo: "conexao fechada; reconectando" });
                await this.#dormir(1000);
                if (this.#encerrar)
                    break;
                const reconectou = await this.#conectar();
                if (!reconectou)
                    break;
            }
        }
        finally {
            if (this.#sinal !== null)
                this.#sinal.removeEventListener("abort", aoAbortar);
            if (this.#durationTimer !== null) {
                clearTimeout(this.#durationTimer);
                this.#durationTimer = null;
            }
            this.#pararPolling();
            try {
                this.#cdp?.fechar();
            }
            catch {
                /* ja fechado */
            }
        }
        return await this.#finalizar(this.#encerrarMotivo ?? "fim", 0);
    }
}
export async function iniciarHost(opcoes = {}) {
    const host = new HostSteam(opcoes);
    return host.rodar();
}
