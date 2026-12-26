import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { test } from "node:test";
import type { RespostaResolve, RequisicaoResolve } from "../src/resolver/contract.js";
import type { Resolver } from "../src/resolver/resolver.js";
import { iniciarHost } from "../src/host/node-cdp/host.js";
import { HOOK_BINDING, INJECAO_BINDING } from "../src/host/node-cdp/parse.js";
import { FakeCdpServer, SEM_RESPOSTA, aguardar, type ComandoCdp, type RespostaCdp } from "./helpers/fake-cdp.mjs";

const CANONICO = "8gzc_5BP-ACBDvCSGoGFkw";
const CANONICO2 = "KrdwoN2_7cY6VsTXz-415w";
const HOOKS_BUNDLE = readFileSync("dist/host/hooks/hooks.js", "utf8");
const URL_DUELO = "https://www.geoguessr.com/duels";
const PAGINA = "https://www.geoguessr.com/duels/abc";

interface RegistroEval {
  expressao: string;
  sessao: string | undefined;
  contexto: unknown;
}

function resolverFalso(chamadas: RequisicaoResolve[]): Resolver {
  return {
    resolver: async (req: RequisicaoResolve): Promise<RespostaResolve> => {
      chamadas.push(req);
      return {
        v: 1,
        reqId: req.reqId,
        ok: true,
        panoId: req.panoId,
        lat: -23.55,
        lng: -46.63,
        pais: "BR",
        fonte: "keyless-rpc",
        latencia_ms: 12,
        cache: "miss",
        confianca: 0.9,
        status: "OK",
        ts: "2026-12-24T12:00:00.000Z",
      };
    },
  } as unknown as Resolver;
}

/** Handler padrao do CDP falso: responde os comandos que o host usa no boot. */
function criarHandler(evals: RegistroEval[], opcoes: { semRespostaScript?: string[] } = {}) {
  return (msg: ComandoCdp): RespostaCdp => {
    const sid = msg.sessionId;
    const params = msg.params ?? {};
    if (msg.method === "Target.setDiscoverTargets" || msg.method === "Target.setAutoAttach") return {};
    if (msg.method === "Target.getTargets") {
      return { targetInfos: [{ targetId: "P1", type: "page", url: URL_DUELO, title: "GeoGuessr" }] };
    }
    if (msg.method === "Target.attachToTarget") return { sessionId: "S1" };
    if (msg.method === "Page.enable" || msg.method === "Runtime.enable" || msg.method === "Network.enable") return {};
    if (msg.method === "Runtime.addBinding") return {};
    if (msg.method === "Page.addScriptToEvaluateOnNewDocument") {
      if (opcoes.semRespostaScript?.includes(sid ?? "")) return SEM_RESPOSTA;
      return { identifier: `script-${sid ?? "x"}` };
    }
    if (msg.method === "Page.getFrameTree") return { frameTree: { frame: { id: "F1" } } };
    if (msg.method === "Page.createIsolatedWorld") return { executionContextId: 7 };
    if (msg.method === "Runtime.evaluate") {
      const expressao = typeof params.expression === "string" ? params.expression : "";
      evals.push({ expressao, sessao: sid, contexto: params.contextId });
      if (expressao.includes("return h&&h.instalado===true")) {
        return { result: { type: "boolean", value: true } };
      }
      if (expressao.includes("typeof window.__GG_CORE__.entregarPano === 'function'")) {
        return { result: { type: "boolean", value: true } };
      }
      if (expressao.includes("setConfig(")) {
        return {
          result: {
            type: "object",
            value: { auto: {}, human: null, play: null, custom: null, cfg: { streamer: false, lang: "pt" } },
          },
        };
      }
      if (expressao.includes("consumirAutoPins")) {
        return { result: { type: "object", value: { host: [], core: [] } } };
      }
      if (expressao.includes("cfg.auto && cfg.auto.pin")) {
        return {
          result: {
            type: "object",
            value: { pronto: false, armado: false, motivo: "teste", modo: null, atrasoMaxMs: null },
          },
        };
      }
      return { result: { type: "boolean", value: true } };
    }
    if (msg.method === "Page.addScriptToEvaluateOnNewDocument") return { identifier: "ok" };
    return {};
  };
}

async function hostComFake(
  fake: FakeCdpServer,
  logs: Array<Record<string, unknown>>,
  resolver: Resolver,
  extras: Record<string, unknown> = {},
): Promise<ReturnType<typeof iniciarHost>> {
  return iniciarHost({
    porta: fake.porta,
    corePath: "dist/core/core.js",
    coreTexto: "/* core fake: avaliacoes respondidas pelo CDP falso */",
    resolver,
    remoteConfig: false,
    onde: false,
    bridgePort: 0,
    dashboardPort: 0,
    dataDir: "data",
    log: (linha) => {
      logs.push(linha);
    },
    hooksTexto: HOOKS_BUNDLE,
    connectTimeoutMs: 3000,
    ...extras,
  });
}

test("host CDP: boot script + binding dos hooks antes do fallback e entrega via binding (once)", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = criarHandler(evals);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { once: true });

  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected");

  const idxBind = fake.mensagens.findIndex(
    (m) => m.method === "Runtime.addBinding" && m.params?.name === HOOK_BINDING && m.sessionId === "S1",
  );
  const idxScript = fake.mensagens.findIndex(
    (m) => m.method === "Page.addScriptToEvaluateOnNewDocument" && m.sessionId === "S1",
  );
  const idxFallback = fake.mensagens.findIndex(
    (m) =>
      m.method === "Runtime.evaluate" &&
      m.sessionId === "S1" &&
      typeof m.params?.expression === "string" &&
      (m.params.expression as string).includes("return h&&h.instalado===true"),
  );
  assert.ok(idxBind >= 0, "Runtime.addBinding do binding de hooks foi enviado");
  assert.ok(idxScript > idxBind, "Page.addScriptToEvaluateOnNewDocument vem depois do binding");
  assert.ok(idxFallback > idxScript, "fallback no documento atual vem depois do boot script");
  const script = fake.mensagens[idxScript]?.params?.source;
  assert.equal(typeof script, "string");
  assert.ok((script as string).includes("__GG_HOOKS_CONFIG__"));
  assert.ok((script as string).includes("__GG_HOOKS__"));
  assert.ok((script as string).includes(HOOKS_BUNDLE.slice(0, 80)), "boot script embute o bundle de hooks");
  assert.ok((script as string).includes(`\"binding\":\"${HOOK_BINDING}\"`), "boot script aponta para o binding do host");

  const autoAttach = fake.mensagens.find((m) => m.method === "Target.setAutoAttach");
  assert.ok(autoAttach !== undefined);
  assert.equal(autoAttach.params?.autoAttach, true);
  assert.equal(autoAttach.params?.waitForDebuggerOnStart, true);
  assert.equal(autoAttach.params?.flatten, true);

  const configLog = logs.find((l) => l.evento === "hooks-config");
  assert.ok(configLog !== undefined);
  assert.equal(configLog.ativo, true);
  assert.equal(configLog.fonte, "injetado");
  const sessaoLog = logs.find((l) => l.evento === "hooks-sessao");
  assert.ok(sessaoLog !== undefined);
  assert.equal(sessaoLog.ok, true);
  assert.equal(sessaoLog.boot, true);
  assert.equal(sessaoLog.avaliadoAtual, true);

  // Evento pronto vindo do binding registra recursos observados.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: JSON.stringify({
        v: 1,
        tipo: "pronto",
        versao: 1,
        origem: "host",
        config: { ws: true, fetch: true },
        recursos: { ws: true, fetch: true, xhr: true, maps: true, clones: false },
      }),
      executionContextId: 1,
    },
    "S1",
  );
  await aguardar(() => logs.some((l) => l.evento === "hooks"), 3000, "log hooks");
  const hookLog = logs.find((l) => l.evento === "hooks");
  assert.equal(hookLog?.ok, true);
  assert.equal(hookLog?.versao, 1);

  // Pano entregue pelo hook (binding) resolve e e entregue ao Core; once encerra.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: JSON.stringify({ v: 1, tipo: "pano", panoId: CANONICO, origem: "ws", rodada: 2, total: 5, modo: "move" }),
      executionContextId: 1,
    },
    "S1",
  );
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host once")), 6000)),
  ]);
  assert.equal(result.codigo, 0);
  assert.equal(result.panos, 1);
  assert.equal(result.entregues, 1);
  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0]?.panoId, CANONICO);

  const evalPano = evals.find((e) => e.expressao.includes("entregarPano") && e.expressao.includes(CANONICO));
  assert.ok(evalPano !== undefined, "expressao de entrega do pano inclui o panoId");
  assert.ok(evalPano.expressao.includes('"rodada":2') || evalPano.expressao.includes("rodada:2"), "meta da rodada chegou ao Core");
  assert.ok(evalPano.expressao.includes('"total":5') || evalPano.expressao.includes("total:5"));
  assert.ok(evalPano.expressao.includes('"modo":"move"') || evalPano.expressao.includes('modo:"move"'));
  assert.equal(evalPano.contexto, 7, "entrega no isolated world do Core");
  const evalResp = evals.find((e) => e.expressao.includes("entregarResposta") && e.expressao.includes(CANONICO));
  assert.ok(evalResp !== undefined, "resposta resolvida entregue ao Core");
  assert.ok(evalResp.expressao.includes("-23.55"));

  // Evento invalido nao derruba nem gera novo pano.
  assert.equal(result.panos, 1);
});

