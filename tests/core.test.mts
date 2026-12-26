import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import {
  ABAS,
  ABAS_AVANCADAS,
  ASAR,
  BLOCOS_PAINEL,
  CAPACIDADE_HISTORICO,
  CHAVE_CONFIG,
  CHAVE_DICA,
  CHAVE_ONBOARDING,
  CONFIG_PADRAO,
  CONTROLES,
  CONTROLES_BASICOS,
  CONTROLES_BOTOES,
  CONTROLES_EDITAVEIS,
  DICA_MS,
  FONTES_UI,
  IDS_CONTROLES,
  MemoryStorageCore,
  PRESETS,
  RAIO_TERRA_M,
  STEAM_APPID,
  StoreCore,
  TOOLTIPS_CONTROLES,
  VERSOES_APP,
  VERSAO_CORE,
  aplicarKill,
  aplicarPatch,
  aplicarPreset,
  calcularAtrasoMs,
  carregarConfig,
  clonarConfig,
  clonarEstado,
  confiancaDe,
  criarEstado,
  decidirAutoPano,
  detectarPreset,
  desprojetarMercator,
  dicaControle,
  dicaPendente,
  distanciaPalpiteM,
  entradaHistorico,
  estadoCabecalho,
  formatarCoord,
  formatarDistancia,
  formatarLatencia,
  haversineM,
  Historico,
  lerControle,
  marcarDicaVista,
  marcarOnboardingVisto,
  montarDiagnostico,
  montarLinhasHud,
  montarPedidoAuto,
  normalizarLng,
  normalizarTecla,
  onboardingPendente,
  podeDispararAuto,
  projetarMercator,
  reduzirOnde,
  reduzirPalpite,
  reduzirPano,
  reduzirResposta,
  registrarErroInterno,
  registrarPin,
  respostaAceitavel,
  resumoContadores,
  resumoVersoes,
  resetarConfig,
  rotuloFonte,
  rotuloPreset,
  rotuloTecla,
  salvarConfig,
  sanitizarEventoHud,
  sanitizarOnde,
  sanitizarPalpite,
  sanitizarPano,
  sanitizarResposta,
  sanitizarResumoAutoplay,
  teclaConflita,
  teclaDoEvento,
  textoDicaHud,
  truncarPanoId,
  type ConfigCore,
  type EspecificacaoControle,
  type EstadoCore,
  type StorageLike,
} from "../src/core/nucleo.js";
import { criarUi, type AcoesUi } from "../src/core/ui.js";

const T0 = new Date("2026-12-16T12:00:00.000Z");
const PANO = "8gzc_5BP-ACBDvCSGoGFkw";

function spec(id: string): EspecificacaoControle {
  const s = CONTROLES.find((c) => c.id === id);
  assert.ok(s, `controle ${id} existe`);
  return s;
}

function estadoComRespostaOk(): EstadoCore {
  let estado = criarEstado(T0);
  const pano = sanitizarPano(
    { panoId: PANO, rodada: 3, total: 5, modo: "move", url: "https://www.geoguessr.com/steam" },
    T0,
  );
  assert.ok(pano);
  estado = reduzirPano(estado, pano, true);
  const resposta = sanitizarResposta(
    {
      ok: true,
      lat: -2.4508646682022626,
      lng: 29.091014622241435,
      fonte: "keyless-rpc",
      confianca: 0.9,
      latencia_ms: 38,
      pais: "BR",
      cache: "miss",
      erro_vs_reveal_m: 4.12,
    },
    T0,
  );
  return reduzirResposta(estado, resposta);
}

test("CONTROLES: 60 ids únicos, 56 editáveis + 4 botões, 9 abas", () => {
  const esperados = [
    "loc.on", "loc.source", "loc.cache", "loc.ttl", "loc.confirm", "loc.hud", "loc.decimals", "loc.country",
    "map.marker", "map.line", "map.dist", "map.zoom", "map.style",
    "auto.pin", "auto.submit", "auto.only_move", "auto.delay", "auto.jitter",
    "human.on", "human.perfil", "human.offset", "human.mouse", "human.actions", "human.max_daily",
    "human.range", "human.range_min", "human.range_max", "human.janela_inicio", "human.janela_fim", "human.fadiga_apos",
    "human.max_derrotas", "human.pausa_min", "human.pausa_max", "human.pausa_longa_min", "human.pausa_longa_max", "human.pausa_longa_apos",
    "play.on", "play.mode", "play.requeue", "play.max_hour", "play.cooldown_s", "play.max_loss",
    "play.legit", "play.legit_mode", "play.legit_cada",
    "custom.on", "custom.mode", "custom.chance", "custom.cooldown_s",
    "diag.frames", "diag.export", "diag.sel", "diag.version",
    "cfg.hotkey", "cfg.kill", "cfg.stealth", "cfg.streamer", "cfg.injecao", "cfg.card", "cfg.reset",
  ];
  assert.deepEqual([...IDS_CONTROLES], esperados);
  assert.equal(CONTROLES.length, 60);
  assert.equal(new Set(IDS_CONTROLES).size, 60);
  assert.equal(CONTROLES_EDITAVEIS.length, 56);
  assert.equal(CONTROLES_BOTOES.length, 4);
  assert.equal(CONTROLES_EDITAVEIS.filter((c) => c.tipo !== "button").length, 56);
  assert.deepEqual(
    CONTROLES_BOTOES.map((c) => c.id),
    ["diag.export", "diag.sel", "diag.version", "cfg.reset"],
  );
  assert.deepEqual(
    ABAS.map((a) => a.id),
    ["locator", "mapa", "auto", "human", "play", "custom", "meta", "diag", "cfg"],
  );
  const porAba = (aba: string): number => CONTROLES.filter((c) => c.aba === aba).length;
  assert.deepEqual(
    [
      porAba("locator"),
      porAba("mapa"),
      porAba("auto"),
      porAba("human"),
      porAba("play"),
      porAba("custom"),
      porAba("diag"),
      porAba("cfg"),
    ],
    [8, 5, 5, 18, 9, 4, 4, 7],
  );
});

test("defaults dos 60 controles batem com menu.json", () => {
  assert.deepEqual(CONFIG_PADRAO, {
    loc: { on: true, source: "keyless-rpc", cache: true, ttl: 24, confirm: true, hud: true, decimals: 5, country: true },
    map: { marker: true, line: true, dist: true, zoom: 3, style: "crosshair" },
    auto: { pin: false, submit: false, only_move: true, delay: 400, jitter: 120 },
    human: {
      on: false,
      perfil: "auto",
      offset: true,
      mouse: true,
      actions: true,
      max_daily: 30,
      range: "off",
      range_min: 3500,
      range_max: 4700,
      janela_inicio: 0,
      janela_fim: 24,
      fadiga_apos: 10,
      max_derrotas: 3,
      pausa_min: 15,
      pausa_max: 45,
      pausa_longa_min: 60,
      pausa_longa_max: 180,
      pausa_longa_apos: 5,
    },
    play: {
      on: false,
      mode: "solo",
      requeue: true,
      max_hour: 10,
      cooldown_s: 60,
      max_loss: 3,
      legit: false,
      legit_mode: "vitorias",
      legit_cada: 3,
    },
    custom: { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 },
    diag: { frames: false },
    cfg: { hotkey: "RSHIFT", kill: "F9", stealth: true, streamer: false, lang: "pt", injecao: true, card: true },
  });
  for (const c of CONTROLES) {
    if (c.tipo === "button") {
      assert.equal(c.padrao, undefined);
      continue;
    }
    assert.deepEqual(lerControle(CONFIG_PADRAO, c.id), c.padrao, `default de ${c.id}`);
  }
});

test("dropdown de fonte: keyless-rpc/manual/cache com default keyless-rpc", () => {
  assert.deepEqual([...FONTES_UI], ["keyless-rpc", "manual", "cache"]);
  assert.equal(CONFIG_PADRAO.loc.source, "keyless-rpc");
  assert.deepEqual([...(spec("loc.source").opcoes ?? [])], ["keyless-rpc", "manual", "cache"]);
  assert.deepEqual([...(spec("map.style").opcoes ?? [])], ["pin", "circle", "crosshair"]);
  assert.deepEqual([...(spec("loc.decimals").opcoes ?? [])], ["4", "5", "6"]);
  assert.deepEqual([...(spec("custom.mode").opcoes ?? [])], ["espelhar", "gg", "aleatorio"]);
  assert.deepEqual([...(spec("play.legit_mode").opcoes ?? [])], ["vitorias", "partidas"]);
});

test("play.legit: patch valida toggle, modo e cada; preset vira Personalizado", () => {
  const base = clonarConfig(CONFIG_PADRAO);
  const c = aplicarPatch(base, { "play.legit": true, "play.legit_mode": "partidas", "play.legit_cada": 7 });
  assert.equal(c.play.legit, true);
  assert.equal(c.play.legit_mode, "partidas");
  assert.equal(c.play.legit_cada, 7);
  assert.equal(detectarPreset(c), null);
  const invalidoModo = aplicarPatch(c, { "play.legit_mode": "x" });
  assert.equal(invalidoModo.play.legit_mode, "partidas", "modo invalido nao aplica");
  const invalidoBool = aplicarPatch(c, { "play.legit": "sim" });
  assert.equal(invalidoBool.play.legit, true, "bool invalido nao aplica");
  assert.equal(aplicarPatch(base, { "play.legit_cada": 0 }).play.legit_cada, 1, "slider clampa no minimo");
  assert.equal(aplicarPatch(base, { "play.legit_cada": 99 }).play.legit_cada, 20, "slider clampa no maximo");
  assert.equal(aplicarPatch(base, { "play.legit_cada": "abc" }).play.legit_cada, 3, "valor invalido mantem default");
});

test("cfg.injecao: default true, patch valida booleano, preset/clone preservam", () => {
  assert.equal(CONFIG_PADRAO.cfg.injecao, true);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.injecao": false }).cfg.injecao, false);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { injecao: false } }).cfg.injecao, false);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { injecao: "nao" } }).cfg.injecao, true);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { injecao: 0 } }).cfg.injecao, true);
  const desligada = aplicarPatch(CONFIG_PADRAO, { cfg: { injecao: false } });
  assert.equal(aplicarPreset(desligada, "legit").cfg.injecao, false);
  assert.equal(aplicarPreset(desligada, "autoplay-solo").cfg.injecao, false);
  assert.equal(clonarConfig(desligada).cfg.injecao, false);
  assert.equal(lerControle(desligada, "cfg.injecao"), false);
});

test("cfg.card: default true, patch valida booleano, preset/clone preservam", () => {
  assert.equal(CONFIG_PADRAO.cfg.card, true);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.card": false }).cfg.card, false);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { card: false } }).cfg.card, false);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { card: "nao" } }).cfg.card, true);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { card: 0 } }).cfg.card, true);
  const semCard = aplicarPatch(CONFIG_PADRAO, { cfg: { card: false } });
  assert.equal(aplicarPreset(semCard, "legit").cfg.card, false);
  assert.equal(aplicarPreset(semCard, "autoplay-solo").cfg.card, false);
  assert.equal(clonarConfig(semCard).cfg.card, false);
  assert.equal(lerControle(semCard, "cfg.card"), false);
  assert.equal(spec("cfg.card").aba, "cfg");
  assert.equal(spec("cfg.card").tipo, "toggle");
});

test("custom: patch valida modo, chance e cooldown; streamer toggle", () => {
  const base = clonarConfig(CONFIG_PADRAO);
  const c = aplicarPatch(base, {
    "custom.on": true,
    "custom.mode": "gg",
    "custom.chance": 77,
    "custom.cooldown_s": 999,
    "cfg.streamer": true,
  });
  assert.equal(c.custom.on, true);
  assert.equal(c.custom.mode, "gg");
  assert.equal(c.custom.chance, 75);
  assert.equal(c.custom.cooldown_s, 120);
  assert.equal(c.cfg.streamer, true);
  assert.equal(aplicarPatch(base, { "custom.mode": "x" }).custom.mode, "espelhar");
  assert.equal(aplicarPatch(base, { "custom.cooldown_s": 0 }).custom.cooldown_s, 5);
  assert.equal(aplicarPatch(base, { "custom.chance": -20 }).custom.chance, 0);
  assert.equal(aplicarPatch(base, { "custom.on": "sim" }).custom.on, false);
});

