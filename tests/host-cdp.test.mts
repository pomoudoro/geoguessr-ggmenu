import assert from "node:assert/strict";
import { test } from "node:test";
import {
  construirFrameEmoteSintetico,
  decodificarValorPanoId,
  extrairEmoteChatWS,
  extrairEventoDueloWS,
  extrairMetaDaRodada,
  extrairPanoIdDeLocationHealth,
  extrairPanoIdDeUrl,
  extrairPanoIdsDeFrameWS,
  extrairPanoIdsDeTexto,
  jsonParaExpressao,
  mesclarMetaRodada,
  montarExpressaoConsumirAutoPins,
  montarExpressaoEntregarEventoHud,
  montarExpressaoEntregarIa,
  montarExpressaoEntregarOnde,
  montarExpressaoEntregarPano,
  montarExpressaoEntregarPistas,
  montarExpressaoEntregarResposta,
  montarExpressaoEnviarWsSintetico,
  montarExpressaoLerAutoPins,
  montarExpressaoLerTimerRodada,
  normalizarEmoteSintetico,
  normalizarPanoIdFlexivel,
  selecionarAlvos,
  validarFrameEmoteSintetico,
} from "../src/host/node-cdp/parse.js";
import {
  EMOJI_GG,
  EMOJI_JANELA_SEGURA_S,
  escolherSlotEmoji,
  normalizarConfigEmoji,
  normalizarEmote,
  planejarReacaoEmoji,
  podeEnviarEmojiAgora,
} from "../src/host/node-cdp/emoji.js";

const CANONICO = "8gzc_5BP-ACBDvCSGoGFkw";
const HEX44 = Buffer.from(CANONICO, "latin1").toString("hex").toUpperCase();

test("panoId: hex-44 decodifica para o canônico e canônico passa direto", () => {
  assert.equal(HEX44, "38677A635F3542502D41434244764353476F47466B77");
  assert.equal(decodificarValorPanoId(HEX44), CANONICO);
  assert.equal(decodificarValorPanoId(CANONICO), CANONICO);
  assert.equal(decodificarValorPanoId(`  ${CANONICO}  `), CANONICO);
  assert.equal(decodificarValorPanoId(""), null);
  assert.equal(decodificarValorPanoId(42), null);
  assert.equal(decodificarValorPanoId("https://www.geoguessr.com/steam"), null);
  assert.equal(normalizarPanoIdFlexivel({ panoId: HEX44 }), CANONICO);
  assert.equal(normalizarPanoIdFlexivel(HEX44), CANONICO);
  assert.equal(normalizarPanoIdFlexivel({}), null);
});

test("extrairPanoIdsDeFrameWS: duel.state.rounds[].panorama.panoId (hex-44)", () => {
  const frame = JSON.stringify({
    code: "DuelNewRound",
    duel: {
      state: {
        rounds: [
          { roundNumber: 1, panorama: { panoId: HEX44, lat: 37.8, lng: -122.4 } },
          { roundNumber: 2, panorama: { panoId: Buffer.from("KrdwoN2_7cY6VsTXz-415w", "latin1").toString("hex") } },
        ],
      },
    },
  });
  assert.deepEqual(extrairPanoIdsDeFrameWS(frame), [CANONICO, "KrdwoN2_7cY6VsTXz-415w"]);
});

test("extrairPanoIdsDeFrameWS: canônico em campo panoId, sem pano e lixo", () => {
  const frame = JSON.stringify({ health: { panoId: "G1Vojhf6DvRfdFY0vwIYng" } });
  assert.deepEqual(extrairPanoIdsDeFrameWS(frame), ["G1Vojhf6DvRfdFY0vwIYng"]);
  assert.deepEqual(extrairPanoIdsDeFrameWS(JSON.stringify({ code: "HeartBeat", t: 1 })), []);
  assert.deepEqual(extrairPanoIdsDeFrameWS("nao e json"), []);
  assert.deepEqual(extrairPanoIdsDeFrameWS(`lixo ${HEX44} mais lixo`), [CANONICO]);
  assert.deepEqual(extrairPanoIdsDeFrameWS(`${HEX44} ${HEX44}`), [CANONICO]);
});

test("extrairPanoIdDeLocationHealth: corpo JSON e fallback regex", () => {
  const corpo = JSON.stringify({ panoId: "2vFpf6I-NhsNNwSI2gUsKA", attempt: 1, loadTimeMs: 317, context: "duels" });
  assert.equal(extrairPanoIdDeLocationHealth(corpo), "2vFpf6I-NhsNNwSI2gUsKA");
  assert.equal(extrairPanoIdDeLocationHealth(JSON.stringify({ message: "OK" })), null);
  assert.equal(extrairPanoIdDeLocationHealth(""), null);
  assert.equal(extrairPanoIdDeLocationHealth('{"panoId":"2vFpf6I-NhsNNwSI2gUsKA",'), "2vFpf6I-NhsNNwSI2gUsKA");
  assert.equal(extrairPanoIdDeLocationHealth(JSON.stringify({ panoId: "invalido" })), null);
});

test("extrairMetaDaRodada: rodada, total, modo literal/forbidMoving, vazio", () => {
  const frame = JSON.stringify({
    duel: {
      state: {
        rounds: [
          { roundNumber: 1, panorama: { panoId: HEX44 } },
          { roundNumber: 2, panorama: { panoId: HEX44 } },
        ],
        options: { movementOptions: { forbidMoving: false } },
      },
    },
  });
  const meta = extrairMetaDaRodada(frame);
  assert.equal(meta.rodada, 1);
  assert.equal(meta.total, 2);
  assert.equal(meta.modo, "move");
  assert.deepEqual(extrairMetaDaRodada(""), {});
  assert.deepEqual(extrairMetaDaRodada("nao json"), {});
  assert.deepEqual(extrairMetaDaRodada(JSON.stringify({ code: "HeartBeat" })), {});
  const nomove = extrairMetaDaRodada(JSON.stringify({ roundNumber: 3, totalRounds: 5, mode: "nomove" }));
  assert.deepEqual(nomove, { rodada: 3, total: 5, modo: "nomove" });
  assert.deepEqual(extrairMetaDaRodada(JSON.stringify({ roundNumber: 2, gameMode: "rating" })), { rodada: 2 });
});

test("extrairEventoDueloWS: codigo do duelo e duracao do timer (payload aninhado/string)", () => {
  assert.deepEqual(extrairEventoDueloWS(""), { codigo: null, duracaoRodadaS: null });
  assert.deepEqual(extrairEventoDueloWS("nao json"), { codigo: null, duracaoRodadaS: null });
  assert.deepEqual(extrairEventoDueloWS(JSON.stringify({ code: "DuelNewRound", duel: { state: {} } })), {
    codigo: "DuelNewRound",
    duracaoRodadaS: null,
  });
  assert.deepEqual(extrairEventoDueloWS(JSON.stringify({ code: "DuelPlayerGuessed", duracaoRodadaS: 15 })), {
    codigo: "DuelPlayerGuessed",
    duracaoRodadaS: 15,
  });
  assert.deepEqual(
    extrairEventoDueloWS(
      JSON.stringify({
        code: "DuelPlayerGuessed",
        duel: { state: { options: { roundTime: 15 } } },
      }),
    ),
    { codigo: "DuelPlayerGuessed", duracaoRodadaS: 15 },
  );
  assert.deepEqual(
    extrairEventoDueloWS(
      JSON.stringify({
        code: "DuelPlayerGuessed",
        payload: JSON.stringify({ duel: { state: { options: { roundTime: 20 } } } }),
      }),
    ),
    { codigo: "DuelPlayerGuessed", duracaoRodadaS: 20 },
  );
  assert.deepEqual(extrairEventoDueloWS(JSON.stringify({ type: 1, payload: { codigo: "DuelStarted" } })), {
    codigo: "DuelStarted",
    duracaoRodadaS: null,
  });
  assert.deepEqual(extrairEventoDueloWS(JSON.stringify({ code: "DuelRoundTimedOut", roundTime: 0 })), {
    codigo: "DuelRoundTimedOut",
    duracaoRodadaS: null,
  });
  assert.deepEqual(extrairEventoDueloWS(JSON.stringify({ payload: { code: "DuelFinished" } })), {
    codigo: "DuelFinished",
    duracaoRodadaS: null,
  });
});

test("mesclarMetaRodada: preenche ausentes, first-wins e reporta mudou", () => {
  assert.deepEqual(mesclarMetaRodada({}, { rodada: 1, total: 5, modo: "move" }), {
    meta: { rodada: 1, total: 5, modo: "move" },
    mudou: true,
  });
  const cheio = { rodada: 1, total: 2, modo: "move" };
  const rCheio = mesclarMetaRodada(cheio, { rodada: 2, total: 1, modo: "nomove" });
  assert.deepEqual(rCheio, { meta: { rodada: 1, total: 2, modo: "move" }, mudou: false });
  assert.deepEqual(cheio, { rodada: 1, total: 2, modo: "move" }, "nao muta o atual");
  const parcial = mesclarMetaRodada({ rodada: 1, total: 2 }, { rodada: 9, total: 9, modo: "nomove" });
  assert.deepEqual(parcial, { meta: { rodada: 1, total: 2, modo: "nomove" }, mudou: true });
  assert.deepEqual(mesclarMetaRodada({ rodada: 1 }, { rodada: 2 }), { meta: { rodada: 1 }, mudou: false });
  assert.deepEqual(mesclarMetaRodada({}, {}), { meta: {}, mudou: false });
});

test("extrairMetaDaRodada: currentRoundNumber tem prioridade sobre rounds[].roundNumber", () => {
  const frame = JSON.stringify({
    code: "DuelNewRound",
    duel: {
      state: {
        rounds: [
          { roundNumber: 1, panorama: { panoId: HEX44 } },
          { roundNumber: 2, panorama: { panoId: "2vFpf6I-NhsNNwSI2gUsKA" } },
        ],
        currentRoundNumber: 2,
        options: { movementOptions: { forbidMoving: true } },
      },
    },
  });
  assert.deepEqual(extrairMetaDaRodada(frame), { rodada: 2, total: 2, modo: "nomove" });
  const semAtual = JSON.stringify({
    duel: {
      state: {
        rounds: [{ roundNumber: 1 }, { roundNumber: 2 }],
        options: { movementOptions: { forbidMoving: false } },
      },
    },
  });
  assert.deepEqual(extrairMetaDaRodada(semAtual), { rodada: 1, total: 2, modo: "move" });
});

