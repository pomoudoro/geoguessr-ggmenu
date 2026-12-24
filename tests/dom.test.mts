import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";
import { deflateSync } from "node:zlib";
import {
  ajustarPontoParaTerra,
  classificarMiniMapa,
  classificarPixelAgua,
  construirMascaraAgua,
  esperarGuessHabilitadoDom,
  estadoMapaCalibracao,
  executarAutoPinNoDom,
  expandirMiniMapaDom,
  geoParaPixelMiniMapa,
  geoParaPixelMiniMapaTransformado,
  interpretarEstadoMapa,
  interpretarSetasPano,
  montarExpressaoEstadoMapaMiniMapa,
  montarExpressaoRestaurarMapaMiniMapa,
  montarExpressaoSetasPano,
  montarExpressaoSondaMiniMapa,
  pixelCliqueEfetivo,
  pixelEhAgua,
  pixelParaGeoMiniMapa,
  pixelParaGeoMiniMapaTransformado,
  sondarMiniMapaDom,
  validarPinoAuto,
  validarSeletoresAuto,
} from "../src/host/node-cdp/dom.js";
import type {
  DependenciasAutoPin,
  EstadoMapa,
  ResultadoAvaliacaoAuto,
  ResultadoCliqueAuto,
  RetanguloPx,
  SeletoresAuto,
} from "../src/host/node-cdp/dom.js";
import { decodificarPngBase64 } from "../src/host/node-cdp/png.js";
import { planejarOrcamentoTempo, type OrcamentoTempo } from "../src/core/humanizer.js";

const BRUTO = JSON.parse(readFileSync("data/selectors.json", "utf8")) as unknown;
const SELETORES = validarSeletoresAuto(BRUTO);
if (SELETORES === null) throw new Error("data/selectors.json invalido");
const COMPLETO = SELETORES as SeletoresAuto;
const CAL = COMPLETO.calibracao;
const EXPANDIDO: RetanguloPx = COMPLETO.miniMapa.expandido;
const COLAPSADO: RetanguloPx = COMPLETO.miniMapa.colapsado;
const ESTADO_CALIBRADO = estadoMapaCalibracao(CAL, EXPANDIDO);
if (ESTADO_CALIBRADO === null) throw new Error("calibracao sem estado base");

const PONTOS_CALIBRACAO = [
  { x: 1456, y: 811.203125, lat: 11.814426801744542, lng: -100.67555564637 },
  { x: 1744, y: 811.203125, lat: 11.814426801744542, lng: 101.82445392067424 },
  { x: 1600, y: 707.203125, lat: 64.44948219341849, lng: 0.5744491371521132 },
];

test("data/selectors.json: valida e calibracao reproduz os 3 cliques expandidos (residuo < 0.01 px)", () => {
  assert.equal(COMPLETO.versao, 1);
  assert.deepEqual(COMPLETO.viewport, { width: 1920, height: 1080 });
  assert.equal(COMPLETO.miniMapa.seletorGmStyle, "div.gm-style");
  assert.equal(COMPLETO.miniMapa.seletorCanvas, "canvas");
  assert.equal(COMPLETO.guess.texto, "GUESS");
  assert.equal(CAL.larguraMundoPx, 512);
  for (const p of PONTOS_CALIBRACAO) {
    const px = geoParaPixelMiniMapa(p.lat, p.lng, CAL, EXPANDIDO);
    assert.ok(px !== null);
    assert.equal(px.clampado, false, `ponto (${p.lat},${p.lng}) nao deve clampar`);
    const dx = Math.abs(px.x - p.x);
    const dy = Math.abs(px.y - p.y);
    assert.ok(dx < 0.01, `dx=${dx}`);
    assert.ok(dy < 0.01, `dy=${dy}`);
    const geo = pixelParaGeoMiniMapa(p.x, p.y, CAL, EXPANDIDO);
    assert.ok(geo !== null);
    assert.ok(Math.abs(geo.lat - p.lat) < 1e-4, `lat roundtrip ${geo.lat} vs ${p.lat}`);
    assert.ok(Math.abs(geo.lng - p.lng) < 1e-4, `lng roundtrip ${geo.lng} vs ${p.lng}`);
  }
});

test("geoParaPixelMiniMapa/pixelParaGeoMiniMapa: roundtrip, clamp e bordas", () => {
  const pontos = [
    { lat: 0, lng: 0 },
    { lat: -33.8688, lng: 151.2093 },
    { lat: 48.8584, lng: 2.2945 },
    { lat: 35.5442, lng: 139.4479 },
    { lat: -53.32, lng: 94.7 },
    { lat: -78.0, lng: -179.9 },
    { lat: 80.0, lng: 179.9 },
  ];
  for (const g of pontos) {
    const px = geoParaPixelMiniMapa(g.lat, g.lng, CAL, EXPANDIDO);
    assert.ok(px !== null);
    assert.equal(px.clampado, false, `(${g.lat},${g.lng}) deveria caber no mapa expandido`);
    assert.ok(px.x >= EXPANDIDO.x + CAL.margemCliquePx && px.x <= EXPANDIDO.x + EXPANDIDO.width - CAL.margemCliquePx);
    assert.ok(px.y >= EXPANDIDO.y + CAL.margemCliquePx && px.y <= EXPANDIDO.y + EXPANDIDO.height - CAL.margemCliquePx);
    const geo = pixelParaGeoMiniMapa(px.x, px.y, CAL, EXPANDIDO);
    assert.ok(geo !== null);
    assert.ok(Math.abs(geo.lat - g.lat) < 1e-9, `lat ${g.lat} -> ${geo.lat}`);
    assert.ok(Math.abs(geo.lng - g.lng) < 1e-9, `lng ${g.lng} -> ${geo.lng}`);
  }
  const norte = geoParaPixelMiniMapa(89.9, 10, CAL, EXPANDIDO);
  assert.ok(norte !== null);
  assert.equal(norte.clampado, true);
  assert.ok(Math.abs(norte.y - (EXPANDIDO.y + CAL.margemCliquePx)) < 1e-9, "lat 89.9 clampa na margem superior");
  const sul = geoParaPixelMiniMapa(-89.9, 10, CAL, EXPANDIDO);
  assert.ok(sul !== null);
  assert.equal(sul.clampado, true);
  assert.ok(Math.abs(sul.y - (EXPANDIDO.y + EXPANDIDO.height - CAL.margemCliquePx)) < 1e-9);
  // todo o intervalo de longitude cabe no mapa expandido (x0..x0+512 dentro das margens)
  const leste = geoParaPixelMiniMapa(0, 180, CAL, EXPANDIDO);
  assert.ok(leste !== null);
  assert.equal(leste.clampado, false);
  assert.ok(leste.x > EXPANDIDO.x + CAL.margemCliquePx && leste.x < EXPANDIDO.x + EXPANDIDO.width - CAL.margemCliquePx);
  const oeste = geoParaPixelMiniMapa(0, -180, CAL, EXPANDIDO);
  assert.ok(oeste !== null);
  assert.equal(oeste.clampado, false);
  assert.ok(oeste.x > EXPANDIDO.x + CAL.margemCliquePx && oeste.x < EXPANDIDO.x + EXPANDIDO.width - CAL.margemCliquePx);
  const geoLeste = pixelParaGeoMiniMapa(leste.x, leste.y, CAL, EXPANDIDO);
  assert.ok(geoLeste !== null && Math.abs(geoLeste.lat) < 1e-9 && Math.abs(Math.abs(geoLeste.lng) - 180) < 1e-9);
  // geo invalido -> null
  assert.equal(geoParaPixelMiniMapa(Number.NaN, 0, CAL, EXPANDIDO), null);
  assert.equal(geoParaPixelMiniMapa(91, 0, CAL, EXPANDIDO), null);
  assert.equal(geoParaPixelMiniMapa(0, 181, CAL, EXPANDIDO), null);
  assert.equal(geoParaPixelMiniMapa(0, 0, CAL, { x: 0, y: 0, width: 0, height: 10 }), null);
  assert.equal(pixelParaGeoMiniMapa(Number.NaN, 0, CAL, EXPANDIDO), null);
});

test("pixelCliqueEfetivo: arredonda para o inteiro mais proximo (Chromium trunca fracao do mouse)", () => {
  // Caso real da rodada 5 (singleplayer): alvo em (1453.1878, 819.9536).
  // O CDP entregava (1453, 819) ao Maps, deslocando o pino ~0.95 px (~18 km
  // no zoom 3). Arredondar leva o clique para (1453, 820), erro <= 0.5 px.
  assert.deepEqual(pixelCliqueEfetivo(1453.1877799841527, 819.9536149044284), { x: 1453, y: 820 });
  assert.deepEqual(pixelCliqueEfetivo(700.37, 500.82), { x: 700, y: 501 });
  assert.deepEqual(pixelCliqueEfetivo(1312, 603.203125), { x: 1312, y: 603 });
  assert.deepEqual(pixelCliqueEfetivo(10.5, 11.5), { x: 11, y: 12 });
  const casos: Array<[number, number]> = [
    [1453.1877799841527, 819.9536149044284],
    [0.4999, 99.5001],
    [-3.7, -3.2],
  ];
  for (const [x, y] of casos) {
    const e = pixelCliqueEfetivo(x, y);
    assert.equal(e.x, Math.round(x));
    assert.equal(e.y, Math.round(y));
    assert.ok(Math.abs(e.x - x) <= 0.5 && Math.abs(e.y - y) <= 0.5);
  }
});