test("aplicarPatch: aninhado, pontilhado, faixas, snap e enums", () => {
  const base = clonarConfig(CONFIG_PADRAO);
  const aninhado = aplicarPatch(base, { loc: { ttl: 48 }, auto: { pin: true } });
  assert.equal(aninhado.loc.ttl, 48);
  assert.equal(aninhado.auto.pin, true);

  const pontilhado = aplicarPatch(base, { "map.zoom": 6, "cfg.hotkey": "f10" });
  assert.equal(pontilhado.map.zoom, 6);
  assert.equal(pontilhado.cfg.hotkey, "F10");

  assert.equal(aplicarPatch(base, { "loc.ttl": 999 }).loc.ttl, 168);
  assert.equal(aplicarPatch(base, { "loc.ttl": 0 }).loc.ttl, 1);
  assert.equal(aplicarPatch(base, { "loc.ttl": "12" }).loc.ttl, 12);
  assert.equal(aplicarPatch(base, { "auto.delay": 433 }).auto.delay, 450);
  assert.equal(aplicarPatch(base, { "auto.delay": 5000 }).auto.delay, 3000);
  assert.equal(aplicarPatch(base, { "auto.jitter": -5 }).auto.jitter, 0);
  assert.equal(aplicarPatch(base, { "auto.jitter": 999 }).auto.jitter, 500);
  assert.equal(aplicarPatch(base, { "map.zoom": 0 }).map.zoom, 1);

  assert.equal(aplicarPatch(base, { "loc.source": "metadata-api" }).loc.source, "keyless-rpc");
  assert.equal(aplicarPatch(base, { "loc.source": "manual" }).loc.source, "manual");
  assert.equal(aplicarPatch(base, { "map.style": "x" }).map.style, "crosshair");
  assert.equal(aplicarPatch(base, { "loc.decimals": "7" }).loc.decimals, 5);
  assert.equal(aplicarPatch(base, { "loc.decimals": "6" }).loc.decimals, 6);
  assert.equal(aplicarPatch(base, { "loc.on": "sim" }).loc.on, true);
  assert.equal(aplicarPatch(base, { "loc.on": false }).loc.on, false);
  assert.equal(aplicarPatch(base, { "cfg.hotkey": "F13" }).cfg.hotkey, "RSHIFT");
  assert.equal(aplicarPatch(base, { "cfg.kill": "Escape" }).cfg.kill, "ESCAPE");

  assert.deepEqual(aplicarPatch(base, { "foo.bar": 1 }), base);
  assert.deepEqual(aplicarPatch(base, null), base);
  assert.deepEqual(aplicarPatch(base, "texto"), base);
  assert.deepEqual(aplicarPatch(base, [1, 2]), base);
  assert.deepEqual(base, CONFIG_PADRAO, "base não é mutada");
});

test("carregarConfig: vazio, JSON quebrado, shape errado e parcial válido", () => {
  const vazio = new MemoryStorageCore();
  assert.deepEqual(carregarConfig(vazio), CONFIG_PADRAO);
  assert.deepEqual(carregarConfig(null), CONFIG_PADRAO);
  assert.deepEqual(carregarConfig(undefined), CONFIG_PADRAO);

  const quebrado = new MemoryStorageCore();
  quebrado.setItem(CHAVE_CONFIG, "{nao-e-json");
  assert.deepEqual(carregarConfig(quebrado), CONFIG_PADRAO);

  const lista = new MemoryStorageCore();
  lista.setItem(CHAVE_CONFIG, "[]");
  assert.deepEqual(carregarConfig(lista), CONFIG_PADRAO);

  const nulo = new MemoryStorageCore();
  nulo.setItem(CHAVE_CONFIG, "null");
  assert.deepEqual(carregarConfig(nulo), CONFIG_PADRAO);

  const parcial = new MemoryStorageCore();
  parcial.setItem(CHAVE_CONFIG, JSON.stringify({ loc: { ttl: 12 }, auto: { pin: true }, cfg: { hotkey: "f7" } }));
  const cfg = carregarConfig(parcial);
  assert.equal(cfg.loc.ttl, 12);
  assert.equal(cfg.auto.pin, true);
  assert.equal(cfg.cfg.hotkey, "F7");
  assert.equal(cfg.loc.hud, true);
  assert.equal(cfg.auto.only_move, true);

  const invalido = new MemoryStorageCore();
  invalido.setItem(CHAVE_CONFIG, JSON.stringify({ loc: { source: "metadata-api", ttl: 999 }, map: { style: "x" } }));
  const cfgInvalida = carregarConfig(invalido);
  assert.equal(cfgInvalida.loc.source, "keyless-rpc");
  assert.equal(cfgInvalida.loc.ttl, 168);
  assert.equal(cfgInvalida.map.style, "crosshair");
});

test("storage que lança não derruba: fallback para defaults e save=false", () => {
  const lanca = {
    getItem(): string | null {
      throw new Error("boom");
    },
    setItem(): void {
      throw new Error("boom");
    },
  };
  assert.deepEqual(carregarConfig(lanca), CONFIG_PADRAO);
  assert.equal(salvarConfig(lanca, CONFIG_PADRAO), false);
  assert.equal(salvarConfig(null, CONFIG_PADRAO), false);
});

test("salvarConfig grava em gg_core_cfg_v1 e roundtrip carrega igual", () => {
  const mapa = new Map<string, string>();
  const storage = {
    getItem: (chave: string): string | null => mapa.get(chave) ?? null,
    setItem: (chave: string, valor: string): void => {
      mapa.set(chave, valor);
    },
  };
  const cfg = aplicarPatch(CONFIG_PADRAO, { "loc.ttl": 6, "auto.pin": true });
  assert.equal(salvarConfig(storage, cfg), true);
  assert.ok(mapa.has(CHAVE_CONFIG));
  assert.deepEqual(carregarConfig(storage), cfg);
});

test("keybinds default RSHIFT/F9 e F3/F4 fixos do menu", () => {
  assert.equal(CONFIG_PADRAO.cfg.hotkey, "RSHIFT");
  assert.equal(CONFIG_PADRAO.cfg.kill, "F9");
  assert.equal(spec("cfg.hotkey").padrao, "RSHIFT");
  assert.equal(spec("cfg.kill").padrao, "F9");
  assert.equal(spec("loc.on").hotkey, "F3");
  assert.equal(spec("loc.hud").hotkey, "F4");
  assert.equal(normalizarTecla("f8"), "F8");
  assert.equal(normalizarTecla("F9"), "F9");
  assert.equal(normalizarTecla("Escape"), "ESCAPE");
  assert.equal(normalizarTecla(" "), "SPACE");
  assert.equal(normalizarTecla("ArrowUp"), "ARROWUP");
  assert.equal(normalizarTecla("F13"), null);
  assert.equal(normalizarTecla("Dead"), null);
  assert.equal(normalizarTecla(42), null);
  assert.equal(normalizarTecla("Shift"), null);
});

test("teclaDoEvento: Shift puro usa code; RShift/LShift canônicos e aliases", () => {
  assert.equal(teclaDoEvento({ key: "Shift", code: "ShiftRight" }), "RSHIFT");
  assert.equal(teclaDoEvento({ key: "Shift", code: "ShiftLeft" }), "LSHIFT");
  assert.equal(teclaDoEvento({ key: "Shift", code: "" }), null);
  assert.equal(teclaDoEvento({ key: "Shift", code: "KeyR" }), null);
  assert.equal(teclaDoEvento({ key: "ShiftRight", code: "ShiftRight" }), "RSHIFT");
  assert.equal(teclaDoEvento({ key: "f8", code: "F8" }), "F8");
  assert.equal(teclaDoEvento({ key: "F9" }), "F9");
  assert.equal(teclaDoEvento({ key: 42 }), null);
  assert.equal(teclaDoEvento(null), null);
  for (const v of ["RShift", "rshift", "ShiftRight", "shiftright", "RightShift"]) {
    assert.equal(normalizarTecla(v), "RSHIFT", v);
  }
  for (const v of ["LShift", "lshift", "ShiftLeft", "shiftleft", "LeftShift"]) {
    assert.equal(normalizarTecla(v), "LSHIFT", v);
  }
  assert.equal(rotuloTecla("RSHIFT"), "RShift");
  assert.equal(rotuloTecla("LSHIFT"), "LShift");
  assert.equal(rotuloTecla("F9"), "F9");
});

test("config salva com F8 legado vence o default; reset volta para RSHIFT", () => {
  const storage = new MemoryStorageCore();
  storage.setItem(CHAVE_CONFIG, JSON.stringify({ cfg: { hotkey: "F8" } }));
  const legado = carregarConfig(storage);
  assert.equal(legado.cfg.hotkey, "F8");
  assert.equal(legado.cfg.kill, "F9");
  const resetada = resetarConfig(storage);
  assert.equal(resetada.cfg.hotkey, "RSHIFT");
  assert.equal(carregarConfig(storage).cfg.hotkey, "RSHIFT");
});

test("decidirAutoPano: auto.pin=false sempre skip", () => {
  const cfg = clonarConfig(CONFIG_PADRAO);
  assert.equal(cfg.auto.pin, false);
  for (const modo of ["move", "nomove", null, undefined]) {
    const d = decidirAutoPano({ modo }, cfg);
    assert.equal(d.acao, "skip");
    assert.match(d.motivo, /auto\.pin/);
  }
});

test("decidirAutoPano: only_move=true exige modo conhecido 'move'", () => {
  const cfg = aplicarPatch(CONFIG_PADRAO, { "auto.pin": true });
  assert.equal(cfg.auto.only_move, true);
  for (const modo of [null, undefined, "", "nomove", "guess", "duel"]) {
    const d = decidirAutoPano({ modo }, cfg);
    assert.equal(d.acao, "skip", `modo ${String(modo)} nunca auto-pin`);
  }
  assert.equal(decidirAutoPano({}, cfg).acao, "skip");
  assert.equal(decidirAutoPano(null, cfg).acao, "skip");
  assert.equal(decidirAutoPano({ modo: "move" }, cfg).acao, "auto-pin");
  assert.equal(decidirAutoPano({ modo: " MOVE " }, cfg).acao, "auto-pin");
  assert.equal(decidirAutoPano({ modo: "move", temCoordenada: false }, cfg).acao, "skip");
});

test("decidirAutoPano: only_move=false libera auto-pin e submit é propagado", () => {
  const cfg = aplicarPatch(CONFIG_PADRAO, {
    "auto.pin": true,
    "auto.only_move": false,
    "auto.submit": true,
  });
  assert.equal(decidirAutoPano({ modo: "nomove" }, cfg).acao, "auto-pin");
  assert.equal(decidirAutoPano({}, cfg).acao, "auto-pin");
  const pedido = montarPedidoAuto(-2.45, 29.09, PANO, cfg);
  assert.deepEqual(pedido, { lat: -2.45, lng: 29.09, submit: true, panoId: PANO });
  const semSubmit = montarPedidoAuto(-2.45, 29.09, null, CONFIG_PADRAO);
  assert.equal(semSubmit.submit, false);
  assert.equal(semSubmit.panoId, null);
});

test("calcularAtrasoMs: delay + jitter*rand, sempre na faixa", () => {
  assert.equal(calcularAtrasoMs(CONFIG_PADRAO, () => 0), 400);
  assert.equal(calcularAtrasoMs(CONFIG_PADRAO, () => 1), 520);
  assert.equal(calcularAtrasoMs(CONFIG_PADRAO, () => 0.5), 460);
  const cfg = aplicarPatch(CONFIG_PADRAO, { "auto.delay": 1000, "auto.jitter": 200 });
  assert.equal(calcularAtrasoMs(cfg, () => 0.25), 1050);
  assert.equal(calcularAtrasoMs(CONFIG_PADRAO, () => Number.NaN), 400);
  assert.equal(calcularAtrasoMs(CONFIG_PADRAO, () => {
    throw new Error("rand");
  }), 400);
});