test("host CDP: alvo novo waitingForDebugger aguarda registro dos hooks e timeout de seguranca libera", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = (msg) => {
    if (msg.method === "Target.getTargets") return { targetInfos: [] };
    if (msg.method === "Page.addScriptToEvaluateOnNewDocument" && msg.sessionId === "S3") return SEM_RESPOSTA;
    return criarHandler(evals, { semRespostaScript: ["S3"] })(msg);
  };
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), {
    hooksReleaseTimeoutMs: 150,
    sinal: controller.signal,
  });

  await aguardar(() => fake.mensagens.some((m) => m.method === "Target.setAutoAttach"), 4000, "setAutoAttach");

  // S2: alvo novo aguardando debugger -> registro completo e depois libera.
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "S2",
    waitingForDebugger: true,
    targetInfo: { targetId: "P2", type: "page", url: URL_DUELO, title: "GeoGuessr" },
  });
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "S2"),
    4000,
    "liberacao S2",
  );
  const idxScriptS2 = fake.mensagens.findIndex(
    (m) => m.method === "Page.addScriptToEvaluateOnNewDocument" && m.sessionId === "S2",
  );
  const idxBindS2 = fake.mensagens.findIndex(
    (m) => m.method === "Runtime.addBinding" && m.params?.name === HOOK_BINDING && m.sessionId === "S2",
  );
  const idxPageS2 = fake.mensagens.findIndex((m) => m.method === "Page.enable" && m.sessionId === "S2");
  const idxRunS2 = fake.mensagens.findIndex(
    (m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "S2",
  );
  assert.ok(idxBindS2 > idxPageS2 && idxBindS2 >= 0);
  assert.ok(idxScriptS2 > idxBindS2);
  assert.ok(idxRunS2 > idxScriptS2, "runIfWaitingForDebugger enviado so depois do boot script");
  const logS2 = logs.find((l) => l.evento === "hooks-sessao" && l.sessao === "S2".slice(0, 8));
  assert.equal(logS2?.ok, true);
  assert.equal(logS2?.aguardando, true);
  assert.equal(logS2?.boot, true);

  // S3: Page.addScriptToEvaluateOnNewDocument trava; timeout de seguranca libera o alvo.
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "S3",
    waitingForDebugger: true,
    targetInfo: { targetId: "P3", type: "iframe", url: "https://www.geoguessr.com/iframe" },
  });
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "S3"),
    2000,
    "liberacao por timeout S3",
  );
  const idxRunS3 = fake.mensagens.findIndex(
    (m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "S3",
  );
  assert.ok(idxRunS3 >= 0);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host sinal")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

test("host CDP: frame WS via hook entrega pano+GameState ao Core e deduplica com Network CDP", async (t) => {
  const fixture = readFileSync("tests/fixtures/ws-duel-new-round.json", "utf8");
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = criarHandler(evals);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { once: true });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected");

  // Enviado (ida) pelos dois canais: nao vira pano nem eval.
  const envio = JSON.stringify({ code: "Guess", roundNumber: 2, lat: 1, lng: 2 });
  fake.enviarEvento("Runtime.bindingCalled", { name: HOOK_BINDING, payload: JSON.stringify({ v: 1, tipo: "ws", direcao: "enviado", dados: envio }), executionContextId: 1 }, "S1");
  fake.enviarEvento("Network.webSocketFrameSent", { response: { payloadData: envio } }, "S1");

  // Recebido duplicado: hook (binding) + CDP Network com o mesmo frame.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    { name: HOOK_BINDING, payload: JSON.stringify({ v: 1, tipo: "ws", direcao: "recebido", dados: fixture }), executionContextId: 1 },
    "S1",
  );
  fake.enviarEvento("Network.webSocketFrameReceived", { response: { payloadData: fixture } }, "S1");

  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host ws hook")), 6000)),
  ]);
  assert.equal(result.codigo, 0);
  assert.equal(result.panos, 1, "frame duplicado gera um unico pano");
  assert.equal(result.entregues, 1);
  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0]?.panoId, CANONICO);

  const evalEstado = evals.filter((e) => e.expressao.includes("entregarGameState("));
  assert.equal(evalEstado.length, 1, "GameState chega ao Core uma unica vez");
  assert.ok(evalEstado[0]!.expressao.includes("DuelNewRound"));
  assert.ok(evalEstado[0]!.expressao.includes("fixture-game-1"));
  const evalPano = evals.find((e) => e.expressao.includes("entregarPano(") && e.expressao.includes(CANONICO));
  assert.ok(evalPano !== undefined);
  assert.ok(evalPano.expressao.includes('"rodada":2'));
  assert.ok(evalPano.expressao.includes('"total":5'));
  assert.ok(evalPano.expressao.includes('"modo":"move"'));
});

test("host CDP: fallback Network CDP continua entregando GameState sem hooks (--no-hooks)", async (t) => {
  const fixture = readFileSync("tests/fixtures/ws-duel-new-round.json", "utf8");
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = criarHandler(evals);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { hooks: false, once: true });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected fallback");
  fake.enviarEvento("Network.webSocketFrameReceived", { response: { payloadData: fixture } }, "S1");

  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host fallback")), 6000)),
  ]);
  assert.equal(result.codigo, 0);
  assert.equal(result.panos, 1);
  assert.equal(result.entregues, 1);
  assert.equal(chamadas[0]?.panoId, CANONICO);
  assert.ok(evals.some((e) => e.expressao.includes("entregarGameState(") && e.expressao.includes("fixture-game-1")));
  assert.equal(fake.mensagens.some((m) => m.method === "Runtime.addBinding" && m.params?.name === HOOK_BINDING), false);
});

test("host CDP: evento api dos hooks entrega pano + GameState do fixture ao Core", async (t) => {
  const fixture = readFileSync("tests/fixtures/api-game-state.json", "utf8");
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = criarHandler(evals);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { once: true });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected api");
  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: JSON.stringify({
        v: 1,
        tipo: "api",
        origem: "fetch",
        url: "https://www.geoguessr.com/api/v3/games/fixture-game-2/state",
        dados: fixture,
        status: 200,
      }),
      executionContextId: 1,
    },
    "S1",
  );

  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host api")), 6000)),
  ]);
  assert.equal(result.codigo, 0);
  assert.equal(result.panos, 1);
  assert.equal(result.entregues, 1);
  assert.equal(chamadas[0]?.panoId, CANONICO2);
  const apiLog = logs.find((l) => l.evento === "hooks-api");
  assert.equal(apiLog?.origem, "fetch");
  assert.equal(apiLog?.panos, 1);
  assert.equal(apiLog?.estado, true);
  assert.equal(apiLog?.chars, fixture.length);
  assert.ok(evals.some((e) => e.expressao.includes("entregarGameState(") && e.expressao.includes("fixture-game-2")));
  const evalPano = evals.find((e) => e.expressao.includes("entregarPano(") && e.expressao.includes(CANONICO2));
  assert.ok(evalPano !== undefined);
  assert.ok(evalPano.expressao.includes('"rodada":3'));
  assert.ok(evalPano.expressao.includes('"total":5'));
});

