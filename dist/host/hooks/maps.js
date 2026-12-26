/**
 * Fase 3: instrumentacao `google.maps` / `StreetViewPanorama` no main world.
 *
 * Instalado junto com os hooks compartilhados (host CDP + extensao). Envolve
 * os construtores no boot (antes do jogo criar os mapas), mantem um registro
 * limitado das instancias vivas em `window.__GG_MAPS__` e expoe leitura de
 * estado + projecao geografica <-> pixel + acoes diretas opt-in:
 *  - `Map`: centro/zoom/retangulo/div, `projetar`/`geoDePixel`, `setCenter`,
 *    `setZoom`, `arrastarMapa`, `restaurarMapa`;
 *  - `StreetViewPanorama`: panoId/pov/zoom/posicao/links, `pov`, `girar`,
 *    `setasPano` (setas projetadas na viewport), `irParaLink`, `zoomPanorama`.
 *
 * Chega tarde (API carregada depois do document_start) via getter/setter em
 * `google`/`google.maps`, wrapper de `importLibrary` e polling continuo
 * (rapido nos primeiros 30 s, depois lento) quando existe `document`. Tudo em
 * try/catch: nunca lanca nem muda o retorno das APIs do jogo. Browser-safe:
 * nao importa `node:*`, nao usa `process`.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { normalizarPanoIdFlexivel } from "../node-cdp/parse.js";
export const MAPS_MARCA = "__GG_MAPS__";
export const MAPS_VERSAO = 1;
const MAX_INSTANCIAS = 8;
const MAX_LINKS = 12;
const MIN_EMISSAO_MS = 250;
const INTERVALO_POLL_MS = 200;
const INTERVALO_POLL_LENTO_MS = 1000;
/** Janela inicial rapida (30 s); depois o polling segue lento ate a pagina descarregar. */
const TENTATIVAS_POLL_RAPIDO = 150;
const MAX_ESTADO_LINKS = 4;
function finito(v) {
    return typeof v === "number" && Number.isFinite(v);
}
function arred(v, casas = 4) {
    if (!Number.isFinite(v))
        return 0;
    const f = Math.pow(10, casas);
    return Math.round(v * f) / f;
}
function limitar(v, min, max) {
    return Math.min(max, Math.max(min, v));
}
function normHeading(h) {
    return ((h % 360) + 360) % 360;
}
function deltaHeading(a, b) {
    // menor diferenca angular entre a e b em [-180, 180)
    return normHeading(a - b + 180) - 180;
}
function yMercator(lat) {
    const rad = (lat * Math.PI) / 180;
    return (1 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / Math.PI) / 2;
}
function latDeMercator(y) {
    return (2 * Math.atan(Math.exp(Math.PI * (1 - 2 * y))) - Math.PI / 2) * (180 / Math.PI);
}
function chamar(obj, nome, args = []) {
    try {
        if (obj === null || obj === undefined)
            return undefined;
        const f = obj[nome];
        if (typeof f === "function")
            return f.apply(obj, args);
    }
    catch {
        // metodo ausente ou lancou: chamador usa fallback
    }
    return undefined;
}
function lerLatLng(valor) {
    if (valor === null || valor === undefined || typeof valor !== "object")
        return null;
    let lat;
    let lng;
    try {
        lat = typeof valor.lat === "function" ? valor.lat() : valor.lat;
        lng = typeof valor.lng === "function" ? valor.lng() : valor.lng;
    }
    catch {
        return null;
    }
    if (!finito(lat) || !finito(lng))
        return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180)
        return null;
    return { lat, lng };
}
function criarLatLng(win, lat, lng) {
    try {
        const C = win?.google?.maps?.LatLng;
        if (typeof C === "function")
            return new C(lat, lng);
    }
    catch {
        // cai no literal
    }
    return { lat, lng };
}
function lerRectEl(el) {
    try {
        if (el === null || el === undefined || typeof el.getBoundingClientRect !== "function")
            return null;
        const r = el.getBoundingClientRect();
        if (r === null || r === undefined)
            return null;
        const x = typeof r.x === "number" && Number.isFinite(r.x) ? r.x : typeof r.left === "number" ? r.left : NaN;
        const y = typeof r.y === "number" && Number.isFinite(r.y) ? r.y : typeof r.top === "number" ? r.top : NaN;
        const width = typeof r.width === "number" && Number.isFinite(r.width) ? r.width : NaN;
        const height = typeof r.height === "number" && Number.isFinite(r.height) ? r.height : NaN;
        if (!Number.isFinite(x) || !Number.isFinite(y) || !(width > 0) || !(height > 0))
            return null;
        if (width > 100_000 || height > 100_000)
            return null;
        return { x, y, width, height };
    }
    catch {
        return null;
    }
}
function rectValido(v) {
    if (v === null || v === undefined || typeof v !== "object")
        return null;
    const x = v.x;
    const y = v.y;
    const width = v.width;
    const height = v.height;
    if (!finito(x) || !finito(y) || !finito(width) || !finito(height) || !(width > 0) || !(height > 0))
        return null;
    return { x, y, width, height };
}
function rectCombina(rect, alvo) {
    if (rect === null)
        return false;
    const a = rectValido(alvo);
    if (a === null)
        return true;
    const tol = finito(alvo?.tolerancia) ? Math.max(0, Math.min(200, alvo.tolerancia)) : 8;
    return (Math.abs(rect.x - a.x) <= tol &&
        Math.abs(rect.y - a.y) <= tol &&
        Math.abs(rect.width - a.width) <= tol &&
        Math.abs(rect.height - a.height) <= tol);
}
function extrairPontoProjecao(p) {
    if (p === null || p === undefined || typeof p !== "object")
        return null;
    let x;
    let y;
    try {
        x = p.x;
        y = p.y;
    }
    catch {
        return null;
    }
    if (!finito(x) || !finito(y))
        return null;
    if (Math.abs(x) > 1_000_000 || Math.abs(y) > 1_000_000)
        return null;
    return { x, y };
}
function extrairLinks(obj) {
    let bruto;
    try {
        bruto = chamar(obj, "getLinks");
    }
    catch {
        bruto = undefined;
    }
    if (!Array.isArray(bruto))
        return [];
    const saida = [];
    const lim = Math.min(bruto.length, MAX_LINKS);
    for (let i = 0; i < lim; i++) {
        const item = bruto[i];
        if (item === null || item === undefined || typeof item !== "object")
            continue;
        const h = item.heading;
        if (!finito(h))
            continue;
        const link = { heading: arred(normHeading(h), 2) };
        const panoBruto = item.pano ?? item.panoId;
        const panoId = normalizarPanoIdFlexivel(panoBruto);
        if (panoId !== null)
            link.panoId = panoId;
        saida.push(link);
    }
    return saida;
}
/**
 * Cria a API `__GG_MAPS__` e instala o observador dos construtores. Devolve
 * `true` quando o registry esta ativo (mesmo que `google.maps` chegue depois).
 */
