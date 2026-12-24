import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {
  CONFIG_PADRAO,
  clonarEstado,
  criarEstado,
  montarLinhasHud,
  reduzirIa,
  reduzirPano,
  reduzirPistas,
  sanitizarIa,
  sanitizarPano,
  type IaAtual,
  type PistasAtuais,
} from "../src/core/nucleo.js";
import {
  PISTAS_TEXTO_MAX,
  analisarPistas,
  centroidePais,
  nomePaisPista,
  normalizarPistas,
  paisMaisProximo,
  paisesPista,
  resumoPistas,
  sanitizarResultadoPistas,
} from "../src/core/pistas.js";

test("pistas: normalizacao remove acentos, pontuacao e espacos extras", () => {
  assert.equal(normalizarPistas("  São   Paulo!! "), "sao paulo");
  assert.equal(normalizarPistas("Rua das Flores, nº 123 — Centro"), "rua das flores n 123 centro");
  assert.equal(normalizarPistas("Avenue des Champs-Élysées"), "avenue des champs-elysees");
});

test("pistas: centroides e nomes de paises", () => {
  const br = centroidePais("br");
  assert.deepEqual(br, { lat: -14.235, lng: -51.925 });
  assert.equal(centroidePais("ZZ"), null);
  assert.equal(nomePaisPista("FR"), "Franca");
  assert.equal(nomePaisPista("xx"), null);
  const todos = paisesPista();
  assert.equal(todos.length >= 100, true);
  assert.equal(todos.includes("BR"), true);
  assert.equal(todos.includes("JP"), true);
  assert.equal(paisMaisProximo(46.6, 2.2), "FR");
  assert.equal(paisMaisProximo(35.68, 139.69), "JP");
  assert.equal(paisMaisProximo(Number.NaN, 0), null);
});

test("pistas: entrada invalida ou vazia devolve resultado vazio sem lancar", () => {
  for (const entrada of [null, undefined, 123, {}, [], "", " ", "\u200b\u0000"]) {
    const r = analisarPistas(entrada);
    assert.equal(typeof r.texto, "string");
    assert.deepEqual(r.candidatos, []);
    assert.deepEqual(r.idiomas, []);
    assert.deepEqual(r.evidencias, []);
    assert.equal(r.lat, null);
    assert.equal(r.lng, null);
  }
  const r = analisarPistas("sem pistas aqui 123");
  assert.deepEqual(r.candidatos, []);
  assert.equal(resumoPistas(r), "");
});

test("pistas: portugues + nome de cidade brasileira puxa BR", () => {
  const r = analisarPistas("Rua das Flores, Farmácia e Padaria — São Paulo");
  assert.equal(r.candidatos[0]?.pais, "BR");
  assert.equal(r.candidatos[0]?.nome, "Brasil");
  assert.equal((r.candidatos[0]?.peso ?? 0) > 3, true);
  assert.equal(r.idiomas.some((i) => i.idioma === "pt"), true);
  assert.equal(r.evidencias.some((e) => e.tipo === "idioma" && e.pais === "BR"), true);
  assert.equal(r.lat, -14.235);
  assert.equal(r.lng, -51.925);
  assert.match(resumoPistas(r), /^BR \d+%/);
});

test("pistas: heuristica multilingue (es/fr/de/it) escolhe o pais provavel", () => {
  const es = analisarPistas("Calle Mayor, Farmacia y Panadería, Madrid");
  assert.equal(es.candidatos[0]?.pais, "ES");
  assert.equal(es.idiomas[0]?.idioma, "es");

  const fr = analisarPistas("Boulangerie de Paris — Rue de Lyon, 12");
  assert.equal(fr.candidatos[0]?.pais, "FR");
  assert.equal(fr.idiomas[0]?.idioma, "fr");
  assert.equal(fr.candidatos[0]?.motivos.some((m) => m.includes("nome")), true);

  const de = analisarPistas("Hauptstrasse 12, Apotheke und Bäckerei, Berlin");
  assert.equal(de.candidatos[0]?.pais, "DE");
  assert.equal(de.idiomas[0]?.idioma, "de");

  const it = analisarPistas("Piazza Roma, Farmacia e Gelateria, Milano");
  assert.equal(it.candidatos[0]?.pais, "IT");
  assert.equal(it.idiomas[0]?.idioma, "it");
});

