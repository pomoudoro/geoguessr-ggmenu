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
    const vistos2 = /* @__PURE__ */ new Set();
    const adicionar = (pano) => {
      if (pano !== null && !vistos2.has(pano)) {
        vistos2.add(pano);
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
    const vistos2 = /* @__PURE__ */ new Set();
    const adicionar = (pano) => {
      if (pano === null || vistos2.has(pano) || saida.length >= max) return;
      vistos2.add(pano);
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
  function tentarJsonObj(v) {
    if (typeof v !== "string") return v;
    const t = v.trim();
    if (t === "" || t[0] !== "{" && t[0] !== "[") return v;
    try {
      return JSON.parse(t);
    } catch {
      return v;
    }
  }
  var REGEX_EMOTE_CHAT = /^:[a-z0-9_+-]{1,24}:$/;
  function validarFrameEmoteSintetico(texto) {
    if (typeof texto !== "string" || texto === "" || texto.length > 16384) return false;
    let raiz;
    try {
      raiz = JSON.parse(texto);
    } catch {
      return false;
    }
    if (raiz === null || typeof raiz !== "object" || Array.isArray(raiz)) return false;
    const obj = raiz;
    if (obj.code !== "ChatMessage") return false;
    const topic = typeof obj.topic === "string" ? obj.topic : "";
    if (!/^chat:/i.test(topic) || topic.length > 120) return false;
    const payload = tentarJsonObj(obj.payload);
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) return false;
    const p = payload;
    if (p.payloadType !== "Emote") return false;
    const emote = typeof p.textPayload === "string" ? p.textPayload.trim().toLowerCase() : "";
    if (!REGEX_EMOTE_CHAT.test(emote)) return false;
    const sourceId = typeof p.sourceId === "string" ? p.sourceId.trim() : "";
    return sourceId !== "" && sourceId.length <= 64;
  }

  // src/host/hooks/tipos.ts
  var HOOKS_VERSAO = 1;
  var HOOKS_MARCA = "__GG_HOOKS__";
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

  // src/host/hooks/maps.ts
  var MAPS_MARCA = "__GG_MAPS__";
  var MAPS_VERSAO = 1;
  var MAX_INSTANCIAS = 8;
  var MAX_LINKS = 12;
  var MIN_EMISSAO_MS = 250;
  var INTERVALO_POLL_MS = 200;
  var INTERVALO_POLL_LENTO_MS = 1e3;
  var TENTATIVAS_POLL_RAPIDO = 150;
  var MAX_ESTADO_LINKS = 4;
  function finito(v) {
    return typeof v === "number" && Number.isFinite(v);
  }
  function arred(v, casas = 4) {
    if (!Number.isFinite(v)) return 0;
    const f = Math.pow(10, casas);
    return Math.round(v * f) / f;
  }
  function limitar(v, min, max) {
    return Math.min(max, Math.max(min, v));
  }
  function normHeading(h) {
    return (h % 360 + 360) % 360;
  }
  function deltaHeading(a, b) {
    return normHeading(a - b + 180) - 180;
  }
  function yMercator(lat) {
    const rad = lat * Math.PI / 180;
    return (1 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / Math.PI) / 2;
  }
  function latDeMercator(y) {
    return (2 * Math.atan(Math.exp(Math.PI * (1 - 2 * y))) - Math.PI / 2) * (180 / Math.PI);
  }
  function chamar(obj, nome, args = []) {
    try {
      if (obj === null || obj === void 0) return void 0;
      const f = obj[nome];
      if (typeof f === "function") return f.apply(obj, args);
    } catch {
    }
    return void 0;
  }
  function lerLatLng(valor) {
    if (valor === null || valor === void 0 || typeof valor !== "object") return null;
    let lat;
    let lng;
    try {
      lat = typeof valor.lat === "function" ? valor.lat() : valor.lat;
      lng = typeof valor.lng === "function" ? valor.lng() : valor.lng;
    } catch {
      return null;
    }
    if (!finito(lat) || !finito(lng)) return null;
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
    return { lat, lng };
  }
  function criarLatLng(win, lat, lng) {
    try {
      const C = win?.google?.maps?.LatLng;
      if (typeof C === "function") return new C(lat, lng);
    } catch {
    }
    return { lat, lng };
  }
  function lerRectEl(el) {
    try {
      if (el === null || el === void 0 || typeof el.getBoundingClientRect !== "function") return null;
      const r = el.getBoundingClientRect();
      if (r === null || r === void 0) return null;
      const x = typeof r.x === "number" && Number.isFinite(r.x) ? r.x : typeof r.left === "number" ? r.left : NaN;
      const y = typeof r.y === "number" && Number.isFinite(r.y) ? r.y : typeof r.top === "number" ? r.top : NaN;
      const width = typeof r.width === "number" && Number.isFinite(r.width) ? r.width : NaN;
      const height = typeof r.height === "number" && Number.isFinite(r.height) ? r.height : NaN;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !(width > 0) || !(height > 0)) return null;
      if (width > 1e5 || height > 1e5) return null;
      return { x, y, width, height };
    } catch {
      return null;
    }
  }
  function rectValido(v) {
    if (v === null || v === void 0 || typeof v !== "object") return null;
    const x = v.x;
    const y = v.y;
    const width = v.width;
    const height = v.height;
    if (!finito(x) || !finito(y) || !finito(width) || !finito(height) || !(width > 0) || !(height > 0)) return null;
    return { x, y, width, height };
  }
  function rectCombina(rect, alvo) {
    if (rect === null) return false;
    const a = rectValido(alvo);
    if (a === null) return true;
    const tol = finito(alvo?.tolerancia) ? Math.max(0, Math.min(200, alvo.tolerancia)) : 8;
    return Math.abs(rect.x - a.x) <= tol && Math.abs(rect.y - a.y) <= tol && Math.abs(rect.width - a.width) <= tol && Math.abs(rect.height - a.height) <= tol;
  }
  function extrairPontoProjecao(p) {
    if (p === null || p === void 0 || typeof p !== "object") return null;
    let x;
    let y;
    try {
      x = p.x;
      y = p.y;
    } catch {
      return null;
    }
    if (!finito(x) || !finito(y)) return null;
    if (Math.abs(x) > 1e6 || Math.abs(y) > 1e6) return null;
    return { x, y };
  }
  function extrairLinks(obj) {
    let bruto;
    try {
      bruto = chamar(obj, "getLinks");
    } catch {
      bruto = void 0;
    }
    if (!Array.isArray(bruto)) return [];
    const saida = [];
    const lim = Math.min(bruto.length, MAX_LINKS);
    for (let i = 0; i < lim; i++) {
      const item = bruto[i];
      if (item === null || item === void 0 || typeof item !== "object") continue;
      const h = item.heading;
      if (!finito(h)) continue;
      const link = { heading: arred(normHeading(h), 2) };
      const panoBruto = item.pano ?? item.panoId;
      const panoId = normalizarPanoIdFlexivel(panoBruto);
      if (panoId !== null) link.panoId = panoId;
      saida.push(link);
    }
    return saida;
  }
  function instalarMapsHook(opcoes) {
    const win = opcoes.win;
    const config = opcoes.config;
    const emitir = opcoes.emitir;
    if (!config.maps) return false;
    try {
      const existente = win[MAPS_MARCA];
      if (existente !== null && existente !== void 0 && typeof existente === "object" && existente.instalado === true) {
        return true;
      }
    } catch {
    }
    const instancias = [];
    const embrulhados = /* @__PURE__ */ new WeakSet();
    const googleObservados = /* @__PURE__ */ new WeakSet();
    const eventosInstalados = /* @__PURE__ */ new WeakSet();
    const ultimaEmissao = /* @__PURE__ */ new Map();
    let seq = 0;
    let timerPoll = null;
    let tentativasPoll = 0;
    let parado = false;
    let googleAtual = void 0;
    const instaladoEm = /* @__PURE__ */ new Map();
    const chamarEmitir = (ev) => {
      try {
        emitir(ev);
      } catch {
      }
    };
    const emitirThrottled = (chave, ev, forcar = false) => {
      const agora = Date.now();
      const anterior = ultimaEmissao.get(chave);
      if (!forcar && anterior !== void 0 && agora - anterior < MIN_EMISSAO_MS) return;
      ultimaEmissao.set(chave, agora);
      if (ultimaEmissao.size > 64) {
        for (const k of ultimaEmissao.keys()) {
          if (ultimaEmissao.size <= 32) break;
          ultimaEmissao.delete(k);
        }
      }
      chamarEmitir(ev);
    };
    const rectDaInstancia = (inst) => {
      if (inst.tipo === "map") {
        const div = chamar(inst.obj, "getDiv");
        const r2 = lerRectEl(div);
        if (r2 !== null) return r2;
      }
      const r = lerRectEl(inst.div);
      if (r !== null) return r;
      try {
        if (inst.div && inst.div.parentElement) return lerRectEl(inst.div.parentElement);
      } catch {
      }
      return null;
    };
    const acharInstancia = (tipo, rectAlvo) => {
      const temAlvo = rectAlvo !== null && rectAlvo !== void 0;
      for (let i = instancias.length - 1; i >= 0; i--) {
        const inst = instancias[i];
        if (inst === void 0 || inst.tipo !== tipo) continue;
        if (temAlvo && !rectCombina(rectDaInstancia(inst), rectAlvo)) continue;
        return inst;
      }
      return null;
    };
    const lerPanoId = (obj) => {
      const bruto = chamar(obj, "getPano");
      if (typeof bruto !== "string" || bruto.trim() === "" || bruto.length > 512) return null;
      return normalizarPanoIdFlexivel(bruto);
    };
    const lerPov = (obj) => {
      const pov = chamar(obj, "getPov");
      if (pov === null || pov === void 0 || typeof pov !== "object") return null;
      const heading = typeof pov.heading === "number" && Number.isFinite(pov.heading) ? pov.heading : null;
      const pitch = typeof pov.pitch === "number" && Number.isFinite(pov.pitch) ? pov.pitch : null;
      if (heading === null || pitch === null) return null;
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
        rect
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
        rect: rectDaInstancia(inst)
      };
    };
    const emitirPanorama = (obj, evento, forcar = false) => {
      try {
        const panoId = lerPanoId(obj);
        const pov = lerPov(obj);
        const zoom = lerZoom(obj);
        const pos = lerPosicao(obj);
        if (evento === "pano") {
          if (panoId === null) return;
          const ev2 = { tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId };
          if (pov !== null) {
            ev2.heading = arred(pov.heading, 2);
            ev2.pitch = arred(pov.pitch, 2);
          }
          if (zoom !== null) ev2.zoom = arred(zoom, 3);
          emitirThrottled(`panorama|pano|${panoId}`, ev2, forcar);
          return;
        }
        if (evento === "links") {
          const links = extrairLinks(obj);
          const ev2 = { tipo: "mapa", tipoMapa: "panorama", evento: "links", links };
          if (panoId !== null) ev2.panoId = panoId;
          emitirThrottled(`panorama|links|${panoId ?? ""}`, ev2, forcar);
          return;
        }
        if (evento === "posicao") {
          if (pos === null) return;
          const ev2 = {
            tipo: "mapa",
            tipoMapa: "panorama",
            evento: "posicao",
            lat: arred(pos.lat, 6),
            lng: arred(pos.lng, 6)
          };
          if (panoId !== null) ev2.panoId = panoId;
          emitirThrottled(`panorama|posicao|${panoId ?? ""}`, ev2, forcar);
          return;
        }
        if (pov === null && zoom === null) return;
        const ev = { tipo: "mapa", tipoMapa: "panorama", evento: "pov" };
        if (panoId !== null) ev.panoId = panoId;
        if (pov !== null) {
          ev.heading = arred(pov.heading, 2);
          ev.pitch = arred(pov.pitch, 2);
        }
        if (zoom !== null) ev.zoom = arred(zoom, 3);
        emitirThrottled(`panorama|pov|${panoId ?? ""}`, ev, forcar);
      } catch {
      }
    };
    const emitirMapa = (obj, evento, forcar = false) => {
      try {
        const centro = lerCentro(obj);
        const zoom = lerZoom(obj);
        if (centro === null && zoom === null) return;
        const ev = { tipo: "mapa", tipoMapa: "map", evento };
        if (centro !== null) {
          ev.lat = arred(centro.lat, 6);
          ev.lng = arred(centro.lng, 6);
        }
        if (zoom !== null) ev.zoom = arred(zoom, 3);
        emitirThrottled(`map|${evento}`, ev, forcar);
      } catch {
      }
    };
    const instalarEventos = (obj, tipo) => {
      try {
        if (obj === null || obj === void 0 || typeof obj !== "object") return;
        if (eventosInstalados.has(obj)) return;
        eventosInstalados.add(obj);
        const on = (nome, cb) => {
          try {
            const add = obj.addListener;
            if (typeof add === "function") {
              add.call(obj, nome, () => {
                try {
                  cb();
                } catch {
                }
              });
            }
          } catch {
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
        } else {
          on("center_changed", () => emitirMapa(obj, "centro"));
          on("zoom_changed", () => emitirMapa(obj, "zoom"));
        }
      } catch {
      }
    };
    const registrarInstancia = (obj, tipo, primeiroArg) => {
      try {
        if (obj === null || obj === void 0 || typeof obj !== "object" && typeof obj !== "function") return;
        const existente = instancias.find((i) => i.obj === obj && i.tipo === tipo);
        if (existente !== void 0) return;
        let div = null;
        if (primeiroArg !== null && primeiroArg !== void 0 && typeof primeiroArg === "object") {
          div = primeiroArg;
        } else if (typeof primeiroArg === "string") {
          try {
            const doc = win.document;
            if (doc !== null && doc !== void 0 && typeof doc.getElementById === "function") {
              div = doc.getElementById(primeiroArg);
            }
          } catch {
            div = null;
          }
        }
        instancias.push({ tipo, obj, div, seq: ++seq });
        while (instancias.length > MAX_INSTANCIAS) instancias.shift();
        instalarEventos(obj, tipo);
        if (tipo === "panorama") {
          emitirPanorama(obj, "pano", true);
          emitirPanorama(obj, "links", true);
        } else {
          emitirMapa(obj, "centro", true);
          emitirMapa(obj, "zoom", true);
        }
      } catch {
      }
    };
    const embrulharConstrutor = (original, tipo) => {
      try {
        if (typeof original !== "function") return original;
        if (embrulhados.has(original)) return original;
        let envolvido;
        if (typeof Proxy === "function" && typeof Reflect === "object" && typeof Reflect.construct === "function") {
          envolvido = new Proxy(original, {
            construct(alvo, args, novoAlvo) {
              const inst = Reflect.construct(alvo, args, novoAlvo ?? alvo);
              registrarInstancia(inst, tipo, args[0]);
              return inst;
            }
          });
        } else {
          const Wrapper = function(...args) {
            const inst = Reflect.construct(original, args);
            registrarInstancia(inst, tipo, args[0]);
            return inst;
          };
          try {
            Wrapper.prototype = original.prototype;
            Object.setPrototypeOf(Wrapper, original);
          } catch {
          }
          try {
            Object.defineProperty(Wrapper, "name", { value: original.name, configurable: true });
          } catch {
          }
          envolvido = Wrapper;
        }
        embrulhados.add(original);
        embrulhados.add(envolvido);
        try {
          Object.defineProperty(original, "__ggMapsWrapped", { value: true, configurable: true });
        } catch {
        }
        try {
          Object.defineProperty(envolvido, "__ggMapsWrapped", { value: true, configurable: true });
        } catch {
        }
        return envolvido;
      } catch {
        return original;
      }
    };
    const embrulharImportLibrary = (maps) => {
      let original = null;
      try {
        original = maps.importLibrary;
        if (typeof original !== "function") return original;
        if (embrulhados.has(original)) return original;
        let envolvido;
        if (typeof Proxy === "function" && typeof Reflect === "object" && typeof Reflect.apply === "function") {
          envolvido = new Proxy(original, {
            apply(alvo, thisArg, args) {
              const retorno = Reflect.apply(alvo, thisArg, args);
              if (retorno !== null && retorno !== void 0 && typeof retorno.then === "function") {
                return retorno.then((valor) => {
                  instrumentarAposImport(valor);
                  return valor;
                });
              }
              return retorno;
            }
          });
        } else {
          envolvido = function(...args) {
            const retorno = original.apply(this, args);
            if (retorno !== null && retorno !== void 0 && typeof retorno.then === "function") {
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
      } catch {
        return original;
      }
    };
    const atualizarRecursos = () => {
      try {
        const g = win.google;
        const m = g !== void 0 && g !== null ? g.maps : void 0;
        if (m === void 0 || m === null) return;
        api.recursos.map = embrulhados.has(m.Map);
        api.recursos.panorama = embrulhados.has(m.StreetViewPanorama);
        api.recursos.importLibrary = embrulhados.has(m.importLibrary);
      } catch {
      }
    };
    const instrumentarMaps = (maps) => {
      if (maps === null || maps === void 0 || typeof maps !== "object") return false;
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
      } catch {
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
      } catch {
      }
      try {
        if (typeof maps.importLibrary === "function" && !embrulhados.has(maps.importLibrary)) {
          maps.importLibrary = embrulharImportLibrary(maps);
          mudou = true;
        }
      } catch {
      }
      if (mudou) atualizarRecursos();
      return mudou;
    };
    function instrumentarAposImport(valor) {
      try {
        tentarInstrumentar();
      } catch {
      }
      try {
        if (valor !== null && valor !== void 0 && typeof valor === "object") instrumentarMaps(valor);
      } catch {
      }
    }
    const observarGoogle = (g) => {
      if (g === null || g === void 0 || typeof g !== "object") return;
      if (g !== googleAtual) googleAtual = g;
      const jaObservado = googleObservados.has(g);
      let atualMaps;
      try {
        atualMaps = g.maps;
      } catch {
        atualMaps = void 0;
      }
      if (atualMaps !== void 0 && atualMaps !== null) instrumentarMaps(atualMaps);
      if (jaObservado) return;
      googleObservados.add(g);
      try {
        const desc = Object.getOwnPropertyDescriptor(g, "maps");
        if (desc === void 0 || desc.configurable === true) {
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
              } catch {
              }
            }
          });
        }
      } catch {
      }
    };
    function tentarInstrumentar() {
      try {
        let g = googleAtual;
        if (g === void 0 || g === null) {
          try {
            g = win.google;
          } catch {
            g = void 0;
          }
          if (g !== void 0 && g !== null) googleAtual = g;
        }
        if (g === void 0 || g === null) return false;
        observarGoogle(g);
        let maps;
        try {
          maps = g.maps;
        } catch {
          maps = void 0;
        }
        if (maps === void 0 || maps === null) return false;
        instrumentarMaps(maps);
        return true;
      } catch {
        return false;
      }
    }
    const embrulhouTudo = () => {
      try {
        const g = win.google;
        const maps = g !== void 0 && g !== null ? g.maps : void 0;
        if (maps === void 0 || maps === null) return false;
        const mapOk = typeof maps.Map !== "function" || embrulhados.has(maps.Map);
        const panoOk = typeof maps.StreetViewPanorama !== "function" || embrulhados.has(maps.StreetViewPanorama);
        return mapOk && panoOk && (typeof maps.Map === "function" || typeof maps.StreetViewPanorama === "function");
      } catch {
        return false;
      }
    };
    const agendarPoll = () => {
      if (parado || timerPoll !== null) return;
      try {
        if (win.document === null || win.document === void 0) return;
        if (typeof win.setTimeout !== "function") return;
        const intervalo = tentativasPoll < TENTATIVAS_POLL_RAPIDO ? INTERVALO_POLL_MS : INTERVALO_POLL_LENTO_MS;
        tentativasPoll++;
        timerPoll = win.setTimeout(() => {
          timerPoll = null;
          try {
            tentarInstrumentar();
            if (!embrulhouTudo()) agendarPoll();
          } catch {
          }
        }, intervalo);
      } catch {
        timerPoll = null;
      }
    };
    const projetarNoMapa = (inst, lat, lng) => {
      const rect = rectDaInstancia(inst);
      if (rect === null) return null;
      const centro = lerCentro(inst.obj);
      const zoom = lerZoom(inst.obj);
      if (!finito(lat) || !finito(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
      let proj = void 0;
      try {
        proj = chamar(inst.obj, "getProjection");
      } catch {
        proj = void 0;
      }
      const candidatos = [];
      if (proj !== null && proj !== void 0 && typeof proj === "object") {
        try {
          const LL = win?.google?.maps?.LatLng;
          if (typeof LL === "function") candidatos.push(new LL(lat, lng));
        } catch {
        }
        candidatos.push({ lat: () => lat, lng: () => lng });
        candidatos.push({ lat, lng });
      }
      for (const ll of candidatos) {
        for (const metodo of ["fromLatLngToContainerPixel", "fromLatLngToDivPixel"]) {
          try {
            const f = proj?.[metodo];
            if (typeof f !== "function") continue;
            const ponto = extrairPontoProjecao(f.call(proj, ll));
            if (ponto === null) continue;
            const x = rect.x + ponto.x;
            const y = rect.y + ponto.y;
            if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 1e6 && Math.abs(y) < 1e6) {
              return { x, y, fonte: metodo === "fromLatLngToContainerPixel" ? "projection-container" : "projection-div" };
            }
          } catch {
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
              if (Number.isFinite(x) && Number.isFinite(y) && Math.abs(x) < 1e6 && Math.abs(y) < 1e6) {
                return { x, y, fonte: "projection-point" };
              }
            }
          }
        } catch {
        }
      }
      if (centro === null || zoom === null) return null;
      try {
        const escala = 256 * Math.pow(2, zoom);
        if (!(escala > 0) || !Number.isFinite(escala)) return null;
        const wx = (lng + 180) / 360;
        const wy = yMercator(lat);
        const cx = (centro.lng + 180) / 360;
        const cy = yMercator(centro.lat);
        let dx = wx - cx;
        if (dx > 0.5) dx -= 1;
        else if (dx < -0.5) dx += 1;
        const x = rect.x + rect.width / 2 + dx * escala;
        const y = rect.y + rect.height / 2 + (wy - cy) * escala;
        if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
        return { x, y, fonte: "mercator" };
      } catch {
        return null;
      }
    };
    const geoDePixelNoMapa = (inst, x, y) => {
      const rect = rectDaInstancia(inst);
      if (rect === null) return null;
      const centro = lerCentro(inst.obj);
      const zoom = lerZoom(inst.obj);
      let proj = void 0;
      try {
        proj = chamar(inst.obj, "getProjection");
      } catch {
        proj = void 0;
      }
      const px = x - rect.x;
      const py = y - rect.y;
      if (proj !== null && proj !== void 0 && typeof proj === "object") {
        for (const metodo of ["fromContainerPixelToLatLng", "fromDivPixelToLatLng"]) {
          try {
            const f = proj[metodo];
            if (typeof f !== "function") continue;
            let ponto = { x: px, y: py };
            try {
              const P = win?.google?.maps?.Point;
              if (typeof P === "function") ponto = new P(px, py);
            } catch {
            }
            let r = lerLatLng(f.call(proj, ponto));
            if (r === null) {
              ponto = { x: px, y: py };
              r = lerLatLng(f.call(proj, ponto));
            }
            if (r !== null) return { lat: arred(r.lat, 6), lng: arred(r.lng, 6) };
          } catch {
          }
        }
        try {
          if (typeof proj.fromLatLngToPoint === "function" && typeof proj.fromPointToLatLng === "function" && centro !== null && zoom !== null) {
            const pc = extrairPontoProjecao(proj.fromLatLngToPoint(criarLatLng(win, centro.lat, centro.lng)));
            if (pc !== null) {
              const escala = Math.pow(2, zoom);
              const ponto = { x: pc.x + (px - rect.width / 2) / escala, y: pc.y + (py - rect.height / 2) / escala };
              const r = lerLatLng(proj.fromPointToLatLng(ponto));
              if (r !== null) return { lat: arred(r.lat, 6), lng: arred(r.lng, 6) };
            }
          }
        } catch {
        }
      }
      if (centro === null || zoom === null) return null;
      try {
        const escala = 256 * Math.pow(2, zoom);
        if (!(escala > 0) || !Number.isFinite(escala)) return null;
        const wx = (centro.lng + 180) / 360 + (x - (rect.x + rect.width / 2)) / escala;
        const wy = yMercator(centro.lat) + (y - (rect.y + rect.height / 2)) / escala;
        if (!Number.isFinite(wx) || !Number.isFinite(wy)) return null;
        const lngBruto = wx * 360 - 180;
        const lng = ((lngBruto + 180) % 360 + 360) % 360 - 180;
        const lat = limitar(latDeMercator(wy), -90, 90);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
        return { lat: arred(lat, 6), lng: arred(lng, 6) };
      } catch {
        return null;
      }
    };
    const aplicarPov = (inst, pov) => {
      const atual = lerPov(inst.obj) ?? { heading: 0, pitch: 0 };
      let heading = atual.heading;
      let pitch = atual.pitch;
      let mexeu = false;
      if (pov !== null && pov !== void 0 && typeof pov === "object") {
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
        if (typeof setPov !== "function") return false;
        setPov.call(inst.obj, { heading: arred(heading, 3), pitch: arred(pitch, 3) });
        return mexeu;
      } catch {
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
          } catch {
          }
        }
        return saida;
      },
      estado(tipo, rectAlvo) {
        try {
          const t = tipo === "map" ? "map" : tipo === "panorama" ? "panorama" : null;
          if (t === null) {
            const ultima = instancias.length > 0 ? instancias[instancias.length - 1] : void 0;
            if (ultima === void 0) return null;
            return ultima.tipo === "panorama" ? estadoPanoramaDe(ultima) : estadoMapaDe(ultima);
          }
          const inst = acharInstancia(t, rectAlvo);
          if (inst === null) return null;
          return t === "panorama" ? estadoPanoramaDe(inst) : estadoMapaDe(inst);
        } catch {
          return null;
        }
      },
      panorama(rectAlvo) {
        try {
          const inst = acharInstancia("panorama", rectAlvo);
          if (inst === null) return null;
          return estadoPanoramaDe(inst);
        } catch {
          return null;
        }
      },
      mapa(rectAlvo) {
        try {
          const inst = acharInstancia("map", rectAlvo);
          if (inst === null) return null;
          return estadoMapaDe(inst);
        } catch {
          return null;
        }
      },
      estadoMapa(rectAlvo) {
        return api.mapa(rectAlvo);
      },
      projetar(lat, lng, rectAlvo) {
        try {
          if (!finito(lat) || !finito(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
          const inst = acharInstancia("map", rectAlvo);
          if (inst === null) return null;
          const rect = rectDaInstancia(inst);
          if (rect === null) return null;
          const bruto = projetarNoMapa(inst, lat, lng);
          if (bruto === null) return null;
          const margem = Math.max(0, Math.min(1.5, Math.min(rect.width, rect.height) / 2 - 0.5));
          const x = limitar(bruto.x, rect.x + margem, rect.x + rect.width - margem);
          const y = limitar(bruto.y, rect.y + margem, rect.y + rect.height - margem);
          return {
            x: arred(x, 3),
            y: arred(y, 3),
            clampado: bruto.x !== x || bruto.y !== y,
            fonte: bruto.fonte,
            rect
          };
        } catch {
          return null;
        }
      },
      geoDePixel(x, y, rectAlvo) {
        try {
          if (!finito(x) || !finito(y)) return null;
          const inst = acharInstancia("map", rectAlvo);
          if (inst === null) return null;
          return geoDePixelNoMapa(inst, x, y);
        } catch {
          return null;
        }
      },
      setCenter(lat, lng, rectAlvo) {
        try {
          if (!finito(lat) || !finito(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) return false;
          const inst = acharInstancia("map", rectAlvo);
          if (inst === null) return false;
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
        } catch {
          return false;
        }
      },
      setZoom(zoom, tipo, rectAlvo) {
        try {
          if (!finito(zoom)) return false;
          const t = tipo === "panorama" ? "panorama" : "map";
          const inst = acharInstancia(t, t === "map" ? rectAlvo : void 0);
          if (inst === null) return false;
          const f = inst.obj.setZoom;
          if (typeof f !== "function") return false;
          f.call(inst.obj, zoom);
          return true;
        } catch {
          return false;
        }
      },
      restaurarMapa(estado, rectAlvo) {
        try {
          if (estado === null || estado === void 0 || typeof estado !== "object") return false;
          const zoom = estado.zoom;
          const lat = estado.lat;
          const lng = estado.lng;
          if (!finito(zoom) || !finito(lat) || !finito(lng)) return false;
          if (!api.setZoom(zoom, "map", rectAlvo)) return false;
          if (!api.setCenter(lat, lng, rectAlvo)) return false;
          const lido = api.estadoMapa(rectAlvo);
          if (lido === null) return false;
          if (lido.zoom === null || Math.abs(lido.zoom - zoom) > 0.05) return false;
          if (lido.lat === null || lido.lng === null) return false;
          return Math.abs(lido.lat - lat) <= 1e-3 && Math.abs(lido.lng - lng) <= 1e-3;
        } catch {
          return false;
        }
      },
      zoomMapa(deltaY, rectAlvo) {
        try {
          if (!finito(deltaY) || deltaY === 0) return false;
          const inst = acharInstancia("map", rectAlvo);
          if (inst === null) return false;
          const atual = lerZoom(inst.obj);
          if (atual === null) return false;
          const passo = deltaY < 0 ? 1 : -1;
          const alvo = limitar(Math.round(atual) + passo, 0, 22);
          if (alvo === Math.round(atual)) return false;
          const f = inst.obj.setZoom;
          if (typeof f !== "function") return false;
          f.call(inst.obj, alvo);
          return true;
        } catch {
          return false;
        }
      },
      arrastarMapa(dx, dy, rectAlvo) {
        try {
          if (!finito(dx) || !finito(dy)) return false;
          const inst = acharInstancia("map", rectAlvo);
          if (inst === null) return false;
          const rect = rectDaInstancia(inst);
          if (rect === null) return false;
          const novoCentro = geoDePixelNoMapa(inst, rect.x + rect.width / 2 - dx, rect.y + rect.height / 2 - dy);
          if (novoCentro === null) return false;
          const f = inst.obj.setCenter;
          if (typeof f !== "function") return false;
          f.call(inst.obj, criarLatLng(win, novoCentro.lat, novoCentro.lng));
          return true;
        } catch {
          return false;
        }
      },
      pov(pov, rectAlvo) {
        try {
          if (pov === null || pov === void 0 || typeof pov !== "object") return false;
          const inst = acharInstancia("panorama", rectAlvo);
          if (inst === null) return false;
          let ok = false;
          try {
            if (finito(pov.heading) || finito(pov.pitch)) ok = aplicarPov(inst, pov) || ok;
          } catch {
          }
          try {
            if (finito(pov.zoom)) {
              const f = inst.obj.setZoom;
              if (typeof f === "function") {
                f.call(inst.obj, limitar(pov.zoom, -5, 25));
                ok = true;
              }
            }
          } catch {
          }
          return ok;
        } catch {
          return false;
        }
      },
      girar(deltaHeading2, deltaPitch = 0, rectAlvo) {
        try {
          if (!finito(deltaHeading2) || !finito(deltaPitch)) return false;
          const inst = acharInstancia("panorama", rectAlvo);
          if (inst === null) return false;
          const atual = lerPov(inst.obj);
          if (atual === null) return false;
          const alvo = {
            heading: normHeading(atual.heading + deltaHeading2),
            pitch: limitar(atual.pitch + deltaPitch, -90, 90)
          };
          const setPov = inst.obj.setPov;
          if (typeof setPov !== "function") return false;
          setPov.call(inst.obj, { heading: arred(alvo.heading, 3), pitch: arred(alvo.pitch, 3) });
          return true;
        } catch {
          return false;
        }
      },
      zoomPanorama(delta, rectAlvo) {
        try {
          if (!finito(delta) || delta === 0) return false;
          const inst = acharInstancia("panorama", rectAlvo);
          if (inst === null) return false;
          const atual = lerZoom(inst.obj) ?? 0;
          const alvo = limitar(atual + delta, -5, 25);
          const f = inst.obj.setZoom;
          if (typeof f !== "function") return false;
          f.call(inst.obj, alvo);
          return true;
        } catch {
          return false;
        }
      },
      links(rectAlvo) {
        try {
          const inst = acharInstancia("panorama", rectAlvo);
          if (inst === null) return [];
          return extrairLinks(inst.obj);
        } catch {
          return [];
        }
      },
      irParaLink(escolha, rectAlvo) {
        try {
          const inst = acharInstancia("panorama", rectAlvo);
          if (inst === null) return false;
          const bruto = chamar(inst.obj, "getLinks");
          if (!Array.isArray(bruto)) return false;
          let alvo = null;
          if (typeof escolha === "number" && Number.isInteger(escolha)) {
            alvo = bruto[escolha] ?? null;
          } else if (typeof escolha === "string") {
            const panoAlvo = normalizarPanoIdFlexivel(escolha);
            alvo = bruto.find((l) => {
              if (l === null || l === void 0) return false;
              return normalizarPanoIdFlexivel(l.pano ?? l.panoId) === panoAlvo;
            }) ?? null;
          }
          if (alvo === null) return false;
          const panoId = normalizarPanoIdFlexivel(alvo.pano ?? alvo.panoId);
          if (panoId === null) return false;
          const setPano = inst.obj.setPano;
          if (typeof setPano !== "function") return false;
          setPano.call(inst.obj, panoId);
          return true;
        } catch {
          return false;
        }
      },
      setasPano(rectAlvo) {
        try {
          const inst = acharInstancia("panorama", rectAlvo);
          if (inst === null) return [];
          const rect = rectDaInstancia(inst);
          if (rect === null) return [];
          const pov = lerPov(inst.obj);
          if (pov === null) return [];
          const zoom = lerZoom(inst.obj) ?? 0;
          const hfov = limitar(90 / Math.pow(2, zoom), 12, 175);
          const links = extrairLinks(inst.obj);
          if (links.length === 0) return [];
          const meioFov = hfov / 2 * (Math.PI / 180);
          const denominador = Math.tan(meioFov);
          if (!(denominador > 0)) return [];
          const focal = rect.width / 2 / denominador;
          const pitchRad = limitar(pov.pitch * Math.PI / 180, -1.3, 1.3);
          const yHorizonte = rect.y + rect.height / 2 + focal * Math.tan(pitchRad) + rect.height * 0.04;
          const saida = [];
          for (const link of links) {
            const delta = deltaHeading(link.heading, pov.heading);
            if (Math.abs(delta) >= hfov * 0.46) continue;
            const rad = delta * Math.PI / 180;
            const t = Math.tan(rad);
            const xBruto = rect.x + rect.width / 2 + t / denominador * (rect.width / 2);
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
              delta: Math.abs(delta)
            });
          }
          saida.sort((a, b) => a.delta - b.delta);
          return saida.slice(0, MAX_ESTADO_LINKS).map((s) => ({
            x: s.x,
            y: s.y,
            heading: s.heading,
            panoId: s.panoId,
            label: s.label
          }));
        } catch {
          return [];
        }
      },
      rect(tipo, rectAlvo) {
        try {
          const t = tipo === "panorama" ? "panorama" : "map";
          const inst = acharInstancia(t, rectAlvo);
          if (inst === null) return null;
          return rectDaInstancia(inst);
        } catch {
          return null;
        }
      },
      instancias() {
        try {
          return instancias.map((i) => ({ tipo: i.tipo, rect: rectDaInstancia(i) }));
        } catch {
          return [];
        }
      }
    };
    try {
      win[MAPS_MARCA] = api;
    } catch {
    }
    try {
      const desc = typeof win.google === "undefined" ? void 0 : Object.getOwnPropertyDescriptor(win, "google");
      const podeAcessor = desc === void 0 || desc.configurable === true;
      if (podeAcessor) {
        try {
          googleAtual = win.google;
        } catch {
          googleAtual = void 0;
        }
        if (googleAtual !== void 0 && googleAtual !== null) {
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
                if (v !== null && v !== void 0 && typeof v === "object") observarGoogle(v);
                else tentarInstrumentar();
              } catch {
              }
            }
          });
        } catch {
        }
      }
    } catch {
    }
    tentarInstrumentar();
    atualizarRecursos();
    if (!embrulhouTudo()) agendarPoll();
    try {
      win.__ggMapsParar = () => {
        parado = true;
        if (timerPoll !== null && typeof win.clearTimeout === "function") {
          try {
            win.clearTimeout(timerPoll);
          } catch {
          }
          timerPoll = null;
        }
      };
    } catch {
    }
    return true;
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
  function semDocumento(win) {
    try {
      return win.document === void 0 || win.document === null;
    } catch {
      return true;
    }
  }
  function hostnameDe(win) {
    try {
      if (semDocumento(win)) return "";
      const loc = win.location;
      return loc !== null && loc !== void 0 && typeof loc.hostname === "string" ? loc.hostname : "";
    } catch {
      return "";
    }
  }
  function hrefDe(win) {
    try {
      if (semDocumento(win)) return "";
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
    const vistos2 = /* @__PURE__ */ new Set();
    const emitirSeguro = (evento) => {
      try {
        opcoes.emitir(evento);
      } catch {
      }
    };
    const anunciar2 = (candidatos) => {
      for (const ev of candidatos) {
        try {
          if (ev === null || typeof ev !== "object") continue;
          const panoId = typeof ev.panoId === "string" && ev.panoId !== "" ? normalizarPanoIdFlexivel(ev.panoId) : null;
          if (panoId === null) continue;
          const meta = metaLimpa({ rodada: ev.rodada, total: ev.total, modo: ev.modo });
          const chave = `${panoId}|${ev.origem}|${meta.rodada ?? ""}|${meta.total ?? ""}|${meta.modo ?? ""}`;
          if (vistos2.has(chave)) continue;
          vistos2.add(chave);
          if (vistos2.size > MAX_RECENTES_INTERNO) {
            for (const k of vistos2) {
              if (vistos2.size <= MAX_RECENTES_INTERNO / 2) break;
              vistos2.delete(k);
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
        if (panoId !== null) anunciar2([{ tipo: "pano", panoId, origem: origemEvento }]);
      } catch {
      }
    };
    const observarUrlPano = (url, origemEvento) => {
      try {
        if (!urlCandidataPano(url)) return;
        const panoId = extrairPanoIdDeUrl(url);
        if (panoId !== null) anunciar2([{ tipo: "pano", panoId, origem: origemEvento }]);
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
        anunciar2(eventos);
      } catch {
      }
    };
    const MAX_WS_REGISTRO = 16;
    const wsRegistro = [];
    const estadoInicialWs = (ws) => {
      try {
        const r = ws.readyState;
        if (typeof r !== "number") return "aberto";
        if (r === 2 || r === 3) return "fechado";
        if (r === 1) return "aberto";
        return "conectando";
      } catch {
        return "aberto";
      }
    };
    const wsPodeEnviar = (reg) => {
      if (reg.estado === "fechado") return false;
      try {
        const r = reg.ws.readyState;
        if (typeof r !== "number") return reg.estado === "aberto";
        if (r === 1) return true;
        if (r === 2 || r === 3) return false;
        if (r === 0) return reg.estado === "aberto";
        return reg.estado === "aberto";
      } catch {
        return reg.estado === "aberto";
      }
    };
    const registrarWs = (ws, enviar) => {
      const reg = { ws, enviar, estado: estadoInicialWs(ws) };
      wsRegistro.push(reg);
      if (wsRegistro.length > MAX_WS_REGISTRO) {
        const fechado = wsRegistro.findIndex((r) => r.estado === "fechado");
        if (fechado >= 0) wsRegistro.splice(fechado, 1);
        else wsRegistro.shift();
      }
      try {
        if (typeof ws.addEventListener === "function") {
          ws.addEventListener("open", () => {
            reg.estado = "aberto";
          });
          ws.addEventListener("close", () => {
            reg.estado = "fechado";
          });
          ws.addEventListener("error", () => {
            reg.estado = "fechado";
          });
        }
      } catch {
      }
    };
    const tamanhoUtf8 = (texto) => {
      try {
        const TE = win.TextEncoder;
        if (typeof TE === "function") return new TE().encode(texto).length;
      } catch {
      }
      return texto.length;
    };
    const enviarWsSintetico = (frame) => {
      const conexoes = wsRegistro.length;
      try {
        if (!config.wsSend) return { ok: false, motivo: "ws-send-desligado", enviados: 0, conexoes };
        let texto;
        if (typeof frame === "string") {
          texto = frame;
        } else if (frame !== null && typeof frame === "object" && !Array.isArray(frame)) {
          try {
            texto = JSON.stringify(frame);
          } catch {
            return { ok: false, motivo: "invalido", enviados: 0, conexoes };
          }
        } else {
          return { ok: false, motivo: "invalido", enviados: 0, conexoes };
        }
        if (!validarFrameEmoteSintetico(texto)) return { ok: false, motivo: "invalido", enviados: 0, conexoes };
        if (conexoes === 0) return { ok: false, motivo: "sem-conexao", enviados: 0, conexoes: 0 };
        const abertos = wsRegistro.filter((r) => wsPodeEnviar(r) && typeof r.enviar === "function");
        const alvo = abertos[abertos.length - 1];
        if (alvo === void 0 || typeof alvo.enviar !== "function") {
          return { ok: false, motivo: "conexao-fechada", enviados: 0, conexoes };
        }
        alvo.enviar(texto);
        return { ok: true, motivo: "enviado", enviados: 1, conexoes, bytes: tamanhoUtf8(texto) };
      } catch {
        return { ok: false, motivo: "falha-envio", enviados: 0, conexoes };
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
          let enviarOrig = null;
          try {
            const sendRaw = ws.send;
            if (typeof sendRaw === "function") {
              enviarOrig = sendRaw;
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
            const cru = enviarOrig;
            registrarWs(
              ws,
              cru === null ? null : (dados) => cru.call(ws, dados)
            );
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
                anunciar2(eventos);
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
                          if (panoId !== null) anunciar2([{ tipo: "pano", panoId, origem: "xhr-resposta" }]);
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
          if (panoId !== null) anunciar2([{ tipo: "pano", panoId, origem: origemEvento }]);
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
    const recursos = { ws: false, fetch: false, xhr: false, maps: false, wsSend: false, clones: false };
    const api = {
      instalado: true,
      versao: HOOKS_VERSAO,
      origem,
      config: copiarConfigHooks(config),
      recursos,
      enviarWs: enviarWsSintetico
    };
    try {
      win[HOOKS_MARCA] = api;
    } catch {
    }
    recursos.ws = instalarWebSocket();
    recursos.fetch = instalarFetch();
    recursos.xhr = instalarXhr();
    recursos.maps = instalarMapsHook({ win, config, emitir: emitirSeguro });
    recursos.clones = instalarAdaptadoresClones();
    recursos.wsSend = config.wsSend && recursos.ws;
    emitirSeguro({
      tipo: "pronto",
      versao: HOOKS_VERSAO,
      origem,
      config: copiarConfigHooks(config),
      recursos: { ...recursos }
    });
    return api;
  }

  // src/host/extension/main-hook.ts
  var CANAL = "gg-ext-v1";
  var MARCA = "__ggExt";
  var MAX_RECENTES = 16;
  var MAX_FRAME_WS_CHARS = 16384;
  var MOTIVOS_WS = /* @__PURE__ */ new Set([
    "enviado",
    "ws-send-desligado",
    "sem-conexao",
    "conexao-fechada",
    "invalido",
    "falha-envio",
    "sem-hook"
  ]);
  var recentes = [];
  var vistos = /* @__PURE__ */ new Set();
  function postar(dados) {
    try {
      window.postMessage({ [MARCA]: CANAL, ...dados }, "*");
    } catch {
    }
  }
  function anunciar(candidatos) {
    const novos = [];
    for (const ev of candidatos) {
      if (typeof ev.panoId !== "string" || ev.panoId === "") continue;
      const chave = `${ev.panoId}|${ev.origem}|${ev.rodada ?? ""}|${ev.total ?? ""}|${ev.modo ?? ""}`;
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      if (vistos.size > 256) {
        for (const k of vistos) {
          if (vistos.size <= 128) break;
          vistos.delete(k);
        }
      }
      recentes.push(ev);
      if (recentes.length > MAX_RECENTES) recentes.shift();
      novos.push(ev);
    }
    if (novos.length > 0) postar({ tipo: "pano", eventos: novos });
  }
  function emitirHooks(ev) {
    try {
      if (ev.tipo === "pano") {
        const evento = { panoId: ev.panoId, origem: ev.origem };
        if (ev.rodada !== void 0) evento.rodada = ev.rodada;
        if (ev.total !== void 0) evento.total = ev.total;
        if (ev.modo !== void 0) evento.modo = ev.modo;
        anunciar([evento]);
        return;
      }
      if (ev.tipo === "pronto") {
        postar({ tipo: "pronto", versao: ev.versao, config: ev.config, recursos: ev.recursos });
        return;
      }
      postar({ tipo: "hook", evento: ev });
    } catch {
    }
  }
  function respostaWsNormalizada(r) {
    const falha = (motivo2) => ({ ok: false, motivo: motivo2, enviados: 0, conexoes: 0 });
    if (r === null || typeof r !== "object" || Array.isArray(r)) return falha("sem-hook");
    const o = r;
    const motivo = typeof o.motivo === "string" && MOTIVOS_WS.has(o.motivo) ? o.motivo : o.ok === true ? "enviado" : "falha-envio";
    const n = (v) => typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(1e3, Math.trunc(v)) : 0;
    const saida = {
      ok: o.ok === true && motivo === "enviado",
      motivo,
      enviados: n(o.enviados),
      conexoes: n(o.conexoes)
    };
    if (typeof o.bytes === "number" && Number.isFinite(o.bytes) && o.bytes >= 0) {
      saida.bytes = Math.min(1e5, Math.trunc(o.bytes));
    }
    return saida;
  }
  function tratarEnvioWs(api, dados) {
    const reqId = dados.reqId;
    if (typeof reqId !== "number" || !Number.isInteger(reqId) || reqId <= 0 || reqId > 1e9) return;
    const frame = dados.frame;
    const finalizar = (r) => {
      postar({
        tipo: "ws-send-ack",
        reqId: Math.trunc(reqId),
        ok: r.ok,
        motivo: r.motivo,
        enviados: r.enviados,
        conexoes: r.conexoes,
        ...r.bytes !== void 0 ? { bytes: r.bytes } : {}
      });
    };
    if (typeof frame !== "string" || frame === "" || frame.length > MAX_FRAME_WS_CHARS) {
      finalizar({ ok: false, motivo: "invalido", enviados: 0, conexoes: 0 });
      return;
    }
    if (api === null || typeof api.enviarWs !== "function") {
      finalizar({ ok: false, motivo: "sem-hook", enviados: 0, conexoes: 0 });
      return;
    }
    try {
      finalizar(respostaWsNormalizada(api.enviarWs(frame)));
    } catch {
      finalizar({ ok: false, motivo: "falha-envio", enviados: 0, conexoes: 0 });
    }
  }
  function instalarListenerHello(obterApi) {
    try {
      window.addEventListener("message", (ev) => {
        try {
          if (ev.source !== window) return;
          const dados = ev.data;
          if (dados === null || typeof dados !== "object" || dados[MARCA] !== CANAL) return;
          if (dados.tipo === "hello") {
            if (recentes.length > 0) postar({ tipo: "pano", eventos: recentes.slice(-MAX_RECENTES), replay: true });
            return;
          }
          if (dados.tipo === "ws-send") tratarEnvioWs(obterApi(), dados);
        } catch {
        }
      });
    } catch {
    }
  }
  var hooksApi = null;
  try {
    hooksApi = instalarHooks({
      win: window,
      origem: "extensao",
      emitir: emitirHooks
    });
  } catch {
  }
  function obterApiHooks() {
    if (hooksApi !== null) return hooksApi;
    try {
      const bruto = window[HOOKS_MARCA];
      if (bruto !== null && typeof bruto === "object") return bruto;
    } catch {
    }
    return null;
  }
  instalarListenerHello(obterApiHooks);
})();