test("validarSeletoresAuto: aceita o arquivo e rejeita shape/seletores/faixas invalidos", () => {
  assert.ok(SELETORES !== null);
  const clonar = (): Record<string, any> => JSON.parse(JSON.stringify(BRUTO)) as Record<string, any>;
  assert.equal(validarSeletoresAuto(null), null);
  assert.equal(validarSeletoresAuto([]), null);
  assert.equal(validarSeletoresAuto("x"), null);
  const semCal = clonar();
  delete semCal.calibracao;
  assert.equal(validarSeletoresAuto(semCal), null);
  for (const ruim of ["div > canvas", "DIV.gm-style", "div.gm-style!!!", "", "a".repeat(90)]) {
    const o = clonar();
    o.miniMapa.seletorGmStyle = ruim;
    assert.equal(validarSeletoresAuto(o), null, `seletorGmStyle=${JSON.stringify(ruim)}`);
  }
  const canvasRuim = clonar();
  canvasRuim.miniMapa.seletorCanvas = "canvas[width]";
  assert.equal(validarSeletoresAuto(canvasRuim), null);
  const classeRuim = clonar();
  classeRuim.miniMapa.classeExcluida = "a b";
  assert.equal(validarSeletoresAuto(classeRuim), null);
  const textoRuim = clonar();
  textoRuim.guess.texto = "GUESS<script>";
  assert.equal(validarSeletoresAuto(textoRuim), null);
  const rectRuim = clonar();
  rectRuim.miniMapa.colapsado.width = -1;
  assert.equal(validarSeletoresAuto(rectRuim), null);
  const vpRuim = clonar();
  vpRuim.viewport.width = 100;
  assert.equal(validarSeletoresAuto(vpRuim), null);
  const tolRuim = clonar();
  tolRuim.miniMapa.toleranciaPx = 0;
  assert.equal(validarSeletoresAuto(tolRuim), null);
  const calRuim = clonar();
  calRuim.calibracao.larguraMundoPx = 0;
  assert.equal(validarSeletoresAuto(calRuim), null);
  const versaoRuim = clonar();
  versaoRuim.versao = 1.5;
  assert.equal(validarSeletoresAuto(versaoRuim), null);
});

test("validarPinoAuto: submit so e true quando estritamente true; coords validas", () => {
  assert.deepEqual(validarPinoAuto({ lat: -17.389, lng: -66.155, submit: true, panoId: "  abc  " }), {
    lat: -17.389,
    lng: -66.155,
    submit: true,
    panoId: "abc",
  });
  const semSubmit = validarPinoAuto({ lat: 1, lng: 2, submit: "true" });
  assert.ok(semSubmit !== null);
  assert.equal(semSubmit.submit, false);
  assert.equal(semSubmit.panoId, null);
  const semCampoSubmit = validarPinoAuto({ lat: 1, lng: 2 });
  assert.ok(semCampoSubmit !== null);
  assert.equal(semCampoSubmit.submit, false);
  assert.equal(validarPinoAuto({ lat: 1, lng: 2, submit: 1 })?.submit, false);
  assert.equal(validarPinoAuto({ lat: 1, lng: 2, submit: false, panoId: "   " })?.panoId, null);
  assert.equal(validarPinoAuto({ lat: 91, lng: 0, submit: false }), null);
  assert.equal(validarPinoAuto({ lat: 0, lng: -181, submit: false }), null);
  assert.equal(validarPinoAuto({ lat: Number.NaN, lng: 0, submit: false }), null);
  assert.equal(validarPinoAuto(null), null);
  assert.equal(validarPinoAuto("x"), null);
});

test("classificarMiniMapa: colapsado/expandido pela tolerancia; resto desconhecido", () => {
  assert.equal(classificarMiniMapa(null, COMPLETO), "desconhecido");
  assert.equal(classificarMiniMapa(COLAPSADO, COMPLETO), "colapsado");
  assert.equal(
    classificarMiniMapa({ ...COLAPSADO, width: COLAPSADO.width + COMPLETO.miniMapa.toleranciaPx }, COMPLETO),
    "colapsado",
  );
  assert.equal(
    classificarMiniMapa({ ...COLAPSADO, width: COLAPSADO.width + COMPLETO.miniMapa.toleranciaPx + 0.5 }, COMPLETO),
    "desconhecido",
  );
  assert.equal(classificarMiniMapa(EXPANDIDO, COMPLETO), "expandido");
  assert.equal(classificarMiniMapa({ ...EXPANDIDO, height: EXPANDIDO.height - 1 }, COMPLETO), "expandido");
  assert.equal(
    classificarMiniMapa({ ...EXPANDIDO, x: EXPANDIDO.x + COMPLETO.miniMapa.toleranciaPx + 1 }, COMPLETO),
    "desconhecido",
    "tamanho expandido fora da posicao calibrada nao e aceito",
  );
  assert.equal(classificarMiniMapa({ ...EXPANDIDO, y: EXPANDIDO.y - 10 }, COMPLETO), "desconhecido");
  assert.equal(classificarMiniMapa({ x: 0, y: 0, width: 1920, height: 1080 }, COMPLETO), "desconhecido");
});

// ---- probe real no DOM simulado (vm) --------------------------------------
interface ElStub {
  className?: string;
  innerText?: string;
  disabled?: boolean;
  rect: RetanguloPx;
  filhos?: ElStub[];
}
function montarEl(s: ElStub): Record<string, unknown> {
  return {
    className: s.className ?? "",
    innerText: s.innerText ?? "",
    disabled: s.disabled === true,
    getBoundingClientRect: () => ({ ...s.rect }),
    querySelectorAll: (sel: string) => (sel === "canvas" ? (s.filhos ?? []).map(montarEl) : []),
  };
}
function rodarSonda(opts: {
  mini: RetanguloPx;
  botoes: ElStub[];
  autoPin?: boolean;
  morto?: boolean;
  href?: string;
}): any {
  const principal: ElStub = {
    className: "mapsImagerySceneScene__canvas widget-scene-canvas",
    rect: { x: 0, y: 0, width: 1920, height: 1080 },
  };
  const raiz = montarEl({
    rect: { x: 0, y: 0, width: 1920, height: 1080 },
    filhos: [principal, { className: "gm-style", rect: opts.mini }],
  });
  const botoes = opts.botoes.map(montarEl);
  const sandbox: Record<string, unknown> = {
    window: {
      innerWidth: 1920,
      innerHeight: 1080,
      __GG_CORE__: {
        estado: () => ({ morto: opts.morto === true }),
        config: () => ({ auto: { pin: opts.autoPin === true } }),
      },
    },
    document: {
      querySelectorAll: (sel: string) => {
        if (sel === "div.gm-style") return [raiz];
        if (sel === "button") return botoes;
        return [];
      },
    },
    location: { href: opts.href ?? "https://www.geoguessr.com/steam/quickplay/duels" },
  };
  return JSON.parse(JSON.stringify(vm.runInNewContext(montarExpressaoSondaMiniMapa(COMPLETO), sandbox))) as unknown;
}

test("montarExpressaoSondaMiniMapa: DOM simulado classifica mini-mapa e GUESS (texto exato + classe + disabled)", () => {
  const r = rodarSonda({
    mini: COLAPSADO,
    autoPin: true,
    botoes: [
      { innerText: "GUESS!", className: "_variantPrimary_11ms3_136", disabled: false, rect: { x: 0, y: 0, width: 10, height: 10 } },
      { innerText: "GUESS", className: "_secondary_xxx", disabled: false, rect: { x: 0, y: 0, width: 10, height: 10 } },
      { innerText: " GUESS \n", className: "_root_11ms3_12 _variantPrimary_11ms3_136 _medium_1foos_5", disabled: true, rect: { x: 1581, y: 1031, width: 307, height: 33 } },
    ],
  });
  assert.equal(r.ok, true);
  assert.deepEqual(r.mini, COLAPSADO);
  assert.equal(r.candidatosMini, 1, "canvas do pano excluido por classe/geometria");
  assert.equal(r.guess.presente, true);
  assert.equal(r.guess.habilitado, false);
  assert.equal(r.guess.qtd, 1);
  assert.deepEqual(r.guess.rect, null);
  assert.equal(r.autoPin, true);
  assert.equal(r.morto, false);
  assert.deepEqual(r.viewport, { width: 1920, height: 1080 });

  const r2 = rodarSonda({
    mini: EXPANDIDO,
    botoes: [
      { innerText: "GUESS", className: "_variantPrimary_11ms3_136", disabled: false, rect: { x: 1312, y: 1031, width: 576, height: 33 } },
    ],
  });
  assert.deepEqual(r2.mini, EXPANDIDO);
  assert.deepEqual(r2.guess.rect, { x: 1312, y: 1031, width: 576, height: 33 });
  assert.equal(r2.guess.habilitado, true);
  assert.equal(r2.autoPin, false);
});

