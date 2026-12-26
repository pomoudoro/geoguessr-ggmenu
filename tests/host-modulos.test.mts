import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import {
  agregarTelemetria,
  celulaHeatmap,
  distanciaHaversineM,
  lerJsonlTelemetria,
  montarRegistroTelemetria,
  parseLinhaTelemetria,
  pontuacaoPlausivelM,
} from "../src/host/node-cdp/telemetry.js";
import {
  ACOES_HUB,
  acaoHubValida,
  agregarAutoplayLogs,
  agregarCliques,
  agregarDashboard,
  escreverDashboardHtml,
  gerarDashboardHtml,
  iniciarServidorDashboard,
  lerDadosDashboard,
  validarPatchConfigHub,
  validarRequisicaoHub,
} from "../src/host/node-cdp/dashboard.js";
import { enviarWebhook, urlWebhookValida, WEBHOOK_TIMEOUT_PADRAO_MS } from "../src/host/node-cdp/webhook.js";
import {
  ACOES_PONTE,
  LIMITE_CORPO_PONTE_BYTES,
  LimiteTaxaPonte,
  acaoPonteValida,
  iniciarServidorPonte,
  tokenPonteValido,
  validarRequisicaoPonte,
} from "../src/host/node-cdp/bridge.js";
import { MAX_SNAPSHOTS_PADRAO, nomeArquivoSnapshot, podarSnapshots, salvarSnapshot } from "../src/host/node-cdp/snapshots.js";
import { montarExpressaoAplicarConfigAuto, montarExpressaoCliqueDom, montarExpressaoVisibilidade } from "../src/host/node-cdp/parse.js";
import { parseArgsHost, USO_HOST } from "../src/host/node-cdp/cli.js";

function tempDir(t: TestContext, prefixo = "gg-mod-"): string {
  const dir = mkdtempSync(join(tmpdir(), prefixo));
  t.after(() => {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* limpeza best-effort */
    }
  });
  return dir;
}

// --- telemetry --------------------------------------------------------------

test("telemetria: pontuacao plausivel, distancia Haversine e celula 36x26", () => {
  assert.equal(pontuacaoPlausivelM(null), null);
  assert.equal(pontuacaoPlausivelM(-1), null);
  assert.equal(pontuacaoPlausivelM(0), 5000);
  assert.equal(pontuacaoPlausivelM(1_000_000), 2912);
  // 18.499.075 m (= 10 no expoente) -> 5000*e^-10 ~= 0.23 -> arredonda 0.
  assert.equal(pontuacaoPlausivelM(18_499_075), 0);
  assert.equal(pontuacaoPlausivelM(40_000_000), 0);
  assert.ok((pontuacaoPlausivelM(200_000) ?? 0) > 4000);
  // Haversine: mesmo ponto = 0; 1 grau de latitude ~111.195 km.
  assert.equal(distanciaHaversineM(0, 0, 0, 0), 0);
  const umGrau = distanciaHaversineM(0, 0, 1, 0);
  assert.ok(umGrau !== null && Math.abs(umGrau - 111_195) < 100);
  assert.equal(distanciaHaversineM(91, 0, 0, 0), null);
  assert.equal(distanciaHaversineM(0, 0, 0, 181), null);
  assert.equal(distanciaHaversineM(Number.NaN, 0, 0, 0), null);
  // Grade 36x26: polo norte/canto noroeste -> 0; polo sul/canto sudeste -> ultimo.
  assert.equal(celulaHeatmap(90, -180), 0);
  assert.equal(celulaHeatmap(-90, 180), 36 * 26 - 1);
  assert.equal(celulaHeatmap(0, 0), 13 * 36 + 18);
});

