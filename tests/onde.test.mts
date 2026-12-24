import assert from "node:assert/strict";
import type { ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  BuscadorOnde,
  CacheOnde,
  ONDE_CHROME_PADRAO,
  classificarBloqueioMaps,
  extrairLabelMaps,
  montarUrlMaps,
  selecionarLabelMaps,
} from "../src/host/node-cdp/onde.js";

test("montarUrlMaps: URL do Maps com mesmas coords no @, hl e validação", () => {
  assert.equal(
    montarUrlMaps(-22.9518683, -43.2104842),
    "https://www.google.com/maps/search/-22.9518683,-43.2104842/@-22.9518683,-43.2104842,17z?entry=ttu&hl=pt-BR",
  );
  assert.equal(
    montarUrlMaps(48.8584, 2.2945),
    "https://www.google.com/maps/search/48.8584,2.2945/@48.8584,2.2945,17z?entry=ttu&hl=pt-BR",
  );
  assert.ok(montarUrlMaps(51.1789, -1.8262, "en-US").endsWith("?entry=ttu&hl=en-US"));
  assert.ok(montarUrlMaps(0, 0, "pt BR").includes("hl=pt%20BR"));
  assert.equal(montarUrlMaps(-0, -0), montarUrlMaps(0, 0));
  assert.throws(() => montarUrlMaps(91, 0), RangeError);
  assert.throws(() => montarUrlMaps(-91, 0), RangeError);
  assert.throws(() => montarUrlMaps(0, 181), RangeError);
  assert.throws(() => montarUrlMaps(0, -181), RangeError);
  assert.throws(() => montarUrlMaps(Number.NaN, 0), RangeError);
  assert.throws(() => montarUrlMaps(0, Number.POSITIVE_INFINITY), RangeError);
  assert.throws(() => montarUrlMaps("1" as unknown as number, 0), RangeError);
});

test("extrairLabelMaps/selecionarLabelMaps: pega o Plus Code real e ignora os outros LCF4w", () => {
  // Textos reais da sonda (evidence/2026-12-17/onde-probe): os 3 div.LCF4w.
  const textos = ["2QXQ+7R2 Rio de Janeiro, RJ", "Adicionar um lugar…", "Adicione sua empresa"];
  assert.equal(selecionarLabelMaps(textos), "2QXQ+7R2 Rio de Janeiro, RJ");
  assert.equal(selecionarLabelMaps([textos[1], textos[2], textos[0]]), "2QXQ+7R2 Rio de Janeiro, RJ");
  assert.equal(selecionarLabelMaps(["V75V+9Q5 Paris, França", "Adicionar um lugar…"]), "V75V+9Q5 Paris, França");
  assert.equal(selecionarLabelMaps(["PX7V+4HH Nova Iorque, Nova York, EUA"]), "PX7V+4HH Nova Iorque, Nova York, EUA");
  assert.equal(selecionarLabelMaps(["55HF+HG3 Salisbury, Reino Unido"]), "55HF+HG3 Salisbury, Reino Unido");
  assert.equal(selecionarLabelMaps(["Adicionar um lugar…", "Adicione sua empresa", ""]), null);
  assert.equal(selecionarLabelMaps(["Av. 2QXQ+7R2 Rio de Janeiro, RJ"]), null, "Plus Code precisa iniciar o texto");
  assert.equal(selecionarLabelMaps(["2QXQ+7R2"]), "2QXQ+7R2");
  assert.equal(selecionarLabelMaps([]), null);
  assert.equal(selecionarLabelMaps(null as unknown as unknown[]), null);
  assert.equal(selecionarLabelMaps([43, null, { t: "x" }]), null);
  // Plus Code completo (8 chars antes do +): perfil novo no Maps mostra
  // "9G78<em>VH3Q+PF</em>" p/ localidade pequena (Letonia) em vez do curto.
  assert.equal(
    selecionarLabelMaps(["9G78VH3Q+PF", "Adicionar um lugar que está faltando", "Adicione sua empresa"]),
    "9G78VH3Q+PF",
  );
  assert.equal(selecionarLabelMaps(["9G78VH3Q+PF"]), "9G78VH3Q+PF");
  assert.equal(selecionarLabelMaps(["9g78vh3q+pf"]), "9g78vh3q+pf");
  assert.equal(selecionarLabelMaps(["9G78VH3Q+PFG Iida, Nagano"]), "9G78VH3Q+PFG Iida, Nagano");
  assert.equal(selecionarLabelMaps(["9G78VH3Q+PF extra"]), "9G78VH3Q+PF extra");
  assert.equal(selecionarLabelMaps(["9G78VH3Q+PFextra"]), null, "precisa espaço ou fim após o Plus Code");
  assert.equal(selecionarLabelMaps(["9G78VH3Q+"]), null);
  assert.equal(selecionarLabelMaps(["X9G78VH3Q+PF"]), null, "Plus Code precisa iniciar o texto");
  assert.equal(selecionarLabelMaps(["123456789+PF"]), null);

  assert.equal(extrairLabelMaps("  \uE88A 2QXQ+7R2   Rio\u0000 de Janeiro, RJ \n"), "2QXQ+7R2 Rio de Janeiro, RJ");
  assert.equal(extrairLabelMaps("\uE88A \u0000 \u001f"), null);
  assert.equal(extrairLabelMaps(""), null);
  assert.equal(extrairLabelMaps(42), null);
  assert.equal(extrairLabelMaps(null), null);
  const cortado = extrairLabelMaps("X".repeat(200));
  assert.ok(cortado !== null);
  assert.equal(cortado.length, 120);
  assert.equal(extrairLabelMaps(`${"Y".repeat(119)} resto`), "Y".repeat(119));
});