test("sondarMiniMapaDom: le a sonda normalizada e propaga acao/erro", async () => {
  const fake = (valor: unknown, ok = true, motivo = ""): DependenciasAutoPin => ({
    avaliar: async (): Promise<ResultadoAvaliacaoAuto> => (ok ? { ok: true, valor } : { ok: false, motivo }),
    clicar: async (): Promise<ResultadoCliqueAuto> => ({ ok: false }),
    dormir: async () => {},
  });
  const r = await sondarMiniMapaDom(
    COMPLETO,
    fake({
      ok: true,
      mini: COLAPSADO,
      candidatosMini: 1,
      guess: { presente: true, habilitado: false, rect: null, qtd: 1 },
      autoPin: true,
      morto: false,
      viewport: { width: 1920, height: 1080 },
      href: "x",
      agoraMs: 5,
    }),
  );
  assert.equal(r.ok, true);
  assert.equal(r.tipo, "colapsado");
  assert.equal(r.guess.presente, true);
  assert.equal(r.autoPin, true);
  assert.equal(r.agoraMs, 5);
  const texto = await sondarMiniMapaDom(
    COMPLETO,
    fake(JSON.stringify({ ok: true, mini: EXPANDIDO, candidatosMini: 1, guess: { presente: true, habilitado: true, rect: { x: 1, y: 2, width: 3, height: 4 }, qtd: 1 } })),
  );
  assert.equal(texto.ok, true);
  assert.equal(texto.tipo, "expandido");
  assert.equal(texto.guess.habilitado, true);
  assert.deepEqual(texto.guess.rect, { x: 1, y: 2, width: 3, height: 4 });
  const falha = await sondarMiniMapaDom(COMPLETO, fake(null, false, "boom"));
  assert.equal(falha.ok, false);
  assert.equal(falha.motivo, "boom");
  const lixo = await sondarMiniMapaDom(COMPLETO, fake("nao json"));
  assert.equal(lixo.ok, false);
});

// ---- executor com relogio e DOM simulados ---------------------------------
const GUESS_RECT: RetanguloPx = { x: 1312, y: 1031, width: 576, height: 33 };

interface Mundo {
  mini: RetanguloPx;
  guessPresente: boolean;
  guessHabilitado: boolean;
  autoPin: boolean;
  morto: boolean;
  /** apos clicar no alvo, GUESS fica habilitado? */
  habilitaGuessNoPin: boolean;
  /** expansao nunca acontece (timeout) */
  travarExpansao: boolean;
  sondagens: number;
  cliques: Array<{ x: number; y: number; epoca: number }>;
  passos: string[];
  relogio: number;
}

function criarMundo(extra: Partial<Mundo> = {}): Mundo {
  return {
    mini: { ...COLAPSADO },
    guessPresente: true,
    guessHabilitado: false,
    autoPin: true,
    morto: false,
    habilitaGuessNoPin: true,
    travarExpansao: false,
    sondagens: 0,
    cliques: [],
    passos: [],
    relogio: 1000,
    ...extra,
  };
}

function depsDoMundo(m: Mundo): DependenciasAutoPin {
  const dentro = (r: RetanguloPx, x: number, y: number): boolean =>
    x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height;
  return {
    agora: () => m.relogio,
    dormir: async (ms: number) => {
      m.relogio += Math.max(0, ms);
    },
    avaliar: async (expressao: string): Promise<ResultadoAvaliacaoAuto> => {
      assert.match(expressao, /candidatosMini/);
      m.sondagens++;
      return {
        ok: true,
        valor: {
          ok: true,
          mini: m.mini,
          candidatosMini: 1,
          guess: {
            presente: m.guessPresente,
            habilitado: m.guessHabilitado,
            rect: m.guessHabilitado ? GUESS_RECT : null,
            qtd: m.guessPresente ? 1 : 0,
          },
          autoPin: m.autoPin,
          morto: m.morto,
          viewport: { width: 1920, height: 1080 },
          href: "https://www.geoguessr.com/steam/quickplay/duels",
          agoraMs: m.relogio,
        },
      };
    },
    clicar: async (x: number, y: number): Promise<ResultadoCliqueAuto> => {
      const epoca = m.relogio;
      m.relogio += 20;
      m.cliques.push({ x, y, epoca });
      if (classificarMiniMapa(m.mini, COMPLETO) === "colapsado" && dentro(m.mini, x, y)) {
        m.passos.push("expandir");
        if (!m.travarExpansao) m.mini = { ...EXPANDIDO };
        return { ok: true, epochMs: epoca, releasedMs: m.relogio };
      }
      if (classificarMiniMapa(m.mini, COMPLETO) === "expandido" && dentro(m.mini, x, y)) {
        m.passos.push("alvo");
        if (m.habilitaGuessNoPin && m.guessPresente) m.guessHabilitado = true;
        return { ok: true, epochMs: epoca, releasedMs: m.relogio };
      }
      if (m.guessHabilitado && dentro(GUESS_RECT, x, y)) {
        m.passos.push("guess");
        return { ok: true, epochMs: epoca, releasedMs: m.relogio };
      }
      m.passos.push("fora");
      return { ok: true, epochMs: epoca, releasedMs: m.relogio };
    },
  };
}

test("executarAutoPinNoDom: seletores ou pino invalidos nunca clicam", async () => {
  const m = criarMundo();
  const deps = depsDoMundo(m);
  const semSel = await executarAutoPinNoDom({ lat: 10, lng: 20, submit: false, panoId: "p" }, { foo: 1 }, deps);
  assert.equal(semSel.executado, false);
  assert.equal(semSel.motivo, "sem seletores");
  const pinoRuim = await executarAutoPinNoDom({ lat: 999, lng: 20, submit: true, panoId: "p" }, COMPLETO, deps);
  assert.equal(pinoRuim.executado, false);
  assert.equal(pinoRuim.motivo, "pino invalido");
  assert.equal(pinoRuim.submitSolicitado, false);
  assert.equal(m.cliques.length, 0);
  assert.equal(m.sondagens, 0);
  const semSelExpandir = await expandirMiniMapaDom(null, deps);
  assert.equal(semSelExpandir.ok, false);
  assert.equal(semSelExpandir.clique, null);
  assert.equal(m.cliques.length, 0);
});

test("executarAutoPinNoDom: colapsado -> expande (1 clique no centro) -> clique alvo; submit=false nunca clica GUESS", async () => {
  const m = criarMundo();
  const alvo = { lat: -17.389688, lng: -66.154873 };
  const r = await executarAutoPinNoDom({ lat: alvo.lat, lng: alvo.lng, submit: false, panoId: "pano1" }, COMPLETO, depsDoMundo(m));
  assert.equal(r.executado, true, r.motivo);
  assert.equal(r.pino?.panoId, "pano1");
  assert.deepEqual(r.passos, ["expandir", "alvo"]);
  assert.equal(m.cliques.length, 2, "somente expansao + alvo");
  assert.equal(m.cliques[0]?.x, COLAPSADO.x + COLAPSADO.width / 2);
  assert.equal(m.cliques[0]?.y, COLAPSADO.y + COLAPSADO.height / 2);
  const esperado = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
  assert.ok(esperado !== null);
  const efetivo = pixelCliqueEfetivo(esperado.x, esperado.y);
  assert.deepEqual({ x: m.cliques[1]?.x, y: m.cliques[1]?.y }, efetivo);
  assert.ok(Math.abs(efetivo.x - esperado.x) <= 0.5 && Math.abs(efetivo.y - esperado.y) <= 0.5);
  assert.ok(m.passos.every((p) => p !== "guess"), "submit=false nunca clica GUESS");
  assert.equal(r.submitSolicitado, false);
  assert.equal(r.guess.clicado, false);
  assert.equal(r.guess.motivo, "submit desligado");
  assert.equal(r.expansao?.expandiu, true);
  assert.equal(r.expansao?.jaExpandido, false);
  const cursorEsperado = pixelParaGeoMiniMapa(efetivo.x, efetivo.y, CAL, EXPANDIDO);
  assert.ok(r.cursor !== null && cursorEsperado !== null);
  assert.ok(Math.abs(r.cursor.lat - cursorEsperado.lat) < 1e-9);
  assert.ok(Math.abs(r.cursor.lng - cursorEsperado.lng) < 1e-9);
  assert.ok(r.clique !== null && r.clique.releasedMs === r.clique.epochMs + 20);
  assert.ok(r.pixel !== null && r.pixel.clampado === false);
  assert.equal(r.rectExpandido?.width, EXPANDIDO.width);
  assert.match(r.motivo, /pino posicionado \(submit=false\)/);
});

test("executarAutoPinNoDom: submit=true espera GUESS habilitar e clica no centro; so entao marca guess", async () => {
  const m = criarMundo();
  const alvo = { lat: 23.003627, lng: 120.205771 };
  const r = await executarAutoPinNoDom({ lat: alvo.lat, lng: alvo.lng, submit: true, panoId: "pano2" }, COMPLETO, depsDoMundo(m));
  assert.equal(r.executado, true, r.motivo);
  assert.deepEqual(r.passos, ["expandir", "alvo", "guess"]);
  assert.equal(m.cliques.length, 3, "expansao + alvo + GUESS");
  const gc = m.cliques[2];
  assert.ok(gc !== undefined);
  assert.equal(gc.x, GUESS_RECT.x + GUESS_RECT.width / 2);
  assert.equal(gc.y, GUESS_RECT.y + GUESS_RECT.height / 2);
  assert.equal(r.submitSolicitado, true);
  assert.equal(r.guess.clicado, true);
  assert.equal(r.guess.motivo, "GUESS clicado");
  assert.deepEqual(r.guess.rect, GUESS_RECT);
  assert.ok(r.guess.clique !== null && r.guess.clique.x === gc.x);
  assert.match(r.motivo, /GUESS clicado/);
});