test("telemetria: montar/parse/ler JSONL e agregados por pais, urgencia, tempo e emojis", () => {
  const reg = montarRegistroTelemetria({
    agoraMs: Date.UTC(2026, 11, 24, 3, 0, 0),
    rodada: 2,
    panoId: "  abcdef  ",
    pais: "br",
    modo: "move",
    lat: -23.5,
    lng: -46.6,
    palpite: { lat: -23.4, lng: -46.5 },
    distanciaM: 15_000,
    urgencia: "normal",
    duracaoPalpiteMs: 5123.6,
    oponentePalpitouMs: 2000,
    emojiReacoes: 2,
    oponenteEmotes: 1.9,
    resultado: "vitoria",
  });
  assert.equal(reg.ts, "2026-12-24T03:00:00.000Z");
  assert.equal(reg.rodada, 2);
  assert.equal(reg.panoId, "abcdef");
  assert.equal(reg.pais, "BR");
  assert.equal(reg.duracaoPalpiteMs, 5124);
  assert.equal(reg.emojiReacoes, 2);
  assert.equal(reg.oponenteEmotes, 1);
  assert.ok(reg.pontuacao !== null && reg.pontuacao > 0 && reg.pontuacao < 5000);
  assert.equal(reg.distanciaM, 15_000);

  const linha = JSON.stringify(reg);
  assert.deepEqual(parseLinhaTelemetria(linha), reg);
  assert.equal(parseLinhaTelemetria(""), null);
  assert.equal(parseLinhaTelemetria("{lixo"), null);
  assert.equal(parseLinhaTelemetria("[]"), null);
  assert.equal(parseLinhaTelemetria('{"rodada":1}'), null);

  // Lixo no campo distancia/palpite nao contamina.
  const sujo = montarRegistroTelemetria({ agoraMs: 0, distanciaM: -5, palpite: { lat: Number.NaN, lng: 1 } });
  assert.equal(sujo.distanciaM, null);
  assert.equal(sujo.palpite, null);
  assert.equal(sujo.pontuacao, null);

  const registros = lerJsonlTelemetria(`${linha}\n\n{quebrado}\n${JSON.stringify({ ts: "x" })}\n`);
  assert.equal(registros.length, 2);
  assert.equal(registros[1]?.ts, "x");

  const outro = montarRegistroTelemetria({
    agoraMs: Date.UTC(2026, 11, 24, 3, 5, 0),
    rodada: 3,
    pais: "jp",
    lat: 35.6,
    lng: 139.7,
    distanciaM: 1000,
    urgencia: "pressa",
    duracaoPalpiteMs: 2000,
    emojiReacoes: 1,
    oponenteEmotes: 2,
    resultado: "derrota",
  });
  const terceiro = montarRegistroTelemetria({
    agoraMs: Date.UTC(2026, 11, 24, 3, 9, 0),
    urgencia: "emergencia",
    duracaoPalpiteMs: 25_000,
  });
  const resumo = agregarTelemetria([reg, outro, terceiro]);
  assert.equal(resumo.total, 3);
  assert.ok(resumo.pontuacaoMedia !== null);
  assert.deepEqual(resumo.urgencia, { normal: 1, pressa: 1, emergencia: 1 });
  assert.deepEqual(resumo.tempoPalpite, { ate3s: 1, de3a8s: 1, de8a20s: 0, acima20s: 1, semDado: 0 });
  assert.deepEqual(resumo.emojis, { enviados: 3, recebidos: 3 });
  const br = resumo.porPais.find((p) => p.pais === "BR");
  const jp = resumo.porPais.find((p) => p.pais === "JP");
  const semPais = resumo.porPais.find((p) => p.pais === "??");
  assert.ok(br !== undefined && jp !== undefined && semPais !== undefined);
  assert.equal(br.total, 1);
  assert.equal(br.pctProximo200km, 100);
  assert.equal(jp.pctProximo200km, 100);
  assert.equal(semPais.pontuacaoMedia, null);
  assert.equal(semPais.distanciaMediaM, null);
  assert.equal(resumo.porCelula.length, 2);
  assert.equal(resumo.porCelula[0]?.total, 1);
  assert.equal(agregarTelemetria([]).total, 0);
  assert.equal(agregarTelemetria([]).pontuacaoMedia, null);
});

// --- dashboard --------------------------------------------------------------

test("dashboard: agregadores de cliques e logs de autoplay tolerantes a lixo", () => {
  const cliques = agregarCliques(
    [
      JSON.stringify({ ts: "t1", tipo: "auto-mapa-clique", fx: 0.12345, fy: 0.5, agua: true, ajustado: true }),
      "lixo",
      JSON.stringify({ ts: "t2", tipo: "outro", fx: 1, fy: 2, agua: false }),
      "[]",
    ].join("\n"),
  );
  assert.equal(cliques.total, 2);
  assert.equal(cliques.agua, 1);
  assert.equal(cliques.ajustados, 1);
  assert.equal(cliques.ultimos.length, 2);
  assert.equal(cliques.ultimos[0]?.fx, 0.123);
  assert.equal(agregarCliques("").total, 0);

  const auto = agregarAutoplayLogs(
    [
      JSON.stringify({ evento: "decisao", estado: { partidas: 4, vitorias: 2, derrotas: 1, empates: 1 } }),
      JSON.stringify({ evento: "parada", motivo: "limite-hora" }),
      JSON.stringify({ evento: "decisao", estado: { partidas: 6, vitorias: 4, derrotas: 2, empates: 0 } }),
      "nao-json",
      "null",
    ].join("\n"),
  );
  assert.equal(auto.partidas, 6);
  assert.equal(auto.vitorias, 4);
  assert.equal(auto.derrotas, 2);
  assert.equal(auto.winrate, 66.7);
  assert.deepEqual(auto.paradas, [{ ts: "", motivo: "limite-hora" }]);
  assert.equal(agregarAutoplayLogs("").winrate, null);
});