test("classificarBloqueioMaps: detecta /sorry/, consent e títulos de captcha", () => {
  assert.equal(classificarBloqueioMaps("https://www.google.com/sorry/index?continue=https://x", ""), true);
  assert.equal(classificarBloqueioMaps("https%3A%2F%2Fwww.google.com%2Fsorry%2Findex", ""), true);
  assert.equal(classificarBloqueioMaps("https://consent.google.com/m?continue=x", ""), true);
  assert.equal(classificarBloqueioMaps("https://www.google.com/maps/search/-22.9,-43.2", "Before you continue to Google"), true);
  assert.equal(classificarBloqueioMaps("https://www.google.com/maps/search/-22.9,-43.2", "Antes de continuar no Google"), true);
  assert.equal(classificarBloqueioMaps("https://www.google.com/maps/search/-22.9,-43.2", "Unusual traffic"), true);
  assert.equal(classificarBloqueioMaps("https://www.google.com/maps/search/-22.9,-43.2", "Tráfego incomum"), true);
  assert.equal(classificarBloqueioMaps("https://www.google.com/maps/search/-22.9,-43.2", "Google Maps captcha"), true);
  assert.equal(
    classificarBloqueioMaps(
      "https://www.google.com/maps/search/-22.9518683,-43.2104842/@-22.9518683,-43.2104842,17z?entry=ttu&hl=pt-BR",
      "2QXQ+7R2 Rio de Janeiro, RJ - Pesquisa Google",
    ),
    false,
  );
  assert.equal(classificarBloqueioMaps("", ""), false);
  assert.equal(classificarBloqueioMaps(null, null), false);
});

test("CacheOnde: TTL 24 h, expiração no limite, LRU e limpar", () => {
  let agora = 10_000;
  const cache = new CacheOnde(1000, 2, () => agora);
  assert.equal(cache.get("a", agora), null);
  cache.set("a", "2QXQ+7R2 Rio de Janeiro, RJ", agora);
  assert.equal(cache.get("a", agora), "2QXQ+7R2 Rio de Janeiro, RJ");
  assert.equal(cache.get("a", agora + 999), "2QXQ+7R2 Rio de Janeiro, RJ");
  assert.equal(cache.get("a", agora + 1000), null, "expira em >= ttl");
  cache.set("a", "A", 1000);
  cache.set("b", "B", 1000);
  cache.set("c", "C", 1000);
  assert.equal(cache.tamanho, 2);
  assert.equal(cache.get("a", 1000), null, "mais antigo saiu");
  assert.equal(cache.get("b", 1000), "B");
  assert.equal(cache.get("c", 1000), "C");
  cache.set("b", "B2", 1000);
  cache.set("d", "D", 1000);
  assert.equal(cache.get("b", 1000), "B2", "set renova posição");
  assert.equal(cache.get("c", 1000), null);
  cache.limpar();
  assert.equal(cache.tamanho, 0);
});

function fakeChild(): ChildProcess {
  return {
    pid: 2_147_483_646,
    once() {},
    removeAllListeners() {},
    kill() {},
  } as unknown as ChildProcess;
}

test("BuscadorOnde: sem Chrome fica indisponível e devolve CHROME sem lançar nada", async () => {
  let lancou = 0;
  const buscador = new BuscadorOnde({
    existeChrome: () => false,
    spawnChrome: () => {
      lancou++;
      return fakeChild();
    },
  });
  assert.equal(buscador.disponivel, false);
  assert.equal(buscador.motivoDesligado, "CHROME");
  const r = await buscador.consultar("pano123456789012345678", -22.95, -43.21);
  assert.deepEqual(r, { ok: false, motivo: "CHROME", latencia_ms: 0, cache: "miss" });
  assert.equal(lancou, 0);
  await buscador.fechar();
  assert.equal(buscador.disponivel, false);
  assert.ok(ONDE_CHROME_PADRAO.toLowerCase().includes("chrome.exe"));
});

