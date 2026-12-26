#!/usr/bin/env node
/**
 * CLI do host Steam via CDP puro. Exit: 0 shutdown gracioso, 1 args invalidos,
 * 2 CDP inacessivel ou falha de preparacao. Nao usa MCP nem API key.
 */
import { fileURLToPath, pathToFileURL } from "node:url";
import { iniciarHost } from "./host.js";
import { FETCH_HOLD_TIMEOUT_MAX_MS, FETCH_HOLD_TIMEOUT_MIN_MS, FETCH_HOLD_TIMEOUT_PADRAO_MS, padraoBloqueioValido, urlPermitidaFetch, } from "./fetch-intercept.js";
import { ONDE_CHROME_PADRAO, ONDE_PORTA_PADRAO, ONDE_TIMEOUT_PADRAO_MS } from "./onde.js";
import { URL_CONFIG_REMOTA_PADRAO } from "./remote-config.js";
import { normalizarConfigScreencast } from "./screencast.js";
export const USO_HOST = `Uso: node dist/host/node-cdp/cli.js [opcoes]
  --port <n>                 porta CDP (default 9222)
  --core <path>              bundle do Core (default dist/core/core.js)
  --cache-dir <dir>          cache do Resolver (default data/cache)
  --log-dir <dir>            logs JSONL (default data/logs)
  --selectors <json>         seletores DOM p/ AUTO (default: data/selectors.json se existir)
  --duration-ms <n>          duracao maxima em ms; 0 = ate SIGINT (default 0)
  --connect-timeout-ms <n>   espera pelo CDP em ms (default 15000)
  --once                     encerra apos entregar 1 pano resolvido
  --hooks / --no-hooks       hooks de main world no boot (WS/fetch/XHR; default: ligado)
  --injecao / --no-injecao   injecao profunda: hooks/WS/maps/Fetch/ws-send (default: ligado)
  --card / --no-card         card do pais no HUD: tier/pistas do pais resolvido (default: ligado)
  --fetch-intercept / --no-fetch-intercept  observa fetch/XHR nos hooks e via Fetch.enable CDP (default: ligado)
  --fetch-block-telemetry / --no-fetch-block-telemetry  bloqueia telemetria/analytics no Fetch.enable (default: desligado)
  --fetch-block-scripts / --no-fetch-block-scripts  bloqueia scripts de tracker/anuncio no Fetch.enable (default: desligado)
  --fetch-block-url <url>    URL extra para bloquear (http/https com host concreto; repetivel)
  --fetch-rewrite / --no-fetch-rewrite  flag de pesquisa: habilita reescrita de URL mapeada (default: desligado)
  --fetch-rewrite-rule <origem=destino>  regra exata de reescrita (requer --fetch-rewrite; repetivel)
  --fetch-timeout-ms <n>     timeout de fail-safe do Fetch.enable em ms, ${FETCH_HOLD_TIMEOUT_MIN_MS}..${FETCH_HOLD_TIMEOUT_MAX_MS} (default ${FETCH_HOLD_TIMEOUT_PADRAO_MS})
  --maps-hook / --no-maps-hook  instrumenta google.maps quando disponivel (default: ligado)
  --maps-direct / --no-maps-direct  usa projecao/gestos diretos via google.maps instrumentado (default: desligado; cai no DOM sem API)
  --ws-send / --no-ws-send   permite envio sintetico via WebSocket nos hooks (default: ligado)
  --onde / --no-onde         rotulo do Google Maps no HUD (default: ligado)
  --chrome <exe>             Chrome usado pelo onde (default ${ONDE_CHROME_PADRAO})
  --maps-port <n>            porta CDP do Chrome aux do onde (0 = livre/aleatoria; default ${ONDE_PORTA_PADRAO})
  --onde-timeout-ms <n>      timeout de cada consulta do onde em ms (default ${ONDE_TIMEOUT_PADRAO_MS})
  --auto-pin / --no-auto-pin       arma AUTO-PIN no Core (default: desligado)
  --auto-submit / --no-auto-submit clica GUESS apos o pino (default: desligado; v1)
  --auto-only-move / --no-auto-only-move  AUTO so em rodadas Move (default: ligado)
  --auto-delay <n>           atraso base do AUTO-PIN em ms, 50..3000 (default 400)
  --auto-jitter <n>          jitter do AUTO-PIN em ms, 0..500 (default 120)
  --human / --no-human       Humanizer v1: timing/offset/mouse humanos (default: desligado)
  --human-profile <p>        perfil auto|move|nomove|nmpz (default auto)
  --human-max-daily <n>      maximo de partidas/dia no humanizer, 1..200 (default 30)
  --human-offset / --no-human-offset       offset espacial (default ligado)
  --human-mouse / --no-human-mouse         mouse Bezier (default ligado)
  --human-actions / --no-human-actions     pan/zoom/drag (default ligado)
  --human-range <r>          Range de score: off|alto|medio|baixo|custom (default off)
  --human-range-min <n>      score minimo do Range custom, 0..5000 passo 50 (default 3500)
  --human-range-max <n>      score maximo do Range custom, 0..5000 passo 50 (default 4700)
  --human-janela-inicio <h>  inicio da janela de horario UTC, 0..24 (default 0)
  --human-janela-fim <h>     fim da janela de horario UTC, 0..24 (default 24)
  --human-fadiga-apos <n>    fadiga apos N partidas no dia, 0..100 (default 10; 0 desliga)
  --human-max-derrotas <n>   para a sessao apos N derrotas seguidas, 1..10 (default 3)
  --human-pausa-min <s>      pausa minima entre partidas em s, 0..600 (default 15)
  --human-pausa-max <s>      pausa maxima entre partidas em s, 0..600 (default 45)
  --human-pausa-longa-min <s> pausa longa minima em s, 0..1800 (default 60)
  --human-pausa-longa-max <s> pausa longa maxima em s, 0..1800 (default 180)
  --human-pausa-longa-apos <n> pausa longa a cada N partidas, 1..50 (default 5)
  --probe / --no-probe       sonda de modo: grava WS/DOM/transicoes em probe-*.jsonl
  --autoplay / --no-autoplay Autoplay Quickplay: fila/ready/requeue (default: desligado)
  --autoplay-mode <m>        solo|team|daily|competitive (default solo)
  --autoplay-requeue / --no-autoplay-requeue  requeue pos-partida (default: ligado)
  --autoplay-max-hour <n>    teto de partidas por hora, 1..60 (default 10)
  --autoplay-cooldown-s <n>  cooldown entre partidas em s, 0..900 (default 60)
  --autoplay-max-loss <n>    parar apos N derrotas seguidas, 0..10, 0 desliga (default 3)
  --autoplay-legit / --no-autoplay-legit  modo legit: cede 1 partida por ciclo no Quickplay solo (default: desligado)
  --autoplay-legit-mode <m>  como contar o ciclo: vitorias|partidas (default vitorias)
  --autoplay-legit-cada <n>  tamanho do ciclo do modo legit, 1..20 (default 3)
  --emoji-react / --no-emoji-react  reage com emojis no chat da partida (default: desligado)
  --emoji-mode <m>           espelhar|gg|aleatorio (default espelhar)
  --emoji-chance <n>         chance de reagir por emote do oponente, 0..100 (default 50)
  --emoji-cooldown-s <n>     cooldown minimo entre reacoes em s, 5..120 (default 20)
  --player-id <id>           playerId proprio (default: descobre no localStorage do jogo)
  --streamer / --no-streamer modo streamer: HUD/painel limpos (default: desligado)
  --lang <p>                 idioma do painel/HUD: pt|en|es|fr|de (default: pt)
  --webhook-url <url>        POST JSON em parada/falhas do autoplay (http/https)
  --bridge-port <n>          porta local da ponte de chat/automacao em 127.0.0.1 (0 desliga)
  --bridge-token <t>         token opcional da ponte (header x-bridge-token/Bearer)
  --dashboard-port <n>       serve dashboard ao vivo em 127.0.0.1:<n> (0 desliga)
  --snapshots / --no-snapshots  salva PNG+JSON por rodada em data/snapshots (default: desligado)
  --data-dir <dir>           diretorio de estado/dashboard/snapshots (default data)
  --remote-config / --no-remote-config  seletores/rotas remotos assinados (default: ligado)
  --remote-config-url <url>  URL do envelope gg-assinado-v1 (default raw GitHub do repo)
  --ocr / --no-ocr           OCR local embutido (tesseract WASM) no pano (default: desligado)
  --ocr-timeout-ms <n>       timeout do OCR por pano em ms, 500..120000 (default 20000)
  --ia / --no-ia             modelo local GeoCLIP no pano; exige pacote instalado (default: desligado)
  --ia-timeout-ms <n>        timeout da inferencia IA por pano em ms, 1000..300000 (default 120000)
  --geoclip-dir <dir>        diretorio do pacote GeoCLIP (default <data-dir>/pacotes/geoclip)
  --screencast / --no-screencast  screencast opcional do CDP como fonte de frames OCR/IA (default: desligado)
  --screencast-every-nth <n> envia 1 a cada N frames do screencast, 1..60 (default 10)
  --screencast-quality <n>   qualidade JPEG do screencast, 1..100 (default 70)
  --screencast-max-width <n> largura maxima do screencast, 320..1920 (default 1280)
  --screencast-max-height <n> altura maxima do screencast, 240..1080 (default 720)
  --screencast-max-idade-ms <n> idade maxima do frame para reutilizar, 150..5000 (default 1000)
  --help                     mostra esta ajuda`;