test("executarAutoPinNoDom: submit=true com GUESS que nunca habilita registra motivo e nao clica GUESS", async () => {
  const m = criarMundo({ habilitaGuessNoPin: false });
  const r = await executarAutoPinNoDom({ lat: -33.8688, lng: 151.2093, submit: true, panoId: "pano3" }, COMPLETO, depsDoMundo(m));
  assert.equal(r.executado, true);
  assert.deepEqual(r.passos, ["expandir", "alvo"]);
  assert.equal(m.cliques.length, 2);
  assert.equal(r.guess.clicado, false);
  assert.match(r.guess.motivo, /timeout aguardando GUESS: GUESS desabilitado/);
  assert.match(r.motivo, /GUESS nao clicado/);
});

test("executarAutoPinNoDom: ja expandido nao clica para expandir; morto e timeout nao clicam alvo", async () => {
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const r = await executarAutoPinNoDom({ lat: 48.8584, lng: 2.2945, submit: false, panoId: "pano4" }, COMPLETO, depsDoMundo(m));
  assert.equal(r.executado, true, r.motivo);
  assert.equal(r.expansao?.jaExpandido, true);
  assert.equal(r.expansao?.expandiu, false);
  assert.equal(r.expansao?.clique, null);
  assert.deepEqual(r.passos, ["alvo"]);
  assert.equal(m.cliques.length, 1);

  const travado = criarMundo({ travarExpansao: true });
  const r2 = await executarAutoPinNoDom({ lat: 10, lng: 10, submit: false, panoId: "pano5" }, COMPLETO, depsDoMundo(travado));
  assert.equal(r2.executado, false);
  assert.match(r2.motivo, /timeout aguardando mini-mapa expandir/);
  assert.equal(travado.cliques.length, 1, "so o clique de expansao");
  assert.equal(r2.expansao?.expandiu, false);

  const morto = criarMundo({ morto: true });
  const r3 = await executarAutoPinNoDom({ lat: 10, lng: 10, submit: false, panoId: "pano6" }, COMPLETO, depsDoMundo(morto));
  assert.equal(r3.executado, false);
  assert.equal(r3.motivo, "core morto");
  assert.equal(morto.cliques.length, 0);
});

test("executarAutoPinNoDom: palpite humanizado clica 1..2 pontos proximos antes do alvo", async () => {
  const alvo = { lat: -23.5505, lng: -46.6333 };
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: {
      intermediarios: [
        { dx: 24, dy: -18, pausaMs: 420 },
        { dx: -31, dy: 27, pausaMs: 650 },
      ],
    },
  };
  const r = await executarAutoPinNoDom({ lat: alvo.lat, lng: alvo.lng, submit: false, panoId: "pano-mapa" }, COMPLETO, deps);
  assert.equal(r.executado, true, r.motivo);
  const esperado = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
  assert.ok(esperado !== null);
  const p1 = pixelCliqueEfetivo(esperado.x + 24, esperado.y - 18);
  const p2 = pixelCliqueEfetivo(esperado.x - 31, esperado.y + 27);
  const pf = pixelCliqueEfetivo(esperado.x, esperado.y);
  assert.deepEqual(r.passos, ["mapa-1", "mapa-2", "alvo"]);
  assert.equal(r.intermediarios.length, 2);
  assert.equal(m.cliques.length, 3, "2 intermediarios + alvo");
  assert.deepEqual(m.cliques[0], { x: p1.x, y: p1.y, epoca: m.cliques[0]?.epoca });
  assert.deepEqual(m.cliques[1], { x: p2.x, y: p2.y, epoca: m.cliques[1]?.epoca });
  assert.deepEqual({ x: m.cliques[2]?.x, y: m.cliques[2]?.y }, pf);
  assert.equal(r.intermediarios[0]?.x, p1.x);
  assert.equal(r.intermediarios[1]?.y, p2.y);
  // pausas de 420 + 650 ms entre os cliques (relogio do mundo simulado)
  assert.equal(r.clique?.epochMs ?? 0, (r.intermediarios[1]?.epochMs ?? 0) + 650 + 20);
  const cursorEsperado = pixelParaGeoMiniMapa(pf.x, pf.y, CAL, EXPANDIDO);
  assert.ok(r.cursor !== null && cursorEsperado !== null);
  assert.ok(Math.abs(r.cursor.lat - cursorEsperado.lat) < 1e-9, "cursor final e o pixel efetivo clicado");
  assert.ok(Math.abs(r.cursor.lng - cursorEsperado.lng) < 1e-9);
});

test("executarAutoPinNoDom: palpite humanizado limita toques a area segura do mapa", async () => {
  const alvo = { lat: 51.5072, lng: -0.1276 };
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [{ dx: 5000, dy: -5000, pausaMs: 0 }] },
  };
  const r = await executarAutoPinNoDom({ lat: alvo.lat, lng: alvo.lng, submit: false, panoId: "pano-limite" }, COMPLETO, deps);
  assert.equal(r.executado, true, r.motivo);
  const toque = r.intermediarios[0];
  assert.ok(toque !== undefined);
  const margem = CAL.margemCliquePx;
  // O clique efetivo e arredondado para inteiro (<= 0.5 px do limite projetado).
  assert.ok(toque.x >= EXPANDIDO.x + Math.max(margem, 96) - 0.5, `x ${toque.x}`);
  assert.ok(toque.x <= EXPANDIDO.x + EXPANDIDO.width - Math.max(margem, 18) + 0.5, `x ${toque.x}`);
  assert.ok(toque.y >= EXPANDIDO.y + Math.max(margem, 64) - 0.5, `y ${toque.y}`);
  assert.ok(toque.y <= EXPANDIDO.y + EXPANDIDO.height - Math.max(margem, 34) + 0.5, `y ${toque.y}`);
  assert.ok(Number.isInteger(toque.x) && Number.isInteger(toque.y), "clique efetivo inteiro");
});

test("executarAutoPinNoDom: falha em clique intermediario para antes do alvo", async () => {
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  let chamadas = 0;
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [{ dx: 12, dy: 9, pausaMs: 500 }] },
    clicar: async (x, y) => {
      chamadas++;
      if (chamadas === 1) return { ok: false, motivo: "cdp caiu" };
      return base.clicar(x, y);
    },
  };
  const r = await executarAutoPinNoDom({ lat: 10, lng: 10, submit: true, panoId: "pano-falha" }, COMPLETO, deps);
  assert.equal(r.executado, false);
  assert.match(r.motivo, /clique intermediario falhou: cdp caiu/);
  assert.equal(r.clique, null);
  assert.equal(r.guess.clicado, false);
  assert.deepEqual(r.passos, []);
  assert.equal(r.intermediarios.length, 0);
  assert.equal(chamadas, 1, "so a tentativa que falhou");
  assert.equal(m.cliques.length, 0);
});

test("interpretarSetasPano/montarExpressaoSetasPano: le setas Go do Street View com validacao", () => {
  const expr = montarExpressaoSetasPano();
  assert.match(expr, /path\[role="button"\]/);
  assert.match(expr, /Go /);
  // Setas do Street View: o centro do rect pode cair fora do path (svg com
  // pointer-events:none e setas sobrepostas); o ponto de clique e validado
  // com elementFromPoint e, se preciso, calculado ao longo do path (CTM).
  assert.match(expr, /elementFromPoint/);
  assert.match(expr, /getPointAtLength/);
  assert.match(expr, /getScreenCTM/);
  assert.deepEqual(
    interpretarSetasPano('[{"label":"Go North, Wingfield St","x":900,"y":772},{"label":"Go Southwest, 5","x":900,"y":822}]'),
    [
      { label: "Go North, Wingfield St", x: 900, y: 772 },
      { label: "Go Southwest, 5", x: 900, y: 822 },
    ],
  );
  assert.deepEqual(interpretarSetasPano([{ label: "Hide the UI", x: 16, y: 824 }, { label: "Go East", x: 900, y: 772 }]), [
    { label: "Go East", x: 900, y: 772 },
  ]);
  assert.deepEqual(interpretarSetasPano("nao json"), []);
  assert.deepEqual(interpretarSetasPano(null), []);
  assert.deepEqual(interpretarSetasPano([{ label: "Go West", x: -5, y: 10 }]), []);
  assert.deepEqual(interpretarSetasPano([{ label: "Go West", x: 900, y: 772, extra: true }, "lixo"]), [
    { label: "Go West", x: 900, y: 772 },
  ]);
  assert.deepEqual(interpretarSetasPano([{ label: "Go North" }, { label: "Go South", x: 10, y: 20 }]), [
    { label: "Go South", x: 10, y: 20 },
  ]);
});

test("executarAutoPinNoDom: falha do clique no alvo nao marca executado", async () => {
  const m = criarMundo();
  const base = depsDoMundo(m);
  const deps: DependenciasAutoPin = {
    ...base,
    clicar: async (x, y) => {
      if (classificarMiniMapa(m.mini, COMPLETO) === "expandido") return { ok: false, motivo: "cdp caiu" };
      return base.clicar(x, y);
    },
  };
  const r = await executarAutoPinNoDom({ lat: 10, lng: 10, submit: true, panoId: "pano7" }, COMPLETO, deps);
  assert.equal(r.executado, false);
  assert.match(r.motivo, /clique no alvo falhou: cdp caiu/);
  assert.equal(r.clique, null);
  assert.equal(r.guess.clicado, false);
});

