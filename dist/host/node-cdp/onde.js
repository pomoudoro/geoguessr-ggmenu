/**
 * `onde`: rótulo de local do Google Maps (ex.: "2QXQ+7R2 Rio de Janeiro, RJ")
 * via Chrome real em CDP dedicado — 100% keyless e fora do caminho crítico.
 *
 * - Chrome aux: porta CDP separada (default 9333), perfil dedicado
 *   (%TEMP%\gg-onde-profile) e `--headless=new` (validado na sonda
 *   evidence/2026-12-17/onde-probe: 1.0–1.4 s por consulta, sem consent).
 * - Target novo por consulta (target reusado travou após wasm na sonda) e
 *   `Target.closeTarget` no fim; nunca chama `Network.getResponseBody`.
 * - DOM: `div.LCF4w .DkEaL`, aceitando só texto que começa com Plus Code
 *   (`XXXX+XX …`) — os outros `div.LCF4w` são "Adicionar um lugar..." /
 *   "Adicione sua empresa".
 * - Cache em memória por panoId (TTL 24 h), fila single-flight, timeout ~8 s.
 * - `/sorry/` ou consent → falha única + log, sem retry. 2 falhas seguidas
 *   (bloqueio/timeout/etc.) → desliga o `onde` até o host reiniciar. Chrome
 *   ausente → desliga na hora, o host segue sem `ONDE`.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ClienteCDP } from "./cdp.js";
export const ONDE_TIMEOUT_PADRAO_MS = 8000;
export const ONDE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
export const ONDE_PORTA_PADRAO = 9333;
/** Porta CDP aleatoria do Chrome auxiliar (9300..9899) para evitar fingerprint da 9333 fixa. */
export function escolherPortaOnde(aleatorio = Math.random) {
    let r = 0;
    try {
        r = aleatorio();
    }
    catch {
        r = 0;
    }
    const f = Number.isFinite(r) ? Math.min(0.999999, Math.max(0, r)) : 0;
    return 9300 + Math.floor(f * 600);
}
export const ONDE_POLL_MS = 200;
export const ONDE_MAX_TEXTO = 120;
export const ONDE_CHROME_PADRAO = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
/**
 * Plus Code no início do rótulo, curto (`2QXQ+7R2`, `55HF+HG3`...) ou
 * completo (`9G78VH3Q+PF`, 8 caracteres antes do `+` — visto em perfil novo
 * no Maps para localidades pequenas, onde o span vem `9G78<em>VH3Q+PF</em>`).
 */
const PLUS_CODE_INICIO = /^[0-9A-Z]{4}(?:[0-9A-Z]{4})?\+[0-9A-Z]{2,3}(?:\s|$)/i;
/** URL do Maps para a coordenada (mesmas coords no `@`; `hl` default pt-BR). */
export function montarUrlMaps(lat, lng, hl = "pt-BR") {
    if (typeof lat !== "number" ||
        typeof lng !== "number" ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180) {
        throw new RangeError("coordenada invalida para o Google Maps");
    }
    const a = Object.is(lat, -0) ? 0 : lat;
    const b = Object.is(lng, -0) ? 0 : lng;
    return `https://www.google.com/maps/search/${a},${b}/@${a},${b},17z?entry=ttu&hl=${encodeURIComponent(hl)}`;
}
/**
 * Normaliza um texto bruto de rótulo: remove caracteres de controle, marcas
 * invisíveis e glifos de ícone (PUA), colapsa espaços, faz trim e limita a
 * 120 caracteres. Vazio/não-string → null.
 */
export function extrairLabelMaps(valor) {
    if (typeof valor !== "string")
        return null;
    const limpo = valor
        .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, " ")
        .replace(/[\uE000-\uF8FF]/g, " ")
        .replace(/[\u{F0000}-\u{FFFFD}]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();
    if (limpo === "")
        return null;
    return limpo.length > ONDE_MAX_TEXTO ? limpo.slice(0, ONDE_MAX_TEXTO).trimEnd() : limpo;
}
/**
 * Escolhe o rótulo útil entre os textos de `div.LCF4w .DkEaL` (a página tem
 * vários: o primeiro costuma ser o Plus Code + localidade, os outros são
 * "Adicionar um lugar..." / "Adicione sua empresa"). Aceita Plus Code curto
 * ou completo no início; devolve null enquanto o rótulo real não veio.
 */