test("dashboard: lerDadosDashboard, HTML e snapshot em disco", (t) => {
  const dir = tempDir(t);
  const logDir = join(dir, "logs");
  mkdirSync(logDir, { recursive: true });
  const reg = montarRegistroTelemetria({
    agoraMs: Date.UTC(2026, 11, 24, 4, 0, 0),
    rodada: 1,
    pais: "fr",
    lat: 48.8,
    lng: 2.3,
    distanciaM: 500,
    urgencia: "normal",
    duracaoPalpiteMs: 4000,
    resultado: "vitoria",
  });
  writeFileSync(join(logDir, "telemetria.jsonl"), `${JSON.stringify(reg)}\n`, "utf8");
  writeFileSync(
    join(logDir, "mapa-heatmap.json"),
    JSON.stringify({ colunas: 36, linhas: 26, total: 7, totalAguaEvitada: 3, celulas: new Array(36 * 26).fill(0).map((_, i) => (i === 5 ? 7 : 0)) }),
    "utf8",
  );
  writeFileSync(
    join(logDir, "mapa-cliques.jsonl"),
    `${JSON.stringify({ ts: "t", tipo: "auto-mapa-clique", fx: 0.5, fy: 0.5, agua: true })}\n`,
    "utf8",
  );
  writeFileSync(
    join(logDir, "autoplay-2026-12-24T01-00-00-000Z.jsonl"),
    `${JSON.stringify({ evento: "decisao", estado: { partidas: 3, vitorias: 2, derrotas: 1, empates: 0 } })}\n`,
    "utf8",
  );
  const dados = lerDadosDashboard(logDir, 1_700_000_000_000);
  assert.equal(dados.telemetria.total, 1);
  assert.equal(dados.heatmap.total, 7);
  assert.equal(dados.heatmap.totalAguaEvitada, 3);
  assert.equal(dados.heatmap.celulas[5], 7);
  assert.equal(dados.cliques.total, 1);
  assert.equal(dados.autoplay.partidas, 3);
  assert.equal(dados.autoplay.winrate, 66.7);
  assert.equal(dados.rodadas.length, 1);
  assert.equal(dados.geradoEm, new Date(1_700_000_000_000).toISOString());

  const html = gerarDashboardHtml(dados);
  assert.match(html, /<html/i);
  assert.match(html, /FR/);
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+href=/i);

  // Heatmap invalido vira grade zerada; logDir inexistente nao explode.
  const vazio = agregarDashboard({ heatmap: { colunas: 10, linhas: 10, celulas: [] }, agoraMs: 0 });
  assert.equal(vazio.heatmap.colunas, 36);
  assert.equal(vazio.heatmap.celulas.length, 36 * 26);
  assert.equal(lerDadosDashboard(join(dir, "nao-existe"), 0).telemetria.total, 0);

  const destino = join(dir, "out", "dashboard.html");
  assert.equal(escreverDashboardHtml(logDir, destino, 123), destino);
  assert.match(readFileSync(destino, "utf8"), /FR/);
});

test("dashboard: servidor HTTP local serve HTML, /api/dados e heatmap ao vivo", async (t) => {
  const dir = tempDir(t);
  writeFileSync(
    join(dir, "telemetria.jsonl"),
    `${JSON.stringify(montarRegistroTelemetria({ agoraMs: 1000, pais: "de", lat: 52.5, lng: 13.4, distanciaM: 250, urgencia: "normal" }))}\n`,
    "utf8",
  );
  const srv = await iniciarServidorDashboard({ logDir: dir, porta: 0 });
  t.after(async () => {
    await srv.fechar();
  });
  assert.equal(srv.url, `http://127.0.0.1:${srv.porta}/`);
  const rHtml = await fetch(srv.url);
  assert.equal(rHtml.status, 200);
  assert.match(rHtml.headers.get("content-type") ?? "", /text\/html/);
  assert.match(await rHtml.text(), /<html/i);
  const rApi = await fetch(`${srv.url}api/dados`);
  assert.equal(rApi.status, 200);
  const dados = (await rApi.json()) as { telemetria: { total: number; porPais: Array<{ pais: string }> } };
  assert.equal(dados.telemetria.total, 1);
  assert.equal(dados.telemetria.porPais[0]?.pais, "DE");
  // Ao vivo: novo registro aparece na proxima requisicao sem reiniciar.
  writeFileSync(
    join(dir, "telemetria.jsonl"),
    `${JSON.stringify(montarRegistroTelemetria({ agoraMs: 2000, pais: "de", lat: 52.5, lng: 13.4, distanciaM: 250 }))}\n` +
      `${JSON.stringify(montarRegistroTelemetria({ agoraMs: 3000, pais: "it", lat: 41.9, lng: 12.5, distanciaM: 300 }))}\n`,
    "utf8",
  );
  const dados2 = (await (await fetch(`${srv.url}api/dados`)).json()) as { telemetria: { total: number } };
  assert.equal(dados2.telemetria.total, 2);
  const rHeat = await fetch(`${srv.url}mapa-heatmap.json`);
  assert.equal(rHeat.status, 200);
  assert.equal(((await rHeat.json()) as { colunas: number }).colunas, 36);
  assert.equal((await fetch(`${srv.url}nada`)).status, 404);
  assert.equal((await fetch(`${srv.url}api/dados`, { method: "POST" })).status, 405);
  await assert.rejects(() => iniciarServidorDashboard({ logDir: dir, porta: 70000 }));
});