test("histórico ring: 50 entradas, descarta as mais antigas, exporta JSONL", () => {
  const h = new Historico();
  assert.equal(CAPACIDADE_HISTORICO, 50);
  assert.equal(h.exportarJsonl(), "");
  for (let i = 0; i < 55; i += 1) {
    h.adicionar(entradaHistorico({ panoId: `p${i}` }, T0));
  }
  assert.equal(h.tamanho, 50);
  const itens = h.listar();
  assert.equal(itens.length, 50);
  assert.equal(itens[0]?.panoId, "p5");
  assert.equal(itens.at(-1)?.panoId, "p54");
  const linhas = h.exportarJsonl().trimEnd().split("\n");
  assert.equal(linhas.length, 50);
  assert.equal(JSON.parse(linhas[0] ?? "{}").panoId, "p5");
  h.limpar();
  assert.equal(h.tamanho, 0);
  assert.equal(h.exportarJsonl(), "");
});

test("entradaHistorico preenche defaults e clona o palpite", () => {
  const e = entradaHistorico({ panoId: PANO, palpite: { lat: 1, lng: 2 } }, T0);
  assert.equal(e.ts, T0.toISOString());
  assert.equal(e.panoId, PANO);
  assert.equal(e.rodada, null);
  assert.equal(e.erro, null);
  assert.equal(e.auto, null);
  assert.deepEqual(e.palpite, { lat: 1, lng: 2 });
  e.palpite!.lat = 99;
  const original = entradaHistorico({ palpite: { lat: 1, lng: 2 } }, T0);
  assert.equal(original.palpite?.lat, 1);
});

test("haversine: par 8gzc ≈ 4,12 m (resolver vs reveal)", () => {
  const resolver = { lat: -2.4508646682022626, lng: 29.091014622241435 };
  const reveal = { lat: -2.450901652750299, lng: 29.091013290829228 };
  const d = haversineM(resolver, reveal);
  assert.ok(Math.abs(d - 4.12) < 0.02, `distância ${d}`);
  assert.ok(Math.abs(haversineM(reveal, resolver) - d) < 1e-9);
  assert.equal(haversineM(resolver, resolver), 0);
  assert.ok(Math.abs(haversineM({ lat: 0, lng: 0 }, { lat: 0, lng: 180 }) - Math.PI * RAIO_TERRA_M) < 1e-6);
});

test("mercator: centro, orientação, wrap de longitude e roundtrip", () => {
  const base = { centroLat: 0, centroLng: 0, zoom: 3, largura: 340, altura: 170 };
  const centro = projetarMercator(0, 0, base);
  assert.ok(Math.abs(centro.x - 170) < 1e-9);
  assert.ok(Math.abs(centro.y - 85) < 1e-9);

  const norte = projetarMercator(1, 0, base);
  const leste = projetarMercator(0, 1, base);
  assert.ok(norte.y < centro.y);
  assert.ok(leste.x > centro.x);

  const wrap = projetarMercator(-1, -179, { ...base, centroLat: -1, centroLng: 179, zoom: 1 });
  const escala = 256 * 512 * 2;
  assert.ok(Math.abs(wrap.x - (170 + (2 / 360) * escala)) < 1e-6);

  for (const ponto of [
    { lat: 10, lng: 10 },
    { lat: -20, lng: 30 },
    { lat: 45, lng: -60 },
  ]) {
    const p = projetarMercator(ponto.lat, ponto.lng, base);
    const volta = desprojetarMercator(p.x, p.y, base);
    assert.ok(Math.abs(volta.lat - ponto.lat) < 1e-7, `lat ${ponto.lat}`);
    assert.ok(Math.abs(volta.lng - ponto.lng) < 1e-7, `lng ${ponto.lng}`);
  }

  const perto = projetarMercator(0, 1, base);
  const longe = projetarMercator(0, 1, { ...base, zoom: 4 });
  assert.ok(Math.abs((longe.x - 170) - 2 * (perto.x - 170)) < 1e-6);

  const clamp = projetarMercator(89, 0, base);
  assert.ok(Number.isFinite(clamp.y));
});

test("normalizarLng: wrap para [-180,180)", () => {
  assert.equal(normalizarLng(190), -170);
  assert.equal(normalizarLng(-190), 170);
  assert.equal(normalizarLng(180), -180);
  assert.equal(normalizarLng(0), 0);
  assert.equal(normalizarLng(Number.NaN), 0);
});

test("formatarCoord: 4/5/6 casas, zero negativo e inválidos", () => {
  assert.equal(formatarCoord(-33.8688, 151.2093, 4), "-33.8688, 151.2093");
  assert.equal(formatarCoord(-33.8688, 151.2093, 5), "-33.86880, 151.20930");
  assert.equal(formatarCoord(-33.8688, 151.2093, 6), "-33.868800, 151.209300");
  assert.equal(formatarCoord(-0.000001, 0.000001, 4), "0.0000, 0.0000");
  assert.equal(formatarCoord(Number.NaN, 1, 5), "—, 1.00000");
});

test("formatarDistancia: m/km", () => {
  assert.equal(formatarDistancia(0), "0 m");
  assert.equal(formatarDistancia(4.12), "4 m");
  assert.equal(formatarDistancia(950), "950 m");
  assert.equal(formatarDistancia(999.6), "1.00 km");
  assert.equal(formatarDistancia(1520), "1.52 km");
  assert.equal(formatarDistancia(12345), "12.35 km");
  assert.equal(formatarDistancia(123456), "123.5 km");
  assert.equal(formatarDistancia(null), "—");
  assert.equal(formatarDistancia(Number.NaN), "—");
  assert.equal(formatarDistancia(-1), "—");
});

test("rótulos auxiliares: pano, latência, fonte e confiança", () => {
  assert.equal(truncarPanoId(PANO), "8gzc_5BP…GFkw");
  assert.equal(truncarPanoId("curto"), "curto");
  assert.equal(truncarPanoId(""), "—");
  assert.equal(truncarPanoId(null), "—");
  assert.equal(formatarLatencia(203), "203 ms");
  assert.equal(formatarLatencia(203.6), "204 ms");
  assert.equal(formatarLatencia(-1), "—");
  assert.equal(formatarLatencia(null), "—");
  assert.equal(rotuloFonte("keyless-rpc"), "keyless");
  assert.equal(rotuloFonte("manual"), "manual");
  assert.equal(rotuloFonte("cache"), "cache");
  assert.equal(rotuloFonte(null), "—");
  assert.equal(confiancaDe("keyless-rpc"), 0.9);
  assert.equal(confiancaDe("manual"), 0.5);
  assert.equal(confiancaDe("cache"), 0.9);
  assert.equal(confiancaDe(undefined), 0.9);
});

test("sanitizarPano: tolera lixo e normaliza campos", () => {
  assert.equal(sanitizarPano(null), null);
  assert.equal(sanitizarPano("pano"), null);
  assert.equal(sanitizarPano({}), null);
  assert.equal(sanitizarPano({ panoId: "   " }), null);
  const pano = sanitizarPano(
    { panoId: `  ${PANO}  `, rodada: 3.9, total: -2, modo: " move ", url: 42, ts: "2026-12-16T12:00:00Z" },
    T0,
  );
  assert.ok(pano);
  assert.equal(pano.panoId, PANO);
  assert.equal(pano.rodada, 3);
  assert.equal(pano.total, null);
  assert.equal(pano.modo, "move");
  assert.equal(pano.url, null);
  assert.equal(pano.ts, "2026-12-16T12:00:00Z");
});

test("sanitizarResposta: ok/erro, defaults de confiança e país", () => {
  const ok = sanitizarResposta({ ok: true, lat: -2.45, lng: 29.09, latencia_ms: 38.4 }, T0);
  assert.equal(ok.ok, true);
  assert.equal(ok.fonte, "keyless-rpc");
  assert.equal(ok.confianca, 0.9);
  assert.equal(ok.latencia_ms, 38);
  assert.equal(ok.erro, null);
  assert.equal(ok.ts, T0.toISOString());

  const manual = sanitizarResposta(
    { ok: true, lat: 1, lng: 2, fonte: "manual", confianca: 2, pais: "br" },
    T0,
  );
  assert.equal(manual.fonte, "manual");
  assert.equal(manual.confianca, 1);
  assert.equal(manual.pais, "BR");

  const semCoord = sanitizarResposta({ ok: true, lat: "x", lng: null }, T0);
  assert.equal(semCoord.ok, false);
  assert.equal(semCoord.erro, "UPSTREAM");
  assert.equal(semCoord.lat, null);

  const erro = sanitizarResposta({ ok: false, erro: "timeout", latencia_ms: 10 }, T0);
  assert.equal(erro.ok, false);
  assert.equal(erro.erro, "TIMEOUT");
  assert.equal(erro.confianca, null);

  const desconhecido = sanitizarResposta({ ok: false, erro: "BANANA" }, T0);
  assert.equal(desconhecido.erro, "UPSTREAM");
  const paisInvalido = sanitizarResposta({ ok: true, lat: 1, lng: 2, pais: "BRA" }, T0);
  assert.equal(paisInvalido.pais, null);
});

test("sanitizarPalpite: coordenadas válidas e auto", () => {
  assert.equal(sanitizarPalpite(null), null);
  assert.equal(sanitizarPalpite({ lat: 91, lng: 0 }), null);
  assert.equal(sanitizarPalpite({ lat: 0, lng: 181 }), null);
  assert.equal(sanitizarPalpite({ lat: "1", lng: 2 }), null);
  const p = sanitizarPalpite({ lat: -2.45, lng: 29.09, auto: true }, T0);
  assert.ok(p);
  assert.equal(p.auto, true);
  assert.equal(p.ts, T0.toISOString());
  assert.equal(sanitizarPalpite({ lat: 0, lng: 0 })?.auto, false);
});

test("reducer: entregarPano limpa resposta/palpite e zera status", () => {
  const comResposta = estadoComRespostaOk();
  const comPalpite = reduzirPalpite(
    comResposta,
    sanitizarPalpite({ lat: -2.4509, lng: 29.091 }, T0)!,
  );
  assert.ok(comPalpite.palpite);
  const pano2 = sanitizarPano({ panoId: "1B5eQeo_WrfGr4lLaZpoug", rodada: 4, total: 5 }, T0);
  assert.ok(pano2);
  const novo = reduzirPano(comPalpite, pano2, true);
  assert.equal(novo.resposta, null);
  assert.equal(novo.palpite, null);
  assert.equal(novo.status, "resolvendo");
  assert.equal(novo.contadores.panos, 2);
  assert.equal(novo.contadores.eventos, comPalpite.contadores.eventos + 1);

  const off = reduzirPano(novo, pano2, false);
  assert.equal(off.status, "aguardando");
});

test("reducer: respostas ok/erro atualizam status e contadores", () => {
  const estado = estadoComRespostaOk();
  assert.equal(estado.status, "ok");
  assert.equal(estado.contadores.ok, 1);
  assert.equal(estado.contadores.erro, 0);
  const erro = reduzirResposta(
    estado,
    sanitizarResposta({ ok: false, erro: "NOT_FOUND", latencia_ms: 5 }, T0),
  );
  assert.equal(erro.status, "erro");
  assert.equal(erro.contadores.ok, 1);
  assert.equal(erro.contadores.erro, 1);
});

test("distância palpite↔real e ausência de resposta", () => {
  const estado = estadoComRespostaOk();
  assert.equal(distanciaPalpiteM(estado), null);
  const comPalpite = reduzirPalpite(
    estado,
    sanitizarPalpite({ lat: -2.450901652750299, lng: 29.091013290829228 }, T0)!,
  );
  const d = distanciaPalpiteM(comPalpite);
  assert.ok(d !== null);
  assert.ok(Math.abs(d - 4.12) < 0.02, `distância ${String(d)}`);
});

test("kill: estado morto, ativo=false e clone profundo", () => {
  const estado = estadoComRespostaOk();
  const morto = aplicarKill(estado);
  assert.equal(morto.ativo, false);
  assert.equal(morto.morto, true);
  assert.equal(morto.pano?.panoId, PANO);
  const clone = clonarEstado(morto);
  clone.contadores.ok = 99;
  clone.pano!.panoId = "outro";
  assert.equal(morto.contadores.ok, 1);
  assert.equal(morto.pano?.panoId, PANO);
});

