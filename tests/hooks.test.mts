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
  google?: unknown;
  /** Simula documento de pagina; sem ele os hooks tratam como worker (sem location). */
  documento?: boolean;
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
  if (opcoes.documento === true) sandbox.document = {};
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  if (opcoes.WebSocket !== undefined) sandbox.WebSocket = opcoes.WebSocket;
  if (opcoes.fetch !== undefined) sandbox.fetch = opcoes.fetch;
  if (opcoes.XMLHttpRequest !== undefined) sandbox.XMLHttpRequest = opcoes.XMLHttpRequest;
  if (opcoes.google !== undefined) sandbox.google = opcoes.google;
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
  readyState: number | undefined = undefined;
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
    assert.deepEqual(pronto.recursos, { ws: true, fetch: false, xhr: false, maps: false, wsSend: false, clones: false });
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
  assert.deepEqual(pronto.recursos, { ws: true, fetch: true, xhr: true, maps: true, wsSend: true, clones: false });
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

test("hooks bundle: enviarWs sintetico valida frame, respeita config/conexao e envia pelo socket aberto", () => {
  const sourceId = "694dcd81ff30ac86252f544d";
  const roomId = "6b2c7cdbe1623555aa3042fd";
  const frame = JSON.stringify({
    code: "ChatMessage",
    topic: `chat:InGame:EmotesOnly:${roomId}`,
    payload: JSON.stringify({
      id: "abc12345",
      payloadType: "Emote",
      textPayload: ":gg:",
      sourceId,
      roomId,
      context: "InGame",
    }),
  });
  const caixa = criarCaixa({ WebSocket: FakeWS });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  const api = caixa.sandbox[HOOKS_MARCA];
  assert.equal(typeof api.enviarWs, "function");

  // Sem conexao observada.
  assert.deepEqual(api.enviarWs(frame), { ok: false, motivo: "sem-conexao", enviados: 0, conexoes: 0 });

  // Frames invalidos (tipo errado, JSON ruim, forma errada, ciclo).
  const ciclo: Record<string, unknown> = {};
  ciclo.self = ciclo;
  for (const invalido of [
    null,
    undefined,
    42,
    true,
    [],
    "",
    "nao json",
    "{}",
    '{"code":"ChatMessage","topic":"chat:x","payload":"{}"}',
    frame.slice(0, 40),
    ciclo,
  ]) {
    const r = api.enviarWs(invalido);
    assert.equal(r.ok, false, `rejeita ${String(invalido).slice(0, 40)}`);
    assert.equal(r.motivo, "invalido");
    assert.equal(r.enviados, 0);
  }

  // Conexao aberta: envia string e objeto; nao anuncia o envio sintetico como evento ws.
  const ws1 = new caixa.sandbox.WebSocket("wss://game-server.geoguessr.com/ws") as FakeWS;
  const r1 = api.enviarWs(frame);
  assert.equal(r1.ok, true);
  assert.equal(r1.motivo, "enviado");
  assert.equal(r1.enviados, 1);
  assert.equal(r1.conexoes, 1);
  assert.equal(r1.bytes, frame.length);
  assert.deepEqual(ws1.enviados, [frame]);
  const r2 = api.enviarWs(JSON.parse(frame));
  assert.equal(r2.ok, true);
  assert.deepEqual(ws1.enviados, [frame, frame]);
  assert.equal(eventos(caixa).some((e) => e.tipo === "ws"), false, "envio sintetico nao vira evento de observacao");

  // readyState 3 ou evento close tornam a conexao fechada.
  ws1.readyState = 3;
  assert.deepEqual(api.enviarWs(frame), { ok: false, motivo: "conexao-fechada", enviados: 0, conexoes: 1 });
  ws1.readyState = 1;
  ws1.emitir("close", {});
  assert.equal(api.enviarWs(frame).motivo, "conexao-fechada");

  // Entre varias conexoes, escolhe a ultima aberta e ignora a fechada.
  const ws2 = new caixa.sandbox.WebSocket("wss://game-server.geoguessr.com/ws2") as FakeWS;
  const ws3 = new caixa.sandbox.WebSocket("wss://game-server.geoguessr.com/ws3") as FakeWS;
  ws3.readyState = 3;
  const r3 = api.enviarWs(frame);
  assert.equal(r3.ok, true);
  assert.equal(r3.conexoes, 3);
  assert.equal(ws2.enviados.length, 1);
  assert.equal(ws3.enviados.length, 0);

  // Conexao que nasce CONNECTING (readyState 0) so recebe depois do evento open.
  class FakeWSConectando extends FakeWS {
    override readyState: number | undefined = 0;
  }
  const caixaConn = criarCaixa({ WebSocket: FakeWSConectando });
  caixaConn.instalarBinding();
  avaliar(caixaConn.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  const apiConn = caixaConn.sandbox[HOOKS_MARCA];
  const wsConn = new caixaConn.sandbox.WebSocket("wss://game-server.geoguessr.com/ws") as FakeWSConectando;
  const rConn1 = apiConn.enviarWs(frame);
  assert.equal(rConn1.ok, false);
  assert.equal(rConn1.motivo, "conexao-fechada");
  assert.equal(rConn1.conexoes, 1);
  assert.equal(wsConn.enviados.length, 0);
  wsConn.emitir("open", {});
  const rConn2 = apiConn.enviarWs(frame);
  assert.equal(rConn2.ok, true);
  assert.equal(wsConn.enviados.length, 1, "apos open, conexao conectando recebe");

  // Sem "gg" fora do formato: frame valido aceito apenas com emote :nome:.
  const rEmoteRuim = api.enviarWs(
    JSON.stringify({
      code: "ChatMessage",
      topic: "chat:InGame:EmotesOnly:r1",
      payload: JSON.stringify({ payloadType: "Emote", textPayload: "gg", sourceId }),
    }),
  );
  assert.equal(rEmoteRuim.ok, false);
  assert.equal(rEmoteRuim.motivo, "invalido");

  // wsSend desligado na config: recusa antes de olhar conexoes.
  const caixaOff = criarCaixa({ WebSocket: FakeWS });
  caixaOff.instalarBinding();
  avaliar(
    caixaOff.sandbox,
    montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost({ wsSend: false }), HOOK_BINDING, "host"),
  );
  const apiOff = caixaOff.sandbox[HOOKS_MARCA];
  assert.deepEqual(apiOff.enviarWs(frame), { ok: false, motivo: "ws-send-desligado", enviados: 0, conexoes: 0 });
  assert.equal(apiOff.recursos.wsSend, false);

  // Erro do send original vira falha-envio (nunca lanca).
  class FakeWSFalho extends FakeWS {
    override send(_dados: unknown): void {
      throw new Error("boom");
    }
  }
  const caixaFalha = criarCaixa({ WebSocket: FakeWSFalho });
  caixaFalha.instalarBinding();
  avaliar(caixaFalha.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  new caixaFalha.sandbox.WebSocket("wss://game-server.geoguessr.com/ws");
  assert.deepEqual(caixaFalha.sandbox[HOOKS_MARCA].enviarWs(frame), {
    ok: false,
    motivo: "falha-envio",
    enviados: 0,
    conexoes: 1,
  });

  // Registro de conexoes e limitado (MAX_WS_REGISTRO = 16).
  const caixaCap = criarCaixa({ WebSocket: FakeWS });
  caixaCap.instalarBinding();
  avaliar(caixaCap.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  for (let i = 0; i < 20; i++) new caixaCap.sandbox.WebSocket(`wss://game-server.geoguessr.com/${i}`);
  const rCap = caixaCap.sandbox[HOOKS_MARCA].enviarWs(frame);
  assert.equal(rCap.ok, true);
  assert.equal(rCap.conexoes, 16);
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
    documento: true,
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
  assert.deepEqual(ev[0]?.recursos, { ws: true, fetch: false, xhr: false, maps: true, wsSend: false, clones: false });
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
  const caixa = criarCaixa({ fetch: fetchFalso, documento: true });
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
  const caixaXhr = criarCaixa({ XMLHttpRequest: FakeXHR, documento: true });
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

function criarDivFalso(rect: { x: number; y: number; width: number; height: number }): Record<string, unknown> {
  return {
    getBoundingClientRect: () => ({ ...rect, left: rect.x, top: rect.y, right: rect.x + rect.width, bottom: rect.y + rect.height }),
  };
}

function coordLatLng(ll: any): { lat: number; lng: number } {
  const lat = ll !== null && ll !== undefined && typeof ll.lat === "function" ? ll.lat() : ll?.lat;
  const lng = ll !== null && ll !== undefined && typeof ll.lng === "function" ? ll.lng() : ll?.lng;
  return { lat: Number(lat), lng: Number(lng) };
}

class FakeLatLng {
  #lat: number;
  #lng: number;
  constructor(lat: number, lng: number) {
    this.#lat = lat;
    this.#lng = lng;
  }
  lat(): number {
    return this.#lat;
  }
  lng(): number {
    return this.#lng;
  }
}

class FakePoint {
  x: number;
  y: number;
  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }
}

class FakeMap {
  div: any;
  #centro: FakeLatLng;
  #zoom: number;
  #projecao: boolean;
  readonly listeners = new Map<string, Array<() => void>>();
  constructor(div: any, opts: any = {}) {
    this.div = div;
    const c = opts.center ?? {};
    this.#centro = new FakeLatLng(typeof c.lat === "number" ? c.lat : 0, typeof c.lng === "number" ? c.lng : 0);
    this.#zoom = typeof opts.zoom === "number" ? opts.zoom : 2;
    this.#projecao = opts.projecao !== false;
  }
  getDiv(): any {
    return this.div;
  }
  getCenter(): FakeLatLng {
    return this.#centro;
  }
  getZoom(): number {
    return this.#zoom;
  }
  setCenter(ll: any): void {
    const c = coordLatLng(ll);
    this.#centro = new FakeLatLng(c.lat, c.lng);
    this.disparar("center_changed");
  }
  setZoom(z: number): void {
    this.#zoom = z;
    this.disparar("zoom_changed");
  }
  getProjection(): any {
    if (!this.#projecao) return null;
    return {
      fromLatLngToContainerPixel: (ll: any) => {
        const c = coordLatLng(ll);
        return { x: 128 + (c.lng - this.#centro.lng()) / 0.01, y: 100 - (c.lat - this.#centro.lat()) / 0.01 };
      },
      fromContainerPixelToLatLng: (pt: any) => {
        const x = typeof pt.x === "number" ? pt.x : 0;
        const y = typeof pt.y === "number" ? pt.y : 0;
        return new FakeLatLng(this.#centro.lat() - (y - 100) * 0.01, this.#centro.lng() + (x - 128) * 0.01);
      },
    };
  }
  addListener(tipo: string, cb: () => void): { remove(): void } {
    const arr = this.listeners.get(tipo) ?? [];
    arr.push(cb);
    this.listeners.set(tipo, arr);
    return { remove: () => undefined };
  }
  disparar(tipo: string): void {
    for (const cb of [...(this.listeners.get(tipo) ?? [])]) cb();
  }
}

class FakePanorama {
  div: any;
  panoId: string;
  #pov: { heading: number; pitch: number };
  #zoom: number;
  #pos: FakeLatLng;
  #links: any[];
  readonly listeners = new Map<string, Array<() => void>>();
  constructor(div: any, opts: any = {}) {
    this.div = div;
    this.panoId = typeof opts.pano === "string" ? opts.pano : "";
    const p = opts.pov ?? {};
    this.#pov = {
      heading: typeof p.heading === "number" ? p.heading : 0,
      pitch: typeof p.pitch === "number" ? p.pitch : 0,
    };
    this.#zoom = typeof opts.zoom === "number" ? opts.zoom : 0;
    const pos = opts.position ?? {};
    this.#pos = new FakeLatLng(typeof pos.lat === "number" ? pos.lat : 0, typeof pos.lng === "number" ? pos.lng : 0);
    this.#links = Array.isArray(opts.links) ? opts.links : [];
  }
  getPano(): string {
    return this.panoId;
  }
  setPano(p: string): void {
    this.panoId = p;
    this.disparar("pano_changed");
  }
  getPov(): { heading: number; pitch: number } {
    return { ...this.#pov };
  }
  setPov(pov: any): void {
    const h = Number(pov?.heading);
    const p = Number(pov?.pitch);
    if (Number.isFinite(h)) this.#pov.heading = h;
    if (Number.isFinite(p)) this.#pov.pitch = p;
    this.disparar("pov_changed");
  }
  getZoom(): number {
    return this.#zoom;
  }
  setZoom(z: number): void {
    this.#zoom = z;
    this.disparar("zoom_changed");
  }
  getPosition(): FakeLatLng {
    return this.#pos;
  }
  getLinks(): any[] {
    return this.#links;
  }
  addListener(tipo: string, cb: () => void): { remove(): void } {
    const arr = this.listeners.get(tipo) ?? [];
    arr.push(cb);
    this.listeners.set(tipo, arr);
    return { remove: () => undefined };
  }
  disparar(tipo: string): void {
    for (const cb of [...(this.listeners.get(tipo) ?? [])]) cb();
  }
}

function criarGoogleFalso(): { maps: Record<string, any>; modulo: Record<string, any> } {
  const originalMapaImport = class MapaImport {
    div: any;
    constructor(div: any) {
      this.div = div;
    }
    getDiv(): any {
      return this.div;
    }
    getCenter(): { lat: number; lng: number } {
      return { lat: 5, lng: 6 };
    }
    getZoom(): number {
      return 2;
    }
    addListener(): { remove(): void } {
      return { remove: () => undefined };
    }
  };
  const modulo: Record<string, any> = { Map: originalMapaImport };
  const maps: Record<string, any> = {
    Map: FakeMap,
    StreetViewPanorama: FakePanorama,
    LatLng: FakeLatLng,
    Point: FakePoint,
    importLibrary: async (_nome: string): Promise<Record<string, any>> => modulo,
  };
  return { maps, modulo };
}

test("hooks: fixture maps-state.json tem eventos mapa validos e casos invalidos rejeitados", () => {
  const fixture = JSON.parse(readFileSync("tests/fixtures/maps-state.json", "utf8")) as {
    panorama: { panoId: string; heading: number; links: Array<{ heading: number; panoId?: string }> };
    outroPano: string;
    eventos: unknown[];
    invalidos: unknown[];
  };
  assert.ok(Array.isArray(fixture.eventos) && fixture.eventos.length >= 8);
  const eventos = fixture.eventos.map((ev) => interpretarEventoHook(JSON.stringify(ev)));
  assert.ok(eventos.every((ev) => ev !== null && ev.tipo === "mapa"));
  const pano = eventos.find((ev) => ev?.tipo === "mapa" && ev.evento === "pano");
  assert.ok(pano && pano.tipo === "mapa" && pano.tipoMapa === "panorama");
  assert.equal(pano?.panoId, fixture.panorama.panoId);
  assert.equal(pano?.heading, fixture.panorama.heading);
  const links = eventos.find((ev) => ev?.tipo === "mapa" && ev.evento === "links");
  assert.ok(links && links.tipo === "mapa");
  assert.deepEqual(links?.links, fixture.panorama.links);
  const instalados = eventos.filter((ev) => ev?.tipo === "mapa" && ev.evento === "instalado");
  assert.deepEqual(instalados.map((ev) => (ev?.tipo === "mapa" ? ev.tipoMapa : null)).sort(), ["map", "panorama"]);
  for (const invalido of fixture.invalidos) {
    assert.equal(interpretarEventoHook(JSON.stringify(invalido)), null, `rejeita ${JSON.stringify(invalido)}`);
  }
});

test("hooks: interpretarEventoHook valida eventos mapa (panorama/map) e rejeita lixo", () => {
  const pano = interpretarEventoHook(
    JSON.stringify({
      v: 1,
      tipo: "mapa",
      tipoMapa: "panorama",
      evento: "pano",
      panoId: HEX44,
      heading: 370,
      pitch: -5.12345,
      zoom: 0.5,
    }),
  );
  assert.deepEqual(pano, {
    tipo: "mapa",
    tipoMapa: "panorama",
    evento: "pano",
    panoId: CANONICO,
    heading: 10,
    pitch: -5.123,
    zoom: 0.5,
  });

  const pov = interpretarEventoHook(
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pov", heading: 360, pitch: 10, zoom: 1 }),
  );
  assert.deepEqual(pov, { tipo: "mapa", tipoMapa: "panorama", evento: "pov", heading: 0, pitch: 10, zoom: 1 });
  assert.deepEqual(
    interpretarEventoHook(JSON.stringify({ tipo: "mapa", tipoMapa: "panorama", evento: "pov", zoom: -1.5 })),
    { tipo: "mapa", tipoMapa: "panorama", evento: "pov", zoom: -1.5 },
  );

  const links = interpretarEventoHook(
    JSON.stringify({
      v: 1,
      tipo: "mapa",
      tipoMapa: "panorama",
      evento: "links",
      panoId: CANONICO,
      links: [{ heading: 400, panoId: HEX44 }, { heading: "x" }, null, { heading: -10 }],
    }),
  );
  assert.deepEqual(links, {
    tipo: "mapa",
    tipoMapa: "panorama",
    evento: "links",
    panoId: CANONICO,
    links: [{ heading: 40, panoId: CANONICO }, { heading: 350 }],
  });

  const posicao = interpretarEventoHook(
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "posicao", lat: -23.55, lng: -46.63 }),
  );
  assert.deepEqual(posicao, {
    tipo: "mapa",
    tipoMapa: "panorama",
    evento: "posicao",
    lat: -23.55,
    lng: -46.63,
  });

  const instalado = interpretarEventoHook(
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "map", evento: "instalado", instancias: 2.9 }),
  );
  assert.deepEqual(instalado, { tipo: "mapa", tipoMapa: "map", evento: "instalado", instancias: 2 });

  assert.deepEqual(
    interpretarEventoHook(JSON.stringify({ tipo: "mapa", tipoMapa: "map", evento: "centro", lat: 1.5, lng: 2.5, zoom: 4 })),
    { tipo: "mapa", tipoMapa: "map", evento: "centro", lat: 1.5, lng: 2.5, zoom: 4 },
  );
  assert.deepEqual(
    interpretarEventoHook(JSON.stringify({ tipo: "mapa", tipoMapa: "map", evento: "zoom", zoom: 22 })),
    { tipo: "mapa", tipoMapa: "map", evento: "zoom", zoom: 22 },
  );

  for (const payload of [
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "outro", evento: "pano", panoId: CANONICO }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "map", evento: "pano", panoId: CANONICO }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "centro", lat: 1, lng: 2 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", heading: 10 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: "curto" }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pov" }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "posicao", lat: 1 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "links", panoId: CANONICO }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pov", pitch: 100 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "posicao", lat: 95, lng: 0 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "map", evento: "centro", lat: 1 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "map", evento: "zoom" }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "map", evento: "zoom", zoom: 50 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "map", evento: "instalado", instancias: -1 }),
    JSON.stringify({ v: 1, tipo: "mapa", tipoMapa: "map", evento: "instalado", instancias: "x" }),
  ]) {
    assert.equal(interpretarEventoHook(payload), null, `rejeita ${payload.slice(0, 80)}`);
  }
});

