import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { CacheResolver, MemoryStorage, TTL_PADRAO_HORAS } from "../src/resolver/cache.js";
import { FileStorage } from "../src/resolver/cache-file.js";
import type { Fonte } from "../src/resolver/contract.js";

const PANO = "8gzc_5BP-ACBDvCSGoGFkw";
const T0 = new Date("2026-12-16T12:00:00.000Z");
const DADOS = {
  lat: -2.450901652750299,
  lng: 29.091013290829228,
  status: "OK" as const,
};

test("miss em cache vazio", () => {
  const cache = new CacheResolver(new MemoryStorage());
  assert.deepEqual(cache.get(PANO, T0), { estado: "miss" });
});

test("hit após set, preservando coordenadas e metadados", () => {
  const cache = new CacheResolver(new MemoryStorage());
  const entrada = cache.set(PANO, { ...DADOS, fonte: "keyless-rpc", pais: "RW" }, T0);

  assert.equal(entrada.ts, T0.toISOString());
  const consulta = cache.get(PANO, new Date(T0.getTime() + 60_000));
  assert.equal(consulta.estado, "hit");
  assert.equal(consulta.entrada?.lat, DADOS.lat);
  assert.equal(consulta.entrada?.lng, DADOS.lng);
  assert.equal(consulta.entrada?.pais, "RW");
  assert.equal(consulta.entrada?.fonte, "keyless-rpc");
  assert.equal(consulta.entrada?.status, "OK");
});

test("aceita as duas fontes do contrato keyless", () => {
  const fontes: Fonte[] = ["keyless-rpc", "manual"];
  for (const fonte of fontes) {
    const cache = new CacheResolver(new MemoryStorage());
    cache.set(PANO, { ...DADOS, fonte }, T0);
    const consulta = cache.get(PANO, T0);
    assert.equal(consulta.estado, "hit");
    assert.equal(consulta.entrada?.fonte, fonte);
  }
});

test("expira após o TTL default de 24 h", () => {
  const cache = new CacheResolver(new MemoryStorage());
  assert.equal(TTL_PADRAO_HORAS, 24);
  const entrada = cache.set(PANO, { ...DADOS, fonte: "keyless-rpc" }, T0);
  assert.equal(Date.parse(entrada.expira_em) - Date.parse(entrada.ts), 24 * 3_600_000);

  assert.equal(cache.get(PANO, new Date(T0.getTime() + 23 * 3_600_000)).estado, "hit");
  assert.equal(cache.get(PANO, new Date(T0.getTime() + 25 * 3_600_000)).estado, "expirado");
});

test("expiração por TTL customizado (1 h)", () => {
  const cache = new CacheResolver(new MemoryStorage(), { ttlHoras: 1 });
  cache.set(PANO, { ...DADOS, fonte: "keyless-rpc" }, T0);
  assert.equal(cache.get(PANO, new Date(T0.getTime() + 59 * 60_000)).estado, "hit");
  const expirada = cache.get(PANO, new Date(T0.getTime() + 61 * 60_000));
  assert.equal(expirada.estado, "expirado");
  assert.equal(expirada.entrada?.lng, DADOS.lng);
});

test("entrada com JSON inválido vira corrompida sem crash", () => {
  const storage = new MemoryStorage();
  storage.gravar(PANO, "{not-json");
  const cache = new CacheResolver(storage);
  assert.deepEqual(cache.get(PANO, T0), { estado: "corrompida" });
});

test("entrada com shape inválido vira corrompida", () => {
  const storage = new MemoryStorage();
  storage.gravar(
    PANO,
    JSON.stringify({
      lat: "0",
      lng: 0,
      fonte: "keyless-rpc",
      status: "OK",
      ts: T0.toISOString(),
      expira_em: new Date(T0.getTime() + 3_600_000).toISOString(),
    }),
  );
  assert.equal(new CacheResolver(storage).get(PANO, T0).estado, "corrompida");
});

test("fonte desconhecida no storage vira corrompida", () => {
  const storage = new MemoryStorage();
  storage.gravar(
    PANO,
    JSON.stringify({
      ...DADOS,
      fonte: "rota-x",
      ts: T0.toISOString(),
      expira_em: new Date(T0.getTime() + 3_600_000).toISOString(),
    }),
  );
  assert.equal(new CacheResolver(storage).get(PANO, T0).estado, "corrompida");
});

