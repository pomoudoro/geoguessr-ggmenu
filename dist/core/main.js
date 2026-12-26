/**
 * Bootstrap do Core e API `window.__GG_CORE__`.
 *
 * Idempotente: mesma versão já montada devolve a API existente. Funciona em
 * isolated world — usa só `globalThis` do próprio mundo, nunca `window` da
 * página. Kill switch (F9) em ≤100 ms: timers, listeners e host removidos;
 * chamadas posteriores viram no-op.
 */
import { CONFIG_PADRAO, IDS_CONTROLES, STEAM_APPID, VERSAO_CORE, aplicarKill, aplicarPatch, aplicarPreset, calcularAtrasoMs, carregarConfig, clonarConfig, clonarEstado, criarEstado, decidirAutoPano, dicaPendente, entradaHistorico, haversineM, marcarDicaVista, marcarOnboardingVisto, MemoryStorageCore, montarDiagnostico, onboardingPendente, montarPedidoAuto, podeDispararAuto, reduzirIa, reduzirOnde, reduzirPalpite, reduzirPano, reduzirPistas, reduzirResposta, sanitizarEventoHud, sanitizarIa, registrarAuto, registrarErroInterno, registrarFrame, registrarPin, respostaAceitavel, resumoAsar, resumoVersoes, salvarConfig, sanitizarOnde, sanitizarPalpite, sanitizarPano, sanitizarResposta, sanitizarResumoAutoplay, StoreCore, teclaDoEvento, textoDicaHud, Historico, } from "./nucleo.js";
import { analisarPistas, resumoPistas } from "./pistas.js";
import { baixarTexto, criarUi, } from "./ui.js";
import { extrairGameStateV2, mesclarGameStateV2, resumoGameStateV2, } from "./gamestate.js";
import { criarPersonalidadeSessao, janelaRangeHumano, planejarOrcamentoTempo, RESERVA_HOST_CORE_MS, resolverPerfilHumano, sortearAtrasoHumanoMs, sortearPontoCedido, sortearPontoHumano, } from "./humanizer.js";
import { lerTimerRodadaDom } from "./tela.js";
export const VERSAO_API = VERSAO_CORE;
/** Marcador neutro no host do overlay; o id em si é aleatório por injeção. */
const MARCA_HOST = "[data-gg-host]";
export function iniciarCore() {
    const alvo = globalThis;
    const existente = alvo.__GG_CORE__;
    if (existente && existente.versao === VERSAO_CORE)
        return existente;
    if (existente && typeof existente.kill === "function") {
        try {
            existente.kill();
        }
        catch {
            // instância anterior quebrada: segue e monta a nova
        }
    }
    const doc = alvo.document ?? null;
    try {
        const antigos = doc && typeof doc.querySelectorAll === "function" ? doc.querySelectorAll(MARCA_HOST) : null;
        if (antigos) {
            for (let i = 0; i < antigos.length; i++) {
                const el = antigos[i];
                if (el && typeof el.remove === "function")
                    el.remove();
            }
        }
    }
    catch {
        // host inacessível
    }
    let storage = null;
    try {
        const s = alvo.localStorage;
        if (s && typeof s.getItem === "function" && typeof s.setItem === "function")
            storage = s;
    }
    catch {
        storage = null;
    }
    if (!storage)
        storage = new MemoryStorageCore();
    let config = carregarConfig(storage);
    const store = new StoreCore(criarEstado());
    const historico = new Historico();
    const filaAuto = [];
    const frames = [];
    let ui = null;
    let listener = null;
    let timer = null;
    let jogo = null;
    let pausadoPlay = false;
    let resumoAutoplayHost = null;
    let eventoHud = null;
    let eventoHudSeq = 0;
    let dicaHudPendente = dicaPendente(storage);
    let onboardingVisto = !onboardingPendente(storage);
    let onboardingDetectado = null;
    let onboardingAtualizacao = null;
    let onboardingStatusUpdate = null;
    // Personalidade estavel por sessao: pequenos fatores de reacao/mouse/camera.
    const personalidade = criarPersonalidadeSessao();
    function logar(mensagem, ...dados) {
        if (config.cfg.stealth)
            return;
        try {
            const c = globalThis.console;
            c?.warn?.(`[gg-core] ${mensagem}`, ...dados);
        }
        catch {
            // console indisponível
        }
    }
    function render() {
        try {
            const resumoJogo = jogo
                ? { ...resumoGameStateV2(jogo), pausadoAutoplay: pausadoPlay }
                : null;
            const extras = {
                frames: frames.length,
                historico: historico.listar(),
                jogo: resumoJogo,
                pausadoAutoplay: pausadoPlay,
                resumoAutoplay: resumoAutoplayHost,
                eventoHud,
                eventoHudSeq,
                dicaHud: dicaHudPendente && store.estado.ativo && !store.estado.morto ? textoDicaHud(config) : null,
                onboarding: {
                    pendente: !onboardingVisto,
                    detectado: onboardingDetectado,
                    atualizacao: onboardingAtualizacao,
                    statusUpdate: onboardingStatusUpdate,
                },
            };
            ui?.atualizar(store.estado, config, extras);
        }
        catch (erro) {
            logar("render falhou", erro);
        }
    }
    function definir(novo) {
        store.definir(novo);
        render();
    }
    function contarErroInterno(origem, erro) {
        logar(`${origem} falhou`, erro);
        try {
            const novo = registrarErroInterno(store.estado);
            store.definir(novo);
            render();
            return novo;
        }
        catch {
            return store.estado;
        }
    }
    function registrarHistorico(parcial) {
        try {
            historico.adicionar(entradaHistorico(parcial));
            render();
        }
        catch (erro) {
            logar("historico falhou", erro);
        }
    }
    function cancelarAuto() {
        if (timer !== null) {
            try {
                clearTimeout(timer);
            }
            catch {
                // timer já morto
            }
            timer = null;
        }
    }
    function dispararAutoPin(pedido, rodada, fonte) {
        const fn = globalThis.__ggAutoPin;
        let modo = "auto-pin";
        let motivo = "chamado __ggAutoPin";
        if (typeof fn === "function") {
            try {
                fn({ ...pedido });
            }
            catch (erro) {
                logar("__ggAutoPin lancou", erro);
            }
        }
        else {
            filaAuto.push({ ...pedido });
            if (filaAuto.length > 20)
                filaAuto.splice(0, filaAuto.length - 20);
            modo = "auto-pin-queue";
            motivo = "sem __ggAutoPin; fila local";
        }
        definir(registrarPin(store.estado));
        registrarHistorico({
            panoId: pedido.panoId,
            rodada,
            lat: pedido.lat,
            lng: pedido.lng,
            fonte,
            auto: modo,
            motivo,
        });
        logar(`auto-pin ${pedido.panoId ?? "—"}`, pedido);
    }
    function perfilHumanoEfetivo() {
        return resolverPerfilHumano(config.human.perfil, store.estado.pano?.modo ?? null, jogo?.movimento ?? null);
    }
    function agendarAuto(lat, lng, panoId) {
        cancelarAuto();
        const humano = config.human.on === true;
        const perfil = perfilHumanoEfetivo();
        const atual = store.estado;
        const rodada = atual.pano?.rodada ?? null;
        const fonte = atual.resposta?.fonte ?? null;
        const disparar = () => {
            try {
                const agora = store.estado;
                if (agora.morto || !agora.ativo)
                    return;
                const decisao = podeDispararAuto({
                    modo: agora.pano?.modo ?? null,
                    temCoordenada: agora.resposta?.ok === true,
                    panoId: agora.pano?.panoId ?? null,
                }, config, panoId);
                if (decisao.acao !== "auto-pin") {
                    definir(registrarAuto(agora, decisao.acao, decisao.motivo));
                    registrarHistorico({ panoId, rodada, lat, lng, fonte, auto: decisao.acao, motivo: decisao.motivo });
                    return;
                }
                // Modo legit: quando o host sinaliza que esta partida sera cedida, o
                // alvo vira um ponto propositalmente errado (1500-4500 km). O restante
                // (atraso humano, offset, mouse, GUESS) roda normal em cima dele.
                const cederLegit = config.play.legit === true &&
                    config.play.mode === "solo" &&
                    config.play.on === true &&
                    resumoAutoplayHost?.legitCedendo === true;
                let latBase = lat;
                let lngBase = lng;
                let cedido = null;
                if (cederLegit) {
                    cedido = sortearPontoCedido(lat, lng);
                    latBase = cedido.lat;
                    lngBase = cedido.lng;
                    registrarHistorico({
                        panoId,
                        rodada,
                        lat: latBase,
                        lng: lngBase,
                        fonte,
                        auto: "auto-pin-legit-cede",
                        motivo: `palpite cedido a ${Math.round(cedido.offsetM / 1000)} km do alvo (modo legit)`,
                    });
                }
                let latFinal = latBase;
                let lngFinal = lngBase;
                let offsetM = 0;
                let scoreAlvo = null;
                if (humano && config.human.offset !== false) {
                    const janela = janelaRangeHumano(config.human.range, config.human.range_min, config.human.range_max);
                    const ponto = sortearPontoHumano(latBase, lngBase, perfil, undefined, {
                        range: config.human.range,
                        range_min: config.human.range_min,
                        range_max: config.human.range_max,
                    });
                    latFinal = ponto.lat;
                    lngFinal = ponto.lng;
                    offsetM = ponto.offsetM;
                    scoreAlvo = ponto.pontuacaoAlvo ?? null;
                    if (janela !== null && scoreAlvo !== null) {
                        registrarHistorico({
                            panoId,
                            rodada,
                            lat: latFinal,
                            lng: lngFinal,
                            fonte,
                            auto: "auto-pin-range",
                            motivo: `range ${config.human.range} · score ${Math.round(scoreAlvo)} · offset ${offsetM} m`,
                        });
                    }
                }
                const pedido = montarPedidoAuto(latFinal, lngFinal, panoId, config);
                if (humano) {
                    registrarHistorico({
                        panoId,
                        rodada,
                        lat: latFinal,
                        lng: lngFinal,
                        fonte,
                        auto: "auto-pin-humano",
                        motivo: `perfil ${perfil} · offset ${offsetM} m${scoreAlvo !== null ? ` · score ${Math.round(scoreAlvo)}` : ""}`,
                    });
                }
                dispararAutoPin(pedido, rodada, fonte);
            }
            catch (erro) {
                contarErroInterno("auto-pin", erro);
            }
        };
        if (!humano) {
            const atraso = calcularAtrasoMs(config);
            timer = setTimeout(() => {
                timer = null;
                disparar();
            }, atraso);
            registrarHistorico({
                panoId,
                rodada,
                lat,
                lng,
                fonte,
                auto: "auto-pin-agendado",
                motivo: `delay ${atraso} ms`,
            });
            return;
        }
        // Humano com prazo: espera o atraso sorteado, mas reavalia o timer da
        // rodada a cada <=250 ms. Se o oponente der insta guess (timer aparece ou
        // aperta), antecipa o disparo para o host ainda ter reserva para alvo+GUESS.
        const atraso = sortearAtrasoHumanoMs(perfil, Math.random, personalidade.fatorReacao);
        const inicioMs = Date.now();
        let encurtado = false;
        const agendarFatia = () => {
            timer = null;
            if (store.estado.morto || !store.estado.ativo)
                return;
            const agoraMs = Date.now();
            const restanteEsperaMs = atraso - (agoraMs - inicioMs);
            if (restanteEsperaMs <= 0) {
                disparar();
                return;
            }
            let esperaFatiaMs = restanteEsperaMs;
            let leitura = null;
            try {
                leitura = lerTimerRodadaDom(doc);
            }
            catch {
                leitura = null;
            }
            if (leitura !== null) {
                const orcamento = planejarOrcamentoTempo({ restanteS: leitura.restanteS, agoraMs });
                if (orcamento.prazoMs !== null) {
                    const alvoDisparoMs = orcamento.prazoMs - RESERVA_HOST_CORE_MS;
                    const paraAlvoMs = alvoDisparoMs - agoraMs;
                    if (paraAlvoMs <= 0) {
                        if (!encurtado) {
                            encurtado = true;
                            registrarHistorico({
                                panoId,
                                rodada,
                                lat,
                                lng,
                                fonte,
                                auto: "auto-pin-pressa",
                                motivo: `timer ${leitura.texto} (${orcamento.nivel}) · dispara ${Math.max(0, Math.round(restanteEsperaMs))} ms antes`,
                            });
                        }
                        disparar();
                        return;
                    }
                    if (paraAlvoMs < esperaFatiaMs)
                        esperaFatiaMs = paraAlvoMs;
                }
            }
            const fatiaMs = Math.max(20, Math.min(250, Math.round(esperaFatiaMs)));
            timer = setTimeout(agendarFatia, fatiaMs);
        };
        agendarFatia();
        registrarHistorico({
            panoId,
            rodada,
            lat,
            lng,
            fonte,
            auto: "auto-pin-agendado",
            motivo: `humano ${perfil} · ${atraso} ms`,
        });
    }
    function panoIdDe(entrada) {
        if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada))
            return null;
        const v = entrada.panoId;
        if (typeof v !== "string" || v.trim() === "")
            return null;
        return v.trim().slice(0, 256);
    }
    function notificarInjecaoHost(ativo) {
        try {
            const avisar = globalThis.__ggInjecaoHost;
            if (typeof avisar === "function")
                avisar(ativo);
        }
        catch {
            // host ausente/erro: o toggle local segue valendo
        }
    }
    function definirConfig(patch) {
        if (store.estado.morto)
            return clonarConfig(config);
        try {
            const antes = config;
            config = aplicarPatch(config, patch);
            salvarConfig(storage, config);
            if ((config.cfg.injecao !== false) !== (antes.cfg.injecao !== false)) {
                notificarInjecaoHost(config.cfg.injecao !== false);
            }
            if (config.loc.on !== true ||
                config.auto.pin !== true ||
                config.auto.delay !== antes.auto.delay ||
                config.auto.jitter !== antes.auto.jitter ||
                config.auto.only_move !== antes.auto.only_move ||
                config.human.on !== antes.human.on ||
                config.human.perfil !== antes.human.perfil ||
                config.human.offset !== antes.human.offset ||
                config.human.mouse !== antes.human.mouse ||
                config.human.actions !== antes.human.actions ||
                config.human.range !== antes.human.range ||
                config.human.range_min !== antes.human.range_min ||
                config.human.range_max !== antes.human.range_max ||
                config.play.on !== antes.play.on ||
                config.play.mode !== antes.play.mode ||
                config.play.legit !== antes.play.legit ||
                config.play.legit_mode !== antes.play.legit_mode ||
                config.play.legit_cada !== antes.play.legit_cada) {
                cancelarAuto();
            }
            render();
        }
        catch (erro) {
            contarErroInterno("setConfig", erro);
        }
        return clonarConfig(config);
    }
    function entregarPano(entrada) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return clonarEstado(atual);
            const pano = sanitizarPano(entrada);
            if (!pano) {
                logar("entregarPano invalido", entrada);
                return contarErroInterno("entregarPano", "pano invalido");
            }
            cancelarAuto();
            definir(reduzirPano(atual, pano, config.loc.on === true));
            registrarHistorico({
                panoId: pano.panoId,
                rodada: pano.rodada,
                auto: "pano",
                motivo: pano.modo ?? null,
            });
            return clonarEstado(store.estado);
        }
        catch (erro) {
            return contarErroInterno("entregarPano", erro);
        }
    }
    function entregarResposta(entrada) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return clonarEstado(atual);
            const informado = panoIdDe(entrada);
            const panoId = informado ?? atual.pano?.panoId ?? null;
            if (config.loc.on !== true) {
                registrarHistorico({ panoId, auto: "resposta-ignorada", motivo: "loc.on desligado" });
                return clonarEstado(atual);
            }
            const veredito = respostaAceitavel(atual, informado !== null ? { panoId: informado } : {});
            if (veredito !== "aceitar") {
                registrarHistorico({ panoId, auto: `resposta-${veredito}`, motivo: veredito });
                return clonarEstado(atual);
            }
            const resposta = sanitizarResposta(entrada);
            let novo = reduzirResposta(atual, resposta);
            let decisao = null;
            if (config.loc.on === true) {
                decisao = decidirAutoPano({ modo: novo.pano?.modo ?? null, temCoordenada: resposta.ok }, config);
                novo = registrarAuto(novo, decisao.acao, decisao.motivo);
            }
            definir(novo);
            const palpite = novo.palpite ? { lat: novo.palpite.lat, lng: novo.palpite.lng } : null;
            const distancia = resposta.ok &&
                resposta.lat !== null &&
                resposta.lng !== null &&
                palpite !== null
                ? haversineM({ lat: resposta.lat, lng: resposta.lng }, palpite)
                : null;
            registrarHistorico({
                panoId,
                rodada: novo.pano?.rodada ?? null,
                lat: resposta.lat,
                lng: resposta.lng,
                fonte: resposta.fonte,
                confianca: resposta.confianca,
                latencia_ms: resposta.latencia_ms,
                erro: resposta.erro,
                palpite,
                distancia_m: distancia,
                auto: decisao ? decisao.acao : null,
                motivo: decisao ? decisao.motivo : null,
            });
            if (decisao?.acao === "auto-pin" &&
                resposta.ok &&
                resposta.lat !== null &&
                resposta.lng !== null) {
                agendarAuto(resposta.lat, resposta.lng, panoId);
            }
            return clonarEstado(store.estado);
        }
        catch (erro) {
            return contarErroInterno("entregarResposta", erro);
        }
    }
    function entregarOnde(entrada) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return clonarEstado(atual);
            if (config.loc.on !== true)
                return clonarEstado(atual);
            const e = (entrada !== null && typeof entrada === "object" && !Array.isArray(entrada)
                ? entrada
                : {});
            const panoId = typeof e.panoId === "string" ? e.panoId.trim() : "";
            if (panoId === "")
                return clonarEstado(atual);
            const panoAtual = atual.pano?.panoId ?? null;
            if (panoId !== panoAtual) {
                registrarHistorico({ panoId, rodada: atual.pano?.rodada ?? null, auto: "onde-ignorada", motivo: "stale" });
                return clonarEstado(atual);
            }
            if (atual.resposta === null || !atual.resposta.ok) {
                registrarHistorico({ panoId, rodada: atual.pano?.rodada ?? null, auto: "onde-ignorada", motivo: "sem-resposta-ok" });
                return clonarEstado(atual);
            }
            const texto = sanitizarOnde(e.texto);
            if (texto === null) {
                registrarHistorico({ panoId, rodada: atual.pano?.rodada ?? null, auto: "onde-ignorada", motivo: "texto-invalido" });
                return clonarEstado(atual);
            }
            const novo = reduzirOnde(atual, panoId, texto);
            if (novo === null)
                return clonarEstado(atual);
            definir(novo);
            registrarHistorico({
                panoId,
                rodada: novo.pano?.rodada ?? null,
                lat: novo.resposta?.lat ?? null,
                lng: novo.resposta?.lng ?? null,
                fonte: novo.resposta?.fonte ?? null,
                confianca: novo.resposta?.confianca ?? null,
                latencia_ms: novo.resposta?.latencia_ms ?? null,
                auto: "onde",
                motivo: texto,
            });
            return clonarEstado(store.estado);
        }
        catch (erro) {
            return contarErroInterno("entregarOnde", erro);
        }
    }
    /** Pano alvo de uma entrega auxiliar (OCR/IA): stale quando diferir do atual. */
    function panoAuxiliarValido(entrada) {
        const atual = store.estado.pano?.panoId ?? null;
        const informado = typeof entrada.panoId === "string" ? entrada.panoId.trim() : "";
        if (informado !== "" && atual !== null && informado !== atual)
            return "stale";
        return atual;
    }
    function entregarPistas(entrada) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return clonarEstado(atual);
            const e = (entrada !== null && typeof entrada === "object" && !Array.isArray(entrada)
                ? entrada
                : {});
            const pano = panoAuxiliarValido(e);
            if (pano === "stale") {
                registrarHistorico({ panoId: typeof e.panoId === "string" ? e.panoId : null, auto: "pistas-ignorada", motivo: "stale" });
                return clonarEstado(atual);
            }
            if (typeof e.texto !== "string")
                return clonarEstado(atual);
            const resultado = analisarPistas(e.texto);
            if (resultado.texto === "")
                return clonarEstado(atual);
            const confBruta = e.confianca;
            const confianca_ocr = typeof confBruta === "number" && Number.isFinite(confBruta)
                ? Math.max(0, Math.min(100, Math.round(confBruta * 10) / 10))
                : null;
            const durBruta = e.duracao_ms;
            const duracao_ms = typeof durBruta === "number" && Number.isFinite(durBruta) && durBruta >= 0 ? Math.round(durBruta) : null;
            const pistas = {
                ...resultado,
                fonte: e.fonte === "ocr" ? "ocr" : "heuristica",
                confianca_ocr,
                duracao_ms,
                ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : new Date().toISOString(),
            };
            const novo = reduzirPistas(atual, pistas);
            definir(novo);
            registrarHistorico({
                panoId: novo.pano?.panoId ?? null,
                rodada: novo.pano?.rodada ?? null,
                auto: "pistas",
                motivo: `${pistas.fonte} · ${resumoPistas(pistas) || "sem pistas"}`,
            });
            return clonarEstado(store.estado);
        }
        catch (erro) {
            return contarErroInterno("entregarPistas", erro);
        }
    }
    function entregarIa(entrada) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return clonarEstado(atual);
            const e = (entrada !== null && typeof entrada === "object" && !Array.isArray(entrada)
                ? entrada
                : {});
            const pano = panoAuxiliarValido(e);
            if (pano === "stale") {
                registrarHistorico({ panoId: typeof e.panoId === "string" ? e.panoId : null, auto: "ia-ignorada", motivo: "stale" });
                return clonarEstado(atual);
            }
            const ia = sanitizarIa(e);
            if (ia === null)
                return clonarEstado(atual);
            const novo = reduzirIa(atual, ia);
            definir(novo);
            registrarHistorico({
                panoId: novo.pano?.panoId ?? null,
                rodada: novo.pano?.rodada ?? null,
                auto: "ia",
                motivo: ia.ok
                    ? `${ia.candidatos[0]?.lat.toFixed(3)},${ia.candidatos[0]?.lng.toFixed(3)} (${Math.round((ia.candidatos[0]?.prob ?? 0) * 100)}%)`
                    : `erro: ${ia.erro ?? "ia-falhou"}`,
            });
            return clonarEstado(store.estado);
        }
        catch (erro) {
            return contarErroInterno("entregarIa", erro);
        }
    }
    function entregarPalpite(entrada, lng) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return clonarEstado(atual);
            const bruto = entrada !== null && typeof entrada === "object" && !Array.isArray(entrada)
                ? entrada
                : { lat: entrada, lng };
            const palpite = sanitizarPalpite(bruto);
            if (!palpite) {
                logar("entregarPalpite invalido", bruto);
                return clonarEstado(atual);
            }
            const novo = reduzirPalpite(atual, palpite);
            definir(novo);
            registrarHistorico({
                panoId: novo.pano?.panoId ?? null,
                rodada: novo.pano?.rodada ?? null,
                lat: novo.resposta?.lat ?? null,
                lng: novo.resposta?.lng ?? null,
                fonte: novo.resposta?.fonte ?? null,
                confianca: novo.resposta?.confianca ?? null,
                latencia_ms: novo.resposta?.latencia_ms ?? null,
                palpite: { lat: palpite.lat, lng: palpite.lng },
                distancia_m: novo.resposta?.ok && novo.resposta.lat !== null && novo.resposta.lng !== null
                    ? haversineM({ lat: novo.resposta.lat, lng: novo.resposta.lng }, { lat: palpite.lat, lng: palpite.lng })
                    : null,
                auto: palpite.auto ? "palpite-auto" : "palpite",
                motivo: null,
            });
            return clonarEstado(store.estado);
        }
        catch (erro) {
            return contarErroInterno("entregarPalpite", erro);
        }
    }
    function sanitizarFrame(evento) {
        const e = (evento !== null && typeof evento === "object" && !Array.isArray(evento)
            ? evento
            : {});
        return {
            ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : new Date().toISOString(),
            tipo: typeof e.tipo === "string" && e.tipo !== "" ? e.tipo.slice(0, 40) : "desconhecido",
            url: typeof e.url === "string" ? e.url.slice(0, 300) : null,
            status: typeof e.status === "number" && Number.isFinite(e.status) ? e.status : null,
        };
    }
    function entregarFrame(evento) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return clonarEstado(atual);
            if (config.diag.frames !== true)
                return clonarEstado(atual);
            frames.push(sanitizarFrame(evento));
            if (frames.length > 60)
                frames.splice(0, frames.length - 60);
            const novo = registrarFrame(atual);
            definir(novo);
            return clonarEstado(novo);
        }
        catch (erro) {
            return contarErroInterno("entregarFrame", erro);
        }
    }
    function exportarLog() {
        try {
            const linhas = historico.exportarJsonl();
            const texto = linhas === ""
                ? `${JSON.stringify({ ts: new Date().toISOString(), evento: "log-vazio" })}\n`
                : linhas;
            const baixou = doc ? baixarTexto(doc, "gg-core-log.jsonl", texto, "application/x-ndjson") : false;
            if (baixou) {
                registrarHistorico({ auto: "log-export", motivo: `${historico.tamanho} entradas` });
                ui?.mostrarInspecao(`log exportado: ${historico.tamanho} entradas (download)`);
                return;
            }
            let escreveu = null;
            try {
                const nav = globalThis.navigator;
                const w = nav?.clipboard?.writeText;
                if (typeof w === "function")
                    escreveu = w.call(nav?.clipboard, texto);
            }
            catch {
                escreveu = null;
            }
            if (escreveu !== null && typeof escreveu.then === "function") {
                escreveu.then(() => {
                    registrarHistorico({ auto: "log-export-clipboard", motivo: `${historico.tamanho} entradas` });
                    ui?.mostrarInspecao(`log exportado: ${historico.tamanho} entradas (clipboard)`);
                }, () => {
                    ui?.mostrarInspecao("falha ao exportar log (sem download/clipboard)");
                });
                return;
            }
            logar("exportar log falhou: sem download/clipboard");
            ui?.mostrarInspecao("falha ao exportar log (sem download/clipboard)");
        }
        catch (erro) {
            contarErroInterno("exportarLog", erro);
        }
    }
    function inspecionarSeletores() {
        try {
            if (!doc) {
                ui?.mostrarInspecao("inspecao: sem document");
                return;
            }
            const nos = doc.querySelectorAll("button,canvas,[data-testid]");
            const seletores = [];
            nos.forEach((no) => {
                if (seletores.length >= 80)
                    return;
                const el = no;
                const tag = el.tagName.toLowerCase();
                const id = el.id !== "" ? `#${el.id}` : "";
                const testid = el.getAttribute("data-testid");
                const classe = typeof el.className === "string" && el.className.trim() !== ""
                    ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}`
                    : "";
                seletores.push(`${tag}${id}${testid !== null ? `[data-testid="${testid}"]` : ""}${classe}`);
            });
            const texto = `seletores: ${nos.length} (button/canvas/[data-testid])` +
                (seletores.length > 0 ? `\n${seletores.join("\n")}` : "");
            ui?.mostrarInspecao(texto);
            registrarHistorico({ auto: "diag-sel", motivo: `${nos.length} seletores` });
            logar(`diag.sel: ${nos.length} seletores`);
        }
        catch (erro) {
            contarErroInterno("inspecionarSeletores", erro);
        }
    }
    function mostrarVersao() {
        try {
            ui?.mostrarInspecao(`${resumoVersoes()}\n${resumoAsar()}\nSteam AppID ${STEAM_APPID}`);
            registrarHistorico({ auto: "diag-version", motivo: "4 versoes + asar" });
        }
        catch (erro) {
            contarErroInterno("mostrarVersao", erro);
        }
    }
    function entregarGameState(frame) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return jogo ? resumoGameStateV2(jogo) : null;
            const novo = extrairGameStateV2(frame);
            if (novo === null)
                return jogo ? resumoGameStateV2(jogo) : null;
            jogo = mesclarGameStateV2(jogo, novo);
            render();
            return resumoGameStateV2(jogo);
        }
        catch (erro) {
            contarErroInterno("entregarGameState", erro);
            return jogo ? resumoGameStateV2(jogo) : null;
        }
    }
    function alternarPausaAutoplay() {
        pausadoPlay = !pausadoPlay;
        try {
            const motivo = pausadoPlay ? "F7: fila pausada" : "F7: fila retomada";
            definir(registrarAuto(store.estado, pausadoPlay ? "autoplay-pausado" : "autoplay-retomado", motivo));
            registrarHistorico({ auto: "autoplay-pausa", motivo });
        }
        catch (erro) {
            contarErroInterno("autoplay-pausa", erro);
        }
        return pausadoPlay;
    }
    function entregarOnboarding(entrada) {
        try {
            if (!entrada || typeof entrada !== "object")
                return;
            const e = entrada;
            if (typeof e.detectado === "boolean")
                onboardingDetectado = e.detectado;
            if (e.atualizacao === null || e.atualizacao === "") {
                onboardingAtualizacao = null;
            }
            else if (typeof e.atualizacao === "string" && e.atualizacao.trim() !== "" && e.atualizacao.length <= 40) {
                onboardingAtualizacao = e.atualizacao.trim();
            }
            if (e.statusUpdate === "sem" || e.statusUpdate === "erro" || e.statusUpdate === null)
                onboardingStatusUpdate = e.statusUpdate;
            render();
        }
        catch (erro) {
            contarErroInterno("entregarOnboarding", erro);
        }
    }
    function entregarAutoplay(entrada) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return resumoAutoplayHost ? { ...resumoAutoplayHost } : null;
            const resumo = sanitizarResumoAutoplay(entrada);
            if (resumo === null)
                return resumoAutoplayHost ? { ...resumoAutoplayHost } : null;
            resumoAutoplayHost = resumo;
            render();
            return { ...resumo };
        }
        catch (erro) {
            contarErroInterno("entregarAutoplay", erro);
            return null;
        }
    }
    function entregarEventoHud(entrada) {
        try {
            const atual = store.estado;
            if (!atual.ativo || atual.morto)
                return null;
            const ev = sanitizarEventoHud(entrada);
            if (ev === null)
                return null;
            eventoHud = ev;
            eventoHudSeq++;
            render();
            return { ...ev };
        }
        catch (erro) {
            contarErroInterno("entregarEventoHud", erro);
            return null;
        }
    }
    function aplicarPresetNaConfig(id) {
        if (store.estado.morto)
            return;
        try {
            cancelarAuto();
            const antesInjecao = config.cfg.injecao !== false;
            config = aplicarPreset(config, id);
            salvarConfig(storage, config);
            if ((config.cfg.injecao !== false) !== antesInjecao) {
                notificarInjecaoHost(config.cfg.injecao !== false);
            }
            render();
        }
        catch (erro) {
            contarErroInterno("aplicarPreset", erro);
        }
    }
    function copiarDiagnostico() {
        try {
            const texto = montarDiagnostico({
                estado: store.estado,
                config,
                autoplay: resumoAutoplayHost,
                pausadoAutoplay: pausadoPlay,
                historico: historico.listar(),
            });
            const falhou = () => {
                const baixou = doc ? baixarTexto(doc, "gg-diagnostico.txt", texto, "text/plain") : false;
                ui?.mostrarInspecao(baixou
                    ? "diagnostico salvo em gg-diagnostico.txt (sem clipboard)"
                    : "falha ao copiar diagnostico (sem clipboard/download)");
                if (baixou)
                    registrarHistorico({ auto: "diag-copia", motivo: "diagnostico (download)" });
            };
            let escreveu = null;
            try {
                const nav = globalThis.navigator;
                const w = nav?.clipboard?.writeText;
                if (typeof w === "function")
                    escreveu = w.call(nav?.clipboard, texto);
            }
            catch {
                escreveu = null;
            }
            if (escreveu !== null && typeof escreveu.then === "function") {
                escreveu.then(() => {
                    ui?.mostrarInspecao("diagnostico copiado para a area de transferencia");
                    registrarHistorico({ auto: "diag-copia", motivo: "diagnostico (clipboard)" });
                }, () => {
                    falhou();
                });
                return;
            }
            falhou();
        }
        catch (erro) {
            contarErroInterno("copiarDiagnostico", erro);
        }
    }
    function matar() {
        if (store.estado.morto)
            return;
        cancelarAuto();
        if (listener) {
            try {
                doc?.removeEventListener("keydown", listener, true);
            }
            catch {
                // listener já removido
            }
            listener = null;
        }
        try {
            ui?.remover();
        }
        catch {
            // host já removido
        }
        ui = null;
        definir(aplicarKill(store.estado));
    }
    const acoes = {
        setConfig(patch) {
            definirConfig(patch);
        },
        exportarLog,
        inspecionarSeletores,
        mostrarVersao,
        resetarConfig() {
            cancelarAuto();
            const antesInjecao = config.cfg.injecao !== false;
            config = clonarConfig(CONFIG_PADRAO);
            salvarConfig(storage, config);
            if ((config.cfg.injecao !== false) !== antesInjecao) {
                notificarInjecaoHost(config.cfg.injecao !== false);
            }
            render();
        },
        fecharPainel() {
            ui?.fechar();
        },
        kill: matar,
        capturarHotkey(id, tecla) {
            definirConfig({ [id]: tecla });
        },
        aplicarPreset(id) {
            aplicarPresetNaConfig(id);
        },
        alternarPausa() {
            alternarPausaAutoplay();
        },
        copiarDiagnostico,
        dicaExibida() {
            dicaHudPendente = false;
            marcarDicaVista(storage);
        },
        onboardingConcluido() {
            onboardingVisto = true;
            marcarOnboardingVisto(storage);
            render();
        },
        onboardingAcao(acao) {
            try {
                if (acao === "extensao") {
                    const texto = "extension\\dist — carregue em chrome://extensions (modo desenvolvedor) ou rode extensao.bat";
                    const nav = globalThis.navigator;
                    const w = nav?.clipboard?.writeText;
                    if (typeof w === "function")
                        void w.call(nav?.clipboard, texto);
                }
                else if (acao === "update") {
                    onboardingStatusUpdate = null;
                    const pedir = globalThis.__ggOnboardingHost;
                    let pediu = false;
                    if (typeof pedir === "function") {
                        try {
                            pediu = pedir("update") === true;
                        }
                        catch {
                            pediu = false;
                        }
                    }
                    if (!pediu)
                        onboardingStatusUpdate = "erro";
                    render();
                }
            }
            catch (erro) {
                contarErroInterno("onboardingAcao", erro);
            }
        },
    };
    if (doc) {
        try {
            ui = criarUi(doc, acoes, config);
            ui.atualizar(store.estado, config, {
                frames: 0,
                historico: [],
                eventoHud,
                eventoHudSeq,
                dicaHud: dicaHudPendente && store.estado.ativo && !store.estado.morto ? textoDicaHud(config) : null,
                onboarding: {
                    pendente: !onboardingVisto,
                    detectado: onboardingDetectado,
                    atualizacao: onboardingAtualizacao,
                    statusUpdate: onboardingStatusUpdate,
                },
            });
            listener = (evento) => {
                try {
                    if (store.estado.morto)
                        return;
                    const ev = evento;
                    // Tecla segurada (ex.: RShift) repete keydown; só a primeira pressionada vale.
                    if (ev.repeat)
                        return;
                    const tecla = teclaDoEvento(ev);
                    if (tecla === null)
                        return;
                    if (tecla === config.cfg.kill) {
                        ev.preventDefault();
                        ev.stopPropagation();
                        matar();
                        return;
                    }
                    if (tecla === config.cfg.hotkey) {
                        ev.preventDefault();
                        ev.stopPropagation();
                        ui?.alternar();
                        return;
                    }
                    if (ui?.estaCapturando())
                        return;
                    if (tecla === "F7") {
                        ev.preventDefault();
                        ev.stopPropagation();
                        alternarPausaAutoplay();
                        return;
                    }
                    if (tecla === "F3") {
                        ev.preventDefault();
                        ev.stopPropagation();
                        definirConfig({ "loc.on": config.loc.on !== true });
                        return;
                    }
                    if (tecla === "F4") {
                        ev.preventDefault();
                        ev.stopPropagation();
                        definirConfig({ "loc.hud": config.loc.hud !== true });
                    }
                }
                catch (erro) {
                    contarErroInterno("hotkey", erro);
                }
            };
            doc.addEventListener("keydown", listener, true);
        }
        catch (erro) {
            logar("falha ao montar UI", erro);
            try {
                ui?.remover();
            }
            catch {
                // UI parcial ja removida
            }
            ui = null;
        }
    }
    const api = {
        versao: VERSAO_CORE,
        get ativo() {
            return store.estado.ativo;
        },
        get morto() {
            return store.estado.morto;
        },
        entregarPano,
        entregarResposta,
        entregarOnde,
        entregarPistas,
        entregarIa,
        entregarPalpite,
        entregarFrame,
        registrarFrame: entregarFrame,
        estado() {
            try {
                return clonarEstado(store.estado);
            }
            catch {
                return store.estado;
            }
        },
        config() {
            return clonarConfig(config);
        },
        setConfig(patch) {
            try {
                return definirConfig(patch);
            }
            catch (erro) {
                contarErroInterno("setConfig", erro);
                return clonarConfig(config);
            }
        },
        abrirAba(id) {
            try {
                ui?.abrirAba(id);
            }
            catch {
                // UI removida
            }
        },
        abrir() {
            try {
                ui?.abrir();
            }
            catch {
                // UI removida
            }
        },
        fechar() {
            try {
                ui?.fechar();
            }
            catch {
                // UI removida
            }
        },
        toggle() {
            try {
                ui?.alternar();
            }
            catch {
                // UI removida
            }
        },
        kill: matar,
        get autoPins() {
            return filaAuto.map((p) => ({ ...p }));
        },
        consumirAutoPins() {
            return filaAuto.splice(0, filaAuto.length);
        },
        controles: [...IDS_CONTROLES],
        historico() {
            return historico.listar();
        },
        entregarGameState,
        gamestate() {
            return jogo ? resumoGameStateV2(jogo) : null;
        },
        entregarAutoplay,
        entregarEventoHud,
        pausadoAutoplay() {
            return pausadoPlay;
        },
        alternarPausaAutoplay,
        entregarOnboarding,
    };
    alvo.__GG_CORE__ = api;
    return api;
}
iniciarCore();