test("montarLinhasHud: 2 linhas, país, decimais e estados", () => {
  const estado = estadoComRespostaOk();
  const hud = montarLinhasHud(estado, CONFIG_PADRAO);
  assert.equal(hud.linha1, "PANO 8gzc_5BP…GFkw · RODADA 3/5 · PAIS BR");
  assert.equal(hud.linha2, "-2.45086, 29.09101 · keyless · 38 ms · conf 0.90");

  const semPais = montarLinhasHud(estado, aplicarPatch(CONFIG_PADRAO, { "loc.country": false }));
  assert.equal(semPais.linha1, "PANO 8gzc_5BP…GFkw · RODADA 3/5 · PAIS —");

  const quatro = montarLinhasHud(estado, aplicarPatch(CONFIG_PADRAO, { "loc.decimals": 4 }));
  assert.match(quatro.linha2, /^-2\.4509, 29\.0910 ·/);

  const off = montarLinhasHud(estado, aplicarPatch(CONFIG_PADRAO, { "loc.on": false }));
  assert.equal(off.linha2, "locator off · F3 liga · F4 HUD");

  const vazio = montarLinhasHud(criarEstado(T0), CONFIG_PADRAO);
  assert.equal(vazio.linha1, "PANO — · RODADA —/— · PAIS —");
  assert.equal(vazio.linha2, "aguardando pano");

  const erro = reduzirResposta(
    estado,
    sanitizarResposta({ ok: false, erro: "TIMEOUT", latencia_ms: 10 }, T0),
  );
  assert.equal(montarLinhasHud(erro, CONFIG_PADRAO).linha2, "ERRO TIMEOUT · 10 ms");
});

test("sanitizarOnde: normaliza rótulo do Maps, remove PUA/controle e limita a 120", () => {
  assert.equal(sanitizarOnde(null), null);
  assert.equal(sanitizarOnde(42), null);
  assert.equal(sanitizarOnde("   \t\n "), null);
  assert.equal(sanitizarOnde("\uE88A\u0000\u001f"), null);
  assert.equal(
    sanitizarOnde("\uE88A  2QXQ+7R2   Rio\u0000 de Janeiro, RJ \n"),
    "2QXQ+7R2 Rio de Janeiro, RJ",
  );
  const longo = "A".repeat(200);
  const cortado = sanitizarOnde(longo);
  assert.ok(cortado !== null);
  assert.equal(cortado.length, 120);
  const comEspaco = sanitizarOnde(`${"B".repeat(119)} fim`);
  assert.equal(comEspaco, "B".repeat(119));
});

test("sanitizarResposta: campo onde opcional é preservado e normalizado", () => {
  const com = sanitizarResposta({ ok: true, lat: 1, lng: 2, onde: "  2QXQ+7R2  Rio de Janeiro, RJ " }, T0);
  assert.equal(com.onde, "2QXQ+7R2 Rio de Janeiro, RJ");
  const soPlus = sanitizarResposta({ ok: true, lat: 1, lng: 2, onde: "V75V+9Q5 Paris, França" }, T0);
  assert.equal(soPlus.onde, "V75V+9Q5 Paris, França");
  const sem = sanitizarResposta({ ok: true, lat: 1, lng: 2 }, T0);
  assert.equal(sem.onde, null);
  const lixo = sanitizarResposta({ ok: true, lat: 1, lng: 2, onde: "\u0000\uE000" }, T0);
  assert.equal(lixo.onde, null);
});

test("reduzirOnde: só aplica no pano atual com resposta ok, idempotente e sem contar evento", () => {
  const base = estadoComRespostaOk();
  const rotulo = "2QXQ+7R2 Rio de Janeiro, RJ";
  const com = reduzirOnde(base, PANO, rotulo);
  assert.ok(com);
  assert.equal(com.resposta?.onde, rotulo);
  assert.equal(com.resposta?.lat, base.resposta?.lat);
  assert.equal(com.resposta?.pais, "BR");
  assert.equal(com.status, "ok");
  assert.deepEqual(com.contadores, base.contadores);
  assert.equal(base.resposta?.onde, null, "não muta o estado original");
  assert.equal(reduzirOnde(com, PANO, rotulo), null, "mesmo texto: idempotente");
  assert.equal(reduzirOnde(com, PANO, "  "), null, "texto inválido ignora");
  assert.equal(reduzirOnde(base, "outroPano_1234567890x", rotulo), null, "panoId diferente ignora");
  assert.equal(reduzirOnde(criarEstado(T0), PANO, rotulo), null, "sem pano/resposta");
  const soPano = estadoSoComPano();
  assert.equal(reduzirOnde(soPano, PANO, rotulo), null, "sem resposta ok");
  const erro = reduzirResposta(base, sanitizarResposta({ ok: false, erro: "TIMEOUT" }, T0));
  assert.equal(reduzirOnde(erro, PANO, rotulo), null, "resposta de erro ignora");
  const morto = aplicarKill(base);
  assert.equal(reduzirOnde(morto, PANO, rotulo), null, "estado morto ignora");
  const clone = clonarEstado(com);
  assert.equal(clone.resposta?.onde, rotulo);
  clone.resposta!.onde = "outro";
  assert.equal(com.resposta?.onde, rotulo, "clone não compartilha a resposta");
});

test("onde sobrevive à reentrega de resposta sem rótulo e some no próximo pano", () => {
  const com = reduzirOnde(estadoComRespostaOk(), PANO, "2QXQ+7R2 Rio de Janeiro, RJ");
  assert.ok(com);
  const reentrega = reduzirResposta(
    com,
    sanitizarResposta({ ok: true, lat: -2.45086, lng: 29.09101, fonte: "keyless-rpc", pais: "BR" }, T0),
  );
  assert.equal(reentrega.resposta?.onde, "2QXQ+7R2 Rio de Janeiro, RJ", "preserva onde da resposta anterior");
  const outro = reduzirResposta(
    com,
    sanitizarResposta({ ok: true, lat: 48.8584, lng: 2.2945, fonte: "keyless-rpc", onde: "V75V+9Q5 Paris, França" }, T0),
  );
  assert.equal(outro.resposta?.onde, "V75V+9Q5 Paris, França");
  const pano2 = sanitizarPano({ panoId: "1B5eQeo_WrfGr4lLaZpoug", rodada: 4, total: 5 }, T0);
  assert.ok(pano2);
  const novo = reduzirPano(com, pano2, true);
  assert.equal(novo.resposta, null);
});

test("montarLinhasHud: sufixo ONDE respeita loc.country e loc.on", () => {
  const base = estadoComRespostaOk();
  const rotulo = "2QXQ+7R2 Rio de Janeiro, RJ";
  const com = reduzirOnde(base, PANO, rotulo);
  assert.ok(com);
  assert.equal(
    montarLinhasHud(com, CONFIG_PADRAO).linha2,
    `-2.45086, 29.09101 · keyless · 38 ms · conf 0.90 · ONDE ${rotulo}`,
  );
  const semCountry = montarLinhasHud(com, aplicarPatch(CONFIG_PADRAO, { "loc.country": false }));
  assert.equal(semCountry.linha1, "PANO 8gzc_5BP…GFkw · RODADA 3/5 · PAIS —");
  assert.equal(semCountry.linha2, "-2.45086, 29.09101 · keyless · 38 ms · conf 0.90");
  const off = montarLinhasHud(com, aplicarPatch(CONFIG_PADRAO, { "loc.on": false }));
  assert.equal(off.linha2, "locator off · F3 liga · F4 HUD");
  const semOnde = montarLinhasHud(base, CONFIG_PADRAO);
  assert.equal(semOnde.linha2, "-2.45086, 29.09101 · keyless · 38 ms · conf 0.90");
});

test("contadores: pin, frame e erro interno", () => {
  let estado = criarEstado(T0);
  estado = registrarPin(estado);
  estado = registrarPin(estado);
  estado = registrarErroInterno(estado);
  assert.equal(estado.contadores.autoPins, 2);
  assert.equal(estado.contadores.errosInternos, 1);
  const resumo = resumoContadores(estado);
  assert.match(resumo, /auto-pins 2/);
  assert.match(resumo, /erros internos 1/);
});

test("StoreCore: assinatura recebe estado e unsubscribe funciona", () => {
  const store = new StoreCore(criarEstado(T0));
  const recebidos: EstadoCore[] = [];
  const cancelar = store.assinar((e) => recebidos.push(e));
  store.definir(aplicarKill(store.estado));
  assert.equal(recebidos.length, 1);
  assert.equal(store.estado.morto, true);
  cancelar();
  store.atualizar((e) => e);
  assert.equal(recebidos.length, 1);
  assert.equal(store.assinantes, 0);
});

test("fatos medidos do cliente: 4 versões, asar e AppID", () => {
  assert.equal(VERSOES_APP.exe, "1.4.0.0");
  assert.equal(VERSOES_APP.pacote, "1.4.0");
  assert.equal(VERSOES_APP.ipc, "1.1.143");
  assert.equal(VERSOES_APP.sentry, "steam-app@1.1.143+3810171");
  assert.match(ASAR.sha256, /^[A-F0-9]{64}$/);
  assert.equal(ASAR.sha256, "C6F689CD265F1E5C6AD9B7EB3A0426855D626776FD6363BAC579161FE1E19C4B");
  assert.equal(ASAR.bytes, 561_915);
  assert.equal(STEAM_APPID, 3_478_870);
  const resumo = resumoVersoes();
  for (const v of ["1.4.0.0", "1.4.0", "1.1.143", "steam-app@1.1.143+3810171"]) {
    assert.ok(resumo.includes(v), `resumo contém ${v}`);
  }
});

function estadoSoComPano(): EstadoCore {
  const pano = sanitizarPano({ panoId: PANO, rodada: 1, total: 5, modo: "move" }, T0);
  assert.ok(pano);
  return reduzirPano(criarEstado(T0), pano, true);
}

test("respostaAceitavel: stale, duplicada, ignorada e aceitar", () => {
  const comPano = estadoSoComPano();
  assert.equal(respostaAceitavel(comPano, { panoId: "outroPano_1234567890x" }), "stale");
  assert.equal(respostaAceitavel(comPano, { panoId: PANO }), "aceitar");
  assert.equal(respostaAceitavel(comPano, {}), "aceitar");
  assert.equal(respostaAceitavel(comPano, { panoId: null }), "aceitar");
  assert.equal(respostaAceitavel(estadoComRespostaOk(), { panoId: PANO }), "duplicada");
  assert.equal(respostaAceitavel(criarEstado(T0), {}), "ignorada");
  assert.equal(respostaAceitavel(criarEstado(T0), { panoId: PANO }), "stale");
});

test("podeDispararAuto: revalida pin/pano/modo no disparo", () => {
  const base = aplicarPatch(CONFIG_PADRAO, { "auto.pin": true, "auto.only_move": true });
  const estado = { modo: "move", temCoordenada: true, panoId: PANO };
  assert.equal(podeDispararAuto(estado, base, PANO).acao, "auto-pin");
  assert.equal(podeDispararAuto(estado, aplicarPatch(base, { "auto.pin": false }), PANO).acao, "skip");
  assert.equal(podeDispararAuto(estado, base, "outroPano_1234567890x").acao, "skip");
  assert.equal(podeDispararAuto({ ...estado, modo: null }, base, PANO).acao, "skip");
  assert.equal(podeDispararAuto({ ...estado, modo: "nomove" }, base, PANO).acao, "skip");
  const livre = aplicarPatch(base, { "auto.only_move": false });
  assert.equal(podeDispararAuto({ ...estado, modo: null }, livre, PANO).acao, "auto-pin");
});

test("montarPedidoAuto: submit reflete a config no momento do disparo", () => {
  const semSubmit = montarPedidoAuto(1.5, -2.5, PANO, aplicarPatch(CONFIG_PADRAO, { "auto.submit": false }));
  assert.deepEqual(semSubmit, { lat: 1.5, lng: -2.5, submit: false, panoId: PANO });
  const comSubmit = montarPedidoAuto(1.5, -2.5, null, aplicarPatch(CONFIG_PADRAO, { "auto.submit": true }));
  assert.deepEqual(comSubmit, { lat: 1.5, lng: -2.5, submit: true, panoId: null });
});