test("status fora de OK no storage vira corrompido", () => {
  const storage = new MemoryStorage();
  storage.gravar(
    PANO,
    JSON.stringify({
      ...DADOS,
      status: "ZERO_RESULTS",
      fonte: "keyless-rpc",
      ts: T0.toISOString(),
      expira_em: new Date(T0.getTime() + 3_600_000).toISOString(),
    }),
  );
  assert.equal(new CacheResolver(storage).get(PANO, T0).estado, "corrompida");
});

test("FileStorage persiste entre instâncias", () => {
  const dir = mkdtempSync(join(tmpdir(), "geoguess-cache-"));
  try {
    const primeira = new CacheResolver(new FileStorage(dir));
    primeira.set(PANO, { ...DADOS, fonte: "keyless-rpc" }, T0);

    const segunda = new CacheResolver(new FileStorage(dir));
    const consulta = segunda.get(PANO, new Date(T0.getTime() + 1_000));
    assert.equal(consulta.estado, "hit");
    assert.equal(consulta.entrada?.lat, DADOS.lat);
    assert.equal(consulta.entrada?.lng, DADOS.lng);
    assert.equal(consulta.entrada?.fonte, "keyless-rpc");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("arquivo corrompido vira corrompida", () => {
  const dir = mkdtempSync(join(tmpdir(), "geoguess-cache-"));
  try {
    writeFileSync(join(dir, `${PANO}.json`), "{oops", "utf8");
    const cache = new CacheResolver(new FileStorage(dir));
    assert.equal(cache.get(PANO, T0).estado, "corrompida");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("set/get com país: grava ISO alpha-2 e persiste no JSON", () => {
  const storage = new MemoryStorage();
  const cache = new CacheResolver(storage);
  const entrada = cache.set(PANO, { ...DADOS, fonte: "keyless-rpc", pais: "FR" }, T0);
  assert.equal(entrada.pais, "FR");
  const consulta = cache.get(PANO, T0);
  assert.equal(consulta.estado, "hit");
  assert.equal(consulta.entrada?.pais, "FR");
  assert.equal(JSON.parse(storage.ler(PANO) ?? "{}").pais, "FR");
});

test("set sem país grava pais null", () => {
  const storage = new MemoryStorage();
  const cache = new CacheResolver(storage);
  const entrada = cache.set(PANO, { ...DADOS, fonte: "keyless-rpc" }, T0);
  assert.equal(entrada.pais, null);
  assert.equal(JSON.parse(storage.ler(PANO) ?? "{}").pais, null);
});

test("entrada legada (JSON sem pais) continua hit com pais null", () => {
  const storage = new MemoryStorage();
  storage.gravar(
    PANO,
    JSON.stringify({
      lat: DADOS.lat,
      lng: DADOS.lng,
      fonte: "keyless-rpc",
      status: "OK",
      ts: T0.toISOString(),
      expira_em: new Date(T0.getTime() + 3_600_000).toISOString(),
    }),
  );
  const consulta = new CacheResolver(storage).get(PANO, T0);
  assert.equal(consulta.estado, "hit");
  assert.equal(consulta.entrada?.pais, null);
  assert.equal(consulta.entrada?.lat, DADOS.lat);
});

test("pais inválido no storage ou no set vira null sem corromper", () => {
  const invalidos: unknown[] = ["br", "BRA", "", "R1", 42, null, true];
  for (const pais of invalidos) {
    const storage = new MemoryStorage();
    storage.gravar(
      PANO,
      JSON.stringify({
        ...DADOS,
        pais,
        fonte: "keyless-rpc",
        ts: T0.toISOString(),
        expira_em: new Date(T0.getTime() + 3_600_000).toISOString(),
      }),
    );
    const consulta = new CacheResolver(storage).get(PANO, T0);
    assert.equal(consulta.estado, "hit", `storage pais=${String(pais)}`);
    assert.equal(consulta.entrada?.pais, null, `storage pais=${String(pais)}`);
  }

  for (const pais of invalidos) {
    const cache = new CacheResolver(new MemoryStorage());
    const entrada = cache.set(
      PANO,
      { ...DADOS, fonte: "keyless-rpc", pais: pais as string | null },
      T0,
    );
    assert.equal(entrada.pais, null, `set pais=${String(pais)}`);
  }

  const valido = new CacheResolver(new MemoryStorage());
  assert.equal(valido.set(PANO, { ...DADOS, fonte: "keyless-rpc", pais: "RW" }, T0).pais, "RW");
});