export function instalarMapsHook(opcoes) {
    const win = opcoes.win;
    const config = opcoes.config;
    const emitir = opcoes.emitir;
    if (!config.maps)
        return false;
    try {
        const existente = win[MAPS_MARCA];
        if (existente !== null && existente !== undefined && typeof existente === "object" && existente.instalado === true) {
            return true;
        }
    }
    catch {
        // janela bloqueada: tenta instalar
    }
    const instancias = [];
    const embrulhados = new WeakSet();
    const googleObservados = new WeakSet();
    const eventosInstalados = new WeakSet();
    const ultimaEmissao = new Map();
    let seq = 0;
    let timerPoll = null;
    let tentativasPoll = 0;
    let parado = false;
    let googleAtual = undefined;
    const instaladoEm = new Map();
    const chamarEmitir = (ev) => {
        try {
            emitir(ev);
        }
        catch {
            // transporte nunca derruba a pagina
        }
    };
    const emitirThrottled = (chave, ev, forcar = false) => {
        const agora = Date.now();
        const anterior = ultimaEmissao.get(chave);
        if (!forcar && anterior !== undefined && agora - anterior < MIN_EMISSAO_MS)
            return;
        ultimaEmissao.set(chave, agora);
        if (ultimaEmissao.size > 64) {
            for (const k of ultimaEmissao.keys()) {
                if (ultimaEmissao.size <= 32)
                    break;
                ultimaEmissao.delete(k);
            }
        }
        chamarEmitir(ev);
    };
    const rectDaInstancia = (inst) => {
        if (inst.tipo === "map") {
            const div = chamar(inst.obj, "getDiv");
            const r = lerRectEl(div);
            if (r !== null)
                return r;
        }
        const r = lerRectEl(inst.div);
        if (r !== null)
            return r;
        try {
            if (inst.div && inst.div.parentElement)
                return lerRectEl(inst.div.parentElement);
        }
        catch {
            // sem parent
        }
        return null;
    };
    const acharInstancia = (tipo, rectAlvo) => {
        const temAlvo = rectAlvo !== null && rectAlvo !== undefined;
        for (let i = instancias.length - 1; i >= 0; i--) {
            const inst = instancias[i];
            if (inst === undefined || inst.tipo !== tipo)
                continue;
            if (temAlvo && !rectCombina(rectDaInstancia(inst), rectAlvo))
                continue;
            return inst;
        }
        return null;
    };
    const lerPanoId = (obj) => {
        const bruto = chamar(obj, "getPano");
        if (typeof bruto !== "string" || bruto.trim() === "" || bruto.length > 512)
            return null;
        return normalizarPanoIdFlexivel(bruto);
    };
    const lerPov = (obj) => {
        const pov = chamar(obj, "getPov");
        if (pov === null || pov === undefined || typeof pov !== "object")
            return null;
        const heading = typeof pov.heading === "number" && Number.isFinite(pov.heading) ? pov.heading : null;
        const pitch = typeof pov.pitch === "number" && Number.isFinite(pov.pitch) ? pov.pitch : null;
        if (heading === null || pitch === null)
            return null;
        return { heading: normHeading(heading), pitch: limitar(pitch, -90, 90) };
    };
    const lerZoom = (obj) => {
        const z = chamar(obj, "getZoom");
        return finito(z) ? z : null;
    };
    const lerPosicao = (obj) => {
        return lerLatLng(chamar(obj, "getPosition"));
    };
    const lerCentro = (obj) => {
        return lerLatLng(chamar(obj, "getCenter"));
    };
    const estadoPanoramaDe = (inst) => {
        const pov = lerPov(inst.obj);
        const pos = lerPosicao(inst.obj);
        const rect = rectDaInstancia(inst);
        return {
            tipo: "panorama",
            panoId: lerPanoId(inst.obj),
            heading: pov !== null ? arred(pov.heading, 3) : null,
            pitch: pov !== null ? arred(pov.pitch, 3) : null,
            zoom: (() => {
                const z = lerZoom(inst.obj);
                return z !== null ? arred(z, 3) : null;
            })(),
            lat: pos !== null ? arred(pos.lat, 6) : null,
            lng: pos !== null ? arred(pos.lng, 6) : null,
            links: extrairLinks(inst.obj),
            rect,
        };
    };
    const estadoMapaDe = (inst) => {
        const centro = lerCentro(inst.obj);
        const z = lerZoom(inst.obj);
        return {
            tipo: "map",
            zoom: z !== null ? arred(z, 3) : null,
            lat: centro !== null ? arred(centro.lat, 6) : null,
            lng: centro !== null ? arred(centro.lng, 6) : null,
            rect: rectDaInstancia(inst),
        };
    };
    const emitirPanorama = (obj, evento, forcar = false) => {
        try {
            const panoId = lerPanoId(obj);
            const pov = lerPov(obj);
            const zoom = lerZoom(obj);
            const pos = lerPosicao(obj);
            if (evento === "pano") {
                if (panoId === null)
                    return;
                const ev = { tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId };
                if (pov !== null) {
                    ev.heading = arred(pov.heading, 2);
                    ev.pitch = arred(pov.pitch, 2);
                }
                if (zoom !== null)
                    ev.zoom = arred(zoom, 3);
                emitirThrottled(`panorama|pano|${panoId}`, ev, forcar);
                return;
            }
            if (evento === "links") {
                const links = extrairLinks(obj);
                const ev = { tipo: "mapa", tipoMapa: "panorama", evento: "links", links };
                if (panoId !== null)
                    ev.panoId = panoId;
                emitirThrottled(`panorama|links|${panoId ?? ""}`, ev, forcar);
                return;
            }
            if (evento === "posicao") {
                if (pos === null)
                    return;
                const ev = {
                    tipo: "mapa",
                    tipoMapa: "panorama",
                    evento: "posicao",
                    lat: arred(pos.lat, 6),
                    lng: arred(pos.lng, 6),
                };
                if (panoId !== null)
                    ev.panoId = panoId;
                emitirThrottled(`panorama|posicao|${panoId ?? ""}`, ev, forcar);
                return;
            }
            // pov
            if (pov === null && zoom === null)
                return;
            const ev = { tipo: "mapa", tipoMapa: "panorama", evento: "pov" };
            if (panoId !== null)
                ev.panoId = panoId;
            if (pov !== null) {
                ev.heading = arred(pov.heading, 2);
                ev.pitch = arred(pov.pitch, 2);
            }
            if (zoom !== null)
                ev.zoom = arred(zoom, 3);
            emitirThrottled(`panorama|pov|${panoId ?? ""}`, ev, forcar);
        }
        catch {
            // leitura da instancia nunca lanca
        }
    };
    const emitirMapa = (obj, evento, forcar = false) => {
        try {
            const centro = lerCentro(obj);
            const zoom = lerZoom(obj);
            if (centro === null && zoom === null)
                return;
            const ev = { tipo: "mapa", tipoMapa: "map", evento };
            if (centro !== null) {
                ev.lat = arred(centro.lat, 6);
                ev.lng = arred(centro.lng, 6);
            }
            if (zoom !== null)
                ev.zoom = arred(zoom, 3);
            emitirThrottled(`map|${evento}`, ev, forcar);
        }
        catch {
            // idem
        }
    };
    const instalarEventos = (obj, tipo) => {
        try {
            if (obj === null || obj === undefined || typeof obj !== "object")
                return;
            if (eventosInstalados.has(obj))
                return;
            eventosInstalados.add(obj);
            const on = (nome, cb) => {
                try {
                    const add = obj.addListener;
                    if (typeof add === "function") {
                        add.call(obj, nome, () => {
                            try {
                                cb();
                            }
                            catch {
                                // callback com erro e ignorado
                            }
                        });
                    }
                }
                catch {
                    // sem addListener
                }
            };
            if (tipo === "panorama") {
                on("pano_changed", () => {
                    emitirPanorama(obj, "pano");
                    emitirPanorama(obj, "links");
                });
                on("pov_changed", () => emitirPanorama(obj, "pov"));
                on("links_changed", () => emitirPanorama(obj, "links"));
                on("position_changed", () => emitirPanorama(obj, "posicao"));
                on("zoom_changed", () => emitirPanorama(obj, "pov"));
            }
            else {
                on("center_changed", () => emitirMapa(obj, "centro"));
                on("zoom_changed", () => emitirMapa(obj, "zoom"));
            }
        }
        catch {
            // sem listeners: ainda observa por estado sob demanda
        }
    };
    const registrarInstancia = (obj, tipo, primeiroArg) => {
        try {
            if (obj === null || obj === undefined || (typeof obj !== "object" && typeof obj !== "function"))
                return;
            const existente = instancias.find((i) => i.obj === obj && i.tipo === tipo);
            if (existente !== undefined)
                return;
            let div = null;
            if (primeiroArg !== null && primeiroArg !== undefined && typeof primeiroArg === "object") {
                div = primeiroArg;
            }
            else if (typeof primeiroArg === "string") {
                try {
                    const doc = win.document;
                    if (doc !== null && doc !== undefined && typeof doc.getElementById === "function") {
                        div = doc.getElementById(primeiroArg);
                    }
                }
                catch {
                    div = null;
                }
            }
            instancias.push({ tipo, obj, div, seq: ++seq });
            while (instancias.length > MAX_INSTANCIAS)
                instancias.shift();
            instalarEventos(obj, tipo);
            if (tipo === "panorama") {
                emitirPanorama(obj, "pano", true);
                emitirPanorama(obj, "links", true);
            }
            else {
                emitirMapa(obj, "centro", true);
                emitirMapa(obj, "zoom", true);
            }
        }
        catch {
            // registro e diagnostico; nunca quebra o construtor do jogo
        }
    };
    const embrulharConstrutor = (original, tipo) => {
        try {
            if (typeof original !== "function")
                return original;
            if (embrulhados.has(original))
                return original;
            let envolvido;
            if (typeof Proxy === "function" && typeof Reflect === "object" && typeof Reflect.construct === "function") {
                envolvido = new Proxy(original, {
                    construct(alvo, args, novoAlvo) {
                        const inst = Reflect.construct(alvo, args, novoAlvo ?? alvo);
                        registrarInstancia(inst, tipo, args[0]);
                        return inst;
                    },
                });
            }
            else {
                const Wrapper = function (...args) {
                    const inst = Reflect.construct(original, args);
                    registrarInstancia(inst, tipo, args[0]);
                    return inst;
                };
                try {
                    Wrapper.prototype = original.prototype;
                    Object.setPrototypeOf(Wrapper, original);
                }
                catch {
                    // segue sem estaticos
                }
                try {
                    Object.defineProperty(Wrapper, "name", { value: original.name, configurable: true });
                }
                catch {
                    // nome preservado apenas quando possivel
                }
                envolvido = Wrapper;
            }
            embrulhados.add(original);
            embrulhados.add(envolvido);
            try {
                Object.defineProperty(original, "__ggMapsWrapped", { value: true, configurable: true });
            }
            catch {
                // congelado: WeakSet basta
            }
            try {
                Object.defineProperty(envolvido, "__ggMapsWrapped", { value: true, configurable: true });
            }
            catch {
                // idem
            }
            return envolvido;
        }
        catch {
            return original;
        }
    };
    const embrulharImportLibrary = (maps) => {
        let original = null;
        try {
            original = maps.importLibrary;
            if (typeof original !== "function")
                return original;
            if (embrulhados.has(original))
                return original;
            let envolvido;
            if (typeof Proxy === "function" && typeof Reflect === "object" && typeof Reflect.apply === "function") {
                envolvido = new Proxy(original, {
                    apply(alvo, thisArg, args) {
                        const retorno = Reflect.apply(alvo, thisArg, args);
                        if (retorno !== null && retorno !== undefined && typeof retorno.then === "function") {
                            return retorno.then((valor) => {
                                instrumentarAposImport(valor);
                                return valor;
                            });
                        }
                        return retorno;
                    },
                });
            }
            else {
                envolvido = function (...args) {
                    const retorno = original.apply(this, args);
                    if (retorno !== null && retorno !== undefined && typeof retorno.then === "function") {
                        return retorno.then((valor) => {
                            instrumentarAposImport(valor);
                            return valor;
                        });
                    }
                    return retorno;
                };
            }
            embrulhados.add(original);
            embrulhados.add(envolvido);
            return envolvido;
        }
        catch {
            return original;
        }
    };
    const atualizarRecursos = () => {
        try {
            const g = win.google;
            const m = g !== undefined && g !== null ? g.maps : undefined;
            if (m === undefined || m === null)
                return;
            api.recursos.map = embrulhados.has(m.Map);
            api.recursos.panorama = embrulhados.has(m.StreetViewPanorama);
            api.recursos.importLibrary = embrulhados.has(m.importLibrary);
        }
        catch {
            // recursos ficam false ate instrumentar
        }
    };
    const instrumentarMaps = (maps) => {
        if (maps === null || maps === undefined || typeof maps !== "object")
            return false;
        let mudou = false;
        try {
            if (typeof maps.Map === "function" && !embrulhados.has(maps.Map)) {
                maps.Map = embrulharConstrutor(maps.Map, "map");
                mudou = true;
                if (!instaladoEm.get("map")) {
                    instaladoEm.set("map", true);
                    chamarEmitir({ tipo: "mapa", tipoMapa: "map", evento: "instalado", instancias: instancias.length });
                }
            }
        }
        catch {
            // Map congelado/nao gravavel
        }
        try {
            if (typeof maps.StreetViewPanorama === "function" && !embrulhados.has(maps.StreetViewPanorama)) {
                maps.StreetViewPanorama = embrulharConstrutor(maps.StreetViewPanorama, "panorama");
                mudou = true;
                if (!instaladoEm.get("panorama")) {
                    instaladoEm.set("panorama", true);
                    chamarEmitir({ tipo: "mapa", tipoMapa: "panorama", evento: "instalado", instancias: instancias.length });
                }
            }
        }
        catch {
            // StreetViewPanorama congelado/nao gravavel
        }
        try {
            if (typeof maps.importLibrary === "function" && !embrulhados.has(maps.importLibrary)) {
                maps.importLibrary = embrulharImportLibrary(maps);
                mudou = true;
            }
        }
        catch {
            // importLibrary nao gravavel
        }
        if (mudou)
            atualizarRecursos();
        return mudou;
    };
    function instrumentarAposImport(valor) {
        try {
            tentarInstrumentar();
        }
        catch {
            // segue
        }
        try {
            if (valor !== null && valor !== undefined && typeof valor === "object")
                instrumentarMaps(valor);
        }
        catch {
            // modulo imutavel
        }
    }
    const observarGoogle = (g) => {
        if (g === null || g === undefined || typeof g !== "object")
            return;
        if (g !== googleAtual)
            googleAtual = g;
        const jaObservado = googleObservados.has(g);
        let atualMaps;
        try {
            atualMaps = g.maps;
        }
        catch {
            atualMaps = undefined;
        }
        if (atualMaps !== undefined && atualMaps !== null)
            instrumentarMaps(atualMaps);
        if (jaObservado)
            return;
        googleObservados.add(g);
        try {
            const desc = Object.getOwnPropertyDescriptor(g, "maps");
            if (desc === undefined || desc.configurable === true) {
                let atual = atualMaps;
                Object.defineProperty(g, "maps", {
                    configurable: true,
                    enumerable: true,
                    get() {
                        return atual;
                    },
                    set(v) {
                        atual = v;
                        try {
                            instrumentarMaps(v);
                        }
                        catch {
                            // ignora
                        }
                    },
                });
            }
        }
        catch {
            // maps nao configuravel
        }
    };
    function tentarInstrumentar() {
        try {
            let g = googleAtual;
            if (g === undefined || g === null) {
                try {
                    g = win.google;
                }
                catch {
                    g = undefined;
                }
                if (g !== undefined && g !== null)
                    googleAtual = g;
            }
            if (g === undefined || g === null)
                return false;
            observarGoogle(g);
            let maps;
            try {
                maps = g.maps;
            }
            catch {
                maps = undefined;
            }
            if (maps === undefined || maps === null)
                return false;
            instrumentarMaps(maps);
            return true;
        }
        catch {
            return false;
        }
    }
    const embrulhouTudo = () => {
        try {
            const g = win.google;
            const maps = g !== undefined && g !== null ? g.maps : undefined;
            if (maps === undefined || maps === null)
                return false;
            const mapOk = typeof maps.Map !== "function" || embrulhados.has(maps.Map);
            const panoOk = typeof maps.StreetViewPanorama !== "function" || embrulhados.has(maps.StreetViewPanorama);
            return mapOk && panoOk && (typeof maps.Map === "function" || typeof maps.StreetViewPanorama === "function");
        }
        catch {
            return false;
        }
    };
    const agendarPoll = () => {
        if (parado || timerPoll !== null)
            return;
        try {
            if (win.document === null || win.document === undefined)
                return;
            if (typeof win.setTimeout !== "function")
                return;
            const intervalo = tentativasPoll < TENTATIVAS_POLL_RAPIDO ? INTERVALO_POLL_MS : INTERVALO_POLL_LENTO_MS;
            tentativasPoll++;
            timerPoll = win.setTimeout(() => {
                timerPoll = null;
                try {
                    tentarInstrumentar();
                    if (!embrulhouTudo())
                        agendarPoll();
                }
                catch {
                    // segue
                }
            }, intervalo);
        }
        catch {
            timerPoll = null;
        }
    };
    // Hook do construtor de projecao do mapa (Google Maps / Mercator).
    const projetarNoMapa = (inst, lat, lng) => {
        const rect = rectDaInstancia(inst);
        if (rect === null)
            return null;
        const centro = lerCentro(inst.obj);
        const zoom = lerZoom(inst.obj);
        if (!finito(lat) || !finito(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180)
            return null;
        let proj = undefined;
        try {
            proj = chamar(inst.obj, "getProjection");
        }
        catch {
            proj = undefined;
        }
        const candidatos = [];
        if (proj !== null && proj !== undefined && typeof proj === "object") {
            try {
                const LL = win?.google?.maps?.LatLng;
                if (typeof LL === "function")
                    candidatos.push(new LL(lat, lng));
            }
            catch {
                // sem LatLng
            }
            candidatos.push({ lat: () => lat, lng: () => lng });
            candidatos.push({ lat, lng });
        }
        for (const ll of candidatos) {
            for (const metodo of ["fromLatLngToContainerPixel", "fromLatLngToDivPixel"]) {
                try {
                    const f = proj?.[metodo];
                    if (typeof f !== "function")
                        continue;
                    const ponto = extrairPontoProjecao(f.call(proj, ll));
                    if (ponto === null)
                        continue;
                    const x = rect.x + ponto.x;
                    const y = rect.y + ponto.y;
                    if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 1_000_000 && Math.abs(y) < 1_000_000) {
                        return { x, y, fonte: metodo === "fromLatLngToContainerPixel" ? "projection-container" : "projection-div" };
                    }
                }
                catch {
                    // tenta proximo
                }
            }
            try {
                const fPoint = proj?.fromLatLngToPoint;
                const fFrom = proj?.fromPointToLatLng;
                if (typeof fPoint === "function" && typeof fFrom === "function" && centro !== null && zoom !== null) {
                    const p = extrairPontoProjecao(fPoint.call(proj, ll));
                    const pc = extrairPontoProjecao(fPoint.call(proj, criarLatLng(win, centro.lat, centro.lng)));
                    if (p !== null && pc !== null) {
                        const escala = Math.pow(2, zoom);
                        const x = rect.x + rect.width / 2 + (p.x - pc.x) * escala;
                        const y = rect.y + rect.height / 2 + (p.y - pc.y) * escala;
                        if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 1_000_000 && Math.abs(y) < 1_000_000) {
                            return { x, y, fonte: "projection-point" };
                        }
                    }
                }
            }
            catch {
                // tenta fallback
            }
        }
        if (centro === null || zoom === null)
            return null;
        try {
            const escala = 256 * Math.pow(2, zoom);
            if (!(escala > 0) || !Number.isFinite(escala))
                return null;
            const wx = (lng + 180) / 360;
            const wy = yMercator(lat);
            const cx = (centro.lng + 180) / 360;
            const cy = yMercator(centro.lat);
            let dx = wx - cx;
            if (dx > 0.5)
                dx -= 1;
            else if (dx < -0.5)
                dx += 1;
            const x = rect.x + rect.width / 2 + dx * escala;
            const y = rect.y + rect.height / 2 + (wy - cy) * escala;
            if (!Number.isFinite(x) || !Number.isFinite(y))
                return null;
            return { x, y, fonte: "mercator" };
        }
        catch {
            return null;
        }
    };
    const geoDePixelNoMapa = (inst, x, y) => {
        const rect = rectDaInstancia(inst);
        if (rect === null)
            return null;
        const centro = lerCentro(inst.obj);
        const zoom = lerZoom(inst.obj);
        let proj = undefined;
        try {
            proj = chamar(inst.obj, "getProjection");
        }
        catch {
            proj = undefined;
        }
        const px = x - rect.x;
        const py = y - rect.y;
        if (proj !== null && proj !== undefined && typeof proj === "object") {
            for (const metodo of ["fromContainerPixelToLatLng", "fromDivPixelToLatLng"]) {
                try {
                    const f = proj[metodo];
                    if (typeof f !== "function")
                        continue;
                    let ponto = { x: px, y: py };
                    try {
                        const P = win?.google?.maps?.Point;
                        if (typeof P === "function")
                            ponto = new P(px, py);
                    }
                    catch {
                        // literal
                    }
                    let r = lerLatLng(f.call(proj, ponto));
                    if (r === null) {
                        ponto = { x: px, y: py };
                        r = lerLatLng(f.call(proj, ponto));
                    }
                    if (r !== null)
                        return { lat: arred(r.lat, 6), lng: arred(r.lng, 6) };
                }
                catch {
                    // tenta proximo
                }
            }
            try {
                if (typeof proj.fromLatLngToPoint === "function" && typeof proj.fromPointToLatLng === "function" && centro !== null && zoom !== null) {
                    const pc = extrairPontoProjecao(proj.fromLatLngToPoint(criarLatLng(win, centro.lat, centro.lng)));
                    if (pc !== null) {
                        const escala = Math.pow(2, zoom);
                        const ponto = { x: pc.x + (px - rect.width / 2) / escala, y: pc.y + (py - rect.height / 2) / escala };
                        const r = lerLatLng(proj.fromPointToLatLng(ponto));
                        if (r !== null)
                            return { lat: arred(r.lat, 6), lng: arred(r.lng, 6) };
                    }
                }
            }
            catch {
                // fallback mercator
            }
        }
        if (centro === null || zoom === null)
            return null;
        try {
            const escala = 256 * Math.pow(2, zoom);
            if (!(escala > 0) || !Number.isFinite(escala))
                return null;
            const wx = (centro.lng + 180) / 360 + (x - (rect.x + rect.width / 2)) / escala;
            const wy = yMercator(centro.lat) + (y - (rect.y + rect.height / 2)) / escala;
            if (!Number.isFinite(wx) || !Number.isFinite(wy))
                return null;
            const lngBruto = wx * 360 - 180;
            const lng = ((((lngBruto + 180) % 360) + 360) % 360) - 180;
            const lat = limitar(latDeMercator(wy), -90, 90);
            if (!Number.isFinite(lat) || !Number.isFinite(lng))
                return null;
            return { lat: arred(lat, 6), lng: arred(lng, 6) };
        }
        catch {
            return null;
        }
    };
    const aplicarPov = (inst, pov) => {
        const atual = lerPov(inst.obj) ?? { heading: 0, pitch: 0 };
        let heading = atual.heading;
        let pitch = atual.pitch;
        let mexeu = false;
        if (pov !== null && pov !== undefined && typeof pov === "object") {
            if (finito(pov.heading)) {
                heading = normHeading(pov.heading);
                mexeu = true;
            }
            if (finito(pov.pitch)) {
                pitch = limitar(pov.pitch, -90, 90);
                mexeu = true;
            }
        }
        try {
            const setPov = inst.obj.setPov;
            if (typeof setPov !== "function")
                return false;
            setPov.call(inst.obj, { heading: arred(heading, 3), pitch: arred(pitch, 3) });
            return mexeu;
        }
        catch {
            return false;
        }
    };
    const api = {
        instalado: true,
        versao: MAPS_VERSAO,
        recursos: { map: false, panorama: false, importLibrary: false },
        estados() {
            const saida = [];
            for (const inst of instancias) {
                try {
                    saida.push(inst.tipo === "panorama" ? estadoPanoramaDe(inst) : estadoMapaDe(inst));
                }
                catch {
                    // instancia destruida
                }
            }
            return saida;
        },
        estado(tipo, rectAlvo) {
            try {
                const t = tipo === "map" ? "map" : tipo === "panorama" ? "panorama" : null;
                if (t === null) {
                    const ultima = instancias.length > 0 ? instancias[instancias.length - 1] : undefined;
                    if (ultima === undefined)
                        return null;
                    return ultima.tipo === "panorama" ? estadoPanoramaDe(ultima) : estadoMapaDe(ultima);
                }
                const inst = acharInstancia(t, rectAlvo);
                if (inst === null)
                    return null;
                return t === "panorama" ? estadoPanoramaDe(inst) : estadoMapaDe(inst);
            }
            catch {
                return null;
            }
        },
        panorama(rectAlvo) {
            try {
                const inst = acharInstancia("panorama", rectAlvo);
                if (inst === null)
                    return null;
                return estadoPanoramaDe(inst);
            }
            catch {
                return null;
            }
        },
        mapa(rectAlvo) {
            try {
                const inst = acharInstancia("map", rectAlvo);
                if (inst === null)
                    return null;
                return estadoMapaDe(inst);
            }
            catch {
                return null;
            }
        },
        estadoMapa(rectAlvo) {
            return api.mapa(rectAlvo);
        },
        projetar(lat, lng, rectAlvo) {
            try {
                if (!finito(lat) || !finito(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180)
                    return null;
                const inst = acharInstancia("map", rectAlvo);
                if (inst === null)
                    return null;
                const rect = rectDaInstancia(inst);
                if (rect === null)
                    return null;
                const bruto = projetarNoMapa(inst, lat, lng);
                if (bruto === null)
                    return null;
                const margem = Math.max(0, Math.min(1.5, Math.min(rect.width, rect.height) / 2 - 0.5));
                const x = limitar(bruto.x, rect.x + margem, rect.x + rect.width - margem);
                const y = limitar(bruto.y, rect.y + margem, rect.y + rect.height - margem);
                return {
                    x: arred(x, 3),
                    y: arred(y, 3),
                    clampado: bruto.x !== x || bruto.y !== y,
                    fonte: bruto.fonte,
                    rect,
                };
            }
            catch {
                return null;
            }
        },
        geoDePixel(x, y, rectAlvo) {
            try {
                if (!finito(x) || !finito(y))
                    return null;
                const inst = acharInstancia("map", rectAlvo);
                if (inst === null)
                    return null;
                return geoDePixelNoMapa(inst, x, y);
            }
            catch {
                return null;
            }
        },
        setCenter(lat, lng, rectAlvo) {
            try {
                if (!finito(lat) || !finito(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180)
                    return false;
                const inst = acharInstancia("map", rectAlvo);
                if (inst === null)
                    return false;
                const ll = criarLatLng(win, lat, lng);
                const f = inst.obj.setCenter;
                if (typeof f === "function") {
                    f.call(inst.obj, ll);
                    return true;
                }
                const p = inst.obj.panTo;
                if (typeof p === "function") {
                    p.call(inst.obj, ll);
                    return true;
                }
                return false;
            }
            catch {
                return false;
            }
        },
        setZoom(zoom, tipo, rectAlvo) {
            try {
                if (!finito(zoom))
                    return false;
                const t = tipo === "panorama" ? "panorama" : "map";
                const inst = acharInstancia(t, t === "map" ? rectAlvo : undefined);
                if (inst === null)
                    return false;
                const f = inst.obj.setZoom;
                if (typeof f !== "function")
                    return false;
                f.call(inst.obj, zoom);
                return true;
            }
            catch {
                return false;
            }
        },
        restaurarMapa(estado, rectAlvo) {
            try {
                if (estado === null || estado === undefined || typeof estado !== "object")
                    return false;
                const zoom = estado.zoom;
                const lat = estado.lat;
                const lng = estado.lng;
                if (!finito(zoom) || !finito(lat) || !finito(lng))
                    return false;
                if (!api.setZoom(zoom, "map", rectAlvo))
                    return false;
                if (!api.setCenter(lat, lng, rectAlvo))
                    return false;
                const lido = api.estadoMapa(rectAlvo);
                if (lido === null)
                    return false;
                if (lido.zoom === null || Math.abs(lido.zoom - zoom) > 0.05)
                    return false;
                if (lido.lat === null || lido.lng === null)
                    return false;
                return Math.abs(lido.lat - lat) <= 0.001 && Math.abs(lido.lng - lng) <= 0.001;
            }
            catch {
                return false;
            }
        },
        zoomMapa(deltaY, rectAlvo) {
            try {
                if (!finito(deltaY) || deltaY === 0)
                    return false;
                const inst = acharInstancia("map", rectAlvo);
                if (inst === null)
                    return false;
                const atual = lerZoom(inst.obj);
                if (atual === null)
                    return false;
                const passo = deltaY < 0 ? 1 : -1;
                const alvo = limitar(Math.round(atual) + passo, 0, 22);
                if (alvo === Math.round(atual))
                    return false;
                const f = inst.obj.setZoom;
                if (typeof f !== "function")
                    return false;
                f.call(inst.obj, alvo);
                return true;
            }
            catch {
                return false;
            }
        },
        arrastarMapa(dx, dy, rectAlvo) {
            try {
                if (!finito(dx) || !finito(dy))
                    return false;
                const inst = acharInstancia("map", rectAlvo);
                if (inst === null)
                    return false;
                const rect = rectDaInstancia(inst);
                if (rect === null)
                    return false;
                const novoCentro = geoDePixelNoMapa(inst, rect.x + rect.width / 2 - dx, rect.y + rect.height / 2 - dy);
                if (novoCentro === null)
                    return false;
                const f = inst.obj.setCenter;
                if (typeof f !== "function")
                    return false;
                f.call(inst.obj, criarLatLng(win, novoCentro.lat, novoCentro.lng));
                return true;
            }
            catch {
                return false;
            }
        },
        pov(pov, rectAlvo) {
            try {
                if (pov === null || pov === undefined || typeof pov !== "object")
                    return false;
                const inst = acharInstancia("panorama", rectAlvo);
                if (inst === null)
                    return false;
                let ok = false;
                try {
                    if (finito(pov.heading) || finito(pov.pitch))
                        ok = aplicarPov(inst, pov) || ok;
                }
                catch {
                    // tenta zoom
                }
                try {
                    if (finito(pov.zoom)) {
                        const f = inst.obj.setZoom;
                        if (typeof f === "function") {
                            f.call(inst.obj, limitar(pov.zoom, -5, 25));
                            ok = true;
                        }
                    }
                }
                catch {
                    // zoom falhou
                }
                return ok;
            }
            catch {
                return false;
            }
        },
        girar(deltaHeading, deltaPitch = 0, rectAlvo) {
            try {
                if (!finito(deltaHeading) || !finito(deltaPitch))
                    return false;
                const inst = acharInstancia("panorama", rectAlvo);
                if (inst === null)
                    return false;
                const atual = lerPov(inst.obj);
                if (atual === null)
                    return false;
                const alvo = {
                    heading: normHeading(atual.heading + deltaHeading),
                    pitch: limitar(atual.pitch + deltaPitch, -90, 90),
                };
                const setPov = inst.obj.setPov;
                if (typeof setPov !== "function")
                    return false;
                setPov.call(inst.obj, { heading: arred(alvo.heading, 3), pitch: arred(alvo.pitch, 3) });
                return true;
            }
            catch {
                return false;
            }
        },
        zoomPanorama(delta, rectAlvo) {
            try {
                if (!finito(delta) || delta === 0)
                    return false;
                const inst = acharInstancia("panorama", rectAlvo);
                if (inst === null)
                    return false;
                const atual = lerZoom(inst.obj) ?? 0;
                const alvo = limitar(atual + delta, -5, 25);
                const f = inst.obj.setZoom;
                if (typeof f !== "function")
                    return false;
                f.call(inst.obj, alvo);
                return true;
            }
            catch {
                return false;
            }
        },
        links(rectAlvo) {
            try {
                const inst = acharInstancia("panorama", rectAlvo);
                if (inst === null)
                    return [];
                return extrairLinks(inst.obj);
            }
            catch {
                return [];
            }
        },
        irParaLink(escolha, rectAlvo) {
            try {
                const inst = acharInstancia("panorama", rectAlvo);
                if (inst === null)
                    return false;
                const bruto = chamar(inst.obj, "getLinks");
                if (!Array.isArray(bruto))
                    return false;
                let alvo = null;
                if (typeof escolha === "number" && Number.isInteger(escolha)) {
                    alvo = bruto[escolha] ?? null;
                }
                else if (typeof escolha === "string") {
                    const panoAlvo = normalizarPanoIdFlexivel(escolha);
                    alvo = bruto.find((l) => {
                        if (l === null || l === undefined)
                            return false;
                        return normalizarPanoIdFlexivel(l.pano ?? l.panoId) === panoAlvo;
                    }) ?? null;
                }
                if (alvo === null)
                    return false;
                const panoId = normalizarPanoIdFlexivel(alvo.pano ?? alvo.panoId);
                if (panoId === null)
                    return false;
                const setPano = inst.obj.setPano;
                if (typeof setPano !== "function")
                    return false;
                setPano.call(inst.obj, panoId);
                return true;
            }
            catch {
                return false;
            }
        },
        setasPano(rectAlvo) {
            try {
                const inst = acharInstancia("panorama", rectAlvo);
                if (inst === null)
                    return [];
                const rect = rectDaInstancia(inst);
                if (rect === null)
                    return [];
                const pov = lerPov(inst.obj);
                if (pov === null)
                    return [];
                const zoom = lerZoom(inst.obj) ?? 0;
                const hfov = limitar(90 / Math.pow(2, zoom), 12, 175);
                const links = extrairLinks(inst.obj);
                if (links.length === 0)
                    return [];
                const meioFov = (hfov / 2) * (Math.PI / 180);
                const denominador = Math.tan(meioFov);
                if (!(denominador > 0))
                    return [];
                const focal = rect.width / 2 / denominador;
                const pitchRad = limitar((pov.pitch * Math.PI) / 180, -1.3, 1.3);
                const yHorizonte = rect.y + rect.height / 2 + focal * Math.tan(pitchRad) + rect.height * 0.04;
                const saida = [];
                for (const link of links) {
                    const delta = deltaHeading(link.heading, pov.heading);
                    if (Math.abs(delta) >= hfov * 0.46)
                        continue;
                    const rad = (delta * Math.PI) / 180;
                    const t = Math.tan(rad);
                    const xBruto = rect.x + rect.width / 2 + (t / denominador) * (rect.width / 2);
                    const yBruto = yHorizonte;
                    const margemX = Math.min(16, rect.width * 0.1);
                    const margemY = Math.min(16, rect.height * 0.1);
                    const x = limitar(xBruto, rect.x + margemX, rect.x + rect.width - margemX);
                    const y = limitar(yBruto, rect.y + margemY, rect.y + rect.height - margemY);
                    saida.push({
                        x: Math.round(x),
                        y: Math.round(y),
                        heading: link.heading,
                        panoId: link.panoId ?? null,
                        label: "Go (maps)",
                        delta: Math.abs(delta),
                    });
                }
                saida.sort((a, b) => a.delta - b.delta);
                return saida.slice(0, MAX_ESTADO_LINKS).map((s) => ({
                    x: s.x,
                    y: s.y,
                    heading: s.heading,
                    panoId: s.panoId,
                    label: s.label,
                }));
            }
            catch {
                return [];
            }
        },
        rect(tipo, rectAlvo) {
            try {
                const t = tipo === "panorama" ? "panorama" : "map";
                const inst = acharInstancia(t, rectAlvo);
                if (inst === null)
                    return null;
                return rectDaInstancia(inst);
            }
            catch {
                return null;
            }
        },
        instancias() {
            try {
                return instancias.map((i) => ({ tipo: i.tipo, rect: rectDaInstancia(i) }));
            }
            catch {
                return [];
            }
        },
    };
    try {
        win[MAPS_MARCA] = api;
    }
    catch {
        // janela congelada: segue sem registry
    }
    // Captura `google` caso o script do Maps atribua a janela depois do boot.
    try {
        const desc = typeof win.google === "undefined" ? undefined : Object.getOwnPropertyDescriptor(win, "google");
        const podeAcessor = desc === undefined || desc.configurable === true;
        if (podeAcessor) {
            try {
                googleAtual = win.google;
            }
            catch {
                googleAtual = undefined;
            }
            if (googleAtual !== undefined && googleAtual !== null) {
                observarGoogle(googleAtual);
            }
            try {
                Object.defineProperty(win, "google", {
                    configurable: true,
                    enumerable: true,
                    get() {
                        return googleAtual;
                    },
                    set(v) {
                        googleAtual = v;
                        try {
                            if (v !== null && v !== undefined && typeof v === "object")
                                observarGoogle(v);
                            else
                                tentarInstrumentar();
                        }
                        catch {
                            // ignora
                        }
                    },
                });
            }
            catch {
                // propriedade nao configuravel: polling cobre
            }
        }
    }
    catch {
        // acesso a janela bloqueado
    }
    tentarInstrumentar();
    atualizarRecursos();
    if (!embrulhouTudo())
        agendarPoll();
    try {
        win.__ggMapsParar = () => {
            parado = true;
            if (timerPoll !== null && typeof win.clearTimeout === "function") {
                try {
                    win.clearTimeout(timerPoll);
                }
                catch {
                    // ignora
                }
                timerPoll = null;
            }
        };
    }
    catch {
        // limpeza opcional
    }
    return true;
}