test("teclaConflita e aplicarPatch: rejeita colisão com F3/F4 e com a outra keybind", () => {
  const cfgPadrao = { cfg: { hotkey: CONFIG_PADRAO.cfg.hotkey, kill: CONFIG_PADRAO.cfg.kill } };
  assert.equal(teclaConflita("F10", "cfg.hotkey", cfgPadrao), false);
  assert.equal(teclaConflita("RSHIFT", "cfg.hotkey", cfgPadrao), false);
  assert.equal(teclaConflita("ShiftLeft", "cfg.hotkey", cfgPadrao), false);
  assert.equal(teclaConflita("F9", "cfg.hotkey", cfgPadrao), true);
  assert.equal(teclaConflita("F3", "cfg.hotkey", cfgPadrao), true);
  assert.equal(teclaConflita("F4", "cfg.kill", cfgPadrao), true);
  assert.equal(teclaConflita("RSHIFT", "cfg.kill", cfgPadrao), true);
  assert.equal(teclaConflita("ShiftLeft", "cfg.kill", cfgPadrao), false);
  assert.equal(teclaConflita("F8", "cfg.kill", cfgPadrao), false);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.hotkey": "F3" }).cfg.hotkey, CONFIG_PADRAO.cfg.hotkey);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.hotkey": "F9" }).cfg.hotkey, CONFIG_PADRAO.cfg.hotkey);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.kill": "RSHIFT" }).cfg.kill, CONFIG_PADRAO.cfg.kill);
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.kill": "ShiftLeft" }).cfg.kill, "LSHIFT");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.hotkey": "LSHIFT" }).cfg.hotkey, "LSHIFT");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.kill": "F8" }).cfg.kill, "F8");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.hotkey": "F10" }).cfg.hotkey, "F10");
  const trocados = aplicarPatch(CONFIG_PADRAO, { "cfg.hotkey": "F9", "cfg.kill": "RSHIFT" });
  assert.equal(trocados.cfg.hotkey, "F9");
  assert.equal(trocados.cfg.kill, "RSHIFT");
});

test("PRESETS: Legit, Auto-pin, Autoplay solo e Competitivo (opt-in) espelham os iniciadores", () => {
  assert.deepEqual(PRESETS.map((p) => p.id), ["legit", "auto-pin", "autoplay-solo", "competitive"]);
  assert.deepEqual(PRESETS.map((p) => p.rotulo), ["Legit", "Auto-pin", "Autoplay solo", "Competitivo"]);
  assert.deepEqual(PRESETS.map((p) => p.subtitulo), ["Jogo normal", "Marca + GUESS", "Fila Quickplay", "Ranqueado (opt-in)"]);
  assert.equal(PRESETS.length, 4);
  assert.equal(detectarPreset(CONFIG_PADRAO), "legit");

  const cfgCustom = aplicarPatch(CONFIG_PADRAO, {
    "cfg.hotkey": "F8",
    "cfg.kill": "F10",
    "cfg.stealth": false,
    "loc.decimals": 4,
  });
  const auto = aplicarPreset(cfgCustom, "auto-pin");
  assert.equal(auto.auto.pin, true);
  assert.equal(auto.auto.submit, true);
  assert.equal(auto.auto.only_move, true);
  assert.equal(auto.human.on, true);
  assert.equal(auto.human.perfil, "auto");
  assert.equal(auto.play.on, false);
  assert.equal(auto.custom.on, false);
  assert.equal(auto.diag.frames, false);
  assert.equal(auto.loc.hud, true);
  // Preset preserva keybinds/stealth/streamer e nao vaza ajuste pessoal de outro campo.
  assert.equal(auto.cfg.hotkey, "F8");
  assert.equal(auto.cfg.kill, "F10");
  assert.equal(auto.cfg.stealth, false);
  assert.equal(auto.loc.decimals, CONFIG_PADRAO.loc.decimals);
  assert.equal(detectarPreset(auto), "auto-pin");
  assert.equal(rotuloPreset("auto-pin"), "Auto-pin");
  // Alias legado `recomendado` aponta para Auto-pin.
  assert.deepEqual(aplicarPreset(cfgCustom, "recomendado"), auto);

  const legit = aplicarPreset(auto, "legit");
  assert.equal(legit.auto.pin, false);
  assert.equal(legit.auto.submit, false);
  assert.equal(legit.human.on, false);
  assert.equal(legit.play.on, false);
  assert.equal(legit.custom.on, false);
  assert.equal(detectarPreset(legit), "legit");
  assert.equal(legit.cfg.hotkey, "F8");
  // Alias legado `manual` aponta para Legit.
  assert.deepEqual(aplicarPreset(cfgCustom, "manual"), aplicarPreset(cfgCustom, "legit"));

  const solo = aplicarPreset(legit, "autoplay-solo");
  assert.equal(solo.play.on, true);
  assert.equal(solo.play.mode, "solo");
  assert.equal(solo.play.max_hour, 6);
  assert.equal(solo.play.cooldown_s, 10);
  assert.equal(solo.play.max_loss, 3);
  assert.equal(solo.auto.pin, true);
  assert.equal(solo.auto.submit, true);
  assert.equal(solo.human.on, true);
  assert.equal(solo.custom.on, true);
  assert.equal(solo.custom.mode, "espelhar");
  assert.equal(solo.custom.cooldown_s, 20);
  assert.equal(detectarPreset(solo), "autoplay-solo");
  assert.equal(solo.cfg.kill, "F10");

  const comStreamer = aplicarPatch(solo, { "cfg.streamer": true });
  assert.equal(aplicarPreset(comStreamer, "autoplay-solo").cfg.streamer, true);
  assert.equal(aplicarPreset(comStreamer, "legit").cfg.streamer, true);

  // Competitive Solo/Team: opt-in por preset, fila ranqueada com humanizer e parada por derrotas.
  const comp = aplicarPreset(solo, "competitive");
  assert.equal(comp.auto.pin, true);
  assert.equal(comp.auto.submit, true);
  assert.equal(comp.auto.only_move, true);
  assert.equal(comp.auto.delay, 400);
  assert.equal(comp.auto.jitter, 120);
  assert.equal(comp.human.on, true);
  assert.equal(comp.human.perfil, "auto");
  assert.equal(comp.human.offset, true);
  assert.equal(comp.human.mouse, true);
  assert.equal(comp.human.actions, true);
  assert.equal(comp.human.max_daily, 30);
  assert.equal(comp.human.range, "off");
  assert.equal(comp.play.on, true);
  assert.equal(comp.play.mode, "competitive");
  assert.equal(comp.play.requeue, true);
  assert.equal(comp.play.max_hour, 3);
  assert.equal(comp.play.cooldown_s, 60);
  assert.equal(comp.play.max_loss, 3);
  assert.equal(comp.play.legit, false);
  assert.equal(comp.play.legit_mode, "vitorias");
  assert.equal(comp.play.legit_cada, 3);
  assert.equal(comp.custom.on, false);
  assert.equal(comp.diag.frames, false);
  assert.equal(comp.cfg.hotkey, "F8");
  assert.equal(comp.cfg.kill, "F10");
  assert.equal(detectarPreset(comp), "competitive");
  assert.equal(rotuloPreset("competitive"), "Competitivo");
  const defCompetitivo = PRESETS.find((p) => p.id === "competitive");
  assert.ok(defCompetitivo?.subtitulo.includes("opt-in"));
  assert.match(defCompetitivo?.descricao ?? "", /assinatura/);
  assert.match(defCompetitivo?.descricao ?? "", /Competitive Solo\/Team/);
  // Sair do competitivo por outro preset desliga a fila ranqueada.
  const voltaLegit = aplicarPreset(comp, "legit");
  assert.equal(voltaLegit.play.on, false);
  assert.equal(voltaLegit.play.mode, "solo");
  assert.equal(voltaLegit.auto.pin, false);
  assert.equal(voltaLegit.human.on, false);

  // Presets mantem o modo legit desligado no padrao e resetam o patch.
  for (const p of [legit, auto, solo, comp]) {
    assert.equal(p.play.legit, false);
    assert.equal(p.play.legit_mode, "vitorias");
    assert.equal(p.play.legit_cada, 3);
  }
  const comLegit = aplicarPatch(solo, { "play.legit": true, "play.legit_mode": "partidas", "play.legit_cada": 5 });
  assert.equal(detectarPreset(comLegit), null);
  const soloReset = aplicarPreset(comLegit, "autoplay-solo");
  assert.equal(soloReset.play.legit, false);
  assert.equal(soloReset.play.legit_mode, "vitorias");
  assert.equal(soloReset.play.legit_cada, 3);
  assert.equal(detectarPreset(soloReset), "autoplay-solo");

  const time = aplicarPatch(solo, { "play.mode": "team" });
  assert.equal(detectarPreset(time), null);
  const daily = aplicarPatch(solo, { "play.mode": "daily" });
  assert.equal(daily.play.mode, "daily");
  assert.equal(detectarPreset(daily), null);
  assert.equal(aplicarPatch(solo, { "play.mode": "x" }).play.mode, "solo");
  // Ajuste de automacao/emoji fora do patch vira Personalizado; mapa/atalho nao descaracteriza.
  assert.equal(detectarPreset(aplicarPatch(legit, { "custom.on": true })), null);
  assert.equal(detectarPreset(aplicarPatch(auto, { "play.on": true })), null);
  assert.equal(detectarPreset(aplicarPatch(legit, { "map.zoom": 4, "loc.decimals": 4 })), "legit");
  assert.equal(rotuloPreset(null), "Personalizado");
  const invalido = aplicarPreset(cfgCustom, "nao-existe");
  assert.deepEqual(invalido, cfgCustom);
  // Patches dos presets nao compartilham objetos mutaveis.
  assert.notEqual(PRESETS[0]?.patch.auto, PRESETS[1]?.patch.auto);
  assert.notEqual(PRESETS[0]?.patch.auto, PRESETS[2]?.patch.auto);
  assert.notEqual(PRESETS[1]?.patch.auto, PRESETS[2]?.patch.auto);
  assert.notEqual(PRESETS[0]?.patch.custom, PRESETS[2]?.patch.custom);
});

test("BLOCOS_PAINEL, tooltips, Enviar palpite e dica do HUD", () => {
  assert.deepEqual(BLOCOS_PAINEL.map((b) => b.id), ["resolver", "auto", "humanizer", "autoplay", "custom"]);
  assert.deepEqual(BLOCOS_PAINEL.map((b) => b.rotulo), ["Resolver", "AUTO", "Humanizer", "Autoplay", "CUSTOM"]);
  assert.deepEqual(
    BLOCOS_PAINEL.flatMap((b) => [...b.abas]),
    ["locator", "mapa", "auto", "human", "play", "custom"],
  );
  assert.deepEqual([...ABAS_AVANCADAS], ["diag", "cfg"]);

  for (const c of CONTROLES) {
    const tip = dicaControle(c.id);
    assert.ok(tip.length > 10, `tooltip de ${c.id}`);
    assert.equal(TOOLTIPS_CONTROLES[c.id], tip);
    if (ABAS_AVANCADAS.includes(c.aba)) {
      assert.equal(CONTROLES_BASICOS.includes(c.id), false, `${c.id} nao e basico`);
    }
  }
  assert.equal(dicaControle("nao.existe"), "");
  const enviar = CONTROLES.find((c) => c.id === "auto.submit");
  assert.equal(enviar?.rotulo, "Enviar palpite");
  assert.equal(enviar?.detalhe, "clica GUESS automaticamente");
  for (const id of CONTROLES_BASICOS) assert.ok(IDS_CONTROLES.includes(id), `${id} existe`);
  for (const b of BLOCOS_PAINEL) {
    for (const id of b.basicos) {
      const c = CONTROLES.find((x) => x.id === id);
      assert.ok(c && b.abas.includes(c.aba), `${id} pertence ao bloco ${b.id}`);
    }
  }

  assert.equal(DICA_MS, 10_000);
  assert.equal(
    textoDicaHud({ cfg: { hotkey: "RSHIFT", kill: "F9", stealth: true, streamer: false, injecao: true, card: true } }),
    "RShift painel · F7 pausa · F9 desliga",
  );
  assert.equal(
    textoDicaHud({ cfg: { hotkey: "F8", kill: "F10", stealth: true, streamer: false, injecao: true, card: true } }),
    "F8 painel · F7 pausa · F10 desliga",
  );
  const storage = new MemoryStorageCore();
  assert.equal(CHAVE_DICA, "gg_core_dica_v1");
  assert.equal(dicaPendente(storage), true);
  assert.equal(marcarDicaVista(storage), true);
  assert.equal(dicaPendente(storage), false);
  assert.equal(marcarDicaVista(storage), true);
  assert.equal(dicaPendente(null), true);
  const quebrado = {
    getItem() {
      throw new Error("boom");
    },
    setItem() {
      throw new Error("boom");
    },
    removeItem() {},
  } as unknown as StorageLike;
  assert.equal(dicaPendente(quebrado), true);
  assert.equal(marcarDicaVista(quebrado), false);

  // Onboarding (A3): wizard de primeira execucao persistido separado da dica do HUD.
  assert.equal(CHAVE_ONBOARDING, "gg_core_onboarding_v1");
  assert.equal(onboardingPendente(storage), true);
  assert.equal(marcarOnboardingVisto(storage), true);
  assert.equal(onboardingPendente(storage), false);
  assert.equal(marcarOnboardingVisto(storage), true);
  assert.equal(onboardingPendente(null), true);
  assert.equal(marcarOnboardingVisto(null), false);
  assert.equal(onboardingPendente(quebrado), true);
  // storage quebrado: setItem falha e leitura confirma que o wizard continua pendente.
  const soLeitura = {
    getItem() {
      return null;
    },
    setItem() {
      throw new Error("boom");
    },
    removeItem() {},
  } as unknown as StorageLike;
  assert.equal(marcarOnboardingVisto(soLeitura), false);
  assert.equal(onboardingPendente(soLeitura), true);
});

