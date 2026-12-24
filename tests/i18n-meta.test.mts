import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CONTROLES,
  CONFIG_PADRAO,
  PRESETS,
  aplicarPatch,
  aplicarPreset,
  clonarConfig,
  clonarEstado,
  criarEstado,
  estadoCabecalho,
  montarDiagnostico,
  montarLinhasHud,
  reduzirPano,
  reduzirResposta,
  resumoContadores,
  sanitizarPano,
  sanitizarResposta,
} from "../src/core/nucleo.js";
import {
  IDIOMAS,
  IDIOMA_PADRAO,
  ROTULOS_CONTROLES_EN,
  TOOLTIPS_CONTROLES_EN,
  detalheControleLang,
  dicaControleLang,
  normalizarIdioma,
  notaLang,
  presetTextoLang,
  rotuloAbaLang,
  rotuloControleLang,
  rotuloOpcaoLang,
  t,
} from "../src/core/i18n.js";
import {
  ROTULOS_CONTROLES_ES,
  TEXTOS_ES,
  TOOLTIPS_CONTROLES_ES,
} from "../src/core/i18n-es.js";
import {
  ROTULOS_CONTROLES_FR,
  TEXTOS_FR,
  TOOLTIPS_CONTROLES_FR,
} from "../src/core/i18n-fr.js";
import {
  ROTULOS_CONTROLES_DE,
  TEXTOS_DE,
  TOOLTIPS_CONTROLES_DE,
} from "../src/core/i18n-de.js";
import {
  PAISES_META,
  TIERS_META,
  buscarPaisesMeta,
  nomePaisMeta,
  normalizarBusca,
  textoMeta,
} from "../src/core/tierlist.js";

const T0 = new Date("2026-12-16T12:00:00.000Z");
const PANO = "8gzc_5BP-ACBDvCSGoGFkw";

function estadoComPanoEResposta() {
  let estado = criarEstado(T0);
  const pano = sanitizarPano({ panoId: PANO, rodada: 3, total: 5, modo: "move" }, T0);
  assert.ok(pano);
  estado = reduzirPano(estado, pano, true);
  return reduzirResposta(
    estado,
    sanitizarResposta(
      { ok: true, lat: -2.45086, lng: 29.09101, fonte: "keyless-rpc", latencia_ms: 38, pais: "BR", onde: "Kigali, Ruanda" },
      T0,
    ),
  );
}

test("idioma: catalogo, normalizacao e traducao com interpolacao (pt/en/es/fr/de)", () => {
  assert.deepEqual([...IDIOMAS], ["pt", "en", "es", "fr", "de"]);
  assert.equal(IDIOMA_PADRAO, "pt");
  assert.equal(normalizarIdioma("pt"), "pt");
  assert.equal(normalizarIdioma(" EN "), "en");
  assert.equal(normalizarIdioma("es"), "es");
  assert.equal(normalizarIdioma("FR"), "fr");
  assert.equal(normalizarIdioma(" de "), "de");
  assert.equal(normalizarIdioma("it"), null);
  assert.equal(normalizarIdioma(null), null);
  assert.equal(t("pt", "hud.aguardando"), "aguardando pano");
  assert.equal(t("en", "hud.aguardando"), "waiting for pano");
  assert.equal(t("es", "hud.aguardando"), "esperando pano");
  assert.equal(t("fr", "hud.aguardando"), "en attente du pano");
  assert.equal(t("de", "hud.aguardando"), "warte auf Pano");
  assert.equal(t("en", "hud.erro", { erro: "TIMEOUT", latencia: "10 ms" }), "ERROR TIMEOUT · 10 ms");
  assert.equal(t("pt", "hud.erro", { erro: "TIMEOUT", latencia: "10 ms" }), "ERRO TIMEOUT · 10 ms");
  assert.equal(t("es", "hud.erro", { erro: "TIMEOUT", latencia: "10 ms" }), "ERROR TIMEOUT · 10 ms");
  assert.equal(t("fr", "hud.erro", { erro: "TIMEOUT", latencia: "10 ms" }), "ERREUR TIMEOUT · 10 ms");
  assert.equal(t("de", "hud.erro", { erro: "TIMEOUT", latencia: "10 ms" }), "FEHLER TIMEOUT · 10 ms");
  assert.equal(t("es", "ui.panoRodada", { pano: "ABC", rodada: 1, total: 5 }), "ABC · ronda 1/5");
  assert.equal(t("fr", "onb.titulo"), "Premiers pas");
  assert.equal(t("de", "onb.titulo"), "Erste Schritte");
  // Dicionarios ES/FR/DE sao completos e nao vazios (mesmas chaves de TEXTOS).
  for (const [nome, dict] of [["es", TEXTOS_ES], ["fr", TEXTOS_FR], ["de", TEXTOS_DE]] as const) {
    const chaves = Object.keys(dict);
    assert.ok(chaves.length > 200, `${nome} tem dicionario completo`);
    for (const [k, v] of Object.entries(dict)) {
      assert.equal(typeof v, "string", `${nome}.${k} e string`);
      assert.ok(v.trim().length > 0, `${nome}.${k} nao vazio`);
    }
  }
  assert.equal(TEXTOS_ES["ui.resolver"], "Resolver");
  assert.equal(TEXTOS_FR["ui.resolver"], "Résoudre");
  assert.equal(TEXTOS_DE["ui.resolver"], "Auflösen");
});