test("pistas: TLDs .br/.fr/.de e dominio .com.br", () => {
  const br = analisarPistas("Site oficial: www.prefeitura.com.br");
  assert.equal(br.candidatos[0]?.pais, "BR");
  assert.deepEqual(br.tlds, ["br"]);
  assert.equal(br.evidencias.filter((e) => e.tipo === "tld").length, 1);

  const fr = analisarPistas("Informations sur service-public.fr");
  assert.equal(fr.candidatos[0]?.pais, "FR");
  assert.deepEqual(fr.tlds, ["fr"]);

  const ar = analisarPistas("Turismo en www.argentina.gob.ar");
  assert.equal(ar.candidatos[0]?.pais, "AR");
  assert.deepEqual(ar.tlds, ["ar"]);

  // .co generico/.io/.com nao sao mapeados como pais; .com.co pontua CO
  const neutro = analisarPistas("contato@empresa.io ou empresa.co");
  assert.deepEqual(neutro.tlds, []);
  assert.deepEqual(neutro.candidatos, []);
  const co = analisarPistas("Portal www.alcaldia.com.co");
  assert.equal(co.candidatos[0]?.pais, "CO");
  assert.deepEqual(co.tlds, ["co"]);
});

test("pistas: telefones internacionais e ambiguidade de +1/+7", () => {
  const br = analisarPistas("Telefone: +55 11 99999-0000");
  assert.equal(br.candidatos[0]?.pais, "BR");
  assert.deepEqual(br.telefones, ["+55"]);

  const de = analisarPistas("Tel. +49 30 123456");
  assert.equal(de.candidatos[0]?.pais, "DE");

  const us = analisarPistas("Call +1 555 0100");
  assert.equal(us.candidatos[0]?.pais, "US");
  assert.equal(us.candidatos.some((c) => c.pais === "CA"), true);
  assert.equal((us.candidatos[0]?.peso ?? 0) > (us.candidatos[1]?.peso ?? 0), true);

  // 00 como prefixo internacional
  const fr = analisarPistas("Tél 0033 1 23 45 67 89");
  assert.equal(fr.candidatos[0]?.pais, "FR");
});

test("pistas: moedas e placas (Mercosul BR, antiga BR, FR, IT, GB)", () => {
  const br = analisarPistas("Total: R$ 25,00");
  assert.equal(br.candidatos[0]?.pais, "BR");
  assert.equal(br.evidencias.some((e) => e.tipo === "moeda"), true);

  const cz = analisarPistas("Cena 120 Kč");
  assert.equal(cz.candidatos[0]?.pais, "CZ");

  const placaBr = analisarPistas("Carro ABC1D23 na rua");
  assert.deepEqual(placaBr.placas, ["ABC1D23"]);
  assert.equal(placaBr.candidatos[0]?.pais, "BR");

  const placaAntiga = analisarPistas("Onibus ABC1234");
  assert.deepEqual(placaAntiga.placas, ["ABC1234"]);

  const placaFr = analisarPistas("Voiture AB-123-CD");
  assert.deepEqual(placaFr.placas, ["AB-123-CD"]);
  assert.equal(placaFr.candidatos[0]?.pais, "FR");

  const placaIt = analisarPistas("Auto AB 123 CD");
  assert.deepEqual(placaIt.placas, ["AB 123 CD"]);
  assert.equal(placaIt.candidatos[0]?.pais, "IT");

  const placaGb = analisarPistas("Lorry AB12 CDE");
  assert.deepEqual(placaGb.placas, ["AB12 CDE"]);
  assert.equal(placaGb.candidatos[0]?.pais, "GB");
});

