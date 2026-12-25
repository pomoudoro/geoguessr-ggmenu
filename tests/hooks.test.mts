import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  CAMINHO_HOOKS_RELATIVO,
  MAX_PAYLOAD_HOOK_CHARS,
  configBootHooks,
  configHooksHost,
  interpretarEventoHook,
  montarExpressaoInstalarHooksAgora,
  montarFonteBootHooks,
  urlRecebeHooks,
} from "../src/host/node-cdp/hooks.js";
import { HOOK_BINDING } from "../src/host/node-cdp/parse.js";
import { HOOKS_CONFIG_GLOBAL, HOOKS_MARCA, normalizarConfigHooks } from "../src/host/hooks/tipos.js";
import { parseArgsHost, USO_HOST } from "../src/host/node-cdp/cli.js";

const CANONICO = "8gzc_5BP-ACBDvCSGoGFkw";
const HEX44 = Buffer.from(CANONICO, "latin1").toString("hex").toUpperCase();
const CANONICO2 = "KrdwoN2_7cY6VsTXz-415w";
const HOOKS_BUNDLE = readFileSync("dist/host/hooks/hooks.js", "utf8");

type Sandbox = Record<string, any>;

interface Caixa {
  sandbox: Sandbox;
  payloads: string[];
  timers: Map<number, () => void>;
  dispararTimers(): number;
  instalarBinding(): void;
}