test("host CDP: worker waitingForDebugger recebe binding+evaluate dos hooks antes de liberar; allowlist filtra", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = (msg) => {
    if (msg.method === "Target.getTargets") return { targetInfos: [] };
    return criarHandler(evals)(msg);
  };
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { sinal: controller.signal });
  await aguardar(() => fake.mensagens.some((m) => m.method === "Target.setAutoAttach"), 4000, "setAutoAttach");

  // Pagina nova: recebe Target.setAutoAttach na propria sessao antes de liberar.
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "S4",
    waitingForDebugger: true,
    targetInfo: { targetId: "P4", type: "page", url: URL_DUELO, title: "GeoGuessr" },
  });
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "S4"),
    4000,
    "liberacao S4",
  );
  const idxAutoS4 = fake.mensagens.findIndex((m) => m.method === "Target.setAutoAttach" && m.sessionId === "S4");
  const idxRunS4 = fake.mensagens.findIndex((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "S4");
  assert.ok(idxAutoS4 >= 0 && idxAutoS4 < idxRunS4, "auto-attach dos filhos antes de liberar");

  // Worker waitingForDebugger: binding + evaluate do bundle + liberacao, nessa ordem.
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "W1",
    waitingForDebugger: true,
    targetInfo: { targetId: "P5", type: "worker", url: "https://www.geoguessr.com/worker.js" },
  });
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "W1"),
    4000,
    "liberacao W1",
  );
  const idxBindW1 = fake.mensagens.findIndex(
    (m) => m.method === "Runtime.addBinding" && m.params?.name === HOOK_BINDING && m.sessionId === "W1",
  );
  const idxEvalW1 = fake.mensagens.findIndex(
    (m) =>
      m.method === "Runtime.evaluate" &&
      m.sessionId === "W1" &&
      typeof m.params?.expression === "string" &&
      (m.params.expression as string).includes("__GG_HOOKS_CONFIG__"),
  );
  const idxRunW1 = fake.mensagens.findIndex(
    (m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "W1",
  );
  assert.ok(idxBindW1 >= 0 && idxEvalW1 > idxBindW1 && idxRunW1 > idxEvalW1, "binding -> evaluate -> liberar");
  const logW1 = logs.find((l) => l.evento === "hooks-sessao" && l.sessao === "W1");
  assert.equal(logW1?.ok, true);
  assert.equal(logW1?.worker, true);
  assert.equal(logW1?.aguardando, true);

  // Worker blob da origem do jogo tambem recebe hooks.
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "W2",
    waitingForDebugger: true,
    targetInfo: { targetId: "P6", type: "worker", url: "blob:https://www.geoguessr.com/1234-uuid" },
  });
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "W2"),
    4000,
    "liberacao W2",
  );
  assert.ok(
    fake.mensagens.some(
      (m) =>
        m.method === "Runtime.evaluate" &&
        m.sessionId === "W2" &&
        typeof m.params?.expression === "string" &&
        (m.params.expression as string).includes("__GG_HOOKS_CONFIG__"),
    ),
  );

  // Worker de terceiro: sem hooks, mas liberado (sem travar no debugger).
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "W3",
    waitingForDebugger: true,
    targetInfo: { targetId: "P7", type: "worker", url: "https://evil.example/w.js" },
  });
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === "W3"),
    4000,
    "liberacao W3",
  );
  assert.equal(
    fake.mensagens.some(
      (m) => m.method === "Runtime.evaluate" && m.sessionId === "W3" && String(m.params?.expression ?? "").includes("__GG_HOOKS_CONFIG__"),
    ),
    false,
  );
  assert.equal(
    fake.mensagens.some((m) => m.method === "Runtime.addBinding" && m.sessionId === "W3" && m.params?.name === HOOK_BINDING),
    false,
  );

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host workers")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

test("host CDP: --no-hooks (hooks:false) nao injeta binding nem boot script", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = criarHandler(evals);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { hooks: false, sinal: controller.signal });

  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected sem hooks");
  const idxBindHook = fake.mensagens.findIndex(
    (m) => m.method === "Runtime.addBinding" && m.params?.name === HOOK_BINDING,
  );
  const idxScript = fake.mensagens.findIndex((m) => m.method === "Page.addScriptToEvaluateOnNewDocument");
  assert.equal(idxBindHook, -1);
  assert.equal(idxScript, -1);
  const configLog = logs.find((l) => l.evento === "hooks-config");
  assert.equal(configLog?.ativo, false);
  assert.equal(configLog?.motivo, "flag");
  const startLog = logs.find((l) => l.evento === "start");
  assert.equal(startLog?.hooks, false);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host no-hooks")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

test("host CDP: injecao:false mantem Core/auto-pin e liga/desliga hooks+Fetch em runtime pelo binding", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  const base = criarHandler(evals);
  fake.aoComando = (msg) => {
    if (msg.method === "Fetch.enable" || msg.method === "Fetch.disable") return {};
    if (msg.method === "Page.removeScriptToEvaluateOnNewDocument") return {};
    return base(msg);
  };
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const controller = new AbortController();
  t.after(() => controller.abort());
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { injecao: false, sinal: controller.signal });

  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected sem injecao");
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Runtime.addBinding" && m.params?.name === INJECAO_BINDING),
    4000,
    "binding de injecao",
  );

  const startLog = logs.find((l) => l.evento === "start");
  assert.equal(startLog?.injecao, false);
  assert.equal(startLog?.hooks, false);
  assert.equal((startLog?.hooksConfig as Record<string, unknown> | undefined)?.injecao, false);
  const cfgLog = logs.find((l) => l.evento === "hooks-config");
  assert.equal(cfgLog?.ativo, false);
  assert.equal(cfgLog?.motivo, "injecao-desligada");
  assert.equal(cfgLog?.injecao, false);

  // Sem hooks: nada de boot script, Fetch.enable ou binding de hooks.
  assert.equal(fake.mensagens.some((m) => m.method === "Page.addScriptToEvaluateOnNewDocument"), false);
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.enable"), false);
  assert.equal(
    fake.mensagens.some((m) => m.method === "Runtime.addBinding" && m.params?.name === HOOK_BINDING),
    false,
  );

  // Core isolado + hooks do mundo isolado (auto-pin/onboarding/ponte de injecao) seguem ativos.
  const cfgEval = evals.find((e) => e.expressao.includes("setConfig("));
  assert.ok(cfgEval !== undefined, "config do Core enviada");
  assert.ok(cfgEval?.expressao.includes('"injecao":false'));
  assert.ok(evals.some((e) => e.expressao.includes("__ggAutoPinsHost")));
  assert.ok(evals.some((e) => e.expressao.includes("__ggInjecaoHost")));
  assert.ok(evals.some((e) => e.expressao.includes("__ggOnboardingHost")));

  // Evento de hook com injecao desligada e ignorado.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: JSON.stringify({ v: 1, tipo: "pronto", versao: 1, origem: "host", config: {}, recursos: {} }),
    },
    "S1",
  );
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(logs.some((l) => l.evento === "hooks" && l.ok === true), false);

  // Core pede para ligar em runtime.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    { name: INJECAO_BINDING, payload: JSON.stringify({ ativo: true, ts: 1 }) },
    "S1",
  );
  await aguardar(
    () => logs.some((l) => l.evento === "injecao" && l.ativo === true),
    4000,
    "injecao runtime on",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.enable" && m.sessionId === "S1"),
    4000,
    "Fetch.enable runtime on",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Page.addScriptToEvaluateOnNewDocument" && m.sessionId === "S1"),
    4000,
    "boot script runtime on",
  );
  const onLog = logs.find((l) => l.evento === "injecao" && l.ativo === true);
  assert.equal(onLog?.origem, "core");
  assert.equal(onLog?.hooks, true);
  assert.equal(onLog?.fetch, true);
  // Apos religar, eventos de hook voltam a ser processados.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: JSON.stringify({ v: 1, tipo: "pronto", versao: 1, origem: "host", config: { ws: true }, recursos: { ws: true } }),
    },
    "S1",
  );
  await aguardar(() => logs.some((l) => l.evento === "hooks" && l.ok === true), 4000, "hooks on runtime");

  // Core pede para desligar: Fetch.disable + remove boot script pelo identifier.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    { name: INJECAO_BINDING, payload: JSON.stringify({ ativo: false, ts: 2 }) },
    "S1",
  );
  await aguardar(
    () => logs.some((l) => l.evento === "injecao" && l.ativo === false),
    4000,
    "injecao runtime off",
  );
  assert.ok(
    fake.mensagens.some(
      (m) =>
        m.method === "Page.removeScriptToEvaluateOnNewDocument" &&
        m.sessionId === "S1" &&
        m.params?.identifier === "script-S1",
    ),
    "boot script removido pelo identifier retornado",
  );
  assert.ok(fake.mensagens.some((m) => m.method === "Fetch.disable" && m.sessionId === "S1"), "Fetch.disable enviado");
  const offLog = logs.find((l) => l.evento === "injecao" && l.ativo === false);
  assert.equal(offLog?.origem, "core");
  assert.equal(offLog?.hooks, false);
  assert.equal(offLog?.fetch, false);
  // Valores repetidos nao geram novo log.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    { name: INJECAO_BINDING, payload: JSON.stringify({ ativo: false, ts: 3 }) },
    "S1",
  );
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(logs.filter((l) => l.evento === "injecao").length, 2);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host injecao runtime")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