export function selecionarLabelMaps(textos) {
    if (!Array.isArray(textos))
        return null;
    for (const bruto of textos) {
        const texto = extrairLabelMaps(bruto);
        if (texto !== null && PLUS_CODE_INICIO.test(texto))
            return texto;
    }
    return null;
}
/** Detecta consent/captcha do Google (`/sorry/`, `consent.google.com`, título). */
export function classificarBloqueioMaps(href, title) {
    const bruto = typeof href === "string" ? href.toLowerCase() : "";
    let url = bruto;
    try {
        url = decodeURIComponent(bruto);
    }
    catch {
        /* mantém bruto */
    }
    if (url.includes("/sorry/") || url.includes("google.com/sorry"))
        return true;
    if (url.includes("consent.google.com") || url.includes("consent.youtube.com"))
        return true;
    const titulo = typeof title === "string" ? title.toLowerCase() : "";
    if (titulo === "")
        return false;
    return /consent|antes de continuar|before you continue|captcha|unusual traffic|trafego incomum|tráfego incomum/.test(titulo);
}
/** Expressão avaliada na página do Maps a cada poll. */
export const EXPRESSAO_SONDA_MAPS = '(() => { const norm = (v) => (typeof v === "string" ? v : "").replace(/\\s+/g, " ").trim();' +
    ' const textos = []; for (const el of document.querySelectorAll("div.LCF4w .DkEaL")) {' +
    ' const t = norm(el.textContent); if (t) textos.push(t); }' +
    ' let fallback = null; const lcf = document.querySelector("div.LCF4w");' +
    ' if (lcf) { try { const c = lcf.cloneNode(true);' +
    ' c.querySelectorAll("[aria-hidden=true], button, textarea, script, style").forEach((n) => n.remove());' +
    ' fallback = norm(c.textContent); } catch (e) { fallback = null; } }' +
    ' return { textos, fallback, lcf: !!lcf, href: String(location.href || ""), title: String(document.title || ""), readyState: String(document.readyState || "") }; })()';
