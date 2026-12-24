// src/resolver/contract.ts
var CONTRATO_VERSAO = 1;
var FONTES = ["keyless-rpc", "manual"];
var STATUS_METADATA = ["OK"];

// src/resolver/cache.ts
var TTL_PADRAO_HORAS = 24;
var TTL_MIN_HORAS = 1;
var TTL_MAX_HORAS = 168;
var MS_POR_HORA = 36e5;
var FONTES_VALIDAS = new Set(FONTES);
var STATUS_VALIDOS = new Set(STATUS_METADATA);
var CacheResolver = class {
  ttlHoras;
  #storage;
  constructor(storage, opcoes = {}) {
    this.#storage = storage;
    this.ttlHoras = normalizarTtl(opcoes.ttlHoras ?? TTL_PADRAO_HORAS);
  }
  /**
   * Consulta sem tocar a rede.
   * - `hit`: entrada válida (`expira_em` no futuro).
   * - `expirado`: entrada válida mas vencida (devolvida para fallback offline).
   * - `miss`: ausente.
   * - `corrompida`: JSON/shape inválido ou erro de leitura; nunca lança.
   */
  get(panoId, agora = /* @__PURE__ */ new Date()) {
    let bruto;
    try {
      bruto = this.#storage.ler(panoId);
    } catch {
      return { estado: "corrompida" };
    }
    if (bruto === null) return { estado: "miss" };
    let dados;
    try {
      dados = JSON.parse(bruto);
    } catch {
      return { estado: "corrompida" };
    }
    const entrada = validarEntrada(dados);
    if (entrada === null) return { estado: "corrompida" };
    const expiraMs = Date.parse(entrada.expira_em);
    return expiraMs > agora.getTime() ? { estado: "hit", entrada } : { estado: "expirado", entrada };
  }
  /** Grava a entrada com `ts = agora` e `expira_em = agora + ttlHoras`. */
  set(panoId, dados, agora = /* @__PURE__ */ new Date()) {
    validarDados(dados);
    const entrada = {
      lat: dados.lat,
      lng: dados.lng,
      pais: normalizarPais(dados.pais),
      fonte: dados.fonte,
      status: dados.status,
      ts: agora.toISOString(),
      expira_em: new Date(agora.getTime() + this.ttlHoras * MS_POR_HORA).toISOString()
    };
    this.#storage.gravar(panoId, JSON.stringify(entrada));
    return entrada;
  }
};
function normalizarTtl(horas) {
  if (!Number.isFinite(horas)) return TTL_PADRAO_HORAS;
  return Math.min(TTL_MAX_HORAS, Math.max(TTL_MIN_HORAS, horas));
}
function validarDados(dados) {
  if (!Number.isFinite(dados.lat) || dados.lat < -90 || dados.lat > 90) {
    throw new RangeError(`lat inv\xE1lida: ${dados.lat}`);
  }
  if (!Number.isFinite(dados.lng) || dados.lng < -180 || dados.lng > 180) {
    throw new RangeError(`lng inv\xE1lida: ${dados.lng}`);
  }
  if (!FONTES_VALIDAS.has(dados.fonte)) {
    throw new RangeError(`fonte inv\xE1lida: ${dados.fonte}`);
  }
  if (!STATUS_VALIDOS.has(dados.status)) {
    throw new RangeError(`status inv\xE1lido: ${dados.status}`);
  }
}
function normalizarPais(valor) {
  return typeof valor === "string" && /^[A-Z]{2}$/.test(valor) ? valor : null;
}
function validarEntrada(valor) {
  if (typeof valor !== "object" || valor === null || Array.isArray(valor)) return null;
  const e = valor;
  if (typeof e.lat !== "number" || !Number.isFinite(e.lat) || e.lat < -90 || e.lat > 90) return null;
  if (typeof e.lng !== "number" || !Number.isFinite(e.lng) || e.lng < -180 || e.lng > 180) return null;
  if (typeof e.fonte !== "string" || !FONTES_VALIDAS.has(e.fonte)) return null;
  if (typeof e.status !== "string" || !STATUS_VALIDOS.has(e.status)) return null;
  if (typeof e.ts !== "string" || Number.isNaN(Date.parse(e.ts))) return null;
  if (typeof e.expira_em !== "string" || Number.isNaN(Date.parse(e.expira_em))) return null;
  return {
    lat: e.lat,
    lng: e.lng,
    // Legado sem `pais` (ou com valor inválido) continua válido, com null.
    pais: normalizarPais(e.pais),
    fonte: e.fonte,
    status: e.status,
    ts: e.ts,
    expira_em: e.expira_em
  };
}

