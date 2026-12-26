import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const RAIZ = process.cwd();
const arquivo = (rel: string): string => path.resolve(RAIZ, rel);
const ler = (rel: string): string => readFileSync(arquivo(rel), "utf8");
const PADRAO_KEY = /AIza[0-9A-Za-z_-]{20,}/;

const DOMINIOS_CLONE = [
  "https://openguessr.com/*",
  "https://www.openguessr.com/*",
  "https://worldguessr.com/*",
  "https://www.worldguessr.com/*",
  "https://freeguessr.com/*",
  "https://www.freeguessr.com/*",
  "https://guesswhereyouare.com/*",
  "https://guesswhereyouare.info/*",
  "https://geotastic.net/*",
  "https://www.geotastic.net/*",
];

interface ContentScriptManifest {
  matches: string[];
  all_frames?: boolean;
  run_at?: string;
  world?: string;
  js?: string[];
}

interface ManifestExt {
  manifest_version: number;
  name: string;
  version: string;
  description: string;
  permissions: string[];
  host_permissions: string[];
  background: { service_worker: string; type?: string };
  content_scripts: ContentScriptManifest[];
}

test("manifest da extensão: GeoGuessr + clones, MV3, keyless e permissões mínimas", () => {
  const bruto = ler("src/host/extension/manifest.json");
  assert.ok(!PADRAO_KEY.test(bruto), "manifest sem API key");
  const m = JSON.parse(bruto) as ManifestExt;
  assert.equal(m.manifest_version, 3);
  assert.deepEqual(m.permissions, ["storage"]);
  assert.equal(m.background.service_worker, "sw.js");
  assert.equal(m.background.type, "module");
  assert.equal(m.content_scripts.length, 2);

  const esperados = ["https://www.geoguessr.com/*", "https://maps.googleapis.com/*", ...DOMINIOS_CLONE];
  for (const dominio of esperados) {
    assert.ok(m.host_permissions.includes(dominio), `host_permissions inclui ${dominio}`);
  }
  const matches = m.content_scripts[0]?.matches ?? [];
  for (const dominio of ["https://www.geoguessr.com/*", ...DOMINIOS_CLONE]) {
    assert.ok(matches.includes(dominio), `matches inclui ${dominio}`);
  }
  assert.ok(!matches.includes("https://maps.googleapis.com/*"), "content script não roda no maps.googleapis.com");

  const [hook, isolado] = m.content_scripts;
  assert.ok(hook !== undefined && isolado !== undefined);
  assert.deepEqual(isolado.matches, hook.matches, "main hook e bridge cobrem os mesmos hosts");
  for (const cs of [hook, isolado]) assert.equal(cs.all_frames, true);
  assert.equal(hook.world, "MAIN");
  assert.equal(hook.run_at, "document_start");
  assert.deepEqual(hook.js, ["main-hook.js"]);
  assert.equal(isolado.world, undefined);
  assert.equal(isolado.run_at, "document_end");
  assert.deepEqual(isolado.js, ["core.js", "bridge.js"]);
});