const PANO_META = "AbCdEfGhIjKlMnOpQrStUv";
const URL_META_RPC = "https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata";
const URL_GTAG = "https://www.googletagmanager.com/gtag/js?id=G-FIXTURE";
const URL_TRACKER = "https://tracker.example/collect?e=1";
const URL_API_OK = "https://www.geoguessr.com/api/v3/games/ok/state";
const URL_API_DEST = "https://www.geoguessr.com/api/v3/games/y/state";
const FIXTURE_ROTA_B = readFileSync("tests/fixtures/fetch-rota-b.json", "utf8");

function handlerComFetch(
  evals: RegistroEval[],
  extras: { corpoRotaB?: boolean; semCorpo?: string[]; erroContinueResponse?: string[]; erroFailRequest?: string[] } = {},
) {
  const base = criarHandler(evals);
  return (msg: ComandoCdp): RespostaCdp => {
    const params = msg.params ?? {};
    const rid = typeof params.requestId === "string" ? params.requestId : "";
    if (msg.method === "Fetch.enable") return {};
    if (msg.method === "Fetch.getResponseBody") {
      if (extras.semCorpo?.includes(rid)) return SEM_RESPOSTA;
      if (extras.corpoRotaB === true && rid === "R_META") return { body: FIXTURE_ROTA_B, base64Encoded: false };
      return { body: "", base64Encoded: false };
    }
    if (msg.method === "Fetch.continueResponse") {
      if (extras.erroContinueResponse?.includes(rid)) throw new Error("falha continueResponse");
      return {};
    }
    if (msg.method === "Fetch.failRequest") {
      if (extras.erroFailRequest?.includes(rid)) throw new Error("falha failRequest");
      return {};
    }
    if (msg.method === "Fetch.continueRequest") return {};
    return base(msg);
  };
}

test("host CDP: Fetch.enable por sessao com padroes explicitos e metadata da rota B prefere ao Resolver (once)", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = handlerComFetch(evals, { corpoRotaB: true });
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const resolver: Resolver = {
    resolver: async (req: RequisicaoResolve): Promise<RespostaResolve> => {
      chamadas.push(req);
      return {
        v: 1,
        reqId: req.reqId,
        ok: true,
        panoId: req.panoId,
        lat: 1.5,
        lng: 2.5,
        pais: "AR",
        fonte: "keyless-rpc",
        latencia_ms: 33,
        cache: "miss",
        confianca: 0.9,
        status: "OK",
        ts: "2026-12-24T12:00:00.000Z",
      };
    },
  } as unknown as Resolver;
  const rodando = hostComFake(fake, logs, resolver, { once: true });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected fetch meta");

  const fetchEnable = fake.mensagens.find((m) => m.method === "Fetch.enable" && m.sessionId === "S1");
  assert.ok(fetchEnable !== undefined, "Fetch.enable enviado na sessao da pagina");
  const padroes = fetchEnable.params?.patterns;
  assert.ok(Array.isArray(padroes) && padroes.length > 0);
  for (const p of padroes as Array<{ urlPattern?: unknown; requestStage?: unknown }>) {
    assert.notEqual(p.urlPattern, "*");
    assert.notEqual(p.urlPattern, "*://*/*");
    assert.equal(p.requestStage, "Response");
  }
  assert.ok(
    (padroes as Array<{ urlPattern?: unknown }>).some((p) => String(p.urlPattern).includes("MapsJsInternalService/GetMetadata")),
  );

  fake.enviarEvento(
    "Fetch.requestPaused",
    {
      requestId: "R_META",
      request: { url: URL_META_RPC, method: "POST", postData: `[[[2,${JSON.stringify(PANO_META)}]]]` },
      resourceType: "XHR",
      responseStatusCode: 200,
    },
    "S1",
  );
  await aguardar(
    () => logs.some((l) => l.evento === "fetch-meta" && l.panoId === PANO_META),
    3000,
    "fetch-meta rota B",
  );
  assert.ok(fake.mensagens.some((m) => m.method === "Fetch.continueResponse" && m.params?.requestId === "R_META"));
  // O pano chega pelo hook depois da metadata ja estar no store: resolve sem Resolver.
  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: JSON.stringify({ v: 1, tipo: "pano", panoId: PANO_META, origem: "ws", rodada: 2, total: 5, modo: "move" }),
      executionContextId: 1,
    },
    "S1",
  );

  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host fetch meta")), 6000)),
  ]);
  assert.equal(result.codigo, 0);
  assert.equal(result.panos, 1);
  assert.equal(result.entregues, 1);
  assert.equal(chamadas.length, 0, "metadata interceptada evita chamada ao Resolver");

  const resolveLog = logs.find((l) => l.evento === "resolve" && l.panoId === PANO_META);
  assert.equal(resolveLog?.ok, true);
  assert.equal(resolveLog?.origem, "metadata");
  assert.equal(resolveLog?.origemMeta, "rpc");
  assert.equal(resolveLog?.lat, -23.55);
  assert.equal(resolveLog?.lng, -46.63);
  assert.equal(resolveLog?.pais, "BR");

  const fetchLog = logs.find((l) => l.evento === "fetch-cdp");
  assert.ok(fetchLog !== undefined);
  assert.equal(fetchLog?.rota, URL_META_RPC);
  assert.equal(fetchLog?.coordenadas, true);
  assert.equal(fetchLog?.pais, "BR");
  assert.equal(fetchLog?.metadata, true);
  const metaLog = logs.find((l) => l.evento === "fetch-meta");
  assert.equal(metaLog?.panoId, PANO_META);
  assert.equal(metaLog?.origem, "fetch-cdp");

  assert.ok(fake.mensagens.some((m) => m.method === "Fetch.getResponseBody" && m.params?.requestId === "R_META"));
  assert.ok(fake.mensagens.some((m) => m.method === "Fetch.continueResponse" && m.params?.requestId === "R_META"));
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "R_META"), false);
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.failRequest" && m.params?.requestId === "R_META"), false);

  const evalResp = evals.find((e) => e.expressao.includes("entregarResposta") && e.expressao.includes(PANO_META));
  assert.ok(evalResp !== undefined);
  assert.ok(evalResp.expressao.includes("-23.55"));
  assert.ok(evalResp.expressao.includes("-46.63"));
  assert.ok(evalResp.expressao.includes("BR"));
});

test("host CDP: Fetch.requestPaused sempre continua no timeout/erro (fail-safe, sem requisicao presa)", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = handlerComFetch(evals, { semCorpo: ["R2"], erroContinueResponse: ["R3"] });
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso([]), {
    fetchTimeoutMs: 200,
    sinal: controller.signal,
  });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected fail-safe");

  // R2: getResponseBody nao responde; o timeout interno do corpo libera a pausa.
  fake.enviarEvento(
    "Fetch.requestPaused",
    {
      requestId: "R2",
      request: { url: URL_API_OK },
      responseStatusCode: 200,
    },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.continueResponse" && m.params?.requestId === "R2"),
    3000,
    "continueResponse R2",
  );
  await new Promise((r) => setTimeout(r, 320));
  const continuacoesR2 = fake.mensagens.filter(
    (m) => m.method === "Fetch.continueResponse" && m.params?.requestId === "R2",
  );
  assert.equal(continuacoesR2.length, 1, "pausa finalizada uma unica vez; timer nao repete");
  assert.equal(logs.some((l) => l.evento === "fetch-cdp" && l.rota === URL_API_OK), false, "sem corpo nao processa metadata");

  // R3: continueResponse falha -> fallback continueRequest (nunca deixa preso).
  fake.enviarEvento(
    "Fetch.requestPaused",
    {
      requestId: "R3",
      request: { url: "https://www.geoguessr.com/api/v3/games/r3/state" },
      responseStatusCode: 200,
    },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "R3"),
    3000,
    "fallback continueRequest R3",
  );
  const idxR3Resp = fake.mensagens.findIndex(
    (m) => m.method === "Fetch.continueResponse" && m.params?.requestId === "R3",
  );
  const idxR3Req = fake.mensagens.findIndex(
    (m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "R3",
  );
  assert.ok(idxR3Resp >= 0 && idxR3Req > idxR3Resp, "tenta continueResponse e cai para continueRequest");

  // R4: pausa de erro de rede nao le body e continua a resposta.
  fake.enviarEvento(
    "Fetch.requestPaused",
    {
      requestId: "R4",
      request: { url: URL_API_OK },
      responseErrorReason: "Failed",
    },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.continueResponse" && m.params?.requestId === "R4"),
    3000,
    "continueResponse R4",
  );
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.getResponseBody" && m.params?.requestId === "R4"), false);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host fail-safe")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