test("hub: allow-list, validacao pura e patch de config estrito", () => {
  assert.deepEqual([...ACOES_HUB], [
    "status",
    "logs",
    "autoplay-on",
    "autoplay-off",
    "pausar",
    "retomar",
    "config",
    "emoji",
    "ws-send",
    "update-check",
    "update-instalar",
    "update-rollback",
    "remote-config-refresh",
    "ocr-on",
    "ocr-off",
    "ia-on",
    "ia-off",
    "geoclip-install",
    "geoclip-remove",
  ]);
  assert.equal(acaoHubValida("status"), true);
  assert.equal(acaoHubValida("ocr-on"), true);
  assert.equal(acaoHubValida("geoclip-install"), true);
  assert.equal(acaoHubValida("exec"), false);
  assert.equal(acaoHubValida(1), false);

  const base = {
    metodo: "POST",
    corpo: JSON.stringify({ acao: "status" }),
    cabecalhos: { "x-bridge-token": "abc" },
    token: "abc",
    limite: new LimiteTaxaPonte(10, 60_000, () => 0),
  };
  assert.equal((validarRequisicaoHub({ ...base, metodo: "GET" }) as { status: number }).status, 405);
  assert.equal((validarRequisicaoHub({ ...base, bytes: 4097 }) as { status: number }).status, 413);
  assert.equal((validarRequisicaoHub({ ...base, cabecalhos: {} }) as { status: number }).status, 401);
  assert.equal((validarRequisicaoHub({ ...base, corpo: "{oops" }) as { status: number }).status, 400);
  assert.equal((validarRequisicaoHub({ ...base, corpo: "[]" }) as { status: number }).status, 400);
  assert.equal((validarRequisicaoHub({ ...base, corpo: '{"acao":"exec"}' }) as { status: number }).status, 400);
  assert.deepEqual(validarRequisicaoHub(base), { ok: true, acao: "status", dados: { acao: "status" } });
  assert.equal(validarRequisicaoHub({ ...base, token: null, cabecalhos: {} }).ok, true);
  const limitado = new LimiteTaxaPonte(1, 60_000, () => 0);
  assert.equal(validarRequisicaoHub({ ...base, limite: limitado }).ok, true);
  assert.equal((validarRequisicaoHub({ ...base, limite: limitado }) as { status: number }).status, 429);

  const ok = validarPatchConfigHub({
    preset: "legit",
    play: { mode: "team", legit: true, legit_mode: "partidas", legit_cada: 20, max_hour: 60, cooldown_s: 0, max_loss: 0, requeue: false },
    human: { on: true, perfil: "nmpz" },
    custom: { on: true, mode: "gg", chance: 100, cooldown_s: 5 },
    auto: { pin: true, submit: false, only_move: true, delay: 3000, jitter: 0 },
    cfg: { lang: "en", streamer: true, injecao: false, card: false },
    lixo: 1,
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.patch.preset, "legit");
    assert.equal(ok.patch.play?.legit_cada, 20);
    assert.equal(ok.patch.human?.perfil, "nmpz");
    assert.equal(ok.patch.custom?.mode, "gg");
    assert.equal(ok.patch.auto?.delay, 3000);
    assert.equal(ok.patch.cfg?.lang, "en");
    assert.equal(ok.patch.cfg?.injecao, false);
    assert.equal(ok.patch.cfg?.card, false);
  }
  assert.equal(validarPatchConfigHub({ preset: "outro" }).ok, false);
  assert.equal(validarPatchConfigHub({ play: "x" }).ok, false);
  assert.equal(validarPatchConfigHub({ play: { mode: "duo" } }).ok, false);
  const daily = validarPatchConfigHub({ play: { mode: "daily" } });
  assert.equal(daily.ok, true);
  if (daily.ok) assert.equal(daily.patch.play?.mode, "daily");
  assert.equal(validarPatchConfigHub({ play: { legit_cada: 0 } }).ok, false);
  assert.equal(validarPatchConfigHub({ play: { legit_cada: 21 } }).ok, false);
  assert.equal(validarPatchConfigHub({ play: { legit_cada: 1.5 } }).ok, false);
  assert.equal(validarPatchConfigHub({ play: { legit: "true" } }).ok, false);
  assert.equal(validarPatchConfigHub({ human: { perfil: "turbo" } }).ok, false);
  assert.equal(validarPatchConfigHub({ custom: { chance: 101 } }).ok, false);
  assert.equal(validarPatchConfigHub({ custom: { cooldown_s: 4 } }).ok, false);
  assert.equal(validarPatchConfigHub({ auto: { delay: 3001 } }).ok, false);
  assert.equal(validarPatchConfigHub({ auto: { jitter: -1 } }).ok, false);
  assert.equal(validarPatchConfigHub({ cfg: { lang: "es" } }).ok, true);
  assert.equal(validarPatchConfigHub({ cfg: { lang: "fr" } }).ok, true);
  assert.equal(validarPatchConfigHub({ cfg: { lang: "de" } }).ok, true);
  assert.equal(validarPatchConfigHub({ cfg: { lang: "it" } }).ok, false);
  assert.equal(validarPatchConfigHub({ cfg: { streamer: 1 } }).ok, false);
  assert.equal(validarPatchConfigHub({ cfg: { injecao: true } }).ok, true);
  assert.equal(validarPatchConfigHub({ cfg: { injecao: false } }).ok, true);
  assert.equal(validarPatchConfigHub({ cfg: { injecao: "false" } }).ok, false);
  assert.equal(validarPatchConfigHub({ cfg: { card: true } }).ok, true);
  assert.equal(validarPatchConfigHub({ cfg: { card: false } }).ok, true);
  assert.equal(validarPatchConfigHub({ cfg: { card: "false" } }).ok, false);
  // Preset competitivo (opt-in) e modo de fila ranqueada aceitos pelo hub.
  const comp = validarPatchConfigHub({ preset: "competitive" });
  assert.equal(comp.ok, true);
  if (comp.ok) assert.equal(comp.patch.preset, "competitive");
  const compPlay = validarPatchConfigHub({ play: { mode: "competitive", max_hour: 3, cooldown_s: 60, max_loss: 3 } });
  assert.equal(compPlay.ok, true);
  if (compPlay.ok) {
    assert.equal(compPlay.patch.play?.mode, "competitive");
    assert.equal(compPlay.patch.play?.max_hour, 3);
  }
  assert.equal(validarPatchConfigHub({ play: { mode: "competitive", max_hour: 61 } }).ok, false);
  assert.equal(validarPatchConfigHub({}).ok, true);
});