test("hooks bundle: maps instrumenta google.maps (estado, projecao, acoes e registry)", () => {
  const google = criarGoogleFalso();
  const caixa = criarCaixa({ google: { maps: google.maps } });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));

  const api = caixa.sandbox.__GG_MAPS__;
  assert.equal(api?.instalado, true);
  assert.equal(api?.versao, 1);
  assert.deepEqual(api?.recursos, { map: true, panorama: true, importLibrary: true });
  assert.equal(caixa.timers.size, 0, "com google presente nao agenda polling");

  const pronto = eventos(caixa).find((e) => e.tipo === "pronto");
  assert.equal((pronto?.recursos as any)?.maps, true);
  const mapaEvs = caixa.payloads.filter((p) => (JSON.parse(p) as Record<string, unknown>).tipo === "mapa");
  assert.ok(mapaEvs.length >= 2);
  for (const payload of mapaEvs) {
    assert.notEqual(interpretarEventoHook(payload), null, `payload mapa valido: ${payload.slice(0, 80)}`);
  }
  const instalados = eventos(caixa).filter((e) => e.tipo === "mapa" && e.evento === "instalado");
  assert.deepEqual(instalados.map((e) => e.tipoMapa).sort(), ["map", "panorama"]);

  const rectMapa = { x: 100, y: 50, width: 256, height: 200 };
  const rectPano = { x: 400, y: 60, width: 320, height: 220 };
  const mapa = new caixa.sandbox.google.maps.Map(criarDivFalso(rectMapa), {
    center: { lat: -23.55, lng: -46.63 },
    zoom: 4,
  });
  assert.ok(mapa instanceof caixa.sandbox.google.maps.Map);

  const pano = new caixa.sandbox.google.maps.StreetViewPanorama(criarDivFalso(rectPano), {
    pano: CANONICO,
    pov: { heading: 0, pitch: 0 },
    zoom: 0,
    position: { lat: -23.5, lng: -46.6 },
    links: [{ heading: 10, pano: CANONICO2 }, { heading: 180, pano: "OutroPano1234" }],
  });
  assert.ok(pano instanceof caixa.sandbox.google.maps.StreetViewPanorama);

  assert.equal(api.estados().length, 2);
  assert.equal(api.instancias().length, 2);

  const estMapa = api.estadoMapa(rectMapa);
  assert.equal(estMapa?.zoom, 4);
  assert.equal(estMapa?.lat, -23.55);
  assert.equal(estMapa?.lng, -46.63);
  assert.deepEqual(estMapa?.rect, rectMapa);
  assert.equal(api.estado("map")?.tipo, "map");

  // Projecao via projection-container e inversa geoDePixel.
  const centro = api.mapa();
  const projCentro = api.projetar(centro.lat, centro.lng, rectMapa);
  assert.equal(projCentro?.fonte, "projection-container");
  assert.equal(projCentro?.x, rectMapa.x + 128);
  assert.equal(projCentro?.y, rectMapa.y + 100);
  assert.equal(projCentro?.clampado, false);
  const geoCentro = api.geoDePixel(projCentro.x, projCentro.y, rectMapa);
  assert.ok(Math.abs(geoCentro.lat - centro.lat) < 1e-4);
  assert.ok(Math.abs(geoCentro.lng - centro.lng) < 1e-4);
  const projLonge = api.projetar(centro.lat + 10, centro.lng, rectMapa);
  assert.equal(projLonge?.clampado, true);
  assert.ok(projLonge.y >= rectMapa.y + 1 && projLonge.y <= rectMapa.y + rectMapa.height - 1);
  assert.equal(api.projetar(95, 0, rectMapa), null);
  assert.equal(api.geoDePixel(NaN, 10, rectMapa), null);

  // Acoes diretas no mapa.
  assert.equal(api.setCenter(-10, -50, rectMapa), true);
  assert.equal(api.mapa(rectMapa).lat, -10);
  assert.equal(api.setCenter(91, 0, rectMapa), false);
  assert.equal(api.setZoom(7, "map", rectMapa), true);
  assert.equal(api.mapa(rectMapa).zoom, 7);
  assert.equal(api.zoomMapa(-100, rectMapa), true);
  assert.equal(api.mapa(rectMapa).zoom, 8);
  assert.equal(api.zoomMapa(100, rectMapa), true);
  assert.equal(api.mapa(rectMapa).zoom, 7);
  assert.equal(api.setZoom(0, "map", rectMapa), true);
  assert.equal(api.zoomMapa(50, rectMapa), false, "zoom nao passa de 0");
  assert.equal(api.setCenter(-23.55, -46.63, rectMapa), true);
  assert.equal(api.arrastarMapa(10, -20, rectMapa), true);
  const aposArrasto = api.mapa(rectMapa);
  assert.ok(Math.abs(aposArrasto.lat - -23.75) < 1e-3);
  assert.ok(Math.abs(aposArrasto.lng - -46.73) < 1e-3);
  assert.equal(api.restaurarMapa({ zoom: 5, lat: -12.5, lng: 33.25 }, rectMapa), true);
  const restaurado = api.mapa(rectMapa);
  assert.equal(restaurado.zoom, 5);
  assert.equal(restaurado.lat, -12.5);
  assert.equal(restaurado.lng, 33.25);
  assert.equal(api.restaurarMapa({ zoom: 5, lat: 200, lng: 0 }, rectMapa), false);

  // Estado e acoes do panorama.
  const estPano = api.panorama(rectPano);
  assert.equal(estPano?.panoId, CANONICO);
  assert.equal(estPano?.heading, 0);
  assert.equal(estPano?.pitch, 0);
  assert.equal(estPano?.lat, -23.5);
  assert.equal(estPano?.lng, -46.6);
  assert.equal(estPano?.links.length, 2);
  assert.equal(estPano?.links[0]?.panoId, CANONICO2);
  assert.equal(api.pov({ heading: 350, pitch: 5 }, rectPano), true);
  assert.equal(api.girar(20, -3.5, rectPano), true);
  const girado = api.panorama(rectPano);
  assert.equal(girado.heading, 10);
  assert.equal(girado.pitch, 1.5);
  assert.equal(api.zoomPanorama(1, rectPano), true);
  assert.equal(api.panorama(rectPano).zoom, 1);
  assert.equal(api.pov({ zoom: 2 }, rectPano), true);
  assert.equal(api.panorama(rectPano).zoom, 2);
  assert.equal(api.pov({ zoom: 99 }, rectPano), true, "zoom limitado a faixa");
  assert.equal(api.panorama(rectPano).zoom, 25);

  const setas = api.setasPano(rectPano);
  assert.equal(setas.length, 1);
  assert.equal(setas[0]?.label, "Go (maps)");
  assert.equal(setas[0]?.panoId, CANONICO2);
  assert.ok(setas[0].x >= rectPano.x && setas[0].x <= rectPano.x + rectPano.width);
  assert.ok(setas[0].y >= rectPano.y && setas[0].y <= rectPano.y + rectPano.height);

  assert.equal(api.irParaLink(5, rectPano), false);
  assert.equal(api.irParaLink("inexistente", rectPano), false);
  assert.equal(api.irParaLink(0, rectPano), true);
  assert.equal(api.panorama(rectPano).panoId, CANONICO2);

  // Evento pano_changed vira evento `mapa` valido.
  const CANONICO3 = "1B5eQeo_WrfGr4lLaZpoug";
  const antesPano = eventos(caixa).filter((e) => e.tipo === "mapa" && e.evento === "pano").length;
  pano.setPano(CANONICO3);
  const depoisPano = eventos(caixa).filter((e) => e.tipo === "mapa" && e.evento === "pano");
  assert.ok(depoisPano.length > antesPano);
  assert.equal(depoisPano[depoisPano.length - 1]?.panoId, CANONICO3);

  // Registry limitado a 8 instancias e usa a mais recente.
  for (let i = 0; i < 10; i++) {
    new caixa.sandbox.google.maps.Map(criarDivFalso({ x: i * 10, y: 10, width: 100, height: 100 }), {
      center: { lat: i, lng: i },
      zoom: 2,
    });
  }
  assert.equal(api.instancias().length, 8);
  assert.equal(api.estados().length, 8);
  assert.equal(api.mapa().lat, 9);
  assert.equal(api.panorama(), null, "panorama antigo saiu do registry");
});

