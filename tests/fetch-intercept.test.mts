import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import {
  CONFIANCA_METADATA_FETCH,
  FETCH_HOLD_TIMEOUT_MAX_MS,
  FETCH_HOLD_TIMEOUT_MIN_MS,
  FETCH_HOLD_TIMEOUT_PADRAO_MS,
  MAX_CORPO_FETCH,
  configFetchHost,
  deveBloquearFetch,
  extrairMetadataResposta,
  extrairPanoIdDaRequisicaoFetch,
  hostProtegidoFetch,
  latValida,
  lngValida,
  metadataTemCoordenadas,
  montarPadroesFetch,
  padraoBloqueioValido,
  respostaOkDeMetadata,
  reescritaPermitidaFetch,
  urlCasaPadraoFetch,
  urlPermitidaFetch,
  urlSanitizadaFetch,
} from "../src/host/node-cdp/fetch-intercept.js";
import { URL_ROTA_B, montarUrlRotaC } from "../src/resolver/metadata-client.js";
import { parseArgsHost, USO_HOST } from "../src/host/node-cdp/cli.js";

const PANO = "AbCdEfGhIjKlMnOpQrStUv";
const PANO_API = "QWERTYUIOPASDFGHJKLZXC";
const FIXTURE_ROTA_B = readFileSync("tests/fixtures/fetch-rota-b.json", "utf8");
const FIXTURE_API = readFileSync("tests/fixtures/fetch-api-metadata.json", "utf8");
const ROTA_C = montarUrlRotaC(PANO);
const GAME_API = "https://www.geoguessr.com/api/v3/games/fixture/state";

test("fetch-intercept: config normaliza flags, timeout e allowlist de bloqueio", () => {
  const padrao = configFetchHost();
  assert.deepEqual(padrao, {
    observar: true,
    bloquearTelemetria: false,
    bloquearScripts: false,
    reescrever: false,
    reescritas: [],
    urlsBloqueadas: [],
    timeoutMs: FETCH_HOLD_TIMEOUT_PADRAO_MS,
  });
  const off = configFetchHost({ observar: false, timeoutMs: 1 });
  assert.equal(off.observar, false);
  assert.equal(off.timeoutMs, FETCH_HOLD_TIMEOUT_MIN_MS);
  const alto = configFetchHost({ timeoutMs: 999_999 });
  assert.equal(alto.timeoutMs, FETCH_HOLD_TIMEOUT_MAX_MS);
  const lixo = configFetchHost({ timeoutMs: Number.NaN });
  assert.equal(lixo.timeoutMs, FETCH_HOLD_TIMEOUT_PADRAO_MS);

  const bloqueios = configFetchHost({
    bloquearTelemetria: true,
    urlsBloqueadas: [
      "*",
      "*://*/*",
      "https://*/*",
      "https://*.example.com",
      "https://tracker.example/collect*",
      "javascript:alert(1)",
      "https://tracker.example/collect*",
    ],
  });
  assert.deepEqual(bloqueios.urlsBloqueadas, ["https://*.example.com", "https://tracker.example/collect*"]);

  assert.equal(padraoBloqueioValido("*"), null);
  assert.equal(padraoBloqueioValido("https://*/*"), null);
  assert.equal(padraoBloqueioValido("https://www.googletagmanager.com/gtag/js*"), "https://www.googletagmanager.com/gtag/js*");
});