test("sanitizarResumoAutoplay: shape do host validado e limitado", () => {
  const ok = sanitizarResumoAutoplay({
    fase: "parado",
    pausado: false,
    motivoParada: "limite-hora",
    partidas: 6,
    vitorias: 4,
    derrotas: 2,
    empates: 0,
    sequenciaDerrotas: 1,
    partidasUltimaHora: 6,
    cliques: 12,
    legitVitoriasCiclo: 2,
    legitPartidasCiclo: 4,
    legitCedidas: 1,
    legitCedendo: true,
    extra: "ignorado",
  });
  assert.deepEqual(ok, {
    fase: "parado",
    pausado: false,
    motivoParada: "limite-hora",
    partidas: 6,
    vitorias: 4,
    derrotas: 2,
    empates: 0,
    sequenciaDerrotas: 1,
    partidasUltimaHora: 6,
    cliques: 12,
    legitVitoriasCiclo: 2,
    legitPartidasCiclo: 4,
    legitCedidas: 1,
    legitCedendo: true,
  });
  assert.equal(sanitizarResumoAutoplay(null), null);
  assert.equal(sanitizarResumoAutoplay([]), null);
  assert.equal(sanitizarResumoAutoplay({}), null);
  assert.equal(sanitizarResumoAutoplay({ fase: "   " }), null);
  assert.equal(sanitizarResumoAutoplay({ fase: "x".repeat(41) }), null);
  const lixo = sanitizarResumoAutoplay({
    fase: "em-partida",
    pausado: "sim",
    motivoParada: 42,
    partidas: -3,
    vitorias: "9",
    derrotas: 1.9,
    empates: Number.NaN,
    sequenciaDerrotas: Infinity,
    partidasUltimaHora: 1e12,
    cliques: null,
    legitVitoriasCiclo: -5,
    legitPartidasCiclo: "2",
    legitCedidas: 1.9,
    legitCedendo: "sim",
  });
  assert.deepEqual(lixo, {
    fase: "em-partida",
    pausado: false,
    motivoParada: null,
    partidas: 0,
    vitorias: 0,
    derrotas: 1,
    empates: 0,
    sequenciaDerrotas: 0,
    partidasUltimaHora: 1_000_000,
    cliques: 0,
    legitVitoriasCiclo: 0,
    legitPartidasCiclo: 0,
    legitCedidas: 1,
    legitCedendo: false,
  });
  const longo = sanitizarResumoAutoplay({ fase: "pausado", motivoParada: "m".repeat(200) });
  assert.equal(longo?.motivoParada?.length, 80);
});

test("estadoCabecalho: pano, pausa, parada com motivo e kill switch", () => {
  const cfg = CONFIG_PADRAO;
  const aguardando = criarEstado(T0);
  assert.deepEqual(estadoCabecalho(aguardando, cfg), {
    texto: "Aguardando pano",
    pausado: false,
    parado: false,
    variante: "neutro",
  });
  const resolvendo = estadoSoComPano();
  assert.equal(resolvendo.status, "resolvendo");
  assert.equal(estadoCabecalho(resolvendo, cfg).texto, "Resolvendo pano");
  const ok = estadoComRespostaOk();
  assert.deepEqual(estadoCabecalho(ok, cfg), {
    texto: "Pano resolvido",
    pausado: false,
    parado: false,
    variante: "ok",
  });
  const erro = reduzirResposta(
    estadoSoComPano(),
    sanitizarResposta({ ok: false, erro: "TIMEOUT", latencia_ms: 10 }, T0),
  );
  assert.equal(erro.status, "erro");
  assert.deepEqual(estadoCabecalho(erro, cfg), {
    texto: "Erro no pano",
    pausado: false,
    parado: false,
    variante: "erro",
  });
  assert.deepEqual(estadoCabecalho(ok, cfg, { pausadoAutoplay: true }), {
    texto: "Pausado (F7)",
    pausado: true,
    parado: false,
    variante: "pausa",
  });
  const resumoPausa = sanitizarResumoAutoplay({ fase: "pausado", pausado: true });
  assert.equal(estadoCabecalho(aguardando, cfg, { resumoAutoplay: resumoPausa }).texto, "Pausado (F7)");

  const paradoResumo = sanitizarResumoAutoplay({ fase: "parado", motivoParada: "limite-hora", partidas: 6 });
  assert.deepEqual(estadoCabecalho(ok, cfg, { resumoAutoplay: paradoResumo }), {
    texto: "Parado: limite-hora",
    pausado: false,
    parado: true,
    variante: "parado",
  });
  for (const motivo of ["sequencia-derrotas", "requeue-desligado", "rejoin-falhou", "tela-desconhecida"]) {
    const r = sanitizarResumoAutoplay({ fase: "abortado", motivoParada: motivo });
    const st = estadoCabecalho(aguardando, cfg, { resumoAutoplay: r });
    assert.equal(st.texto, `Parado: ${motivo}`);
    assert.equal(st.parado, true);
    assert.equal(st.variante, "parado");
  }
  // Motivo sem fase parada/abortada nao altera o cabecalho.
  const rodando = sanitizarResumoAutoplay({ fase: "em-partida", motivoParada: "limite-hora" });
  assert.equal(estadoCabecalho(ok, cfg, { resumoAutoplay: rodando }).texto, "Pano resolvido");
  const morto: EstadoCore = { ...ok, morto: true };
  assert.deepEqual(estadoCabecalho(morto, cfg, { resumoAutoplay: paradoResumo, pausadoAutoplay: true }), {
    texto: "Parado: kill switch",
    pausado: true,
    parado: true,
    variante: "parado",
  });
});

test("montarDiagnostico: versao, config efetiva, autoplay e ultimos erros", () => {
  const estado = estadoComRespostaOk();
  const hist = [
    entradaHistorico({ auto: "pano", motivo: "move" }, T0),
    entradaHistorico({ erro: "TIMEOUT", auto: "resposta-erro", panoId: PANO, rodada: 3 }, T0),
    entradaHistorico({ erro: "UPSTREAM", auto: "resposta-erro", panoId: PANO, rodada: 4 }, T0),
  ];
  assert.equal(hist[0]?.erro, null);
  const comResumo = montarDiagnostico({
    estado,
    config: CONFIG_PADRAO,
    autoplay: sanitizarResumoAutoplay({
      fase: "parado",
      motivoParada: "limite-hora",
      partidas: 6,
      vitorias: 4,
      derrotas: 2,
      cliques: 12,
    }),
    pausadoAutoplay: true,
    historico: hist,
    agora: T0,
  });
  assert.match(comResumo, /^GeoGuessr Menu - diagnostico\n/);
  assert.ok(comResumo.includes("gerado: 2026-12-16T12:00:00.000Z"));
  assert.ok(comResumo.includes(`versao: core ${VERSAO_CORE} (API ${VERSAO_CORE})`));
  assert.ok(comResumo.includes("EXE 1.4.0.0"));
  assert.ok(comResumo.includes(ASAR.sha256));
  assert.ok(comResumo.includes(`estado: status=ok ativo=true morto=false pano=${PANO}`));
  assert.ok(comResumo.includes(JSON.stringify(CONFIG_PADRAO, null, 2)));
  assert.ok(comResumo.includes("autoplay:"));
  assert.ok(
    comResumo.includes(
      "host: fase=parado pausado=false motivoParada=limite-hora partidas=6 vitorias=4 derrotas=2",
    ),
  );
  assert.ok(comResumo.includes("legit: on=false modo=vitorias cada=3"));
  assert.ok(comResumo.includes("ultimos erros (2 no historico):"));
  assert.ok(comResumo.includes("erro=TIMEOUT"));
  assert.ok(comResumo.includes("erro=UPSTREAM"));

  const semResumo = montarDiagnostico({ estado, config: CONFIG_PADRAO, agora: T0 });
  assert.ok(semResumo.includes("host: sem resumo"));
  assert.ok(semResumo.includes("ultimos erros (0 no historico):"));
  assert.ok(semResumo.includes("(nenhum)"));

  const muitos = Array.from({ length: 8 }, (_, i) =>
    entradaHistorico({ erro: `E${i + 1}`, auto: "resposta-erro" }, T0),
  );
  const diagMuitos = montarDiagnostico({ estado, config: CONFIG_PADRAO, historico: muitos, agora: T0 });
  assert.ok(diagMuitos.includes("ultimos erros (8 no historico):"));
  assert.ok(diagMuitos.includes("erro=E4"));
  assert.ok(diagMuitos.includes("erro=E8"));
  assert.ok(!diagMuitos.includes("erro=E1 "));
  assert.ok(!diagMuitos.includes("erro=E3 "));
});

test("S3 humanizer: range nomeado, custom, sliders e preset com 18 campos", () => {
  const base = clonarConfig(CONFIG_PADRAO);
  const alto = aplicarPatch(base, { "human.range": "alto" });
  assert.equal(alto.human.range, "alto");
  assert.equal(alto.human.range_min, 4300);
  assert.equal(alto.human.range_max, 4800);
  const custom = aplicarPatch(alto, { "human.range_min": 2000 });
  assert.equal(custom.human.range, "custom");
  assert.equal(custom.human.range_max, 4800);
  const invertido = aplicarPatch(custom, { "human.range_min": 4900 });
  assert.equal(invertido.human.range_min, 4900);
  assert.equal(invertido.human.range_max, 4900);
  // range nomeado no mesmo patch sobrescreve min/max soltos
  const nomeadoVence = aplicarPatch(base, {
    human: { range: "medio", range_min: 500, range_max: 700 },
  });
  assert.equal(nomeadoVence.human.range, "medio");
  assert.equal(nomeadoVence.human.range_min, 2800);
  assert.equal(nomeadoVence.human.range_max, 4300);
  // sliders nao alteram preset nomeado quando batem com a janela
  const igual = aplicarPatch(base, { "human.range": "baixo", "human.range_min": 1000, "human.range_max": 2800 });
  assert.equal(igual.human.range, "baixo");
  assert.equal(aplicarPatch(base, { "human.janela_inicio": 8 }).human.janela_inicio, 8);
  assert.equal(aplicarPatch(base, { "human.janela_fim": 99 }).human.janela_fim, 24);
  const pausaAjustada = aplicarPatch(base, { "human.pausa_min": 90, "human.pausa_max": 10 });
  assert.equal(pausaAjustada.human.pausa_min, 10);
  assert.equal(pausaAjustada.human.pausa_max, 10);
  assert.equal(aplicarPatch(base, { "human.pausa_min": 90 }).human.pausa_max, 90);
  assert.equal(aplicarPatch(base, { "human.range": "x" }).human.range, "off");
  assert.equal(aplicarPatch(base, { "human.fadiga_apos": 0 }).human.fadiga_apos, 0);
  // todos os 18 campos entram nos presets e na deteccao
  for (const p of PRESETS) {
    const h = (p.patch as { human?: Record<string, unknown> }).human;
    assert.equal(Object.keys(h ?? {}).length, 18, "preset " + p.id + " tem 18 campos human");
  }
  assert.equal(detectarPreset(aplicarPatch(base, { "human.range": "alto" })), null);
  assert.equal(detectarPreset(aplicarPreset(base, "autoplay-solo")), "autoplay-solo");
  const spec = (id: string): EspecificacaoControle => {
    const c = CONTROLES.find((x) => x.id === id);
    assert.ok(c);
    return c;
  };
  assert.deepEqual([...(spec("human.range").opcoes ?? [])], ["off", "alto", "medio", "baixo", "custom"]);
});

