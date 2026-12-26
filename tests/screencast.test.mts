import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { parseArgsHost, USO_HOST } from "../src/host/node-cdp/cli.js";
import { iniciarHost } from "../src/host/node-cdp/host.js";
import { HOOK_BINDING } from "../src/host/node-cdp/parse.js";
import type { OcrLocal, ResultadoOcr } from "../src/host/node-cdp/ocr.js";
import {
  codificarPng,
  decodificarPng,
  recortarImagem,
  recortarPngCentro,
  type ImagemRgba,
} from "../src/host/node-cdp/png.js";
import {
  SCREENCAST_PADRAO,
  ScreencastLocal,
  normalizarConfigScreencast,
  type CdpScreencast,
} from "../src/host/node-cdp/screencast.js";
import type { Resolver } from "../src/resolver/resolver.js";
import type { RespostaResolve, RequisicaoResolve } from "../src/resolver/contract.js";
import { FakeCdpServer, aguardar, type ComandoCdp, type RespostaCdp } from "./helpers/fake-cdp.mjs";

const CANONICO = "8gzc_5BP-ACBDvCSGoGFkw";
const CANONICO2 = "KrdwoN2_7cY6VsTXz-415w";
const HOOKS_BUNDLE = readFileSync("dist/host/hooks/hooks.js", "utf8");
const URL_DUELO = "https://www.geoguessr.com/duels";

function imagemTeste(width: number, height: number): ImagemRgba {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      data[p] = (x * 3 + y) % 256;
      data[p + 1] = (x + y * 5) % 256;
      data[p + 2] = (x * 7 + y * 11) % 256;
      data[p + 3] = 255;
    }
  }
  return { width, height, data };
}

interface ChamadaCdp {
  method: string;
  params: Record<string, unknown>;
  sessionId: string | undefined;
  timeoutMs: number | undefined;
}

function cdpFalso(
  respostas: Record<string, { error?: { message?: string } } | Error> = {},
): { cdp: CdpScreencast; chamadas: ChamadaCdp[] } {
  const chamadas: ChamadaCdp[] = [];
  const cdp: CdpScreencast = {
    enviarBruto: async (method, params = {}, sessionId, timeoutMs) => {
      chamadas.push({ method, params: { ...params }, sessionId, timeoutMs });
      const r = respostas[method];
      if (r instanceof Error) throw r;
      return r ?? {};
    },
  };
  return { cdp, chamadas };
}

test("screencast: normalizacao de config limita faixas e aceita defaults", () => {
  assert.deepEqual({ ...normalizarConfigScreencast() }, { ...SCREENCAST_PADRAO });
  assert.deepEqual({ ...normalizarConfigScreencast(null) }, { ...SCREENCAST_PADRAO });
  assert.deepEqual({ ...normalizarConfigScreencast({}) }, { ...SCREENCAST_PADRAO });

  const cheia = normalizarConfigScreencast({
    formato: "jpeg",
    qualidade: 0,
    maxWidth: 9999,
    maxHeight: -5,
    everyNthFrame: 999,
    maxIdadeMs: 1,
    recorte: false,
  });
  assert.equal(cheia.formato, "jpeg");
  assert.equal(cheia.qualidade, 1);
  assert.equal(cheia.maxWidth, 1920);
  assert.equal(cheia.maxHeight, 240);
  assert.equal(cheia.everyNthFrame, 60);
  assert.equal(cheia.maxIdadeMs, 150);
  assert.equal(cheia.recorte, false);

  const outra = normalizarConfigScreencast({
    formato: "gif" as never,
    qualidade: 500,
    maxWidth: 1,
    maxHeight: 9999,
    everyNthFrame: 0,
    maxIdadeMs: 99999,
  });
  assert.equal(outra.formato, "png");
  assert.equal(outra.qualidade, 100);
  assert.equal(outra.maxWidth, 320);
  assert.equal(outra.maxHeight, 1080);
  assert.equal(outra.everyNthFrame, 1);
  assert.equal(outra.maxIdadeMs, 5000);
  assert.equal(outra.recorte, true);

  const lixo = normalizarConfigScreencast({
    qualidade: "abc" as never,
    maxWidth: Number.NaN,
    maxHeight: Number.POSITIVE_INFINITY,
    everyNthFrame: "7" as never,
    maxIdadeMs: "250" as never,
  });
  assert.equal(lixo.qualidade, SCREENCAST_PADRAO.qualidade);
  assert.equal(lixo.maxWidth, SCREENCAST_PADRAO.maxWidth);
  assert.equal(lixo.maxHeight, SCREENCAST_PADRAO.maxHeight);
  assert.equal(lixo.everyNthFrame, 7);
  assert.equal(lixo.maxIdadeMs, 250);
});