test("DuelStarted real (2026-12-16): panoId hex-44 vira canonico e meta 1/1/move", () => {
  const frame = JSON.stringify({
    code: "DuelStarted",
    gameId: "6b234e29ea6fb258ff330072",
    duel: {
      state: {
        teams: [{ name: "blue", health: 6000, roundResults: [] }],
        rounds: [
          {
            roundNumber: 1,
            panorama: {
              panoId: "327646706636492D4E68734E4E775349326755734B41",
              lat: 37.826655,
              lng: -122.42289,
              heading: 162,
            },
            isHealingRound: false,
          },
        ],
        currentRoundNumber: 1,
        status: "Created",
        options: {
          maxNumberOfRounds: 0,
          healingRounds: [5],
          movementOptions: { forbidMoving: false, forbidZooming: false },
          competitiveGameMode: "StandardDuels",
        },
      },
    },
  });
  assert.deepEqual(extrairPanoIdsDeFrameWS(frame), ["2vFpf6I-NhsNNwSI2gUsKA"]);
  assert.deepEqual(extrairMetaDaRodada(frame), { rodada: 1, total: 1, modo: "move" });
});

test("montarExpressaoEntregarResposta: payload do host leva pais ISO e null", () => {
  const payload = {
    panoId: CANONICO,
    ok: true,
    lat: -2.45086,
    lng: 29.09101,
    pais: "FR",
    fonte: "keyless-rpc",
    confianca: 0.9,
    latencia_ms: 10,
    cache: "miss",
    status: "OK",
    ts: "2026-12-17T04:00:00Z",
  };
  const expr = montarExpressaoEntregarResposta(payload);
  assert.match(expr, /entregarResposta\(/);
  assert.ok(expr.includes('"pais":"FR"'));
  const semPais = montarExpressaoEntregarResposta({ ...payload, pais: null });
  assert.ok(semPais.includes('"pais":null'));
});

test("selecionarAlvos: host app.asar, iframe geoguessr preferindo type iframe, vazio", () => {
  const alvos = selecionarAlvos([
    { targetId: "p1", type: "page", url: "file:///C:/Program%20Files/GeoGuessr/resources/app.asar/index.html" },
    { targetId: "g1", type: "page", url: "https://www.geoguessr.com/steam/home" },
    { targetId: "g2", type: "iframe", url: "https://www.geoguessr.com/steam/quickplay/duels" },
  ]);
  assert.equal(alvos.host?.targetId, "p1");
  assert.equal(alvos.iframe?.targetId, "g2");
  assert.deepEqual(selecionarAlvos([]), {});
  const soPagina = selecionarAlvos([{ targetId: "g1", type: "page", url: "https://www.geoguessr.com/steam/home" }]);
  assert.equal(soPagina.iframe?.targetId, "g1");
  assert.equal(soPagina.host, undefined);
  const somenteHost = selecionarAlvos([
    { targetId: "p1", type: "page", url: "file:///x/app.asar/index.html" },
    { targetId: "w1", type: "worker", url: "https://example.com" },
  ]);
  assert.equal(somenteHost.host?.targetId, "p1");
  assert.equal(somenteHost.iframe, undefined);
});

test("expressões: jsonParaExpressao escapa < e U+2028/U+2029", () => {
  const perigoso = { texto: "</script>\u2028\u2029", n: 1 };
  const json = jsonParaExpressao(perigoso);
  assert.ok(!json.includes("<"), "sem < cru");
  assert.ok(!json.includes("\u2028"), "sem U+2028 cru");
  assert.ok(!json.includes("\u2029"), "sem U+2029 cru");
  assert.deepEqual(JSON.parse(json), perigoso);
  assert.equal(jsonParaExpressao(undefined), "null");
});

test("expressões de entrega e fila AUTO", () => {
  const expr = montarExpressaoEntregarPano({ panoId: CANONICO, modo: "move" });
  assert.match(expr, /__GG_CORE__/);
  assert.match(expr, /entregarPano\(/);
  assert.ok(expr.includes(JSON.stringify(CANONICO)));
  const resp = montarExpressaoEntregarResposta({ ok: true, lat: -2.45, lng: 29.09 });
  assert.match(resp, /entregarResposta\(/);
  const onde = montarExpressaoEntregarOnde({ panoId: CANONICO, texto: "2QXQ+7R2 Rio de Janeiro, RJ" });
  assert.match(onde, /__GG_CORE__/);
  assert.match(onde, /entregarOnde\(/);
  assert.ok(onde.includes(JSON.stringify(CANONICO)));
  assert.ok(onde.includes("2QXQ+7R2 Rio de Janeiro, RJ"));
  const ondeEscapado = montarExpressaoEntregarOnde({ panoId: CANONICO, texto: "</script>\u2028" });
  assert.ok(!ondeEscapado.includes("<"), "sem < cru na expressao do onde");
  const pistas = montarExpressaoEntregarPistas({ panoId: CANONICO, texto: "Rua das Flores 123", fonte: "ocr" });
  assert.match(pistas, /__GG_CORE__/);
  assert.match(pistas, /entregarPistas\(/);
  assert.ok(pistas.includes(JSON.stringify(CANONICO)));
  assert.ok(pistas.includes("Rua das Flores 123"));
  assert.ok(!montarExpressaoEntregarPistas({ texto: "</script>" }).includes("<"), "sem < cru em pistas");
  const ia = montarExpressaoEntregarIa({
    panoId: CANONICO,
    ok: true,
    candidatos: [{ lat: 48.85, lng: 2.35, prob: 0.5, pais: "FR" }],
  });
  assert.match(ia, /__GG_CORE__/);
  assert.match(ia, /entregarIa\(/);
  assert.ok(ia.includes(JSON.stringify(CANONICO)));
  assert.ok(ia.includes('"pais":"FR"'));
  // Executa as expressoes num core simulado minimo.
  const janela: Record<string, unknown> = {
    __GG_CORE__: {
      entregarPistas: (v: unknown) => ({ ecoPistas: v }),
      entregarIa: (v: unknown) => ({ ecoIa: v }),
    },
  };
  const resPistas = new Function("window", `return ${montarExpressaoEntregarPistas({ panoId: "p1", texto: "abc" })}`)(
    janela,
  ) as { ecoPistas?: unknown };
  assert.deepEqual(resPistas.ecoPistas, { panoId: "p1", texto: "abc" });
  const resIa = new Function("window", `return ${montarExpressaoEntregarIa({ panoId: "p1", ok: false })}`)(
    janela,
  ) as { ecoIa?: unknown };
  assert.deepEqual(resIa.ecoIa, { panoId: "p1", ok: false });
  const semCore = new Function("window", `return ${montarExpressaoEntregarPistas({})}`)({});
  assert.equal(semCore, null);
  assert.match(montarExpressaoLerAutoPins(), /__ggAutoPinsHost/);
  const consumir = montarExpressaoConsumirAutoPins();
  assert.match(consumir, /__ggAutoPinsHost/);
  assert.match(consumir, /consumirAutoPins/);
});

import { parseArgsHost, USO_HOST } from "../src/host/node-cdp/cli.js";
import {
  AUTO_PIN_BINDING,
  INJECAO_BINDING,
  ONBOARDING_BINDING,
  montarExpressaoAplicarConfigAuto,
  montarExpressaoEntregarOnboarding,
  montarExpressaoEntregarPalpite,
  montarExpressaoEntregarRespostaArmada,
  montarExpressaoInstalarAutoPin,
  montarExpressaoInstalarInjecao,
  montarExpressaoInstalarOnboarding,
  montarExpressaoProntidaoAuto,
} from "../src/host/node-cdp/parse.js";

test("expressoes AUTO: instalar com binding, palpite, config explicita e prontidao", () => {
  const instalar = montarExpressaoInstalarAutoPin();
  assert.match(instalar, /__ggAutoPinsHost/);
  assert.match(instalar, /__ggAutoPin\b/);
  assert.ok(instalar.includes(`globalThis[${JSON.stringify(AUTO_PIN_BINDING)}]`));
  assert.match(instalar, /avisar\(JSON\.stringify\(q\)\)/);
  assert.ok(instalar.includes(AUTO_PIN_BINDING), "binding default citado");
  assert.ok(montarExpressaoInstalarAutoPin("__customBind").includes("__customBind"));
  assert.ok(!montarExpressaoInstalarAutoPin("a b;c").includes("a b;c"), "nome de binding e sanitizado");

  const palpite = montarExpressaoEntregarPalpite({ lat: -17.389, lng: -66.155, auto: true }, "panoX");
  assert.match(palpite, /entregarPalpite\(/);
  assert.match(palpite, /est\.pano\.panoId !== "panoX"/);
  assert.ok(palpite.includes('"auto":true'));
  const semPano = montarExpressaoEntregarPalpite({ lat: 1, lng: 2, auto: true });
  assert.ok(!semPano.includes("est.pano"), "sem guarda de pano quando panoId nulo");
  const palpitePerigoso = montarExpressaoEntregarPalpite({ lat: 1, lng: 2, auto: true, x: "</script>\u2028" });
  assert.ok(!palpitePerigoso.includes("<"), "sem < cru");

  const cfg = montarExpressaoAplicarConfigAuto({ pin: true, submit: false, only_move: true, delay: 400, jitter: 120 });
  assert.match(cfg, /setConfig\(\{ auto: /);
  assert.match(cfg, /"pin":true/);
  assert.match(cfg, /"submit":false/);
  assert.match(cfg, /core\.config\(\)/);

  const pronto = montarExpressaoProntidaoAuto("panoY", true);
  assert.match(pronto, /cfg\.auto\.pin === true/);
  assert.match(pronto, /only_move/);
  assert.ok(pronto.includes('"panoY"'));
  assert.match(montarExpressaoProntidaoAuto("panoZ", false), /false !== true/);

  // Executa as expressoes de instalar + palpite + config num sandbox minimo.
  const glob: Record<string, any> = {};
  new Function("globalThis", instalar)(glob);
  assert.equal(typeof glob.__ggAutoPin, "function");
  const avisos: string[] = [];
  glob[AUTO_PIN_BINDING] = (payload: string) => {
    avisos.push(payload);
  };
  glob.__ggAutoPin({ lat: 1, lng: 2, submit: false, panoId: "p" });
  assert.equal(avisos.length, 1, "binding chamado pelo hook");
  const payload = JSON.parse(avisos[0] ?? "") as Record<string, unknown>;
  assert.equal(payload.lat, 1);
  assert.equal(payload.lng, 2);
  assert.equal(payload.submit, false);
  assert.equal(payload.panoId, "p");
  assert.ok(typeof payload.disparadoMs === "number" && Number.isFinite(payload.disparadoMs), "disparadoMs no payload");
  assert.equal(glob.__ggAutoPinsHost.length, 0, "com binding nao enfileira (evita duplicar)");
  delete glob[AUTO_PIN_BINDING];
  glob.__ggAutoPin({ lat: 3, lng: 4, submit: false, panoId: "q" });
  assert.equal(glob.__ggAutoPinsHost.length, 1, "sem binding cai na fila local");
  assert.equal(glob.__ggAutoPinsHost[0].panoId, "q");

  const entregues: unknown[] = [];
  const janela: Record<string, any> = {
    __GG_CORE__: {
      estado: () => ({ pano: { panoId: "panoY" } }),
      entregarPalpite: (p: unknown) => {
        entregues.push(p);
        return { ok: true };
      },
      entregarResposta: () => ({ pano: { panoId: "panoY" }, resposta: { ok: true } }),
      setConfig: () => ({ auto: { pin: true } }),
      config: () => ({ auto: { pin: true } }),
    },
  };
  new Function("window", montarExpressaoEntregarPalpite({ lat: 5, lng: 6, auto: true }, "panoY"))(janela);
  assert.equal(entregues.length, 1);
  new Function("window", montarExpressaoEntregarPalpite({ lat: 5, lng: 6, auto: true }, "outroPano"))(janela);
  assert.equal(entregues.length, 1, "pano divergente nao entrega");
  const aplicado = new Function("window", `return ${montarExpressaoAplicarConfigAuto({ pin: true, submit: false, only_move: true, delay: 400, jitter: 120 })}`)(janela);
  assert.deepEqual(aplicado, { auto: { pin: true } });

  const armada = montarExpressaoEntregarRespostaArmada({ ok: true, lat: -2.45, lng: 29.09 });
  assert.match(armada, /entregarResposta\(/);
  assert.match(armada, /tReadyMs/);
  const antes = Date.now();
  const r = new Function("window", `return ${armada}`)(janela);
  const depois = Date.now();
  assert.equal(r.entregue, true);
  assert.equal(r.respostaOk, true);
  assert.ok(r.tReadyMs >= antes && r.tReadyMs <= depois, "tReadyMs no relogio da pagina");
  const semCore = new Function("window", `return ${armada}`)({});
  assert.deepEqual(semCore, { entregue: false, tReadyMs: null, respostaOk: false });
  assert.ok(!armada.includes("<"), "sem < cru");
});

test("expressoes de onboarding: hook com binding, pedido de update e entrega do estado", () => {
  const instalar = montarExpressaoInstalarOnboarding();
  assert.ok(instalar.includes(ONBOARDING_BINDING), "binding default citado");
  assert.match(instalar, /__ggOnboardingHost/);
  const glob: Record<string, any> = {};
  new Function("globalThis", instalar)(glob);
  assert.equal(typeof glob.__ggOnboardingHost, "function");
  assert.equal(glob.__ggOnboardingHost("update"), false, "sem binding devolve false");
  assert.equal(glob.__ggOnboardingHost("outra"), false, "acao desconhecida nao avisa");
  const avisos: string[] = [];
  glob[ONBOARDING_BINDING] = (payload: string) => {
    avisos.push(payload);
  };
  assert.equal(glob.__ggOnboardingHost("update"), true);
  assert.equal(avisos.length, 1);
  const payload = JSON.parse(avisos[0] ?? "") as Record<string, unknown>;
  assert.equal(payload.acao, "update");
  assert.ok(typeof payload.ts === "number" && Number.isFinite(payload.ts));
  assert.equal(glob.__ggOnboardingHost("extensao"), true);
  assert.equal((JSON.parse(avisos[1] ?? "") as Record<string, unknown>).acao, "extensao");
  assert.ok(montarExpressaoInstalarOnboarding("__customBind").includes("__customBind"));
  assert.ok(!montarExpressaoInstalarOnboarding("a b;c").includes("a b;c"), "nome de binding e sanitizado");

  const entregues: unknown[] = [];
  const janela = {
    __GG_CORE__: {
      entregarOnboarding: (e: unknown) => {
        entregues.push(e);
        return true;
      },
    },
  };
  const expr = montarExpressaoEntregarOnboarding({ detectado: true, atualizacao: "1.3.0", statusUpdate: null });
  assert.match(expr, /entregarOnboarding\(/);
  new Function("window", expr)(janela);
  assert.equal(entregues.length, 1);
  assert.deepEqual(entregues[0], { detectado: true, atualizacao: "1.3.0", statusUpdate: null });
  assert.equal(new Function("window", `return ${expr}`)({}), null, "sem core devolve null");
  assert.ok(!montarExpressaoEntregarOnboarding({ atualizacao: "</script>\u2028" }).includes("<"), "sem < cru");
});

test("expressao de injecao opcional: hook com binding valida booleano e avisa o host", () => {
  const instalar = montarExpressaoInstalarInjecao();
  assert.ok(instalar.includes(INJECAO_BINDING), "binding default citado");
  assert.match(instalar, /__ggInjecaoHost/);
  const glob: Record<string, any> = {};
  new Function("globalThis", instalar)(glob);
  assert.equal(typeof glob.__ggInjecaoHost, "function");
  assert.equal(glob.__ggInjecaoHost(false), false, "sem binding devolve false");
  assert.equal(glob.__ggInjecaoHost("sim"), false, "tipo invalido nao avisa");
  const avisos: string[] = [];
  glob[INJECAO_BINDING] = (payload: string) => {
    avisos.push(payload);
  };
  assert.equal(glob.__ggInjecaoHost(false), true);
  assert.equal(glob.__ggInjecaoHost(true), true);
  assert.equal(avisos.length, 2);
  const p0 = JSON.parse(avisos[0] ?? "") as Record<string, unknown>;
  const p1 = JSON.parse(avisos[1] ?? "") as Record<string, unknown>;
  assert.equal(p0.ativo, false);
  assert.equal(p1.ativo, true);
  assert.ok(typeof p0.ts === "number" && Number.isFinite(p0.ts));
  assert.ok(montarExpressaoInstalarInjecao("__customBind").includes("__customBind"));
  assert.ok(!montarExpressaoInstalarInjecao("a b;c").includes("a b;c"), "nome de binding e sanitizado");

  const cfg = montarExpressaoAplicarConfigAuto(
    { pin: false, submit: false, only_move: true, delay: 400, jitter: 120 },
    undefined,
    undefined,
    undefined,
    { streamer: false, lang: "pt", injecao: false, card: false },
  );
  assert.match(cfg, /cfg: \{"streamer":false,"lang":"pt","injecao":false,"card":false\}/);
});

test("parseArgsHost: --lang aceita os 5 idiomas", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) assert.equal(padrao.args.lang, "pt");
  for (const lang of ["pt", "en", "es", "fr", "de"]) {
    const r = parseArgsHost(["--lang", lang]);
    assert.equal(r.ok, true, `aceita --lang ${lang}`);
    if (r.ok) assert.equal(r.args.lang, lang);
  }
  for (const argv of [["--lang", "it"], ["--lang"], ["--lang", "PT"], ["--lang", "pt "]]) {
    assert.equal(parseArgsHost(argv).ok, false, `rejeita ${argv.join(" ")}`);
  }
  assert.ok(USO_HOST.includes("--lang"));
});

test("parseArgsHost: flags S3 do humanizer (range e sessao)", () => {
  const r = parseArgsHost([
    "--human", "--human-range", "custom", "--human-range-min", "1200", "--human-range-max", "2600",
    "--human-janela-inicio", "9", "--human-janela-fim", "23", "--human-fadiga-apos", "4",
    "--human-max-derrotas", "5", "--human-pausa-min", "10", "--human-pausa-max", "30",
    "--human-pausa-longa-min", "120", "--human-pausa-longa-max", "240", "--human-pausa-longa-apos", "7",
    "--human-max-daily", "12", "--no-human-offset", "--no-human-mouse", "--no-human-actions",
  ]);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.args.humanRange, "custom");
    assert.equal(r.args.humanRangeMin, 1200);
    assert.equal(r.args.humanRangeMax, 2600);
    assert.equal(r.args.humanJanelaInicio, 9);
    assert.equal(r.args.humanJanelaFim, 23);
    assert.equal(r.args.humanFadigaApos, 4);
    assert.equal(r.args.humanMaxDerrotas, 5);
    assert.equal(r.args.humanPausaMin, 10);
    assert.equal(r.args.humanPausaMax, 30);
    assert.equal(r.args.humanPausaLongaMin, 120);
    assert.equal(r.args.humanPausaLongaMax, 240);
    assert.equal(r.args.humanPausaLongaApos, 7);
    assert.equal(r.args.humanMaxDaily, 12);
    assert.equal(r.args.humanOffset, false);
    assert.equal(r.args.humanMouse, false);
    assert.equal(r.args.humanActions, false);
  }
  assert.equal(parseArgsHost(["--human-range", "x"]).ok, false);
  assert.equal(parseArgsHost(["--human-range-min", "6000"]).ok, false);
  assert.equal(parseArgsHost(["--human-janela-fim", "25"]).ok, false);
  assert.ok(USO_HOST.includes("--human-range"));
  assert.ok(USO_HOST.includes("--human-janela-inicio"));
});

test("parseArgsHost: defaults, flags, ajuda e erros", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) {
    assert.equal(padrao.args.porta, 9222);
    assert.equal(padrao.args.corePath, "dist/core/core.js");
    assert.equal(padrao.args.cacheDir, "data/cache");
    assert.equal(padrao.args.logDir, "data/logs");
    assert.equal(padrao.args.selectorsPath, null);
    assert.equal(padrao.args.durationMs, 0);
    assert.equal(padrao.args.connectTimeoutMs, 15000);
    assert.equal(padrao.args.once, false);
    assert.equal(padrao.args.onde, true);
    assert.equal(padrao.args.mapsPort, 0);
    assert.equal(padrao.args.ondeTimeoutMs, 8000);
    assert.match(padrao.args.chromePath, /chrome\.exe$/i);
    assert.equal(padrao.args.help, false);
  }
  const cheio = parseArgsHost([
    "--port", "9333", "--core", "x/core.js", "--cache-dir", "c", "--log-dir", "l",
    "--selectors", "s.json", "--duration-ms", "5000", "--connect-timeout-ms", "2000", "--once",
  ]);
  assert.equal(cheio.ok, true);
  if (cheio.ok) {
    assert.equal(cheio.args.porta, 9333);
    assert.equal(cheio.args.corePath, "x/core.js");
    assert.equal(cheio.args.cacheDir, "c");
    assert.equal(cheio.args.logDir, "l");
    assert.equal(cheio.args.selectorsPath, "s.json");
    assert.equal(cheio.args.durationMs, 5000);
    assert.equal(cheio.args.connectTimeoutMs, 2000);
    assert.equal(cheio.args.once, true);
  }
  const ajuda = parseArgsHost(["--help"]);
  assert.equal(ajuda.ok, true);
  if (ajuda.ok) assert.equal(ajuda.args.help, true);
  assert.ok(USO_HOST.includes("--once"));

  // Flags da Etapa 4 (OCR embutido e IA local GeoCLIP)
  const extrasPadrao = parseArgsHost([]);
  assert.equal(extrasPadrao.ok, true);
  if (extrasPadrao.ok) {
    assert.equal(extrasPadrao.args.ocr, false);
    assert.equal(extrasPadrao.args.ia, false);
    assert.equal(extrasPadrao.args.ocrTimeoutMs, 20_000);
    assert.equal(extrasPadrao.args.iaTimeoutMs, 120_000);
    assert.equal(extrasPadrao.args.geoclipDir, null);
  }
  const extrasOn = parseArgsHost([
    "--ocr", "--ocr-timeout-ms", "15000",
    "--ia", "--ia-timeout-ms", "90000",
    "--geoclip-dir", "D:/models/geoclip",
  ]);
  assert.equal(extrasOn.ok, true);
  if (extrasOn.ok) {
    assert.equal(extrasOn.args.ocr, true);
    assert.equal(extrasOn.args.ocrTimeoutMs, 15000);
    assert.equal(extrasOn.args.ia, true);
    assert.equal(extrasOn.args.iaTimeoutMs, 90000);
    assert.equal(extrasOn.args.geoclipDir, "D:/models/geoclip");
  }
  const extrasOff = parseArgsHost(["--ocr", "--no-ocr", "--ia", "--no-ia"]);
  assert.equal(extrasOff.ok, true);
  if (extrasOff.ok) {
    assert.equal(extrasOff.args.ocr, false);
    assert.equal(extrasOff.args.ia, false);
  }
  for (const argv of [
    ["--ocr-timeout-ms", "100"],
    ["--ocr-timeout-ms", "abc"],
    ["--ocr-timeout-ms"],
    ["--ia-timeout-ms", "500"],
    ["--ia-timeout-ms", "400000"],
    ["--geoclip-dir", ""],
    ["--geoclip-dir"],
  ]) {
    assert.equal(parseArgsHost(argv).ok, false, `rejeita ${argv.join(" ")}`);
  }
  for (const flag of ["--ocr", "--no-ocr", "--ia", "--no-ia", "--ocr-timeout-ms", "--ia-timeout-ms", "--geoclip-dir"]) {
    assert.ok(USO_HOST.includes(flag), `ajuda cita ${flag}`);
  }
  for (const flag of [
    "--onde", "--no-onde", "--chrome", "--maps-port", "--onde-timeout-ms",
    "--auto-pin", "--no-auto-pin", "--auto-submit", "--no-auto-submit",
    "--auto-only-move", "--no-auto-only-move", "--auto-delay", "--auto-jitter",
  ]) {
    assert.ok(USO_HOST.includes(flag), `ajuda cita ${flag}`);
  }
  const autoPadrao = parseArgsHost([]);
  assert.equal(autoPadrao.ok, true);
  if (autoPadrao.ok) {
    assert.equal(autoPadrao.args.autoPin, false);
    assert.equal(autoPadrao.args.autoSubmit, false);
    assert.equal(autoPadrao.args.autoOnlyMove, true);
    assert.equal(autoPadrao.args.autoDelay, 400);
    assert.equal(autoPadrao.args.autoJitter, 120);
  }
  const autoLigado = parseArgsHost([
    "--auto-pin", "--auto-submit", "--no-auto-only-move", "--auto-delay", "3000", "--auto-jitter", "0",
  ]);
  assert.equal(autoLigado.ok, true);
  if (autoLigado.ok) {
    assert.equal(autoLigado.args.autoPin, true);
    assert.equal(autoLigado.args.autoSubmit, true);
    assert.equal(autoLigado.args.autoOnlyMove, false);
    assert.equal(autoLigado.args.autoDelay, 3000);
    assert.equal(autoLigado.args.autoJitter, 0);
  }
  const autoDesligado = parseArgsHost([
    "--auto-pin", "--no-auto-pin", "--auto-submit", "--no-auto-submit", "--no-auto-only-move", "--auto-only-move",
    "--auto-delay", "50", "--auto-jitter", "500",
  ]);
  assert.equal(autoDesligado.ok, true);
  if (autoDesligado.ok) {
    assert.equal(autoDesligado.args.autoPin, false);
    assert.equal(autoDesligado.args.autoSubmit, false);
    assert.equal(autoDesligado.args.autoOnlyMove, true);
    assert.equal(autoDesligado.args.autoDelay, 50);
    assert.equal(autoDesligado.args.autoJitter, 500);
  }
  for (const invalido of [
    ["--auto-delay", "49"], ["--auto-delay", "3001"], ["--auto-delay", "abc"], ["--auto-delay"],
    ["--auto-jitter", "501"], ["--auto-jitter", "-1"], ["--auto-jitter", "x"], ["--auto-jitter"],
  ]) {
    assert.equal(parseArgsHost(invalido).ok, false, `rejeita ${invalido.join(" ")}`);
  }
  const ondeFlags = parseArgsHost([
    "--no-onde", "--chrome", "C:/x/chrome.exe", "--maps-port", "9444", "--onde-timeout-ms", "5000",
  ]);
  assert.equal(ondeFlags.ok, true);
  if (ondeFlags.ok) {
    assert.equal(ondeFlags.args.onde, false);
    assert.equal(ondeFlags.args.chromePath, "C:/x/chrome.exe");
    assert.equal(ondeFlags.args.mapsPort, 9444);
    assert.equal(ondeFlags.args.ondeTimeoutMs, 5000);
  }
  const religa = parseArgsHost(["--no-onde", "--onde"]);
  assert.equal(religa.ok, true);
  if (religa.ok) assert.equal(religa.args.onde, true);
  assert.equal(parseArgsHost(["--desconhecido"]).ok, false);
  assert.equal(parseArgsHost(["--port"]).ok, false);
  assert.equal(parseArgsHost(["--port", "0"]).ok, false);
  assert.equal(parseArgsHost(["--port", "70000"]).ok, false);
  assert.equal(parseArgsHost(["--port", "abc"]).ok, false);
  assert.equal(parseArgsHost(["--duration-ms", "-1"]).ok, false);
  assert.equal(parseArgsHost(["--chrome"]).ok, false);
  assert.equal(parseArgsHost(["--maps-port", "0"]).ok, true);
  assert.equal(parseArgsHost(["--maps-port", "70000"]).ok, false);
  assert.equal(parseArgsHost(["--maps-port", "abc"]).ok, false);
  assert.equal(parseArgsHost(["--onde-timeout-ms", "100"]).ok, false);
  assert.equal(parseArgsHost(["--onde-timeout-ms", "abc"]).ok, false);
  assert.equal(parseArgsHost([]).ok, true);
});

import {
  montarExpressaoConsultarAutoplay,
  montarExpressaoEntregarAutoplay,
  montarExpressaoEntregarGameState,
  montarExpressaoSondaTela,
} from "../src/host/node-cdp/parse.js";
import {
  classificarTela,
  detectarResultado,
  normalizarSnapshotTela,
} from "../src/core/tela.js";

test("expressoes HUMAN/PLAY: config com human, game state, pausa e sintaxe da sonda", () => {
  const soAuto = montarExpressaoAplicarConfigAuto({ pin: true, submit: false, only_move: true, delay: 400, jitter: 120 });
  assert.match(soAuto, /setConfig\(\{ auto: /);
  assert.ok(!soAuto.includes("human:"), "sem human quando nao informado");

  const comHumano = montarExpressaoAplicarConfigAuto(
    { pin: true, submit: false, only_move: false, delay: 500, jitter: 60 },
    { on: true, perfil: "nomove", offset: true, mouse: true, actions: true, max_daily: 20 },
  );
  assert.match(comHumano, /setConfig\(\{ auto: /);
  assert.match(comHumano, /human: /);
  assert.ok(comHumano.includes('"on":true'));
  assert.ok(comHumano.includes('"perfil":"nomove"'));
  assert.ok(comHumano.includes('"only_move":false'));
  let patchRecebido: unknown = null;
  const fakeCore = {
    setConfig(patch: unknown) {
      patchRecebido = patch;
      return true;
    },
    config() {
      return patchRecebido;
    },
  };
  const devolvido = new Function("window", `return ${comHumano}`)({ __GG_CORE__: fakeCore });
  assert.deepEqual(devolvido, patchRecebido);
  assert.deepEqual(patchRecebido, {
    auto: { pin: true, submit: false, only_move: false, delay: 500, jitter: 60 },
    human: { on: true, perfil: "nomove", offset: true, mouse: true, actions: true, max_daily: 20 },
  });
  assert.equal(new Function("window", `return ${soAuto}`)({}), null);

  const comPlay = montarExpressaoAplicarConfigAuto(
    { pin: false, submit: false, only_move: true, delay: 400, jitter: 120 },
    undefined,
    {
      on: true,
      mode: "team",
      requeue: false,
      max_hour: 4,
      cooldown_s: 30,
      max_loss: 2,
      legit: true,
      legit_mode: "partidas",
      legit_cada: 7,
    },
  );
  assert.ok(!comPlay.includes("human:"));
  assert.match(comPlay, /play: /);
  assert.ok(comPlay.includes('"mode":"team"'));
  assert.ok(comPlay.includes('"requeue":false'));
  assert.ok(comPlay.includes('"max_hour":4'));
  assert.ok(comPlay.includes('"legit":true'));
  assert.ok(comPlay.includes('"legit_mode":"partidas"'));
  assert.ok(comPlay.includes('"legit_cada":7'));

  const entregar = montarExpressaoEntregarGameState({ code: "DuelStarted", x: "</script>\u2028" });
  assert.match(entregar, /entregarGameState\(/);
  assert.ok(!entregar.includes("<"), "sem < cru no frame");
  let frameRecebido: unknown = null;
  const entregue = new Function(
    "window",
    `return ${entregar}`,
  )({
    __GG_CORE__: {
      entregarGameState(frame: unknown) {
        frameRecebido = frame;
        return { modo: "solo-duel" };
      },
    },
  });
  assert.deepEqual(entregue, { modo: "solo-duel" });
  assert.deepEqual(frameRecebido, { code: "DuelStarted", x: "</script>\u2028" });
  assert.equal(new Function("window", `return ${entregar}`)({}), null);

  const entregarAutoplay = montarExpressaoEntregarAutoplay({
    fase: "parado",
    pausado: false,
    motivoParada: "limite-hora",
    partidas: 6,
    x: "</script>\u2028",
  });
  assert.match(entregarAutoplay, /entregarAutoplay\(/);
  assert.ok(!entregarAutoplay.includes("<"), "sem < cru no resumo");
  let resumoRecebido: unknown = null;
  const resumoEntregue = new Function("window", `return ${entregarAutoplay}`)({
    __GG_CORE__: {
      entregarAutoplay(resumo: unknown) {
        resumoRecebido = resumo;
        return resumo;
      },
    },
  });
  assert.deepEqual(resumoRecebido, {
    fase: "parado",
    pausado: false,
    motivoParada: "limite-hora",
    partidas: 6,
    x: "</script>\u2028",
  });
  assert.deepEqual(resumoEntregue, resumoRecebido);
  assert.equal(new Function("window", `return ${entregarAutoplay}`)({}), null);
  assert.equal(
    new Function("window", `return ${entregarAutoplay}`)({ __GG_CORE__: {} }),
    null,
  );

  const consultar = montarExpressaoConsultarAutoplay();
  const semCore = new Function("window", `return ${consultar}`)({});
  assert.deepEqual(semCore, { core: false, pausado: false, jogo: null });
  const comCore = new Function("window", `return ${consultar}`)({
    __GG_CORE__: {
      pausadoAutoplay: () => true,
      gamestate: () => ({ modo: "team-duel", resultado: "won" }),
    },
  });
  assert.deepEqual(comCore, { core: true, pausado: true, jogo: { modo: "team-duel", resultado: "won" } });
  const coreParcial = new Function("window", `return ${consultar}`)({ __GG_CORE__: {} });
  assert.deepEqual(coreParcial, { core: true, pausado: false, jogo: null });

  const sonda = montarExpressaoSondaTela({ guessTexto: "GUESS" });
  assert.ok(sonda.includes("getBoundingClientRect"));
  assert.ok(sonda.includes("guessPresente"));
  assert.ok(sonda.includes("miniMapaPresente"));
  assert.ok(sonda.includes("esperaTeammate"));
  assert.ok(sonda.includes("contexto"));
  assert.ok(sonda.includes("ok: true"));
  assert.ok(sonda.includes("ok: false"));
  assert.ok(sonda.includes("data-testid"));
  assert.doesNotThrow(() => new Function("return " + sonda), "sonda e JS valido");
  const sondaCustom = montarExpressaoSondaTela({ guessTexto: "PALPITE" });
  assert.ok(sondaCustom.includes('"PALPITE"'));

  // Botao-icone do resultado real (sem innerText; rotulo no _buttonText_ do avo):
  // a sonda le o rotulo e devolve o canto superior esquerdo + dimensoes.
  const rotulo = { innerText: "Play again", textContent: "Play again" };
  const avo = {
    innerText: "Play again",
    querySelector: (sel: string) => (sel.includes("_buttonText_") ? rotulo : null),
  };
  const botaoIcone = {
    parentElement: { parentElement: avo },
    innerText: "",
    textContent: "",
    disabled: false,
    getBoundingClientRect: () => ({ left: 1326, top: 756, width: 27, height: 27, right: 1353, bottom: 783 }),
    getAttribute: () => null,
    hasAttribute: () => false,
  };
  const fakeDocument = {
    title: "GeoGuessr - Let's explore the world!",
    body: { innerText: "GeoGuessr V I C T O R Y ! + 6 Rating Breakdown Replay Report Player Play again" },
    querySelectorAll: (sel: string) => (sel.includes("button") ? [botaoIcone] : []),
    querySelector: () => null,
    getElementById: () => null,
  };
  const executar = new Function("document", "window", "location", "getComputedStyle", "return " + sonda);
  const bruto = executar(
    fakeDocument,
    { innerWidth: 1920, innerHeight: 1080 },
    { href: "https://www.geoguessr.com/steam/quickplay/duels" },
    () => ({ display: "block", visibility: "visible", opacity: "1" }),
  ) as {
    ok: boolean;
    botoes: Array<{ texto: string; x: number; y: number; largura: number; altura: number }>;
  };
  assert.equal(bruto.ok, true);
  assert.equal((bruto as { esperaTeammate?: boolean }).esperaTeammate, false);
  assert.equal(bruto.botoes.length, 1);
  assert.equal(bruto.botoes[0]?.texto, "Play again");
  assert.equal(bruto.botoes[0]?.x, 1326);
  assert.equal(bruto.botoes[0]?.y, 756);
  assert.equal(bruto.botoes[0]?.largura, 27);
  assert.equal(bruto.botoes[0]?.altura, 27);
  const normalizado = normalizarSnapshotTela(bruto);
  assert.ok(normalizado !== null);
  assert.equal(detectarResultado(normalizado!), "vitoria");
  assert.equal(classificarTela(normalizado!), "resultado");
});

test("montarExpressaoLerTimerRodada: le timer mm:ss visivel e tolera ausencia/erro", () => {
  const expr = montarExpressaoLerTimerRodada();
  assert.doesNotThrow(() => new Function("return " + expr), "expressao e JS valido");
  assert.ok(montarExpressaoSondaTela({ guessTexto: "GUESS" }).includes("timerRodada"));
  const timerEl = {
    innerText: "00:15",
    textContent: "00:15",
    getBoundingClientRect: () => ({ width: 120, height: 48 }),
  };
  const exec = (
    els: unknown[],
    estilo: { display?: string; visibility?: string; opacity?: string } = {
      display: "block",
      visibility: "visible",
      opacity: "1",
    },
  ): { ok: boolean; timer: { texto: string; restanteS: number } | null; agoraMs: number } =>
    new Function("document", "getComputedStyle", "return " + expr)(
      { querySelectorAll: (sel: string) => (sel === '[class*="_timer_"]' ? els : []) },
      () => estilo,
    ) as { ok: boolean; timer: { texto: string; restanteS: number } | null; agoraMs: number };

  const com = exec([timerEl]);
  assert.equal(com.ok, true);
  assert.deepEqual(com.timer, { texto: "00:15", restanteS: 15 });
  assert.equal(typeof com.agoraMs, "number");
  assert.equal(exec([]).timer, null);
  assert.equal(exec([{ ...timerEl, innerText: "15s", textContent: "15s" }]).timer, null);
  assert.equal(exec([timerEl], { display: "none" }).timer, null);
  assert.equal(exec([{ ...timerEl, getBoundingClientRect: () => ({ width: 0, height: 0 }) }]).timer, null);
  const erro = new Function("document", "getComputedStyle", "return " + expr)(
    {
      querySelectorAll: () => {
        throw new Error("sem DOM");
      },
    },
    () => ({ display: "block" }),
  ) as { ok: boolean; timer: unknown };
  assert.equal(erro.ok, false);
  assert.equal(erro.timer, null);
});

test("parseArgsHost: flags de probe/human/autoplay (defaults desligados)", () => {
  for (const flag of [
    "--human", "--no-human", "--human-profile", "--probe", "--no-probe",
    "--autoplay", "--no-autoplay", "--autoplay-mode", "--autoplay-requeue", "--no-autoplay-requeue",
    "--autoplay-max-hour", "--autoplay-cooldown-s", "--autoplay-max-loss",
    "--autoplay-legit", "--no-autoplay-legit", "--autoplay-legit-mode", "--autoplay-legit-cada",
    "--emoji-react", "--no-emoji-react", "--emoji-mode", "--emoji-chance", "--emoji-cooldown-s",
    "--player-id",
  ]) {
    assert.ok(USO_HOST.includes(flag), `ajuda cita ${flag}`);
  }
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) {
    assert.equal(padrao.args.human, false);
    assert.equal(padrao.args.humanProfile, "auto");
    assert.equal(padrao.args.probe, false);
    assert.equal(padrao.args.autoplay, false);
    assert.equal(padrao.args.autoplayMode, "solo");
    assert.equal(padrao.args.autoplayRequeue, true);
    assert.equal(padrao.args.autoplayMaxHour, 10);
    assert.equal(padrao.args.autoplayCooldownS, 60);
    assert.equal(padrao.args.autoplayMaxLoss, 3);
    assert.equal(padrao.args.autoplayLegit, false);
    assert.equal(padrao.args.autoplayLegitMode, "vitorias");
    assert.equal(padrao.args.autoplayLegitCada, 3);
  }
  const ligado = parseArgsHost([
    "--human", "--human-profile", "nmpz", "--probe",
    "--autoplay", "--autoplay-mode", "team", "--autoplay-max-hour", "5",
    "--autoplay-cooldown-s", "0", "--autoplay-max-loss", "0",
    "--autoplay-legit", "--autoplay-legit-mode", "partidas", "--autoplay-legit-cada", "7",
  ]);
  assert.equal(ligado.ok, true);
  if (ligado.ok) {
    assert.equal(ligado.args.human, true);
    assert.equal(ligado.args.humanProfile, "nmpz");
    assert.equal(ligado.args.probe, true);
    assert.equal(ligado.args.autoplay, true);
    assert.equal(ligado.args.autoplayMode, "team");
    assert.equal(ligado.args.autoplayRequeue, true);
    assert.equal(ligado.args.autoplayMaxHour, 5);
    assert.equal(ligado.args.autoplayCooldownS, 0);
    assert.equal(ligado.args.autoplayMaxLoss, 0);
    assert.equal(ligado.args.autoplayLegit, true);
    assert.equal(ligado.args.autoplayLegitMode, "partidas");
    assert.equal(ligado.args.autoplayLegitCada, 7);
  }
  const desligado = parseArgsHost([
    "--human", "--no-human", "--probe", "--no-probe", "--autoplay", "--no-autoplay",
    "--no-autoplay-requeue", "--autoplay-max-hour", "60", "--autoplay-cooldown-s", "900",
    "--autoplay-max-loss", "10", "--autoplay-legit", "--no-autoplay-legit",
  ]);
  assert.equal(desligado.ok, true);
  if (desligado.ok) {
    assert.equal(desligado.args.human, false);
    assert.equal(desligado.args.probe, false);
    assert.equal(desligado.args.autoplay, false);
    assert.equal(desligado.args.autoplayRequeue, false);
    assert.equal(desligado.args.autoplayMaxHour, 60);
    assert.equal(desligado.args.autoplayCooldownS, 900);
    assert.equal(desligado.args.autoplayMaxLoss, 10);
    assert.equal(desligado.args.autoplayLegit, false);
  }
  const religa = parseArgsHost(["--no-autoplay-requeue", "--autoplay-requeue"]);
  assert.equal(religa.ok, true);
  if (religa.ok) assert.equal(religa.args.autoplayRequeue, true);
  const daily = parseArgsHost(["--autoplay", "--autoplay-mode", "daily"]);
  assert.equal(daily.ok, true);
  if (daily.ok) assert.equal(daily.args.autoplayMode, "daily");
  assert.ok(USO_HOST.includes("solo|team|daily"), "ajuda cita modo daily");
  for (const invalido of [
    ["--human-profile", "x"], ["--human-profile"], ["--autoplay-mode", "x"], ["--autoplay-mode"],
    ["--autoplay-max-hour", "0"], ["--autoplay-max-hour", "61"], ["--autoplay-max-hour", "abc"],
    ["--autoplay-cooldown-s", "901"], ["--autoplay-cooldown-s", "-1"],
    ["--autoplay-max-loss", "11"], ["--autoplay-max-loss", "abc"],
    ["--autoplay-legit-mode", "x"], ["--autoplay-legit-mode"],
    ["--autoplay-legit-cada", "0"], ["--autoplay-legit-cada", "21"], ["--autoplay-legit-cada", "abc"],
    ["--emoji-mode", "x"], ["--emoji-mode"], ["--emoji-chance", "101"], ["--emoji-chance", "-1"],
    ["--emoji-cooldown-s", "4"], ["--emoji-cooldown-s", "121"], ["--player-id", "curto"],
  ]) {
    assert.equal(parseArgsHost(invalido).ok, false, `rejeita ${invalido.join(" ")}`);
  }
  const padraoEmoji = parseArgsHost([]);
  if (padraoEmoji.ok) {
    assert.equal(padraoEmoji.args.emojiReact, false);
    assert.equal(padraoEmoji.args.emojiMode, "espelhar");
    assert.equal(padraoEmoji.args.emojiChance, 50);
    assert.equal(padraoEmoji.args.emojiCooldownS, 20);
    assert.equal(padraoEmoji.args.playerId, null);
  }
  const emojiLigado = parseArgsHost([
    "--emoji-react", "--emoji-mode", "aleatorio", "--emoji-chance", "80",
    "--emoji-cooldown-s", "30", "--player-id", "694dcd81ff30ac86252f544d",
  ]);
  assert.equal(emojiLigado.ok, true);
  if (emojiLigado.ok) {
    assert.equal(emojiLigado.args.emojiReact, true);
    assert.equal(emojiLigado.args.emojiMode, "aleatorio");
    assert.equal(emojiLigado.args.emojiChance, 80);
    assert.equal(emojiLigado.args.emojiCooldownS, 30);
    assert.equal(emojiLigado.args.playerId, "694dcd81ff30ac86252f544d");
  }
  const emojiDesligado = parseArgsHost(["--emoji-react", "--no-emoji-react"]);
  if (emojiDesligado.ok) assert.equal(emojiDesligado.args.emojiReact, false);
});

test("extrairEmoteChatWS: payload string/objeto, só Emote em chat, inválidos -> null", () => {
  const payload = JSON.stringify({
    id: "aeAm6hEgxD",
    payloadType: "Emote",
    textPayload: ":gg:",
    recipientType: "Game",
    recipientId: null,
    sourceType: "User",
    sourceId: "694dcd81ff30ac86252f544d",
    sentAt: "2026-12-24T02:01:27.676Z",
    roomId: "6b2c7cdbe1623555aa3042fd",
    context: "InGame",
  });
  const frame = JSON.stringify({
    code: "ChatMessage",
    topic: "chat:InGame:EmotesOnly:6b2c7cdbe1623555aa3042fd",
    payload,
    timestamp: "2026-12-24T02:01:27.6763989Z",
  });
  const ev = extrairEmoteChatWS(frame);
  assert.deepEqual(ev, {
    id: "aeAm6hEgxD",
    topic: "chat:InGame:EmotesOnly:6b2c7cdbe1623555aa3042fd",
    emote: ":gg:",
    sourceId: "694dcd81ff30ac86252f544d",
    roomId: "6b2c7cdbe1623555aa3042fd",
    contexto: "InGame",
  });
  const frameObj = JSON.stringify({
    code: "ChatMessage",
    topic: "chat:InGame:EmotesOnly:r1",
    payload: JSON.parse(payload),
  });
  const ev2 = extrairEmoteChatWS(frameObj);
  assert.equal(ev2?.emote, ":gg:");
  assert.equal(ev2?.sourceId, "694dcd81ff30ac86252f544d");

  assert.equal(extrairEmoteChatWS(""), null);
  assert.equal(extrairEmoteChatWS("nao json"), null);
  assert.equal(extrairEmoteChatWS("[]"), null);
  assert.equal(extrairEmoteChatWS(JSON.stringify({ code: "DuelStarted" })), null);
  assert.equal(
    extrairEmoteChatWS(
      JSON.stringify({
        code: "ChatMessage",
        topic: "chat:InGame:EmotesOnly:r1",
        payload: JSON.stringify({ payloadType: "Text", textPayload: ":gg:", sourceId: "abc" }),
      }),
    ),
    null,
  );
  assert.equal(
    extrairEmoteChatWS(
      JSON.stringify({
        code: "ChatMessage",
        topic: "chat:InGame:EmotesOnly:r1",
        payload: JSON.stringify({ payloadType: "Emote", textPayload: "gg", sourceId: "abc" }),
      }),
    ),
    null,
  );
  assert.equal(
    extrairEmoteChatWS(
      JSON.stringify({
        code: "ChatMessage",
        topic: "chat:InGame:EmotesOnly:r1",
        payload: JSON.stringify({ payloadType: "Emote", textPayload: ":gg:", sourceId: "" }),
      }),
    ),
    null,
  );
  assert.equal(extrairEmoteChatWS("null"), null);
  assert.equal(
    extrairEmoteChatWS(
      JSON.stringify({
        code: "ChatMessage",
        topic: "outro:topico",
        payload: JSON.stringify({ payloadType: "Emote", textPayload: ":gg:", sourceId: "abc" }),
      }),
    ),
    null,
  );
});

test("emote sintetico: normalizarEmoteSintetico aceita :gg:/gg e rejeita lixo", () => {
  assert.equal(normalizarEmoteSintetico(":GG:"), ":gg:");
  assert.equal(normalizarEmoteSintetico("gg"), ":gg:");
  assert.equal(normalizarEmoteSintetico("  :Rock+1: "), ":rock+1:");
  assert.equal(normalizarEmoteSintetico("a_b-1"), ":a_b-1:");
  for (const v of [null, undefined, 42, {}, [], "", "   ", ":", "::", "a b", ":gg::", "x".repeat(27), "ç", ":emoji_com_mais_de_24_chars:"]) {
    assert.equal(normalizarEmoteSintetico(v), null, `rejeita ${String(v).slice(0, 40)}`);
  }
});

test("construirFrameEmoteSintetico: forma observada ChatMessage/Emote deterministica", () => {
  const sourceId = "694dcd81ff30ac86252f544d";
  const roomId = "6b2c7cdbe1623555aa3042fd";
  const frame = construirFrameEmoteSintetico({
    emote: "GG",
    sourceId,
    roomId,
    id: "teste123",
    agoraMs: Date.UTC(2026, 11, 24, 2, 1, 27, 676),
  });
  assert.ok(frame !== null);
  const raiz = JSON.parse(frame) as Record<string, unknown>;
  assert.deepEqual(Object.keys(raiz), ["code", "topic", "payload", "accessToken", "client", "timestamp"]);
  assert.equal(raiz.code, "ChatMessage");
  assert.equal(raiz.topic, `chat:InGame:EmotesOnly:${roomId}`);
  assert.equal(raiz.accessToken, null);
  assert.equal(raiz.client, "Unknown");
  assert.equal(raiz.timestamp, "2026-12-24T02:01:27.676Z");
  const p = JSON.parse(String(raiz.payload)) as Record<string, unknown>;
  assert.deepEqual(Object.keys(p), [
    "id",
    "payloadType",
    "textPayload",
    "invitePayload",
    "recipientType",
    "recipientId",
    "sourceType",
    "sourceId",
    "sentAt",
    "roomId",
    "context",
    "channel",
    "clubPayload",
    "reactionPayload",
    "pollPayload",
    "highlightPayload",
  ]);
  assert.equal(p.id, "teste123");
  assert.equal(p.payloadType, "Emote");
  assert.equal(p.textPayload, ":gg:");
  assert.equal(p.invitePayload, null);
  assert.equal(p.recipientType, "Game");
  assert.equal(p.recipientId, null);
  assert.equal(p.sourceType, "User");
  assert.equal(p.sourceId, sourceId);
  assert.equal(p.sentAt, "2026-12-24T02:01:27.676Z");
  assert.equal(p.roomId, roomId);
  assert.equal(p.context, "InGame");
  assert.equal(p.channel, null);
  assert.equal(p.clubPayload, null);
  assert.equal(p.reactionPayload, null);
  assert.equal(p.pollPayload, null);
  assert.equal(p.highlightPayload, null);
  assert.equal(validarFrameEmoteSintetico(frame), true);

  // id automatico (10 alnum), contexto invalido cai para InGame e topic custom valido.
  const auto = construirFrameEmoteSintetico({ emote: ":gg:", sourceId, roomId, contexto: "fora do padrao!", agoraMs: 0 });
  assert.ok(auto !== null);
  const pAuto = JSON.parse(String((JSON.parse(auto) as Record<string, unknown>).payload)) as Record<string, unknown>;
  assert.match(String(pAuto.id), /^[a-z0-9]{10}$/);
  assert.equal(pAuto.context, "InGame");
  const custom = construirFrameEmoteSintetico({
    emote: ":gg:",
    sourceId,
    roomId,
    topic: "chat:InGame:EmotesOnly:outro",
    contexto: "Duel",
  });
  assert.ok(custom !== null);
  assert.equal((JSON.parse(custom) as Record<string, unknown>).topic, "chat:InGame:EmotesOnly:outro");

  // Recusas: campos fora do contrato.
  assert.equal(construirFrameEmoteSintetico({ emote: "", sourceId, roomId }), null);
  assert.equal(construirFrameEmoteSintetico({ emote: "gg", sourceId: "abc", roomId }), null);
  assert.equal(construirFrameEmoteSintetico({ emote: "gg", sourceId, roomId: "abc" }), null);
  assert.equal(construirFrameEmoteSintetico({ emote: "gg", sourceId, roomId, id: "id com espaco" }), null);
  assert.equal(construirFrameEmoteSintetico({ emote: "gg", sourceId, roomId, topic: "topico-invalido" }), null);
  assert.equal(construirFrameEmoteSintetico({ emote: "gg", sourceId, roomId, topic: `chat:${"x".repeat(130)}` }), null);
  assert.equal(construirFrameEmoteSintetico(null as unknown as never), null);
});

test("validarFrameEmoteSintetico: aceita frame construido e rejeita payloads fora do contrato", () => {
  const sourceId = "694dcd81ff30ac86252f544d";
  const roomId = "6b2c7cdbe1623555aa3042fd";
  const frame = construirFrameEmoteSintetico({ emote: ":gg:", sourceId, roomId, id: "abc123", agoraMs: 0 });
  assert.ok(frame !== null);
  assert.equal(validarFrameEmoteSintetico(frame), true);

  const payloadBase = { payloadType: "Emote", textPayload: ":gg:", sourceId };
  const comPayload = (payload: unknown, extra: Record<string, unknown> = {}): string =>
    JSON.stringify({ code: "ChatMessage", topic: `chat:InGame:EmotesOnly:${roomId}`, payload: JSON.stringify(payload), ...extra });
  assert.equal(validarFrameEmoteSintetico(comPayload(payloadBase)), true);
  assert.equal(validarFrameEmoteSintetico(JSON.stringify({ code: "ChatMessage", topic: "chat:x", payload: payloadBase })), true, "payload objeto aceito");
  for (const invalido of [
    "",
    "nao json",
    "[]",
    "null",
    "{}",
    JSON.stringify({ code: "Outro", topic: "chat:x", payload: JSON.stringify(payloadBase) }),
    JSON.stringify({ code: "ChatMessage", topic: "outro:x", payload: JSON.stringify(payloadBase) }),
    JSON.stringify({ code: "ChatMessage", topic: "chat:x", payload: "{}" }),
    comPayload({ ...payloadBase, payloadType: "Text" }),
    comPayload({ ...payloadBase, textPayload: "gg" }),
    comPayload({ ...payloadBase, textPayload: ":gg:", sourceId: "" }),
    comPayload({ ...payloadBase, sourceId: "x".repeat(65) }),
    frame.slice(0, 40),
    "x".repeat(16_385),
  ]) {
    assert.equal(validarFrameEmoteSintetico(invalido), false, `rejeita ${invalido.slice(0, 60)}`);
  }
});

test("expressoes de envio WS e evento HUD: chamam hooks/Core, escapam e degradam sem alvo", () => {
  const enviar = montarExpressaoEnviarWsSintetico('{"code":"ChatMessage","payload":"</script>\u2028"}');
  assert.match(enviar, /__GG_HOOKS__/);
  assert.match(enviar, /enviarWs\(/);
  assert.ok(!enviar.includes("<"), "sem < cru");
  assert.ok(!enviar.includes("\u2028"), "U+2028 escapado");
  const recebido: unknown[] = [];
  const resp = new Function("window", `return ${enviar}`)({
    __GG_HOOKS__: {
      enviarWs(frame: unknown) {
        recebido.push(frame);
        return { ok: true, motivo: "enviado", enviados: 1, conexoes: 1, bytes: 10 };
      },
    },
  }) as { ok: boolean; motivo: string };
  assert.equal(resp.ok, true);
  assert.equal(resp.motivo, "enviado");
  assert.equal(recebido[0], '{"code":"ChatMessage","payload":"</script>\u2028"}');
  assert.deepEqual(new Function("window", `return ${enviar}`)({}), { ok: false, motivo: "sem-hook" });
  assert.deepEqual(
    new Function("window", `return ${enviar}`)({
      __GG_HOOKS__: {
        enviarWs() {
          throw new Error("boom");
        },
      },
    }),
    { ok: false, motivo: "invalido" },
  );

  const hud = montarExpressaoEntregarEventoHud({ texto: "Emote :gg: enviado </script>\u2029", tom: "ok" });
  assert.match(hud, /entregarEventoHud\(/);
  assert.ok(!hud.includes("<"), "sem < cru");
  assert.ok(!hud.includes("\u2029"), "U+2029 escapado");
  const entregues: unknown[] = [];
  const rHud = new Function("window", `return ${hud}`)({
    __GG_CORE__: {
      entregarEventoHud(ev: unknown) {
        entregues.push(ev);
        return ev;
      },
    },
  }) as { texto: string; tom: string };
  assert.equal(rHud.tom, "ok");
  assert.deepEqual(entregues[0], { texto: "Emote :gg: enviado </script>\u2029", tom: "ok" });
  assert.equal(new Function("window", `return ${hud}`)({}), null);
  assert.equal(new Function("window", `return ${hud}`)({ __GG_CORE__: {} }), null);
});

test("emoji: config normalizada, emote válido e guardas de envio", () => {
  assert.deepEqual(normalizarConfigEmoji({}), { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 });
  assert.deepEqual(normalizarConfigEmoji({ on: true, mode: "GG", chance: 999, cooldown_s: 1 }), {
    on: true,
    mode: "gg",
    chance: 100,
    cooldown_s: 5,
  });
  assert.deepEqual(normalizarConfigEmoji({ mode: "x", chance: -10, cooldown_s: 999 }), {
    on: false,
    mode: "espelhar",
    chance: 0,
    cooldown_s: 120,
  });
  assert.equal(normalizarEmote(":GG:"), ":gg:");
  assert.equal(normalizarEmote(":e_1+2-3:"), ":e_1+2-3:");
  assert.equal(normalizarEmote(":a b:"), null);
  assert.equal(normalizarEmote("gg"), null);
  assert.equal(normalizarEmote(42), null);

  const cfg = { on: true, mode: "espelhar" as const, chance: 100, cooldown_s: 20 };
  const base = {
    agoraMs: 10_000,
    ultimaReacaoMs: null,
    urgencia: "normal" as const,
    restanteS: 30,
    ocupado: false,
  };
  assert.deepEqual(podeEnviarEmojiAgora({ ...cfg, on: false }, base), { ok: false, motivo: "custom-off" });
  assert.deepEqual(podeEnviarEmojiAgora(cfg, { ...base, ocupado: true }), { ok: false, motivo: "ocupado" });
  assert.deepEqual(podeEnviarEmojiAgora(cfg, { ...base, urgencia: "pressa" }), { ok: false, motivo: "sem-tempo" });
  assert.deepEqual(podeEnviarEmojiAgora(cfg, { ...base, urgencia: "emergencia" }), { ok: false, motivo: "sem-tempo" });
  assert.deepEqual(
    podeEnviarEmojiAgora(cfg, { ...base, restanteS: EMOJI_JANELA_SEGURA_S }),
    { ok: false, motivo: "sem-tempo" },
  );
  assert.equal(podeEnviarEmojiAgora(cfg, { ...base, restanteS: EMOJI_JANELA_SEGURA_S + 1 }).ok, true);
  assert.equal(podeEnviarEmojiAgora(cfg, { ...base, restanteS: null }).ok, true);
  assert.deepEqual(
    podeEnviarEmojiAgora(cfg, { ...base, ultimaReacaoMs: 10_000 - 19_999 }),
    { ok: false, motivo: "cooldown" },
  );
  assert.equal(podeEnviarEmojiAgora(cfg, { ...base, ultimaReacaoMs: 10_000 - 20_000 }).ok, true);
  // cooldown no futuro (clock skew) não trava para sempre? decorrido < 0 -> não bloqueia
  assert.equal(podeEnviarEmojiAgora(cfg, { ...base, ultimaReacaoMs: 50_000 }).ok, true);
});

test("planejarReacaoEmoji: espelhar/gg/aleatorio, chance, atraso e auto-skip", () => {
  const cfg = { on: true, mode: "espelhar" as const, chance: 100, cooldown_s: 20 };
  const ctx = {
    agoraMs: 10_000,
    ultimaReacaoMs: null,
    urgencia: "normal" as const,
    restanteS: 30,
    ocupado: false,
  };
  const seq = (vals: number[]) => {
    let i = 0;
    return () => vals[i++] ?? 0;
  };
  // próprio -> skip
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "me" }, "me", cfg, ctx, () => 0),
    { acao: "skip", motivo: "self" },
  );
  // desligado
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", { ...cfg, on: false }, ctx, () => 0),
    { acao: "skip", motivo: "custom-off" },
  );
  // emote inválido
  assert.deepEqual(
    planejarReacaoEmoji({ emote: "gg", sourceId: "op" }, "me", cfg, ctx, () => 0),
    { acao: "skip", motivo: "emote-invalido" },
  );
  // ocupado / urgência / timer
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", cfg, { ...ctx, ocupado: true }, () => 0),
    { acao: "skip", motivo: "ocupado" },
  );
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", cfg, { ...ctx, urgencia: "pressa" }, () => 0),
    { acao: "skip", motivo: "sem-tempo" },
  );
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", cfg, { ...ctx, restanteS: 5 }, () => 0),
    { acao: "skip", motivo: "sem-tempo" },
  );
  // chance 0 / chance 50
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", { ...cfg, chance: 0 }, ctx, () => 0),
    { acao: "skip", motivo: "chance" },
  );
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", { ...cfg, chance: 50 }, ctx, seq([0.49, 0.2])).acao,
    "reagir",
  );
  assert.deepEqual(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", { ...cfg, chance: 50 }, ctx, () => 0.5),
    { acao: "skip", motivo: "chance" },
  );
  // espelhar conhecido (:gg:) -> atraso 600 + r*2000
  const esp = planejarReacaoEmoji({ emote: ":GG:", sourceId: "op" }, "me", cfg, ctx, seq([0, 0.5]));
  assert.deepEqual(esp, {
    acao: "reagir",
    modo: "espelhar",
    emote: ":gg:",
    hotkeyPreferida: "1",
    fallbackGg: false,
    atrasoMs: 1600,
  });
  const atrasoMax = planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, "me", cfg, ctx, seq([0, 1]));
  assert.equal(atrasoMax.acao === "reagir" && atrasoMax.atrasoMs, 2600);
  // espelhar desconhecido -> fallback :gg:
  const fb = planejarReacaoEmoji({ emote: ":fire:", sourceId: "op" }, "me", cfg, ctx, seq([0, 0]));
  assert.equal(fb.acao, "reagir");
  if (fb.acao === "reagir") {
    assert.equal(fb.emote, EMOJI_GG);
    assert.equal(fb.hotkeyPreferida, "1");
    assert.equal(fb.fallbackGg, true);
    assert.equal(fb.atrasoMs, 600);
  }
  // modo gg
  const gg = planejarReacaoEmoji({ emote: ":fire:", sourceId: "op" }, null, { ...cfg, mode: "gg" }, ctx, () => 0);
  assert.equal(gg.acao, "reagir");
  if (gg.acao === "reagir") {
    assert.equal(gg.emote, EMOJI_GG);
    assert.equal(gg.hotkeyPreferida, "1");
    assert.equal(gg.fallbackGg, false);
  }
  // modo aleatorio -> emote null (host escolhe slot)
  const rnd = planejarReacaoEmoji({ emote: ":fire:", sourceId: "op" }, null, { ...cfg, mode: "aleatorio" }, ctx, () => 0);
  assert.equal(rnd.acao, "reagir");
  if (rnd.acao === "reagir") {
    assert.equal(rnd.modo, "aleatorio");
    assert.equal(rnd.emote, null);
    assert.equal(rnd.hotkeyPreferida, null);
  }
  // selfId null não bloqueia
  assert.equal(
    planejarReacaoEmoji({ emote: ":gg:", sourceId: "op" }, null, cfg, ctx, () => 0).acao,
    "reagir",
  );
});

test("escolherSlotEmoji: preferida -> aleatório -> fallback hotkey 1/primeiro", () => {
  const slots = [
    { hotkey: "2", x: 10, y: 20 },
    { hotkey: "1", x: 30, y: 40 },
    { hotkey: "3", x: 50, y: 60 },
  ];
  const decisaoBase = {
    acao: "reagir" as const,
    modo: "espelhar" as const,
    emote: ":gg:",
    hotkeyPreferida: "1",
    fallbackGg: false,
    atrasoMs: 1000,
  };
  assert.equal(escolherSlotEmoji([], decisaoBase)?.hotkey, undefined);
  assert.equal(escolherSlotEmoji([], decisaoBase), null);
  assert.equal(escolherSlotEmoji(slots, decisaoBase)?.hotkey, "1");
  // preferida inexistente -> fallback gg (1) -> primeiro
  assert.equal(escolherSlotEmoji(slots, { ...decisaoBase, hotkeyPreferida: "9" })?.hotkey, "1");
  assert.equal(
    escolherSlotEmoji([{ hotkey: "4", x: 1, y: 2 }], { ...decisaoBase, hotkeyPreferida: "9" })?.hotkey,
    "4",
  );
  // aleatório
  const rnd = { ...decisaoBase, modo: "aleatorio" as const, emote: null, hotkeyPreferida: null };
  assert.equal(escolherSlotEmoji(slots, rnd, () => 0)?.hotkey, "2");
  assert.equal(escolherSlotEmoji(slots, rnd, () => 0.5)?.hotkey, "1");
  assert.equal(escolherSlotEmoji(slots, rnd, () => 0.99)?.hotkey, "3");
  assert.equal(escolherSlotEmoji(slots, rnd, () => 0.999999)?.hotkey, "3");
  // espelhar hotkey preferida existente
  assert.equal(escolherSlotEmoji(slots, { ...decisaoBase, hotkeyPreferida: "3" })?.hotkey, "3");
});

test("adapters de clones: panoId de URLs, JSON e textos (OpenGuessr/WorldGuessr/FreeGuessr/Geotastic)", () => {
  const P1 = "8gzc_5BP-ACBDvCSGoGFkw";
  const P2 = "YEKVDHlvSTAGY1VFL4SolQ";
  const P3 = "1B5eQeo_WrfGr4lLaZpoug";
  const P4 = "myc6ix0aHYUxNnSZ-JaUlg";
  const HEX_P1 = Buffer.from(P1, "latin1").toString("hex");

  // OpenGuessr: tiles streetviewpixels com panoid
  assert.equal(
    extrairPanoIdDeUrl(`https://streetviewpixels-pa.googleapis.com/v1/tile?cb_client=apiv3&panoid=${P1}&x=1&y=2&zoom=3`),
    P1,
  );
  assert.equal(
    extrairPanoIdDeUrl(`https://streetviewpixels-pa.googleapis.com/v1/tile?cb_client=maps_sv.tactile&panoid=${P1}&x=0&y=0&zoom=2&nbt=1&fover=2`),
    P1,
  );
  // OpenGuessr/Geotastic: embed/links Google Maps
  assert.equal(
    extrairPanoIdDeUrl(`https://www.google.com/maps/embed/v1/streetview?location=-15.8,-47.9&heading=10&pitch=0&panoramaId=${P2}&key=fake`),
    P2,
  );
  assert.equal(extrairPanoIdDeUrl(`https://www.google.com/maps/@?api=1&map_action=pano&pano=${P3}&heading=0&pitch=0`), P3);
  // Geotastic: endpoint com panoId
  assert.equal(extrairPanoIdDeUrl(`https://geotastic.net/api/getPanoramaDownloadLinks.php?panoId=${P4}`), P4);
  // FreeGuessr: wrapper de iframe com k & p (k so identifica o formato; valor nunca e lido)
  assert.equal(
    extrairPanoIdDeUrl(`https://freeguesser.com/mirror/1.0.1114/streetview?k=FAKE_KEY_VALUE&p=${P1}&l=-15.8,-47.9&heading=0`),
    P1,
  );
  assert.equal(extrairPanoIdDeUrl(`/streetview?p=${P1}&k=FAKE`), P1);
  // p sem k nao e aceito; parametro generico invalido nao passa
  assert.equal(extrairPanoIdDeUrl(`https://exemplo.com/pagina?p=${P1}`), null);
  assert.equal(extrairPanoIdDeUrl("https://exemplo.com/pagina?page=2&p=abc"), null);
  assert.equal(extrairPanoIdDeUrl("https://exemplo.com/?pano=curto"), null);
  assert.equal(extrairPanoIdDeUrl(""), null);
  assert.equal(extrairPanoIdDeUrl("nao e url"), null);
  // hex-44 e URL-encoded tambem normalizam
  assert.equal(extrairPanoIdDeUrl(`https://exemplo.com/?panoramaId=${HEX_P1}`), P1);
  assert.equal(
    extrairPanoIdDeUrl(`https://streetviewpixels-pa.googleapis.com/v1/tile?cb_client=apiv3&panoid=${encodeURIComponent(P2)}`),
    P2,
  );

  // JSON de WS/API dos clones (WorldGuessr/Geotastic/OpenGuessr)
  assert.deepEqual(extrairPanoIdsDeTexto(JSON.stringify({ type: "newRoundData", data: { panoId: P1, round: 2 } })), [P1]);
  assert.deepEqual(extrairPanoIdsDeTexto(JSON.stringify({ panoid: P2 })), [P2]);
  assert.deepEqual(extrairPanoIdsDeTexto(JSON.stringify({ data: { panorama_id: HEX_P1 } })), [P1]);
  // JSON aninhado com URL de tile/embed
  assert.deepEqual(
    extrairPanoIdsDeTexto(JSON.stringify({ url: `https://www.google.com/maps/embed/v1/streetview?panoramaId=${P3}&key=x` })),
    [P3],
  );
  // texto nao-JSON com URL de wrapper do FreeGuessr / par panoid sem URL completa
  assert.deepEqual(
    extrairPanoIdsDeTexto(`<iframe src="https://freeguesser.com/mirror/1.0.1114/streetview?k=FAKE&p=${P4}&l=1,2"></iframe>`),
    [P4],
  );
  assert.deepEqual(extrairPanoIdsDeTexto(`panoid=${P2}&x=0`), [P2]);
  // formatos invalidos / textos sem pano nao geram falso positivo
  assert.deepEqual(extrairPanoIdsDeTexto(""), []);
  assert.deepEqual(extrairPanoIdsDeTexto(JSON.stringify({ panoId: "curto", url: "https://exemplo.com/img.png" })), []);
  assert.deepEqual(extrairPanoIdsDeTexto("a".repeat(200)), []);
  // respeita o limite
  const multi = JSON.stringify([{ panoId: P1 }, { panoId: P2 }, { panoId: P3 }, { panoId: P4 }]);
  assert.deepEqual(extrairPanoIdsDeTexto(multi, 2), [P1, P2]);
  assert.equal(extrairPanoIdsDeTexto(multi, 99).length, 4);
});