test("host CDP: bloqueio de telemetria/URLs e reescrita de pesquisa no estagio Request", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = handlerComFetch(evals, { erroFailRequest: ["RQ_GTAG2"] });
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso([]), {
    fetchBlockTelemetry: true,
    fetchRewrite: true,
    fetchRewrites: { "https://www.geoguessr.com/api/v3/games/x/state": URL_API_DEST },
    fetchBlockUrls: ["https://tracker.example/collect*"],
    fetchTimeoutMs: 500,
    sinal: controller.signal,
  });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected bloqueio");

  const startLog = logs.find((l) => l.evento === "start");
  const fetchCdp = startLog?.fetchCdp as Record<string, unknown> | undefined;
  assert.equal(fetchCdp?.observar, true);
  assert.equal(fetchCdp?.bloquearTelemetria, true);
  assert.equal(fetchCdp?.bloquearScripts, false);
  assert.equal(fetchCdp?.reescrever, true);
  assert.equal(fetchCdp?.reescritas, 1);
  assert.equal(fetchCdp?.urlsBloqueadas, 1);
  assert.equal(fetchCdp?.timeoutMs, 500);
  assert.ok(typeof fetchCdp?.padroes === "number" && (fetchCdp.padroes as number) > 0);

  const fetchEnable = fake.mensagens.find((m) => m.method === "Fetch.enable" && m.sessionId === "S1");
  const padroes = (fetchEnable?.params?.patterns ?? []) as Array<{ urlPattern: string; requestStage: string }>;
  assert.ok(padroes.some((p) => p.requestStage === "Request" && p.urlPattern === "https://www.googletagmanager.com/gtag/js*"));
  assert.ok(padroes.some((p) => p.requestStage === "Request" && p.urlPattern === "https://tracker.example/collect*"));
  assert.ok(
    padroes.some(
      (p) => p.requestStage === "Request" && p.urlPattern === "https://www.geoguessr.com/api/v3/games/x/state",
    ),
  );
  assert.ok(padroes.some((p) => p.requestStage === "Response"));

  fake.enviarEvento(
    "Fetch.requestPaused",
    { requestId: "RQ_GTAG", request: { url: URL_GTAG }, resourceType: "Script" },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.failRequest" && m.params?.requestId === "RQ_GTAG"),
    3000,
    "failRequest gtag",
  );
  const failGtag = fake.mensagens.find((m) => m.method === "Fetch.failRequest" && m.params?.requestId === "RQ_GTAG");
  assert.equal(failGtag?.params?.errorReason, "BlockedByClient");
  await aguardar(
    () => logs.some((l) => l.evento === "fetch-bloqueado" && l.rota === "https://www.googletagmanager.com/gtag/js"),
    3000,
    "log bloqueio gtag",
  );

  // failRequest falha -> fallback continueRequest (nao trava a pagina).
  fake.enviarEvento(
    "Fetch.requestPaused",
    { requestId: "RQ_GTAG2", request: { url: URL_GTAG }, resourceType: "Script" },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "RQ_GTAG2"),
    3000,
    "fallback bloqueio",
  );

  fake.enviarEvento(
    "Fetch.requestPaused",
    { requestId: "RQ_TRACK", request: { url: URL_TRACKER }, resourceType: "XHR" },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.failRequest" && m.params?.requestId === "RQ_TRACK"),
    3000,
    "failRequest tracker",
  );
  await aguardar(
    () => logs.some((l) => l.evento === "fetch-bloqueado" && l.rota === "https://tracker.example/collect"),
    3000,
    "log bloqueio tracker",
  );

  const origem = "https://www.geoguessr.com/api/v3/games/x/state";
  fake.enviarEvento(
    "Fetch.requestPaused",
    { requestId: "RQ_REW", request: { url: origem }, resourceType: "XHR" },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "RQ_REW"),
    3000,
    "continueRequest reescrita",
  );
  const rew = fake.mensagens.find((m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "RQ_REW");
  assert.equal(rew?.params?.url, URL_API_DEST);
  await aguardar(() => logs.some((l) => l.evento === "fetch-reescrita"), 3000, "log reescrita");
  const rewLog = logs.find((l) => l.evento === "fetch-reescrita");
  assert.equal(rewLog?.origem, origem);
  assert.equal(rewLog?.destino, URL_API_DEST);
  assert.equal(rewLog?.ok, true);

  fake.enviarEvento(
    "Fetch.requestPaused",
    { requestId: "RQ_OK", request: { url: URL_API_OK }, resourceType: "XHR" },
    "S1",
  );
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "RQ_OK"),
    3000,
    "continueRequest normal",
  );
  const normal = fake.mensagens.find((m) => m.method === "Fetch.continueRequest" && m.params?.requestId === "RQ_OK");
  assert.equal(normal?.params?.url, undefined);
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.failRequest" && m.params?.requestId === "RQ_OK"), false);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host bloqueio")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

test("host CDP: Fetch.enable cobre pagina/iframe do jogo (nao worker pausado) e respeita allowlist e --no-fetch-intercept", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = handlerComFetch(evals);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso([]), { hooks: false, sinal: controller.signal });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected sessoes");
  assert.ok(
    fake.mensagens.some((m) => m.method === "Fetch.enable" && m.sessionId === "S1"),
    "Fetch.enable independe dos hooks de main world",
  );

  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "S2",
    waitingForDebugger: true,
    targetInfo: { targetId: "P2", type: "iframe", url: "https://www.geoguessr.com/iframe" },
  });
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "W1",
    waitingForDebugger: true,
    targetInfo: { targetId: "P3", type: "worker", url: "https://www.geoguessr.com/worker.js" },
  });
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "W3",
    waitingForDebugger: true,
    targetInfo: { targetId: "P4", type: "worker", url: "https://evil.example/w.js" },
  });
  fake.enviarEvento("Target.attachedToTarget", {
    sessionId: "S9",
    waitingForDebugger: true,
    targetInfo: { targetId: "P5", type: "page", url: "file:///C:/Program%20Files/GeoGuessr/app.asar/index.html" },
  });
  await aguardar(
    () =>
      ["S2", "W1", "W3", "S9"].every((sid) =>
        fake.mensagens.some((m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === sid),
      ),
    5000,
    "liberacao sessoes",
  );
  for (const sid of ["S1", "S2"]) {
    const idxEnable = fake.mensagens.findIndex((m) => m.method === "Fetch.enable" && m.sessionId === sid);
    const idxRun = sid === "S1" ? Number.POSITIVE_INFINITY : fake.mensagens.findIndex(
      (m) => m.method === "Runtime.runIfWaitingForDebugger" && m.sessionId === sid,
    );
    assert.ok(idxEnable >= 0 && idxEnable < idxRun, `Fetch.enable antes de liberar ${sid}`);
    const log = logs.find((l) => l.evento === "fetch-sessao" && l.sessao === sid);
    assert.equal(log?.ok, true);
  }
  // Worker pausado no start nao recebe Fetch.enable (crash do Electron 41);
  // os hooks de main world seguem instalados no worker via Runtime.evaluate.
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.enable" && m.sessionId === "W1"), false);
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.enable" && m.sessionId === "W3"), false);
  assert.equal(fake.mensagens.some((m) => m.method === "Fetch.enable" && m.sessionId === "S9"), false);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host sessoes")), 4000)),
  ]);
  assert.equal(result.codigo, 0);

  // --no-fetch-intercept desliga o Fetch.enable e ignora eventos Fetch.
  const fake2 = new FakeCdpServer();
  const evals2: RegistroEval[] = [];
  fake2.aoComando = handlerComFetch(evals2);
  await fake2.iniciar();
  t.after(() => fake2.fechar());
  const logs2: Array<Record<string, unknown>> = [];
  const controller2 = new AbortController();
  const rodando2 = hostComFake(fake2, logs2, resolverFalso([]), {
    fetchIntercept: false,
    sinal: controller2.signal,
  });
  await aguardar(() => logs2.some((l) => l.evento === "core-injected"), 6000, "core-injected no-fetch");
  assert.equal(fake2.mensagens.some((m) => m.method === "Fetch.enable"), false);
  const start2 = logs2.find((l) => l.evento === "start");
  const fetch2 = start2?.fetchCdp as Record<string, unknown> | undefined;
  assert.equal(fetch2?.observar, false);
  assert.equal(fetch2?.padroes, 0);
  fake2.enviarEvento(
    "Fetch.requestPaused",
    { requestId: "RX", request: { url: URL_API_OK }, responseStatusCode: 200 },
    "S1",
  );
  await new Promise((r) => setTimeout(r, 150));
  assert.equal(fake2.mensagens.some((m) => m.method === "Fetch.getResponseBody"), false);
  assert.equal(fake2.mensagens.some((m) => m.method === "Fetch.continueResponse"), false);
  assert.equal(fake2.mensagens.some((m) => m.method === "Fetch.continueRequest"), false);
  controller2.abort();
  const result2 = await Promise.race([
    rodando2,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host no-fetch")), 4000)),
  ]);
  assert.equal(result2.codigo, 0);
});