// src/resolver/metadata-client.ts
var URL_ROTA_B = "https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata";
var URL_ROTA_C_BASE = "https://www.google.com/maps/photometa/v1?authuser=0&hl=en&gl=us&pb=";
var ROTA_C_PB_PREFIXO = "!1m4!1smaps_sv.tactile!11m2!2m1!1b1!2m2!1sen!2sus!3m3!1m2!1e2!2s";
var ROTA_C_PB_SUFIXO = "!4m57!1e1!1e2!1e3!1e4!1e5!1e6!1e8!1e12!2m1!1e1!4m1!1i48!5m1!1e1!5m1!1e2!6m1!1e1!6m1!1e2!9m36!1m3!1e2!2b1!3e2!1m3!1e2!2b0!3e3!1m3!1e3!2b1!3e2!1m3!1e3!2b0!3e3!1m3!1e8!2b0!3e3!1m3!1e1!2b0!3e3!1m3!1e4!2b0!3e3!1m3!1e10!2b1!3e2!1m3!1e10!2b0!3e3";
var TIMEOUT_PADRAO_MS = 1e4;
function medirMs(inicio) {
  return Math.max(0, Math.round(performance.now() - inicio));
}
async function requisitar(url, init, fetchImpl, timeoutMs) {
  const controlador = new AbortController();
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => {
      controlador.abort();
      resolve({ tipo: "timeout" });
    }, timeoutMs);
  });
  const pedido = (async () => {
    try {
      const resp = await fetchImpl(url, { ...init, signal: controlador.signal });
      const texto = await resp.text();
      return { tipo: "resposta", status: resp.status, texto };
    } catch {
      return { tipo: "rede" };
    }
  })();
  try {
    return await Promise.race([pedido, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
function parseJson(texto) {
  try {
    return JSON.parse(texto);
  } catch {
    return void 0;
  }
}
function removerPrefixoXssi(texto) {
  const t = texto.trimStart();
  if (!t.startsWith(")]}'")) return texto;
  const quebra = t.indexOf("\n");
  if (quebra !== -1) return t.slice(quebra + 1);
  return t.slice(4).replace(/^,\s*/, "");
}
function pegarIndice(valor, indices) {
  let atual = valor;
  for (const i of indices) {
    if (!Array.isArray(atual)) return void 0;
    atual = atual[i];
  }
  return atual;
}
function extrairCoordenadasRotaB(texto) {
  const json = parseJson(removerPrefixoXssi(texto));
  if (!Array.isArray(json)) return null;
  const coord = pegarIndice(json, [1, 0, 5, 0, 1, 0]);
  if (!Array.isArray(coord)) return null;
  const lat = coord[2];
  const lng = coord[3];
  if (typeof lat !== "number" || !Number.isFinite(lat) || typeof lng !== "number" || !Number.isFinite(lng)) {
    return null;
  }
  const tokenPais = pegarIndice(json, [1, 0, 5, 0, 1, 4]);
  const pais = typeof tokenPais === "string" && /^[A-Z]{2}$/.test(tokenPais) ? tokenPais : null;
  return { lat, lng, pais };
}
function montarUrlRotaC(panoId) {
  return `${URL_ROTA_C_BASE}${ROTA_C_PB_PREFIXO}${encodeURIComponent(panoId)}${ROTA_C_PB_SUFIXO}`;
}
async function fetchRotaC(opts) {
  const inicio = performance.now();
  const saida = await requisitar(
    montarUrlRotaC(opts.panoId),
    {
      method: "GET",
      headers: {
        accept: "application/json",
        Referer: "https://www.google.com/maps/"
      }
    },
    opts.fetchImpl ?? fetch,
    opts.timeoutMs ?? TIMEOUT_PADRAO_MS
  );
  const latencia_ms = medirMs(inicio);
  if (saida.tipo !== "resposta") return { ok: false, erro: "TIMEOUT", latencia_ms, motivo: "rede" };
  if (saida.status === 429) {
    return { ok: false, erro: "OVER_QUERY_LIMIT", latencia_ms, status: saida.status, motivo: "quota" };
  }
  if (saida.status !== 200) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "http" };
  }
  const dados = extrairCoordenadasRotaB(saida.texto);
  if (dados === null) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "shape" };
  }
  return {
    ok: true,
    lat: dados.lat,
    lng: dados.lng,
    status: "OK",
    fonte: "keyless-rpc",
    pais: dados.pais,
    latencia_ms,
    rota: "c"
  };
}
async function fetchRotaB(opts) {
  const inicio = performance.now();
  const body = `[["apiv3",null,null,null,"US",null,null,null,null,null,[[0]]],["en","US"],[[[2,${JSON.stringify(opts.panoId)}]]],[6]]`;
  const saida = await requisitar(
    URL_ROTA_B,
    {
      method: "POST",
      headers: {
        "content-type": "application/json+protobuf",
        "x-user-agent": "grpc-web-javascript/0.1",
        Referer: "https://www.google.com/maps/"
      },
      body
    },
    opts.fetchImpl ?? fetch,
    opts.timeoutMs ?? TIMEOUT_PADRAO_MS
  );
  const latencia_ms = medirMs(inicio);
  if (saida.tipo !== "resposta") return { ok: false, erro: "TIMEOUT", latencia_ms, motivo: "rede" };
  if (saida.status === 429) {
    return { ok: false, erro: "OVER_QUERY_LIMIT", latencia_ms, status: saida.status, motivo: "quota" };
  }
  if (saida.status !== 200) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "http" };
  }
  const dados = extrairCoordenadasRotaB(saida.texto);
  if (dados === null) {
    return { ok: false, erro: "UPSTREAM", latencia_ms, status: saida.status, motivo: "shape" };
  }
  return {
    ok: true,
    lat: dados.lat,
    lng: dados.lng,
    status: "OK",
    fonte: "keyless-rpc",
    pais: dados.pais,
    latencia_ms,
    rota: "b"
  };
}