test("png: codifica/decodifica RGBA sem perdas e recorta o centro com fallback", () => {
  const original = imagemTeste(40, 40);
  const png = codificarPng(original);
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const lido = decodificarPng(png);
  assert.ok(lido !== null);
  assert.equal(lido?.width, 40);
  assert.equal(lido?.height, 40);
  assert.deepEqual(Buffer.from(lido?.data ?? []), Buffer.from(original.data));

  const recorte = recortarPngCentro(png, 0.25, 0.25, 0.5, 0.5);
  assert.notEqual(recorte, png, "recorte gera novo PNG");
  const imagemRecorte = decodificarPng(recorte);
  const esperado = recortarImagem(original, 10, 10, 20, 20);
  assert.ok(imagemRecorte !== null && esperado !== null);
  assert.equal(imagemRecorte?.width, 20);
  assert.equal(imagemRecorte?.height, 20);
  assert.deepEqual(Buffer.from(imagemRecorte?.data ?? []), Buffer.from(esperado?.data ?? []));

  // Imagem menor que o minimo do recorte ou lixo: devolve os bytes originais.
  const pequena = codificarPng(imagemTeste(2, 2));
  assert.equal(recortarPngCentro(pequena), pequena);
  const lixo = Buffer.from("nao-e-png");
  assert.equal(recortarPngCentro(lixo), lixo);

  assert.throws(() => codificarPng({ width: 0, height: 1, data: new Uint8Array(0) }));
  assert.throws(() => codificarPng({ width: 2, height: 2, data: new Uint8Array(4) }));
});