test("sanitizarEventoHud: texto curto sem controle, tom restrito e lixo -> null", () => {
  assert.equal(sanitizarEventoHud(null), null);
  assert.equal(sanitizarEventoHud(undefined), null);
  assert.equal(sanitizarEventoHud("texto"), null);
  assert.equal(sanitizarEventoHud(["texto"]), null);
  assert.equal(sanitizarEventoHud({}), null);
  assert.equal(sanitizarEventoHud({ texto: 42 }), null);
  assert.equal(sanitizarEventoHud({ texto: "   " }), null);
  assert.equal(sanitizarEventoHud({ texto: "\u0000\u001f\t\n" }), null);
  assert.deepEqual(sanitizarEventoHud({ texto: "  Emote \n enviado\tvia\u0000WS  ", tom: "ok" }), {
    texto: "Emote enviado via WS",
    tom: "ok",
  });
  assert.deepEqual(sanitizarEventoHud({ texto: "falhou", tom: "erro" }), { texto: "falhou", tom: "erro" });
  assert.deepEqual(sanitizarEventoHud({ texto: "info", tom: "aviso" }), { texto: "info", tom: "info" });
  assert.deepEqual(sanitizarEventoHud({ texto: "sem tom" }), { texto: "sem tom", tom: "info" });
  const longo = sanitizarEventoHud({ texto: "a".repeat(300), tom: "ok" });
  assert.ok(longo !== null);
  assert.equal(longo.texto.length, 120);
  assert.equal(longo.tom, "ok");
});

test("core bundle: entregarEventoHud valida, ignora morto e devolve copia sanitizada", () => {
  const bundle = path.resolve(process.cwd(), "dist", "core", "core.js");
  const sandbox: Record<string, unknown> = {};
  runInNewContext(readFileSync(bundle, "utf8"), sandbox, { filename: "core.js" });
  const api = sandbox.__GG_CORE__ as {
    entregarEventoHud(entrada: unknown): { texto: string; tom: string } | null;
    kill(): void;
  };
  assert.equal(typeof api.entregarEventoHud, "function");
  assert.equal(api.entregarEventoHud(null), null);
  assert.equal(api.entregarEventoHud({ texto: "" }), null);
  const ok = api.entregarEventoHud({ texto: "  :gg:  enviado\n", tom: "ok" });
  assert.ok(ok !== null);
  assert.equal(ok.texto, ":gg: enviado");
  assert.equal(ok.tom, "ok");
  ok.texto = "mutado";
  const denovo = api.entregarEventoHud({ texto: ":gg: enviado", tom: "ok" });
  assert.equal(denovo?.texto, ":gg: enviado");
  assert.equal(denovo?.tom, "ok");
  api.kill();
  assert.equal(api.entregarEventoHud({ texto: "depois do kill", tom: "ok" }), null);
});

test("core bundle: cfg.injecao avisa o host so quando muda (setConfig)", () => {
  const bundle = path.resolve(process.cwd(), "dist", "core", "core.js");
  const avisos: boolean[] = [];
  const sandbox: Record<string, unknown> = {
    __ggInjecaoHost: (ativo: boolean) => {
      avisos.push(ativo);
    },
  };
  runInNewContext(readFileSync(bundle, "utf8"), sandbox, { filename: "core.js" });
  const api = sandbox.__GG_CORE__ as {
    config(): { cfg: { injecao: boolean } };
    setConfig(patch: unknown): unknown;
    kill(): void;
  };
  assert.equal(api.config().cfg.injecao, true);
  api.setConfig({ cfg: { injecao: true } });
  assert.deepEqual(avisos, [], "mesmo valor nao avisa");
  api.setConfig({ cfg: { streamer: false, lang: "pt", injecao: false } });
  assert.equal(api.config().cfg.injecao, false);
  assert.deepEqual(avisos, [false]);
  api.setConfig({ "cfg.injecao": false });
  assert.deepEqual(avisos, [false], "repetir false nao avisa de novo");
  api.setConfig({ "auto.pin": true });
  assert.deepEqual(avisos, [false], "campo nao relacionado nao avisa");
  api.setConfig({ cfg: { injecao: true } });
  assert.equal(api.config().cfg.injecao, true);
  assert.deepEqual(avisos, [false, true]);
  api.kill();
});