test("extension/dist: artefatos batem com o manifesto, keyless, browser-safe e com tamanho registrado", () => {
  const origem = JSON.parse(ler("src/host/extension/manifest.json")) as unknown;
  const distManifest = JSON.parse(ler("extension/dist/manifest.json")) as unknown;
  assert.deepEqual(distManifest, origem, "extension/dist/manifest.json atualizado");

  const bm = JSON.parse(ler("extension/dist/build-manifest.json")) as {
    v: number;
    arquivos: Record<string, { bytes: number; sha256: string }>;
  };
  assert.equal(bm.v, 1);
  const nomes = ["manifest.json", "sw.js", "main-hook.js", "bridge.js", "core.js"];
  assert.deepEqual(Object.keys(bm.arquivos).sort(), [...nomes].sort());
  for (const nome of nomes) {
    const rel = `extension/dist/${nome}`;
    assert.ok(existsSync(arquivo(rel)), `${nome} existe em extension/dist`);
    const bytes = readFileSync(arquivo(rel));
    assert.equal(bm.arquivos[nome]?.bytes, bytes.length, `${nome}: bytes registrados`);
    assert.equal(
      bm.arquivos[nome]?.sha256,
      createHash("sha256").update(bytes).digest("hex").toUpperCase(),
      `${nome}: sha256 registrado`,
    );
    assert.ok(!PADRAO_KEY.test(bytes.toString("utf8")), `${nome}: sem API key`);
  }

  const core = readFileSync(arquivo("dist/core/core.js"));
  const extCore = readFileSync(arquivo("extension/dist/core.js"));
  assert.ok(core.equals(extCore), "extension/dist/core.js é cópia exata de dist/core/core.js");

  for (const nome of ["sw.js", "main-hook.js", "bridge.js"]) {
    const txt = ler(`extension/dist/${nome}`);
    assert.ok(!/from\s*["']node:/.test(txt), `${nome}: sem import node:*`);
    assert.ok(!/\brequire\(/.test(txt), `${nome}: sem require()`);
    assert.ok(!/\bprocess\./.test(txt), `${nome}: sem process.*`);
  }

  const hook = ler("extension/dist/main-hook.js");
  for (const host of ["openguessr", "worldguessr", "freeguessr", "guesswhereyouare", "geotastic"]) {
    assert.ok(hook.includes(host), `main-hook embute adapter para ${host}`);
  }
  assert.match(hook, /__ggExt/);
  const bridge = ler("extension/dist/bridge.js");
  assert.match(bridge, /gg-ext-v1/);
  assert.ok(!/geoguessr\.com/i.test(bridge), "bridge segue origin-agnóstico");
  const sw = ler("extension/dist/sw.js");
  const versaoExt = (JSON.parse(ler("package.json")) as { version: string }).version.replace(/\./g, "\\.");
  assert.match(sw, new RegExp(`gg-ext-${versaoExt}`));
  assert.match(bridge, new RegExp(`gg-ext-${versaoExt}`));
  assert.ok(!/geoguessr\.com/i.test(sw), "service worker segue origin-agnóstico");

  // Scripts da extensão continuam leves (não inflam o pacote base).
  const total = ["sw.js", "main-hook.js", "bridge.js"].reduce(
    (soma, nome) => soma + readFileSync(arquivo(`extension/dist/${nome}`)).length,
    0,
  );
  assert.ok(total > 20_000, `scripts presentes (${total} B)`);
  assert.ok(total < 150_000, `scripts leves (${total} B < 150 kB)`);
});

test("extension/dist/bridge: eventos hook (ws/api) alimentam entregarGameState do Core", () => {
  const handlers = new Map<string, Array<(ev: unknown) => void>>();
  const recebidos: string[] = [];
  const win = {
    addEventListener(tipo: string, cb: (ev: unknown) => void): void {
      const lista = handlers.get(tipo) ?? [];
      lista.push(cb);
      handlers.set(tipo, lista);
    },
    postMessage(): void {},
  };
  const sandbox: Record<string, unknown> = {
    window: win,
    location: { href: "https://openguessr.com/game" },
    document: { documentElement: { dataset: {} as Record<string, string> } },
    chrome: {
      runtime: {
        connect: () => ({
          onMessage: { addListener(): void {} },
          onDisconnect: { addListener(): void {} },
          postMessage(): void {},
        }),
      },
    },
    __GG_CORE__: {
      versao: "teste",
      entregarPano(): void {},
      entregarResposta(): void {},
      entregarGameState(frame: unknown): void {
        if (typeof frame === "string") recebidos.push(frame);
      },
      estado: () => null,
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    console,
  };
  sandbox.globalThis = sandbox;
  runInNewContext(ler("extension/dist/bridge.js"), sandbox, { timeout: 2000 });

  const enviar = (data: Record<string, unknown>): void => {
    for (const cb of handlers.get("message") ?? []) cb({ source: win, data });
  };
  const frameWs = JSON.stringify({ code: "DuelNewRound", duel: { state: { gameId: "g1" } } });
  const frameApi = JSON.stringify({ code: "GetGameState", state: { gameId: "g2" } });
  enviar({ __ggExt: "gg-ext-v1", tipo: "hook", evento: { tipo: "ws", direcao: "recebido", dados: frameWs } });
  enviar({ __ggExt: "gg-ext-v1", tipo: "hook", evento: { tipo: "ws", direcao: "enviado", dados: frameWs } });
  enviar({ __ggExt: "gg-ext-v1", tipo: "hook", evento: { tipo: "api", origem: "fetch", url: "/api/game", dados: frameApi } });
  enviar({ __ggExt: "gg-ext-v1", tipo: "hook", evento: { tipo: "ws", direcao: "recebido", dados: "x".repeat(180_001) } });
  enviar({ __ggExt: "gg-ext-v1", tipo: "hook", evento: null });
  assert.deepEqual(recebidos, [frameWs, frameApi]);
});

test("extension/dist/bridge: evento hook mapa (panorama pano) entrega pano com origem maps", () => {
  const CANONICO = "8gzc_5BP-ACBDvCSGoGFkw";
  const CANONICO2 = "KrdwoN2_7cY6VsTXz-415w";
  const handlers = new Map<string, Array<(ev: unknown) => void>>();
  const panos: Array<Record<string, unknown>> = [];
  const enviadosPort: unknown[] = [];
  const win = {
    addEventListener(tipo: string, cb: (ev: unknown) => void): void {
      const lista = handlers.get(tipo) ?? [];
      lista.push(cb);
      handlers.set(tipo, lista);
    },
    postMessage(): void {},
  };
  const sandbox: Record<string, unknown> = {
    window: win,
    location: { href: "https://www.geoguessr.com/duels" },
    document: { documentElement: { dataset: {} as Record<string, string> } },
    chrome: {
      runtime: {
        connect: () => ({
          onMessage: { addListener(): void {} },
          onDisconnect: { addListener(): void {} },
          postMessage(msg: unknown): void {
            enviadosPort.push(msg);
          },
        }),
      },
    },
    __GG_CORE__: {
      versao: "teste",
      entregarPano(entrada: Record<string, unknown>): void {
        panos.push(entrada);
      },
      entregarResposta(): void {},
      entregarGameState(): void {},
      estado: () => ({ ativo: true, morto: false, pano: null, contadores: {}, resposta: null }),
    },
    setTimeout: () => 0,
    clearTimeout: () => {},
    console,
  };
  sandbox.globalThis = sandbox;
  runInNewContext(ler("extension/dist/bridge.js"), sandbox, { timeout: 2000 });

  const enviar = (evento: unknown): void => {
    for (const cb of handlers.get("message") ?? []) {
      cb({ source: win, data: { __ggExt: "gg-ext-v1", tipo: "hook", evento } });
    }
  };
  enviar({ tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: CANONICO });
  // Repetido nao duplica; outros eventos mapa nao viram pano.
  enviar({ tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: CANONICO });
  enviar({ tipo: "mapa", tipoMapa: "panorama", evento: "pov", heading: 10 });
  enviar({ tipo: "mapa", tipoMapa: "map", evento: "centro", lat: 1, lng: 2 });
  enviar({ tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: "curto" });
  enviar({ tipo: "mapa", tipoMapa: "panorama", evento: "pano" });
  enviar(null);
  assert.equal(panos.length, 1);
  assert.equal(panos[0]?.panoId, CANONICO);
  assert.equal(panos[0]?.url, "https://www.geoguessr.com/duels");

  enviar({ tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: CANONICO2 });
  assert.equal(panos.length, 2);
  assert.equal(panos[1]?.panoId, CANONICO2);
  assert.ok(enviadosPort.length >= 2, "resolve foi solicitado ao service worker");
});

interface AckWsTeste {
  ok: boolean;
  motivo: string;
  enviados: number;
  conexoes: number;
  bytes?: number;
}

const FRAME_EMOTE_WS = JSON.stringify({
  code: "ChatMessage",
  topic: "chat:InGame:EmotesOnly:6b2c7cdbe1623555aa3042fd",
  payload: JSON.stringify({
    id: "abc12345",
    payloadType: "Emote",
    textPayload: ":gg:",
    sourceId: "694dcd81ff30ac86252f544d",
    roomId: "6b2c7cdbe1623555aa3042fd",
    context: "InGame",
  }),
  accessToken: null,
  client: "Unknown",
  timestamp: "2026-12-25T12:00:00.000Z",
});

test("extension/dist/bridge: __GG_EXT_ENVIAR_WS__ pede envio ao main hook, trata ack, HUD e timeout", async () => {
  const handlers = new Map<string, Array<(ev: unknown) => void>>();
  const postados: Array<Record<string, unknown>> = [];
  const hud: Array<{ texto: string; tom: string }> = [];
  const timers = new Map<number, { cb: () => void; ms: number }>();
  let seq = 1;
  const win = {
    addEventListener(tipo: string, cb: (ev: unknown) => void): void {
      const lista = handlers.get(tipo) ?? [];
      lista.push(cb);
      handlers.set(tipo, lista);
    },
    postMessage(msg: Record<string, unknown>): void {
      postados.push(msg);
    },
  };
  const sandbox: Record<string, unknown> = {
    window: win,
    location: { href: "https://openguessr.com/game" },
    document: { documentElement: { dataset: {} as Record<string, string> } },
    chrome: {
      runtime: {
        connect: () => ({
          onMessage: { addListener(): void {} },
          onDisconnect: { addListener(): void {} },
          postMessage(): void {},
        }),
      },
    },
    __GG_CORE__: {
      versao: "teste",
      entregarPano(): void {},
      entregarResposta(): void {},
      entregarGameState(): void {},
      entregarEventoHud(entrada: { texto: string; tom: string }): void {
        hud.push(entrada);
      },
      estado: () => null,
    },
    setTimeout: (cb: () => void, ms?: number): number => {
      const id = seq++;
      timers.set(id, { cb, ms: typeof ms === "number" ? ms : 0 });
      return id;
    },
    clearTimeout: (id: number): void => {
      timers.delete(id);
    },
    console,
  };
  sandbox.globalThis = sandbox;
  runInNewContext(ler("extension/dist/bridge.js"), sandbox, { timeout: 2000 });

  const solicitar = sandbox.__GG_EXT_ENVIAR_WS__ as (frame: unknown) => Promise<AckWsTeste>;
  assert.equal(typeof solicitar, "function");
  const enviarAoBridge = (data: Record<string, unknown>): void => {
    for (const cb of handlers.get("message") ?? []) cb({ source: win, data });
  };
  const wsEnviados = (): Array<Record<string, unknown>> => postados.filter((p) => p.tipo === "ws-send");
  postados.length = 0;
  timers.clear(); // descarta o hello tardio agendado no boot do bridge

  // Frames invalidos resolvem na hora, sem postar ws-send nem agendar timer.
  for (const invalido of [null, 42, "", "x".repeat(16_385), {}]) {
    assert.deepEqual({ ...(await solicitar(invalido)) }, { ok: false, motivo: "invalido", enviados: 0, conexoes: 0 });
  }
  assert.equal(wsEnviados().length, 0);
  assert.equal(timers.size, 0);

  // Pedido valido: posta ws-send com reqId e frame, e espera ack.
  const p1 = solicitar(FRAME_EMOTE_WS);
  const pedido1 = wsEnviados().at(-1);
  assert.equal(pedido1?.__ggExt, "gg-ext-v1");
  assert.equal(pedido1?.reqId, 1);
  assert.equal(pedido1?.frame, FRAME_EMOTE_WS);
  assert.equal(timers.size, 1);
  assert.deepEqual([...timers.values()].map((t) => t.ms), [3000]);

  // Ack de reqId desconhecido ou invalido e ignorado.
  enviarAoBridge({ __ggExt: "gg-ext-v1", tipo: "ws-send-ack", reqId: 999, ok: true, motivo: "enviado" });
  enviarAoBridge({ __ggExt: "gg-ext-v1", tipo: "ws-send-ack", reqId: "1", ok: true, motivo: "enviado" });
  enviarAoBridge({ __ggExt: "gg-ext-v1", tipo: "ws-send-ack", reqId: null });
  assert.equal(hud.length, 0);
  assert.equal(timers.size, 1);

  // Ack ok: HUD de sucesso, timer limpo e resultado normalizado.
  enviarAoBridge({
    __ggExt: "gg-ext-v1",
    tipo: "ws-send-ack",
    reqId: 1,
    ok: true,
    motivo: "enviado",
    enviados: 1,
    conexoes: 2,
    bytes: FRAME_EMOTE_WS.length,
  });
  assert.deepEqual({ ...(await p1) }, {
    ok: true,
    motivo: "enviado",
    enviados: 1,
    conexoes: 2,
    bytes: FRAME_EMOTE_WS.length,
  });
  assert.equal(timers.size, 0);
  assert.equal(hud.length, 1);
  assert.deepEqual({ ...hud[0] }, { texto: "Emote enviado via WS", tom: "ok" });

  // Ack recusado: motivo preservado da allow-list e HUD de erro.
  const p2 = solicitar(FRAME_EMOTE_WS);
  assert.equal(wsEnviados().at(-1)?.reqId, 2);
  enviarAoBridge({ __ggExt: "gg-ext-v1", tipo: "ws-send-ack", reqId: 2, ok: false, motivo: "sem-conexao", enviados: 0, conexoes: 0 });
  assert.deepEqual({ ...(await p2) }, { ok: false, motivo: "sem-conexao", enviados: 0, conexoes: 0 });
  assert.equal(hud.length, 2);
  assert.deepEqual({ ...hud[1] }, { texto: "ws-send recusado (sem-conexao)", tom: "erro" });

  // Motivo fora da allow-list: ok=true vira enviado; ok=false vira falha-envio.
  const p3 = solicitar(FRAME_EMOTE_WS);
  enviarAoBridge({ __ggExt: "gg-ext-v1", tipo: "ws-send-ack", reqId: 3, ok: true, motivo: "motivo-novo", enviados: 9, conexoes: 1 });
  const r3 = await p3;
  assert.equal(r3.ok, true);
  assert.equal(r3.motivo, "enviado");
  assert.equal(r3.enviados, 9);
  const p4 = solicitar(FRAME_EMOTE_WS);
  enviarAoBridge({ __ggExt: "gg-ext-v1", tipo: "ws-send-ack", reqId: 4, ok: false, motivo: "motivo-novo", enviados: 0, conexoes: 0 });
  const r4 = await p4;
  assert.equal(r4.ok, false);
  assert.equal(r4.motivo, "falha-envio");
  assert.deepEqual({ ...hud[3] }, { texto: "ws-send recusado (falha-envio)", tom: "erro" });

  // Sem ack em 3000 ms: resolve timeout, sem novo evento HUD; ack tardio e ignorado.
  const p5 = solicitar(FRAME_EMOTE_WS);
  assert.equal(wsEnviados().at(-1)?.reqId, 5);
  const entradaTimer = [...timers.entries()].find(([, t]) => t.ms === 3000);
  assert.ok(entradaTimer !== undefined);
  const hudAntesTimeout = hud.length;
  timers.delete(entradaTimer[0]); // como o setTimeout real, o timer disparado sai da fila
  entradaTimer[1].cb();
  assert.deepEqual({ ...(await p5) }, { ok: false, motivo: "timeout", enviados: 0, conexoes: 0 });
  assert.equal(hud.length, hudAntesTimeout);
  assert.equal(timers.size, 0);
  enviarAoBridge({ __ggExt: "gg-ext-v1", tipo: "ws-send-ack", reqId: 5, ok: true, motivo: "enviado" });
  assert.equal(hud.length, hudAntesTimeout);
});

test("extension/dist/main-hook: ws-send valida frame, envia pela ultima WS aberta e responde ws-send-ack", () => {
  const handlers = new Map<string, Array<(ev: unknown) => void>>();
  const postados: Array<Record<string, unknown>> = [];
  const timers = new Map<number, () => void>();
  let seq = 1;
  class FakeWS {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    static falharNoSend = false;
    readonly url: string;
    readonly listeners = new Map<string, Array<(ev: unknown) => void>>();
    readonly enviados: unknown[] = [];
    readyState: number | undefined = undefined;
    constructor(url: string | URL) {
      this.url = String(url);
    }
    addEventListener(tipo: string, cb: (ev: unknown) => void): void {
      const arr = this.listeners.get(tipo) ?? [];
      arr.push(cb);
      this.listeners.set(tipo, arr);
    }
    send(dados: unknown): void {
      if (FakeWS.falharNoSend) throw new Error("boom");
      this.enviados.push(dados);
    }
    close(): void {}
  }
  const win: Record<string, unknown> = {
    location: { hostname: "www.geoguessr.com", href: "https://www.geoguessr.com/duels" },
    document: {},
    URL,
    URLSearchParams,
    TextEncoder,
    WebSocket: FakeWS,
    addEventListener(tipo: string, cb: (ev: unknown) => void): void {
      const lista = handlers.get(tipo) ?? [];
      lista.push(cb);
      handlers.set(tipo, lista);
    },
    postMessage(msg: Record<string, unknown>): void {
      postados.push(msg);
    },
  };
  const sandbox: Record<string, unknown> = {
    window: win,
    location: win.location,
    document: win.document,
    URL,
    URLSearchParams,
    TextEncoder,
    WebSocket: FakeWS,
    setTimeout: (cb: () => void): number => {
      const id = seq++;
      timers.set(id, cb);
      return id;
    },
    clearTimeout: (id: number): void => {
      timers.delete(id);
    },
    console,
  };
  sandbox.globalThis = sandbox;
  runInNewContext(ler("extension/dist/main-hook.js"), sandbox, { timeout: 2000 });

  const enviarAoHook = (data: Record<string, unknown>): void => {
    for (const cb of handlers.get("message") ?? []) cb({ source: win, data });
  };
  const acks = (): Array<Record<string, unknown>> => postados.filter((p) => p.tipo === "ws-send-ack");
  postados.length = 0;

  // hello do bridge provoca replay (sem eventos ainda: nada postado).
  enviarAoHook({ __ggExt: "gg-ext-v1", tipo: "hello" });
  assert.equal(postados.length, 0);

  // reqId invalido e ignorado sem ack.
  for (const reqId of [undefined, "1", 0, -1, 1.5, 1e9 + 1, Number.NaN, Number.POSITIVE_INFINITY]) {
    enviarAoHook({ __ggExt: "gg-ext-v1", tipo: "ws-send", reqId, frame: FRAME_EMOTE_WS });
  }
  assert.equal(acks().length, 0);

  // Frame invalido responde ack invalido (com reqId inteiro).
  for (const frame of [undefined, 42, "", "x".repeat(16_385), {}]) {
    enviarAoHook({ __ggExt: "gg-ext-v1", tipo: "ws-send", reqId: 7, frame });
  }
  const acksInvalidos = acks();
  assert.equal(acksInvalidos.length, 5);
  for (const ack of acksInvalidos) {
    assert.equal(ack.reqId, 7);
    assert.equal(ack.ok, false);
    assert.equal(ack.motivo, "invalido");
    assert.equal(ack.enviados, 0);
    assert.equal(ack.conexoes, 0);
    assert.equal("bytes" in ack, false);
  }
  postados.length = 0;

  // Sem WebSocket: sem-conexao.
  enviarAoHook({ __ggExt: "gg-ext-v1", tipo: "ws-send", reqId: 8, frame: FRAME_EMOTE_WS });
  assert.deepEqual({ ...acks().at(-1) }, {
    __ggExt: "gg-ext-v1",
    tipo: "ws-send-ack",
    reqId: 8,
    ok: false,
    motivo: "sem-conexao",
    enviados: 0,
    conexoes: 0,
  });
  postados.length = 0;

  // WebSocket aberta: envia frame e responde com bytes.
  const WSHook = (win.WebSocket as { new (url: string): FakeWS });
  const ws1 = new WSHook("wss://game-server.geoguessr.com/ws");
  enviarAoHook({ __ggExt: "gg-ext-v1", tipo: "ws-send", reqId: 9, frame: FRAME_EMOTE_WS });
  const ack9 = acks().at(-1);
  assert.equal(ack9?.ok, true);
  assert.equal(ack9?.motivo, "enviado");
  assert.equal(ack9?.enviados, 1);
  assert.equal(ack9?.conexoes, 1);
  assert.equal(ack9?.bytes, FRAME_EMOTE_WS.length);
  assert.deepEqual(ws1.enviados, [FRAME_EMOTE_WS]);
  postados.length = 0;

  // Envio sintetico nao e anunciado como evento ws de observacao.
  assert.equal(postados.some((p) => p.tipo === "hook"), false);

  // Segunda conexao fechada: escolhe a ultima aberta (ws2) e ignora a fechada (ws3).
  const ws2 = new WSHook("wss://game-server.geoguessr.com/ws2");
  const ws3 = new WSHook("wss://game-server.geoguessr.com/ws3");
  ws3.readyState = 3;
  enviarAoHook({ __ggExt: "gg-ext-v1", tipo: "ws-send", reqId: 10, frame: FRAME_EMOTE_WS });
  assert.equal(acks().at(-1)?.ok, true);
  assert.equal(acks().at(-1)?.conexoes, 3);
  assert.equal(ws2.enviados.length, 1);
  assert.equal(ws3.enviados.length, 0);
  postados.length = 0;

  // Excecao no send original vira falha-envio (nunca lanca).
  FakeWS.falharNoSend = true;
  enviarAoHook({ __ggExt: "gg-ext-v1", tipo: "ws-send", reqId: 11, frame: FRAME_EMOTE_WS });
  const ack11 = acks().at(-1);
  assert.equal(ack11?.ok, false);
  assert.equal(ack11?.motivo, "falha-envio");
  assert.equal(ack11?.enviados, 0);
  FakeWS.falharNoSend = false;

  // Mensagens de outro canal/origem nao geram ack.
  const antes = acks().length;
  for (const cb of handlers.get("message") ?? []) {
    cb({ source: {}, data: { __ggExt: "gg-ext-v1", tipo: "ws-send", reqId: 12, frame: FRAME_EMOTE_WS } });
    cb({ source: win, data: { __ggExt: "outro", tipo: "ws-send", reqId: 12, frame: FRAME_EMOTE_WS } });
  }
  assert.equal(acks().length, antes);
});

test("extension/dist: paridade dos clones (main-hook + bridge) em URL, DOM, recurso, WS, fetch e ws-send", async () => {
  const CANAL = "gg-ext-v1";
  const hosts = [
    { hostname: "openguessr.com", href: "https://openguessr.com/game/123" },
    { hostname: "www.worldguessr.com", href: "https://www.worldguessr.com/" },
    { hostname: "freeguessr.com", href: "https://freeguessr.com/play" },
    { hostname: "guesswhereyouare.com", href: "https://guesswhereyouare.com/game" },
    { hostname: "guesswhereyouare.info", href: "https://guesswhereyouare.info/game" },
    { hostname: "geotastic.net", href: "https://geotastic.net/" },
  ];
  const panoId = (s: string): string => s.padEnd(22, "A").slice(0, 22);

  for (const [indice, alvo] of hosts.entries()) {
    const idUrl = panoId(`clone${indice}url`);
    const idDom = panoId(`clone${indice}dom`);
    const idRes = panoId(`clone${indice}res`);
    const idDom2 = panoId(`clone${indice}dom2`);
    const idWs = panoId(`clone${indice}ws`);
    const idFetch = panoId(`clone${indice}fetch`);

    const handlers = new Map<string, Array<(ev: unknown) => void>>();
    const mensagens: Array<Record<string, unknown>> = [];
    const panos: Array<Record<string, unknown>> = [];
    const resolvidos: unknown[] = [];
    const gameStates: string[] = [];
    const hud: Array<{ texto: string; tom: string }> = [];
    const timers = new Map<number, () => void>();
    let seqTimer = 1;

    class FakeWS {
      static CONNECTING = 0;
      static OPEN = 1;
      static CLOSING = 2;
      static CLOSED = 3;
      readonly url: string;
      readonly listeners = new Map<string, Array<(ev: unknown) => void>>();
      readonly enviados: unknown[] = [];
      readyState: number | undefined = undefined;
      constructor(url: string | URL) {
        this.url = String(url);
      }
      addEventListener(tipo: string, cb: (ev: unknown) => void): void {
        const arr = this.listeners.get(tipo) ?? [];
        arr.push(cb);
        this.listeners.set(tipo, arr);
      }
      send(dados: unknown): void {
        this.enviados.push(dados);
      }
      close(): void {}
      emitir(tipo: string, ev: unknown): void {
        for (const cb of this.listeners.get(tipo) ?? []) cb(ev);
      }
    }

    const elemento = (url: string): Record<string, unknown> => ({
      nodeType: 1,
      tagName: "IFRAME",
      getAttribute: (nome: string): string | null => (nome === "src" ? url : null),
    });
    const elDom = elemento(`https://cdn.${alvo.hostname}/streetview?panoid=${idDom}`);
    const elDom2 = elemento(`https://cdn.${alvo.hostname}/streetview?panoid=${idDom2}`);
    const elDom3 = elemento(`https://cdn.${alvo.hostname}/streetview?panoid=${idDom2}`);
    let moCallback: ((mutacoes: unknown[]) => void) | null = null;
    class FakeMO {
      constructor(cb: (mutacoes: unknown[]) => void) {
        moCallback = cb;
      }
      observe(): void {}
      disconnect(): void {}
    }

    const href = `${alvo.href}${alvo.href.includes("?") ? "&" : "?"}panoid=${idUrl}`;
    const win: Record<string, unknown> = {
      location: { hostname: alvo.hostname, href },
      document: {
        documentElement: { dataset: {} as Record<string, string> },
        querySelectorAll: (): unknown[] => [elDom],
        addEventListener(): void {},
      },
      performance: {
        getEntriesByType: (): Array<{ name: string }> => [
          { name: `https://cdn.${alvo.hostname}/streetview?panoid=${idRes}` },
        ],
      },
      setInterval: (): number => 0,
      URL,
      URLSearchParams,
      TextEncoder,
      WebSocket: FakeWS,
      MutationObserver: FakeMO,
      fetch: async (): Promise<Response> =>
        new Response(JSON.stringify({ game: { panorama: { panoId: idFetch } } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      addEventListener(tipo: string, cb: (ev: unknown) => void): void {
        const lista = handlers.get(tipo) ?? [];
        lista.push(cb);
        handlers.set(tipo, lista);
      },
      postMessage(msg: Record<string, unknown>): void {
        if (msg !== null && typeof msg === "object") mensagens.push(msg);
        for (const cb of handlers.get("message") ?? []) cb({ source: win, data: msg });
      },
    };

    const estadoCore: Record<string, unknown> = {
      ativo: true,
      morto: false,
      pano: null,
      resposta: null,
      contadores: {},
    };
    const sandbox: Record<string, unknown> = {
      window: win,
      location: win.location,
      document: win.document,
      URL,
      URLSearchParams,
      TextEncoder,
      chrome: {
        runtime: {
          connect: () => ({
            onMessage: { addListener(): void {} },
            onDisconnect: { addListener(): void {} },
            postMessage(msg: unknown): void {
              resolvidos.push(msg);
            },
          }),
        },
      },
      __GG_CORE__: {
        versao: "teste",
        entregarPano(entrada: Record<string, unknown>): void {
          panos.push(entrada);
          estadoCore.pano = { panoId: entrada.panoId };
        },
        entregarResposta(): void {},
        entregarGameState(frame: unknown): void {
          if (typeof frame === "string") gameStates.push(frame);
        },
        entregarEventoHud(entrada: { texto: string; tom: string }): void {
          hud.push(entrada);
        },
        estado: () => estadoCore,
      },
      setTimeout: (cb: () => void, ms?: number): number => {
        const id = seqTimer++;
        timers.set(id, cb);
        void ms;
        return id;
      },
      clearTimeout: (id: number): void => {
        timers.delete(id);
      },
      console,
    };
    sandbox.globalThis = sandbox;
    // Listener do teste antes dos scripts para capturar tambem o "pronto".
    (win.addEventListener as (tipo: string, cb: (ev: unknown) => void) => void)("message", (ev: unknown) => {
      const dados = (ev as { data?: Record<string, unknown> }).data;
      if (dados !== null && typeof dados === "object" && dados.__ggExt === CANAL) {
        mensagens.push(dados);
      }
    });

    runInNewContext(ler("extension/dist/main-hook.js"), sandbox, { timeout: 2000 });
    runInNewContext(ler("extension/dist/bridge.js"), sandbox, { timeout: 2000 });

    const pronto = mensagens.find((m) => m.tipo === "pronto");
    assert.ok(pronto !== undefined, `${alvo.hostname}: main-hook anunciou pronto`);
    assert.equal((pronto.recursos as Record<string, unknown>)?.clones, true, `${alvo.hostname}: clones ativos`);

    // Replay do hello deve ter entregue os panos de URL, DOM inicial e resource.
    for (const id of [idUrl, idDom, idRes]) {
      assert.ok(panos.some((p) => p.panoId === id), `${alvo.hostname}: pano ${id} veio no replay`);
    }
    // Mutacao DOM adiciona um pano novo.
    assert.equal(typeof moCallback, "function", `${alvo.hostname}: MutationObserver instalado`);
    moCallback!([{ type: "attributes", target: elDom2 }]);
    // Mutacao duplicada nao duplica entrega.
    moCallback!([{ type: "attributes", target: elDom3 }]);
    assert.ok(panos.some((p) => p.panoId === idDom2), `${alvo.hostname}: pano de mutacao DOM`);

    // WebSocket: mensagem recebida com pano e envio sintetico da extensao.
    const WSHook = win.WebSocket as { new (url: string): FakeWS };
    const ws = new WSHook(`wss://game-server.${alvo.hostname}/ws`);
    ws.emitir("open", {});
    ws.emitir("message", { data: JSON.stringify({ type: "round", panorama: { panoId: idWs } }) });
    assert.ok(panos.some((p) => p.panoId === idWs), `${alvo.hostname}: pano via WS`);

    const solicitar = sandbox.__GG_EXT_ENVIAR_WS__ as (frame: unknown) => Promise<{ ok: boolean; motivo: string }>;
    assert.equal(typeof solicitar, "function");
    const ack = await solicitar(FRAME_EMOTE_WS);
    assert.deepEqual({ ...ack }, {
      ok: true,
      motivo: "enviado",
      enviados: 1,
      conexoes: 1,
      bytes: FRAME_EMOTE_WS.length,
    });
    assert.deepEqual(ws.enviados, [FRAME_EMOTE_WS]);
    assert.ok(hud.some((h) => h.tom === "ok" && h.texto === "Emote enviado via WS"));

    // Fetch de API do clone alimenta GameState e pano.
    await (win.fetch as (url: string) => Promise<Response>)(`https://${alvo.hostname}/api/game/round`);
    for (let i = 0; i < 4; i++) await new Promise<void>((resolve) => setImmediate(resolve));
    assert.ok(panos.some((p) => p.panoId === idFetch), `${alvo.hostname}: pano via fetch`);
    assert.ok(gameStates.length >= 1, `${alvo.hostname}: hook api chegou ao Core`);
    assert.equal(resolvidos.length, panos.length, `${alvo.hostname}: resolve pedido por pano entregue`);

    // Todos os panos entregues ao Core carregam a URL do clone.
    for (const p of panos) {
      assert.equal(p.url, href, `${alvo.hostname}: url de origem preservada`);
    }
    assert.equal(mensagens.some((m) => m.proxy !== undefined), false);
  }
});