test("pistas: escritas nao latinas (cirilico, japones, coreano, grego, arabe)", () => {
  const ru = analisarPistas("Москва улица Ленина");
  assert.equal(ru.candidatos[0]?.pais, "RU");
  assert.equal(ru.evidencias.some((e) => e.tipo === "script" && e.motivo.includes("cirilico")), true);

  const jp = analisarPistas("東京都渋谷区");
  assert.equal(jp.candidatos[0]?.pais, "JP");

  const kr = analisarPistas("서울특별시");
  assert.equal(kr.candidatos[0]?.pais, "KR");

  const gr = analisarPistas("Αθήνα");
  assert.equal(gr.candidatos[0]?.pais, "GR");

  const arabe = analisarPistas("شارع الملك فهد");
  assert.equal(arabe.evidencias.some((e) => e.tipo === "script" && e.motivo.includes("arabe")), true);
  assert.equal(arabe.candidatos.some((c) => ["SA", "AE", "EG", "JO"].includes(c.pais)), true);
});

test("pistas: nomes de paises/cidades somam com idioma e evidencias", () => {
  const r = analisarPistas("Brasil — Rio de Janeiro, Avenida Brasil");
  assert.equal(r.candidatos[0]?.pais, "BR");
  const tipos = new Set(r.evidencias.map((e) => e.tipo));
  assert.equal(tipos.has("nome"), true);
  assert.equal(r.candidatos[0]?.motivos.length >= 1, true);
  const pesos = r.candidatos.map((c) => c.peso);
  assert.deepEqual(pesos, [...pesos].sort((a, b) => b - a));
  const confs = r.candidatos.map((c) => c.confianca);
  assert.equal(confs.every((c) => c > 0 && c <= 0.95), true);
});

test("pistas: texto e limitado, controles/bidi/PUA removidos e nunca vaza lixo", () => {
  const sujo = `Rua\u0000 das\u200b Flores\u202e ${"x".repeat(PISTAS_TEXTO_MAX + 500)}`;
  const r = analisarPistas(sujo);
  assert.equal(r.texto.length <= PISTAS_TEXTO_MAX, true);
  assert.equal(/[\u0000\u200b\u202e]/.test(r.texto), false);
  assert.equal(r.texto.includes("Rua das Flores"), true);
  const pua = analisarPistas("ABC\uE000\uF8FFDEF");
  assert.equal(/[\uE000-\uF8FF]/.test(pua.texto), false);
});

test("pistas: sanitizarResultadoPistas aceita so objeto com texto e recalcula", () => {
  assert.equal(sanitizarResultadoPistas(null), null);
  assert.equal(sanitizarResultadoPistas("x"), null);
  assert.equal(sanitizarResultadoPistas([]), null);
  assert.equal(sanitizarResultadoPistas({}), null);
  assert.equal(sanitizarResultadoPistas({ texto: 123 }), null);
  const r = sanitizarResultadoPistas({ texto: "Rua das Flores, São Paulo", lat: 0, lng: 0, candidatos: [{ pais: "XX" }] });
  assert.notEqual(r, null);
  assert.equal(r?.candidatos[0]?.pais, "BR");
  assert.equal(r?.lat, -14.235);
});

