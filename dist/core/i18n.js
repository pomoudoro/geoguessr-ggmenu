/**
 * Dicionario central PT/EN do Core (browser-safe, sem DOM).
 *
 * O portugues e o idioma canonico: as exportacoes historicas de `nucleo.ts`
 * (`CONTROLES`, `PRESETS`, `TOOLTIPS_CONTROLES`, `NOTAS_ABA`, ...) continuam em
 * PT-BR sem alteracao. As funcoes `*Lang`/`t` daqui resolvem o texto no idioma
 * escolhido (`cfg.lang`, default `"pt"`).
 */
import { DETALHES_CONTROLES_DE, ROTULOS_CONTROLES_DE, ROTULOS_OPCOES_DE, TEXTOS_DE, TOOLTIPS_CONTROLES_DE, } from "./i18n-de.js";
import { DETALHES_CONTROLES_ES, ROTULOS_CONTROLES_ES, ROTULOS_OPCOES_ES, TEXTOS_ES, TOOLTIPS_CONTROLES_ES, } from "./i18n-es.js";
import { DETALHES_CONTROLES_FR, ROTULOS_CONTROLES_FR, ROTULOS_OPCOES_FR, TEXTOS_FR, TOOLTIPS_CONTROLES_FR, } from "./i18n-fr.js";
export const IDIOMAS = ["pt", "en", "es", "fr", "de"];
export const IDIOMA_PADRAO = "pt";
export function normalizarIdioma(v) {
    if (typeof v !== "string")
        return null;
    const t = v.trim().toLowerCase();
    return t === "pt" || t === "en" || t === "es" || t === "fr" || t === "de" ? t : null;
}
/** Dicionario de textos da UI/HUD/estado/diagnostico. */
const TEXTOS = {
    // genericos
    "ui.avancado": ["Avançado", "Advanced"],
    "ui.avancadoTitle": [
        "Mostra todos os controles e as abas Diagnóstico e Ajustes",
        "Shows all controls and the Diagnostics and Settings tabs",
    ],
    "ui.modo": ["Modo", "Mode"],
    "ui.presetsAria": ["Presets", "Presets"],
    "ui.abasAria": ["Seções", "Sections"],
    "ui.abaAvancada": ["Aba avançada", "Advanced tab"],
    "ui.dicaBadge": ["DICA", "TIP"],
    "ui.copiar": ["Copiar", "Copy"],
    "ui.copiado": ["Copiado", "Copied"],
    "ui.falhou": ["Falhou", "Failed"],
    "ui.copiarCoordTitle": ["Copiar coordenada resolvida", "Copy resolved coordinate"],
    "ui.semCoordTitle": ["Sem coordenada resolvida", "No resolved coordinate"],
    "ui.ultimaResolucao": ["Última resolução", "Last resolution"],
    "ui.aguardandoPano": ["Aguardando pano…", "Waiting for pano…"],
    "ui.falhaResolver": ["Falha ao resolver", "Failed to resolve"],
    "ui.oculto": ["oculto", "hidden"],
    "ui.pais": ["País", "Country"],
    "ui.onde": ["ONDE", "WHERE"],
    "ui.confianca": ["Confiança", "Confidence"],
    "ui.palpite": ["Palpite", "Guess"],
    "ui.distancia": ["Distância", "Distance"],
    "ui.latencia": ["Latência", "Latency"],
    "ui.pano": ["Pano", "Pano"],
    "ui.pistasTitulo": ["Pistas (OCR local)", "Clues (local OCR)"],
    "ui.pistasVazio": [
        "Sem OCR nesta rodada (host: --ocr ou --ia)",
        "No OCR this round (host: --ocr or --ia)",
    ],
    "ui.pistasPaises": ["Países prováveis", "Likely countries"],
    "ui.pistasIdiomas": ["Idiomas", "Languages"],
    "ui.pistasPlacas": ["Placas", "Plates"],
    "ui.pistasTlds": ["Domínios", "Domains"],
    "ui.pistasTelefones": ["Telefones", "Phones"],
    "ui.pistasTexto": ["Texto OCR", "OCR text"],
    "ui.pistasSemPistas": ["sem pistas textuais", "no textual clues"],
    "ui.pistasMotivos": ["motivos", "reasons"],
    "ui.iaTitulo": ["IA local (GeoCLIP)", "Local AI (GeoCLIP)"],
    "ui.iaVazio": [
        "Pacote IA opcional não instalado · baixe no hub local (1 clique, ~210 MB)",
        "Optional AI pack not installed · download in local hub (1 click, ~210 MB)",
    ],
    "ui.iaErro": ["IA falhou: {erro}", "AI failed: {erro}"],
    "ui.iaModelo": ["modelo {v}", "model {v}"],
    "ui.iaTempo": ["{ms} ms", "{ms} ms"],
    "ui.iaCandidato": ["{lat}, {lng} · {pct}%", "{lat}, {lng} · {pct}%"],
    "ui.semCoordenada": ["sem coordenada", "no coordinate"],
    "ui.real": ["real", "actual"],
    "ui.palpiteLower": ["palpite", "guess"],
    "ui.legenda": ["real {real} · palpite {palpite}", "actual {real} · guess {palpite}"],
    "ui.distLine": ["palpite → real {dist}", "guess → actual {dist}"],
    "ui.autoOffBanner": [
        "Auto-pin desligado · GUESS automático desligado",
        "Auto-pin off · automatic GUESS off",
    ],
    "ui.ultimaAcao": ["Última ação: {acao} — {motivo}", "Last action: {acao} — {motivo}"],
    "ui.autoResumo": [
        "Auto-pin {pin} · GUESS automático {guess} · só em movimento: {move}",
        "Auto-pin {pin} · automatic GUESS {guess} · move only: {move}",
    ],
    "ui.on": ["ligado", "on"],
    "ui.off": ["desligado", "off"],
    "ui.sim": ["sim", "yes"],
    "ui.nao": ["não", "no"],
    "ui.autoplayOff": ["Autoplay desligado", "Autoplay off"],
    "ui.autoplayOn": ["Autoplay ligado · modo {modo}", "Autoplay on · mode {modo}"],
    "ui.modoSolo": ["solo", "solo"],
    "ui.modoTeam": ["team (2v2)", "team (2v2)"],
    "ui.modoDaily": ["daily", "daily"],
    "ui.modoCompetitive": ["competitive (ranqueado)", "competitive (ranked)"],
    "ui.requeue": ["requeue {v}", "requeue {v}"],
    "ui.maxHora": ["máx {n}/h", "max {n}/h"],
    "ui.cooldown": ["cooldown {n}s", "cooldown {n}s"],
    "ui.paraDerrotas": ["para após {n} derrotas", "stops after {n} losses"],
    "ui.semParadaDerrotas": ["sem parada por derrotas", "no loss limit"],
    "ui.legitResumo": [
        "legit: cede 1 a cada {n} {unidade}{sufixo}",
        "legit: cedes 1 every {n} {unit}{suffix}",
    ],
    "ui.vitorias": ["vitórias", "wins"],
    "ui.partidas": ["partidas", "matches"],
    "ui.ignoradoTeam": [" (ignorado no team)", " (ignored in team)"],
    "ui.ignoradoDaily": [" (ignorado no daily)", " (ignored in daily)"],
    "ui.ignoradoCompetitive": [" (ignorado no competitive)", " (ignored in competitive)"],
    "ui.ciclo": ["ciclo {atual}/{total} · cedidas {cedidas}", "cycle {atual}/{total} · ceded {cedidas}"],
    "ui.proximaCedida": ["próxima cedida", "next ceded"],
    "ui.pausadoF7": ["PAUSADO (F7)", "PAUSED (F7)"],
    "ui.hostNaoConectado": [
        "host não conectado (use -Auto ou --autoplay)",
        "host not connected (use -Auto or --autoplay)",
    ],
    "ui.hostFase": ["host: {fase}{motivo}", "host: {fase}{motivo}"],
    "ui.statPartidas": ["Partidas", "Matches"],
    "ui.statVitorias": ["Vitórias", "Wins"],
    "ui.statDerrotas": ["Derrotas", "Losses"],
    "ui.statEmpates": ["Empates", "Ties"],
    "ui.statWinrate": ["Winrate", "Winrate"],
    "ui.statUltimaHora": ["Última hora", "Last hour"],
    "ui.statSequencia": ["Derrotas seguidas", "Loss streak"],
    "ui.statCliques": ["Cliques", "Clicks"],
    "ui.partidaAtual": ["Partida atual", "Current match"],
    "ui.partidaAguardando": ["Partida: aguardando dados…", "Match: waiting for data…"],
    "ui.partidaLinha": [
        "Modo: {modo} · {movimento} · rodada {rodada}/{total} · multiplicador {mult} · código {codigo}",
        "Mode: {modo} · {movimento} · round {rodada}/{total} · multiplier {mult} · code {codigo}",
    ],
    "ui.customOff": ["Emojis no chat desligados", "Chat emojis off"],
    "ui.customOn": [
        "Emojis no chat ligados · modo {modo} · chance {chance}% · cooldown {cooldown}s",
        "Chat emojis on · mode {modo} · chance {chance}% · cooldown {cooldown}s",
    ],
    "ui.humanNota": [
        "O Humanizer só age com o Humanizer ligado; o driver de teste (400–520 ms) continua intacto.",
        "The Humanizer only acts when enabled; the test driver (400–520 ms) stays untouched.",
    ],
    "ui.rangeResumo": [
        "Range {range} · score {min}–{max}",
        "Range {range} · score {min}–{max}",
    ],
    "ui.estadoCore": ["Estado do Core", "Core state"],
    "ui.copiarDiag": ["Copiar diagnóstico", "Copy diagnostics"],
    "ui.copiarDiagTitle": [
        "Copia versão, config efetiva, estado do autoplay e últimos erros",
        "Copies version, effective config, autoplay state and latest errors",
    ],
    "ui.inspecao": ["Inspeção de seletores", "Selector inspection"],
    "ui.inspecaoVazia": ["inspeção: —", "inspection: —"],
    "ui.historicoRecente": ["Histórico recente", "Recent history"],
    "ui.historicoVazio": ["histórico vazio", "empty history"],
    "ui.cfgNota": ["Atalhos em captura: clique e pressione a tecla.", "Capturing shortcuts: click and press the key."],
    "ui.cfgNotaLonga": [
        "{hotkey} abre/fecha o painel · {kill} kill switch · F3 alterna resolver pano · F4 alterna HUD · F7 pausa/retoma o autoplay. Keybinds em captura: clique e pressione a tecla.",
        "{hotkey} opens/closes the panel · {kill} kill switch · F3 toggles pano resolver · F4 toggles HUD · F7 pauses/resumes autoplay. Capturing shortcuts: click and press the key.",
    ],
    "ui.hint": ["{hotkey} menu · F7 pausa · {kill} desligar", "{hotkey} menu · F7 pause · {kill} kill"],
    "ui.killBtn": ["Kill switch ({tecla})", "Kill switch ({tecla})"],
    "ui.fecharBtn": ["Fechar painel ({tecla})", "Close panel ({tecla})"],
    "ui.pausar": ["Pausar", "Pause"],
    "ui.retomar": ["Retomar", "Resume"],
    "ui.pausaTitle": ["F7: pausar o Autoplay", "F7: pause Autoplay"],
    "ui.retomaTitle": ["F7: retomar o Autoplay", "F7: resume Autoplay"],
    "ui.pressione": ["pressione…", "press…"],
    "ui.subtitulo": ["keyless · sem API", "keyless · no API"],
    "ui.tituloTitle": ["GeoGuessr Menu · keyless, sem API key", "GeoGuessr Menu · keyless, no API key"],
    "ui.statusTitle": ["Estado real do Core e do Autoplay", "Real Core and Autoplay state"],
    "ui.presetCustom": [
        "Personalizado: automação ou emojis diferentes dos presets — escolha um card acima ou ajuste os controles.",
        "Custom: automation or emojis differ from presets — pick a card above or adjust the controls.",
    ],
    "ui.rotuloPersonalizado": ["Personalizado", "Custom"],
    "ui.idiomaTitle": ["Idioma do painel", "Panel language"],
    "ui.idiomaAria": ["Idioma", "Language"],
    // estado do cabecalho
    "status.paradoKill": ["Parado: kill switch", "Stopped: kill switch"],
    "status.parado": ["Parado: {motivo}", "Stopped: {motivo}"],
    "status.pausado": ["Pausado (F7)", "Paused (F7)"],
    "status.ok": ["Pano resolvido", "Pano resolved"],
    "status.erro": ["Erro no pano", "Pano error"],
    "status.resolvendo": ["Resolvendo pano", "Resolving pano"],
    "status.aguardando": ["Aguardando pano", "Waiting for pano"],
    // HUD
    "hud.linha1": [
        "PANO {pano} · RODADA {rodada}/{total} · PAÍS {pais}",
        "PANO {pano} · ROUND {rodada}/{total} · COUNTRY {pais}",
    ],
    "hud.off": ["locator off · F3 liga · F4 HUD", "locator off · F3 toggles · F4 HUD"],
    "hud.aguardando": ["aguardando pano", "waiting for pano"],
    "hud.pistasOcrBase": ["OCR {v}", "OCR {v}"],
    "hud.pistasIa": ["IA {pct}%", "AI {pct}%"],
    "hud.resolvendo": ["resolvendo {pano}…", "resolving {pano}…"],
    "hud.erro": ["ERRO {erro} · {latencia}", "ERROR {erro} · {latencia}"],
    "hud.conf": ["conf {v}", "conf {v}"],
    "hud.onde": ["ONDE {onde}", "WHERE {onde}"],
    "hud.cacheHit": ["cache hit", "cache hit"],
    "hud.dica": ["{hotkey} painel · F7 pausa · {kill} desliga", "{hotkey} panel · F7 pause · {kill} kill"],
    "hud.contadores": [
        "eventos {eventos} · panos {panos} · ok {ok} · erro {erro} · auto-pins {autoPins} · erros internos {errosInternos}",
        "events {eventos} · panos {panos} · ok {ok} · errors {erro} · auto-pins {autoPins} · internal errors {errosInternos}",
    ],
    "fmt.autoPin": ["auto-pin", "auto-pin"],
    // diagnostico (texto copiavel)
    "diag.titulo": ["GeoGuessr Menu - diagnostico", "GeoGuessr Menu - diagnostics"],
    "diag.gerado": ["gerado: {ts}", "generated: {ts}"],
    "diag.versao": ["versao: core {v} (API {v})", "version: core {v} (API {v})"],
    "diag.versoesApp": ["versoes do app: {v}", "app versions: {v}"],
    "diag.asar": ["asar: {v} · Steam AppID {id}", "asar: {v} · Steam AppID {id}"],
    "diag.estado": [
        "estado: status={status} ativo={ativo} morto={morto} pano={pano} rodada={rodada}/{total} modo={modo}",
        "state: status={status} active={ativo} dead={morto} pano={pano} round={rodada}/{total} mode={modo}",
    ],
    "diag.contadores": ["contadores: {v}", "counters: {v}"],
    "diag.ultimaAcao": [
        "ultima acao auto: {acao} ({motivo}) em {ts}",
        "last auto action: {acao} ({motivo}) at {ts}",
    ],
    "diag.configEfetiva": ["config efetiva:", "effective config:"],
    "diag.autoplay": ["autoplay:", "autoplay:"],
    "diag.playOn": ["  play.on={on} · pausado (F7)={pausado}", "  play.on={on} · paused (F7)={pausado}"],
    "diag.hostSemResumo": [
        "  host: sem resumo (host nao iniciado com --autoplay ou aguardando o 1o tick)",
        "  host: no summary (host not started with --autoplay or waiting for the 1st tick)",
    ],
    "diag.hostResumo": [
        "  host: fase={fase} pausado={pausado} motivoParada={motivo} partidas={partidas} vitorias={vitorias} derrotas={derrotas} empates={empates} sequenciaDerrotas={seq} ultimaHora={hora} cliques={cliques}",
        "  host: phase={fase} paused={pausado} stopReason={motivo} matches={partidas} wins={vitorias} losses={derrotas} ties={empates} lossStreak={seq} lastHour={hora} clicks={cliques}",
    ],
    "diag.legit": [
        "  legit: on={on} modo={modo} cada={cada} vitoriasCiclo={vc} partidasCiclo={pc} cedidas={ced} cedendo={cedendo}",
        "  legit: on={on} mode={modo} every={cada} winsCycle={vc} matchesCycle={pc} ceded={ced} ceding={cedendo}",
    ],
    "diag.ultimosErros": ["ultimos erros ({n} no historico):", "latest errors ({n} in history):"],
    "diag.nenhum": ["  (nenhum)", "  (none)"],
    "diag.erroLinha": [
        "  - {ts} · erro={erro} · auto={auto} · motivo={motivo} · pano={pano} · rodada={rodada}",
        "  - {ts} · error={erro} · auto={auto} · reason={motivo} · pano={pano} · round={rodada}",
    ],
    "diagui.status": ["status {status} · ativo {ativo} · morto {morto}", "status {status} · active {ativo} · dead {morto}"],
    "diagui.pano": [
        "pano {pano} · rodada {rodada}/{total} · modo {modo}",
        "pano {pano} · round {rodada}/{total} · mode {modo}",
    ],
    "diagui.resposta": ["resposta {v}", "response {v}"],
    "diagui.respostaOk": [
        "ok {coord} · {fonte} · {latencia} · conf {conf}",
        "ok {coord} · {fonte} · {latencia} · conf {conf}",
    ],
    "diagui.respostaErro": ["erro {erro}", "error {erro}"],
    "diagui.auto": ["auto {v}", "auto {v}"],
    "diagui.pistas": ["pistas {v}", "clues {v}"],
    "diagui.ia": ["IA local {v}", "local AI {v}"],
    "diagui.frames": ["frames {frames} · diag.frames {estado}", "frames {frames} · diag.frames {estado}"],
    "diagui.versoes": [
        "versoes exe {exe} · pacote {pacote} · ipc {ipc}",
        "versions exe {exe} · package {pacote} · ipc {ipc}",
    ],
    // abas
    "tab.locator": ["Localizar", "Locate"],
    "tab.mapa": ["Mapa", "Map"],
    "tab.auto": ["Auto", "Auto"],
    "tab.human": ["Humanizer", "Humanizer"],
    "tab.play": ["Autoplay", "Autoplay"],
    "tab.custom": ["Emojis", "Emojis"],
    "tab.meta": ["Meta", "Meta"],
    "tab.diag": ["Diagnóstico", "Diagnostics"],
    "tab.cfg": ["Ajustes", "Settings"],
    "aba.locator": ["LOCATOR", "LOCATOR"],
    "aba.mapa": ["MAPA", "MAP"],
    "aba.auto": ["AUTO", "AUTO"],
    "aba.human": ["HUMAN", "HUMAN"],
    "aba.play": ["PLAY", "PLAY"],
    "aba.custom": ["CUSTOM", "CUSTOM"],
    "aba.meta": ["META", "META"],
    "aba.diag": ["DIAG", "DIAG"],
    "aba.cfg": ["CFG", "CFG"],
    "intro.locator.titulo": ["Localizar pano", "Locate pano"],
    "intro.locator.descricao": [
        "Resolve o pano pela rota keyless e mostra coordenada, país e fonte.",
        "Resolves the pano through the keyless route and shows coordinate, country and source.",
    ],
    "intro.mapa.titulo": ["Mapa local", "Local map"],
    "intro.mapa.descricao": [
        "Compara o local real e o palpite em Web Mercator, sem tiles externos.",
        "Compares the actual location and the guess in Web Mercator, with no external tiles.",
    ],
    "intro.auto.titulo": ["Auto-pin e GUESS", "Auto-pin and GUESS"],
    "intro.auto.descricao": [
        "Marca o palpite resolvido e, se ligado, clica GUESS para você. Desligado no Legit.",
        "Marks the resolved guess and, if enabled, clicks GUESS for you. Off in Legit.",
    ],
    "intro.human.titulo": ["Humanizer", "Humanizer"],
    "intro.human.descricao": [
        "Humaniza timing, offset, Range de score, mouse e gestos; sessão realista com janela, fadiga, pausas e limites — só age com auto-pin/GUESS ligados. Desligado no Legit.",
        "Humanizes timing, offset, score Range, mouse and gestures; realistic session with time window, fatigue, breaks and limits — only acts with auto-pin/GUESS on. Off in Legit.",
    ],
    "intro.play.titulo": ["Autoplay Quickplay e Daily", "Quickplay and Daily Autoplay"],
    "intro.play.descricao": [
        "Entra na fila solo ou team, joga o Daily Challenge gratuito e repete com guardrails. Desligado no Legit.",
        "Joins the solo or team queue, plays the free Daily Challenge and repeats with guardrails. Off in Legit.",
    ],
    "intro.custom.titulo": ["Emojis no chat", "Chat emojis"],
    "intro.custom.descricao": [
        "Reage a emojis do oponente durante a partida. Desligado no Legit.",
        "Reacts to opponent emojis during the match. Off in Legit.",
    ],
    "intro.meta.titulo": ["Meta: países e pistas", "Meta: countries and clues"],
    "intro.meta.descricao": [
        "Tier list S/A/B/C com placas, direção, paisagem, bollards e linhas de estrada; busca local em português e inglês; quiz offline.",
        "S/A/B/C tier list with plates, driving side, landscape, bollards and road lines; local search in Portuguese and English; offline quiz.",
    ],
    "intro.diag.titulo": ["Diagnóstico", "Diagnostics"],
    "intro.diag.descricao": [
        "Versões, estado do Core, logs, inspeção de seletores e histórico.",
        "Versions, Core state, logs, selector inspection and history.",
    ],
    "intro.cfg.titulo": ["Ajustes", "Settings"],
    "intro.cfg.descricao": [
        "Atalhos, kill switch, modo streamer e reset de preferências.",
        "Shortcuts, kill switch, streamer mode and preference reset.",
    ],
    "nota.locator": [
        "fonte unica keyless (GetMetadata, sem API key); cache e indicador de origem",
        "single keyless source (GetMetadata, no API key); cache is a source indicator",
    ],
    "nota.mapa": [
        "projecao Web Mercator local; distancia haversine; sem tiles/rede",
        "local Web Mercator projection; haversine distance; no tiles/network",
    ],
    "nota.auto": [
        "defaults desligados; only_move exige modo move; validacao no servidor",
        "defaults off; only_move requires move mode; server-side validation",
    ],
    "nota.human": [
        "perfis move/nomove/nmpz: offset 20-400 m + cauda rara, timing 1.5-6 s, mouse Bezier, pan/zoom/drag; Range de score e sessao realista (janela, fadiga, pausas, limite diario/derrotas)",
        "move/nomove/nmpz profiles: 20-400 m offset + rare tail, 1.5-6 s timing, Bezier mouse, pan/zoom/drag; score Range and realistic session (window, fatigue, breaks, daily/loss limits)",
    ],
    "nota.play": [
        "Quickplay solo/team: fila, ready-check, requeue com cooldown, teto por hora e parada por derrotas; modo legit cede 1 partida por ciclo (N vitorias ou N partidas); F7 pausa",
        "Solo/team Quickplay: queue, ready-check, requeue with cooldown, hourly cap and loss limit; legit mode cedes 1 match per cycle (N wins or N matches); F7 pauses",
    ],
    "nota.custom": [
        "emojis no chat da partida: espelhar o oponente, mandar GG ou aleatorio; nunca durante pressa/emergencia",
        "match chat emojis: mirror the opponent, send GG or random; never during rush/emergency",
    ],
    "nota.meta": [
        "dados locais de estudo (sem rede); tiers S/A/B/C sao referencia rapida, nao regra absoluta",
        "local study data (no network); S/A/B/C tiers are a quick reference, not an absolute rule",
    ],
    "nota.diag": [
        "4 versoes medidas; asar sha256; export JSONL do historico",
        "4 measured versions; asar sha256; history JSONL export",
    ],
    "nota.cfg": [
        "preferencias em localStorage gg_core_cfg_v1; RShift painel, F9 kill; streamer limpa HUD/painel",
        "preferences in localStorage gg_core_cfg_v1; RShift panel, F9 kill; streamer hides HUD/panel",
    ],
    // meta / tierlist
    "meta.buscaPlaceholder": ["Buscar país, placa, pista…", "Search country, plate, clue…"],
    "meta.buscaAria": ["Buscar na tier list", "Search the tier list"],
    "meta.todos": ["Todos", "All"],
    "meta.vazio": ["Nenhum país encontrado.", "No country found."],
    "meta.contagem": ["{n} de {total} país(es)", "{n} of {total} country(ies)"],
    "meta.continente": ["Continente", "Continent"],
    "meta.placas": ["Placas", "Plates"],
    "meta.direcao": ["Direção", "Driving side"],
    "meta.paisagem": ["Paisagem", "Landscape"],
    "meta.bollards": ["Bollards / postes", "Bollards / posts"],
    "meta.linhas": ["Linhas de estrada", "Road lines"],
    "meta.dica": ["Dica de ouro", "Key clue"],
    "meta.direita": ["Direita", "Right"],
    "meta.esquerda": ["Esquerda", "Left"],
    "meta.filtroTier": ["Filtrar por tier", "Filter by tier"],
    // card do pais + quiz offline
    "card.titulo": ["Card do país", "Country card"],
    "quiz.titulo": ["Quiz offline", "Offline quiz"],
    "quiz.descricao": [
        "Teste os países da tier list sem rede; o placar fica só na memória.",
        "Test the tier-list countries offline; the score stays in memory only.",
    ],
    "quiz.modo": ["Modo", "Mode"],
    "quiz.modo.multipla": ["Múltipla escolha", "Multiple choice"],
    "quiz.modo.flashcard": ["Flashcard", "Flashcard"],
    "quiz.campo": ["Pista", "Clue"],
    "quiz.campo.aleatoria": ["Aleatória", "Random"],
    "quiz.iniciar": ["Novo desafio", "New quiz"],
    "quiz.revelar": ["Revelar resposta", "Reveal answer"],
    "quiz.acertei": ["Acertei", "Got it"],
    "quiz.errei": ["Errei", "Missed"],
    "quiz.proxima": ["Próxima", "Next"],
    "quiz.placar": [
        "{acertos}/{total} acertos · sequência {sequencia} · melhor {melhor}",
        "{acertos}/{total} correct · streak {sequencia} · best {melhor}",
    ],
    "quiz.vazio": ["Clique em Novo desafio para começar.", "Click New quiz to start."],
    "quiz.pergunta": ["Qual país combina com esta pista?", "Which country matches this clue?"],
    "quiz.perguntaFlash": ["Qual é a dica de ouro deste país?", "What is the key clue for this country?"],
    "quiz.correto": ["Correto!", "Correct!"],
    "quiz.incorreto": ["Incorreto. Resposta: {resposta}", "Incorrect. Answer: {resposta}"],
    "quiz.atalhos": [
        "Atalhos: 1–4 respondem na múltipla escolha; Enter avança; Espaço revela no flashcard.",
        "Shortcuts: 1–4 answer in multiple choice; Enter advances; Space reveals in flashcard.",
    ],
    // presets
    "preset.legit.subtitulo": ["Jogo normal", "Normal play"],
    "preset.legit.descricao": [
        "Perfil padrão: overlay, HUD e mini-mapa ligados; você marca e confirma o palpite. Sem auto-pin, humanizer, autoplay ou emojis.",
        "Default profile: overlay, HUD and minimap on; you place and confirm the guess. No auto-pin, humanizer, autoplay or emojis.",
    ],
    "preset.auto-pin.subtitulo": ["Marca + GUESS", "Marks + GUESS"],
    "preset.auto-pin.descricao": [
        "Overlay + auto-pin: o HUD resolve o pano, marca o palpite e clica GUESS para você (humanizer auto, sem autoplay nem emojis).",
        "Overlay + auto-pin: the HUD resolves the pano, places the guess and clicks GUESS for you (auto humanizer, no autoplay or emojis).",
    ],
    "preset.autoplay-solo.subtitulo": ["Fila Quickplay", "Quickplay queue"],
    "preset.autoplay-solo.descricao": [
        "Auto-pin + humanizer, fila Quickplay solo (6/h, cooldown 10 s, para após 3 derrotas) e emojis CUSTOM.",
        "Auto-pin + humanizer, solo Quickplay queue (6/h, 10 s cooldown, stops after 3 losses) and CUSTOM emojis.",
    ],
    "preset.competitive.rotulo": ["Competitivo", "Competitive"],
    "preset.competitive.subtitulo": ["Ranqueado (opt-in)", "Ranked (opt-in)"],
    "preset.competitive.descricao": [
        "Competitive Solo/Team: auto-pin + humanizer, fila ranqueada com requeue (3/h, cooldown 60 s, para após 3 derrotas). Exige assinatura e confirmação.",
        "Competitive Solo/Team: auto-pin + humanizer, ranked queue with requeue (3/h, 60 s cooldown, stops after 3 losses). Requires subscription and confirmation.",
    ],
    // onboarding (A3)
    "ui.resolver": ["Resolver", "Resolver"],
    "ui.panoRodada": ["{pano} · rodada {rodada}/{total}", "{pano} · round {rodada}/{total}"],
    "onb.titulo": ["Primeiros passos", "Getting started"],
    "onb.passo": ["{atual}/{total}", "{atual}/{total}"],
    "onb.pular": ["Pular", "Skip"],
    "onb.anterior": ["Voltar", "Back"],
    "onb.proximo": ["Próximo", "Next"],
    "onb.concluir": ["Começar", "Start"],
    "onb.fechar": ["Fechar", "Close"],
    "onb.cartao1.titulo": ["Bem-vindo ao GeoGuessr Menu", "Welcome to GeoGuessr Menu"],
    "onb.cartao1.texto": [
        "{hotkey} abre e fecha o menu · F7 pausa o autoplay · {kill} desliga tudo na hora. Funciona com o jogo aberto pela Steam.",
        "{hotkey} opens and closes the menu · F7 pauses autoplay · {kill} kills everything instantly. Works with the game launched from Steam.",
    ],
    "onb.cartao2.titulo": ["Steam e jogo", "Steam and game"],
    "onb.cartao2.texto": [
        "Os iniciadores detectam Steam e jogo automaticamente; use iniciar-steam.bat, -Auto ou -AutoPin, ou confira antes com iniciar-steam.ps1 -DryRun. Se o jogo estiver em outra pasta, passe -Jogo <exe>.",
        "The launchers detect Steam and the game automatically; use iniciar-steam.bat, -Auto or -AutoPin, or check first with iniciar-steam.ps1 -DryRun. If the game is elsewhere, pass -Jogo <exe>.",
    ],
    "onb.cartao2.detectado": ["Steam e jogo detectados automaticamente.", "Steam and game detected automatically."],
    "onb.cartao2.naoDetectado": [
        "Steam ou jogo não detectados: use -Jogo <exe> ou instale o jogo pela Steam.",
        "Steam or game not detected: use -Jogo <exe> or install the game through Steam.",
    ],
    "onb.cartao3.titulo": ["Extensão e atualizações", "Extension and updates"],
    "onb.cartao3.texto": [
        "Para jogar no navegador (Daily web e clones OpenGuessr, WorldGuessr, FreeGuessr e Geotastic), abra extensao.bat e carregue extension\\dist no Chrome/Edge em modo desenvolvedor. O host avisa quando há versão nova.",
        "To play in the browser (web Daily and OpenGuessr, WorldGuessr, FreeGuessr and Geotastic clones), run extensao.bat and load extension\\dist in Chrome/Edge developer mode. The host notifies when a new version is out.",
    ],
    "onb.cartao3.extensao": ["Copiar pasta da extensão", "Copy extension folder"],
    "onb.cartao3.update": ["Verificar atualização", "Check for update"],
    "onb.cartao3.updateDisponivel": ["Atualização disponível: {versao}", "Update available: {versao}"],
    "onb.cartao3.semAtualizacao": ["Sem atualização pendente (ou verifique no dashboard/hub).", "No pending update (or check in the dashboard/hub)."],
    "onb.cartao3.updateErro": ["Não foi possível verificar agora (sem host ou sem rede).", "Could not check right now (no host or offline)."],
};
/** Dicionarios completos ES/FR/DE (PT/EN continuam nas tuplas de `TEXTOS`). */
const TEXTOS_OUTROS = {
    es: TEXTOS_ES,
    fr: TEXTOS_FR,
    de: TEXTOS_DE,
};
/** Traduz uma chave do dicionario com interpolacao `{nome}`. */
export function t(lang, chave, vars) {
    const par = TEXTOS[chave];
    let s;
    if (lang === "pt")
        s = par[0];
    else if (lang === "en")
        s = par[1];
    else
        s = TEXTOS_OUTROS[lang][chave];
    if (vars) {
        for (const [k, v] of Object.entries(vars)) {
            s = s.split(`{${k}}`).join(String(v));
        }
    }
    return s;
}
// ---------------------------------------------------------------------------
// Catalogos traduzidos (controles, tooltips, opcoes, presets)
// ---------------------------------------------------------------------------
/** Rotulo EN de cada um dos 60 controles (PT canonico continua em CONTROLES). */
export const ROTULOS_CONTROLES_EN = {
    "loc.on": "Resolve pano",
    "loc.source": "Source",
    "loc.cache": "Cache by panoId",
    "loc.ttl": "TTL",
    "loc.confirm": "Confirm pano",
    "loc.hud": "Pano HUD",
    "loc.decimals": "Decimals",
    "loc.country": "Country",
    "map.marker": "Marker",
    "map.line": "Guess line",
    "map.dist": "Distance",
    "map.zoom": "Zoom",
    "map.style": "Style",
    "auto.pin": "Mark guess",
    "auto.submit": "Send guess",
    "auto.only_move": "Move only",
    "auto.delay": "Delay",
    "auto.jitter": "Jitter",
    "human.on": "Humanizer",
    "human.perfil": "Profile",
    "human.offset": "Spatial offset",
    "human.mouse": "Bezier mouse",
    "human.actions": "Pan/zoom/drag",
    "human.max_daily": "Max matches/day",
    "human.range": "Score range",
    "human.range_min": "Range min",
    "human.range_max": "Range max",
    "human.janela_inicio": "Window start",
    "human.janela_fim": "Window end",
    "human.fadiga_apos": "Fatigue after",
    "human.max_derrotas": "Stop after losses",
    "human.pausa_min": "Break min",
    "human.pausa_max": "Break max",
    "human.pausa_longa_min": "Long break min",
    "human.pausa_longa_max": "Long break max",
    "human.pausa_longa_apos": "Long break every",
    "play.on": "Autoplay Quickplay",
    "play.mode": "Mode",
    "play.requeue": "Requeue after match",
    "play.max_hour": "Max matches/hour",
    "play.cooldown_s": "Cooldown",
    "play.max_loss": "Stop after losses",
    "play.legit": "Legit mode",
    "play.legit_mode": "Legit by",
    "play.legit_cada": "Cede every",
    "custom.on": "React in chat",
    "custom.mode": "Mode",
    "custom.chance": "Chance",
    "custom.cooldown_s": "Cooldown",
    "diag.frames": "Network frames",
    "diag.export": "Export log",
    "diag.sel": "Inspect selectors",
    "diag.version": "App version",
    "cfg.hotkey": "Menu hotkey",
    "cfg.kill": "Kill switch hotkey",
    "cfg.stealth": "Suppress exceptions",
    "cfg.streamer": "Streamer mode",
    "cfg.injecao": "Deep injection",
    "cfg.card": "Country card",
    "cfg.reset": "Reset preferences",
};
/** Detalhe (linha de apoio) EN por controle. */
export const DETALHES_CONTROLES_EN = {
    "auto.submit": "clicks GUESS automatically",
};
/** Tooltip EN de cada um dos 60 controles. */
export const TOOLTIPS_CONTROLES_EN = {
    "loc.on": "Automatically resolves the round panoId through the keyless route (F3 toggles).",
    "loc.source": "Resolution source: keyless-rpc is the only network source (GetMetadata without API key); manual and cache are local indicators.",
    "loc.cache": "Stores the resolved coordinate per panoId in the local cache and reuses it within the TTL.",
    "loc.ttl": "Cache time-to-live per panoId, in hours (1-168).",
    "loc.confirm": "Confirms the pano in the HUD when a coordinate is resolved.",
    "loc.hud": "Shows or hides the pano HUD in the top-left corner (F4).",
    "loc.decimals": "Decimal places shown in coordinates (4, 5 or 6).",
    "loc.country": "Shows the country and WHERE label (when available) in the HUD and summary.",
    "map.marker": "Draws the actual and guess markers on the minimap.",
    "map.line": "Connects actual and guess with a dashed line on the minimap.",
    "map.dist": "Shows the haversine distance between guess and actual location on the minimap.",
    "map.zoom": "Minimap zoom (1 = continent, 6 = city block).",
    "map.style": "Marker style: pin, circle or crosshair.",
    "auto.pin": "Places the guess on the map with the resolved coordinate as soon as the response arrives.",
    "auto.submit": "Send guess: automatically clicks GUESS after placing the guess (off = mark only).",
    "auto.only_move": "Only acts on Move rounds; off allows acting on No Move and NMPZ.",
    "auto.delay": "Base delay before placing the guess, in milliseconds (50-3000).",
    "auto.jitter": "Random variation added to the delay, in milliseconds (0-500).",
    "human.on": "Enables the Humanizer: human timing, spatial offset, Bezier mouse and pan/zoom.",
    "human.perfil": "Humanizer profile: auto picks from the round type; move/nomove/nmpz force the mode.",
    "human.offset": "Shifts the guess in meters (never 0 m) per profile, with a rare tail.",
    "human.mouse": "Moves the mouse on a Bezier curve with overshoot and micro-pauses.",
    "human.actions": "Performs pan/zoom/drag in Street View according to the round type.",
    "human.max_daily": "Maximum matches per day with the humanizer on (1-200).",
    "human.range": "Plausible score Range per round: off (profile offset), alto (4300-4800), medio (2800-4300), baixo (1000-2800) or custom; the target score becomes a distance on the map.",
    "human.range_min": "Minimum score for the custom Range (0-5000, step 50). Moving one slider clamps the other to keep min <= max and switches Range to custom.",
    "human.range_max": "Maximum score for the custom Range (0-5000, step 50). Moving one slider clamps the other to keep min <= max and switches Range to custom.",
    "human.janela_inicio": "Start of the allowed time window in UTC hours (0-24); with end <= start the window is off (24 h).",
    "human.janela_fim": "End of the allowed time window in UTC hours (0-24); outside it the session pauses.",
    "human.fadiga_apos": "After N matches in the day, breaks between matches grow up to 1.5x (0 disables).",
    "human.max_derrotas": "The session stops after N consecutive losses (1-10).",
    "human.pausa_min": "Minimum break between matches, in seconds (0-600).",
    "human.pausa_max": "Maximum break between matches, in seconds (0-600).",
    "human.pausa_longa_min": "Minimum long break every N matches, in seconds (0-1800).",
    "human.pausa_longa_max": "Maximum long break every N matches, in seconds (0-1800).",
    "human.pausa_longa_apos": "Every N matches the session adds a long break (1-50).",
    "play.on": "Turns on Autoplay Quickplay in the Core; the host must be started with --autoplay (-Auto) for the queue to run.",
    "play.mode": "Queue mode: solo (solo Quickplay), team (Team Duels 2v2), daily (free Daily Challenge, once a day) or competitive (ranked Duels, opt-in, 3 duels with PLAY NEXT DUEL).",
    "play.requeue": "After the result screen, waits for the cooldown and clicks Play again.",
    "play.max_hour": "Cap of matches finished in the last hour; when reached, stops with limite-hora.",
    "play.cooldown_s": "Wait in seconds after a new result screen before requeueing.",
    "play.max_loss": "Stops after N consecutive losses (0 disables).",
    "play.legit": "Legit mode (solo Quickplay only): cedes 1 match per cycle with wrong guesses (1500-4500 km from the target), keeping humanizer, mouse and GUESS normal. No effect in team mode.",
    "play.legit_mode": "How the legit cycle is counted: by wins (cede after N wins) or by matches (cede on the Nth match).",
    "play.legit_cada": "Legit cycle size: N wins or N matches until ceding one (1-20).",
    "custom.on": "Reacts in the match chat with emojis (CUSTOM tab); off by default, enabled by the Autoplay solo preset and -Auto.",
    "custom.mode": "How to pick the emoji: mirror (same emoji as the opponent), gg (always :gg:) or random among available slots.",
    "custom.chance": "Probability of reacting to each opponent message, in percent (0-100).",
    "custom.cooldown_s": "Minimum wait between chat reactions, in seconds (5-120).",
    "diag.frames": "Records network frames received in diagnostics (technical use).",
    "diag.export": "Downloads the history as JSONL (or copies it to the clipboard).",
    "diag.sel": "Lists buttons, canvas and data-testid from the page in diagnostics.",
    "diag.version": "Shows the 4 measured app versions and the app.asar sha256.",
    "cfg.hotkey": "Shortcut that opens and closes the panel (default RShift).",
    "cfg.kill": "Kill switch shortcut: removes the overlay and stops the Core (default F9).",
    "cfg.stealth": "Does not write Core logs to the console when on.",
    "cfg.streamer": "Streamer mode: hides HUD and panel and clears the screen for streaming (host uses --streamer).",
    "cfg.injecao": "Deep injection: host main-world hooks (WS/fetch/XHR/maps), Fetch.enable and WS send; when off keeps overlay, auto-pin and keyless resolution without hooks (host uses --no-injecao).",
    "cfg.card": "Country card in the HUD: shows tier, continent, plates, driving side, bollards and key clue for the resolved country; hidden in streamer mode.",
    "cfg.reset": "Restores all preferences to defaults and saves to localStorage.",
};
/** Rotulos EN das opcoes de dropdown. */
export const ROTULOS_OPCOES_EN = {
    "loc.source": { "keyless-rpc": "Keyless (automatic)", manual: "Manual", cache: "Cache only" },
    "map.style": { pin: "Pin", circle: "Circle", crosshair: "Crosshair" },
    "human.perfil": { auto: "Automatic", move: "Move", nomove: "No Move", nmpz: "NMPZ" },
    "human.range": { off: "Off", alto: "High (4300-4800)", medio: "Medium (2800-4300)", baixo: "Low (1000-2800)", custom: "Custom" },
    "play.mode": { solo: "Solo", team: "Team (2v2)", daily: "Daily", competitive: "Competitive" },
    "play.legit_mode": { vitorias: "Wins", partidas: "Matches" },
    "custom.mode": { espelhar: "Mirror opponent", gg: "GG", aleatorio: "Random" },
};
const CATALOGOS_OUTROS = {
    es: {
        rotulos: ROTULOS_CONTROLES_ES,
        detalhes: DETALHES_CONTROLES_ES,
        tooltips: TOOLTIPS_CONTROLES_ES,
        opcoes: ROTULOS_OPCOES_ES,
    },
    fr: {
        rotulos: ROTULOS_CONTROLES_FR,
        detalhes: DETALHES_CONTROLES_FR,
        tooltips: TOOLTIPS_CONTROLES_FR,
        opcoes: ROTULOS_OPCOES_FR,
    },
    de: {
        rotulos: ROTULOS_CONTROLES_DE,
        detalhes: DETALHES_CONTROLES_DE,
        tooltips: TOOLTIPS_CONTROLES_DE,
        opcoes: ROTULOS_OPCOES_DE,
    },
};
export function rotuloControleLang(id, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    if (lang === "en")
        return ROTULOS_CONTROLES_EN[id] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].rotulos[id] ?? padraoPt;
}
export function detalheControleLang(id, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    if (lang === "en")
        return DETALHES_CONTROLES_EN[id] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].detalhes[id] ?? padraoPt;
}
export function dicaControleLang(id, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    if (lang === "en")
        return TOOLTIPS_CONTROLES_EN[id] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].tooltips[id] ?? padraoPt;
}
export function rotuloOpcaoLang(id, valor, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    if (lang === "en")
        return ROTULOS_OPCOES_EN[id]?.[valor] ?? padraoPt;
    return CATALOGOS_OUTROS[lang].opcoes[id]?.[valor] ?? padraoPt;
}
/** Nome/subtitulo/descricao do preset no idioma pedido. */
export function presetTextoLang(id, campo, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    if (campo === "rotulo") {
        // Os tres primeiros rotulos sao nomes proprios e ficam iguais em EN.
        if (id === "competitive")
            return t(lang, "preset.competitive.rotulo");
        return padraoPt;
    }
    const chave = `preset.${id}.${campo === "subtitulo" ? "subtitulo" : "descricao"}`;
    return chave in TEXTOS ? t(lang, chave) : padraoPt;
}
/** Nota de uma aba no idioma pedido. */
export function notaLang(aba, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    const chave = `nota.${aba}`;
    return chave in TEXTOS ? t(lang, chave) : padraoPt;
}
/** Intro (titulo/descricao) de uma aba no idioma pedido. */
export function introLang(aba, lang, padrao) {
    if (lang === "pt")
        return padrao;
    const kt = `intro.${aba}.titulo`;
    const kd = `intro.${aba}.descricao`;
    if (!(kt in TEXTOS) || !(kd in TEXTOS))
        return padrao;
    return { titulo: t(lang, kt), descricao: t(lang, kd) };
}
/** Rotulo de aba (curto, barra de abas) no idioma pedido. */
export function rotuloAbaLang(aba, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    const chave = `tab.${aba}`;
    return chave in TEXTOS ? t(lang, chave) : padraoPt;
}
/** Rotulo da aba na lista `ABAS` (maiusculo). */
export function rotuloAbaCoreLang(aba, lang, padraoPt) {
    if (lang === "pt")
        return padraoPt;
    const chave = `aba.${aba}`;
    return chave in TEXTOS ? t(lang, chave) : padraoPt;
}