// ---- mascara terra/agua, PNG, projecao dinamica e gestos no mini-mapa ------
const COR_AGUA: [number, number, number] = [144, 182, 246];
const COR_TERRA: [number, number, number] = [174, 218, 183];

function imagemMapa(
  rect: RetanguloPx,
  pintar: (ix: number, iy: number) => [number, number, number],
): { width: number; height: number; data: Uint8Array } {
  const width = Math.round(rect.width);
  const height = Math.round(rect.height);
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pintar(x, y);
      const p = (y * width + x) * 4;
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = 255;
    }
  }
  return { width, height, data };
}

test("png: decodifica PNG RGB 2x2 (filtro 0) e rejeita lixo", () => {
  const pedaco = (tipo: string, dados: Buffer): Buffer => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(dados.length, 0);
    return Buffer.concat([len, Buffer.from(tipo, "ascii"), dados, Buffer.alloc(4)]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(2, 0);
  ihdr.writeUInt32BE(2, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const cru = Buffer.from([0, 10, 20, 30, 40, 50, 60, 0, 70, 80, 90, 100, 110, 120]);
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pedaco("IHDR", ihdr),
    pedaco("IDAT", deflateSync(cru)),
    pedaco("IEND", Buffer.alloc(0)),
  ]);
  const img = decodificarPngBase64(png.toString("base64"));
  assert.ok(img !== null);
  assert.equal(img.width, 2);
  assert.equal(img.height, 2);
  assert.deepEqual(Array.from(img.data.slice(0, 4)), [10, 20, 30, 255]);
  assert.deepEqual(Array.from(img.data.slice(12, 16)), [100, 110, 120, 255]);
  assert.equal(decodificarPngBase64(""), null);
  assert.equal(decodificarPngBase64("bmFvIGUgcG5n"), null);
  assert.equal(decodificarPngBase64("%%%"), null);
});

test("mascara terra/agua: classifica oceano, limpa ruido azul isolado e acha terra firme", () => {
  assert.equal(classificarPixelAgua(144, 182, 246), true);
  assert.equal(classificarPixelAgua(174, 218, 183), false);
  assert.equal(classificarPixelAgua(232, 233, 216), false);
  assert.equal(classificarPixelAgua(241, 235, 220), false);
  assert.equal(classificarPixelAgua(Number.NaN, 0, 0), false);

  const img = imagemMapa(EXPANDIDO, (ix, iy) => {
    if (ix === 300 && iy === 100) return COR_AGUA; // ruido azul no meio da terra
    if (ix === 100 && iy === 100) return COR_TERRA; // falsa ilha no meio do oceano
    return ix < 220 ? COR_AGUA : COR_TERRA;
  });
  const mask = construirMascaraAgua(img, EXPANDIDO);
  assert.ok(mask !== null);
  assert.equal(pixelEhAgua(mask, EXPANDIDO.x + 100.5, EXPANDIDO.y + 200.5), true);
  assert.equal(pixelEhAgua(mask, EXPANDIDO.x + 170.5, EXPANDIDO.y + 200.5), true);
  assert.equal(pixelEhAgua(mask, EXPANDIDO.x + 300.5, EXPANDIDO.y + 100.5), false, "ruido azul isolado vira terra");
  assert.equal(pixelEhAgua(mask, EXPANDIDO.x + 220.5, EXPANDIDO.y + 200.5), false);
  assert.equal(pixelEhAgua(mask, EXPANDIDO.x - 5, EXPANDIDO.y), null);

  // ponto em terra: intacto
  const emTerra = ajustarPontoParaTerra(mask, EXPANDIDO.x + 400.5, EXPANDIDO.y + 200.5, { maxRaioPx: 50 });
  assert.deepEqual(emTerra, { x: EXPANDIDO.x + 400.5, y: EXPANDIDO.y + 200.5, agua: false, ajustado: false });
  // ponto no oceano perto da costa: desvia para terra (prefere terra firme, nao a ilhota falsa)
  const desviado = ajustarPontoParaTerra(mask, EXPANDIDO.x + 100.5, EXPANDIDO.y + 200.5, { maxRaioPx: 200 });
  assert.ok(desviado !== null);
  assert.equal(desviado.agua, true);
  assert.equal(desviado.ajustado, true);
  assert.ok(desviado.x >= EXPANDIDO.x + 220, `x ajustado ${desviado.x}`);
  assert.equal(pixelEhAgua(mask, desviado.x, desviado.y), false);
  // raio curto no oceano aberto: sem terra -> null
  assert.equal(ajustarPontoParaTerra(mask, EXPANDIDO.x + 10.5, EXPANDIDO.y + 300.5, { maxRaioPx: 20 }), null);
});

test("projecao dinamica: estado igual ao baseline coincide com a estatica; zoom/pan tem roundtrip", () => {
  const base: EstadoMapa = { zoom: 1, lat: 11.674594555498704, lng: 0.574449137152115 };
  const alvo = { lat: 15.2, lng: 4.1 };
  const estatica = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
  const igual = geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, CAL, EXPANDIDO, base, base);
  assert.ok(estatica !== null && igual !== null);
  assert.ok(Math.abs(igual.x - estatica.x) < 1e-9);
  assert.ok(Math.abs(igual.y - estatica.y) < 1e-9);

  const centro = geoParaPixelMiniMapa(base.lat, base.lng, CAL, EXPANDIDO);
  const zoomed: EstadoMapa = { ...base, zoom: 3 };
  const pz = geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, CAL, EXPANDIDO, zoomed, base);
  assert.ok(centro !== null && pz !== null);
  assert.ok(Math.abs(pz.x - (centro.x + 4 * (estatica.x - centro.x))) < 1e-6);
  assert.ok(Math.abs(pz.y - (centro.y + 4 * (estatica.y - centro.y))) < 1e-6);
  const geoZ = pixelParaGeoMiniMapaTransformado(pz.x, pz.y, CAL, EXPANDIDO, zoomed, base);
  assert.ok(geoZ !== null);
  assert.ok(Math.abs(geoZ.lat - alvo.lat) < 1e-6);
  assert.ok(Math.abs(geoZ.lng - alvo.lng) < 1e-6);

  const panned: EstadoMapa = { zoom: 1, lat: base.lat + 8, lng: base.lng - 12 };
  const pp = geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, CAL, EXPANDIDO, panned, base);
  assert.ok(pp !== null);
  const geoP = pixelParaGeoMiniMapaTransformado(pp.x, pp.y, CAL, EXPANDIDO, panned, base);
  assert.ok(geoP !== null);
  assert.ok(Math.abs(geoP.lat - alvo.lat) < 1e-6);
  assert.ok(Math.abs(geoP.lng - alvo.lng) < 1e-6);
  assert.equal(geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, CAL, EXPANDIDO, base, { ...base, lat: 95 }), null);
  assert.equal(pixelParaGeoMiniMapaTransformado(Number.NaN, 0, CAL, EXPANDIDO, base, base), null);
});

test("executarAutoPinNoDom: mapa vivo deslocado da calibracao usa o centro real (desafio diario)", async () => {
  const alvo = { lat: -26.681263, lng: 153.120644 };
  const vivo: EstadoMapa = { zoom: 1, lat: 11.9011825, lng: 9.33602972 };
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [], gestos: null },
    estadoMapa: async () => ({ ...vivo }),
  };
  const r = await executarAutoPinNoDom(
    { lat: alvo.lat, lng: alvo.lng, submit: true, panoId: "pano-deslocado" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  const esperado = geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, CAL, EXPANDIDO, vivo, ESTADO_CALIBRADO);
  const estatico = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
  assert.ok(esperado !== null && estatico !== null && r.clique !== null);
  assert.ok(Math.abs(esperado.x - estatico.x) > 5, "mapa deslocado muda o pixel do alvo");
  const efetivo = pixelCliqueEfetivo(esperado.x, esperado.y);
  assert.ok(r.clique.x === efetivo.x && r.clique.y === efetivo.y, `clique ${r.clique.x},${r.clique.y} vs ${efetivo.x},${efetivo.y}`);
  assert.ok(Math.abs(r.clique.x - esperado.x) <= 0.5 && Math.abs(r.clique.y - esperado.y) <= 0.5);
  const cursorEsperado = pixelParaGeoMiniMapaTransformado(efetivo.x, efetivo.y, CAL, EXPANDIDO, vivo, ESTADO_CALIBRADO);
  assert.ok(r.cursor !== null && cursorEsperado !== null);
  assert.ok(Math.abs(r.cursor.lat - cursorEsperado.lat) < 1e-9);
  assert.ok(Math.abs(r.cursor.lng - cursorEsperado.lng) < 1e-9);
});