test("screencast local: start/ack/frame recente/parada e falhas nao lancam", async () => {
  const frame = codificarPng(imagemTeste(24, 24));
  const frameB64 = Buffer.from(frame).toString("base64");
  const { cdp, chamadas } = cdpFalso();
  const sc = new ScreencastLocal({ maxIdadeMs: 1000 });
  assert.equal(sc.ativa, false);
  assert.equal(sc.sessao, null);
  assert.equal(sc.quadroFresco(0), null);

  assert.equal(await sc.iniciar(cdp, "SESSAOLONGA1234"), true);
  assert.equal(sc.ativa, true);
  assert.equal(sc.sessao, "SESSAOLONGA1234");
  assert.deepEqual(chamadas.at(-1), {
    method: "Page.startScreencast",
    params: { format: "png", maxWidth: 1280, maxHeight: 720, everyNthFrame: 10 },
    sessionId: "SESSAOLONGA1234",
    timeoutMs: 3000,
  });

  // Idempotente na mesma sessao.
  const antes = chamadas.length;
  assert.equal(await sc.iniciar(cdp, "SESSAOLONGA1234"), true);
  assert.equal(chamadas.length, antes);

  // Troca de sessao para a anterior antes de iniciar a nova.
  assert.equal(await sc.iniciar(cdp, "S2"), true);
  assert.deepEqual(chamadas.slice(antes).map((c) => c.method), ["Page.stopScreencast", "Page.startScreencast"]);
  assert.equal(chamadas[antes]?.sessionId, "SESSAOLONGA1234");
  assert.equal(chamadas[antes + 1]?.sessionId, "S2");

  // Frame de sessao errada e recusado sem ack.
  const contagemAckAntes = chamadas.filter((c) => c.method === "Page.screencastFrameAck").length;
  await sc.aoFrame(cdp, "SESSAOLONGA1234", { sessionId: 7, data: frameB64 }, 10_000);
  assert.equal(chamadas.filter((c) => c.method === "Page.screencastFrameAck").length, contagemAckAntes);
  assert.equal(sc.quadroFresco(10_000), null);

  // Frame valido: ack com sessionId numerico e cache do PNG recortado.
  await sc.aoFrame(cdp, "S2", { sessionId: 7.9, data: frameB64 }, 10_000);
  const ack = chamadas.at(-1);
  assert.deepEqual(ack, {
    method: "Page.screencastFrameAck",
    params: { sessionId: 7 },
    sessionId: "S2",
    timeoutMs: 1500,
  });
  const quadro = sc.quadroFresco(10_500);
  assert.ok(quadro !== null);
  assert.equal(quadro.idadeMs, 500);
  assert.equal(quadro.recortado, true);
  const lida = decodificarPng(quadro.png);
  assert.equal(lida?.width, 20);
  assert.equal(lida?.height, 18);
  assert.deepEqual(Buffer.from(lida?.data ?? []), Buffer.from(recortarImagem(imagemTeste(24, 24), 2, 2, 20, 18)?.data ?? []));
  assert.equal(sc.quadroFresco(10_900)?.png, quadro.png, "recorte memoizado no mesmo frame");
  assert.equal(sc.quadroFresco(11_001), null, "frame expirado");

  // Dados invalidos nao substituem o ultimo frame e contam erro.
  const resumoAntes = sc.resumo(11_001);
  await sc.aoFrame(cdp, "S2", { sessionId: 8, data: 42 }, 10_000);
  await sc.aoFrame(cdp, "S2", { sessionId: 9, data: "AAAA" }, 10_000);
  await sc.aoFrame(cdp, "S2", { sessionId: 10, data: Buffer.from("nao-png").toString("base64") }, 10_000);
  const resumoDepois = sc.resumo(11_001);
  assert.equal(resumoDepois.erros, resumoAntes.erros + 3);
  assert.equal(resumoDepois.acks, resumoAntes.acks + 3);
  assert.equal(resumoDepois.frames, resumoAntes.frames + 3);

  // Ultimo frame valido continua acessivel se ainda fresco.
  await sc.aoFrame(cdp, "S2", { sessionId: 11, data: frameB64 }, 20_000);
  assert.ok(sc.quadroFresco(20_500) !== null);

  const resumo = sc.resumo(20_500);
  assert.equal(resumo.ativo, true);
  assert.equal(resumo.sessao, "S2");
  assert.equal(resumo.frames, 5);
  assert.equal(resumo.acks, 5);
  assert.equal(resumo.erros, 3);
  assert.equal(resumo.recusas, 1);
  assert.equal(resumo.ultimoFrameBytes, frame.length);
  assert.equal(resumo.ultimoFrameIdadeMs, 500);
  assert.deepEqual({ ...resumo.config }, { ...sc.config });

  // stop envia Page.stopScreencast e limpa tudo.
  await sc.parar(cdp);
  assert.equal(sc.ativa, false);
  assert.deepEqual(chamadas.at(-1), {
    method: "Page.stopScreencast",
    params: {},
    sessionId: "S2",
    timeoutMs: 1500,
  });
  assert.equal(sc.quadroFresco(20_600), null);
  assert.equal(sc.resumo(20_600).ativo, false);
  assert.equal(sc.resumo(20_600).sessao, null);
});