test("hub: dashboard POST /api/hub executa acoes com token/rate limit e HTML tem a central", async (t) => {
  const dir = tempDir(t);
  const chamadas: Array<{ acao: string; dados: Record<string, unknown> }> = [];
  const srv = await iniciarServidorDashboard({
    logDir: dir,
    porta: 0,
    token: "tok123",
    maxPorMinuto: 20,
    aoAcao: (acao, dados) => {
      chamadas.push({ acao, dados });
      if (acao === "config" && dados.play === "explode") throw new Error("boom");
      return { eco: acao };
    },
  });
  t.after(async () => {
    await srv.fechar();
  });
  const headers = { "content-type": "application/json", "x-bridge-token": "tok123" };
  const html = await (await fetch(srv.url)).text();
  assert.match(html, /id="hub"/);
  assert.match(html, /\/api\/hub/);
  assert.match(html, /id="hubWsEmote"/);
  assert.match(html, /id="hubEnviarWs"/);
  assert.ok(html.includes('hub("ws-send"'), "botao ws-send chama a acao do hub");
  assert.match(html, /id="hubEmote"/);
  assert.match(html, /data-hub-campo="injecao"/);
  assert.match(html, /injecao: val\("injecao"\) === true/);
  assert.match(html, /data-hub-campo="card"/);
  assert.match(html, /card: val\("card"\) === true/);
  assert.match(html, /hubSet\("card", res\.card !== false\)/);

  assert.equal((await fetch(`${srv.url}api/hub`)).status, 405);
  const semToken = await fetch(`${srv.url}api/hub`, { method: "POST", headers: { "content-type": "application/json" }, body: '{"acao":"status"}' });
  assert.equal(semToken.status, 401);
  assert.equal(((await semToken.json()) as { ok: boolean }).ok, false);

  const ok = await fetch(`${srv.url}api/hub`, { method: "POST", headers, body: JSON.stringify({ acao: "status" }) });
  assert.equal(ok.status, 200);
  const j = (await ok.json()) as { ok: boolean; acao: string; resultado: { eco: string } };
  assert.equal(j.ok, true);
  assert.equal(j.acao, "status");
  assert.equal(j.resultado.eco, "status");

  const cfg = await fetch(`${srv.url}api/hub`, {
    method: "POST",
    headers,
    body: JSON.stringify({ acao: "config", play: { on: true, mode: "solo" } }),
  });
  assert.equal(cfg.status, 200);
  assert.deepEqual(chamadas[1], { acao: "config", dados: { acao: "config", play: { on: true, mode: "solo" } } });

  const invalida = await fetch(`${srv.url}api/hub`, { method: "POST", headers, body: JSON.stringify({ acao: "exec" }) });
  assert.equal(invalida.status, 400);
  const grande = JSON.stringify({ acao: "status", lixo: "x".repeat(5000) });
  let statusGrande = 0;
  try {
    statusGrande = (await fetch(`${srv.url}api/hub`, { method: "POST", headers, body: grande })).status;
  } catch {
    statusGrande = 413;
  }
  assert.equal(statusGrande, 413);
  const falha = await fetch(`${srv.url}api/hub`, {
    method: "POST",
    headers,
    body: JSON.stringify({ acao: "config", play: "explode" }),
  });
  assert.equal(falha.status, 500);
  assert.equal(((await falha.json()) as { ok: boolean }).ok, false);

  const semHub = await iniciarServidorDashboard({ logDir: dir, porta: 0 });
  t.after(async () => {
    await semHub.fechar();
  });
  const r503 = await fetch(`${semHub.url}api/hub`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ acao: "status" }),
  });
  assert.equal(r503.status, 503);
  assert.deepEqual(await r503.json(), { ok: false, erro: "hub indisponivel" });
});

// --- webhook ----------------------------------------------------------------

test("webhook: validacao de URL e POST JSON com sucesso, HTTP ruim, erro de rede e timeout", async () => {
  assert.equal(urlWebhookValida("https://discord.com/api/webhooks/1/x"), true);
  assert.equal(urlWebhookValida("http://127.0.0.1:9000/hook"), true);
  assert.equal(urlWebhookValida("ftp://example.com"), false);
  assert.equal(urlWebhookValida(""), false);
  assert.equal(urlWebhookValida(42), false);
  assert.equal(WEBHOOK_TIMEOUT_PADRAO_MS, 5000);

  let visto: { url: string; init: RequestInit | undefined } | null = null;
  const ok = await enviarWebhook(
    "http://127.0.0.1:9999/hook",
    { evento: "autoplay-parada", motivo: "limite-hora" },
    {
      fetchImpl: (async (url: RequestInfo | URL, init?: RequestInit) => {
        visto = { url: String(url), init };
        return new Response(null, { status: 204 });
      }) as typeof fetch,
    },
  );
  assert.deepEqual(ok, { ok: true, status: 204, erro: null });
  assert.ok(visto !== null);
  assert.equal((visto as { url: string }).url, "http://127.0.0.1:9999/hook");
  assert.equal((visto as { init: RequestInit | undefined }).init?.method, "POST");
  assert.equal(JSON.parse(String((visto as { init: RequestInit | undefined }).init?.body)).evento, "autoplay-parada");

  const http500 = await enviarWebhook(
    "http://127.0.0.1:9999/hook",
    {},
    { fetchImpl: (async () => new Response("erro", { status: 500 })) as typeof fetch },
  );
  assert.deepEqual(http500, { ok: false, status: 500, erro: "HTTP 500" });

  const rede = await enviarWebhook(
    "http://127.0.0.1:9999/hook",
    {},
    {
      fetchImpl: (async () => {
        throw new Error("connect ECONNREFUSED");
      }) as typeof fetch,
    },
  );
  assert.equal(rede.ok, false);
  assert.equal(rede.status, null);
  assert.match(rede.erro ?? "", /ECONNREFUSED/);

  const timeout = await enviarWebhook(
    "http://127.0.0.1:9999/hook",
    {},
    { timeoutMs: 25, fetchImpl: (() => new Promise(() => undefined)) as typeof fetch },
  );
  assert.deepEqual(timeout, { ok: false, status: null, erro: "timeout" });

  const invalida = await enviarWebhook("ftp://x", {});
  assert.deepEqual(invalida, { ok: false, status: null, erro: "url invalida" });
});