test("catalogos EN/ES/FR/DE cobrem todos os controles e mantem fallback PT", () => {
  const catalogos = [
    ["en", ROTULOS_CONTROLES_EN, TOOLTIPS_CONTROLES_EN],
    ["es", ROTULOS_CONTROLES_ES, TOOLTIPS_CONTROLES_ES],
    ["fr", ROTULOS_CONTROLES_FR, TOOLTIPS_CONTROLES_FR],
    ["de", ROTULOS_CONTROLES_DE, TOOLTIPS_CONTROLES_DE],
  ] as const;
  for (const [lang, rotulos, tooltips] of catalogos) {
    for (const c of CONTROLES) {
      if (c.id === "cfg.lang") continue;
      assert.equal(typeof rotulos[c.id], "string", `rotulo ${lang} de ${c.id}`);
      assert.equal(typeof tooltips[c.id], "string", `tooltip ${lang} de ${c.id}`);
    }
  }
  assert.equal(rotuloControleLang("loc.on", "pt", "Resolver pano"), "Resolver pano");
  assert.equal(rotuloControleLang("loc.on", "en", "Resolver pano"), "Resolve pano");
  assert.equal(rotuloControleLang("loc.on", "es", "Resolver pano"), "Resolver pano");
  assert.equal(rotuloControleLang("loc.on", "fr", "Resolver pano"), "Résoudre le pano");
  assert.equal(rotuloControleLang("loc.on", "de", "Resolver pano"), "Pano auflösen");
  assert.equal(rotuloControleLang("desconhecido", "en", "Padrão"), "Padrão");
  assert.equal(rotuloControleLang("desconhecido", "es", "Padrão"), "Padrão");
  assert.equal(rotuloControleLang("desconhecido", "de", "Padrão"), "Padrão");
  assert.equal(detalheControleLang("auto.submit", "en", "clica GUESS"), "clicks GUESS automatically");
  assert.equal(detalheControleLang("auto.submit", "pt", "clica GUESS"), "clica GUESS");
  assert.equal(dicaControleLang("loc.hud", "pt", "PT"), "PT");
  assert.match(dicaControleLang("loc.hud", "en", "PT"), /HUD/i);
  assert.match(dicaControleLang("loc.hud", "es", "PT"), /HUD/i);
  assert.match(dicaControleLang("loc.hud", "fr", "PT"), /HUD/i);
  assert.match(dicaControleLang("loc.hud", "de", "PT"), /HUD/i);
  assert.equal(rotuloOpcaoLang("play.mode", "team", "en", "Equipe"), "Team (2v2)");
  assert.equal(rotuloOpcaoLang("play.mode", "team", "pt", "Equipe"), "Equipe");
  assert.equal(rotuloOpcaoLang("play.mode", "daily", "en", "X"), "Daily");
  assert.equal(rotuloOpcaoLang("play.mode", "daily", "pt", "Daily"), "Daily");
  assert.notEqual(rotuloOpcaoLang("play.mode", "team", "es", "Equipe"), "Equipe");
  assert.notEqual(rotuloOpcaoLang("play.mode", "team", "fr", "Equipe"), "Equipe");
  assert.notEqual(rotuloOpcaoLang("play.mode", "team", "de", "Equipe"), "Equipe");
  assert.equal(rotuloAbaLang("meta", "en", "Meta"), "Meta");
  assert.equal(rotuloAbaLang("cfg", "en", "Ajustes"), "Settings");
  assert.equal(rotuloAbaLang("cfg", "es", "Ajustes"), TEXTOS_ES["tab.cfg"]);
  assert.equal(rotuloAbaLang("cfg", "fr", "Ajustes"), TEXTOS_FR["tab.cfg"]);
  assert.equal(rotuloAbaLang("cfg", "de", "Ajustes"), TEXTOS_DE["tab.cfg"]);
  assert.ok(notaLang("meta", "en", "nota PT").length > 0);
  assert.ok(notaLang("meta", "es", "nota PT").length > 0);
  assert.equal(notaLang("inexistente", "en", "nota PT"), "nota PT");
  for (const p of PRESETS) {
    if (p.id === "competitive") {
      assert.equal(presetTextoLang(p.id, "rotulo", "en", p.rotulo), "Competitive");
      assert.equal(presetTextoLang(p.id, "rotulo", "es", p.rotulo), "Competitivo");
      assert.equal(presetTextoLang(p.id, "rotulo", "fr", p.rotulo), "Compétitif");
      assert.equal(presetTextoLang(p.id, "rotulo", "de", p.rotulo), "Competitive");
      assert.equal(presetTextoLang(p.id, "rotulo", "pt", p.rotulo), p.rotulo);
    } else {
      assert.equal(presetTextoLang(p.id, "rotulo", "en", p.rotulo), p.rotulo);
    }
    assert.equal(presetTextoLang(p.id, "subtitulo", "pt", p.subtitulo), p.subtitulo);
    assert.ok(presetTextoLang(p.id, "descricao", "en", p.descricao).length > 0);
    assert.ok(presetTextoLang(p.id, "descricao", "es", p.descricao).length > 0);
    assert.ok(presetTextoLang(p.id, "descricao", "fr", p.descricao).length > 0);
    assert.ok(presetTextoLang(p.id, "descricao", "de", p.descricao).length > 0);
  }
});