function criarCaixa(opcoes: {
  hostname?: string;
  href?: string;
  WebSocket?: unknown;
  fetch?: unknown;
  XMLHttpRequest?: unknown;
} = {}): Caixa {
  const payloads: string[] = [];
  const timers = new Map<number, () => void>();
  let seq = 1;
  const sandbox: Sandbox = {
    location: {
      hostname: opcoes.hostname ?? "www.geoguessr.com",
      href: opcoes.href ?? "https://www.geoguessr.com/duels",
    },
    URL,
    URLSearchParams,
    setTimeout: (fn: () => void, _ms?: number): number => {
      const id = seq++;
      timers.set(id, fn);
      return id;
    },
    clearTimeout: (id: number): void => {
      timers.delete(id);
    },
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  if (opcoes.WebSocket !== undefined) sandbox.WebSocket = opcoes.WebSocket;
  if (opcoes.fetch !== undefined) sandbox.fetch = opcoes.fetch;
  if (opcoes.XMLHttpRequest !== undefined) sandbox.XMLHttpRequest = opcoes.XMLHttpRequest;
  const caixa: Caixa = {
    sandbox,
    payloads,
    timers,
    dispararTimers(): number {
      let rodados = 0;
      for (const [id, fn] of [...timers]) {
        if (!timers.has(id)) continue;
        timers.delete(id);
        rodados++;
        fn();
      }
      return rodados;
    },
    instalarBinding(): void {
      sandbox[HOOK_BINDING] = (p: string): void => {
        payloads.push(p);
      };
    },
  };
  return caixa;
}

function avaliar(sandbox: Sandbox, codigo: string): void {
  const fn = new Function("globalThis", "window", "setTimeout", "clearTimeout", codigo);
  fn(sandbox, sandbox, sandbox.setTimeout, sandbox.clearTimeout);
}

function eventos(caixa: Caixa): Array<Record<string, unknown>> {
  return caixa.payloads.map((p) => JSON.parse(p) as Record<string, unknown>);
}

function eventosPano(caixa: Caixa): Array<Record<string, unknown>> {
  return eventos(caixa).filter((e) => e.tipo === "pano");
}

class FakeWS {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;
  readonly url: string;
  readonly protocolos: unknown;
  readonly listeners = new Map<string, Array<(ev: any) => void>>();
  readonly enviados: Array<unknown> = [];
  fechado = false;
  constructor(url: string | URL, protocols?: unknown) {
    this.url = String(url);
    this.protocolos = protocols;
  }
  addEventListener(tipo: string, cb: (ev: any) => void): void {
    const arr = this.listeners.get(tipo) ?? [];
    arr.push(cb);
    this.listeners.set(tipo, arr);
  }
  emitir(tipo: string, ev: unknown): void {
    for (const cb of [...(this.listeners.get(tipo) ?? [])]) cb(ev);
  }
  send(dados: unknown): void {
    this.enviados.push(dados);
  }
  close(): void {
    this.fechado = true;
  }
}

class FakeXHR {
  responseType = "";
  responseText = "";
  metodo = "";
  url = "";
  enviado: unknown = undefined;
  readonly listeners = new Map<string, Array<(ev?: unknown) => void>>();
  open(metodo: string, url: string): void {
    this.metodo = metodo;
    this.url = url;
  }
  addEventListener(tipo: string, cb: (ev?: unknown) => void): void {
    const arr = this.listeners.get(tipo) ?? [];
    arr.push(cb);
    this.listeners.set(tipo, arr);
  }
  send(corpo?: unknown): void {
    this.enviado = corpo;
    for (const cb of [...(this.listeners.get("load") ?? [])]) cb({});
  }
}

function frameDuelo(rodada = 2, total = 5, modo = "move"): string {
  return JSON.stringify({
    code: "DuelNewRound",
    currentRoundNumber: rodada,
    totalRounds: total,
    mode: modo,
    duel: {
      state: {
        rounds: [{ roundNumber: 1, panorama: { panoId: HEX44 } }],
      },
    },
  });
}

test("hooks: configuracao normalizada (defaults, booleanos e limites)", () => {
  const padrao = normalizarConfigHooks();
  assert.deepEqual(padrao, {
    ws: true,
    fetch: true,
    maps: true,
    wsSend: true,
    clones: true,
    maxFrameChars: 262_144,
    maxTexto: 700_000,
  });
  const custom = normalizarConfigHooks({
    ws: false,
    fetch: "sim",
    maps: false,
    wsSend: false,
    clones: true,
    maxFrameChars: 1000,
    maxTexto: 10_000_000,
  });
  assert.equal(custom.ws, false);
  assert.equal(custom.fetch, true, "valor nao-booleano cai no default");
  assert.equal(custom.maps, false);
  assert.equal(custom.wsSend, false);
  assert.equal(custom.maxFrameChars, 262_144, "abaixo do minimo cai no default");
  assert.equal(custom.maxTexto, 700_000, "acima do maximo cai no default");
  assert.equal(normalizarConfigHooks({ maxFrameChars: 50_000, maxTexto: 5_000 }).maxFrameChars, 50_000);
});

test("hooks: configHooksHost e allowlist de URLs do boot script", () => {
  assert.deepEqual(configHooksHost(), { ativo: true, fetch: true, maps: true, wsSend: true, clones: true });
  assert.deepEqual(configHooksHost({ hooks: false, fetchIntercept: false, mapsHook: false, wsSend: false }), {
    ativo: false,
    fetch: false,
    maps: false,
    wsSend: false,
    clones: true,
  });
  for (const url of [
    "https://www.geoguessr.com/duels",
    "https://geoguessr.com/",
    "https://www.geoguessr.com:443/steam",
    "about:blank",
    "about:blank?x=1",
    "",
    "https://openguessr.com/game/123",
    "https://www.worldguessr.com/",
    "https://freeguessr.com/",
    "https://guesswhereyouare.com/game",
    "https://guesswhereyouare.info/",
    "https://geotastic.net/",
  ]) {
    assert.equal(urlRecebeHooks(url), true, `aceita ${url}`);
  }
  for (const url of [
    "https://evilgeoguessr.com/",
    "https://geoguessr.com.evil.example/",
    "https://maps.googleapis.com/maps/api/js",
    "https://www.google.com/",
    "http://localhost:3000/",
    "file:///C:/Program%20Files/GeoGuessr/app.asar/index.html",
    "chrome://newtab/",
    "devtools://devtools/bundled/inspector.html",
    "about:srcdoc",
    "nao-e-url",
  ]) {
    assert.equal(urlRecebeHooks(url), false, `rejeita ${url}`);
  }
});

test("hooks: configBootHooks e fontes de boot/fallback", () => {
  const cfg = configHooksHost();
  const boot = configBootHooks(cfg, "nome-invalido!", "  origem custom  ");
  assert.equal(boot.binding, HOOK_BINDING);
  assert.equal(boot.origem, "origem custom");
  assert.deepEqual(boot.config, { ws: true, fetch: true, maps: true, wsSend: true, clones: true });
  assert.equal(configBootHooks(cfg).binding, HOOK_BINDING);

  const fonte = montarFonteBootHooks("/*BUNDLE*/", configHooksHost({ fetchIntercept: false, wsSend: false }), HOOK_BINDING, "host");
  assert.ok(fonte.startsWith("(function(){try{globalThis[\"__GG_HOOKS_CONFIG__\"]="));
  assert.ok(fonte.includes("\"fetch\":false"));
  assert.ok(fonte.includes("\"wsSend\":false"));
  assert.ok(fonte.includes("\"origem\":\"host\""));
  assert.ok(fonte.endsWith("/*BUNDLE*/"));

  const expr = montarExpressaoInstalarHooksAgora("/*BUNDLE*/", cfg, HOOK_BINDING, "host");
  assert.ok(expr.includes(HOOKS_MARCA));
  assert.ok(expr.includes("return h&&h.instalado===true"));
  assert.ok(expr.endsWith("})()"));
  assert.equal(CAMINHO_HOOKS_RELATIVO, "dist/host/hooks/hooks.js");
});

test("hooks: interpretarEventoHook valida pronto/pano e rejeita lixo", () => {
  const pronto = interpretarEventoHook(
    JSON.stringify({
      v: 1,
      tipo: "pronto",
      versao: 1,
      origem: "host",
      config: { ws: true, fetch: false, maps: true, wsSend: false, clones: false },
      recursos: { ws: true, fetch: false, xhr: false, clones: false, extra: "x" },
    }),
  );
  assert.notEqual(pronto, null);
  if (pronto !== null && pronto.tipo === "pronto") {
    assert.equal(pronto.versao, 1);
    assert.equal(pronto.origem, "host");
    assert.equal(pronto.config.fetch, false);
    assert.equal(pronto.config.maps, true);
    assert.equal(pronto.config.maxFrameChars, 262_144);
    assert.deepEqual(pronto.recursos, { ws: true, fetch: false, xhr: false, clones: false });
  }

  const pano = interpretarEventoHook(
    JSON.stringify({ v: 1, tipo: "pano", panoId: HEX44, origem: "ws", rodada: 2.9, total: 5, modo: "move" }),
  );
  assert.deepEqual(pano, {
    tipo: "pano",
    panoId: CANONICO,
    origem: "ws",
    rodada: 2,
    total: 5,
    modo: "move",
  });

  const panoSemMeta = interpretarEventoHook(JSON.stringify({ tipo: "pano", panoId: CANONICO, origem: "fetch", rodada: 0 }));
  assert.deepEqual(panoSemMeta, { tipo: "pano", panoId: CANONICO, origem: "fetch" });

  for (const payload of [
    "",
    "{",
    "[]",
    JSON.stringify({ v: 2, tipo: "pano", panoId: CANONICO, origem: "ws" }),
    JSON.stringify({ v: 1, tipo: "outro" }),
    JSON.stringify({ v: 1, tipo: "pano", panoId: "curto", origem: "ws" }),
    JSON.stringify({ v: 1, tipo: "pano", panoId: CANONICO, origem: "" }),
    JSON.stringify({ v: 1, tipo: "pano", panoId: CANONICO, origem: "x".repeat(41) }),
    JSON.stringify({ v: 1, tipo: "pronto", origem: "host" }),
    JSON.stringify({ v: 1, tipo: "pronto", versao: "1" }),
    JSON.stringify({ v: 1, tipo: "pano", panoId: { x: 1 }, origem: "ws" }),
  ]) {
    if (payload.length > MAX_PAYLOAD_HOOK_CHARS) continue;
    assert.equal(interpretarEventoHook(payload), null, `rejeita ${payload.slice(0, 60)}`);
  }
  assert.equal(interpretarEventoHook("x".repeat(MAX_PAYLOAD_HOOK_CHARS + 1)), null);
});

test("hooks bundle: boot instala WebSocket/fetch/XHR, emite pronto e e idempotente", () => {
  const caixa = criarCaixa({ WebSocket: FakeWS, fetch: async () => new Response("{}"), XMLHttpRequest: FakeXHR });
  caixa.instalarBinding();
  const fonte = montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host");
  avaliar(caixa.sandbox, fonte);

  assert.equal(caixa.sandbox[HOOKS_MARCA]?.instalado, true);
  const primeiro = eventos(caixa);
  assert.equal(primeiro.length, 1);
  const pronto = primeiro[0] ?? {};
  assert.equal(pronto.v, 1);
  assert.equal(pronto.tipo, "pronto");
  assert.equal(pronto.versao, 1);
  assert.equal(pronto.origem, "host");
  assert.deepEqual(pronto.recursos, { ws: true, fetch: true, xhr: true, clones: false });
  assert.deepEqual(pronto.config, {
    ws: true,
    fetch: true,
    maps: true,
    wsSend: true,
    clones: true,
    maxFrameChars: 262_144,
    maxTexto: 700_000,
  });

  // Segunda avaliacao no mesmo documento nao re-embrulha nem reemite pronto.
  const apiAntes = caixa.sandbox[HOOKS_MARCA];
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  assert.equal(caixa.sandbox[HOOKS_MARCA], apiAntes);
  assert.equal(eventos(caixa).filter((e) => e.tipo === "pronto").length, 1);

  // Fallback de documento atual devolve true e mantem idempotencia.
  const retorno = new Function("globalThis", "window", "setTimeout", "clearTimeout", `return ${montarExpressaoInstalarHooksAgora(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host")}`)(
    caixa.sandbox,
    caixa.sandbox,
    caixa.sandbox.setTimeout,
    caixa.sandbox.clearTimeout,
  );
  assert.equal(retorno, true);
  assert.equal(eventos(caixa).filter((e) => e.tipo === "pronto").length, 1);
});

test("hooks bundle: WebSocket recebe frame com panoId/meta e encaminha pela binding", () => {
  const caixa = criarCaixa({ WebSocket: FakeWS });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  const ws = new caixa.sandbox.WebSocket("wss://game-server.geoguessr.com/ws", ["proto"]) as FakeWS;
  assert.ok(ws instanceof caixa.sandbox.WebSocket);
  assert.equal(ws.url, "wss://game-server.geoguessr.com/ws");
  assert.deepEqual(ws.protocolos, ["proto"]);

  ws.send("hello");
  assert.deepEqual(ws.enviados, ["hello"]);
  ws.emitir("message", { data: JSON.stringify({ code: "HeartBeat", t: 1 }) });
  ws.emitir("message", { data: frameDuelo(2, 5, "move") });
  // Frame repetido nao duplica evento.
  ws.emitir("message", { data: frameDuelo(2, 5, "move") });

  const panos = eventosPano(caixa);
  assert.equal(panos.length, 1);
  assert.deepEqual(panos[0], {
    v: 1,
    tipo: "pano",
    panoId: CANONICO,
    origem: "ws",
    rodada: 2,
    total: 5,
    modo: "move",
  });

  // Listener que lanca nunca derruba o wrapper.
  const orig = ws.emitir.bind(ws);
  ws.emitir = (tipo: string, ev: unknown): void => orig(tipo, ev);
  assert.doesNotThrow(() => ws.emitir("message", { data: "lixo" }));
});

test("hooks bundle: fetch observa location-health (request body) e resposta de clone", async () => {
  const corpo = JSON.stringify({ panoId: CANONICO });
  let respostaClone = "{}";
  const fetchFalso = async (input: unknown, init?: { body?: unknown }): Promise<Response> => {
    const url = typeof input === "string" ? input : String((input as { url?: string })?.url ?? "");
    if (url.includes("location-health/loaded")) {
      return new Response(JSON.stringify({ message: "OK" }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.includes("/api/game")) {
      void init;
      return new Response(respostaClone, { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("ok", { status: 200 });
  };
  const caixa = criarCaixa({ fetch: fetchFalso });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));

  const resp = await caixa.sandbox.fetch(
    "https://www.geoguessr.com/api/v3/games/abc/location-health/loaded",
    { method: "POST", body: `panoId=${CANONICO}` },
  );
  assert.equal(resp.status, 200);
  const panos = eventosPano(caixa);
  assert.equal(panos.length, 1);
  assert.equal(panos[0]?.panoId, CANONICO);
  assert.equal(panos[0]?.origem, "fetch");

  // Clones: resposta JSON de API de jogo vira pano.
  const caixaClone = criarCaixa({
    hostname: "openguessr.com",
    href: "https://openguessr.com/game",
    fetch: fetchFalso,
  });
  caixaClone.instalarBinding();
  respostaClone = JSON.stringify({ game: { panorama: { panoId: CANONICO2 } } });
  avaliar(caixaClone.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  await caixaClone.sandbox.fetch("https://openguessr.com/api/game/round");
  await new Promise((r) => setTimeout(r, 20));
  const panosClone = eventosPano(caixaClone);
  assert.ok(panosClone.some((p) => p.panoId === CANONICO2 && p.origem === "fetch-resposta"), JSON.stringify(eventos(caixaClone)));
  assert.equal(eventos(caixaClone).some((e) => e.tipo === "pronto" && (e.recursos as any)?.clones === true), true);
});

test("hooks bundle: XHR observa request e response de location-health e resposta de clone", () => {
  const caixa = criarCaixa({ XMLHttpRequest: FakeXHR });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));

  const xhr = new caixa.sandbox.XMLHttpRequest() as FakeXHR;
  xhr.open("POST", "https://www.geoguessr.com/api/v3/games/abc/location-health/loaded");
  xhr.responseText = '{"message":"OK"}';
  xhr.send(`panoId=${CANONICO}`);
  const panos = eventosPano(caixa);
  assert.equal(panos.length, 1);
  assert.equal(panos[0]?.panoId, CANONICO);
  assert.equal(panos[0]?.origem, "xhr");

  const xhrResp = new caixa.sandbox.XMLHttpRequest() as FakeXHR;
  xhrResp.open("POST", "https://www.geoguessr.com/api/v3/games/abc/location-health/loaded");
  xhrResp.responseText = JSON.stringify({ message: "OK", panoId: CANONICO2 });
  xhrResp.send();
  const panos2 = eventosPano(caixa);
  assert.ok(panos2.some((p) => p.panoId === CANONICO2 && p.origem === "xhr-resposta"));
});

test("hooks bundle: flags desligam fetch/XHR e clones; fila de binding e limitada", () => {
  const caixa = criarCaixa({ WebSocket: FakeWS, fetch: async () => new Response("{}"), XMLHttpRequest: FakeXHR });
  // Sem binding: evento pronto fica na fila e e entregue quando a binding aparece.
  avaliar(
    caixa.sandbox,
    montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost({ fetchIntercept: false, wsSend: false }), HOOK_BINDING, "host"),
  );
  assert.equal(caixa.payloads.length, 0);
  assert.equal(caixa.timers.size, 1);
  caixa.instalarBinding();
  caixa.dispararTimers();
  const ev = eventos(caixa);
  assert.equal(ev.length, 1);
  assert.equal(ev[0]?.tipo, "pronto");
  assert.deepEqual(ev[0]?.recursos, { ws: true, fetch: false, xhr: false, clones: false });
  assert.equal((ev[0]?.config as any)?.fetch, false);
  assert.equal((ev[0]?.config as any)?.wsSend, false);
  assert.equal(caixa.timers.size, 0);

  // Sem binding nunca disponivel: retentativas param depois do teto.
  const caixa2 = criarCaixa({ WebSocket: FakeWS });
  avaliar(caixa2.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  assert.equal(caixa2.payloads.length, 0);
  for (let i = 0; i < 12 && caixa2.timers.size > 0; i++) caixa2.dispararTimers();
  assert.equal(caixa2.timers.size, 0, "sem timer eterno");
  assert.equal(caixa2.payloads.length, 0);
});

test("hooks: eventos ws/api validados e allowlist aceita worker blob", () => {
  const wsRec = interpretarEventoHook(
    JSON.stringify({ v: 1, tipo: "ws", direcao: "recebido", dados: '{"code":"DuelNewRound"}', url: "wss://game-server.geoguessr.com/ws" }),
  );
  assert.deepEqual(wsRec, {
    tipo: "ws",
    direcao: "recebido",
    dados: '{"code":"DuelNewRound"}',
    url: "wss://game-server.geoguessr.com/ws",
  });
  const wsEnv = interpretarEventoHook(JSON.stringify({ tipo: "ws", direcao: "enviado", dados: '{"code":"Guess"}' }));
  assert.deepEqual(wsEnv, { tipo: "ws", direcao: "enviado", dados: '{"code":"Guess"}' });
  const api = interpretarEventoHook(
    JSON.stringify({
      v: 1,
      tipo: "api",
      origem: "fetch",
      url: "https://www.geoguessr.com/api/v3/games/abc",
      dados: '{"state":{}}',
      status: 200.9,
    }),
  );
  assert.deepEqual(api, {
    tipo: "api",
    origem: "fetch",
    url: "https://www.geoguessr.com/api/v3/games/abc",
    dados: '{"state":{}}',
    status: 200,
  });
  const xhr = interpretarEventoHook(
    JSON.stringify({ v: 1, tipo: "api", origem: "xhr", url: "/api/game/round", dados: "{}" }),
  );
  assert.deepEqual(xhr, { tipo: "api", origem: "xhr", url: "/api/game/round", dados: "{}" });

  // URL opcional invalida em ws e descartada sem perder o frame.
  assert.deepEqual(
    interpretarEventoHook(JSON.stringify({ v: 1, tipo: "ws", direcao: "recebido", dados: "{}", url: "x".repeat(501) })),
    { tipo: "ws", direcao: "recebido", dados: "{}" },
  );

  const grande = "x".repeat(180_001);
  for (const payload of [
    JSON.stringify({ v: 1, tipo: "ws", direcao: "recebido", dados: "" }),
    JSON.stringify({ v: 1, tipo: "ws", direcao: "lado", dados: "{}" }),
    JSON.stringify({ v: 1, tipo: "ws", direcao: "recebido", dados: 123 }),
    JSON.stringify({ v: 1, tipo: "ws", direcao: "recebido", dados: grande }),
    JSON.stringify({ v: 1, tipo: "api", origem: "fetch", url: "", dados: "{}" }),
    JSON.stringify({ v: 1, tipo: "api", origem: "fetch", url: "x".repeat(501), dados: "{}" }),
    JSON.stringify({ v: 1, tipo: "api", origem: "beacon", url: "/api/game", dados: "{}" }),
    JSON.stringify({ v: 1, tipo: "api", origem: "fetch", url: "/api/game", dados: "" }),
    JSON.stringify({ v: 1, tipo: "api", origem: "fetch", url: "/api/game", dados: grande }),
    JSON.stringify({ v: 1, tipo: "api", origem: "fetch", dados: "{}" }),
  ]) {
    assert.equal(interpretarEventoHook(payload), null, `rejeita ${payload.slice(0, 70)}`);
  }

  assert.equal(urlRecebeHooks("blob:https://www.geoguessr.com/1234-uuid"), true);
  assert.equal(urlRecebeHooks("blob:https://openguessr.com/abc"), true);
  assert.equal(urlRecebeHooks("blob:https://evil.example/abc"), false);
  assert.equal(urlRecebeHooks("blob:null/abc"), false);
});

test("hooks bundle: WebSocket encaminha frames crus (recebido/enviado) sem query e preserva send", () => {
  const caixa = criarCaixa({ WebSocket: FakeWS });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  const ws = new caixa.sandbox.WebSocket(
    "wss://game-server.geoguessr.com/ws?token=SEGREDO",
    [],
  ) as FakeWS;
  const envio = JSON.stringify({ code: "ChatMessage", topic: "chat:InGame:EmotesOnly:r1", payload: '{"payloadType":"Text"}' });
  ws.send(envio);
  ws.emitir("message", { data: frameDuelo(2, 5, "move") });
  ws.emitir("message", { data: "texto puro" });
  ws.emitir("message", { data: "[" + "x".repeat(200_000) + "]" });

  const wsEv = eventos(caixa).filter((e) => e.tipo === "ws");
  assert.equal(wsEv.length, 2, JSON.stringify(wsEv.map((e) => [e.direcao, String(e.dados).length])));
  assert.equal(wsEv[0]?.direcao, "enviado");
  assert.equal(wsEv[0]?.dados, envio);
  assert.equal(wsEv[0]?.url, "wss://game-server.geoguessr.com/ws");
  assert.ok(!String(wsEv[0]?.url).includes("SEGREDO"));
  assert.equal(wsEv[1]?.direcao, "recebido");
  assert.equal(wsEv[1]?.dados, frameDuelo(2, 5, "move"));
  assert.equal(wsEv[1]?.url, "wss://game-server.geoguessr.com/ws");
  assert.equal(ws.enviados.length, 1);
  assert.equal(ws.enviados[0], envio);
  assert.equal(eventosPano(caixa).length, 1, "pano do frame recebido continua sendo anunciado");
});

test("hooks bundle: fetch/XHR de API do jogo emitem api (url sem query/token) e pano da resposta", async () => {
  const estadoApi = readFileSync("tests/fixtures/api-game-state.json", "utf8");
  const fetchFalso = async (input: unknown): Promise<Response> => {
    const url = String(input);
    if (url.includes("/api/v3/games/abc")) {
      return new Response(estadoApi, { status: 200, headers: { "content-type": "application/json" } });
    }
    if (url.includes("/api/v3/players/me")) {
      return new Response(JSON.stringify({ name: "x" }), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("no", { status: 404 });
  };
  const caixa = criarCaixa({ fetch: fetchFalso });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));

  const resp = await caixa.sandbox.fetch(
    "https://www.geoguessr.com/api/v3/games/abc/state?token=SEGREDO",
    { headers: { authorization: "Bearer SEGREDO" } },
  );
  assert.equal(resp.status, 200);
  await new Promise((r) => setTimeout(r, 15));
  const apiEv = eventos(caixa).filter((e) => e.tipo === "api");
  assert.equal(apiEv.length, 1);
  assert.equal(apiEv[0]?.origem, "fetch");
  assert.equal(apiEv[0]?.url, "https://www.geoguessr.com/api/v3/games/abc/state");
  assert.equal(apiEv[0]?.status, 200);
  assert.equal(apiEv[0]?.dados, estadoApi);
  assert.ok(!JSON.stringify(apiEv[0]).includes("SEGREDO"), "query/header com token nao vazam");
  const panos = eventosPano(caixa);
  assert.ok(
    panos.some(
      (p) => p.panoId === CANONICO2 && p.origem === "fetch-resposta" && p.rodada === 3 && p.total === 5 && p.modo === "nomove",
    ),
    JSON.stringify(panos),
  );

  // Rotas fora do allowlist de jogo e hosts terceiros nao geram evento api.
  await caixa.sandbox.fetch("https://www.geoguessr.com/api/v3/players/me?secret=1");
  await caixa.sandbox.fetch("https://evil.example/api/v3/games/abc");
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(eventos(caixa).filter((e) => e.tipo === "api").length, 1);

  // XHR: resposta da API de jogo gera api + pano.
  const caixaXhr = criarCaixa({ XMLHttpRequest: FakeXHR });
  caixaXhr.instalarBinding();
  avaliar(caixaXhr.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  const xhr = new caixaXhr.sandbox.XMLHttpRequest() as FakeXHR & { status?: number };
  xhr.open("GET", "https://www.geoguessr.com/api/v3/games/abc/state?x=1");
  xhr.status = 200;
  xhr.responseText = estadoApi;
  xhr.send();
  const apiXhr = eventos(caixaXhr).filter((e) => e.tipo === "api");
  assert.equal(apiXhr.length, 1);
  assert.equal(apiXhr[0]?.origem, "xhr");
  assert.equal(apiXhr[0]?.url, "https://www.geoguessr.com/api/v3/games/abc/state");
  assert.equal(apiXhr[0]?.status, 200);
  const panosXhr = eventosPano(caixaXhr);
  assert.ok(panosXhr.some((p) => p.panoId === CANONICO2 && p.origem === "xhr-resposta"));
});

test("parseArgsHost: flags dos hooks (default ligado, --no-* desliga, ajuda cita)", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) {
    assert.equal(padrao.args.hooks, true);
    assert.equal(padrao.args.fetchIntercept, true);
    assert.equal(padrao.args.mapsHook, true);
    assert.equal(padrao.args.wsSend, true);
  }
  const off = parseArgsHost(["--no-hooks", "--no-fetch-intercept", "--no-maps-hook", "--no-ws-send"]);
  assert.equal(off.ok, true);
  if (off.ok) {
    assert.equal(off.args.hooks, false);
    assert.equal(off.args.fetchIntercept, false);
    assert.equal(off.args.mapsHook, false);
    assert.equal(off.args.wsSend, false);
  }
  const on = parseArgsHost([
    "--hooks", "--fetch-intercept", "--maps-hook", "--ws-send",
    "--no-hooks", "--no-fetch-intercept", "--no-maps-hook", "--no-ws-send",
  ]);
  assert.equal(on.ok, true);
  if (on.ok) {
    assert.equal(on.args.hooks, false);
    assert.equal(on.args.fetchIntercept, false);
    assert.equal(on.args.mapsHook, false);
    assert.equal(on.args.wsSend, false);
  }
  for (const flag of ["--hooks", "--no-hooks", "--fetch-intercept", "--no-fetch-intercept", "--maps-hook", "--no-maps-hook", "--ws-send", "--no-ws-send"]) {
    assert.ok(USO_HOST.includes(flag), `ajuda cita ${flag}`);
  }
  assert.equal(HOOKS_CONFIG_GLOBAL, "__GG_HOOKS_CONFIG__");
});