// --- bridge -----------------------------------------------------------------

test("ponte: allow-list, rate limit, token e validacao pura", () => {
  assert.deepEqual([...ACOES_PONTE], ["emoji", "ws-send", "pausar", "retomar", "status"]);
  assert.equal(LIMITE_CORPO_PONTE_BYTES, 4096);
  assert.equal(acaoPonteValida("emoji"), true);
  assert.equal(acaoPonteValida("ws-send"), true);
  assert.equal(acaoPonteValida("exec"), false);
  assert.equal(acaoPonteValida(1), false);

  let agora = 1000;
  const limite = new LimiteTaxaPonte(2, 60_000, () => agora);
  assert.equal(limite.permitir(), true);
  assert.equal(limite.permitir(), true);
  assert.equal(limite.permitir(), false);
  agora += 60_000;
  assert.equal(limite.permitir(), true);

  assert.equal(tokenPonteValido({}, null), true);
  assert.equal(tokenPonteValido({}, ""), true);
  assert.equal(tokenPonteValido({}, "segredo"), false);
  assert.equal(tokenPonteValido({ "x-bridge-token": "segredo" }, "segredo"), true);
  assert.equal(tokenPonteValido({ authorization: "Bearer segredo" }, "segredo"), true);
  assert.equal(tokenPonteValido({ authorization: "Bearer outro" }, "segredo"), false);

  const base = {
    metodo: "POST",
    corpo: JSON.stringify({ acao: "emoji", emote: "gg" }),
    cabecalhos: {},
    token: "abc",
    limite,
  };
  assert.equal(validarRequisicaoPonte({ ...base, metodo: "GET" }).ok, false);
  assert.equal((validarRequisicaoPonte({ ...base, metodo: "GET" }) as { status: number }).status, 405);
  assert.equal((validarRequisicaoPonte({ ...base, bytes: 4097 }) as { status: number }).status, 413);
  assert.equal((validarRequisicaoPonte({ ...base, cabecalhos: {} }) as { status: number }).status, 401);
  const ok = validarRequisicaoPonte({ ...base, cabecalhos: { authorization: "Bearer abc" } });
  assert.deepEqual(ok, { ok: true, acao: "emoji", dados: { acao: "emoji", emote: "gg" } });
  const lim = new LimiteTaxaPonte(5, 60_000, () => 0);
  assert.equal((validarRequisicaoPonte({ ...base, cabecalhos: { "x-bridge-token": "abc" }, limite: lim }).ok), true);
  assert.equal(lim.permitir(), true);
  assert.equal(
    (validarRequisicaoPonte({ ...base, corpo: "{nao json", cabecalhos: { "x-bridge-token": "abc" }, limite: lim }) as { status: number }).status,
    400,
  );
  const limJson = new LimiteTaxaPonte(50, 60_000, () => 0);
  assert.equal(
    (validarRequisicaoPonte({ ...base, corpo: "[]", cabecalhos: { "x-bridge-token": "abc" }, limite: limJson }) as { status: number }).status,
    400,
  );
  assert.equal(
    (validarRequisicaoPonte({ ...base, corpo: '{"acao":"exec"}', cabecalhos: { "x-bridge-token": "abc" }, limite: limJson }) as { status: number }).status,
    400,
  );
  const limRate = new LimiteTaxaPonte(1, 60_000, () => 0);
  assert.equal(validarRequisicaoPonte({ ...base, cabecalhos: { "x-bridge-token": "abc" }, limite: limRate }).ok, true);
  assert.equal((validarRequisicaoPonte({ ...base, cabecalhos: { "x-bridge-token": "abc" }, limite: limRate }) as { status: number }).status, 429);
});