/** Cache em memória por panoId com TTL (default 24 h) e limite LRU simples. */
export class CacheOnde {
    #itens = new Map();
    #ttlMs;
    #max;
    #agora;
    constructor(ttlMs = ONDE_CACHE_TTL_MS, max = 256, agora = Date.now) {
        this.#ttlMs = ttlMs;
        this.#max = Math.max(1, Math.trunc(max));
        this.#agora = agora;
    }
    get(panoId, agora = this.#agora()) {
        const item = this.#itens.get(panoId);
        if (item === undefined)
            return null;
        if (agora - item.ts >= this.#ttlMs) {
            this.#itens.delete(panoId);
            return null;
        }
        return item.texto;
    }
    set(panoId, texto, agora = this.#agora()) {
        this.#itens.delete(panoId);
        this.#itens.set(panoId, { texto, ts: agora });
        while (this.#itens.size > this.#max) {
            const maisAntigo = this.#itens.keys().next();
            if (maisAntigo.done === true || typeof maisAntigo.value !== "string")
                break;
            this.#itens.delete(maisAntigo.value);
        }
    }
    limpar() {
        this.#itens.clear();
    }
    get tamanho() {
        return this.#itens.size;
    }
}
function falha(motivo, latencia_ms) {
    return { ok: false, motivo, latencia_ms: Math.max(0, Math.round(latencia_ms)), cache: "miss" };
}
function coordenadasValidas(lat, lng) {
    return (typeof lat === "number" &&
        typeof lng === "number" &&
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180);
}
export class BuscadorOnde {
    #chromePath;
    #porta;
    #timeoutMs;
    #perfilDir;
    #hl;
    #log;
    #existeChrome;
    #fetchImpl;
    #wsImpl;
    #sleep;
    #agora;
    #spawnChrome;
    #matarArvore;
    #cache;
    #child = null;
    #pid = null;
    #cdp = null;
    #fila = Promise.resolve();
    #emVoo = new Map();
    #desligado = false;
    #motivoDesligado = null;
    #falhasSeguidas = 0;
    #fechado = false;
    #fechando = null;
    constructor(opcoes = {}) {
        this.#chromePath = opcoes.chromePath ?? ONDE_CHROME_PADRAO;
        this.#porta = opcoes.porta === undefined || opcoes.porta === 0 ? escolherPortaOnde() : opcoes.porta;
        this.#timeoutMs = Math.max(500, opcoes.timeoutMs ?? ONDE_TIMEOUT_PADRAO_MS);
        const sufixoPerfil = `${process.pid}-${Math.floor(Math.random() * 0xffffffff).toString(16)}`;
        this.#perfilDir = opcoes.perfilDir ?? join(tmpdir(), `gg-onde-profile-${sufixoPerfil}`);
        this.#hl = opcoes.hl ?? "pt-BR";
        this.#log = opcoes.log ?? null;
        this.#existeChrome = opcoes.existeChrome ?? existsSync;
        this.#fetchImpl = opcoes.fetchImpl ?? fetch;
        this.#wsImpl = opcoes.WebSocketImpl ?? WebSocket;
        this.#sleep = opcoes.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, Math.max(0, ms))));
        this.#agora = opcoes.agora ?? Date.now;
        this.#spawnChrome = opcoes.spawnChrome ?? null;
        this.#matarArvore = opcoes.matarArvore ?? null;
        this.#cache = new CacheOnde(opcoes.cacheTtlMs ?? ONDE_CACHE_TTL_MS, opcoes.maxCache ?? 256, this.#agora);
        if (!this.#existeChrome(this.#chromePath)) {
            this.#desligado = true;
            this.#motivoDesligado = "CHROME";
        }
    }
    /** Falso quando desligado (Chrome ausente, circuit breaker ou fechado). */
    get disponivel() {
        return !this.#fechado && !this.#desligado;
    }
    get motivoDesligado() {
        return this.#motivoDesligado;
    }
    get chromePath() {
        return this.#chromePath;
    }
    get cache() {
        return this.#cache;
    }
    #registrar(evento, dados) {
        if (this.#log === null)
            return;
        try {
            this.#log(evento, dados);
        }
        catch {
            /* log nunca derruba */
        }
    }
    /**
     * Consulta o rótulo `onde` do pano. Fire-and-forget: nunca lança; resolve
     * `ResultadoOnde`. Cache hit responde na hora; consultas novas entram numa
     * fila single-flight (e são deduplicadas por panoId enquanto em voo).
     */
    consultar(panoId, lat, lng) {
        if (typeof panoId !== "string" || panoId.trim() === "")
            return Promise.resolve(falha("INVALIDO", 0));
        if (!coordenadasValidas(lat, lng))
            return Promise.resolve(falha("INVALIDO", 0));
        const id = panoId.trim();
        const t0 = this.#agora();
        const emCache = this.#cache.get(id, t0);
        if (emCache !== null) {
            return Promise.resolve({ ok: true, texto: emCache, latencia_ms: this.#agora() - t0, cache: "hit" });
        }
        if (this.#fechado)
            return Promise.resolve(falha("DESLIGADO", 0));
        if (this.#desligado)
            return Promise.resolve(falha(this.#motivoDesligado ?? "DESLIGADO", 0));
        const existente = this.#emVoo.get(id);
        if (existente !== undefined)
            return existente;
        const exec = this.#fila.then(() => this.#executar(id, lat, lng));
        this.#fila = exec.then(() => undefined, () => undefined);
        const promessa = exec.finally(() => {
            if (this.#emVoo.get(id) === promessa)
                this.#emVoo.delete(id);
        });
        this.#emVoo.set(id, promessa);
        return promessa;
    }
    async #executar(panoId, lat, lng) {
        const t0 = this.#agora();
        const emCache = this.#cache.get(panoId, t0);
        if (emCache !== null)
            return { ok: true, texto: emCache, latencia_ms: 0, cache: "hit" };
        if (this.#fechado)
            return falha("DESLIGADO", 0);
        if (this.#desligado)
            return falha(this.#motivoDesligado ?? "DESLIGADO", 0);
        const deadline = t0 + this.#timeoutMs;
        let r;
        try {
            r = await this.#consultarNoNavegador(lat, lng, deadline);
        }
        catch (erro) {
            this.#registrar("onde-erro", {
                onde: "consultar",
                motivo: (erro instanceof Error ? erro.message : String(erro)).slice(0, 200),
            });
            r = { ok: false, motivo: this.#agora() >= deadline ? "TIMEOUT" : "CHROME" };
        }
        const latencia = this.#agora() - t0;
        if (r.ok) {
            const texto = extrairLabelMaps(r.texto);
            if (texto !== null) {
                this.#cache.set(panoId, texto, this.#agora());
                this.#falhasSeguidas = 0;
                return { ok: true, texto, latencia_ms: latencia, cache: "miss" };
            }
            r = { ok: false, motivo: "DOM_VAZIO" };
        }
        if (r.motivo === "INVALIDO" || r.motivo === "DESLIGADO")
            return falha(r.motivo, latencia);
        this.#falhasSeguidas++;
        this.#registrar("onde-falha", {
            panoId,
            motivo: r.motivo,
            latencia_ms: Math.round(latencia),
            falhas: this.#falhasSeguidas,
        });
        if (this.#falhasSeguidas >= 2)
            this.#desligar(r.motivo);
        return falha(r.motivo, latencia);
    }
    #desligar(motivo) {
        if (this.#desligado)
            return;
        this.#desligado = true;
        this.#motivoDesligado = motivo;
        this.#registrar("onde-desligado", { motivo, falhas: this.#falhasSeguidas });
        void this.#encerrarNavegador().catch(() => undefined);
    }
    #argumentosChrome() {
        return [
            "--headless=new",
            `--remote-debugging-port=${this.#porta}`,
            `--user-data-dir=${this.#perfilDir}`,
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-background-networking",
            "--disable-component-update",
            "--disable-sync",
            "--disable-extensions",
            "--window-size=1366,900",
            "--lang=pt-BR",
            "about:blank",
        ];
    }
    #lancarChrome() {
        const args = this.#argumentosChrome();
        try {
            if (this.#spawnChrome !== null)
                return this.#spawnChrome(this.#chromePath, args);
            return spawn(this.#chromePath, args, { stdio: "ignore", windowsHide: true });
        }
        catch (erro) {
            this.#registrar("onde-erro", {
                onde: "spawn",
                motivo: (erro instanceof Error ? erro.message : String(erro)).slice(0, 200),
            });
            return null;
        }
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
                reject(new Error("timeout abrindo WebSocket do Chrome aux"));
            }, Math.max(100, timeoutMs));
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
                reject(new Error("erro ao abrir WebSocket do Chrome aux"));
            }, { once: true });
        });
    }
    async #garantirNavegador(deadline) {
        if (this.#fechado)
            return { cdp: null, motivo: "DESLIGADO" };
        if (this.#cdp !== null && !this.#cdp.fechado)
            return { cdp: this.#cdp, motivo: null };
        if (this.#cdp !== null || this.#child !== null)
            await this.#encerrarNavegador();
        if (this.#fechado)
            return { cdp: null, motivo: "DESLIGADO" };
        if (this.#agora() >= deadline)
            return { cdp: null, motivo: "TIMEOUT" };
        try {
            mkdirSync(this.#perfilDir, { recursive: true });
        }
        catch {
            /* Chrome pode criar o perfil */
        }
        const child = this.#lancarChrome();
        if (child === null || typeof child.pid !== "number")
            return { cdp: null, motivo: "CHROME" };
        this.#child = child;
        this.#pid = child.pid;
        let saiu = false;
        child.once("exit", () => {
            saiu = true;
        });
        child.once("error", () => {
            saiu = true;
        });
        const urlVersion = `http://127.0.0.1:${this.#porta}/json/version`;
        let wsUrl = null;
        while (!this.#fechado && this.#agora() < deadline && !saiu) {
            try {
                const resp = await this.#fetchImpl(urlVersion, {
                    signal: AbortSignal.timeout(Math.max(150, Math.min(1500, deadline - this.#agora()))),
                });
                if (resp.ok) {
                    const info = (await resp.json());
                    if (typeof info.webSocketDebuggerUrl === "string" && info.webSocketDebuggerUrl !== "") {
                        wsUrl = info.webSocketDebuggerUrl;
                        break;
                    }
                }
            }
            catch {
                /* ainda subindo */
            }
            const falta = deadline - this.#agora();
            if (falta <= 0 || this.#fechado)
                break;
            await this.#sleep(Math.min(100, falta));
        }
        if (this.#fechado) {
            await this.#encerrarNavegador();
            return { cdp: null, motivo: "DESLIGADO" };
        }
        if (wsUrl === null) {
            const motivo = this.#agora() >= deadline && !saiu ? "TIMEOUT" : "CHROME";
            this.#registrar("onde-erro", { onde: "launch", motivo });
            await this.#encerrarNavegador();
            return { cdp: null, motivo };
        }
        const restante = deadline - this.#agora();
        if (restante <= 0) {
            await this.#encerrarNavegador();
            return { cdp: null, motivo: "TIMEOUT" };
        }
        let ws;
        try {
            ws = new this.#wsImpl(wsUrl);
            await this.#abrirWs(ws, Math.min(3000, Math.max(200, restante)));
        }
        catch (erro) {
            this.#registrar("onde-erro", {
                onde: "ws",
                motivo: (erro instanceof Error ? erro.message : String(erro)).slice(0, 200),
            });
            await this.#encerrarNavegador();
            return { cdp: null, motivo: this.#agora() >= deadline ? "TIMEOUT" : "CHROME" };
        }
        if (this.#fechado) {
            try {
                ws.close();
            }
            catch {
                /* ignora */
            }
            return { cdp: null, motivo: "DESLIGADO" };
        }
        const cdp = new ClienteCDP(ws);
        cdp.aoFecharCb = () => {
            if (this.#cdp === cdp)
                this.#cdp = null;
        };
        this.#cdp = cdp;
        return { cdp, motivo: null };
    }
    async #consultarNoNavegador(lat, lng, deadline) {
        const nav = await this.#garantirNavegador(deadline);
        if (nav.cdp === null)
            return { ok: false, motivo: nav.motivo ?? "CHROME" };
        const cdp = nav.cdp;
        const dentro = (ms) => Math.max(150, Math.min(ms, deadline - this.#agora()));
        let targetId = null;
        try {
            if (this.#agora() >= deadline)
                return { ok: false, motivo: "TIMEOUT" };
            const criado = await cdp.enviarBruto("Target.createTarget", { url: "about:blank" }, undefined, dentro(2500));
            const tid = typeof criado.result?.targetId === "string" ? criado.result.targetId : null;
            if (criado.error !== undefined || tid === null) {
                return { ok: false, motivo: this.#agora() >= deadline ? "TIMEOUT" : "CHROME" };
            }
            targetId = tid;
            const anexado = await cdp.enviarBruto("Target.attachToTarget", { targetId: tid, flatten: true }, undefined, dentro(2500));
            const sid = typeof anexado.result?.sessionId === "string" ? anexado.result.sessionId : null;
            if (anexado.error !== undefined || sid === null) {
                return { ok: false, motivo: this.#agora() >= deadline ? "TIMEOUT" : "CHROME" };
            }
            await cdp.enviarBruto("Page.enable", {}, sid, dentro(1500));
            await cdp.enviarBruto("Runtime.enable", {}, sid, dentro(1500));
            const navegou = await cdp.enviarBruto("Page.navigate", { url: montarUrlMaps(lat, lng, this.#hl) }, sid, dentro(10000));
            const erroNav = typeof navegou.result?.errorText === "string" ? navegou.result.errorText : "";
            if (navegou.error !== undefined || erroNav !== "") {
                this.#registrar("onde-erro", {
                    onde: "navigate",
                    motivo: (navegou.error?.message ?? erroNav ?? "navegacao falhou").slice(0, 200),
                });
                return { ok: false, motivo: this.#agora() >= deadline ? "TIMEOUT" : "CHROME" };
            }
            let ultimo = null;
            while (!this.#fechado && this.#agora() < deadline) {
                if (cdp.fechado)
                    return { ok: false, motivo: "CHROME" };
                const rest = Math.max(200, Math.min(2000, deadline - this.#agora()));
                const ev = await cdp.enviarBruto("Runtime.evaluate", { expression: EXPRESSAO_SONDA_MAPS, returnByValue: true }, sid, rest);
                if (ev.error === undefined && ev.result?.exceptionDetails === undefined) {
                    const valor = ev.result?.result?.value;
                    if (valor !== null && typeof valor === "object" && !Array.isArray(valor)) {
                        const s = valor;
                        ultimo = {
                            textos: Array.isArray(s.textos) ? s.textos.filter((x) => typeof x === "string") : [],
                            fallback: typeof s.fallback === "string" ? s.fallback : null,
                            href: typeof s.href === "string" ? s.href : "",
                            title: typeof s.title === "string" ? s.title : "",
                            readyState: typeof s.readyState === "string" ? s.readyState : "",
                        };
                        if (classificarBloqueioMaps(ultimo.href, ultimo.title))
                            return { ok: false, motivo: "BLOQUEIO" };
                        const label = selecionarLabelMaps(ultimo.textos) ??
                            (ultimo.fallback !== null ? selecionarLabelMaps([ultimo.fallback]) : null);
                        if (label !== null)
                            return { ok: true, texto: label };
                    }
                }
                const falta = deadline - this.#agora();
                if (falta <= 0)
                    break;
                await this.#sleep(Math.min(ONDE_POLL_MS, falta));
            }
            if (this.#fechado)
                return { ok: false, motivo: "DESLIGADO" };
            if (ultimo === null)
                return { ok: false, motivo: "TIMEOUT" };
            if (classificarBloqueioMaps(ultimo.href, ultimo.title))
                return { ok: false, motivo: "BLOQUEIO" };
            return { ok: false, motivo: ultimo.readyState === "complete" ? "DOM_VAZIO" : "TIMEOUT" };
        }
        finally {
            if (targetId !== null) {
                try {
                    await cdp.enviarBruto("Target.closeTarget", { targetId }, undefined, 600);
                }
                catch {
                    /* alvo/browser já sumiu */
                }
            }
        }
    }
    #processoVivo(pid) {
        try {
            process.kill(pid, 0);
            return true;
        }
        catch {
            return false;
        }
    }
    #matarProcesso(pid, child) {
        if (this.#matarArvore !== null) {
            try {
                this.#matarArvore(pid);
            }
            catch {
                /* ignora */
            }
        }
        else if (process.platform === "win32") {
            try {
                spawnSync("taskkill", ["/PID", String(pid), "/T", "/F"], {
                    timeout: 5000,
                    windowsHide: true,
                    stdio: "ignore",
                });
            }
            catch {
                /* ignora */
            }
        }
        if (this.#processoVivo(pid) && child !== null) {
            try {
                child.kill();
            }
            catch {
                /* ignora */
            }
        }
    }
    async #encerrarNavegador() {
        const cdp = this.#cdp;
        const child = this.#child;
        const pid = this.#pid;
        this.#cdp = null;
        this.#child = null;
        this.#pid = null;
        if (cdp !== null) {
            if (!cdp.fechado) {
                try {
                    await cdp.enviarBruto("Browser.close", {}, undefined, 700);
                }
                catch {
                    /* ignora */
                }
            }
            try {
                cdp.fechar();
            }
            catch {
                /* ignora */
            }
        }
        if (pid !== null && this.#processoVivo(pid))
            this.#matarProcesso(pid, child);
        if (child !== null) {
            try {
                child.removeAllListeners();
            }
            catch {
                /* ignora */
            }
        }
    }
    /**
     * Encerra o Chrome aux (Browser.close + taskkill do PID/árvore, se preciso),
     * aguarda a fila em voo e remove o perfil temporário. Idempotente.
     */
    async fechar() {
        if (this.#fechando !== null)
            return this.#fechando;
        this.#fechado = true;
        this.#desligado = true;
        if (this.#motivoDesligado === null)
            this.#motivoDesligado = "DESLIGADO";
        this.#fechando = (async () => {
            await this.#encerrarNavegador();
            try {
                await Promise.race([this.#fila, this.#sleep(1500)]);
            }
            catch {
                /* ignora */
            }
            await this.#encerrarNavegador();
            await this.#sleep(120);
            try {
                rmSync(this.#perfilDir, { recursive: true, force: true });
            }
            catch {
                /* perfil ainda em uso: tenta uma vez mais */
            }
            try {
                if (existsSync(this.#perfilDir)) {
                    await this.#sleep(250);
                    rmSync(this.#perfilDir, { recursive: true, force: true });
                }
            }
            catch {
                /* ignora */
            }
        })();
        return this.#fechando;
    }
}
