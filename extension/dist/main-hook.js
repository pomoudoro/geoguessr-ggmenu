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

  // src/host/extension/main-hook.ts
  var CANAL = "gg-ext-v1";
  var MARCA = "__ggExt";
  var MAX_RECENTES = 16;
  var MAX_FRAME_CHARS = 262144;
  var recentes = [];
  var vistos = /* @__PURE__ */ new Set();
  function metaLimpa(meta) {
    const saida = {};
    if (typeof meta.rodada === "number" && Number.isFinite(meta.rodada)) saida.rodada = Math.trunc(meta.rodada);
    if (typeof meta.total === "number" && Number.isFinite(meta.total)) saida.total = Math.trunc(meta.total);
    if (typeof meta.modo === "string" && meta.modo !== "") saida.modo = meta.modo;
    return saida;
  }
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
  function extrairPanoDeCorpo(texto) {
    try {
      const porJson = extrairPanoIdDeLocationHealth(texto);
      if (porJson !== null) return porJson;
    } catch {
    }
    try {
      const params = new URLSearchParams(texto);
      const bruto = params.get("panoId");
      if (bruto !== null) return normalizarPanoIdFlexivel(bruto);
    } catch {
    }
    return null;
  }
  function textoDeCorpo(corpo) {
    if (typeof corpo === "string") return corpo;
    if (corpo === null || corpo === void 0) return null;
    try {
      if (typeof URLSearchParams !== "undefined" && corpo instanceof URLSearchParams) return corpo.toString();
    } catch {
    }
    return null;
  }
  function processarCorpoHealth(url, corpo, origem) {
    try {
      if (typeof url !== "string" || !/location-health\/loaded/i.test(url)) return;
      const texto = textoDeCorpo(corpo);
      if (texto === null || texto === "") return;
      const panoId = extrairPanoDeCorpo(texto);
      if (panoId !== null) anunciar([{ panoId, origem }]);
    } catch {
    }
  }
  function instalarWebSocket() {
    try {
      const Orig = window.WebSocket;
      if (typeof Orig !== "function") return;
      const Hook = function(url, protocols) {
        const ws = protocols === void 0 ? new Orig(url) : new Orig(url, protocols);
        try {
          ws.addEventListener("message", (ev) => {
            try {
              const dados = ev.data;
              if (typeof dados !== "string" || dados === "" || dados.length > MAX_FRAME_CHARS) return;
              if (!/pano/i.test(dados)) return;
              const ids = extrairPanoIdsDeFrameWS(dados);
              if (ids.length === 0) return;
              const meta = metaLimpa(extrairMetaDaRodada(dados));
              const eventos = [];
              for (const id of ids) eventos.push({ panoId: id, origem: "ws", ...meta });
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
      window.WebSocket = Hook;
    } catch {
    }
  }
  function instalarFetch() {
    try {
      const orig = window.fetch;
      if (typeof orig !== "function") return;
      const hook = function(...args) {
        try {
          const input = args[0];
          const init = args[1];
          const url = typeof input === "string" ? input : input instanceof URL ? input.href : input !== null && typeof input === "object" && typeof input.url === "string" ? input.url : "";
          if (/location-health\/loaded/i.test(url)) {
            if (init !== void 0 && init.body !== void 0 && init.body !== null) {
              processarCorpoHealth(url, init.body, "fetch");
            } else if (typeof input !== "string" && !(input instanceof URL) && input !== null && typeof input === "object") {
              try {
                const clone = input.clone();
                void clone.text().then(
                  (texto) => processarCorpoHealth(url, texto, "fetch"),
                  () => void 0
                );
              } catch {
              }
            }
          }
        } catch {
        }
        const alvo = this === void 0 || this === null ? window : this;
        return orig.apply(alvo, args);
      };
      window.fetch = hook;
    } catch {
    }
  }
  function instalarXhr() {
    try {
      const XHR = window.XMLHttpRequest;
      if (typeof XHR !== "function" || !XHR.prototype) return;
      const proto = XHR.prototype;
      const abrirOrig = proto.open;
      const enviarOrig = proto.send;
      if (typeof abrirOrig !== "function" || typeof enviarOrig !== "function") return;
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
                        const panoId = extrairPanoDeCorpo(texto);
                        if (panoId !== null) anunciar([{ panoId, origem: "xhr-resposta" }]);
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
    } catch {
    }
  }
  function instalarListenerHello() {
    try {
      window.addEventListener("message", (ev) => {
        try {
          if (ev.source !== window) return;
          const dados = ev.data;
          if (dados === null || typeof dados !== "object" || dados[MARCA] !== CANAL) return;
          if (dados.tipo !== "hello") return;
          if (recentes.length > 0) postar({ tipo: "pano", eventos: recentes.slice(-MAX_RECENTES), replay: true });
        } catch {
        }
      });
    } catch {
    }
  }
  instalarWebSocket();
  instalarFetch();
  instalarXhr();
  instalarListenerHello();
})();