test("ponte: servidor HTTP em 127.0.0.1 executa acoes, exige token e loga", async (t) => {
  const chamadas: Array<{ acao: string; dados: Record<string, unknown> }> = [];
  const logs: Array<Record<string, unknown>> = [];
  const srv = await iniciarServidorPonte({
    porta: 0,
    token: "tok123",
    aoAcao: (acao, dados) => {
      chamadas.push({ acao, dados });
      return { eco: acao };
    },
    aoLog: (linha) => logs.push(linha),
    maxPorMinuto: 20,
  });
  t.after(async () => {
    await srv.fechar();
  });
  assert.equal(srv.url, `http://127.0.0.1:${srv.porta}/`);
  const headers = { "content-type": "application/json", "x-bridge-token": "tok123" };

  const r0 = await fetch(`${srv.url}status`, { headers: { authorization: "Bearer tok123" } });
  assert.equal(r0.status, 200);
  const j0 = (await r0.json()) as { ok: boolean; acao: string; resultado: { eco: string } };
  assert.equal(j0.ok, true);
  assert.equal(j0.acao, "status");
  assert.equal(j0.resultado.eco, "status");

  const r1 = await fetch(`${srv.url}acao`, { method: "POST", headers, body: JSON.stringify({ acao: "emoji", emote: "gg" }) });
  assert.equal(r1.status, 200);
  const j1 = (await r1.json()) as { ok: boolean; resultado: { eco: string } };
  assert.equal(j1.ok, true);
  assert.equal(j1.resultado.eco, "emoji");
  assert.deepEqual(chamadas, [
    { acao: "status", dados: {} },
    { acao: "emoji", dados: { acao: "emoji", emote: "gg" } },
  ]);
  assert.ok(logs.some((l) => l.evento === "ponte-acao" && l.acao === "emoji" && l.ok === true));

  // Sem token -> 401; token errado -> 401; acao fora da allow-list -> 400; corpo grande -> 413.
  assert.equal((await fetch(`${srv.url}acao`, { method: "POST", headers: { "content-type": "application/json" }, body: '{"acao":"status"}' })).status, 401);
  assert.equal((await fetch(`${srv.url}status`)).status, 401);
  assert.equal(
    (await fetch(`${srv.url}acao`, { method: "POST", headers, body: JSON.stringify({ acao: "exec" }) })).status,
    400,
  );
  const grande = JSON.stringify({ acao: "status", lixo: "x".repeat(5000) });
  let statusGrande = 0;
  try {
    statusGrande = (await fetch(`${srv.url}acao`, { method: "POST", headers, body: grande })).status;
  } catch {
    statusGrande = 413; // req.destroy() pode derrubar a conexao antes da resposta
  }
  assert.equal(statusGrande, 413);
  assert.equal((await fetch(`${srv.url}desconhecido`, { method: "POST", headers, body: "{}" })).status, 404);
  assert.equal((await fetch(`${srv.url}acao`, { headers })).status, 405);
  await assert.rejects(() => iniciarServidorPonte({ porta: 70000, aoAcao: () => null }));
});

// --- snapshots --------------------------------------------------------------

test("snapshots: nome, gravacao PNG+JSON, validacao e poda por quantidade", (t) => {
  const dir = tempDir(t);
  assert.equal(nomeArquivoSnapshot(Date.UTC(2026, 11, 24, 5, 6, 7), 3, "inicio!?"), "snap-20261224-050607-r3-inicio");
  assert.equal(nomeArquivoSnapshot(Date.UTC(2026, 11, 24, 5, 6, 7), null, "fim-partida"), "snap-20261224-050607-r--fim-partida");
  assert.equal(MAX_SNAPSHOTS_PADRAO, 30);
  assert.deepEqual(podarSnapshots(join(dir, "nao-existe"), 5), []);

  // 1x1 PNG valido em base64.
  const png1x1 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const r = salvarSnapshot(dir, {
    agoraMs: Date.UTC(2026, 11, 24, 5, 0, 0),
    rodada: 2,
    tipo: "inicio",
    pngBase64: png1x1,
    meta: { panoId: "abc", resultado: null },
  });
  assert.equal(r.ok, true);
  assert.ok(r.png !== null && existsSync(r.png));
  assert.ok(r.meta !== null && existsSync(r.meta));
  const bytes = readFileSync(r.png as string);
  assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const side = JSON.parse(readFileSync(r.meta as string, "utf8")) as Record<string, unknown>;
  assert.equal(side.panoId, "abc");
  assert.equal(side.rodada, 2);
  assert.equal(side.tipo, "inicio");
  assert.equal(side.bytes, bytes.length);

  assert.equal(salvarSnapshot(dir, { pngBase64: "" }).ok, false);
  assert.equal(salvarSnapshot(dir, { pngBase64: "!!!nao-base64!!!" }).motivo, "base64 invalido");
  assert.equal(
    salvarSnapshot(dir, { agoraMs: Date.UTC(2026, 11, 24, 4, 0, 0), pngBase64: "AAAA", max: 1 }).ok,
    true,
  );

  // Poda: grava mais 3 com max=2 e sobra os 2 mais recentes (pares png+json).
  for (let i = 0; i < 3; i++) {
    const res = salvarSnapshot(dir, {
      agoraMs: Date.UTC(2026, 11, 24, 6, 0, i),
      rodada: i,
      tipo: "rodada",
      pngBase64: png1x1,
      max: 2,
    });
    assert.equal(res.ok, true);
  }
  const restantes = readdirSync(dir).filter((f) => f.endsWith(".png"));
  assert.equal(restantes.length, 2);
  assert.ok(restantes.every((f) => f.includes("20261224-06000")));
  const jsons = readdirSync(dir).filter((f) => f.endsWith(".json"));
  assert.equal(jsons.length, 2);
});

// --- parse: fallback DOM, visibilidade e cfg streamer -----------------------