test("BuscadorOnde: inválidos, cache hit sem Chrome e fechar idempotente", async () => {
  const perfil = join(tmpdir(), `gg-onde-test-${process.pid}-cache`);
  const relogio = { t: 50_000 };
  let lancou = 0;
  const buscador = new BuscadorOnde({
    perfilDir: perfil,
    existeChrome: () => true,
    agora: () => relogio.t,
    spawnChrome: () => {
      lancou++;
      return fakeChild();
    },
  });
  assert.deepEqual(await buscador.consultar("", 0, 0), { ok: false, motivo: "INVALIDO", latencia_ms: 0, cache: "miss" });
  assert.deepEqual(await buscador.consultar("pano123456789012345678", 91, 0), {
    ok: false,
    motivo: "INVALIDO",
    latencia_ms: 0,
    cache: "miss",
  });
  assert.deepEqual(await buscador.consultar("pano123456789012345678", 0, -181), {
    ok: false,
    motivo: "INVALIDO",
    latencia_ms: 0,
    cache: "miss",
  });
  buscador.cache.set("panoCache1234567890123", "2QXQ+7R2 Rio de Janeiro, RJ", relogio.t);
  const hit = await buscador.consultar("panoCache1234567890123", -22.95, -43.21);
  assert.equal(hit.ok, true);
  if (hit.ok) {
    assert.equal(hit.texto, "2QXQ+7R2 Rio de Janeiro, RJ");
    assert.equal(hit.cache, "hit");
    assert.equal(hit.latencia_ms, 0);
  }
  assert.equal(lancou, 0, "cache hit não lança Chrome");
  await buscador.fechar();
  await buscador.fechar();
  assert.equal(buscador.disponivel, false);
  assert.equal(existsSync(perfil), false, "perfil temporário removido no fechar");
  const depois = await buscador.consultar("panoNovo1234567890123", -22.95, -43.21);
  assert.equal(depois.ok, false);
  if (!depois.ok) assert.equal(depois.motivo, "DESLIGADO");
});

test("BuscadorOnde: 2 timeouts seguidos desligam o onde até reiniciar (circuit breaker)", async () => {
  const perfil = join(tmpdir(), `gg-onde-test-${process.pid}-breaker`);
  const relogio = { t: 1_000_000 };
  const eventos: Array<{ evento: string; dados: Record<string, unknown> }> = [];
  let lancou = 0;
  const buscador = new BuscadorOnde({
    perfilDir: perfil,
    existeChrome: () => true,
    timeoutMs: 500,
    agora: () => relogio.t,
    sleep: async (ms) => {
      relogio.t += ms;
    },
    fetchImpl: (() => Promise.reject(new Error("CDP off"))) as unknown as typeof fetch,
    spawnChrome: () => {
      lancou++;
      return fakeChild();
    },
    matarArvore: () => {},
    log: (evento, dados) => eventos.push({ evento, dados }),
  });
  assert.equal(buscador.disponivel, true);
  const r1 = await buscador.consultar("panoA1234567890123456", -22.95, -43.21);
  assert.equal(r1.ok, false);
  if (!r1.ok) assert.equal(r1.motivo, "TIMEOUT");
  assert.equal(lancou, 1);
  assert.equal(buscador.disponivel, true, "1 falha ainda não desliga");
  const falha1 = eventos.find((e) => e.evento === "onde-falha");
  assert.ok(falha1);
  assert.equal(falha1.dados.falhas, 1);
  assert.equal(falha1.dados.motivo, "TIMEOUT");

  const r2 = await buscador.consultar("panoB1234567890123456", -22.95, -43.21);
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.motivo, "TIMEOUT");
  assert.equal(lancou, 2);
  assert.equal(buscador.disponivel, false, "2ª falha seguida desliga");
  assert.equal(buscador.motivoDesligado, "TIMEOUT");
  const falhas = eventos.filter((e) => e.evento === "onde-falha");
  assert.equal(falhas.length, 2);
  assert.equal(falhas[1]?.dados.falhas, 2);
  assert.ok(eventos.some((e) => e.evento === "onde-desligado" && e.dados.motivo === "TIMEOUT"));
  assert.ok(eventos.some((e) => e.evento === "onde-erro"));

  const r3 = await buscador.consultar("panoC1234567890123456", -22.95, -43.21);
  assert.equal(r3.ok, false);
  assert.equal(lancou, 2, "desligado não lança de novo");
  await buscador.fechar();
  assert.equal(existsSync(perfil), false);
});
