"use strict";
(() => {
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

  // src/host/node-cdp/parse.ts
  var HEX44 = /[0-9a-fA-F]{44}/g;
  var CAMPO_PANO_REGEX = /"panoId"\s*:\s*"([A-Za-z0-9_-]{22})"/g;
  var CAMPOS_PANO = /* @__PURE__ */ new Set(["panoId", "panoramaId", "pano_id", "pano", "panorama"]);
  var CAMPOS_RODADA = /* @__PURE__ */ new Set(["roundnumber", "currentroundnumber", "round"]);
  var CAMPOS_TOTAL = /* @__PURE__ */ new Set(["totalrounds", "numberofrounds", "total_rounds"]);
  var CAMPOS_MODO = /* @__PURE__ */ new Set(["modo", "mode", "variant", "gamemode"]);
  function decodificarValorPanoId(valor) {
    if (typeof valor !== "string") return null;
    const texto = valor.trim();
    if (texto === "") return null;
    return normalizePanoId(texto);
  }
  function normalizarPanoIdFlexivel(valor) {
    if (valor !== null && typeof valor === "object" && !Array.isArray(valor)) {
      return decodificarValorPanoId(valor.panoId);
    }
    return decodificarValorPanoId(valor);
  }
  function caminhar(valor, visitar, profundidade = 0) {
    if (profundidade > 48 || valor === null || typeof valor !== "object") return;
    if (Array.isArray(valor)) {
      for (const item of valor) caminhar(item, visitar, profundidade + 1);
      return;
    }
    for (const [chave, v] of Object.entries(valor)) {
      visitar(chave, v);
      caminhar(v, visitar, profundidade + 1);
    }
  }
  function extrairPanoIdsDeFrameWS(texto) {
    const saida = [];
    const vistos = /* @__PURE__ */ new Set();
    const adicionar = (pano) => {
      if (pano !== null && !vistos.has(pano)) {
        vistos.add(pano);
        saida.push(pano);
      }
    };
    if (typeof texto !== "string" || texto === "") return saida;
    let json;
    let parseou = false;
    try {
      json = JSON.parse(texto);
      parseou = true;
    } catch {
      parseou = false;
    }
    if (parseou) {
      caminhar(json, (chave, v) => {
        if (chave !== null && CAMPOS_PANO.has(chave) && typeof v === "string") adicionar(decodificarValorPanoId(v));
      });
      caminhar(json, (_chave, v) => {
        if (typeof v !== "string") return;
        const achados2 = v.match(HEX44);
        if (achados2 === null) return;
        for (const hex of achados2) adicionar(normalizePanoId(hex));
      });
      return saida;
    }
    const achados = texto.match(HEX44);
    if (achados !== null) for (const hex of achados) adicionar(normalizePanoId(hex));
    for (const m of texto.matchAll(CAMPO_PANO_REGEX)) adicionar(normalizePanoId(m[1] ?? ""));
    return saida;
  }
  function extrairPanoIdDeLocationHealth(texto) {
    if (typeof texto !== "string" || texto === "") return null;
    const estado = { achado: null };
    try {
      const json = JSON.parse(texto);
      caminhar(json, (chave, v) => {
        if (estado.achado !== null) return;
        if (chave === null || !CAMPOS_PANO.has(chave) || typeof v !== "string") return;
        const pano = decodificarValorPanoId(v);
        if (pano !== null) estado.achado = pano;
      });
      if (estado.achado !== null) return estado.achado;
    } catch {
    }
    for (const m of texto.matchAll(CAMPO_PANO_REGEX)) {
      const pano = normalizePanoId(m[1] ?? "");
      if (pano !== null) return pano;
    }
    return null;
  }
  var CHAVES_PANO_URL = /* @__PURE__ */ new Set([
    "panoid",
    "pano_id",
    "pano",
    "panoramaid",
    "panorama_id",
    "panorama"
  ]);
  var CHAVES_PANO_JSON = /* @__PURE__ */ new Set([
    "panoid",
    "pano_id",
    "panoramaid",
    "panorama_id",
    "pano",
    "panorama"
  ]);
  var MAX_TEXTO_PANO = 524288;
  var REGEX_URL_TEXTO = /https?:\/\/[^\s"'<>\\]+/g;
  var REGEX_PARAM_PANO = /(?:^|[?&])(?:panoid|pano_id|pano|panoramaid|panorama_id|panorama)=([A-Za-z0-9_%-]{1,160})/gi;
  function extrairPanoIdDeUrl(url) {
    if (typeof url !== "string" || url === "" || url.length > 4096) return null;
    let u;
    try {
      u = new URL(url, "https://gg.invalid/");
    } catch {
      return null;
    }
    let temK = false;
    let valorP = null;
    for (const [chave, valor] of u.searchParams) {
      const k = chave.toLowerCase();
      if (k === "k") {
        temK = true;
        continue;
      }
      if (k === "p") {
        if (valorP === null) valorP = valor;
        continue;
      }
      if (!CHAVES_PANO_URL.has(k)) continue;
      const pano = normalizarPanoIdFlexivel(valor);
      if (pano !== null) return pano;
    }
    if (temK && valorP !== null) return normalizarPanoIdFlexivel(valorP);
    return null;
  }
  function extrairPanoIdsDeTexto(texto, limite = 4) {
    const saida = [];
    const max = typeof limite === "number" && Number.isFinite(limite) && limite > 0 ? Math.min(8, Math.trunc(limite)) : 4;
    if (typeof texto !== "string" || texto === "") return saida;
    const recorte = texto.length > MAX_TEXTO_PANO ? texto.slice(0, MAX_TEXTO_PANO) : texto;
    const vistos = /* @__PURE__ */ new Set();
    const adicionar = (pano) => {
      if (pano === null || vistos.has(pano) || saida.length >= max) return;
      vistos.add(pano);
      saida.push(pano);
    };
    for (const id of extrairPanoIdsDeFrameWS(recorte)) {
      adicionar(id);
      if (saida.length >= max) return saida;
    }
    let json;
    let parseou = false;
    try {
      json = JSON.parse(recorte);
      parseou = true;
    } catch {
      parseou = false;
    }
    if (parseou) {
      caminhar(json, (chave, v) => {
        if (chave === null || typeof v !== "string") return;
        if (!CHAVES_PANO_JSON.has(chave.toLowerCase())) return;
        adicionar(decodificarValorPanoId(v));
      });
      if (saida.length >= max) return saida;
    }
    for (const m of recorte.matchAll(REGEX_URL_TEXTO)) {
      const url = (m[0] ?? "").replace(/\\u0026/gi, "&").replace(/&amp;/gi, "&").replace(/\\\//g, "/");
      adicionar(extrairPanoIdDeUrl(url));
      if (saida.length >= max) return saida;
    }
    for (const m of recorte.matchAll(REGEX_PARAM_PANO)) {
      let valor = m[1] ?? "";
      try {
        valor = decodeURIComponent(valor);
      } catch {
      }
      adicionar(normalizarPanoIdFlexivel(valor));
      if (saida.length >= max) return saida;
    }
    return saida;
  }
  function extrairMetaDaRodada(texto) {
    const meta = {};
    if (typeof texto !== "string" || texto === "") return meta;
    let json;
    try {
      json = JSON.parse(texto);
    } catch {
      return meta;
    }
    const estado = { rodadaAtual: null, rodada: null, total: null, modo: null, proibido: null };
    caminhar(json, (chave, v) => {
      if (chave === null) return;
      const k = chave.toLowerCase();
      if (typeof v === "number" && Number.isFinite(v) && v >= 1) {
        if (estado.rodadaAtual === null && k === "currentroundnumber") estado.rodadaAtual = Math.trunc(v);
        if (estado.rodada === null && CAMPOS_RODADA.has(k)) estado.rodada = Math.trunc(v);
      }
      if (estado.total === null && CAMPOS_TOTAL.has(k) && typeof v === "number" && Number.isFinite(v) && v > 0) estado.total = Math.trunc(v);
      if (estado.total === null && k === "rounds" && Array.isArray(v) && v.length > 0) estado.total = v.length;
      if (estado.modo === null && CAMPOS_MODO.has(k) && typeof v === "string") {
        const m = v.trim().toLowerCase();
        if (m === "move" || m === "nomove") estado.modo = m;
      }
      if (estado.proibido === null && k === "forbidmoving" && typeof v === "boolean") estado.proibido = v;
    });
    const rodada = estado.rodadaAtual ?? estado.rodada;
    if (rodada !== null) meta.rodada = rodada;
    if (estado.total !== null) meta.total = estado.total;
    const modo = estado.modo ?? (estado.proibido === true ? "nomove" : estado.proibido === false ? "move" : null);
    if (modo !== null) meta.modo = modo;
    return meta;
  }
  var HOOK_BINDING = "__ggHooksHostNotify";

  // src/host/hooks/tipos.ts
  var HOOKS_VERSAO = 1;
  var HOOKS_MARCA = "__GG_HOOKS__";
  var HOOKS_CONFIG_GLOBAL = "__GG_HOOKS_CONFIG__";
  var MAX_DADOS_EVENTO = 18e4;
  var MAX_FRAME_PADRAO = 262144;
  var MAX_TEXTO_PADRAO = 7e5;
  function booleano(v, padrao) {
    return typeof v === "boolean" ? v : padrao;
  }
  function inteiroLimite(v, padrao, minimo, maximo) {
    if (typeof v !== "number" || !Number.isFinite(v)) return padrao;
    const n = Math.trunc(v);
    if (n < minimo || n > maximo) return padrao;
    return n;
  }
  function normalizarConfigHooks(parcial) {
    const p = parcial !== null && typeof parcial === "object" ? parcial : {};
    return {
      ws: booleano(p.ws, true),
      fetch: booleano(p.fetch, true),
      maps: booleano(p.maps, true),
      wsSend: booleano(p.wsSend, true),
      clones: booleano(p.clones, true),
      maxFrameChars: inteiroLimite(p.maxFrameChars, MAX_FRAME_PADRAO, 4096, 2e6),
      maxTexto: inteiroLimite(p.maxTexto, MAX_TEXTO_PADRAO, 4096, 2e6)
    };
  }
  function copiarConfigHooks(cfg) {
    return {
      ws: cfg.ws,
      fetch: cfg.fetch,
      maps: cfg.maps,
      wsSend: cfg.wsSend,
      clones: cfg.clones,
      maxFrameChars: cfg.maxFrameChars,
      maxTexto: cfg.maxTexto
    };
  }

  // src/host/hooks/nucleo.ts
  var MAX_RECENTES_INTERNO = 256;
  var CLONE_HOSTS = [
    /(^|\.)openguessr\.com$/i,
    /(^|\.)worldguessr\.com$/i,
    /(^|\.)freeguessr\.com$/i,
    /(^|\.)guesswhereyouare\.(?:com|info)$/i,
    /(^|\.)geotastic\.net$/i
  ];
  var REGEX_HOST_JOGO = /(^|\.)(?:geoguessr\.com|openguessr\.com|worldguessr\.com|freeguessr\.com|guesswhereyouare\.(?:com|info)|geotastic\.net)$/i;
  var REGEX_ROTA_API_JOGO = /\/(?:api\/(?:v\d+\/)?(?:games?|duels?|rounds?|challenges?|dailies|daily|matches?|multiplayer|competitions?|location-health|streaks?|guess|guesses|panoramas?|streetview)\b|\/game\b|\/round\b|\/duel\b|\/match\b|\/challenge\b|\/location-health\b|\/panorama\b|\/streetview\b|\/pano\b|getPanorama)/i;
  function pareceJson(texto) {
    const t = texto.trimStart();
    return t.length > 1 && (t[0] === "{" || t[0] === "[");
  }
  function ehHostJogo(host) {
    return typeof host === "string" && host !== "" && REGEX_HOST_JOGO.test(host);
  }
  function ehDominioJogo(win) {
    return ehHostJogo(hostnameDe(win));
  }
  function urlSanitizada(win, url) {
    try {
      const URLC = win.URL;
      if (typeof URLC === "function") {
        const base = hrefDe(win);
        const u = new URLC(url, base !== "" ? base : void 0);
        const origem = u.origin === "null" ? "" : u.origin;
        const saida = `${origem}${u.pathname}`;
        return saida.slice(0, 400);
      }
    } catch {
    }
    return url.split(/[?#]/, 1)[0]?.slice(0, 400) ?? "";
  }
  function urlApiJogo(win, url) {
    if (typeof url !== "string" || url === "" || url.length > 2048) return false;
    if (!REGEX_ROTA_API_JOGO.test(url)) return false;
    try {
      const URLC = win.URL;
      if (typeof URLC === "function") {
        const base = hrefDe(win);
        const u = new URLC(url, base !== "" ? base : "https://gg.invalid/");
        if (u.protocol !== "https:" && u.protocol !== "http:") return false;
        if (u.hostname === "gg.invalid") return ehDominioJogo(win);
        return ehHostJogo(u.hostname);
      }
    } catch {
    }
    const m = /^https?:\/\/([^/:?#]+)/i.exec(url);
    if (m !== null) return ehHostJogo(m[1] ?? "");
    return url.startsWith("/") && ehDominioJogo(win);
  }
  function metaLimpa(meta) {
    const saida = {};
    if (typeof meta.rodada === "number" && Number.isFinite(meta.rodada)) saida.rodada = Math.trunc(meta.rodada);
    if (typeof meta.total === "number" && Number.isFinite(meta.total)) saida.total = Math.trunc(meta.total);
    if (typeof meta.modo === "string" && meta.modo !== "") saida.modo = meta.modo;
    return saida;
  }
  function hostnameDe(win) {
    try {
      const loc = win.location;
      return loc !== null && loc !== void 0 && typeof loc.hostname === "string" ? loc.hostname : "";
    } catch {
      return "";
    }
  }
  function hrefDe(win) {
    try {
      const loc = win.location;
      return loc !== null && loc !== void 0 && typeof loc.href === "string" ? loc.href : "";
    } catch {
      return "";
    }
  }
  function ehClone(win) {
    const host = hostnameDe(win);
    return host !== "" && CLONE_HOSTS.some((re) => re.test(host));
  }
  function urlCandidataPano(url) {
    return typeof url === "string" && url.length > 8 && url.length <= 2048 && /panoid|pano_id|panorama|[?&]p=/i.test(url);
  }
  function extrairPanoDeCorpo(win, texto) {
    try {
      const porJson = extrairPanoIdDeLocationHealth(texto);
      if (porJson !== null) return porJson;
    } catch {
    }
    try {
      const USP = win.URLSearchParams;
      if (typeof USP === "function") {
        const params = new USP(texto);
        const bruto = params.get("panoId");
        if (bruto !== null) return normalizarPanoIdFlexivel(bruto);
      }
    } catch {
    }
    return null;
  }
  function textoDeCorpo(win, corpo) {
    if (typeof corpo === "string") return corpo;
    if (corpo === null || corpo === void 0) return null;
    try {
      const USP = win.URLSearchParams;
      if (typeof USP === "function" && corpo instanceof USP) return corpo.toString();
    } catch {
    }
    return null;
  }
  function urlDeFetch(win, input) {
    if (typeof input === "string") return input;
    const URLC = win.URL;
    if (typeof URLC === "function" && input instanceof URLC) return input.href;
    if (input !== null && typeof input === "object" && typeof input.url === "string") {
      return input.url;
    }
    return "";
  }
  function instalarHooks(opcoes) {
    const win = opcoes.win;
    const existente = win[HOOKS_MARCA];
    if (existente !== void 0 && existente !== null && existente.instalado === true) return existente;
    const config = normalizarConfigHooks(opcoes.config);
    const origem = typeof opcoes.origem === "string" && opcoes.origem !== "" ? opcoes.origem : "pagina";
    const vistos = /* @__PURE__ */ new Set();
    const emitirSeguro = (evento) => {
      try {
        opcoes.emitir(evento);
      } catch {
      }
    };
    const anunciar = (candidatos) => {
      for (const ev of candidatos) {
        try {
          if (ev === null || typeof ev !== "object") continue;
          const panoId = typeof ev.panoId === "string" && ev.panoId !== "" ? normalizarPanoIdFlexivel(ev.panoId) : null;
          if (panoId === null) continue;
          const meta = metaLimpa({ rodada: ev.rodada, total: ev.total, modo: ev.modo });
          const chave = `${panoId}|${ev.origem}|${meta.rodada ?? ""}|${meta.total ?? ""}|${meta.modo ?? ""}`;
          if (vistos.has(chave)) continue;
          vistos.add(chave);
          if (vistos.size > MAX_RECENTES_INTERNO) {
            for (const k of vistos) {
              if (vistos.size <= MAX_RECENTES_INTERNO / 2) break;
              vistos.delete(k);
            }
          }
          emitirSeguro({ tipo: "pano", panoId, origem: ev.origem, ...meta });
        } catch {
        }
      }
    };
    const processarCorpoHealth = (url, corpo, origemEvento) => {
      try {
        if (typeof url !== "string" || !/location-health\/loaded/i.test(url)) return;
        const texto = textoDeCorpo(win, corpo);
        if (texto === null || texto === "") return;
        const panoId = extrairPanoDeCorpo(win, texto);
        if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: origemEvento }]);
      } catch {
      }
    };
    const observarUrlPano = (url, origemEvento) => {
      try {
        if (!urlCandidataPano(url)) return;
        const panoId = extrairPanoIdDeUrl(url);
        if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: origemEvento }]);
      } catch {
      }
    };
    const anunciarWs = (direcao, dados, url) => {
      try {
        if (!pareceJson(dados) || dados.length > MAX_DADOS_EVENTO) return;
        emitirSeguro(url !== void 0 && url !== "" ? { tipo: "ws", direcao, dados, url } : { tipo: "ws", direcao, dados });
      } catch {
      }
    };
    const observarResposta = (url, texto, origemEvento, status) => {
      try {
        if (!ehDominioJogo(win)) return;
        if (ehClone(win) && !config.clones) return;
        if (typeof url !== "string" || !urlApiJogo(win, url)) return;
        if (typeof texto !== "string" || texto === "" || texto.length > config.maxTexto) return;
        if (pareceJson(texto) && texto.length <= MAX_DADOS_EVENTO) {
          const origemApi = origemEvento.startsWith("xhr") ? "xhr" : "fetch";
          const eventoApi = {
            tipo: "api",
            origem: origemApi,
            url: urlSanitizada(win, url),
            dados: texto
          };
          if (typeof status === "number" && Number.isFinite(status)) eventoApi.status = Math.trunc(status);
          emitirSeguro(eventoApi);
        }
        const ids = extrairPanoIdsDeTexto(texto, 4);
        if (ids.length === 0) return;
        let meta = {};
        try {
          meta = metaLimpa(extrairMetaDaRodada(texto));
        } catch {
          meta = {};
        }
        const eventos = [];
        for (const panoId of ids) eventos.push({ tipo: "pano", panoId, origem: origemEvento, ...meta });
        anunciar(eventos);
      } catch {
      }
    };
    const instalarWebSocket = () => {
      try {
        const Orig = win.WebSocket;
        if (!config.ws || typeof Orig !== "function") return false;
        const clone = ehClone(win);
        const Hook = function(url, protocols) {
          const ws = protocols === void 0 ? new Orig(url) : new Orig(url, protocols);
          const urlConexao = urlSanitizada(win, String(url));
          try {
            const enviarOrig = ws.send;
            if (typeof enviarOrig === "function") {
              ws.send = function(dados, ...rest) {
                try {
                  if (typeof dados === "string" && dados.length > 0) {
                    if (dados.length <= MAX_DADOS_EVENTO) anunciarWs("enviado", dados, urlConexao);
                  }
                } catch {
                }
                return enviarOrig.apply(ws, [dados, ...rest]);
              };
            }
          } catch {
          }
          try {
            ws.addEventListener("message", (ev) => {
              try {
                const dados = ev.data;
                if (typeof dados !== "string" || dados === "" || dados.length > config.maxFrameChars) return;
                if (dados.length <= MAX_DADOS_EVENTO) anunciarWs("recebido", dados, urlConexao);
                let ids = [];
                if (clone) {
                  if (!/pano|streetview|panoram|[?&]p=/i.test(dados)) return;
                  ids = extrairPanoIdsDeTexto(dados, 4);
                } else {
                  if (!/pano/i.test(dados)) return;
                  ids = extrairPanoIdsDeFrameWS(dados);
                }
                if (ids.length === 0) return;
                const meta = metaLimpa(extrairMetaDaRodada(dados));
                const eventos = [];
                for (const id of ids) eventos.push({ tipo: "pano", panoId: id, origem: "ws", ...meta });
                anunciar(eventos);
              } catch {
              }
            });
          } catch {
          }
          return ws;
        };
        Hook.prototype = Orig.prototype;
        try {
          Object.setPrototypeOf(Hook, Orig);
        } catch {
        }
        try {
          Object.defineProperty(Hook, "name", { value: "WebSocket", configurable: true });
        } catch {
        }
        win.WebSocket = Hook;
        return true;
      } catch {
        return false;
      }
    };
    const instalarFetch = () => {
      try {
        const orig = win.fetch;
        if (!config.fetch || typeof orig !== "function") return false;
        const hook = function(...args) {
          try {
            const input = args[0];
            const init = args[1];
            const url = urlDeFetch(win, input);
            if (/location-health\/loaded/i.test(url)) {
              if (init !== void 0 && init.body !== void 0 && init.body !== null) {
                processarCorpoHealth(url, init.body, "fetch");
              } else if (typeof input !== "string" && input !== null && typeof input === "object") {
                const URLC = win.URL;
                const ehURL = typeof URLC === "function" && input instanceof URLC;
                if (!ehURL) {
                  try {
                    const cloneReq = input.clone();
                    void cloneReq.text().then(
                      (texto) => processarCorpoHealth(url, texto, "fetch"),
                      () => void 0
                    );
                  } catch {
                  }
                }
              }
            }
            observarUrlPano(url, "fetch-url");
          } catch {
          }
          const alvo = this === void 0 || this === null ? win : this;
          const promessa = orig.apply(alvo, args);
          try {
            const input = args[0];
            const url = urlDeFetch(win, input);
            if (ehDominioJogo(win) && urlApiJogo(win, url)) {
              void promessa.then(
                (resp) => {
                  try {
                    if (resp === null || resp === void 0 || typeof resp.clone !== "function") return;
                    const tipo = resp.headers && typeof resp.headers.get === "function" ? resp.headers.get("content-type") ?? "" : "";
                    if (tipo !== "" && !/json|text|javascript|xml/i.test(tipo)) return;
                    const copia = resp.clone();
                    const status = typeof resp.status === "number" ? resp.status : void 0;
                    void copia.text().then(
                      (texto) => observarResposta(url, texto, "fetch-resposta", status),
                      () => void 0
                    );
                  } catch {
                  }
                },
                () => void 0
              );
            }
          } catch {
          }
          return promessa;
        };
        win.fetch = hook;
        return true;
      } catch {
        return false;
      }
    };
    const instalarXhr = () => {
      try {
        const XHR = win.XMLHttpRequest;
        if (!config.fetch || typeof XHR !== "function" || !XHR.prototype) return false;
        const proto = XHR.prototype;
        const abrirOrig = proto.open;
        const enviarOrig = proto.send;
        if (typeof abrirOrig !== "function" || typeof enviarOrig !== "function") return false;
        proto.open = function(...args) {
          try {
            this.__ggUrl = typeof args[1] === "string" ? args[1] : String(args[1] ?? "");
          } catch {
          }
          return abrirOrig.apply(this, args);
        };
        proto.send = function(corpo) {
          try {
            const url = typeof this.__ggUrl === "string" ? this.__ggUrl : "";
            observarUrlPano(url, "xhr-url");
            if (/location-health\/loaded/i.test(url)) {
              if (corpo !== void 0 && corpo !== null) processarCorpoHealth(url, corpo, "xhr");
              try {
                this.addEventListener(
                  "load",
                  () => {
                    try {
                      if (this.responseType === "" || this.responseType === "text") {
                        const texto = this.responseText;
                        if (typeof texto === "string" && texto !== "") {
                          const panoId = extrairPanoDeCorpo(win, texto);
                          if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: "xhr-resposta" }]);
                        }
                      }
                    } catch {
                    }
                  },
                  { once: true }
                );
              } catch {
              }
            } else if (ehDominioJogo(win) && urlApiJogo(win, url)) {
              try {
                this.addEventListener(
                  "load",
                  () => {
                    try {
                      if (this.responseType === "" || this.responseType === "text") {
                        const texto = this.responseText;
                        if (typeof texto === "string" && texto !== "") {
                          const status = typeof this.status === "number" ? this.status : void 0;
                          observarResposta(url, texto, "xhr-resposta", status);
                        }
                      }
                    } catch {
                    }
                  },
                  { once: true }
                );
              } catch {
              }
            }
          } catch {
          }
          return enviarOrig.apply(this, arguments);
        };
        return true;
      } catch {
        return false;
      }
    };
    let ultimoRecursoIdx = 0;
    const observarElementoPano = (el, origemEvento) => {
      try {
        if (el === null || el === void 0 || typeof el !== "object") return;
        const elemento = el;
        if (elemento.nodeType !== 1) return;
        const tag = elemento.tagName;
        if (tag !== "IFRAME" && tag !== "IMG" && tag !== "EMBED" && tag !== "SOURCE" && tag !== "OBJECT") return;
        const bruto = typeof elemento.getAttribute === "function" ? elemento.getAttribute(tag === "OBJECT" ? "data" : "src") : null;
        if (typeof bruto === "string" && bruto !== "") observarUrlPano(bruto, origemEvento);
      } catch {
      }
    };
    const varrerRecursos = (origemEvento) => {
      try {
        const perf = win.performance;
        if (perf === void 0 || perf === null || typeof perf.getEntriesByType !== "function") return;
        const entradas = perf.getEntriesByType("resource");
        const total = entradas.length;
        if (total < ultimoRecursoIdx) ultimoRecursoIdx = 0;
        const inicio = Math.max(ultimoRecursoIdx, total - 400);
        for (let i = inicio; i < total; i++) {
          const nome = entradas[i]?.name;
          if (typeof nome !== "string" || nome === "") continue;
          if (!/panoid|streetviewpixels|panorama|[?&]p=/i.test(nome)) continue;
          const panoId = extrairPanoIdDeUrl(nome);
          if (panoId !== null) anunciar([{ tipo: "pano", panoId, origem: origemEvento }]);
        }
        ultimoRecursoIdx = total;
      } catch {
      }
    };
    const varrerPagina = () => {
      try {
        if (!ehClone(win)) return;
        try {
          observarUrlPano(hrefDe(win), "url");
        } catch {
        }
        varrerRecursos("resource");
        const doc = win.document;
        if (doc === void 0 || doc === null || typeof doc.querySelectorAll !== "function") return;
        const candidatos = doc.querySelectorAll("iframe[src],img[src],embed[src],object[data]");
        const lim = Math.min(candidatos.length, 120);
        for (let i = 0; i < lim; i++) {
          const el = candidatos[i];
          if (el !== void 0) observarElementoPano(el, "dom");
        }
      } catch {
      }
    };
    const instalarObservadorDom = () => {
      try {
        const MO = win.MutationObserver;
        const doc = win.document;
        if (typeof MO !== "function" || doc === void 0 || doc === null) return;
        const iniciar = () => {
          try {
            const raiz = doc.documentElement;
            if (raiz === null || raiz === void 0) return;
            const obs = new MO((mutacoes) => {
              try {
                for (const m of mutacoes) {
                  if (m.type === "attributes") {
                    observarElementoPano(m.target, "dom");
                  } else if (m.type === "childList") {
                    for (const no of Array.from(m.addedNodes ?? [])) {
                      const node = no;
                      if (node === null || node === void 0 || node.nodeType !== 1) continue;
                      observarElementoPano(node, "dom");
                      let filhos = null;
                      try {
                        filhos = typeof node.querySelectorAll === "function" ? node.querySelectorAll("iframe[src],img[src],embed[src],object[data]") : null;
                      } catch {
                        filhos = null;
                      }
                      if (filhos === null) continue;
                      const lim = Math.min(filhos.length, 40);
                      for (let i = 0; i < lim; i++) {
                        const f = filhos[i];
                        if (f !== void 0) observarElementoPano(f, "dom");
                      }
                    }
                  }
                }
              } catch {
              }
            });
            obs.observe(raiz, {
              childList: true,
              subtree: true,
              attributes: true,
              attributeFilter: ["src", "data"]
            });
          } catch {
          }
        };
        if (doc.documentElement !== null && doc.documentElement !== void 0) iniciar();
        else if (typeof doc.addEventListener === "function") doc.addEventListener("DOMContentLoaded", iniciar, { once: true });
        return;
      } catch {
      }
    };
    const instalarAdaptadoresClones = () => {
      try {
        if (!config.clones || !ehClone(win)) return false;
        instalarObservadorDom();
        varrerPagina();
        if (typeof win.setInterval === "function") win.setInterval(varrerPagina, 3e3);
        return true;
      } catch {
        return false;
      }
    };
    const recursos = { ws: false, fetch: false, xhr: false, clones: false };
    const api = {
      instalado: true,
      versao: HOOKS_VERSAO,
      origem,
      config: copiarConfigHooks(config),
      recursos
    };
    try {
      win[HOOKS_MARCA] = api;
    } catch {
    }
    recursos.ws = instalarWebSocket();
    recursos.fetch = instalarFetch();
    recursos.xhr = instalarXhr();
    recursos.clones = instalarAdaptadoresClones();
    emitirSeguro({
      tipo: "pronto",
      versao: HOOKS_VERSAO,
      origem,
      config: copiarConfigHooks(config),
      recursos: { ...recursos }
    });
    return api;
  }

  // src/host/hooks/entrada.ts
  (function() {
    try {
      const g = globalThis;
      const bruto = g[HOOKS_CONFIG_GLOBAL];
      const cfg = bruto !== null && typeof bruto === "object" && !Array.isArray(bruto) ? bruto : {};
      const binding = typeof cfg.binding === "string" && /^[A-Za-z_$][A-Za-z0-9_$]{0,80}$/.test(cfg.binding) ? cfg.binding : HOOK_BINDING;
      const origem = typeof cfg.origem === "string" && cfg.origem !== "" ? cfg.origem.slice(0, 40) : "host";
      const configParcial = cfg.config !== null && typeof cfg.config === "object" && !Array.isArray(cfg.config) ? cfg.config : cfg;
      const fila = [];
      let timer = null;
      let tentativas = 0;
      const chamarBinding = (payload) => {
        try {
          const fn = g[binding];
          if (typeof fn !== "function") return false;
          fn(payload);
          return true;
        } catch {
          return false;
        }
      };
      const drenar = () => {
        while (fila.length > 0) {
          const proximo = fila[0];
          if (proximo === void 0) {
            fila.shift();
            continue;
          }
          if (!chamarBinding(proximo)) return;
          fila.shift();
        }
      };
      const MAX_TENTATIVAS = 8;
      const agendar = () => {
        if (timer !== null || tentativas >= MAX_TENTATIVAS) return;
        const agendarFn = g.setTimeout;
        if (typeof agendarFn !== "function") return;
        tentativas++;
        try {
          timer = agendarFn(() => {
            timer = null;
            drenar();
            if (fila.length === 0) {
              tentativas = 0;
              return;
            }
            if (tentativas >= MAX_TENTATIVAS) {
              fila.length = 0;
              tentativas = 0;
              return;
            }
            agendar();
          }, 250);
          const t = timer;
          t?.unref?.();
        } catch {
          timer = null;
        }
      };
      const enviar = (evento) => {
        let payload;
        try {
          payload = JSON.stringify({ v: 1, ...evento });
        } catch {
          return;
        }
        if (fila.length === 0 && chamarBinding(payload)) return;
        fila.push(payload);
        if (fila.length > 64) fila.splice(0, fila.length - 64);
        if (tentativas >= MAX_TENTATIVAS) tentativas = MAX_TENTATIVAS - 1;
        agendar();
      };
      const win = typeof window !== "undefined" ? window : g;
      instalarHooks({
        win,
        origem,
        config: configParcial,
        emitir: enviar
      });
      drenar();
    } catch {
    }
  })();
})();