test("ui: evento HUD aparece, deduplica por seq, esconde no timer e respeita streamer", () => {
  interface FakeEl {
    tag: string;
    id: string;
    textContent: string;
    innerHTML: string;
    className: string;
    style: Record<string, string>;
    dataset: Record<string, string>;
    classList: { add(c: string): void; remove(c: string): void; toggle(c: string, f?: boolean): void; contains(c: string): boolean };
    children: FakeEl[];
    attributes: Map<string, string>;
    setAttribute(k: string, v: string): void;
    getAttribute(k: string): string | null;
    appendChild(c: FakeEl): FakeEl;
    remove(): void;
    addEventListener(): void;
    removeEventListener(): void;
    querySelector(): null;
    querySelectorAll(): never[];
    getContext(): null;
  }
  const criarEl = (tag: string): FakeEl => {
    const classes = new Set<string>();
    return {
      tag,
      id: "",
      textContent: "",
      innerHTML: "",
      className: "",
      style: {},
      dataset: {},
      classList: {
        add: (c) => void classes.add(c),
        remove: (c) => void classes.delete(c),
        toggle: (c, f?: boolean) => {
          const ligar = f === undefined ? !classes.has(c) : f;
          if (ligar) classes.add(c);
          else classes.delete(c);
        },
        contains: (c) => classes.has(c),
      },
      children: [],
      attributes: new Map<string, string>(),
      setAttribute(k, v) {
        this.attributes.set(k, String(v));
      },
      getAttribute(k) {
        return this.attributes.get(k) ?? null;
      },
      appendChild(c) {
        this.children.push(c);
        return c;
      },
      remove() {},
      addEventListener() {},
      removeEventListener() {},
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
      getContext() {
        return null;
      },
    };
  };
  const elementos = new Map<string, FakeEl>();
  const shadow = {
    activeElement: null as FakeEl | null,
    appendChild(): void {},
    addEventListener(): void {},
    removeEventListener(): void {},
    querySelector(sel: string): FakeEl | null {
      return elementos.get(sel) ?? null;
    },
    querySelectorAll(): never[] {
      return [];
    },
  };
  const doc = {
    body: { appendChild(): void {} },
    documentElement: {},
    createElement: (tag: string) => criarEl(tag),
    addEventListener(): void {},
    removeEventListener(): void {},
    defaultView: null,
  };
  const criarDocElement = (tag: string): FakeEl => {
    const el = criarEl(tag);
    if (tag === "div") {
      (el as unknown as { attachShadow(): typeof shadow }).attachShadow = () => shadow;
    }
    return el;
  };
  doc.createElement = criarDocElement as unknown as (tag: string) => FakeEl;
  for (const sel of ["[data-hud]", "[data-hud-evento]", "[data-hud-l1]", "[data-hud-l2]", "[data-dica]"]) {
    elementos.set(sel, criarEl("div"));
  }

  const acoes: AcoesUi = {
    setConfig(): void {},
    exportarLog(): void {},
    inspecionarSeletores(): void {},
    mostrarVersao(): void {},
    resetarConfig(): void {},
    fecharPainel(): void {},
    kill(): void {},
    capturarHotkey(): void {},
    aplicarPreset(): void {},
    alternarPausa(): void {},
    copiarDiagnostico(): void {},
    dicaExibida(): void {},
  };

  const timers: Array<{ cb: () => void; ms: number; limpo: boolean }> = [];
  const setTimeoutOriginal = globalThis.setTimeout;
  const clearTimeoutOriginal = globalThis.clearTimeout;
  const fakeSetTimeout = ((cb: () => void, ms?: number) => {
    const t = { cb, ms: typeof ms === "number" ? ms : 0, limpo: false };
    timers.push(t);
    return t as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;
  const fakeClearTimeout = ((t: { limpo?: boolean } | undefined) => {
    if (t !== undefined && t !== null) t.limpo = true;
  }) as typeof clearTimeout;

  try {
    globalThis.setTimeout = fakeSetTimeout;
    globalThis.clearTimeout = fakeClearTimeout;
    const ui = criarUi(doc as unknown as Document, acoes, CONFIG_PADRAO);
    const evento = elementos.get("[data-hud-evento]")!;
    const hud = elementos.get("[data-hud]")!;
    const estado = criarEstado(T0);
    const config = clonarConfig(CONFIG_PADRAO);

    ui.atualizar(estado, config, { eventoHud: { texto: "Emote :gg: enviado", tom: "ok" }, eventoHudSeq: 1 });
    assert.equal(evento.textContent, "Emote :gg: enviado");
    assert.equal(evento.dataset.tom, "ok");
    assert.equal(evento.style.display, "block");
    assert.equal(hud.style.display, "block");
    const timerEvento = timers.find((t) => t.ms === DICA_MS && !t.limpo);
    assert.ok(timerEvento !== undefined, "agenda esconder pelo DICA_MS");
    timerEvento.cb();
    assert.equal(evento.style.display, "none");
    assert.equal(evento.textContent, "");

    // Mesmo seq nao reexibe; seq novo troca texto e tom.
    ui.atualizar(estado, config, { eventoHud: { texto: "Emote :gg: enviado", tom: "ok" }, eventoHudSeq: 1 });
    assert.equal(evento.style.display, "none");
    ui.atualizar(estado, config, { eventoHud: { texto: "ws-send recusado (sem-sala)", tom: "erro" }, eventoHudSeq: 2 });
    assert.equal(evento.textContent, "ws-send recusado (sem-sala)");
    assert.equal(evento.dataset.tom, "erro");
    assert.equal(evento.style.display, "block");

    // Streamer limpa o HUD e nao consome seq; ao sair do streamer o evento aparece.
    const configStreamer = aplicarPatch(config, { "cfg.streamer": true });
    ui.atualizar(estado, configStreamer, { eventoHud: { texto: "novo evento", tom: "info" }, eventoHudSeq: 3 });
    assert.equal(hud.style.display, "none");
    assert.equal(evento.style.display, "none");
    assert.equal(evento.textContent, "");
    ui.atualizar(estado, config, { eventoHud: { texto: "novo evento", tom: "info" }, eventoHudSeq: 3 });
    assert.equal(evento.textContent, "novo evento");
    assert.equal(evento.dataset.tom, "info");
    assert.equal(evento.style.display, "block");

    // Sem evidencia valida nao altera o HUD.
    ui.atualizar(estado, config, { eventoHud: null, eventoHudSeq: 9 });
    assert.equal(evento.textContent, "novo evento");
    ui.atualizar(estado, config, { eventoHud: { texto: "seq zero", tom: "ok" }, eventoHudSeq: 0 });
    assert.equal(evento.textContent, "novo evento");

    ui.remover();
  } finally {
    globalThis.setTimeout = setTimeoutOriginal;
    globalThis.clearTimeout = clearTimeoutOriginal;
  }
});

interface FakeElUi {
  tag: string;
  textContent: string;
  innerHTML: string;
  value: string;
  checked: boolean;
  disabled: boolean;
  scrollTop: number;
  style: Record<string, string>;
  dataset: Record<string, string>;
  attributes: Map<string, string>;
  classList: { add(c: string): void; remove(c: string): void; toggle(c: string, f?: boolean): void; contains(c: string): boolean };
  setAttribute(k: string, v: string): void;
  getAttribute(k: string): string | null;
  hasAttribute(k: string): boolean;
  appendChild(c: FakeElUi): FakeElUi;
  remove(): void;
  addEventListener(): void;
  removeEventListener(): void;
  querySelector(): null;
  querySelectorAll(): never[];
  getContext(): null;
  blur(): void;
  focus(): void;
  attachShadow?: () => unknown;
}

function montarFakeUi(seletores: string[]) {
  const criarEl = (tag: string): FakeElUi => {
    const classes = new Set<string>();
    return {
      tag,
      textContent: "",
      innerHTML: "",
      value: "",
      checked: false,
      disabled: false,
      scrollTop: 0,
      style: {},
      dataset: {},
      attributes: new Map<string, string>(),
      classList: {
        add: (c) => void classes.add(c),
        remove: (c) => void classes.delete(c),
        toggle: (c, f?: boolean) => {
          const ligar = f === undefined ? !classes.has(c) : f;
          if (ligar) classes.add(c);
          else classes.delete(c);
        },
        contains: (c) => classes.has(c),
      },
      setAttribute(k, v) {
        this.attributes.set(k, String(v));
      },
      getAttribute(k) {
        return this.attributes.get(k) ?? null;
      },
      hasAttribute(k) {
        return this.attributes.has(k);
      },
      appendChild(c) {
        return c;
      },
      remove() {},
      addEventListener() {},
      removeEventListener() {},
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [];
      },
      getContext() {
        return null;
      },
      blur() {},
      focus() {},
    };
  };
  const elementos = new Map<string, FakeElUi>();
  for (const sel of seletores) elementos.set(sel, criarEl("div"));
  const shadowListeners: Record<string, (e: Event) => void> = {};
  const docListeners: Record<string, (e: Event) => void> = {};
  const shadow = {
    activeElement: null as FakeElUi | null,
    appendChild(): void {},
    addEventListener(tipo: string, cb: (e: Event) => void): void {
      shadowListeners[tipo] = cb;
    },
    removeEventListener(tipo: string): void {
      delete shadowListeners[tipo];
    },
    querySelector(sel: string): FakeElUi | null {
      return elementos.get(sel) ?? null;
    },
    querySelectorAll(): never[] {
      return [];
    },
  };
  const doc = {
    body: { appendChild(): void {} },
    documentElement: {},
    createElement: (tag: string): FakeElUi => {
      const el = criarEl(tag);
      if (tag === "div") el.attachShadow = () => shadow;
      return el;
    },
    addEventListener(tipo: string, cb: (e: Event) => void): void {
      docListeners[tipo] = cb;
    },
    removeEventListener(tipo: string): void {
      delete docListeners[tipo];
    },
    defaultView: null,
  };
  const acoes: AcoesUi = {
    setConfig(): void {},
    exportarLog(): void {},
    inspecionarSeletores(): void {},
    mostrarVersao(): void {},
    resetarConfig(): void {},
    fecharPainel(): void {},
    kill(): void {},
    capturarHotkey(): void {},
    aplicarPreset(): void {},
    alternarPausa(): void {},
    copiarDiagnostico(): void {},
    dicaExibida(): void {},
  };
  return {
    doc,
    elementos,
    shadowListeners,
    docListeners,
    acoes,
    criar: () => criarUi(doc as unknown as Document, acoes, CONFIG_PADRAO),
  };
}

function alvoFake(mapa: Record<string, string>) {
  return {
    closest(sel: string): { getAttribute(k: string): string | null } | null {
      const m = /^\[([a-z0-9-]+)\]$/.exec(sel);
      if (!m) return null;
      const attr = m[1]!;
      if (!(attr in mapa)) return null;
      const valor = mapa[attr]!;
      return { getAttribute: (k: string) => (k === attr ? valor : null) };
    },
  };
}

test("ui: card do pais segue pais resolvido, cfg.card, kill e streamer", () => {
  const fake = montarFakeUi([
    "[data-hud]",
    "[data-hud-l1]",
    "[data-hud-l2]",
    "[data-dica]",
    "[data-hud-evento]",
    "[data-pais-card]",
  ]);
  const timers: Array<{ limpo: boolean }> = [];
  const setTimeoutOriginal = globalThis.setTimeout;
  const clearTimeoutOriginal = globalThis.clearTimeout;
  globalThis.setTimeout = ((cb: () => void, ms?: number) => {
    const t = { cb, ms: typeof ms === "number" ? ms : 0, limpo: false };
    timers.push(t);
    return t as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;
  globalThis.clearTimeout = ((t: { limpo?: boolean } | undefined) => {
    if (t) t.limpo = true;
  }) as typeof clearTimeout;
  try {
    const ui = fake.criar();
    const card = fake.elementos.get("[data-pais-card]")!;
    const estado = estadoComRespostaOk();
    assert.equal(estado.resposta?.pais, "BR");
    ui.atualizar(estado, CONFIG_PADRAO);
    assert.equal(card.style.display, "flex");
    assert.match(card.innerHTML, /Brasil/);
    assert.match(card.innerHTML, /data-tier="S"/);
    assert.match(card.innerHTML, /Mercosul/);
    assert.match(card.innerHTML, /Dica de ouro/);

    const semCard = aplicarPatch(CONFIG_PADRAO, { "cfg.card": false });
    ui.atualizar(estado, semCard);
    assert.equal(card.style.display, "none");
    assert.equal(card.innerHTML, "");

    ui.atualizar(estado, CONFIG_PADRAO);
    assert.equal(card.style.display, "flex");

    const morto = aplicarKill(estado);
    ui.atualizar(morto, CONFIG_PADRAO);
    assert.equal(card.style.display, "none");
    assert.equal(card.innerHTML, "");

    const en = aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "en" } });
    ui.atualizar(estado, en);
    assert.equal(card.style.display, "flex");
    assert.match(card.innerHTML, /Brazil/);
    assert.match(card.innerHTML, /South America/);
    assert.match(card.innerHTML, /Key clue/);

    const streamer = aplicarPatch(CONFIG_PADRAO, { "cfg.streamer": true });
    ui.atualizar(estado, streamer);
    assert.equal(card.style.display, "none");
    assert.equal(card.innerHTML, "");

    let desconhecido = criarEstado(T0);
    const pano = sanitizarPano({ panoId: PANO, rodada: 1, total: 5, modo: "move" }, T0);
    assert.ok(pano);
    desconhecido = reduzirPano(desconhecido, pano, true);
    desconhecido = reduzirResposta(
      desconhecido,
      sanitizarResposta({ ok: true, lat: 1, lng: 2, fonte: "keyless-rpc", pais: "ZZ" }, T0),
    );
    ui.atualizar(desconhecido, CONFIG_PADRAO);
    assert.equal(card.style.display, "none");
    assert.equal(card.innerHTML, "");
    ui.remover();
  } finally {
    globalThis.setTimeout = setTimeoutOriginal;
    globalThis.clearTimeout = clearTimeoutOriginal;
  }
});

test("ui: quiz offline na aba META sorteia, responde, pontua, revela flashcard e traduz", () => {
  const fake = montarFakeUi([
    "[data-hud]",
    "[data-hud-l1]",
    "[data-hud-l2]",
    "[data-dica]",
    "[data-hud-evento]",
    "[data-pais-card]",
    "[data-quiz-corpo]",
    "[data-quiz-modo]",
    "[data-quiz-campo]",
    "[data-quiz-selo]",
    "[data-quiz-placar]",
  ]);
  const timers: Array<{ limpo: boolean }> = [];
  const setTimeoutOriginal = globalThis.setTimeout;
  const clearTimeoutOriginal = globalThis.clearTimeout;
  globalThis.setTimeout = ((cb: () => void, ms?: number) => {
    const t = { cb, ms: typeof ms === "number" ? ms : 0, limpo: false };
    timers.push(t);
    return t as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;
  globalThis.clearTimeout = ((t: { limpo?: boolean } | undefined) => {
    if (t) t.limpo = true;
  }) as typeof clearTimeout;
  try {
    const ui = fake.criar();
    const corpo = fake.elementos.get("[data-quiz-corpo]")!;
    const modoEl = fake.elementos.get("[data-quiz-modo]")!;
    const campoEl = fake.elementos.get("[data-quiz-campo]")!;
    const selo = fake.elementos.get("[data-quiz-selo]")!;
    const placar = fake.elementos.get("[data-quiz-placar]")!;
    const clicar = fake.shadowListeners.click!;
    const mudar = fake.shadowListeners.change!;
    const teclar = fake.docListeners.keydown!;
    const evento = (key: string) => ({ key, code: "", preventDefault() {}, stopPropagation() {} }) as unknown as Event;

    assert.match(corpo.innerHTML, /Novo desafio/);
    assert.equal(selo.textContent, "Múltipla escolha");
    assert.match(placar.textContent, /0\/0 acertos/);

    ui.atualizar(criarEstado(T0), CONFIG_PADRAO);
    ui.abrir();
    ui.abrirAba("meta");
    clicar({ target: alvoFake({ "data-quiz-acao": "iniciar" }) } as unknown as Event);
    assert.equal((corpo.innerHTML.match(/data-quiz-opcao=/g) ?? []).length, 4);
    assert.match(corpo.innerHTML, /Qual país combina com esta pista\?/);
    assert.match(placar.textContent, /0\/0 acertos/);

    teclar(evento("1"));
    const acertou = corpo.innerHTML.includes('data-tom="ok"');
    assert.match(corpo.innerHTML, /data-quiz-feedback/);
    assert.match(placar.textContent, acertou ? /^1\/1 acertos/ : /^0\/1 acertos/);
    const placarDepois = placar.textContent;
    teclar(evento("3"));
    assert.equal(placar.textContent, placarDepois, "segunda resposta e ignorada");
    clicar({ target: alvoFake({ "data-quiz-opcao": "0" }) } as unknown as Event);
    assert.equal(placar.textContent, placarDepois, "clique repetido e ignorado");
    teclar(evento("Enter"));
    assert.equal(corpo.innerHTML.includes("data-quiz-feedback"), false, "Enter avanca");
    assert.equal((corpo.innerHTML.match(/data-quiz-opcao=/g) ?? []).length, 4);
    assert.match(placar.textContent, /\/1 acertos/);

    modoEl.value = "flashcard";
    campoEl.value = "aleatoria";
    mudar({
      target: {
        hasAttribute: (a: string) => a === "data-quiz-modo",
        value: "flashcard",
      },
    } as unknown as Event);
    assert.equal(selo.textContent, "Flashcard");
    assert.match(corpo.innerHTML, /Qual é a dica de ouro deste país\?/);
    assert.match(corpo.innerHTML, /Revelar resposta/);
    assert.equal(corpo.innerHTML.includes("data-quiz-opcao="), false);

    teclar(evento(" "));
    assert.match(corpo.innerHTML, /Acertei/);
    assert.match(corpo.innerHTML, /Errei/);
    const totalAntes = Number(/(\d+)\/1 acertos/.exec(placar.textContent)?.[1] ?? "0");
    teclar(evento("1"));
    assert.match(corpo.innerHTML, /Próxima/);
    const totalDepois = Number(/(\d+)\/\d+ acertos/.exec(placar.textContent)?.[1] ?? "0");
    assert.equal(totalDepois, totalAntes + 1);
    assert.match(placar.textContent, /\/2 acertos/);
    teclar(evento("Enter"));
    assert.match(corpo.innerHTML, /Revelar resposta/);

    ui.atualizar(criarEstado(T0), aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "en" } }));
    assert.equal(selo.textContent, "Flashcard");
    assert.match(corpo.innerHTML, /What is the key clue for this country\?/);
    assert.match(corpo.innerHTML, /Reveal answer/);
    ui.remover();
  } finally {
    globalThis.setTimeout = setTimeoutOriginal;
    globalThis.clearTimeout = clearTimeoutOriginal;
  }
});