test("hooks bundle: maps projecao Mercator sem getProjection e google tardio + importLibrary", async () => {
  const caixa = criarCaixa();
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  const api = caixa.sandbox.__GG_MAPS__;
  assert.equal(api?.instalado, true);
  assert.deepEqual(api?.recursos, { map: false, panorama: false, importLibrary: false });
  assert.equal(caixa.timers.size, 0, "sem document nao agenda polling");

  // google chega depois: setter em win.google instrumenta e emite instalado.
  const google = criarGoogleFalso();
  caixa.sandbox.google = google;
  assert.equal(api.recursos.map, true);
  assert.equal(api.recursos.panorama, true);
  const instalados = eventos(caixa).filter((e) => e.tipo === "mapa" && e.evento === "instalado");
  assert.deepEqual(instalados.map((e) => e.tipoMapa).sort(), ["map", "panorama"]);

  // importLibrary: modulo retornado e instrumentado e registra instancias.
  const mapaImportOriginal = google.modulo.Map;
  const modulo = await caixa.sandbox.google.maps.importLibrary("maps");
  assert.equal(api.recursos.importLibrary, true);
  assert.notEqual(modulo.Map, mapaImportOriginal);
  assert.equal(modulo.Map.__ggMapsWrapped, true);
  const rectImport = { x: 20, y: 30, width: 120, height: 80 };
  new modulo.Map(criarDivFalso(rectImport));
  assert.equal(api.estadoMapa(rectImport)?.lat, 5);
  assert.equal(api.estadoMapa(rectImport)?.lng, 6);

  // Fallback Mercator quando a instancia nao expoe getProjection.
  const rectMerc = { x: 0, y: 0, width: 256, height: 256 };
  new caixa.sandbox.google.maps.Map(criarDivFalso(rectMerc), {
    center: { lat: 0, lng: 0 },
    zoom: 2,
    projecao: false,
  });
  const projMerc = api.projetar(0, 0, rectMerc);
  assert.equal(projMerc?.fonte, "mercator");
  assert.ok(Math.abs(projMerc.x - 128) < 1e-3);
  assert.ok(Math.abs(projMerc.y - 128) < 1e-3);
  const geoMerc = api.geoDePixel(128, 128, rectMerc);
  assert.ok(Math.abs(geoMerc.lat) < 1e-4);
  assert.ok(Math.abs(geoMerc.lng) < 1e-4);

  // --no-maps-hook: nao instrumenta nem cria __GG_MAPS__.
  const googleOff = criarGoogleFalso();
  const caixaOff = criarCaixa({ google: { maps: googleOff.maps } });
  caixaOff.instalarBinding();
  avaliar(
    caixaOff.sandbox,
    montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost({ mapsHook: false }), HOOK_BINDING, "host"),
  );
  const prontoOff = eventos(caixaOff).find((e) => e.tipo === "pronto");
  assert.equal((prontoOff?.recursos as any)?.maps, false);
  assert.equal(caixaOff.sandbox.__GG_MAPS__, undefined);
  assert.equal(googleOff.maps.Map, FakeMap, "construtor original intacto sem maps hook");
  assert.equal(eventos(caixaOff).some((e) => e.tipo === "mapa"), false);
});