function inteiro(texto, minimo, maximo) {
    if (!/^\d+$/.test(texto))
        return null;
    const n = Number.parseInt(texto, 10);
    if (!Number.isFinite(n) || n < minimo || n > maximo)
        return null;
    return n;
}
export function parseArgsHost(argv) {
    const args = {
        porta: 9222,
        corePath: "dist/core/core.js",
        cacheDir: "data/cache",
        logDir: "data/logs",
        selectorsPath: null,
        durationMs: 0,
        connectTimeoutMs: 15000,
        once: false,
        hooks: true,
        injecao: true,
        card: true,
        fetchIntercept: true,
        fetchBlockTelemetry: false,
        fetchBlockScripts: false,
        fetchBlockUrls: [],
        fetchRewrite: false,
        fetchRewrites: {},
        fetchTimeoutMs: FETCH_HOLD_TIMEOUT_PADRAO_MS,
        mapsHook: true,
        mapsDirect: false,
        wsSend: true,
        onde: true,
        chromePath: ONDE_CHROME_PADRAO,
        mapsPort: 0,
        ondeTimeoutMs: ONDE_TIMEOUT_PADRAO_MS,
        autoPin: false,
        autoSubmit: false,
        autoOnlyMove: true,
        autoDelay: 400,
        autoJitter: 120,
        human: false,
        humanProfile: "auto",
        humanMaxDaily: 30,
        humanOffset: true,
        humanMouse: true,
        humanActions: true,
        humanRange: "off",
        humanRangeMin: 3500,
        humanRangeMax: 4700,
        humanJanelaInicio: 0,
        humanJanelaFim: 24,
        humanFadigaApos: 10,
        humanMaxDerrotas: 3,
        humanPausaMin: 15,
        humanPausaMax: 45,
        humanPausaLongaMin: 60,
        humanPausaLongaMax: 180,
        humanPausaLongaApos: 5,
        probe: false,
        autoplay: false,
        autoplayMode: "solo",
        autoplayRequeue: true,
        autoplayMaxHour: 10,
        autoplayCooldownS: 60,
        autoplayMaxLoss: 3,
        autoplayLegit: false,
        autoplayLegitMode: "vitorias",
        autoplayLegitCada: 3,
        emojiReact: false,
        emojiMode: "espelhar",
        emojiChance: 50,
        emojiCooldownS: 20,
        playerId: null,
        streamer: false,
        lang: "pt",
        webhookUrl: null,
        bridgePort: 0,
        bridgeToken: null,
        dashboardPort: 0,
        snapshots: false,
        dataDir: "data",
        remoteConfig: true,
        remoteConfigUrl: URL_CONFIG_REMOTA_PADRAO,
        ocr: false,
        ia: false,
        ocrTimeoutMs: 20_000,
        iaTimeoutMs: 120_000,
        geoclipDir: null,
        screencast: false,
        screencastConfig: normalizarConfigScreencast(),
        help: false,
    };
    let i = 0;
    while (i < argv.length) {
        const arg = argv[i] ?? "";
        i++;
        if (arg === "--help" || arg === "-h") {
            args.help = true;
            return { ok: true, args };
        }
        if (arg === "--once") {
            args.once = true;
            continue;
        }
        if (arg === "--hooks") {
            args.hooks = true;
            continue;
        }
        if (arg === "--no-hooks") {
            args.hooks = false;
            continue;
        }
        if (arg === "--injecao") {
            args.injecao = true;
            continue;
        }
        if (arg === "--no-injecao") {
            args.injecao = false;
            continue;
        }
        if (arg === "--card") {
            args.card = true;
            continue;
        }
        if (arg === "--no-card") {
            args.card = false;
            continue;
        }
        if (arg === "--fetch-intercept") {
            args.fetchIntercept = true;
            continue;
        }
        if (arg === "--no-fetch-intercept") {
            args.fetchIntercept = false;
            continue;
        }
        if (arg === "--fetch-block-telemetry") {
            args.fetchBlockTelemetry = true;
            continue;
        }
        if (arg === "--no-fetch-block-telemetry") {
            args.fetchBlockTelemetry = false;
            continue;
        }
        if (arg === "--fetch-block-scripts") {
            args.fetchBlockScripts = true;
            continue;
        }
        if (arg === "--no-fetch-block-scripts") {
            args.fetchBlockScripts = false;
            continue;
        }
        if (arg === "--fetch-rewrite") {
            args.fetchRewrite = true;
            continue;
        }
        if (arg === "--no-fetch-rewrite") {
            args.fetchRewrite = false;
            continue;
        }
        if (arg === "--maps-hook") {
            args.mapsHook = true;
            continue;
        }
        if (arg === "--no-maps-hook") {
            args.mapsHook = false;
            continue;
        }
        if (arg === "--maps-direct") {
            args.mapsDirect = true;
            continue;
        }
        if (arg === "--no-maps-direct") {
            args.mapsDirect = false;
            continue;
        }
        if (arg === "--ws-send") {
            args.wsSend = true;
            continue;
        }
        if (arg === "--no-ws-send") {
            args.wsSend = false;
            continue;
        }
        if (arg === "--onde") {
            args.onde = true;
            continue;
        }
        if (arg === "--no-onde") {
            args.onde = false;
            continue;
        }
        if (arg === "--auto-pin") {
            args.autoPin = true;
            continue;
        }
        if (arg === "--no-auto-pin") {
            args.autoPin = false;
            continue;
        }
        if (arg === "--auto-submit") {
            args.autoSubmit = true;
            continue;
        }
        if (arg === "--no-auto-submit") {
            args.autoSubmit = false;
            continue;
        }
        if (arg === "--auto-only-move") {
            args.autoOnlyMove = true;
            continue;
        }
        if (arg === "--no-auto-only-move") {
            args.autoOnlyMove = false;
            continue;
        }
        if (arg === "--human") {
            args.human = true;
            continue;
        }
        if (arg === "--no-human") {
            args.human = false;
            continue;
        }
        if (arg === "--human-offset") {
            args.humanOffset = true;
            continue;
        }
        if (arg === "--no-human-offset") {
            args.humanOffset = false;
            continue;
        }
        if (arg === "--human-mouse") {
            args.humanMouse = true;
            continue;
        }
        if (arg === "--no-human-mouse") {
            args.humanMouse = false;
            continue;
        }
        if (arg === "--human-actions") {
            args.humanActions = true;
            continue;
        }
        if (arg === "--no-human-actions") {
            args.humanActions = false;
            continue;
        }
        if (arg === "--probe") {
            args.probe = true;
            continue;
        }
        if (arg === "--no-probe") {
            args.probe = false;
            continue;
        }
        if (arg === "--autoplay") {
            args.autoplay = true;
            continue;
        }
        if (arg === "--no-autoplay") {
            args.autoplay = false;
            continue;
        }
        if (arg === "--autoplay-legit") {
            args.autoplayLegit = true;
            continue;
        }
        if (arg === "--no-autoplay-legit") {
            args.autoplayLegit = false;
            continue;
        }
        if (arg === "--autoplay-requeue") {
            args.autoplayRequeue = true;
            continue;
        }
        if (arg === "--no-autoplay-requeue") {
            args.autoplayRequeue = false;
            continue;
        }
        if (arg === "--emoji-react") {
            args.emojiReact = true;
            continue;
        }
        if (arg === "--no-emoji-react") {
            args.emojiReact = false;
            continue;
        }
        if (arg === "--streamer") {
            args.streamer = true;
            continue;
        }
        if (arg === "--no-streamer") {
            args.streamer = false;
            continue;
        }
        if (arg === "--snapshots") {
            args.snapshots = true;
            continue;
        }
        if (arg === "--no-snapshots") {
            args.snapshots = false;
            continue;
        }
        if (arg === "--ocr") {
            args.ocr = true;
            continue;
        }
        if (arg === "--no-ocr") {
            args.ocr = false;
            continue;
        }
        if (arg === "--ia") {
            args.ia = true;
            continue;
        }
        if (arg === "--no-ia") {
            args.ia = false;
            continue;
        }
        if (arg === "--screencast") {
            args.screencast = true;
            continue;
        }
        if (arg === "--no-screencast") {
            args.screencast = false;
            continue;
        }
        const valor = i < argv.length ? (argv[i] ?? "") : null;
        const pegar = () => {
            if (valor === null)
                return null;
            i++;
            return valor;
        };
        switch (arg) {
            case "--port": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --port" };
                const n = inteiro(v, 1, 65535);
                if (n === null)
                    return { ok: false, erro: `--port invalido: ${v}` };
                args.porta = n;
                break;
            }
            case "--core": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --core" };
                args.corePath = v;
                break;
            }
            case "--cache-dir": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --cache-dir" };
                args.cacheDir = v;
                break;
            }
            case "--log-dir": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --log-dir" };
                args.logDir = v;
                break;
            }
            case "--selectors": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --selectors" };
                args.selectorsPath = v;
                break;
            }
            case "--remote-config": {
                args.remoteConfig = true;
                continue;
            }
            case "--no-remote-config": {
                args.remoteConfig = false;
                continue;
            }
            case "--remote-config-url": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --remote-config-url" };
                const u = v.trim();
                if (!/^https?:\/\/\S+$/i.test(u) || u.length > 400)
                    return { ok: false, erro: `--remote-config-url invalido: ${v}` };
                args.remoteConfigUrl = u;
                break;
            }
            case "--duration-ms": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --duration-ms" };
                const n = inteiro(v, 0, 86_400_000);
                if (n === null)
                    return { ok: false, erro: `--duration-ms invalido: ${v}` };
                args.durationMs = n;
                break;
            }
            case "--connect-timeout-ms": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --connect-timeout-ms" };
                const n = inteiro(v, 100, 600_000);
                if (n === null)
                    return { ok: false, erro: `--connect-timeout-ms invalido: ${v}` };
                args.connectTimeoutMs = n;
                break;
            }
            case "--chrome": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --chrome" };
                args.chromePath = v;
                break;
            }
            case "--maps-port": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --maps-port" };
                const n = inteiro(v, 0, 65535);
                if (n === null)
                    return { ok: false, erro: `--maps-port invalido: ${v}` };
                args.mapsPort = n;
                break;
            }
            case "--auto-delay": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --auto-delay" };
                const n = inteiro(v, 50, 3000);
                if (n === null)
                    return { ok: false, erro: `--auto-delay invalido: ${v}` };
                args.autoDelay = n;
                break;
            }
            case "--auto-jitter": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --auto-jitter" };
                const n = inteiro(v, 0, 500);
                if (n === null)
                    return { ok: false, erro: `--auto-jitter invalido: ${v}` };
                args.autoJitter = n;
                break;
            }
            case "--human-profile": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --human-profile" };
                if (v !== "auto" && v !== "move" && v !== "nomove" && v !== "nmpz") {
                    return { ok: false, erro: `--human-profile invalido: ${v}` };
                }
                args.humanProfile = v;
                break;
            }
            case "--human-max-daily":
            case "--human-range-min":
            case "--human-range-max":
            case "--human-janela-inicio":
            case "--human-janela-fim":
            case "--human-fadiga-apos":
            case "--human-max-derrotas":
            case "--human-pausa-min":
            case "--human-pausa-max":
            case "--human-pausa-longa-min":
            case "--human-pausa-longa-max":
            case "--human-pausa-longa-apos": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: `faltou valor para ${arg}` };
                const faixas = {
                    "--human-max-daily": [1, 200, "humanMaxDaily"],
                    "--human-range-min": [0, 5000, "humanRangeMin"],
                    "--human-range-max": [0, 5000, "humanRangeMax"],
                    "--human-janela-inicio": [0, 24, "humanJanelaInicio"],
                    "--human-janela-fim": [0, 24, "humanJanelaFim"],
                    "--human-fadiga-apos": [0, 100, "humanFadigaApos"],
                    "--human-max-derrotas": [1, 10, "humanMaxDerrotas"],
                    "--human-pausa-min": [0, 600, "humanPausaMin"],
                    "--human-pausa-max": [0, 600, "humanPausaMax"],
                    "--human-pausa-longa-min": [0, 1800, "humanPausaLongaMin"],
                    "--human-pausa-longa-max": [0, 1800, "humanPausaLongaMax"],
                    "--human-pausa-longa-apos": [1, 50, "humanPausaLongaApos"],
                };
                const faixa = faixas[arg];
                if (faixa === undefined)
                    return { ok: false, erro: `flag desconhecida: ${arg}` };
                const n = inteiro(v, faixa[0], faixa[1]);
                if (n === null)
                    return { ok: false, erro: `${arg} invalido: ${v}` };
                args[faixa[2]] = n;
                break;
            }
            case "--human-range": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --human-range" };
                if (v !== "off" && v !== "alto" && v !== "medio" && v !== "baixo" && v !== "custom") {
                    return { ok: false, erro: `--human-range invalido: ${v}` };
                }
                args.humanRange = v;
                break;
            }
            case "--autoplay-mode": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --autoplay-mode" };
                if (v !== "solo" && v !== "team" && v !== "daily" && v !== "competitive") {
                    return { ok: false, erro: `--autoplay-mode invalido: ${v}` };
                }
                args.autoplayMode = v;
                break;
            }
            case "--autoplay-max-hour": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --autoplay-max-hour" };
                const n = inteiro(v, 1, 60);
                if (n === null)
                    return { ok: false, erro: `--autoplay-max-hour invalido: ${v}` };
                args.autoplayMaxHour = n;
                break;
            }
            case "--autoplay-cooldown-s": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --autoplay-cooldown-s" };
                const n = inteiro(v, 0, 900);
                if (n === null)
                    return { ok: false, erro: `--autoplay-cooldown-s invalido: ${v}` };
                args.autoplayCooldownS = n;
                break;
            }
            case "--autoplay-max-loss": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --autoplay-max-loss" };
                const n = inteiro(v, 0, 10);
                if (n === null)
                    return { ok: false, erro: `--autoplay-max-loss invalido: ${v}` };
                args.autoplayMaxLoss = n;
                break;
            }
            case "--autoplay-legit-mode": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --autoplay-legit-mode" };
                if (v !== "vitorias" && v !== "partidas") {
                    return { ok: false, erro: `--autoplay-legit-mode invalido: ${v}` };
                }
                args.autoplayLegitMode = v;
                break;
            }
            case "--autoplay-legit-cada": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --autoplay-legit-cada" };
                const n = inteiro(v, 1, 20);
                if (n === null)
                    return { ok: false, erro: `--autoplay-legit-cada invalido: ${v}` };
                args.autoplayLegitCada = n;
                break;
            }
            case "--onde-timeout-ms": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --onde-timeout-ms" };
                const n = inteiro(v, 500, 120_000);
                if (n === null)
                    return { ok: false, erro: `--onde-timeout-ms invalido: ${v}` };
                args.ondeTimeoutMs = n;
                break;
            }
            case "--emoji-mode": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --emoji-mode" };
                if (v !== "espelhar" && v !== "gg" && v !== "aleatorio") {
                    return { ok: false, erro: `--emoji-mode invalido: ${v}` };
                }
                args.emojiMode = v;
                break;
            }
            case "--emoji-chance": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --emoji-chance" };
                const n = inteiro(v, 0, 100);
                if (n === null)
                    return { ok: false, erro: `--emoji-chance invalido: ${v}` };
                args.emojiChance = n;
                break;
            }
            case "--emoji-cooldown-s": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --emoji-cooldown-s" };
                const n = inteiro(v, 5, 120);
                if (n === null)
                    return { ok: false, erro: `--emoji-cooldown-s invalido: ${v}` };
                args.emojiCooldownS = n;
                break;
            }
            case "--player-id": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --player-id" };
                if (!/^[A-Za-z0-9_-]{8,64}$/.test(v))
                    return { ok: false, erro: `--player-id invalido: ${v}` };
                args.playerId = v;
                break;
            }
            case "--lang": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --lang" };
                if (v !== "pt" && v !== "en" && v !== "es" && v !== "fr" && v !== "de") {
                    return { ok: false, erro: `--lang invalido: ${v}` };
                }
                args.lang = v;
                break;
            }
            case "--webhook-url": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --webhook-url" };
                let u;
                try {
                    u = new URL(v);
                }
                catch {
                    return { ok: false, erro: `--webhook-url invalido: ${v}` };
                }
                if (u.protocol !== "http:" && u.protocol !== "https:") {
                    return { ok: false, erro: `--webhook-url invalido: ${v}` };
                }
                args.webhookUrl = v.trim();
                break;
            }
            case "--bridge-port": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --bridge-port" };
                const n = inteiro(v, 0, 65535);
                if (n === null)
                    return { ok: false, erro: `--bridge-port invalido: ${v}` };
                args.bridgePort = n;
                break;
            }
            case "--bridge-token": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --bridge-token" };
                if (!/^[\x21-\x7e]{1,128}$/.test(v))
                    return { ok: false, erro: `--bridge-token invalido` };
                args.bridgeToken = v;
                break;
            }
            case "--dashboard-port": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --dashboard-port" };
                const n = inteiro(v, 0, 65535);
                if (n === null)
                    return { ok: false, erro: `--dashboard-port invalido: ${v}` };
                args.dashboardPort = n;
                break;
            }
            case "--ocr-timeout-ms": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --ocr-timeout-ms" };
                const n = inteiro(v, 500, 120_000);
                if (n === null)
                    return { ok: false, erro: `--ocr-timeout-ms invalido: ${v}` };
                args.ocrTimeoutMs = n;
                break;
            }
            case "--ia-timeout-ms": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --ia-timeout-ms" };
                const n = inteiro(v, 1000, 300_000);
                if (n === null)
                    return { ok: false, erro: `--ia-timeout-ms invalido: ${v}` };
                args.iaTimeoutMs = n;
                break;
            }
            case "--geoclip-dir": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --geoclip-dir" };
                if (v.trim() === "" || v.length > 260)
                    return { ok: false, erro: `--geoclip-dir invalido: ${v}` };
                args.geoclipDir = v.trim();
                break;
            }
            case "--screencast-every-nth": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --screencast-every-nth" };
                const n = inteiro(v, 1, 60);
                if (n === null)
                    return { ok: false, erro: `--screencast-every-nth invalido: ${v}` };
                args.screencastConfig = normalizarConfigScreencast({ ...args.screencastConfig, everyNthFrame: n });
                break;
            }
            case "--screencast-quality": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --screencast-quality" };
                const n = inteiro(v, 1, 100);
                if (n === null)
                    return { ok: false, erro: `--screencast-quality invalido: ${v}` };
                args.screencastConfig = normalizarConfigScreencast({ ...args.screencastConfig, qualidade: n });
                break;
            }
            case "--screencast-max-width": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --screencast-max-width" };
                const n = inteiro(v, 320, 1920);
                if (n === null)
                    return { ok: false, erro: `--screencast-max-width invalido: ${v}` };
                args.screencastConfig = normalizarConfigScreencast({ ...args.screencastConfig, maxWidth: n });
                break;
            }
            case "--screencast-max-height": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --screencast-max-height" };
                const n = inteiro(v, 240, 1080);
                if (n === null)
                    return { ok: false, erro: `--screencast-max-height invalido: ${v}` };
                args.screencastConfig = normalizarConfigScreencast({ ...args.screencastConfig, maxHeight: n });
                break;
            }
            case "--screencast-max-idade-ms": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --screencast-max-idade-ms" };
                const n = inteiro(v, 150, 5000);
                if (n === null)
                    return { ok: false, erro: `--screencast-max-idade-ms invalido: ${v}` };
                args.screencastConfig = normalizarConfigScreencast({ ...args.screencastConfig, maxIdadeMs: n });
                break;
            }
            case "--data-dir": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --data-dir" };
                if (v.trim() === "" || v.length > 260)
                    return { ok: false, erro: `--data-dir invalido: ${v}` };
                args.dataDir = v.trim();
                break;
            }
            case "--fetch-block-url": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --fetch-block-url" };
                const valido = padraoBloqueioValido(v);
                if (valido === null)
                    return { ok: false, erro: `--fetch-block-url invalido: ${v}` };
                if (args.fetchBlockUrls.length >= 32)
                    return { ok: false, erro: "--fetch-block-url: maximo de 32 URLs" };
                if (!args.fetchBlockUrls.includes(valido))
                    args.fetchBlockUrls.push(valido);
                break;
            }
            case "--fetch-rewrite-rule": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --fetch-rewrite-rule" };
                const sep = v.indexOf("=");
                if (sep <= 0 || sep >= v.length - 1)
                    return { ok: false, erro: `--fetch-rewrite-rule invalido: ${v}` };
                const origem = padraoBloqueioValido(v.slice(0, sep));
                const destino = padraoBloqueioValido(v.slice(sep + 1));
                if (origem === null || destino === null)
                    return { ok: false, erro: `--fetch-rewrite-rule invalido: ${v}` };
                if (!urlPermitidaFetch(origem) || !urlPermitidaFetch(destino)) {
                    return { ok: false, erro: `--fetch-rewrite-rule fora da allowlist: ${v}` };
                }
                if (Object.keys(args.fetchRewrites).length >= 16 && !(origem in args.fetchRewrites)) {
                    return { ok: false, erro: "--fetch-rewrite-rule: maximo de 16 regras" };
                }
                args.fetchRewrites[origem] = destino;
                break;
            }
            case "--fetch-timeout-ms": {
                const v = pegar();
                if (v === null)
                    return { ok: false, erro: "faltou valor para --fetch-timeout-ms" };
                const n = inteiro(v, FETCH_HOLD_TIMEOUT_MIN_MS, FETCH_HOLD_TIMEOUT_MAX_MS);
                if (n === null)
                    return { ok: false, erro: `--fetch-timeout-ms invalido: ${v}` };
                args.fetchTimeoutMs = n;
                break;
            }
            default:
                return { ok: false, erro: `argumento desconhecido: ${arg}` };
        }
    }
    return { ok: true, args };
}
async function main() {
    const lido = parseArgsHost(process.argv.slice(2));
    if (!lido.ok) {
        console.error(`host: ${lido.erro}`);
        console.error(USO_HOST);
        process.exitCode = 1;
        return;
    }
    const { args } = lido;
    if (args.help) {
        console.log(USO_HOST);
        return;
    }
    const ctrl = new AbortController();
    const parar = () => {
        ctrl.abort();
    };
    process.once("SIGINT", parar);
    process.once("SIGTERM", parar);
    const resultado = await iniciarHost({
        porta: args.porta,
        corePath: args.corePath,
        cacheDir: args.cacheDir,
        logDir: args.logDir,
        selectorsPath: args.selectorsPath,
        durationMs: args.durationMs,
        connectTimeoutMs: args.connectTimeoutMs,
        once: args.once,
        hooks: args.hooks,
        injecao: args.injecao,
        card: args.card,
        fetchIntercept: args.fetchIntercept,
        fetchBlockTelemetry: args.fetchBlockTelemetry,
        fetchBlockScripts: args.fetchBlockScripts,
        fetchBlockUrls: args.fetchBlockUrls,
        fetchRewrite: args.fetchRewrite,
        fetchRewrites: args.fetchRewrites,
        fetchTimeoutMs: args.fetchTimeoutMs,
        mapsHook: args.mapsHook,
        mapsDirect: args.mapsDirect,
        wsSend: args.wsSend,
        onde: args.onde,
        chromePath: args.chromePath,
        mapsPort: args.mapsPort,
        ondeTimeoutMs: args.ondeTimeoutMs,
        autoPin: args.autoPin,
        autoSubmit: args.autoSubmit,
        autoOnlyMove: args.autoOnlyMove,
        autoDelay: args.autoDelay,
        autoJitter: args.autoJitter,
        human: args.human,
        humanProfile: args.humanProfile,
        humanMaxDaily: args.humanMaxDaily,
        humanOffset: args.humanOffset,
        humanMouse: args.humanMouse,
        humanActions: args.humanActions,
        humanRange: args.humanRange,
        humanRangeMin: args.humanRangeMin,
        humanRangeMax: args.humanRangeMax,
        humanJanelaInicio: args.humanJanelaInicio,
        humanJanelaFim: args.humanJanelaFim,
        humanFadigaApos: args.humanFadigaApos,
        humanMaxDerrotas: args.humanMaxDerrotas,
        humanPausaMin: args.humanPausaMin,
        humanPausaMax: args.humanPausaMax,
        humanPausaLongaMin: args.humanPausaLongaMin,
        humanPausaLongaMax: args.humanPausaLongaMax,
        humanPausaLongaApos: args.humanPausaLongaApos,
        probe: args.probe,
        autoplay: args.autoplay,
        autoplayMode: args.autoplayMode,
        autoplayRequeue: args.autoplayRequeue,
        autoplayMaxHour: args.autoplayMaxHour,
        autoplayCooldownS: args.autoplayCooldownS,
        autoplayMaxLoss: args.autoplayMaxLoss,
        autoplayLegit: args.autoplayLegit,
        autoplayLegitMode: args.autoplayLegitMode,
        autoplayLegitCada: args.autoplayLegitCada,
        emojiReact: args.emojiReact,
        emojiMode: args.emojiMode,
        emojiChance: args.emojiChance,
        emojiCooldownS: args.emojiCooldownS,
        playerId: args.playerId,
        streamer: args.streamer,
        lang: args.lang,
        webhookUrl: args.webhookUrl,
        bridgePort: args.bridgePort,
        bridgeToken: args.bridgeToken,
        dashboardPort: args.dashboardPort,
        snapshots: args.snapshots,
        dataDir: args.dataDir,
        remoteConfig: args.remoteConfig,
        remoteConfigUrl: args.remoteConfigUrl,
        ocr: args.ocr,
        ia: args.ia,
        ocrTimeoutMs: args.ocrTimeoutMs,
        iaTimeoutMs: args.iaTimeoutMs,
        geoclipDir: args.geoclipDir ?? undefined,
        screencast: args.screencast,
        screencastConfig: args.screencastConfig,
        raizPacote: fileURLToPath(new URL("../../../", import.meta.url)),
        sinal: ctrl.signal,
    });
    process.removeListener("SIGINT", parar);
    process.removeListener("SIGTERM", parar);
    if (resultado.codigo !== 0) {
        console.error(`host: ${resultado.motivo ?? "falha"}`);
    }
    else {
        const log = resultado.logArquivo !== null ? ` log=${resultado.logArquivo}` : "";
        console.log(`host: encerrado panos=${resultado.panos} entregues=${resultado.entregues} ondes=${resultado.ondes} autoPins=${resultado.autoPins}${log}`);
    }
    process.exitCode = resultado.codigo;
}
const entrada = process.argv[1];
if (entrada !== undefined && import.meta.url === pathToFileURL(entrada).href) {
    await main();
}