test("pistas nucleo: estado inicia sem pistas/IA, reduzirPano limpa e clonar isola", () => {
  const estado0 = criarEstado(new Date("2026-12-24T12:00:00Z"));
  assert.equal(estado0.pistas, null);
  assert.equal(estado0.ia, null);
  const pano = sanitizarPano({ panoId: "ABCdef123456", rodada: 1, total: 5, modo: "move" });
  assert.notEqual(pano, null);
  const comPano = reduzirPano(estado0, pano!, true);
  const resultado = analisarPistas("Rua das Flores, Farmácia, São Paulo");
  const pistas: PistasAtuais = {
    ...resultado,
    fonte: "ocr",
    confianca_ocr: 91.25,
    duracao_ms: 120,
    ts: "2026-12-24T12:00:01.000Z",
  };
  const comPistas = reduzirPistas(comPano, pistas);
  assert.equal(comPistas.pistas?.candidatos[0]?.pais, "BR");
  assert.equal(comPistas.pistas?.fonte, "ocr");
  assert.equal(comPistas.pistas?.confianca_ocr, 91.25);
  const clone = clonarEstado(comPistas);
  clone.pistas!.candidatos[0]!.motivos.push("mutado");
  clone.pistas!.texto = "outro";
  assert.equal(comPistas.pistas?.texto, resultado.texto);
  assert.equal(comPistas.pistas?.candidatos[0]?.motivos.includes("mutado"), false);
  const ia: IaAtual = {
    ok: true,
    candidatos: [{ lat: 48.85, lng: 2.35, prob: 0.72, pais: "FR" }, { lat: 46.2, lng: 2.2, prob: 0.2, pais: "FR" }],
    erro: null,
    duracao_ms: 6400,
    modelo: "geoclip-large-patch14@q4",
    ts: "2026-12-24T12:00:02.000Z",
  };
  const comIa = reduzirIa(comPistas, ia);
  const cloneIa = clonarEstado(comIa);
  cloneIa.ia!.candidatos[0]!.lat = 0;
  assert.equal(comIa.ia?.candidatos[0]?.lat, 48.85);
  // Novo pano zera pistas/IA (nao vaza rodada anterior)
  const prox = reduzirPano(comIa, sanitizarPano({ panoId: "NOVO999999", rodada: 2 })!, true);
  assert.equal(prox.pistas, null);
  assert.equal(prox.ia, null);
});

test("pistas nucleo: HUD ganha sufixo OCR/IA sem alterar estado sem pistas", () => {
  const base = criarEstado(new Date("2026-12-24T12:00:00Z"));
  const pano = sanitizarPano({ panoId: "ABCdef123456", rodada: 1, total: 5 })!;
  const comPano = reduzirPano(base, pano, true);
  assert.equal(montarLinhasHud(comPano, CONFIG_PADRAO).linha2.includes("OCR"), false);
  const pistas: PistasAtuais = {
    ...analisarPistas("Rua das Flores, São Paulo"),
    fonte: "ocr",
    confianca_ocr: 90,
    duracao_ms: 100,
    ts: "2026-12-24T12:00:01.000Z",
  };
  const comPistas = reduzirPistas(comPano, pistas);
  const hud = montarLinhasHud(comPistas, CONFIG_PADRAO);
  assert.equal(/OCR BR \d+%/.test(hud.linha2), true);
  const ia: IaAtual = {
    ok: true,
    candidatos: [{ lat: 48.8, lng: 2.3, prob: 0.67, pais: "FR" }],
    erro: null,
    duracao_ms: 5000,
    modelo: "geoclip",
    ts: "2026-12-24T12:00:02.000Z",
  };
  const hudIa = montarLinhasHud(reduzirIa(comPistas, ia), CONFIG_PADRAO);
  assert.equal(hudIa.linha2.includes("IA 67%"), true);
  assert.equal(montarLinhasHud(reduzirIa(comPistas, ia), { ...CONFIG_PADRAO, cfg: { ...CONFIG_PADRAO.cfg, lang: "en" } }).linha2.includes("AI 67%"), true);
});