test("host CDP: metadata tardia apos erro do Resolver promove para ok e reentrega ao Core", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = handlerComFetch(evals, { corpoRotaB: true });
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const controller = new AbortController();
  const resolverErro: Resolver = {
    resolver: async (req: RequisicaoResolve): Promise<RespostaResolve> => ({
      v: 1,
      reqId: req.reqId,
      ok: false,
      erro: "UPSTREAM",
      latencia_ms: 2,
    }),
  } as unknown as Resolver;
  const rodando = hostComFake(fake, logs, resolverErro, { sinal: controller.signal });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected upgrade");

  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: JSON.stringify({ v: 1, tipo: "pano", panoId: PANO_META, origem: "ws", rodada: 2, total: 5, modo: "move" }),
      executionContextId: 1,
    },
    "S1",
  );
  await aguardar(
    () => logs.some((l) => l.evento === "resolve" && l.panoId === PANO_META && l.ok === false),
    4000,
    "resolve erro",
  );
  await aguardar(
    () => logs.some((l) => l.evento === "deliver" && l.panoId === PANO_META),
    4000,
    "deliver erro",
  );

  fake.enviarEvento(
    "Fetch.requestPaused",
    {
      requestId: "R_META",
      request: { url: URL_META_RPC, method: "POST", postData: `[[[2,${JSON.stringify(PANO_META)}]]]` },
      resourceType: "XHR",
      responseStatusCode: 200,
    },
    "S1",
  );
  await aguardar(
    () => logs.some((l) => l.evento === "pano-enriquecido" && l.panoId === PANO_META && l.entregueResposta === true),
    4000,
    "pano-enriquecido upgrade",
  );

  const resolveOk = logs.find((l) => l.evento === "resolve" && l.panoId === PANO_META && l.ok === true);
  assert.equal(resolveOk?.origem, "metadata");
  assert.equal(resolveOk?.motivo, "upgrade-apos-erro");
  assert.equal(resolveOk?.lat, -23.55);
  assert.equal(resolveOk?.lng, -46.63);
  assert.equal(resolveOk?.pais, "BR");
  const respostas = evals.filter((e) => e.expressao.includes("entregarResposta") && e.expressao.includes(PANO_META));
  assert.ok(respostas.length >= 2, "erro entregue e depois resposta ok reentregue");
  assert.ok(respostas.some((e) => e.expressao.includes("-23.55") && e.expressao.includes("BR")));

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host upgrade")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

const MAPS_FIXTURE = JSON.parse(readFileSync("tests/fixtures/maps-state.json", "utf8")) as {
  panorama: {
    panoId: string;
    heading: number;
    pitch: number;
    zoom: number;
    lat: number;
    lng: number;
    links: Array<{ heading: number; panoId?: string }>;
  };
  outroPano: string;
  map: { lat: number; lng: number; zoom: number };
  eventos: Array<Record<string, unknown>>;
};

function enviarHook(fake: FakeCdpServer, payload: unknown, sessionId = "S1"): void {
  fake.enviarEvento(
    "Runtime.bindingCalled",
    {
      name: HOOK_BINDING,
      payload: typeof payload === "string" ? payload : JSON.stringify(payload),
      executionContextId: 1,
    },
    sessionId,
  );
}

test("host CDP: eventos mapa dos hooks alimentam pano, dedupe e logs hooks-mapa", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  fake.aoComando = criarHandler(evals);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), { sinal: controller.signal });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected mapa");

  const pano1 = MAPS_FIXTURE.panorama.panoId;
  const pano2 = MAPS_FIXTURE.outroPano;
  const eventosInstalados = MAPS_FIXTURE.eventos.filter((e) => e.evento === "instalado");
  const eventoPano = MAPS_FIXTURE.eventos.find((e) => e.tipoMapa === "panorama" && e.evento === "pano")!;
  const eventoLinks = MAPS_FIXTURE.eventos.find((e) => e.tipoMapa === "panorama" && e.evento === "links")!;
  const eventoPosicao = MAPS_FIXTURE.eventos.find((e) => e.tipoMapa === "panorama" && e.evento === "posicao")!;
  const eventoPov = MAPS_FIXTURE.eventos.find((e) => e.tipoMapa === "panorama" && e.evento === "pov")!;
  const eventoCentro = MAPS_FIXTURE.eventos.find((e) => e.tipoMapa === "map" && e.evento === "centro")!;
  const eventoZoom = MAPS_FIXTURE.eventos.find((e) => e.tipoMapa === "map" && e.evento === "zoom")!;

  for (const ev of eventosInstalados) enviarHook(fake, ev);
  enviarHook(fake, eventoPano);
  await aguardar(
    () => logs.some((l) => l.evento === "resolve" && l.panoId === pano1) &&
      logs.some((l) => l.evento === "deliver" && l.panoId === pano1),
    4000,
    "resolve/deliver pano mapa",
  );
  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0]?.panoId, pano1);
  const evalPano1 = evals.find((e) => e.expressao.includes("entregarPano") && e.expressao.includes(pano1));
  assert.ok(evalPano1 !== undefined, "pano do hook mapa entregue ao Core");

  const logsMapa = () => logs.filter((l) => l.evento === "hooks-mapa");
  const logPano = logsMapa().find((l) => l.panoId === pano1);
  assert.ok(logPano !== undefined);
  assert.equal(logPano?.fonte, "maps");
  assert.equal(logPano?.tipoMapa, "panorama");
  assert.equal(logPano?.eventoMapa, "pano");
  assert.equal(logPano?.heading, MAPS_FIXTURE.panorama.heading);
  assert.equal(logPano?.pitch, MAPS_FIXTURE.panorama.pitch);
  assert.equal(logPano?.zoom, MAPS_FIXTURE.panorama.zoom);
  assert.equal(logPano?.links, null);

  // Dentro da janela de 500 ms, pov/posicao/links/centro/zoom sao processados mas nao geram log.
  const antesJanela = logsMapa().length;
  enviarHook(fake, eventoLinks);
  enviarHook(fake, eventoPosicao);
  enviarHook(fake, eventoPov);
  enviarHook(fake, eventoCentro);
  enviarHook(fake, eventoZoom);
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(logsMapa().length, antesJanela, "logs hooks-mapa limitados a 500 ms");

  // Depois da janela, links aparece com contagem normalizada; pov logo em seguida e limitado.
  await new Promise((r) => setTimeout(r, 520));
  enviarHook(fake, eventoLinks);
  await aguardar(() => logsMapa().some((l) => l.eventoMapa === "links"), 2000, "log links");
  const logLinks = logsMapa().find((l) => l.eventoMapa === "links");
  assert.equal(logLinks?.panoId, pano1);
  assert.equal(logLinks?.links, MAPS_FIXTURE.panorama.links.length);
  enviarHook(fake, eventoPov);
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(logsMapa().some((l) => l.eventoMapa === "pov"), false, "pov limitado");

  // Troca de pano forca o log e entrega o segundo pano mesmo dentro da janela.
  enviarHook(fake, { v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: pano2 });
  await aguardar(
    () => logs.some((l) => l.evento === "deliver" && l.panoId === pano2),
    4000,
    "deliver pano 2",
  );
  const logPano2 = logsMapa().find((l) => l.eventoMapa === "pano" && l.panoId === pano2);
  assert.ok(logPano2 !== undefined);
  assert.equal(logPano2?.heading, null);
  assert.equal(logPano2?.links, null);
  assert.equal(chamadas.length, 2);
  assert.equal(chamadas[1]?.panoId, pano2);

  // Duplicatas por mapa ou hook pano nao geram nova resolucao; lixo e ignorado.
  enviarHook(fake, { v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: pano1 });
  enviarHook(fake, { v: 1, tipo: "pano", panoId: pano2, origem: "ws" });
  enviarHook(fake, { v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: "curto" });
  enviarHook(fake, "{lixo");
  await new Promise((r) => setTimeout(r, 120));
  assert.equal(chamadas.length, 2, "dedupe por panoId entre mapa/pano/ws");
  assert.equal(logs.filter((l) => l.evento === "deliver").length, 2);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host mapa")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