test("screencast local: jpeg, dessanexar, erros de start/ack e resumo sem sessao completa", async () => {
  const frameB64 = Buffer.from(codificarPng(imagemTeste(20, 20))).toString("base64");
  const { cdp, chamadas } = cdpFalso();
  const jpeg = new ScreencastLocal({ formato: "jpeg", qualidade: 55, recorte: false });
  assert.equal(await jpeg.iniciar(cdp, "S3"), true);
  assert.deepEqual(chamadas.at(-1)?.params, {
    format: "jpeg",
    quality: 55,
    maxWidth: 1280,
    maxHeight: 720,
    everyNthFrame: 10,
  });
  await jpeg.aoFrame(cdp, "S3", { sessionId: 1, data: frameB64 }, 1000);
  assert.equal(chamadas.at(-1)?.method, "Page.screencastFrameAck");
  assert.equal(jpeg.quadroFresco(1000), null, "jpeg nao alimenta OCR");
  const rJpeg = jpeg.resumo(1000);
  assert.equal(rJpeg.frames, 1);
  assert.equal(rJpeg.recusas, 1);
  // Parar sem sessao ativa ou com cdp null nao lanca.
  jpeg.aoDessanexar("outra");
  assert.equal(jpeg.ativa, true);
  jpeg.aoDessanexar("S3");
  assert.equal(jpeg.ativa, false);
  await jpeg.parar(null);
  await jpeg.parar(cdp);

  // Erro no start (resposta de erro e excecao).
  const erroResp = cdpFalso({ "Page.startScreencast": { error: { message: "sem suporte" } } });
  const scErro = new ScreencastLocal({ maxIdadeMs: 500 });
  assert.equal(await scErro.iniciar(erroResp.cdp, "S4"), false);
  assert.equal(scErro.ativa, false);
  assert.equal(scErro.resumo(0).erros, 1);

  const erroThrow = cdpFalso({ "Page.startScreencast": new Error("boom") });
  assert.equal(await scErro.iniciar(erroThrow.cdp, "S5"), false);
  assert.equal(scErro.resumo(0).erros, 2);
  assert.equal(await scErro.iniciar(cdp, ""), false);

  // Erro no ack: conta erro, nao lanca, mas guarda o frame.
  const ackErro = cdpFalso({ "Page.screencastFrameAck": new Error("ack falhou") });
  const sc5 = new ScreencastLocal({ recorte: false });
  assert.equal(await sc5.iniciar(ackErro.cdp, "SESSAO0123456789"), true);
  await sc5.aoFrame(ackErro.cdp, "SESSAO0123456789", { sessionId: 3, data: frameB64 }, 5000);
  const r5 = sc5.resumo(5000);
  assert.equal(r5.erros, 1);
  assert.equal(r5.acks, 0);
  assert.equal(r5.sessao, "SESSAO01");
  const q5 = sc5.quadroFresco(5500);
  assert.ok(q5 !== null);
  assert.equal(q5.recortado, false);
  const semRecorte = decodificarPng(q5.png);
  assert.equal(semRecorte?.width, 20);
  assert.equal(semRecorte?.height, 20);
  sc5.limpar();
  assert.equal(sc5.ativa, false);
  assert.equal(sc5.quadroFresco(5500), null);
});

test("parseArgsHost: flags do screencast (default desligado, limites e ajuda)", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) {
    assert.equal(padrao.args.screencast, false);
    assert.deepEqual({ ...padrao.args.screencastConfig }, { ...SCREENCAST_PADRAO });
  }
  const cheio = parseArgsHost([
    "--screencast",
    "--screencast-every-nth", "5",
    "--screencast-quality", "80",
    "--screencast-max-width", "960",
    "--screencast-max-height", "540",
    "--screencast-max-idade-ms", "2500",
  ]);
  assert.equal(cheio.ok, true);
  if (cheio.ok) {
    assert.equal(cheio.args.screencast, true);
    assert.deepEqual({ ...cheio.args.screencastConfig }, {
      formato: "png",
      qualidade: 80,
      maxWidth: 960,
      maxHeight: 540,
      everyNthFrame: 5,
      maxIdadeMs: 2500,
      recorte: true,
    });
  }
  const desliga = parseArgsHost(["--screencast", "--no-screencast", "--screencast-quality", "90"]);
  assert.equal(desliga.ok, true);
  if (desliga.ok) {
    assert.equal(desliga.args.screencast, false);
    assert.equal(desliga.args.screencastConfig.qualidade, 90);
  }
  for (const argv of [
    ["--screencast-every-nth", "0"],
    ["--screencast-every-nth", "61"],
    ["--screencast-every-nth", "abc"],
    ["--screencast-every-nth"],
    ["--screencast-quality", "0"],
    ["--screencast-quality", "101"],
    ["--screencast-quality"],
    ["--screencast-max-width", "319"],
    ["--screencast-max-width", "1921"],
    ["--screencast-max-width"],
    ["--screencast-max-height", "239"],
    ["--screencast-max-height", "1081"],
    ["--screencast-max-height"],
    ["--screencast-max-idade-ms", "149"],
    ["--screencast-max-idade-ms", "5001"],
    ["--screencast-max-idade-ms"],
    ["--screencast-formato", "png"],
  ]) {
    assert.equal(parseArgsHost(argv).ok, false, `rejeita ${argv.join(" ")}`);
  }
  for (const flag of [
    "--screencast",
    "--no-screencast",
    "--screencast-every-nth",
    "--screencast-quality",
    "--screencast-max-width",
    "--screencast-max-height",
    "--screencast-max-idade-ms",
  ]) {
    assert.ok(USO_HOST.includes(flag), `ajuda cita ${flag}`);
  }
});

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
        ts: "2026-12-25T12:00:00.000Z",
      };
    },
  } as unknown as Resolver;
}