// src/resolver/pano.ts
var CANONICO = /^[A-Za-z0-9_-]{22}$/;
var HEX_ASCII = /^(?:[0-9a-fA-F]{2}){22}$/;
function decodificarHexAscii(hex) {
  let saida = "";
  for (let i = 0; i < hex.length; i += 2) {
    saida += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
  }
  return saida;
}
function normalizePanoId(input) {
  if (typeof input !== "string" || input.length === 0) return null;
  if (CANONICO.test(input)) return input;
  if (!HEX_ASCII.test(input)) return null;
  const decodificado = decodificarHexAscii(input);
  return CANONICO.test(decodificado) ? decodificado : null;
}

// src/resolver/ratelimit.ts
var relogioReal = {
  agora: () => Date.now(),
  dormir: (ms) => new Promise((resolve) => {
    setTimeout(resolve, ms);
  })
};
var RateLimiter = class {
  #capacidade;
  #taxaPorMs;
  #backoffBaseMs;
  #backoffFator;
  #backoffMaxMs;
  #relogio;
  #tokens;
  #ultimoMs;
  #tentativaBackoff = 0;
  constructor(opcoes = {}) {
    const capacidade = opcoes.capacidade ?? 60;
    const recargaPorMinuto = opcoes.recargaPorMinuto ?? 60;
    const backoffBaseMs = opcoes.backoffBaseMs ?? 1e3;
    const backoffFator = opcoes.backoffFator ?? 2;
    const backoffMaxMs = opcoes.backoffMaxMs ?? 6e4;
    if (!Number.isFinite(capacidade) || capacidade <= 0) {
      throw new RangeError("capacidade deve ser > 0");
    }
    if (!Number.isFinite(recargaPorMinuto) || recargaPorMinuto <= 0) {
      throw new RangeError("recargaPorMinuto deve ser > 0");
    }
    if (!(backoffBaseMs >= 0) || !(backoffFator >= 1) || !(backoffMaxMs >= backoffBaseMs)) {
      throw new RangeError("par\xE2metros de backoff inv\xE1lidos");
    }
    this.#capacidade = capacidade;
    this.#taxaPorMs = recargaPorMinuto / 6e4;
    this.#backoffBaseMs = backoffBaseMs;
    this.#backoffFator = backoffFator;
    this.#backoffMaxMs = backoffMaxMs;
    this.#relogio = opcoes.relogio ?? relogioReal;
    this.#tokens = capacidade;
    this.#ultimoMs = this.#relogio.agora();
  }
  /** Tokens disponíveis agora (após recarga). */
  get disponivel() {
    this.#recarregar(this.#relogio.agora());
    return this.#tokens;
  }
  /** Nº da próxima tentativa de backoff (0 = sem falha pendente). */
  get tentativaBackoff() {
    return this.#tentativaBackoff;
  }
  /** Consome sem esperar; `false` se não há tokens. */
  tentarAdquirir(tokens = 1) {
    this.#validarTokens(tokens);
    this.#recarregar(this.#relogio.agora());
    if (this.#tokens < tokens) return false;
    this.#tokens -= tokens;
    return true;
  }
  /** Consome, dormindo o necessário pelo relógio injetado. */
  async adquirir(tokens = 1) {
    this.#validarTokens(tokens);
    for (; ; ) {
      this.#recarregar(this.#relogio.agora());
      if (this.#tokens >= tokens) {
        this.#tokens -= tokens;
        return;
      }
      const falta = tokens - this.#tokens;
      const esperaMs = Math.max(1, Math.ceil(falta / this.#taxaPorMs));
      await this.#relogio.dormir(esperaMs);
    }
  }
  /**
   * Espera exponencial após erro de quota (429 / OVER_QUERY_LIMIT).
   * Retorna a espera aplicada em ms.
   */
  async registrarErroQuota() {
    const esperaMs = Math.min(
      this.#backoffMaxMs,
      Math.round(this.#backoffBaseMs * this.#backoffFator ** this.#tentativaBackoff)
    );
    this.#tentativaBackoff += 1;
    await this.#relogio.dormir(esperaMs);
    return esperaMs;
  }
  /** Zera o backoff após resposta bem-sucedida. */
  registrarSucesso() {
    this.#tentativaBackoff = 0;
  }
  #recarregar(agora) {
    if (agora <= this.#ultimoMs) return;
    this.#tokens = Math.min(this.#capacidade, this.#tokens + (agora - this.#ultimoMs) * this.#taxaPorMs);
    this.#ultimoMs = agora;
  }
  #validarTokens(tokens) {
    if (!Number.isInteger(tokens) || tokens < 1 || tokens > this.#capacidade) {
      throw new RangeError(`tokens deve ser inteiro em 1..${this.#capacidade}: ${tokens}`);
    }
  }
};

// src/resolver/resolver.ts
var MAX_RETRIES_PADRAO = 2;
var RETRY_BASE_MS_PADRAO = 250;
var RETRY_BACKOFF_MAX_MS = 3e3;
function dormirPadrao(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
function deveRetentar(erro) {
  return erro === "UPSTREAM" || erro === "TIMEOUT";
}
var FATOR_CONFIANCA_FALLBACK_EXPIRADO = 0.5;
function confiancaPorFonte(fonte) {
  switch (fonte) {
    case "keyless-rpc":
      return 0.9;
    case "manual":
      return 0.5;
  }
}
function respostaErro(reqId, erro, latencia_ms) {
  return { v: CONTRATO_VERSAO, reqId, ok: false, erro, latencia_ms };
}
var Resolver = class {
  #cache;
  #fetchImpl;
  #timeoutMs;
  #relogio;
  #fallbackExpirado;
  #log;
  #rateLimiter;
  #retries;
  #retryBaseMs;
  #dormir;
  #logTentativa;
  #aleatorio;
  #rotasFallback;
  /** Single-flight por panoId: resolve uma vez para chamadas concorrentes do mesmo pano. */
  #voos = /* @__PURE__ */ new Map();
  constructor(opcoes) {
    this.#cache = opcoes.cache;
    this.#fetchImpl = opcoes.fetchImpl;
    this.#timeoutMs = opcoes.timeoutMs;
    this.#relogio = opcoes.relogio ?? (() => /* @__PURE__ */ new Date());
    this.#fallbackExpirado = opcoes.fallbackExpirado !== false;
    this.#log = opcoes.log;
    this.#rateLimiter = opcoes.rateLimiter ?? new RateLimiter();
    const retries = opcoes.retries;
    this.#retries = typeof retries === "number" && Number.isFinite(retries) ? Math.min(4, Math.max(0, Math.trunc(retries))) : MAX_RETRIES_PADRAO;
    const base = opcoes.retryBaseMs;
    this.#retryBaseMs = typeof base === "number" && Number.isFinite(base) && base >= 0 ? base : RETRY_BASE_MS_PADRAO;
    this.#dormir = opcoes.dormir ?? dormirPadrao;
    this.#logTentativa = opcoes.logTentativa;
    this.#aleatorio = opcoes.aleatorio ?? Math.random;
    this.#rotasFallback = opcoes.rotasFallback !== false;
  }
  #jitter01() {
    try {
      const r = this.#aleatorio();
      return Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0;
    } catch {
      return 0;
    }
  }
  async resolver(req) {
    const inicio = performance.now();
    const medir = () => Math.max(0, Math.round(performance.now() - inicio));
    let reqId = 0;
    try {
      const bruta = req;
      if (typeof bruta !== "object" || bruta === null) {
        return respostaErro(reqId, "BAD_PANOID", medir());
      }
      const r = bruta;
      if (typeof r.reqId === "number") reqId = r.reqId;
      if (r.v !== CONTRATO_VERSAO || r.tipo !== "resolve" || typeof r.panoId !== "string") {
        return respostaErro(reqId, "BAD_PANOID", medir());
      }
      const panoId = normalizePanoId(r.panoId);
      if (panoId === null) {
        return respostaErro(reqId, "BAD_PANOID", medir());
      }
      const agora = this.#relogio();
      const consulta = this.#cache.get(panoId, agora);
      if (consulta.estado === "hit" && consulta.entrada !== void 0) {
        const entrada = consulta.entrada;
        return {
          v: CONTRATO_VERSAO,
          reqId,
          ok: true,
          panoId,
          lat: entrada.lat,
          lng: entrada.lng,
          pais: entrada.pais ?? null,
          fonte: entrada.fonte,
          latencia_ms: medir(),
          cache: "hit",
          confianca: confiancaPorFonte(entrada.fonte),
          status: entrada.status,
          ts: entrada.ts
        };
      }
      const entradaExpirada = consulta.estado === "expirado" ? consulta.entrada : void 0;
      const rede = await this.#resolverNaRede(panoId, agora);
      const tentativa = rede.tentativa;
      if (tentativa.ok) {
        const { lat, lng, fonte, status, pais } = tentativa;
        const latencia_ms = rede.latencia_ms;
        const ts = rede.ts;
        const confianca = confiancaPorFonte(fonte);
        return {
          v: CONTRATO_VERSAO,
          reqId,
          ok: true,
          panoId,
          lat,
          lng,
          pais,
          fonte,
          latencia_ms,
          cache: "miss",
          confianca,
          status,
          ts
        };
      }
      if (this.#fallbackExpirado && entradaExpirada !== void 0) {
        return {
          v: CONTRATO_VERSAO,
          reqId,
          ok: true,
          panoId,
          lat: entradaExpirada.lat,
          lng: entradaExpirada.lng,
          pais: entradaExpirada.pais ?? null,
          fonte: entradaExpirada.fonte,
          latencia_ms: medir(),
          cache: "hit",
          confianca: confiancaPorFonte(entradaExpirada.fonte) * FATOR_CONFIANCA_FALLBACK_EXPIRADO,
          status: entradaExpirada.status,
          ts: entradaExpirada.ts
        };
      }
      return respostaErro(reqId, tentativa.erro, medir());
    } catch {
      return respostaErro(reqId, "TIMEOUT", medir());
    }
  }
  /** Single-flight: chamadas concorrentes do mesmo pano aguardam o mesmo voo. */
  async #resolverNaRede(panoId, agora) {
    const existente = this.#voos.get(panoId);
    if (existente !== void 0) return existente;
    const voo = this.#executarNaRede(panoId, agora);
    this.#voos.set(panoId, voo);
    try {
      return await voo;
    } finally {
      if (this.#voos.get(panoId) === voo) this.#voos.delete(panoId);
    }
  }
  async #executarNaRede(panoId, agora) {
    const inicio = performance.now();
    const limiter = this.#rateLimiter;
    await limiter.adquirir(1);
    const registrarTentativa = (n, t, retentando, rota = "b") => {
      if (this.#logTentativa === void 0) return;
      try {
        this.#logTentativa({
          ts: this.#relogio().toISOString(),
          panoId,
          tentativa: n,
          rota,
          ok: t.ok,
          erro: t.ok ? null : t.erro,
          status: t.ok ? null : t.status ?? null,
          motivo: t.ok ? null : t.motivo ?? null,
          retentando
        });
      } catch {
      }
    };
    let nTentativa = 0;
    let tentativa = await this.#buscarRotaB(panoId);
    registrarTentativa(
      nTentativa,
      tentativa,
      !tentativa.ok && (tentativa.erro === "OVER_QUERY_LIMIT" || deveRetentar(tentativa.erro) && this.#retries > 0)
    );
    if (!tentativa.ok && tentativa.erro === "OVER_QUERY_LIMIT") {
      await limiter.registrarErroQuota();
      nTentativa++;
      tentativa = await this.#buscarRotaB(panoId);
      registrarTentativa(nTentativa, tentativa, !tentativa.ok && deveRetentar(tentativa.erro));
    }
    let usadas = 0;
    while (!tentativa.ok && deveRetentar(tentativa.erro) && usadas < this.#retries) {
      usadas++;
      const exponencial = Math.min(RETRY_BACKOFF_MAX_MS, this.#retryBaseMs * 2 ** (usadas - 1));
      const esperaMs = Math.max(0, Math.round(exponencial * (0.75 + 0.5 * this.#jitter01())));
      if (esperaMs > 0) await this.#dormir(esperaMs);
      await limiter.adquirir(1);
      nTentativa++;
      tentativa = await this.#buscarRotaB(panoId);
      registrarTentativa(nTentativa, tentativa, !tentativa.ok && usadas < this.#retries);
    }
    if (!tentativa.ok && this.#rotasFallback) {
      await limiter.adquirir(1);
      nTentativa++;
      const alternativa = await this.#buscarRotaC(panoId);
      registrarTentativa(nTentativa, alternativa, false, "c");
      if (alternativa.ok) tentativa = alternativa;
    }
    const ts = agora.toISOString();
    const latencia_ms = Math.max(0, Math.round(performance.now() - inicio));
    if (tentativa.ok) {
      limiter.registrarSucesso();
      const { lat, lng, fonte, status, pais } = tentativa;
      this.#cache.set(panoId, { lat, lng, fonte, status, pais }, agora);
      const confianca = confiancaPorFonte(fonte);
      try {
        this.#log?.({ ts, panoId, lat, lng, pais, fonte, latencia_ms, cache: "miss", confianca });
      } catch {
      }
    }
    return { tentativa, ts, latencia_ms };
  }
  #buscarRotaB(panoId) {
    return fetchRotaB({ panoId, fetchImpl: this.#fetchImpl, timeoutMs: this.#timeoutMs });
  }
  #buscarRotaC(panoId) {
    return fetchRotaC({ panoId, fetchImpl: this.#fetchImpl, timeoutMs: this.#timeoutMs });
  }
};

// src/host/extension/sw.ts
var VERSAO_SW = "gg-ext-1.3.1";
var NOME_PORT = "gg-resolve";
var CHAVE_CACHE = "gg_cache_v1";
var MAX_EVENTOS = 200;
var CacheSw = class {
  #mapa = /* @__PURE__ */ new Map();
  #pronto;
  #persistindo = false;
  #pendente = false;
  constructor() {
    this.#pronto = this.#hidratar();
  }
  pronto() {
    return this.#pronto;
  }
  get tamanho() {
    return this.#mapa.size;
  }
  ler(panoId) {
    return this.#mapa.get(panoId) ?? null;
  }
  gravar(panoId, bruto) {
    this.#mapa.set(panoId, bruto);
    this.#agendarPersistencia();
  }
  async #hidratar() {
    try {
      const bruto = await chrome.storage.local.get(CHAVE_CACHE);
      const dados = bruto[CHAVE_CACHE];
      if (dados !== null && typeof dados === "object" && !Array.isArray(dados)) {
        for (const [panoId, valor] of Object.entries(dados)) {
          if (typeof valor === "string") this.#mapa.set(panoId, valor);
        }
      }
    } catch {
    }
  }
  #agendarPersistencia() {
    if (this.#persistindo) {
      this.#pendente = true;
      return;
    }
    this.#persistindo = true;
    try {
      const copia = Object.fromEntries(this.#mapa);
      const p = chrome.storage.local.set({ [CHAVE_CACHE]: copia });
      void p.then(
        () => this.#fimPersistencia(),
        () => this.#fimPersistencia()
      );
    } catch {
      this.#persistindo = false;
    }
  }
  #fimPersistencia() {
    this.#persistindo = false;
    if (this.#pendente) {
      this.#pendente = false;
      this.#agendarPersistencia();
    }
  }
};
var cache = new CacheSw();
var eventos = [];
var estadoSw = {
  versao: VERSAO_SW,
  iniciadoEm: (/* @__PURE__ */ new Date()).toISOString(),
  eventos,
  get cacheTamanho() {
    return cache.tamanho;
  }
};
var resolver = null;
globalThis.__GG_SW__ = estadoSw;
function mensagemErro(erro) {
  const texto = erro instanceof Error ? erro.message : String(erro);
  return texto.slice(0, 200);
}
function registrar(evento) {
  eventos.push(evento);
  if (eventos.length > MAX_EVENTOS) eventos.splice(0, eventos.length - MAX_EVENTOS);
  try {
    console.log("[gg-sw]", JSON.stringify(evento));
  } catch {
  }
}
function registrarLogResolver(linha) {
  const ev = {
    ts: typeof linha.ts === "string" ? linha.ts : (/* @__PURE__ */ new Date()).toISOString(),
    origem: "resolver-log",
    reqId: null,
    panoId: typeof linha.panoId === "string" ? linha.panoId : null,
    ok: true
  };
  if (typeof linha.lat === "number") ev.lat = linha.lat;
  if (typeof linha.lng === "number") ev.lng = linha.lng;
  if (typeof linha.pais === "string" || linha.pais === null) ev.pais = linha.pais;
  if (typeof linha.fonte === "string") ev.fonte = linha.fonte;
  if (typeof linha.cache === "string") ev.cache = linha.cache;
  if (typeof linha.confianca === "number") ev.confianca = linha.confianca;
  if (typeof linha.latencia_ms === "number") ev.latencia_ms = linha.latencia_ms;
  registrar(ev);
}
function obterResolver() {
  if (resolver === null) {
    resolver = new Resolver({
      cache: new CacheResolver(cache),
      log: registrarLogResolver
    });
  }
  return resolver;
}
function eventoResposta(req, resposta) {
  const ev = {
    ts: (/* @__PURE__ */ new Date()).toISOString(),
    origem: "resolve",
    reqId: resposta.reqId,
    panoId: req.panoId,
    ok: resposta.ok,
    latencia_ms: resposta.latencia_ms
  };
  if (resposta.ok) {
    ev.lat = resposta.lat;
    ev.lng = resposta.lng;
    ev.pais = resposta.pais;
    ev.fonte = resposta.fonte;
    ev.cache = resposta.cache;
    ev.confianca = resposta.confianca;
  } else {
    ev.erro = resposta.erro;
  }
  return ev;
}
async function tratarMensagem(port, bruto) {
  try {
    if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return;
    const msg = bruto;
    if (msg.tipo === "diag") {
      try {
        port.postMessage({
          tipo: "diag-resposta",
          v: 1,
          versao: VERSAO_SW,
          eventos: eventos.slice(-80),
          cacheTamanho: cache.tamanho
        });
      } catch {
      }
      return;
    }
    if (msg.tipo !== "resolve") return;
    await cache.pronto();
    const panoId = typeof msg.panoId === "string" ? msg.panoId : "";
    const reqId = typeof msg.reqId === "number" && Number.isFinite(msg.reqId) ? Math.trunc(msg.reqId) : 0;
    const req = { v: 1, tipo: "resolve", panoId, reqId };
    let resposta;
    try {
      resposta = await obterResolver().resolver(req);
    } catch (erro) {
      resposta = { v: 1, reqId, ok: false, erro: "TIMEOUT", latencia_ms: 0 };
      registrar({
        ts: (/* @__PURE__ */ new Date()).toISOString(),
        origem: "erro",
        reqId,
        panoId,
        ok: false,
        erro: mensagemErro(erro)
      });
    }
    registrar(eventoResposta(req, resposta));
    try {
      port.postMessage({ tipo: "resolve-resposta", v: 1, reqId, panoId, resposta });
    } catch {
    }
  } catch (erro) {
    registrar({
      ts: (/* @__PURE__ */ new Date()).toISOString(),
      origem: "erro",
      reqId: null,
      panoId: null,
      ok: false,
      erro: mensagemErro(erro)
    });
  }
}
chrome.runtime.onConnect.addListener((port) => {
  try {
    if (!port || port.name !== NOME_PORT) return;
    registrar({
      ts: (/* @__PURE__ */ new Date()).toISOString(),
      origem: "port-connect",
      reqId: null,
      panoId: null,
      ok: true
    });
    try {
      port.postMessage({ tipo: "sw-pronto", v: 1, versao: VERSAO_SW });
    } catch {
    }
    port.onMessage.addListener((msg) => {
      void tratarMensagem(port, msg);
    });
    port.onDisconnect.addListener(() => {
      registrar({
        ts: (/* @__PURE__ */ new Date()).toISOString(),
        origem: "port-disconnect",
        reqId: null,
        panoId: null,
        ok: true
      });
    });
  } catch (erro) {
    registrar({
      ts: (/* @__PURE__ */ new Date()).toISOString(),
      origem: "erro",
      reqId: null,
      panoId: null,
      ok: false,
      erro: mensagemErro(erro)
    });
  }
});
export {
  VERSAO_SW
};
