import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizePanoId } from "../src/resolver/pano.js";

const CANONICOS = [
  "8gzc_5BP-ACBDvCSGoGFkw",
  "YEKVDHlvSTAGY1VFL4SolQ",
  "1B5eQeo_WrfGr4lLaZpoug",
  "myc6ix0aHYUxNnSZ-JaUlg",
];

test("aceita panoId canônico (22 chars base64url)", () => {
  for (const panoId of CANONICOS) {
    assert.equal(normalizePanoId(panoId), panoId);
  }
});

test("decodifica hex-ASCII medido no estado para o canônico", () => {
  assert.equal(
    normalizePanoId("38677A635F3542502D41434244764353476F47466B77"),
    "8gzc_5BP-ACBDvCSGoGFkw",
  );
  assert.equal(
    normalizePanoId("38677a635f3542502d41434244764353476f47466b77"),
    "8gzc_5BP-ACBDvCSGoGFkw",
  );
  assert.equal(
    normalizePanoId("6D79633669783061485955784E6E535A2D4A61556C67"),
    "myc6ix0aHYUxNnSZ-JaUlg",
  );
});

test("rejeita vazio, espaços e URL", () => {
  assert.equal(normalizePanoId(""), null);
  assert.equal(normalizePanoId(" 8gzc_5BP-ACBDvCSGoGFkw"), null);
  assert.equal(normalizePanoId("8gzc_5BP-ACBDvCSGoGFkw "), null);
  assert.equal(normalizePanoId("8gzc 5BP-ACBDvCSGoGFkw"), null);
  assert.equal(normalizePanoId("https://www.google.com/maps/@0,0,3a"), null);
  assert.equal(normalizePanoId("http://example.com/8gzc_5BP-ACBDvCSGoGFkw"), null);
});

test("rejeita charset e tamanho fora da faixa canônica", () => {
  assert.equal(normalizePanoId("8gzc_5BP-ACBDvCSGoGFk!"), null);
  assert.equal(normalizePanoId("8gzc+5BP/ACBDvCSGoGFkw"), null);
  assert.equal(normalizePanoId("8gzc_5BP-ACBDvCSGoGFk"), null);
  assert.equal(normalizePanoId("8gzc_5BP-ACBDvCSGoGFkwX"), null);
  // 32 hex é o exemplo ilustrativo do PLAN §4.3, não um panoId observado.
  assert.equal(normalizePanoId("4f9c1d2e9b0a7c3e5a1d90ff2c0a71b"), null);
});

test("rejeita hex inválido ou que não decodifica para canônico", () => {
  assert.equal(normalizePanoId("38677A635F3542502D41434244764353476F47466B7"), null);
  assert.equal(normalizePanoId("ZZ".repeat(22)), null);
  assert.equal(normalizePanoId("00".repeat(22)), null);
  // Hex-44 de "!gzc_5BP-ACBDvCSGoGFkw" (byte "!" fora do alfabeto canônico).
  const hexForaDoAlfabeto = "21677a635f3542502d41434244764353476f47466b77";
  assert.equal(hexForaDoAlfabeto.length, 44);
  assert.equal(normalizePanoId(hexForaDoAlfabeto), null);
  // Bytes >= 0x80 (Latin-1 no decode browser-safe) também são rejeitados.
  assert.equal(normalizePanoId("c3a9".repeat(11)), null);
});
