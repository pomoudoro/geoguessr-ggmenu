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