test("cfg.lang: default pt, patch aceita pt/en/es/fr/de, rejeita invalido e preset preserva", () => {
  assert.equal(CONFIG_PADRAO.cfg.lang, "pt");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { "cfg.lang": "en" }).cfg.lang, "en");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "en" } }).cfg.lang, "en");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "es" } }).cfg.lang, "es");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "fr" } }).cfg.lang, "fr");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "DE" } }).cfg.lang, "de");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "it" } }).cfg.lang, "pt");
  assert.equal(aplicarPatch(CONFIG_PADRAO, { cfg: { lang: 123 } }).cfg.lang, "pt");
  const en = aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "en", streamer: true } });
  assert.equal(aplicarPreset(en, "autoplay-solo").cfg.lang, "en");
  assert.equal(aplicarPreset(en, "autoplay-solo").cfg.streamer, true);
  assert.equal(aplicarPreset(en, "legit").cfg.lang, "en");
  assert.equal(clonarConfig(en).cfg.lang, "en");
  const de = aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "de" } });
  assert.equal(aplicarPreset(de, "competitive").cfg.lang, "de");
});

test("HUD, contadores, cabecalho e diagnostico em EN mantem dados e traduzem rotulos", () => {
  const estado = estadoComPanoEResposta();
  const en = aplicarPatch(CONFIG_PADRAO, { cfg: { lang: "en" } });
  const hudEn = montarLinhasHud(estado, en);
  assert.equal(hudEn.linha1, "PANO 8gzc_5BP…GFkw · ROUND 3/5 · COUNTRY BR");
  assert.match(hudEn.linha2, /^\-2\.45086, 29\.09101 · keyless · 38 ms · conf 0\.90 · WHERE Kigali, Ruanda$/);
  assert.equal(montarLinhasHud(criarEstado(T0), en).linha2, "waiting for pano");
  assert.equal(montarLinhasHud(estado, CONFIG_PADRAO).linha2, "-2.45086, 29.09101 · keyless · 38 ms · conf 0.90 · ONDE Kigali, Ruanda");

  assert.match(resumoContadores(estado, "pt"), /^eventos /);
  assert.match(resumoContadores(estado, "en"), /^events /);
  assert.equal(estadoCabecalho(estado, en).texto, "Pano resolved");
  assert.equal(estadoCabecalho(estado, CONFIG_PADRAO).texto, "Pano resolvido");
  assert.equal(estadoCabecalho(clonarEstado(estado), en, {}, "en").texto, "Pano resolved");

  const diagEn = montarDiagnostico({ estado, config: en, agora: T0 });
  assert.match(diagEn, /GeoGuessr Menu - diagnostics/);
  assert.match(diagEn, /generated: 2026-12-16T12:00:00\.000Z/);
  assert.match(diagEn, /effective config:/);
  assert.match(diagEn, /counters: events /);
  const diagPt = montarDiagnostico({ estado, config: CONFIG_PADRAO, agora: T0 });
  assert.match(diagPt, /GeoGuessr Menu - diagnostico/);
  assert.match(diagPt, /config efetiva:/);
});