test("fetch-intercept: allowlist de observacao cobre API do jogo/clones e metadados do Maps", () => {
  for (const url of [
    GAME_API,
    "https://www.geoguessr.com/api/v4/games/x/round/1",
    "https://www.geoguessr.com/location-health/loaded",
    "https://www.geoguessr.com/duel/abc",
    "https://www.geoguessr.com/getPanorama?panoId=abc",
    "https://openguessr.com/api/v1/round",
    "https://worldguessr.com/api/game",
    "https://freeguessr.com/api/rounds/1",
    "https://geotastic.net/api/panorama",
    "https://guesswhereyouare.com/api/daily",
    URL_ROTA_B,
    "https://maps.googleapis.com/maps/api/streetview/metadata?location=x",
    ROTA_C,
    "https://maps.google.com/maps/photometa/v1?authuser=0&pb=x",
  ]) {
    assert.equal(urlPermitidaFetch(url), true, `deveria permitir ${url}`);
  }
  for (const url of [
    "",
    "nao-e-url",
    "file:///C:/jogo/index.html",
    "javascript:alert(1)",
    "https://www.geoguessr.com/",
    "https://www.geoguessr.com/duels/abc",
    "https://www.geoguessr.com/api/v3/telemetry/custom",
    "https://evil.geoguessr.com.evil.example/api/games",
    "https://www.geoguessr.com.evil.example/api/v3/games/x",
    "https://www.googletagmanager.com/gtag/js?id=G-FIXTURE",
    "https://maps.googleapis.com/maps/api/geocode/json?address=x",
    "https://www.google.com/maps/photometa/v2?pb=x",
  ]) {
    assert.equal(urlPermitidaFetch(url), false, `nao deveria permitir ${url}`);
  }
  assert.equal(hostProtegidoFetch(GAME_API), true);
  assert.equal(hostProtegidoFetch(ROTA_C), true);
  assert.equal(hostProtegidoFetch("https://www.googletagmanager.com/gtag/js"), false);
});