test("host CDP: screencast inicia no boot, usa frame fresco no OCR e para no shutdown", async (t) => {
  const fake = new FakeCdpServer();
  const frameGrande = codificarPng(imagemTeste(100, 100));
  const frameGrandeB64 = Buffer.from(frameGrande).toString("base64");
  const screenshotPng = codificarPng(imagemTeste(40, 30));
  const screenshotB64 = Buffer.from(screenshotPng).toString("base64");
  const capturasScreenshot: ComandoCdp[] = [];
  const evals: string[] = [];
  fake.aoComando = (msg: ComandoCdp): RespostaCdp => {
    const sid = msg.sessionId;
    const params = msg.params ?? {};
    if (msg.method === "Target.setDiscoverTargets" || msg.method === "Target.setAutoAttach") return {};
    if (msg.method === "Target.getTargets") {
      return { targetInfos: [{ targetId: "P1", type: "page", url: URL_DUELO, title: "GeoGuessr" }] };
    }
    if (msg.method === "Target.attachToTarget") return { sessionId: "S1" };
    if (msg.method === "Page.enable" || msg.method === "Runtime.enable" || msg.method === "Network.enable") return {};
    if (msg.method === "Runtime.addBinding") return {};
    if (msg.method === "Page.addScriptToEvaluateOnNewDocument") return { identifier: `script-${sid ?? "x"}` };
    if (msg.method === "Page.getFrameTree") return { frameTree: { frame: { id: "F1" } } };
    if (msg.method === "Page.createIsolatedWorld") return { executionContextId: 7 };
    if (msg.method === "Page.startScreencast" || msg.method === "Page.screencastFrameAck" || msg.method === "Page.stopScreencast") {
      return {};
    }
    if (msg.method === "Page.getLayoutMetrics") {
      return { cssVisualViewport: { clientWidth: 1280, clientHeight: 720, pageX: 0, pageY: 0, scale: 1 } };
    }
    if (msg.method === "Page.captureScreenshot") {
      capturasScreenshot.push(msg);
      return { data: screenshotB64 };
    }
    if (msg.method === "Runtime.evaluate") {
      const expressao = typeof params.expression === "string" ? params.expression : "";
      evals.push(expressao);
      if (expressao.includes("return h&&h.instalado===true")) return { result: { type: "boolean", value: true } };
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
      if (expressao.includes("consumirAutoPins")) return { result: { type: "object", value: { host: [], core: [] } } };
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
    return {};
  };
  await fake.iniciar();
  const controller = new AbortController();
  const logs: Array<Record<string, unknown>> = [];
  const chamadas: RequisicaoResolve[] = [];
  const pngsOcr: Uint8Array[] = [];
  const ocrFalso = {
    status: () => ({ pronto: true, linguas: ["eng"], ultimoErro: null }),
    reconhecer: async (png: Uint8Array): Promise<ResultadoOcr> => {
      pngsOcr.push(Buffer.from(png));
      return { ok: false, texto: "", confianca: null, duracao_ms: 1, idiomas: ["eng"], erro: "fake" };
    },
  } as unknown as OcrLocal;
  const rodando = iniciarHost({
    porta: fake.porta,
    corePath: "dist/core/core.js",
    coreTexto: "/* core fake */",
    resolver: resolverFalso(chamadas),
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
    ocr: true,
    ocrLocal: ocrFalso,
    screencast: true,
    screencastConfig: { everyNthFrame: 5, maxWidth: 960, maxHeight: 540, maxIdadeMs: 5000 },
    sinal: controller.signal,
  });
  t.after(async () => {
    controller.abort();
    await rodando.catch(() => undefined);
    await fake.fechar();
  });

  await aguardar(() => logs.some((l) => l.evento === "core-injected"), 6000, "core-injected");
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Page.startScreencast" && m.sessionId === "S1"),
    4000,
    "Page.startScreencast",
  );
  const start = fake.mensagens.find((m) => m.method === "Page.startScreencast");
  assert.deepEqual(start?.params, {
    format: "png",
    maxWidth: 960,
    maxHeight: 540,
    everyNthFrame: 5,
  });
  const logStart = logs.find((l) => l.evento === "start");
  assert.equal(logStart?.screencast, true);
  assert.equal((logStart?.screencastConfig as Record<string, unknown> | undefined)?.maxIdadeMs, 5000);
  assert.ok(logs.some((l) => l.evento === "screencast-inicio" && l.ok === true && l.sessao === "S1"));

  // Sem frame do screencast ainda: OCR cai no screenshot com clip central.
  const enviarPano = (panoId: string): void => {
    fake.enviarEvento(
      "Runtime.bindingCalled",
      {
        name: HOOK_BINDING,
        payload: JSON.stringify({ v: 1, tipo: "pano", panoId, origem: "teste", rodada: 1, total: 5, modo: "move" }),
        executionContextId: 1,
      },
      "S1",
    );
  };
  enviarPano(CANONICO);
  await aguardar(
    () => logs.some((l) => l.evento === "extras-captura" && l.panoId === CANONICO && l.ok === true),
    5000,
    "extras-captura screenshot",
  );
  const captura1 = logs.find((l) => l.evento === "extras-captura" && l.panoId === CANONICO);
  assert.equal(captura1?.origem, "screenshot");
  assert.equal(captura1?.bytes, screenshotPng.length);
  assert.equal(capturasScreenshot.length, 1);
  assert.deepEqual(capturasScreenshot[0]?.params?.clip, {
    x: 102,
    y: 72,
    width: 1075,
    height: 547,
    scale: 1,
  });

  // Frame fresco do screencast: OCR usa o frame recortado, sem novo screenshot.
  fake.enviarEvento("Page.screencastFrame", { sessionId: 42, data: frameGrandeB64, metadata: {} }, "S1");
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Page.screencastFrameAck" && m.params?.sessionId === 42 && m.sessionId === "S1"),
    4000,
    "Page.screencastFrameAck",
  );
  enviarPano(CANONICO2);
  await aguardar(
    () => logs.some((l) => l.evento === "extras-captura" && l.panoId === CANONICO2 && l.ok === true),
    5000,
    "extras-captura screencast",
  );
  const captura2 = logs.find((l) => l.evento === "extras-captura" && l.panoId === CANONICO2);
  assert.equal(captura2?.origem, "screencast");
  assert.equal(typeof captura2?.idadeMs, "number");
  assert.equal(capturasScreenshot.length, 1, "frame fresco evita Page.captureScreenshot");
  const recortado = recortarPngCentro(frameGrande);
  assert.equal(captura2?.bytes, recortado.length);
  await aguardar(() => pngsOcr.length >= 2, 3000, "OCR chamado nos dois panos");
  const ultimo = decodificarPng(pngsOcr.at(-1) ?? new Uint8Array());
  assert.equal(ultimo?.width, 84);
  assert.equal(ultimo?.height, 76);
  assert.ok(
    chamadas.some((c) => c.panoId === CANONICO) && chamadas.some((c) => c.panoId === CANONICO2),
    "resolver chamado para os dois panos",
  );

  controller.abort();
  const result = await rodando;
  assert.equal(result.codigo, 0);
  await aguardar(
    () => fake.mensagens.some((m) => m.method === "Page.stopScreencast" && m.sessionId === "S1"),
    3000,
    "Page.stopScreencast no shutdown",
  );
  assert.ok(logs.some((l) => l.evento === "screencast-fim" && l.motivo === "sinal"));
});