test("parse: expressoes de clique DOM, visibilidade e cfg streamer", () => {
  const exp = montarExpressaoCliqueDom(123.6, 456.2);
  assert.match(exp, /elementFromPoint\(x, y\)/);
  assert.match(exp, /const x = 124, y = 456;/);
  assert.match(exp, /pointerdown/);
  assert.match(exp, /click/);
  const vis = montarExpressaoVisibilidade();
  assert.match(vis, /document\.hidden/);
  assert.match(vis, /visibilityState/);
  assert.match(vis, /hasFocus/);
  const cfg = montarExpressaoAplicarConfigAuto(
    { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 },
    undefined,
    undefined,
    undefined,
    { streamer: true },
  );
  assert.match(cfg, /cfg: \{"streamer":true\}/);
  const cfgInj = montarExpressaoAplicarConfigAuto(
    { pin: false, submit: false, only_move: true, delay: 400, jitter: 120 },
    undefined,
    undefined,
    undefined,
    { streamer: false, lang: "pt", injecao: false, card: false },
  );
  assert.match(cfgInj, /"injecao":false/);
  assert.match(cfgInj, /"card":false/);
  const semCfg = montarExpressaoAplicarConfigAuto({ pin: false, submit: false, only_move: true, delay: 400, jitter: 120 });
  assert.doesNotMatch(semCfg, /"cfg"/);
});

// --- CLI: novas flags -------------------------------------------------------

test("cli host: flags novas de streamer, webhook, ponte, dashboard, snapshots e data-dir", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (!padrao.ok) return;
  assert.equal(padrao.args.streamer, false);
  assert.equal(padrao.args.webhookUrl, null);
  assert.equal(padrao.args.bridgePort, 0);
  assert.equal(padrao.args.bridgeToken, null);
  assert.equal(padrao.args.dashboardPort, 0);
  assert.equal(padrao.args.snapshots, false);
  assert.equal(padrao.args.dataDir, "data");
  assert.equal(padrao.args.injecao, true);
  assert.equal(padrao.args.card, true);

  const cheio = parseArgsHost([
    "--streamer",
    "--webhook-url", "http://127.0.0.1:9000/hook",
    "--bridge-port", "8787",
    "--bridge-token", "segredo-123",
    "--dashboard-port", "8765",
    "--snapshots",
    "--data-dir", "data-teste",
  ]);
  assert.equal(cheio.ok, true);
  if (!cheio.ok) return;
  assert.equal(cheio.args.streamer, true);
  assert.equal(cheio.args.webhookUrl, "http://127.0.0.1:9000/hook");
  assert.equal(cheio.args.bridgePort, 8787);
  assert.equal(cheio.args.bridgeToken, "segredo-123");
  assert.equal(cheio.args.dashboardPort, 8765);
  assert.equal(cheio.args.snapshots, true);
  assert.equal(cheio.args.dataDir, "data-teste");

  const desliga = parseArgsHost(["--streamer", "--no-streamer", "--snapshots", "--no-snapshots", "--no-injecao", "--injecao", "--no-card", "--card"]);
  assert.equal(desliga.ok, true);
  if (desliga.ok) {
    assert.equal(desliga.args.streamer, false);
    assert.equal(desliga.args.snapshots, false);
    assert.equal(desliga.args.injecao, true, "ultima flag vence");
    assert.equal(desliga.args.card, true, "ultima flag vence");
  }
  const semInjecao = parseArgsHost(["--no-injecao"]);
  assert.equal(semInjecao.ok, true);
  if (semInjecao.ok) assert.equal(semInjecao.args.injecao, false);
  const semCard = parseArgsHost(["--no-card"]);
  assert.equal(semCard.ok, true);
  if (semCard.ok) assert.equal(semCard.args.card, false);
  assert.match(USO_HOST, /--injecao \/ --no-injecao/);
  assert.match(USO_HOST, /--card \/ --no-card/);
  const erros: string[][] = [
    ["--webhook-url", "ftp://x"],
    ["--webhook-url"],
    ["--bridge-port", "70000"],
    ["--bridge-port", "abc"],
    ["--bridge-token", "com espaco"],
    ["--dashboard-port", "70000"],
    ["--data-dir", ""],
    ["--data-dir"],
  ];
  for (const argv of erros) {
    const r = parseArgsHost(argv);
    assert.equal(r.ok, false, `esperava erro para ${argv.join(" ")}`);
  }
});

test("hub human S3: valida range e sessao e rejeita fora de faixa", () => {
  const ok = validarPatchConfigHub({
    human: {
      on: true, perfil: "move", offset: false, mouse: true, actions: false, max_daily: 12,
      range: "custom", range_min: 1500, range_max: 4200, janela_inicio: 8, janela_fim: 22,
      fadiga_apos: 5, max_derrotas: 4, pausa_min: 10, pausa_max: 30,
      pausa_longa_min: 60, pausa_longa_max: 180, pausa_longa_apos: 6,
    },
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.patch.human?.range, "custom");
    assert.equal(ok.patch.human?.range_min, 1500);
    assert.equal(ok.patch.human?.offset, false);
    assert.equal(ok.patch.human?.pausa_longa_apos, 6);
  }
  for (const invalido of [
    { human: { range: "extremo" } },
    { human: { range_min: 5001 } },
    { human: { janela_fim: 25 } },
    { human: { max_derrotas: 0 } },
    { human: { pausa_longa_apos: 0 } },
    { human: { offset: "sim" } },
  ]) {
    assert.equal(validarPatchConfigHub(invalido).ok, false, JSON.stringify(invalido));
  }
});