function portaLocalLivre(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer();
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const end = srv.address();
      const porta = end !== null && typeof end === "object" ? end.port : 0;
      srv.close(() => resolve(porta));
    });
  });
}

interface EstadoMapsTeste {
  maps: "ok" | "ausente" | "invalido";
  pronto: boolean;
}

function handlerComMaps(evals: RegistroEval[], estado: EstadoMapsTeste) {
  const base = criarHandler(evals);
  return (msg: ComandoCdp): RespostaCdp => {
    if (msg.method !== "Runtime.evaluate") return base(msg);
    const expr = typeof msg.params?.expression === "string" ? msg.params.expression : "";
    if (!expr.includes("globalThis.__GG_MAPS__") &&
        !expr.includes("const armado = !!(cfg && cfg.auto && cfg.auto.pin === true)") &&
        !expr.includes("candidatosMini") &&
        !expr.includes("tReadyMs")) {
      return base(msg);
    }
    evals.push({ expressao: expr, sessao: msg.sessionId, contexto: msg.params?.contextId });
    const objeto = (value: unknown): RespostaCdp => ({ result: { type: "object", value } });
    if (expr.includes("globalThis.__GG_MAPS__")) {
      if (estado.maps === "ausente") return objeto(null);
      if (expr.includes("m.projetar(")) {
        if (estado.maps === "invalido") return objeto({ x: "ruim", y: 10, clampado: false, fonte: "x" });
        return objeto({ x: 1500.4, y: 700.6, clampado: false, fonte: "projection-container" });
      }
      if (expr.includes("m.geoDePixel(")) {
        if (estado.maps === "invalido") return objeto({ lat: "x", lng: 0 });
        return objeto({ lat: -23.55, lng: -46.63 });
      }
      return objeto(null);
    }
    if (expr.includes("const armado = !!(cfg && cfg.auto && cfg.auto.pin === true)")) {
      return objeto(
        estado.pronto
          ? { pronto: true, armado: true, motivo: "elegivel", modo: "move", atrasoMaxMs: 520 }
          : { pronto: false, armado: false, motivo: "teste", modo: null, atrasoMaxMs: null },
      );
    }
    if (expr.includes("candidatosMini")) {
      return objeto({
        ok: true,
        mini: { x: 1312, y: 603.203125, width: 576, height: 416 },
        candidatosMini: 1,
        guess: { presente: true, habilitado: true, rect: { x: 1312, y: 1031, width: 576, height: 33 }, qtd: 1 },
        autoPin: true,
        morto: false,
        viewport: { width: 1920, height: 1080 },
        href: PAGINA,
        agoraMs: Date.now(),
      });
    }
    return objeto({ entregue: true, tReadyMs: Date.now(), respostaOk: true });
  };
}

async function dormirCurto(ms: number): Promise<void> {
  if (ms > 40) return;
  await new Promise((r) => setTimeout(r, ms));
}

test("host CDP: --maps-direct projeta via __GG_MAPS__ no preparo AUTO e cai para DOM sem API", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  const estado: EstadoMapsTeste = { maps: "ok", pronto: true };
  fake.aoComando = handlerComMaps(evals, estado);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), {
    mapsDirect: true,
    selectorsPath: "data/selectors.json",
    sinal: controller.signal,
    sleep: dormirCurto,
  });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected maps-direct");
  const startLog = logs.find((l) => l.evento === "start");
  assert.equal((startLog?.hooksConfig as Record<string, unknown>)?.mapsDirect, true);
  assert.equal(logs.find((l) => l.evento === "hooks-config")?.mapsDirect, true);

  const pano1 = MAPS_FIXTURE.panorama.panoId;
  enviarHook(fake, { v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: pano1 });
  await aguardar(
    () => logs.some((l) => l.evento === "rodada-pronta" && l.panoId === pano1),
    6000,
    "rodada-pronta maps direto",
  );
  const mapaPronto1 = logs.find((l) => l.evento === "auto-mapa-pronto" && l.panoId === pano1);
  assert.equal(mapaPronto1?.fonte, "maps");
  assert.deepEqual(mapaPronto1?.pixel, { x: 1500, y: 701, clampado: false });
  assert.deepEqual(mapaPronto1?.cursor, { lat: -23.55, lng: -46.63 });
  assert.equal(mapaPronto1?.mousePre, true);
  const mapsLogs1 = logs.filter((l) => l.evento === "maps-direto");
  assert.equal(mapsLogs1.length, 1);
  assert.equal(mapsLogs1[0]?.ok, true);
  assert.equal(mapsLogs1[0]?.onde, "projecao");
  assert.equal(mapsLogs1[0]?.modo, "direto");
  assert.ok(
    evals.some(
      (e) => e.expressao.includes("m.projetar(") && e.expressao.includes("-23.55") && e.expressao.includes("-46.63"),
    ),
  );
  assert.ok(evals.some((e) => e.expressao.includes("m.geoDePixel(1500,701,")));
  assert.ok(
    fake.mensagens.some(
      (m) =>
        m.method === "Input.dispatchMouseEvent" &&
        m.params?.type === "mouseMoved" &&
        m.params?.x === 1500 &&
        m.params?.y === 701,
    ),
    "mouse pre-posicionado no pixel projetado",
  );
  assert.equal(logs.some((l) => l.evento === "rodada-pronta-falha"), false);
  assert.ok(logs.find((l) => l.evento === "rodada-pronta")?.tReadyMs !== undefined);

  // Sem API __GG_MAPS__: fallback silencioso para DOM/calibracao, log so na transicao.
  estado.maps = "ausente";
  const pano2 = MAPS_FIXTURE.outroPano;
  enviarHook(fake, { v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: pano2 });
  await aguardar(
    () => logs.some((l) => l.evento === "rodada-pronta" && l.panoId === pano2),
    6000,
    "rodada-pronta fallback",
  );
  const mapaPronto2 = logs.find((l) => l.evento === "auto-mapa-pronto" && l.panoId === pano2);
  assert.equal(mapaPronto2?.fonte, "dom");
  const pixel2 = mapaPronto2?.pixel as { x?: unknown; y?: unknown } | undefined;
  assert.equal(typeof pixel2?.x, "number");
  assert.equal(typeof pixel2?.y, "number");
  assert.ok(Number.isFinite(pixel2?.x) && Number.isFinite(pixel2?.y));
  const mapsLogs2 = logs.filter((l) => l.evento === "maps-direto");
  assert.equal(mapsLogs2.length, 2, "transicao ativo -> fallback logada uma vez");
  assert.equal(mapsLogs2[1]?.ok, false);
  assert.equal(mapsLogs2[1]?.onde, "projecao");
  assert.equal(mapsLogs2[1]?.motivo, "sem api");

  // Projecao invalida: continua em fallback sem repetir log nem falhar o preparo.
  estado.maps = "invalido";
  const pano3 = "TestPanoId000000000003";
  enviarHook(fake, { v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: pano3 });
  await aguardar(
    () => logs.some((l) => l.evento === "rodada-pronta" && l.panoId === pano3),
    6000,
    "rodada-pronta projecao invalida",
  );
  assert.equal(logs.find((l) => l.evento === "auto-mapa-pronto" && l.panoId === pano3)?.fonte, "dom");
  assert.equal(logs.filter((l) => l.evento === "maps-direto").length, 2, "sem spam de maps-direto no fallback");
  assert.equal(chamadas.length, 3);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host maps-direct")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