test("hooks bundle: maps continua polling depois de 30s e instrumenta google.maps tardio", () => {
  const google = criarGoogleFalso();
  const maps: Record<string, any> = {};
  const caixa = criarCaixa({ documento: true, google: { maps } });
  caixa.instalarBinding();
  avaliar(caixa.sandbox, montarFonteBootHooks(HOOKS_BUNDLE, configHooksHost(), HOOK_BINDING, "host"));
  const api = caixa.sandbox.__GG_MAPS__;
  assert.equal(api?.instalado, true);
  assert.deepEqual(api?.recursos, { map: false, panorama: false, importLibrary: false });
  assert.ok(caixa.timers.size >= 1, "agenda polling quando google.maps existe sem construtores");
  // > 150 tentativas rapidas (30 s) + centenas lentas: o polling nao pode sumir.
  for (let i = 0; i < 500; i++) caixa.dispararTimers();
  assert.ok(caixa.timers.size >= 1, "polling continua depois da janela inicial");
  // google.maps recebe os construtores no mesmo objeto (sem trocar win.google/maps).
  maps.Map = google.maps.Map;
  maps.StreetViewPanorama = google.maps.StreetViewPanorama;
  maps.importLibrary = google.maps.importLibrary;
  caixa.dispararTimers();
  assert.deepEqual(api.recursos, { map: true, panorama: true, importLibrary: true });
  const instalados = eventos(caixa).filter((e) => e.tipo === "mapa" && e.evento === "instalado");
  assert.deepEqual(instalados.map((e) => e.tipoMapa).sort(), ["map", "panorama"]);
  assert.equal(caixa.timers.size, 0, "para o polling quando tudo foi instrumentado");
});