test("tierlist: 42 paises com schema completo, tiers e busca PT/EN", () => {
  assert.deepEqual([...TIERS_META], ["S", "A", "B", "C"]);
  assert.equal(PAISES_META.length, 42);
  const ids = new Set<string>();
  for (const p of PAISES_META) {
    assert.match(p.id, /^[a-z]{2}$/);
    assert.equal(ids.has(p.id), false, `id duplicado ${p.id}`);
    ids.add(p.id);
    assert.ok((TIERS_META as readonly string[]).includes(p.tier));
    assert.equal(p.direcao === "esquerda" || p.direcao === "direita", true);
    for (const campo of [p.nome, p.continente, p.placas, p.paisagem, p.bollards, p.linhas, p.dica]) {
      assert.ok(campo.pt.trim().length > 0);
      assert.ok(campo.en.trim().length > 0);
    }
  }
  assert.ok(ids.has("ee"), "Estonia (ee) presente");
  assert.ok(ids.has("br") && ids.has("jp") && ids.has("mn"));

  assert.equal(normalizarBusca("  São   PAULO  "), "sao paulo");
  assert.equal(normalizarBusca("Estônia"), "estonia");

  const jp = PAISES_META.find((p) => p.id === "jp");
  assert.ok(jp);
  assert.equal(nomePaisMeta(jp, "pt"), "Japão");
  assert.equal(nomePaisMeta(jp, "en"), "Japan");
  assert.equal(textoMeta(jp.nome, "en"), "Japan");
  assert.ok(buscarPaisesMeta("japao").some((p) => p.id === "jp"));
  assert.ok(buscarPaisesMeta("japan").some((p) => p.id === "jp"));
  const tierS = buscarPaisesMeta("", "S");
  assert.ok(tierS.length > 0);
  assert.equal(tierS.every((p) => p.tier === "S"), true);
  assert.equal(buscarPaisesMeta("", "todos").length, PAISES_META.length);
  assert.equal(buscarPaisesMeta("   ").length, PAISES_META.length);

  const esquerdos = buscarPaisesMeta("left-hand");
  assert.ok(esquerdos.some((p) => p.id === "jp"));
  assert.equal(esquerdos.every((p) => p.direcao === "esquerda"), true);
  assert.ok(buscarPaisesMeta("mercosul").some((p) => p.id === "br"));
  assert.ok(buscarPaisesMeta("área codes").some((p) => p.id === "br"));
  assert.equal(buscarPaisesMeta("zzzzzzzz").length, 0);
});
