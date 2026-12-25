/**
 * Fase 2: interceptacao `Fetch.enable` do CDP.
 *
 * Modulo puro (sem I/O): allowlist de dominios/rotas do jogo e de metadados
 * do Maps (nunca `*`), montagem dos padroes por estagio (Response/Request),
 * bloqueio configuravel de telemetria/scripts de terceiros, reescrita gated
 * por flag de pesquisa e extracao de metadados (lat/lng/pais/rodada) das
 * respostas capturadas.
 *
 * O host usa este modulo para:
 *  - habilitar `Fetch.enable` apenas com padroes explicitos;
 *  - continuar (fail-safe) qualquer requisicao pausada fora da allowlist ou
 *    em timeout/erro, sem nunca travar o jogo;
 *  - preferir lat/lng/pais da resposta de metadados ao fallback do Resolver.
 */
import { extrairCoordenadasRotaB } from "../../resolver/metadata-client.js";
import { extrairMetaDaRodada, extrairPanoIdDeUrl, extrairPanoIdsDeTexto, normalizarPanoIdFlexivel, } from "./parse.js";
/** Teto de corpo analisado numa resposta capturada pelo Fetch.enable. */
export const MAX_CORPO_FETCH = 1_000_000;
/** Timeout padrao (ms) para auto-continuar uma requisicao pausada. */
export const FETCH_HOLD_TIMEOUT_PADRAO_MS = 2500;
export const FETCH_HOLD_TIMEOUT_MIN_MS = 200;
export const FETCH_HOLD_TIMEOUT_MAX_MS = 30_000;
/** Confianca atribuida a resposta montada a partir de metadados do jogo. */
export const CONFIANCA_METADATA_FETCH = 0.97;
const HOSTS_JOGO = [
    /(^|\.)geoguessr\.com$/i,
    /(^|\.)openguessr\.com$/i,
    /(^|\.)worldguessr\.com$/i,
    /(^|\.)freeguessr\.com$/i,
    /(^|\.)guesswhereyouare\.(?:com|info)$/i,
    /(^|\.)geotastic\.net$/i,
];
const HOSTS_CLONE = [
    /(^|\.)openguessr\.com$/i,
    /(^|\.)worldguessr\.com$/i,
    /(^|\.)freeguessr\.com$/i,
    /(^|\.)guesswhereyouare\.(?:com|info)$/i,
    /(^|\.)geotastic\.net$/i,
];
/** Rotas de API do jogo (allowlist de caminho; nada de prefixo generico `*`). */
const ROTAS_API_JOGO = [
    /^\/api\/(?:v\d+\/)?(?:games?|duels?|rounds?|challenges?|dailies|daily|matches?|multiplayer|competitions?|location-health|streaks?|guess|guesses|panoramas?|streetview|metadata)(?:\/|$)/i,
    /^\/(?:game|round|duel|match|challenge|location-health|panorama|streetview|pano|getPanorama)(?:\/|$)/i,
];
const PADROES_OBSERVACAO_FETCH = [
    { urlPattern: "https://geoguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://*.geoguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://www.geoguessr.com/location-health/*", requestStage: "Response" },
    { urlPattern: "https://www.geoguessr.com/getPanorama*", requestStage: "Response" },
    { urlPattern: "https://www.geoguessr.com/duel/*", requestStage: "Response" },
    { urlPattern: "https://www.geoguessr.com/round/*", requestStage: "Response" },
    { urlPattern: "https://www.geoguessr.com/challenge/*", requestStage: "Response" },
    { urlPattern: "https://openguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://*.openguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://worldguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://*.worldguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://freeguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://*.freeguessr.com/api/*", requestStage: "Response" },
    { urlPattern: "https://geotastic.net/api/*", requestStage: "Response" },
    { urlPattern: "https://*.geotastic.net/api/*", requestStage: "Response" },
    { urlPattern: "https://guesswhereyouare.com/api/*", requestStage: "Response" },
    { urlPattern: "https://*.guesswhereyouare.com/api/*", requestStage: "Response" },
    { urlPattern: "https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata", requestStage: "Response" },
    { urlPattern: "https://maps.googleapis.com/maps/api/streetview/metadata*", requestStage: "Response" },
    { urlPattern: "https://www.google.com/maps/photometa/v1*", requestStage: "Response" },
    { urlPattern: "https://maps.google.com/maps/photometa/v1*", requestStage: "Response" },
];
const PADROES_TELEMETRIA_FETCH = [
    { urlPattern: "https://www.googletagmanager.com/gtag/js*", requestStage: "Request" },
    { urlPattern: "https://www.googletagmanager.com/gtm.js*", requestStage: "Request" },
    { urlPattern: "https://www.google-analytics.com/*", requestStage: "Request" },
    { urlPattern: "https://region1.google-analytics.com/*", requestStage: "Request" },
    { urlPattern: "https://analytics.google.com/*", requestStage: "Request" },
    { urlPattern: "https://*.sentry.io/*", requestStage: "Request" },
    { urlPattern: "https://*.hotjar.com/*", requestStage: "Request" },
    { urlPattern: "https://*.clarity.ms/*", requestStage: "Request" },
    { urlPattern: "https://connect.facebook.net/*", requestStage: "Request" },
    { urlPattern: "https://www.facebook.com/tr*", requestStage: "Request" },
    { urlPattern: "https://*.doubleclick.net/*", requestStage: "Request" },
];
const PADROES_SCRIPTS_FETCH = [
    { urlPattern: "https://pagead2.googlesyndication.com/pagead/js/*", requestStage: "Request" },
    { urlPattern: "https://*.googlesyndication.com/*", requestStage: "Request" },
    { urlPattern: "https://*.doubleclick.net/*", requestStage: "Request" },
    { urlPattern: "https://connect.facebook.net/*", requestStage: "Request" },
    { urlPattern: "https://*.adnxs.com/*", requestStage: "Request" },
    { urlPattern: "https://*.taboola.com/*", requestStage: "Request" },
];
function textoLimpo(v, max) {
    if (typeof v !== "string")
        return null;
    const t = v.trim();
    if (t === "" || t.length > max)
        return null;
    return t;
}
function booleano(v) {
    return v === true;
}
/** Valida um padrao de bloqueio personalizado: URL http(s) com host concreto. */
export function padraoBloqueioValido(padrao) {
    const t = textoLimpo(padrao, 300);
    if (t === null || /\s/.test(t))
        return null;
    if (!/^https?:\/\//i.test(t))
        return null;
    if (t === "*" || /^\*:\/\/\*\/?\*?$/.test(t))
        return null;
    const semEsquema = t.replace(/^https?:\/\//i, "");
    const host = (semEsquema.split("/", 1)[0] ?? "").toLowerCase();
    if (host === "" || host === "*" || host === "*.*")
        return null;
    if (!/^(?:\*\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(host))
        return null;
    return t;
}
function normalizarReescritas(reescrever, mapa) {
    if (!reescrever || mapa === null || mapa === undefined || typeof mapa !== "object")
        return [];
    const saida = [];
    for (const [origemBruta, destinoBruto] of Object.entries(mapa)) {
        if (saida.length >= 16)
            break;
        const origem = textoLimpo(origemBruta, 500);
        const destino = textoLimpo(destinoBruto, 500);
        if (origem === null || destino === null)
            continue;
        if (!urlPermitidaFetch(origem) || !urlPermitidaFetch(destino))
            continue;
        if (origem === destino)
            continue;
        saida.push({ origem, destino });
    }
    return saida;
}
export function configFetchHost(opcoes = {}) {
    const bruto = opcoes.timeoutMs;
    const timeoutMs = typeof bruto === "number" && Number.isFinite(bruto)
        ? Math.max(FETCH_HOLD_TIMEOUT_MIN_MS, Math.min(FETCH_HOLD_TIMEOUT_MAX_MS, Math.trunc(bruto)))
        : FETCH_HOLD_TIMEOUT_PADRAO_MS;
    const reescrever = booleano(opcoes.reescrever);
    const urls = [];
    if (Array.isArray(opcoes.urlsBloqueadas)) {
        for (const item of opcoes.urlsBloqueadas) {
            if (urls.length >= 32)
                break;
            const valido = padraoBloqueioValido(item);
            if (valido !== null && !urls.includes(valido))
                urls.push(valido);
        }
    }
    return {
        observar: opcoes.observar !== false,
        bloquearTelemetria: booleano(opcoes.bloquearTelemetria),
        bloquearScripts: booleano(opcoes.bloquearScripts),
        reescrever,
        reescritas: normalizarReescritas(reescrever, opcoes.reescritas),
        urlsBloqueadas: urls,
        timeoutMs,
    };
}
/** Origem + path (sem query/hash) para logs e eventos; nunca carrega token. */
export function urlSanitizadaFetch(url) {
    if (typeof url !== "string")
        return "";
    try {
        const u = new URL(url);
        return `${u.origin}${u.pathname}`.slice(0, 240);
    }
    catch {
        return url.split(/[?#]/, 1)[0]?.slice(0, 240) ?? "";
    }
}
function hostDeUrl(url) {
    if (typeof url !== "string" || url === "" || url.length > 2048)
        return null;
    let u;
    try {
        u = new URL(url);
    }
    catch {
        return null;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:")
        return null;
    return { host: u.hostname.toLowerCase(), path: u.pathname };
}
function ehHostJogo(host) {
    return HOSTS_JOGO.some((re) => re.test(host));
}
function ehHostMapsMetadata(host, path) {
    if (host === "maps.googleapis.com") {
        return (/^\/\$rpc\/google\.internal\.maps\.mapsjs\.v1\.MapsJsInternalService\/GetMetadata$/i.test(path) ||
            /^\/maps\/api\/streetview\/metadata$/i.test(path));
    }
    if (host === "www.google.com" || host === "maps.google.com") {
        return /^\/maps\/photometa\/v1$/i.test(path);
    }
    return false;
}
/** Allowlist de observacao: dominios do jogo/clones e rotas de API/metadados. */
export function urlPermitidaFetch(url) {
    const parsed = hostDeUrl(url);
    if (parsed === null)
        return false;
    const { host, path } = parsed;
    if (ehHostMapsMetadata(host, path))
        return true;
    if (ehHostJogo(host) && ROTAS_API_JOGO.some((re) => re.test(path)))
        return true;
    return false;
}
/** Host do jogo ou endpoint de metadados do Maps (nunca bloqueado pelas flags). */
export function hostProtegidoFetch(url) {
    const parsed = hostDeUrl(url);
    if (parsed === null)
        return false;
    if (ehHostMapsMetadata(parsed.host, parsed.path))
        return true;
    return HOSTS_JOGO.some((re) => re.test(parsed.host));
}
function escaparRegex(texto) {
    return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
/** Casa uma URL absoluta contra um padrao com `*` (glob) — nunca padrao solto. */
export function urlCasaPadraoFetch(padrao, url) {
    const p = padraoBloqueioValido(padrao);
    if (p === null || typeof url !== "string" || url.length > 2048)
        return false;
    const partes = p.split("*").map(escaparRegex);
    try {
        return new RegExp(`^${partes.join(".*")}$`).test(url);
    }
    catch {
        return false;
    }
}
/** Monta os padroes explicitos do `Fetch.enable` (nunca um `*` solto). */
export function montarPadroesFetch(cfg) {
    const saida = [];
    const vistos = new Set();
    const adicionar = (p) => {
        if (p.urlPattern === "*" || p.urlPattern === "*://*/*")
            return;
        const chave = `${p.requestStage}|${p.urlPattern}`;
        if (vistos.has(chave))
            return;
        vistos.add(chave);
        saida.push(p);
    };
    if (cfg.observar) {
        for (const p of PADROES_OBSERVACAO_FETCH)
            adicionar(p);
    }
    if (cfg.bloquearTelemetria) {
        for (const p of PADROES_TELEMETRIA_FETCH)
            adicionar(p);
    }
    if (cfg.bloquearScripts) {
        for (const p of PADROES_SCRIPTS_FETCH)
            adicionar(p);
    }
    for (const u of cfg.urlsBloqueadas) {
        adicionar({ urlPattern: u, requestStage: "Request" });
    }
    if (cfg.reescrever) {
        for (const r of cfg.reescritas) {
            adicionar({ urlPattern: r.origem, requestStage: "Request" });
        }
    }
    return saida;
}
/** Decide se uma URL pausada deve ser bloqueada (telemetria/script/custom). */
export function deveBloquearFetch(url, cfg) {
    if (!cfg.bloquearTelemetria && !cfg.bloquearScripts && cfg.urlsBloqueadas.length === 0)
        return false;
    const parsed = hostDeUrl(url);
    if (parsed === null)
        return false;
    // Nunca bloqueia o jogo, clones ou metadados do Maps.
    if (hostProtegidoFetch(url))
        return false;
    const padroes = [];
    if (cfg.bloquearTelemetria) {
        for (const p of PADROES_TELEMETRIA_FETCH)
            padroes.push(p.urlPattern);
    }
    if (cfg.bloquearScripts) {
        for (const p of PADROES_SCRIPTS_FETCH)
            padroes.push(p.urlPattern);
    }
    for (const u of cfg.urlsBloqueadas)
        padroes.push(u);
    for (const p of padroes) {
        if (urlCasaPadraoFetch(p, url))
            return true;
    }
    return false;
}
/**
 * Reescrita research-only: so retorna destino quando `cfg.reescrever` esta
 * ligado, a origem casa exatamente um mapa valido e destino/origem estao na
 * allowlist de observacao.
 */
export function reescritaPermitidaFetch(url, cfg) {
    if (!cfg.reescrever)
        return null;
    if (!urlPermitidaFetch(url))
        return null;
    for (const r of cfg.reescritas) {
        if (r.origem !== url)
            continue;
        if (!urlPermitidaFetch(r.destino))
            return null;
        if (r.destino === url)
            return null;
        return r.destino;
    }
    return null;
}
const CAMPOS_LAT_PAIS = new Set([
    "countrycode",
    "country_code",
    "country",
    "pais",
    "pais_codigo",
    "paiscodigo",
    "countryiso",
    "iso_country",
]);
const CAMPOS_LAT = new Set(["lat", "latitude", "latitud"]);
const CAMPOS_LNG = new Set(["lng", "lon", "longitude", "long", "longitud"]);
function numeroCoordenada(v) {
    if (typeof v === "number")
        return Number.isFinite(v) ? v : null;
    if (typeof v === "string") {
        const t = v.trim();
        if (!/^-?\d+(?:\.\d+)?$/.test(t))
            return null;
        const n = Number(t);
        return Number.isFinite(n) ? n : null;
    }
    return null;
}
export function latValida(v) {
    const n = numeroCoordenada(v);
    return n !== null && n >= -90 && n <= 90 ? n : null;
}
export function lngValida(v) {
    const n = numeroCoordenada(v);
    return n !== null && n >= -180 && n <= 180 ? n : null;
}
function limparCorpoXssi(texto) {
    let t = texto.replace(/^\uFEFF/, "").trimStart();
    if (t.startsWith(")]}'")) {
        const nl = t.indexOf("\n");
        if (nl !== -1)
            t = t.slice(nl + 1);
        else
            t = t.slice(4).replace(/^,\s*/, "");
    }
    return t;
}
/** PanoId presente na URL/postData de uma requisicao de metadados. */
export function extrairPanoIdDaRequisicaoFetch(url, postData) {
    const porUrl = extrairPanoIdDeUrl(url);
    if (porUrl !== null)
        return porUrl;
    if (typeof url === "string") {
        try {
            const u = new URL(url);
            if (/\/maps\/photometa\/v1$/i.test(u.pathname)) {
                const pb = u.searchParams.get("pb") ?? "";
                const m = /!2s([A-Za-z0-9_-]{22})/.exec(pb);
                if (m !== null) {
                    const pano = normalizarPanoIdFlexivel(m[1]);
                    if (pano !== null)
                        return pano;
                }
            }
        }
        catch {
            /* URL atipica */
        }
    }
    if (typeof postData !== "string" || postData === "")
        return null;
    const porTexto = extrairPanoIdsDeTexto(postData, 1);
    if (porTexto.length > 0)
        return porTexto[0] ?? null;
    // Corpo RPC do GetMetadata: `[[[2,"<panoId>"]]]`.
    const m = /["']([A-Za-z0-9_-]{22})["']/.exec(postData);
    if (m !== null && /GetMetadata|photometa/i.test(url)) {
        return normalizarPanoIdFlexivel(m[1]);
    }
    return null;
}
/**
 * Extrai metadados de uma resposta JSON ou RPC anti-XSSI do Maps/jogo.
 * Devolve `null` quando o corpo nao tem nenhum campo util.
 */
export function extrairMetadataResposta(texto, contexto = null) {
    if (typeof texto !== "string" || texto === "" || texto.length > MAX_CORPO_FETCH)
        return null;
    const limpo = limparCorpoXssi(texto);
    let json = null;
    let parseou = false;
    if (limpo !== "" && (limpo[0] === "{" || limpo[0] === "[")) {
        try {
            json = JSON.parse(limpo);
            parseou = true;
        }
        catch {
            parseou = false;
        }
    }
    const rpc = extrairCoordenadasRotaB(texto);
    let lat = rpc !== null ? latValida(rpc.lat) : null;
    let lng = rpc !== null ? lngValida(rpc.lng) : null;
    let pais = rpc !== null && typeof rpc.pais === "string" && /^[A-Z]{2}$/.test(rpc.pais) ? rpc.pais : null;
    if (parseou && json !== null && typeof json === "object") {
        let nos = 0;
        const visitar = (valor, profundidade) => {
            if (nos > 20_000 || profundidade > 24 || valor === null || typeof valor !== "object")
                return;
            nos++;
            if (Array.isArray(valor)) {
                for (const item of valor)
                    visitar(item, profundidade + 1);
                return;
            }
            const obj = valor;
            if (pais === null) {
                for (const [chave, v] of Object.entries(obj)) {
                    if (!CAMPOS_LAT_PAIS.has(chave.toLowerCase()) || typeof v !== "string")
                        continue;
                    const t = v.trim();
                    if (/^[A-Za-z]{2}$/.test(t)) {
                        pais = t.toUpperCase();
                        break;
                    }
                }
            }
            if (lat === null || lng === null) {
                let latObj = null;
                let lngObj = null;
                for (const [chave, v] of Object.entries(obj)) {
                    const k = chave.toLowerCase();
                    if (latObj === null && CAMPOS_LAT.has(k))
                        latObj = latValida(v);
                    if (lngObj === null && CAMPOS_LNG.has(k))
                        lngObj = lngValida(v);
                }
                if (latObj !== null && lngObj !== null) {
                    lat = latObj;
                    lng = lngObj;
                }
            }
            for (const v of Object.values(obj))
                visitar(v, profundidade + 1);
        };
        visitar(json, 0);
    }
    const meta = parseou ? extrairMetaDaRodada(limpo) : {};
    const rodada = meta.rodada ?? null;
    const total = meta.total ?? null;
    const modo = meta.modo ?? null;
    const idsCorpo = parseou || limpo.includes('"') || limpo.includes("panoid")
        ? extrairPanoIdsDeTexto(limpo, 4)
        : [];
    const ctxBruto = contexto?.panoId ?? null;
    const panoCtx = normalizarPanoIdFlexivel(ctxBruto);
    const panoIds = [...idsCorpo];
    if (panoCtx !== null && !panoIds.includes(panoCtx))
        panoIds.push(panoCtx);
    const panoId = panoCtx ?? (idsCorpo.length === 1 ? (idsCorpo[0] ?? null) : null);
    if (panoId === null &&
        panoIds.length === 0 &&
        lat === null &&
        lng === null &&
        pais === null &&
        rodada === null &&
        total === null &&
        modo === null) {
        return null;
    }
    return {
        panoId,
        panoIds,
        lat,
        lng,
        pais,
        rodada,
        total,
        modo,
        origem: rpc !== null ? "rpc" : "json",
    };
}
export function metadataTemCoordenadas(m) {
    return m !== null && m !== undefined && m.lat !== null && m.lng !== null && latValida(m.lat) !== null && lngValida(m.lng) !== null;
}
/** Monta uma RespostaOk a partir de metadados preferidos (lat/lng/pais). */
export function respostaOkDeMetadata(panoId, m, reqId, agora = new Date()) {
    if (m === null || m === undefined)
        return null;
    if (typeof panoId !== "string" || panoId === "")
        return null;
    if (!Number.isInteger(reqId) || reqId < 0)
        return null;
    const lat = latValida(m.lat);
    const lng = lngValida(m.lng);
    if (lat === null || lng === null)
        return null;
    const pais = typeof m.pais === "string" && /^[A-Z]{2}$/.test(m.pais) ? m.pais : null;
    return {
        v: 1,
        reqId,
        ok: true,
        panoId,
        lat,
        lng,
        pais,
        fonte: "keyless-rpc",
        latencia_ms: 0,
        cache: "miss",
        confianca: CONFIANCA_METADATA_FETCH,
        status: "OK",
        ts: agora.toISOString(),
        origem: "metadata",
    };
}