test("executarAutoPinNoDom: desfazer gesto restaura o estado vivo inicial, nao a calibracao", async () => {
  const alvo = { lat: 48.8584, lng: 2.2945 };
  const deslocado: EstadoMapa = { zoom: 1, lat: 11.9011825, lng: 9.33602972 };
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  let estado: EstadoMapa = { ...deslocado };
  let restauradoPara: EstadoMapa | null = null;
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [], gestos: { zoomDelta: -160, pausaAposZoomMs: 10, arrasto: { dx: 0, dy: 0 }, pausaAposArrastoMs: 10 } },
    estadoMapa: async () => ({ ...estado }),
    zoomMapa: async () => {
      estado = { zoom: 4, lat: 60, lng: -100 };
      return { ok: true };
    },
    restaurarMapa: async (e) => {
      restauradoPara = { ...e };
      estado = { ...e };
      return true;
    },
  };
  const r = await executarAutoPinNoDom(
    { lat: alvo.lat, lng: alvo.lng, submit: false, panoId: "pano-restaura-deslocado" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  assert.deepEqual(restauradoPara, deslocado);
  assert.deepEqual(estado, deslocado);
  assert.ok(r.passos.includes("gesto-desfeito"));
  const esperado = geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, CAL, EXPANDIDO, deslocado, ESTADO_CALIBRADO);
  assert.ok(esperado !== null && r.clique !== null);
  const efetivo = pixelCliqueEfetivo(esperado.x, esperado.y);
  assert.deepEqual({ x: r.clique.x, y: r.clique.y }, efetivo);
  const cursorEsperado = pixelParaGeoMiniMapaTransformado(efetivo.x, efetivo.y, CAL, EXPANDIDO, deslocado, ESTADO_CALIBRADO);
  assert.ok(r.cursor !== null && cursorEsperado !== null);
  assert.ok(Math.abs(r.cursor.lat - cursorEsperado.lat) < 1e-9);
  assert.ok(Math.abs(r.cursor.lng - cursorEsperado.lng) < 1e-9);
});

test("montarExpressaoEstadoMapaMiniMapa/Restaurar: localizam o mapa e interpretam o estado", () => {
  const exp = montarExpressaoEstadoMapaMiniMapa(COMPLETO);
  assert.match(exp, /__reactFiber/);
  assert.match(exp, /getCenter/);
  const expR = montarExpressaoRestaurarMapaMiniMapa(COMPLETO, {
    zoom: 1,
    lat: 11.674594555498704,
    lng: 0.574449137152115,
  });
  assert.match(expR, /setZoom\(1\)/);
  assert.match(expR, /setCenter\(\{ lat: 11\.674594555498704, lng: 0\.574449137152115 \}\)/);
  assert.deepEqual(interpretarEstadoMapa('{"ok":true,"zoom":2.5,"lat":10,"lng":-20}'), {
    zoom: 2.5,
    lat: 10,
    lng: -20,
  });
  assert.equal(interpretarEstadoMapa('{"ok":false,"motivo":"x"}'), null);
  assert.equal(interpretarEstadoMapa({ zoom: 99, lat: 0, lng: 0 }), null);
  assert.equal(interpretarEstadoMapa("nao json"), null);
});