test("fetch-intercept: padroes do Fetch.enable sao explicitos e nunca usam curinga solto", () => {
  const soObs = montarPadroesFetch(configFetchHost());
  assert.ok(soObs.length > 0);
  for (const p of soObs) {
    assert.notEqual(p.urlPattern, "*");
    assert.notEqual(p.urlPattern, "*://*/*");
    assert.ok(/^https?:\/\//.test(p.urlPattern), `padrao deve ter esquema concreto: ${p.urlPattern}`);
    assert.equal(p.requestStage, "Response");
  }
  assert.ok(soObs.some((p) => p.urlPattern.includes("MapsJsInternalService/GetMetadata")));
  assert.ok(soObs.some((p) => p.urlPattern.includes("/api/*") && p.urlPattern.includes("geoguessr.com")));
  // Sem duplicatas.
  const chaves = new Set(soObs.map((p) => `${p.requestStage}|${p.urlPattern}`));
  assert.equal(chaves.size, soObs.length);

  const comBloqueio = montarPadroesFetch(
    configFetchHost({
      observar: false,
      bloquearTelemetria: true,
      bloquearScripts: true,
      reescrever: true,
      reescritas: {
        [GAME_API]: "https://www.geoguessr.com/api/v3/games/rewritten/state",
        "https://evil.example/x": "https://www.geoguessr.com/api/v3/games/x",
      },
      urlsBloqueadas: ["https://tracker.example/collect*"],
    }),
  );
  assert.ok(comBloqueio.every((p) => p.requestStage === "Request"));
  assert.ok(comBloqueio.some((p) => p.urlPattern === "https://www.googletagmanager.com/gtag/js*"));
  assert.ok(comBloqueio.some((p) => p.urlPattern === "https://pagead2.googlesyndication.com/pagead/js/*"));
  assert.ok(comBloqueio.some((p) => p.urlPattern === "https://tracker.example/collect*"));
  assert.ok(comBloqueio.some((p) => p.urlPattern === GAME_API));
  assert.equal(comBloqueio.some((p) => p.urlPattern === "https://evil.example/x"), false, "regra fora da allowlist e descartada");

  const soRewriteOff = montarPadroesFetch(
    configFetchHost({
      observar: false,
      reescrever: false,
      reescritas: { [GAME_API]: "https://www.geoguessr.com/api/v3/games/rewritten/state" },
    }),
  );
  assert.deepEqual(soRewriteOff, []);

  const nada = montarPadroesFetch(configFetchHost({ observar: false }));
  assert.deepEqual(nada, []);
});

test("fetch-intercept: bloqueio configuravel respeita flags e nunca bloqueia jogo/Maps", () => {
  const gtag = "https://www.googletagmanager.com/gtag/js?id=G-FIXTURE";
  const ads = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";
  const tracker = "https://tracker.example/collect?e=1";

  assert.equal(deveBloquearFetch(gtag, configFetchHost()), false);
  assert.equal(deveBloquearFetch(gtag, configFetchHost({ bloquearScripts: true })), false);
  assert.equal(deveBloquearFetch(gtag, configFetchHost({ bloquearTelemetria: true })), true);
  assert.equal(deveBloquearFetch(ads, configFetchHost({ bloquearTelemetria: true })), false);
  assert.equal(deveBloquearFetch(ads, configFetchHost({ bloquearScripts: true })), true);

  const custom = configFetchHost({ bloquearScripts: true, urlsBloqueadas: ["https://tracker.example/collect*"] });
  assert.equal(deveBloquearFetch(tracker, custom), true);
  // URLs do jogo/Maps sao protegidas mesmo se a lista custom casar.
  const protegido = configFetchHost({ bloquearTelemetria: true, urlsBloqueadas: [GAME_API] });
  assert.equal(deveBloquearFetch(GAME_API, protegido), false);
  assert.equal(deveBloquearFetch(ROTA_C, protegido), false);

  // Bloqueio nao casa URL de outro host/path.
  assert.equal(deveBloquearFetch("https://tracker.example/outro", custom), false);
  assert.equal(deveBloquearFetch("https://example.com/collect", custom), false);

  // --fetch-block-url funciona sozinho, sem depender das flags de telemetria/scripts.
  const soCustom = configFetchHost({ urlsBloqueadas: ["https://tracker.example/collect*"] });
  assert.equal(soCustom.bloquearTelemetria, false);
  assert.equal(soCustom.bloquearScripts, false);
  assert.equal(deveBloquearFetch(tracker, soCustom), true);
  assert.equal(deveBloquearFetch(GAME_API, soCustom), false);
  assert.ok(montarPadroesFetch(soCustom).some((p) => p.urlPattern === "https://tracker.example/collect*"));
  assert.equal(urlCasaPadraoFetch("https://tracker.example/collect*", "https://tracker.example/collect?a=1"), true);
  assert.equal(urlCasaPadraoFetch("*", "https://tracker.example/collect"), false);
});

test("fetch-intercept: reescrita so funciona com flag de pesquisa e regra exata na allowlist", () => {
  const destino = "https://www.geoguessr.com/api/v3/games/rewritten/state";
  const cfgOff = configFetchHost({ reescrever: false, reescritas: { [GAME_API]: destino } });
  assert.equal(reescritaPermitidaFetch(GAME_API, cfgOff), null);

  const cfgOn = configFetchHost({
    reescrever: true,
    reescritas: {
      [GAME_API]: destino,
      "https://www.geoguessr.com/api/v3/games/outra": "https://evil.example/roubo",
      "https://www.googlessr.com/api/v3/games/x": destino,
    },
  });
  assert.equal(cfgOn.reescritas.length, 1);
  assert.equal(reescritaPermitidaFetch(GAME_API, cfgOn), destino);
  assert.equal(reescritaPermitidaFetch(`${GAME_API}?x=1`, cfgOn), null, "regra e exata");
  assert.equal(reescritaPermitidaFetch("https://www.geoguessr.com/api/v3/games/outra", cfgOn), null);
  assert.equal(reescritaPermitidaFetch("https://www.googlessr.com/api/v3/games/x", cfgOn), null);
});

test("fetch-intercept: panoId da requisicao sai de postData RPC, query e URL do photometa", () => {
  assert.equal(
    extrairPanoIdDaRequisicaoFetch(URL_ROTA_B, `[[[2,"${PANO}"]]]`),
    PANO,
  );
  assert.equal(extrairPanoIdDaRequisicaoFetch(ROTA_C), PANO);
  assert.equal(
    extrairPanoIdDaRequisicaoFetch("https://www.geoguessr.com/api/v3/games/fixture/state"),
    null,
  );
  assert.equal(
    extrairPanoIdDaRequisicaoFetch("https://www.geoguessr.com/api/v3/games/fixture/state", JSON.stringify({ panoId: PANO })),
    PANO,
  );
  assert.equal(
    extrairPanoIdDaRequisicaoFetch("https://www.geoguessr.com/getPanorama?panoramaId=" + PANO),
    PANO,
  );
  assert.equal(extrairPanoIdDaRequisicaoFetch(URL_ROTA_B, "postData-sem-pano"), null);
});

test("fetch-intercept: metadados da rota B (fixture com XSSI) e de JSON do jogo", () => {
  const rotaB = extrairMetadataResposta(FIXTURE_ROTA_B, { panoId: PANO });
  assert.ok(rotaB !== null);
  assert.equal(rotaB.panoId, PANO);
  assert.equal(rotaB.lat, -23.55);
  assert.equal(rotaB.lng, -46.63);
  assert.equal(rotaB.pais, "BR");
  assert.equal(rotaB.rodada, null);
  assert.equal(rotaB.origem, "rpc");
  assert.ok(rotaB.panoIds.includes(PANO));
  assert.equal(metadataTemCoordenadas(rotaB), true);

  // Sem contexto: coordenadas continuam disponiveis, panoId fica null (corpo RPC nao traz campo nomeado).
  const semCtx = extrairMetadataResposta(FIXTURE_ROTA_B);
  assert.ok(semCtx !== null);
  assert.equal(semCtx.panoId, null);
  assert.equal(semCtx.lat, -23.55);
  assert.equal(semCtx.lng, -46.63);
  assert.equal(semCtx.origem, "rpc");

  const api = extrairMetadataResposta(FIXTURE_API);
  assert.ok(api !== null);
  assert.equal(api.panoId, PANO_API);
  assert.equal(api.lat, 48.8566);
  assert.equal(api.lng, 2.3522);
  assert.equal(api.pais, "FR");
  assert.equal(api.rodada, 2);
  assert.equal(api.total, 5);
  assert.equal(api.origem, "json");
  assert.ok(api.panoIds.includes(PANO_API));

  assert.equal(extrairMetadataResposta(""), null);
  assert.equal(extrairMetadataResposta("{oops"), null);
  assert.equal(extrairMetadataResposta('{"message":"OK"}'), null);
  assert.equal(extrairMetadataResposta(" ".repeat(MAX_CORPO_FETCH + 1)), null);
  assert.equal(latValida(91), null);
  assert.equal(lngValida(-181), null);
  assert.equal(latValida("-23.5"), -23.5);
  assert.equal(latValida("abc"), null);
});

test("fetch-intercept: resposta OK de metadata prefere coordenadas sem chamar Resolver", () => {
  const meta = extrairMetadataResposta(FIXTURE_ROTA_B, { panoId: PANO });
  const quando = new Date("2026-12-25T12:00:00.000Z");
  const ok = respostaOkDeMetadata(PANO, meta, 7, quando);
  assert.ok(ok !== null);
  assert.equal(ok.v, 1);
  assert.equal(ok.reqId, 7);
  assert.equal(ok.ok, true);
  assert.equal(ok.panoId, PANO);
  assert.equal(ok.lat, -23.55);
  assert.equal(ok.lng, -46.63);
  assert.equal(ok.pais, "BR");
  assert.equal(ok.fonte, "keyless-rpc");
  assert.equal(ok.latencia_ms, 0);
  assert.equal(ok.cache, "miss");
  assert.equal(ok.confianca, CONFIANCA_METADATA_FETCH);
  assert.equal(ok.status, "OK");
  assert.equal(ok.ts, "2026-12-25T12:00:00.000Z");
  assert.equal(ok.origem, "metadata");

  assert.equal(respostaOkDeMetadata(PANO, { ...meta!, lat: null }, 7, quando), null);
  assert.equal(respostaOkDeMetadata(PANO, { ...meta!, lng: 999 }, 7, quando), null);
  assert.equal(respostaOkDeMetadata("", meta, 7, quando), null);
  assert.equal(respostaOkDeMetadata(PANO, meta, -1, quando), null);
  assert.equal(respostaOkDeMetadata(PANO, null, 7, quando), null);
});

test("fetch-intercept: urlSanitizadaFetch remove query/hash e credenciais", () => {
  assert.equal(
    urlSanitizadaFetch("https://user:senha@www.geoguessr.com/api/v3/games/x/state?token=abc#frag"),
    "https://www.geoguessr.com/api/v3/games/x/state",
  );
  assert.equal(urlSanitizadaFetch("https://example.com/a?x=1"), "https://example.com/a");
  assert.equal(urlSanitizadaFetch(""), "");
});

test("parseArgsHost: flags da Fase 2 (Fetch.enable) com defaults, validacao e ajuda", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) {
    assert.equal(padrao.args.fetchIntercept, true);
    assert.equal(padrao.args.fetchBlockTelemetry, false);
    assert.equal(padrao.args.fetchBlockScripts, false);
    assert.deepEqual(padrao.args.fetchBlockUrls, []);
    assert.equal(padrao.args.fetchRewrite, false);
    assert.deepEqual(padrao.args.fetchRewrites, {});
    assert.equal(padrao.args.fetchTimeoutMs, FETCH_HOLD_TIMEOUT_PADRAO_MS);
  }
  const cheio = parseArgsHost([
    "--fetch-block-telemetry",
    "--fetch-block-scripts",
    "--fetch-block-url",
    "https://tracker.example/collect*",
    "--fetch-block-url",
    "https://tracker.example/collect*",
    "--fetch-rewrite",
    "--fetch-rewrite-rule",
    `${GAME_API}=https://www.geoguessr.com/api/v3/games/y/state`,
    "--fetch-timeout-ms",
    "1500",
    "--no-fetch-intercept",
  ]);
  assert.equal(cheio.ok, true);
  if (cheio.ok) {
    assert.equal(cheio.args.fetchIntercept, false);
    assert.equal(cheio.args.fetchBlockTelemetry, true);
    assert.equal(cheio.args.fetchBlockScripts, true);
    assert.deepEqual(cheio.args.fetchBlockUrls, ["https://tracker.example/collect*"]);
    assert.equal(cheio.args.fetchRewrite, true);
    assert.deepEqual(cheio.args.fetchRewrites, {
      [GAME_API]: "https://www.geoguessr.com/api/v3/games/y/state",
    });
    assert.equal(cheio.args.fetchTimeoutMs, 1500);
  }
  const desliga = parseArgsHost([
    "--no-fetch-block-telemetry",
    "--no-fetch-block-scripts",
    "--no-fetch-rewrite",
  ]);
  assert.equal(desliga.ok, true);
  if (desliga.ok) {
    assert.equal(desliga.args.fetchBlockTelemetry, false);
    assert.equal(desliga.args.fetchBlockScripts, false);
    assert.equal(desliga.args.fetchRewrite, false);
  }
  for (const invalido of [
    ["--fetch-block-url"],
    ["--fetch-block-url", "*"],
    ["--fetch-block-url", "https://*/*"],
    ["--fetch-block-url", "javascript:alert(1)"],
    ["--fetch-rewrite-rule"],
    ["--fetch-rewrite-rule", "sem-igual"],
    ["--fetch-rewrite-rule", "https://evil.example/x=https://www.geoguessr.com/api/v3/games/x"],
    ["--fetch-timeout-ms", "199"],
    ["--fetch-timeout-ms", "30001"],
    ["--fetch-timeout-ms", "abc"],
    ["--fetch-timeout-ms"],
  ]) {
    const r = parseArgsHost(invalido);
    assert.equal(r.ok, false, `deveria rejeitar ${invalido.join(" ")}`);
  }
  for (const flag of [
    "--fetch-intercept",
    "--no-fetch-intercept",
    "--fetch-block-telemetry",
    "--no-fetch-block-telemetry",
    "--fetch-block-scripts",
    "--no-fetch-block-scripts",
    "--fetch-block-url",
    "--fetch-rewrite",
    "--no-fetch-rewrite",
    "--fetch-rewrite-rule",
    "--fetch-timeout-ms",
  ]) {
    assert.ok(USO_HOST.includes(flag), `ajuda cita ${flag}`);
  }
});