test("pistas nucleo: sanitizarIa valida coordenadas, probabilidades e erro", () => {
  assert.equal(sanitizarIa(null), null);
  assert.equal(sanitizarIa("x"), null);
  assert.equal(sanitizarIa({ ok: false }), null);
  assert.equal(sanitizarIa({ ok: false, erro: "" }), null);
  const ok = sanitizarIa({
    ok: true,
    candidatos: [
      { lat: 999, lng: 2, prob: 0.9 },
      { lat: 48.85, lng: 2.35, prob: 2 },
      { lat: 46.2, lng: 2.2, prob: 0.1 },
      { lat: 50, lng: 3, prob: 0 },
      "lixo",
      { lat: 51, lng: 4, prob: 0.5 },
      { lat: 52, lng: 5, prob: 0.4 },
      { lat: 53, lng: 6, prob: 0.3 },
    ],
    duracao_ms: 123.6,
    modelo: "  geoclip-x  ",
  });
  assert.equal(ok?.ok, true);
  assert.equal(ok?.candidatos.length, 5);
  assert.deepEqual(ok?.candidatos[0], { lat: 48.85, lng: 2.35, prob: 1, pais: null });
  assert.deepEqual(ok?.candidatos[1], { lat: 51, lng: 4, prob: 0.5, pais: null });
  assert.equal(ok?.duracao_ms, 124);
  assert.equal(ok?.modelo, "geoclip-x");
  const semCand = sanitizarIa({ ok: true, candidatos: [{ lat: 999, lng: 0, prob: 1 }] });
  assert.equal(semCand?.ok, false);
  assert.equal(semCand?.erro, "sem-candidatos");
  const falha = sanitizarIa({ ok: false, erro: "pacote-ausente", duracao_ms: 12 });
  assert.equal(falha?.ok, false);
  assert.equal(falha?.erro, "pacote-ausente");
  assert.equal(falha?.candidatos.length, 0);
  assert.equal(falha?.duracao_ms, 12);
});

test("pistas bundle: __GG_CORE__ aceita entregarPistas/entregarIa e ignora pano stale", () => {
  const bundle = path.resolve(process.cwd(), "dist", "core", "core.js");
  const codigo = readFileSync(bundle, "utf8");
  const sandbox: Record<string, unknown> = {};
  vm.runInNewContext(codigo, sandbox, { filename: "core.js" });
  const api = sandbox.__GG_CORE__ as {
    entregarPano(entrada: unknown): { pano?: { panoId?: string } | null };
    entregarPistas(entrada: unknown): {
      pistas: PistasAtuais | null;
    };
    entregarIa(entrada: unknown): { ia: IaAtual | null };
    estado(): { pistas: PistasAtuais | null; ia: IaAtual | null };
  };
  assert.equal(typeof api.entregarPistas, "function");
  assert.equal(typeof api.entregarIa, "function");
  api.entregarPano({ panoId: "PANO1234567" });
  const stale = api.entregarPistas({ panoId: "OUTRO999999", texto: "Rua das Flores, São Paulo" });
  assert.equal(stale.pistas, null);
  const entregue = api.entregarPistas({
    panoId: "PANO1234567",
    texto: "Rua das Flores, Farmácia, São Paulo",
    fonte: "ocr",
    confianca: 88.8,
    duracao_ms: 140,
  });
  assert.equal(entregue.pistas?.candidatos[0]?.pais, "BR");
  assert.equal(entregue.pistas?.fonte, "ocr");
  assert.equal(entregue.pistas?.confianca_ocr, 88.8);
  assert.equal(entregue.pistas?.duracao_ms, 140);
  const invalido = api.entregarPistas({ panoId: "PANO1234567", texto: 42 });
  assert.equal(invalido.pistas?.candidatos[0]?.pais, "BR");
  const ia = api.entregarIa({
    panoId: "PANO1234567",
    ok: true,
    candidatos: [{ lat: 48.85, lng: 2.35, prob: 0.61 }],
    duracao_ms: 3100,
    modelo: "geoclip",
  });
  assert.equal(ia.ia?.ok, true);
  assert.equal(ia.ia?.candidatos[0]?.prob, 0.61);
  const staleIa = api.entregarIa({ panoId: "OUTRO999999", ok: true, candidatos: [{ lat: 1, lng: 2, prob: 0.5 }] });
  assert.equal(staleIa.ia?.candidatos[0]?.lat, 48.85);
  api.entregarPano({ panoId: "NOVO0000001" });
  assert.equal(api.estado().pistas, null);
  assert.equal(api.estado().ia, null);
});