test("parseArgsHost: flags dos hooks (default ligado, --no-* desliga, ajuda cita)", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) {
    assert.equal(padrao.args.hooks, true);
    assert.equal(padrao.args.fetchIntercept, true);
    assert.equal(padrao.args.mapsHook, true);
    assert.equal(padrao.args.mapsDirect, false);
    assert.equal(padrao.args.wsSend, true);
  }
  const off = parseArgsHost(["--no-hooks", "--no-fetch-intercept", "--no-maps-hook", "--maps-direct", "--no-ws-send"]);
  assert.equal(off.ok, true);
  if (off.ok) {
    assert.equal(off.args.hooks, false);
    assert.equal(off.args.fetchIntercept, false);
    assert.equal(off.args.mapsHook, false);
    assert.equal(off.args.mapsDirect, true);
    assert.equal(off.args.wsSend, false);
  }
  const on = parseArgsHost([
    "--hooks", "--fetch-intercept", "--maps-hook", "--ws-send",
    "--no-hooks", "--no-fetch-intercept", "--no-maps-hook", "--no-maps-direct", "--no-ws-send",
  ]);
  assert.equal(on.ok, true);
  if (on.ok) {
    assert.equal(on.args.hooks, false);
    assert.equal(on.args.fetchIntercept, false);
    assert.equal(on.args.mapsHook, false);
    assert.equal(on.args.mapsDirect, false);
    assert.equal(on.args.wsSend, false);
  }
  for (const flag of [
    "--hooks", "--no-hooks", "--fetch-intercept", "--no-fetch-intercept",
    "--maps-hook", "--no-maps-hook", "--maps-direct", "--no-maps-direct",
    "--ws-send", "--no-ws-send",
  ]) {
    assert.ok(USO_HOST.includes(flag), `ajuda cita ${flag}`);
  }
  assert.equal(HOOKS_CONFIG_GLOBAL, "__GG_HOOKS_CONFIG__");
});