test("executarAutoPinNoDom: zoom + arrasto humanizados reprojetam o alvo e registram heatmap", async () => {
  const alvo = { lat: 15.2, lng: 4.1 };
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  let estado: EstadoMapa = { ...ESTADO_CALIBRADO };
  const inicial = { ...estado };
  const gestos: Array<{ tipo: string; deltaY?: number }> = [];
  const img = imagemMapa(EXPANDIDO, () => COR_TERRA);
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: {
      intermediarios: [{ dx: 15, dy: 10, pausaMs: 300 }],
      gestos: { zoomDelta: -160, pausaAposZoomMs: 600, arrasto: { dx: 30, dy: -20 }, pausaAposArrastoMs: 450 },
    },
    estadoMapa: async () => ({ ...estado }),
    zoomMapa: async (_x, _y, deltaY) => {
      gestos.push({ tipo: "zoom", deltaY });
      estado = { ...estado, zoom: estado.zoom + 2 };
      return { ok: true };
    },
    arrastarMapa: async () => {
      gestos.push({ tipo: "arrasto" });
      estado = { ...estado, lat: estado.lat + 4, lng: estado.lng - 9 };
      return { ok: true };
    },
    capturarMapa: async () => img,
    restaurarMapa: async () => {
      throw new Error("nao deveria restaurar");
    },
  };
  const r = await executarAutoPinNoDom(
    { lat: alvo.lat, lng: alvo.lng, submit: true, panoId: "pano-gestos" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  assert.deepEqual(gestos.map((g) => g.tipo), ["zoom", "arrasto"]);
  assert.equal(gestos[0]?.deltaY, -160);
  assert.equal(r.gestosMapa.length, 2);
  assert.equal(r.gestosMapa[0]?.ok, true);
  assert.equal(r.gestosMapa[0]?.zoomAntes, 1);
  assert.equal(r.gestosMapa[0]?.zoomDepois, 3);
  assert.equal(r.gestosMapa[1]?.dx, 30);
  assert.equal(r.gestosMapa[1]?.dy, -20);
  assert.equal(r.mascaraAgua?.disponivel, true);
  const esperado = geoParaPixelMiniMapaTransformado(alvo.lat, alvo.lng, CAL, EXPANDIDO, estado, inicial);
  assert.ok(esperado !== null);
  assert.ok(r.clique !== null);
  const efetivo = pixelCliqueEfetivo(esperado.x, esperado.y);
  assert.deepEqual({ x: r.clique.x, y: r.clique.y }, efetivo);
  const inverso = pixelParaGeoMiniMapaTransformado(efetivo.x, efetivo.y, CAL, EXPANDIDO, estado, inicial);
  assert.ok(inverso !== null);
  const cursorEsperado = pixelParaGeoMiniMapaTransformado(esperado.x, esperado.y, CAL, EXPANDIDO, estado, inicial);
  assert.ok(cursorEsperado !== null && Math.abs(cursorEsperado.lat - alvo.lat) < 1e-6);
  assert.ok(r.cursor !== null);
  assert.ok(Math.abs(r.cursor.lat - inverso.lat) < 1e-9 && Math.abs(r.cursor.lng - inverso.lng) < 1e-9);
  assert.deepEqual(r.passos, ["mapa-zoom", "mapa-arrasto", "mascara", "mapa-1", "alvo", "guess"]);
  assert.equal(r.cliquesMapa.length, 3);
  assert.deepEqual(r.cliquesMapa.map((c) => c.tipo), ["intermediario", "alvo", "guess"]);
  const [c1, c2, c3] = r.cliquesMapa;
  assert.ok(c1 !== undefined && c1.fx !== null && c1.fy !== null && c1.fx >= 0 && c1.fx <= 1 && c1.fy >= 0 && c1.fy <= 1);
  assert.equal(c1.agua, false);
  assert.equal(c1.ajustado, false);
  assert.ok(c1.geo !== null && Number.isFinite(c1.geo.lat));
  assert.ok(c2 !== undefined && c2.geo !== null);
  assert.ok(Math.abs(c2.geo.lat - inverso.lat) < 1e-9 && Math.abs(c2.geo.lng - inverso.lng) < 1e-9);
  assert.equal(c3?.tipo, "guess");
  assert.equal(c3?.fx, null);
  assert.equal(c3?.geo, null);
  assert.equal(m.cliques.length, 3, "intermediario + alvo + guess");
  assert.equal(m.cliques[2]?.x, GUESS_RECT.x + GUESS_RECT.width / 2);
});

test("executarAutoPinNoDom: intermediario na agua desvia para terra; alvo final na agua permanece no alvo", async () => {
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  const img = imagemMapa(EXPANDIDO, (ix) => (ix < 220 ? COR_AGUA : COR_TERRA));
  const geoAlvo = pixelParaGeoMiniMapa(EXPANDIDO.x + 170, EXPANDIDO.y + 200, CAL, EXPANDIDO);
  assert.ok(geoAlvo !== null);
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [{ dx: -40, dy: 15, pausaMs: 0 }] },
    capturarMapa: async () => img,
  };
  const r = await executarAutoPinNoDom(
    { lat: geoAlvo.lat, lng: geoAlvo.lng, submit: true, panoId: "pano-agua" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  assert.equal(r.mascaraAgua?.disponivel, true);
  const mask = construirMascaraAgua(img, EXPANDIDO);
  assert.ok(mask !== null);
  assert.equal(pixelEhAgua(mask, EXPANDIDO.x + 170, EXPANDIDO.y + 200), true);
  assert.equal(m.cliques.length, 3, "intermediario + alvo + guess");
  assert.equal(pixelEhAgua(mask, m.cliques[0]!.x, m.cliques[0]!.y), false, "intermediario desviado para terra");
  const alvoProjetado = geoParaPixelMiniMapa(geoAlvo.lat, geoAlvo.lng, CAL, EXPANDIDO);
  assert.ok(alvoProjetado !== null);
  const alvoEfetivo = pixelCliqueEfetivo(alvoProjetado.x, alvoProjetado.y);
  assert.deepEqual(
    { x: m.cliques[1]!.x, y: m.cliques[1]!.y },
    alvoEfetivo,
    "alvo final clicado no pixel efetivo (inteiro) mais proximo, sem desvio pela mascara",
  );
  const geoEfetivo = pixelParaGeoMiniMapa(alvoEfetivo.x, alvoEfetivo.y, CAL, EXPANDIDO);
  assert.ok(geoEfetivo !== null);
  const ci = r.cliquesMapa[0]!;
  const ca = r.cliquesMapa[1]!;
  assert.equal(ci.tipo, "intermediario");
  assert.equal(ca.tipo, "alvo");
  assert.equal(ci.agua, true);
  assert.equal(ci.ajustado, true);
  assert.ok(ci.pedidoX !== undefined && ci.pedidoY !== undefined);
  assert.equal(pixelEhAgua(mask, ci.x, ci.y), false);
  assert.equal(ca.agua, true);
  assert.equal(ca.ajustado, false);
  assert.equal(ca.pedidoX, undefined);
  assert.equal(ca.pedidoY, undefined);
  assert.ok(Math.abs(ca.x - (EXPANDIDO.x + 170)) <= 0.5 && Math.abs(ca.y - (EXPANDIDO.y + 200)) <= 0.5);
  assert.ok(ca.geo !== null && Math.abs(ca.geo.lat - geoEfetivo.lat) < 1e-9 && Math.abs(ca.geo.lng - geoEfetivo.lng) < 1e-9);
  assert.ok(r.cursor !== null && r.clique !== null);
  assert.ok(Math.abs(r.cursor.lat - geoEfetivo.lat) < 1e-9);
  assert.ok(Math.abs(r.cursor.lng - geoEfetivo.lng) < 1e-9);
  assert.deepEqual(r.passos, ["mascara", "mapa-1", "alvo", "guess"]);
});

test("executarAutoPinNoDom: alvo em ilha minuscula no zoom mundo nao e arrastado para terra distante", async () => {
  // Guam no mapa-mundi expandido: ~1 px equivale a dezenas de km. A ilha cai
  // em pixel classificado como agua; a mascara nao pode procurar terra em
  // raio amplo (antes movia o pino ~1850 km ate Papua/Nova Guine).
  const alvo = { lat: 13.465626, lng: 144.686523 };
  const estatico = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
  assert.ok(estatico !== null && estatico.clampado === false);
  assert.ok(estatico.x > EXPANDIDO.x + 470, `pixel esperado perto da borda direita: ${estatico.x}`);
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  // Terra firme falsa (~360 px de distancia) na esquerda; todo o resto e agua.
  const img = imagemMapa(EXPANDIDO, (ix) => (ix < 150 ? COR_TERRA : COR_AGUA));
  const mask = construirMascaraAgua(img, EXPANDIDO);
  assert.ok(mask !== null);
  assert.equal(pixelEhAgua(mask, estatico.x, estatico.y), true);
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [], gestos: null },
    capturarMapa: async () => img,
  };
  const r = await executarAutoPinNoDom(
    { lat: alvo.lat, lng: alvo.lng, submit: true, panoId: "pano-guam" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  assert.equal(r.guess.clicado, true);
  assert.ok(r.clique !== null);
  const efetivo = pixelCliqueEfetivo(estatico.x, estatico.y);
  assert.deepEqual({ x: r.clique.x, y: r.clique.y }, efetivo);
  assert.ok(Math.abs(r.clique.x - estatico.x) <= 0.5 && Math.abs(r.clique.y - estatico.y) <= 0.5);
  assert.ok(r.cursor !== null);
  const cursorEsperado = pixelParaGeoMiniMapa(efetivo.x, efetivo.y, CAL, EXPANDIDO);
  assert.ok(cursorEsperado !== null);
  assert.ok(Math.abs(r.cursor.lat - cursorEsperado.lat) < 1e-9, `lat ${r.cursor.lat} vs ${cursorEsperado.lat}`);
  assert.ok(Math.abs(r.cursor.lng - cursorEsperado.lng) < 1e-9, `lng ${r.cursor.lng} vs ${cursorEsperado.lng}`);
  const ca = r.cliquesMapa.find((c) => c.tipo === "alvo");
  assert.ok(ca !== undefined);
  assert.equal(ca.agua, true);
  assert.equal(ca.ajustado, false);
  assert.equal(ca.pedidoX, undefined);
  assert.equal(r.pixel?.clampado, false);
  assert.deepEqual(r.passos, ["mascara", "alvo", "guess"]);
});

test("executarAutoPinNoDom: gestos que clampam o alvo sao desfeitos e reprojetam no baseline", async () => {
  const alvo = { lat: 48.8584, lng: 2.2945 };
  const inicial: EstadoMapa = { ...ESTADO_CALIBRADO };
  const terraImg = imagemMapa(EXPANDIDO, () => COR_TERRA);

  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  let estado: EstadoMapa = { ...inicial };
  let restauros = 0;
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [], gestos: { zoomDelta: -160, pausaAposZoomMs: 10, arrasto: { dx: 0, dy: 0 }, pausaAposArrastoMs: 10 } },
    estadoMapa: async () => ({ ...estado }),
    zoomMapa: async () => {
      // Zoom alto com centro longe do alvo: projecao de Paris sai do mapa.
      estado = { zoom: 4, lat: 60, lng: -100 };
      return { ok: true };
    },
    capturarMapa: async () => terraImg,
    restaurarMapa: async (e) => {
      restauros++;
      estado = { ...e };
      return true;
    },
  };
  const r = await executarAutoPinNoDom(
    { lat: alvo.lat, lng: alvo.lng, submit: false, panoId: "pano-restaura-clamp" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  assert.equal(restauros, 1);
  assert.deepEqual(estado, inicial);
  assert.ok(r.passos.includes("gesto-desfeito"));
  assert.equal(r.passos.at(-1), "alvo");
  const estatico = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
  assert.ok(estatico !== null && r.clique !== null);
  const efetivo = pixelCliqueEfetivo(estatico.x, estatico.y);
  assert.deepEqual({ x: r.clique.x, y: r.clique.y }, efetivo);
  assert.equal(r.pixel?.clampado, false);
  assert.equal(r.cliquesMapa.at(-1)?.agua, false);
});

test("executarAutoPinNoDom: intermediario no oceano e pulado; mascara ausente nao bloqueia", async () => {
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  const img = imagemMapa(EXPANDIDO, (ix) => (ix < 460 ? COR_AGUA : COR_TERRA));
  const geoAlvo = pixelParaGeoMiniMapa(EXPANDIDO.x + 500, EXPANDIDO.y + 200, CAL, EXPANDIDO);
  assert.ok(geoAlvo !== null);
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: { intermediarios: [{ dx: -240, dy: 0, pausaMs: 0 }, { dx: 20, dy: 10, pausaMs: 0 }] },
    capturarMapa: async () => img,
  };
  const r = await executarAutoPinNoDom(
    { lat: geoAlvo.lat, lng: geoAlvo.lng, submit: false, panoId: "pano-pula" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  assert.deepEqual(r.passos, ["mascara", "mapa-1-pulado", "mapa-2", "alvo"]);
  assert.equal(r.intermediarios.length, 1);
  assert.deepEqual(r.cliquesMapa.map((c) => [c.tipo, c.indice, c.agua, c.ajustado]), [
    ["intermediario", 2, false, false],
    ["alvo", 0, false, false],
  ]);
  assert.equal(m.cliques.length, 2);

  const m2 = criarMundo({ mini: { ...EXPANDIDO } });
  const base2 = depsDoMundo(m2);
  const deps2: DependenciasAutoPin = {
    ...base2,
    palpite: { intermediarios: [], gestos: null },
    capturarMapa: async () => null,
  };
  const r2 = await executarAutoPinNoDom(
    { lat: geoAlvo.lat, lng: geoAlvo.lng, submit: false, panoId: "pano-sem-mascara" },
    COMPLETO,
    deps2,
  );
  assert.equal(r2.executado, true, r2.motivo);
  assert.equal(r2.mascaraAgua?.disponivel, false);
  assert.deepEqual(r2.passos, ["alvo"]);
  assert.equal(r2.cliquesMapa.length, 1);
  assert.equal(r2.cliquesMapa[0]?.agua, null);
  assert.equal(r2.cliquesMapa[0]?.ajustado, false);
  assert.ok((r2.cliquesMapa[0]?.fx ?? -1) >= 0 && (r2.cliquesMapa[0]?.fx ?? 2) <= 1);
});

test("executarAutoPinNoDom: sem estadoMapa os gestos do plano sao ignorados", async () => {
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  let zoomChamadas = 0;
  let arrastoChamadas = 0;
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: {
      intermediarios: [],
      gestos: { zoomDelta: -160, pausaAposZoomMs: 10, arrasto: { dx: 25, dy: 15 }, pausaAposArrastoMs: 10 },
    },
    zoomMapa: async () => {
      zoomChamadas++;
      return { ok: true };
    },
    arrastarMapa: async () => {
      arrastoChamadas++;
      return { ok: true };
    },
  };
  const r = await executarAutoPinNoDom(
    { lat: 10, lng: 10, submit: false, panoId: "pano-sem-estado" },
    COMPLETO,
    deps,
  );
  assert.equal(r.executado, true, r.motivo);
  assert.equal(zoomChamadas, 0);
  assert.equal(arrastoChamadas, 0);
  assert.deepEqual(r.gestosMapa, []);
  assert.deepEqual(r.passos, ["alvo"]);
});

test("executarAutoPinNoDom: orcamento pressa/emergencia pula gestos, intermediarios e pausas mas clica alvo + GUESS", async () => {
  const alvo = { lat: 15.2, lng: 4.1 };
  const inicial: EstadoMapa = { ...ESTADO_CALIBRADO };
  const palpite = {
    intermediarios: [{ dx: 15, dy: 10, pausaMs: 300 }],
    gestos: { zoomDelta: -160, pausaAposZoomMs: 600, arrasto: { dx: 30, dy: -20 }, pausaAposArrastoMs: 450 },
  };
  for (const restanteS of [8, 4]) {
    const m = criarMundo({ mini: { ...EXPANDIDO } });
    const base = depsDoMundo(m);
    const pausas: number[] = [];
    let zoomChamadas = 0;
    let arrastoChamadas = 0;
    const orcamento = planejarOrcamentoTempo({ restanteS, agoraMs: 1000 });
    assert.notEqual(orcamento.nivel, "normal");
    assert.equal(orcamento.permiteGestos, false);
    assert.equal(orcamento.permiteIntermediarios, false);
    const deps: DependenciasAutoPin = {
      ...base,
      dormir: async (ms: number) => {
        pausas.push(ms);
        await base.dormir(ms);
      },
      palpite,
      estadoMapa: async () => ({ ...inicial }),
      zoomMapa: async () => {
        zoomChamadas++;
        return { ok: true };
      },
      arrastarMapa: async () => {
        arrastoChamadas++;
        return { ok: true };
      },
      orcamento,
    };
    const r = await executarAutoPinNoDom(
      { lat: alvo.lat, lng: alvo.lng, submit: true, panoId: `pano-${restanteS}` },
      COMPLETO,
      deps,
    );
    assert.equal(r.executado, true, r.motivo);
    assert.equal(zoomChamadas, 0, "gesto de zoom pulado pelo orcamento");
    assert.equal(arrastoChamadas, 0, "arrasto pulado pelo orcamento");
    assert.equal(r.gestosMapa.length, 0);
    assert.equal(r.intermediarios.length, 0);
    assert.deepEqual(r.passos, ["alvo", "guess"]);
    assert.equal(r.cliquesMapa.map((c) => c.tipo).join(","), "alvo,guess");
    assert.equal(r.guess.clicado, true);
    assert.equal(m.cliques.length, 2, "alvo + GUESS sempre clicados");
    const estatico = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
    assert.ok(estatico !== null && r.clique !== null);
    assert.deepEqual({ x: r.clique.x, y: r.clique.y }, pixelCliqueEfetivo(estatico.x, estatico.y));
    if (orcamento.nivel === "emergencia") {
      assert.equal(orcamento.pausaMaxMs, 0);
      assert.equal(pausas.length, 0, "emergencia nao dorme");
    } else {
      assert.equal(orcamento.pausaMaxMs, 300);
      assert.ok(pausas.every((p) => p <= 300), `pausas ${pausas.join(",")}`);
    }
  }
});

test("executarAutoPinNoDom: pausa clampada por pausaMaxMs do orcamento; prazo apertado pula intermediarios", async () => {
  const alvo = { lat: 15.2, lng: 4.1 };
  const inicial: EstadoMapa = { ...ESTADO_CALIBRADO };
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  let estado: EstadoMapa = { ...inicial };
  const pausas: number[] = [];
  const orcamento: OrcamentoTempo = {
    ...planejarOrcamentoTempo({ restanteS: 15, agoraMs: 1000 }),
    pausaMaxMs: 100,
  };
  const deps: DependenciasAutoPin = {
    ...base,
    dormir: async (ms: number) => {
      pausas.push(ms);
      await base.dormir(ms);
    },
    palpite: {
      intermediarios: [{ dx: 15, dy: 10, pausaMs: 300 }],
      gestos: { zoomDelta: -160, pausaAposZoomMs: 600, arrasto: { dx: 30, dy: -20 }, pausaAposArrastoMs: 450 },
    },
    estadoMapa: async () => ({ ...estado }),
    zoomMapa: async () => {
      estado = { ...estado, zoom: estado.zoom + 2 };
      return { ok: true };
    },
    arrastarMapa: async () => {
      estado = { ...estado, lat: estado.lat + 4, lng: estado.lng - 9 };
      return { ok: true };
    },
    orcamento,
  };
  const r = await executarAutoPinNoDom({ lat: alvo.lat, lng: alvo.lng, submit: true, panoId: "pano-clamp" }, COMPLETO, deps);
  assert.equal(r.executado, true, r.motivo);
  assert.equal(r.gestosMapa.length, 2, "nivel normal ainda faz gestos");
  assert.equal(r.intermediarios.length, 1);
  assert.ok(pausas.length >= 3, `pausas ${pausas.join(",")}`);
  assert.ok(pausas.every((p) => p <= 100), `todas as pausas <= pausaMaxMs: ${pausas.join(",")}`);
  assert.ok(r.guess.clicado);

  // Orcamento normal, mas perto do prazo: gestos (3200+reserva) e intermediarios (1400+reserva) pulados.
  const m2 = criarMundo({ mini: { ...EXPANDIDO }, relogio: 10_400 });
  const base2 = depsDoMundo(m2);
  let zoom2 = 0;
  let arrasto2 = 0;
  const orcPrazo = planejarOrcamentoTempo({ restanteS: 15, agoraMs: 1000 }); // prazo 13500
  assert.equal(orcPrazo.nivel, "normal");
  const deps2: DependenciasAutoPin = {
    ...base2,
    palpite: {
      intermediarios: [{ dx: 15, dy: 10, pausaMs: 300 }],
      gestos: { zoomDelta: -160, pausaAposZoomMs: 600, arrasto: { dx: 30, dy: -20 }, pausaAposArrastoMs: 450 },
    },
    estadoMapa: async () => ({ ...inicial }),
    zoomMapa: async () => {
      zoom2++;
      return { ok: true };
    },
    arrastarMapa: async () => {
      arrasto2++;
      return { ok: true };
    },
    orcamento: orcPrazo,
  };
  const r2 = await executarAutoPinNoDom({ lat: alvo.lat, lng: alvo.lng, submit: true, panoId: "pano-prazo" }, COMPLETO, deps2);
  assert.equal(r2.executado, true, r2.motivo);
  assert.equal(zoom2, 0);
  assert.equal(arrasto2, 0);
  assert.equal(r2.intermediarios.length, 0);
  assert.ok(r2.passos.includes("mapa-1-pulado-tempo"));
  assert.ok(r2.passos.includes("alvo"));
  assert.ok(r2.passos.includes("guess"));
  assert.equal(r2.guess.clicado, true);
});

test("executarAutoPinNoDom: estado ilegivel apos zoom desfaz pelo zoom inverso e ainda clica alvo + GUESS", async () => {
  const alvo = { lat: 15.2, lng: 4.1 };
  const baseEstado: EstadoMapa = { ...ESTADO_CALIBRADO };
  const m = criarMundo({ mini: { ...EXPANDIDO } });
  const base = depsDoMundo(m);
  let estado: EstadoMapa = { ...baseEstado };
  let leituras = 0;
  const zoomDeltas: number[] = [];
  const deps: DependenciasAutoPin = {
    ...base,
    palpite: {
      intermediarios: [{ dx: 15, dy: 10, pausaMs: 100 }],
      gestos: { zoomDelta: -160, pausaAposZoomMs: 50, arrasto: { dx: 30, dy: -20 }, pausaAposArrastoMs: 50 },
    },
    estadoMapa: async () => {
      leituras++;
      return leituras === 1 ? { ...estado } : null;
    },
    zoomMapa: async (_x, _y, deltaY) => {
      zoomDeltas.push(deltaY);
      estado = { ...estado, zoom: estado.zoom + (deltaY < 0 ? 2 : -2) };
      return { ok: true };
    },
    arrastarMapa: async () => ({ ok: true }),
  };
  const r = await executarAutoPinNoDom({ lat: alvo.lat, lng: alvo.lng, submit: true, panoId: "pano-desfaz" }, COMPLETO, deps);
  assert.equal(r.executado, true, r.motivo);
  assert.deepEqual(zoomDeltas, [-160, 160], "zoom aplicado e desfeito pelo inverso");
  assert.ok(r.passos.includes("gesto-desfeito"));
  assert.equal(r.gestosMapa.length, 1);
  assert.equal(r.gestosMapa[0]?.ok, true);
  assert.equal(r.guess.clicado, true);
  assert.equal(r.cliquesMapa.map((c) => c.tipo).join(","), "intermediario,alvo,guess");
  const estatico = geoParaPixelMiniMapa(alvo.lat, alvo.lng, CAL, EXPANDIDO);
  assert.ok(estatico !== null && r.clique !== null);
  assert.deepEqual(
    { x: r.clique.x, y: r.clique.y },
    pixelCliqueEfetivo(estatico.x, estatico.y),
    "projecao volta ao baseline apos desfazer",
  );
});

test("esperarGuessHabilitadoDom: timeout sem GUESS habilitado (presente e ausente)", async () => {
  const desab = criarMundo({ habilitaGuessNoPin: false, mini: { ...EXPANDIDO } });
  const r = await esperarGuessHabilitadoDom(COMPLETO, depsDoMundo(desab));
  assert.equal(r.ok, false);
  assert.match(r.motivo, /GUESS desabilitado/);
  const ausente = criarMundo({ guessPresente: false, mini: { ...EXPANDIDO } });
  const r2 = await esperarGuessHabilitadoDom(COMPLETO, depsDoMundo(ausente));
  assert.equal(r2.ok, false);
  assert.match(r2.motivo, /GUESS ausente/);
  const pronto = criarMundo({ guessHabilitado: true, mini: { ...EXPANDIDO } });
  const r3 = await esperarGuessHabilitadoDom(COMPLETO, depsDoMundo(pronto));
  assert.equal(r3.ok, true);
  assert.deepEqual(r3.rect, GUESS_RECT);
  assert.equal((await esperarGuessHabilitadoDom(null, depsDoMundo(pronto))).ok, false);
});