test("host CDP: mapsDirect desligado (default) nao avalia __GG_MAPS__ e mantem projecao DOM", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  const estado: EstadoMapsTeste = { maps: "ok", pronto: true };
  fake.aoComando = handlerComMaps(evals, estado);
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const controller = new AbortController();
  const rodando = hostComFake(fake, logs, resolverFalso(chamadas), {
    selectorsPath: "data/selectors.json",
    sinal: controller.signal,
    sleep: dormirCurto,
  });
  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected default");
  const startLog = logs.find((l) => l.evento === "start");
  assert.equal((startLog?.hooksConfig as Record<string, unknown>)?.mapsDirect, false);

  const pano1 = MAPS_FIXTURE.panorama.panoId;
  enviarHook(fake, { v: 1, tipo: "mapa", tipoMapa: "panorama", evento: "pano", panoId: pano1 });
  await aguardar(
    () => logs.some((l) => l.evento === "rodada-pronta" && l.panoId === pano1),
    6000,
    "rodada-pronta default",
  );
  const mapaPronto = logs.find((l) => l.evento === "auto-mapa-pronto" && l.panoId === pano1);
  assert.equal(mapaPronto?.fonte, "dom");
  assert.equal(logs.some((l) => l.evento === "maps-direto"), false);
  assert.equal(evals.some((e) => e.expressao.includes("globalThis.__GG_MAPS__")), false);
  assert.equal(chamadas.length, 1);

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host default")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});

test("host CDP: ponte ws-send usa allowlist observada, loga sanitizado e entrega evento HUD", async (t) => {
  const fake = new FakeCdpServer();
  const evals: RegistroEval[] = [];
  const base = criarHandler(evals);
  function objeto(value: unknown): RespostaCdp {
    return { result: { type: "object", value } };
  }
  fake.aoComando = (msg) => {
    if (msg.method === "Runtime.evaluate") {
      const expr = typeof msg.params?.expression === "string" ? msg.params.expression : "";
      if (expr.includes("__GG_HOOKS__") && expr.includes("enviarWs(")) {
        evals.push({ expressao: expr, sessao: msg.sessionId, contexto: msg.params?.contextId });
        return objeto({ ok: true, motivo: "enviado", enviados: 1, conexoes: 1, bytes: 180 });
      }
    }
    return base(msg);
  };
  await fake.iniciar();
  t.after(() => fake.fechar());

  const logs: Array<Record<string, unknown>> = [];
  const sourceId = "694dcd81ff30ac86252f544d";
  const roomId = "6b2c7cdbe1623555aa3042fd";
  const bridgePort = await portaLocalLivre();
  const controller = new AbortController();
  t.after(() => controller.abort());
  const rodando = hostComFake(fake, logs, resolverFalso([]), {
    sinal: controller.signal,
    bridgePort,
    playerId: sourceId,
  });
  await aguardar(
    () =>
      logs.some((l) => l.evento === "core-injected") &&
      logs.some((l) => l.evento === "bridge" && l.ok === true),
    6000,
    "core-injected + bridge",
  );
  const bridgeUrl = String(logs.find((l) => l.evento === "bridge")?.url ?? "");
  assert.ok(bridgeUrl.startsWith("http://127.0.0.1:"), `url da ponte: ${bridgeUrl}`);
  const acao = async (corpo: Record<string, unknown>) => {
    const r = await fetch(`${bridgeUrl}acao`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    return { status: r.status, corpo: (await r.json()) as Record<string, unknown> };
  };

  // Antes de observar nenhum ChatMessage nao ha sala/topico: recusa com HUD.
  const semSala = await acao({ acao: "ws-send", emote: "gg" });
  assert.equal(semSala.status, 200);
  assert.deepEqual(semSala.corpo.resultado, {
    ok: false,
    motivo: "sem-sala",
    emote: ":gg:",
    enviados: 0,
    conexoes: 0,
  });
  assert.equal(
    evals.some((e) => e.expressao.includes("entregarEventoHud") && e.expressao.includes("ws-send recusado (sem-sala)")),
    true,
    "evento HUD de recusa entregue ao Core",
  );

  // Emote recebido pelo binding registra topico/sala observados.
  const chatPayload = JSON.stringify({
    id: "aeAm6hEgxD",
    payloadType: "Emote",
    textPayload: ":gg:",
    recipientType: "Game",
    recipientId: null,
    sourceType: "User",
    sourceId: "aaaaaaaaaaaaaaaaaaaaaaaa",
    sentAt: "2026-12-24T02:01:27.676Z",
    roomId,
    context: "InGame",
  });
  enviarHook(fake, {
    v: 1,
    tipo: "ws",
    direcao: "recebido",
    dados: JSON.stringify({
      code: "ChatMessage",
      topic: `chat:InGame:EmotesOnly:${roomId}`,
      payload: chatPayload,
      accessToken: null,
      client: "Unknown",
      timestamp: "2026-12-24T02:01:27.676Z",
    }),
  });
  await new Promise((r) => setTimeout(r, 80));

  const enviado = await acao({ acao: "ws-send", emote: "gg" });
  assert.equal(enviado.status, 200);
  assert.deepEqual(enviado.corpo.resultado, {
    ok: true,
    motivo: "enviado",
    emote: ":gg:",
    enviados: 1,
    conexoes: 1,
    bytes: 180,
  });
  const evalEnvio = evals.find((e) => e.expressao.includes("__GG_HOOKS__") && e.expressao.includes("enviarWs("));
  assert.ok(evalEnvio !== undefined, "expressao de envio avaliada no main world");
  assert.ok(evalEnvio.expressao.includes("ChatMessage"), "frame ChatMessage montado");
  assert.ok(evalEnvio.expressao.includes(sourceId), "sourceId da allowlist (playerId)");
  assert.ok(evalEnvio.expressao.includes(roomId), "roomId observado");
  assert.ok(evalEnvio.expressao.includes("chat:InGame:EmotesOnly:"), "topico derivado do observado");
  assert.equal(evalEnvio.contexto, undefined, "envio avaliado no main world (sem contextId)");
  assert.ok(
    evals.some(
      (e) =>
        e.expressao.includes("entregarEventoHud") &&
        e.expressao.includes("Emote :gg: enviado via WS") &&
        e.expressao.includes('"tom":"ok"'),
    ),
    "evento HUD de sucesso entregue ao Core",
  );
  const logEnvio = logs.find((l) => l.evento === "ponte-ws-send" && l.ok === true);
  assert.ok(logEnvio !== undefined);
  assert.equal(logEnvio?.motivo, "enviado");
  assert.equal(logEnvio?.emote, ":gg:");
  assert.equal(logEnvio?.enviados, 1);
  assert.equal(logEnvio?.conexoes, 1);
  assert.equal(logEnvio?.bytes, 180);
  const logEnvioTxt = JSON.stringify(logEnvio);
  assert.ok(!logEnvioTxt.includes(roomId), "log sanitizado sem roomId");
  assert.ok(!logEnvioTxt.includes(sourceId), "log sanitizado sem sourceId");
  assert.ok(!logEnvioTxt.includes("chat:InGame"), "log sanitizado sem topico");
  assert.ok(
    logs.some((l) => l.evento === "ponte-acao" && l.acao === "ws-send" && l.ok === true),
    "ponte registrou a acao ws-send",
  );

  // Emote invalido recusa antes de avaliar no main world e entrega HUD de erro.
  const invalido = await acao({ acao: "ws-send", emote: "<script>" });
  assert.equal(invalido.status, 200);
  assert.deepEqual(invalido.corpo.resultado, {
    ok: false,
    motivo: "emote-invalido",
    emote: "?",
    enviados: 0,
    conexoes: 0,
  });
  assert.equal(
    evals.some(
      (e) =>
        e.expressao.includes("entregarEventoHud") &&
        e.expressao.includes("ws-send recusado (emote-invalido)") &&
        e.expressao.includes('"tom":"erro"'),
    ),
    true,
  );
  const logInvalido = logs.find((l) => l.evento === "ponte-ws-send" && l.motivo === "emote-invalido");
  assert.equal(logInvalido?.ok, false);
  assert.equal(logInvalido?.emote, "?");

  controller.abort();
  const result = await Promise.race([
    rodando,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout host ws-send")), 4000)),
  ]);
  assert.equal(result.codigo, 0);
});
