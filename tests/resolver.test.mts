import assert from "node:assert/strict";
import { test } from "node:test";
import { CacheResolver, MemoryStorage } from "../src/resolver/cache.js";
import type { RequisicaoResolve } from "../src/resolver/contract.js";
import { URL_ROTA_B } from "../src/resolver/metadata-client.js";
import { RateLimiter, type Relogio } from "../src/resolver/ratelimit.js";
import { Resolver, confiancaPorFonte } from "../src/resolver/resolver.js";

const PANO = "8gzc_5BP-ACBDvCSGoGFkw";
/** Hex-ASCII do pano acima (44 chars), forma observada em duel.state.rounds[]. */
const PANO_HEX = "38677A635F3542502D41434244764353476F47466B77";
const T0 = new Date("2026-12-16T12:00:00.000Z");
const LAT = -2.450901652750299;
const LNG = 29.091013290829228;

interface Chamada {
  url: string;
  init: RequestInit | undefined;
}

function fetchFake(
  responder: (url: string, init?: RequestInit) => Response | Promise<Response>,
  chamadas: Chamada[] = [],
): typeof fetch {
  const fake = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    chamadas.push({ url, init });
    return responder(url, init);
  };
  return fake as unknown as typeof fetch;
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function ehRotaB(url: string): boolean {
  return url.includes("MapsJsInternalService/GetMetadata");
}

/** Shape medido em 8gzc_5BP-ACBDvCSGoGFkw (5 itens, país "RW" no índice 4). */
const DADOS_ROTA_B = [
  [null, null, LAT, LNG],
  [1952.0911, null, 1944.7397],
  [178.21779, 88.86571, 1.143964],
  null,
  "RW",
];

/** Monta payload com `$[1][0][5][0][1]` = `dados`. */
function payloadRotaB(panoId: string, dados: unknown[]): unknown[] {
  const bloco = [[1], dados, null, [[[2, panoId], null, [dados[0]]]]];
  return [[0], [[[1], [2, panoId], null, null, null, [bloco]]]];
}

function respostaRotaBOk(panoId = PANO, dados: unknown[] = DADOS_ROTA_B): Response {
  return new Response(")]}'\n" + JSON.stringify(payloadRotaB(panoId, dados)), {
    status: 200,
    headers: { "content-type": "application/json+protobuf" },
  });
}

function conferirLatencia(valor: number): void {
  assert.ok(Number.isInteger(valor), `latencia_ms deve ser inteiro: ${valor}`);
  assert.ok(valor >= 0, `latencia_ms deve ser >= 0: ${valor}`);
}

test("miss keyless OK: RespostaOk completa, keyless-rpc, confianca 0.9, POST na rota B", async () => {
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
    relogio: () => new Date(T0.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 7 });
  assert.equal(r.ok, true);
  if (!r.ok) return;

  const { latencia_ms, ...resto } = r;
  conferirLatencia(latencia_ms);
  assert.deepEqual(resto, {
    v: 1,
    reqId: 7,
    ok: true,
    panoId: PANO,
    lat: LAT,
    lng: LNG,
    pais: "RW",
    fonte: "keyless-rpc",
    cache: "miss",
    confianca: 0.9,
    status: "OK",
    ts: T0.toISOString(),
  });

  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0]?.url, URL_ROTA_B);
  assert.ok(ehRotaB(chamadas[0]?.url ?? ""));
  assert.equal(chamadas[0]?.init?.method, "POST");
  assert.ok(String(chamadas[0]?.init?.body).includes(`[[[2,"${PANO}"]]]`));
});

test("2ª chamada igual: cache hit com confianca 0.9 e fetch só 1× no total", async () => {
  const chamadas: Chamada[] = [];
  let agoraMs = T0.getTime();
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
    relogio: () => new Date(agoraMs),
  });
  const req: RequisicaoResolve = { v: 1, tipo: "resolve", panoId: PANO, reqId: 8 };

  const primeira = await resolver.resolver(req);
  assert.equal(primeira.ok, true);

  agoraMs = T0.getTime() + 60_000;
  const segunda = await resolver.resolver(req);
  assert.equal(segunda.ok, true);
  if (!segunda.ok) return;

  const { latencia_ms, ...resto } = segunda;
  conferirLatencia(latencia_ms);
  assert.deepEqual(resto, {
    v: 1,
    reqId: 8,
    ok: true,
    panoId: PANO,
    lat: LAT,
    lng: LNG,
    pais: "RW",
    fonte: "keyless-rpc",
    cache: "hit",
    confianca: 0.9,
    status: "OK",
    ts: T0.toISOString(),
  });
  assert.equal(chamadas.length, 1);
});

test("panoId inválido (vazio, URL, tamanho/charset errado) → BAD_PANOID sem fetch", async () => {
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => {
      throw new Error("fetch não deveria ser chamado com panoId inválido");
    }, chamadas),
    relogio: () => new Date(T0.getTime()),
  });

  const invalidos = [
    "",
    "   ",
    "https://www.google.com/maps/@-2.4509,29.0910,3a,75y,90h,90t/data=!3m4!1e1",
    "8gzc_5BP-ACBDvCSGoGFk", // 21 chars
    "8gzc_5BP-ACBDvCSGoGFkw!", // charset inválido
    "0".repeat(44), // hex que não decodifica para canônico
    "38677a635f3542502d41434244764353476f47466b", // hex 42 chars
  ];

  for (const [i, panoId] of invalidos.entries()) {
    const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId, reqId: i + 1 });
    assert.equal(r.ok, false, `esperava erro para ${JSON.stringify(panoId)}`);
    if (r.ok) continue;
    const { latencia_ms, ...resto } = r;
    conferirLatencia(latencia_ms);
    assert.deepEqual(resto, { v: 1, reqId: i + 1, ok: false, erro: "BAD_PANOID" });
  }
  assert.equal(chamadas.length, 0);
});

test("v/tipo fora do contrato → BAD_PANOID sem fetch", async () => {
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
  });

  const reqs: unknown[] = [
    { v: 2, tipo: "resolve", panoId: PANO, reqId: 91 },
    { v: 1, tipo: "outro", panoId: PANO, reqId: 92 },
    null,
  ];
  for (const req of reqs) {
    const r = await resolver.resolver(req as RequisicaoResolve);
    assert.equal(r.ok, false);
    if (r.ok) continue;
    assert.equal(r.erro, "BAD_PANOID");
    if (req !== null) assert.equal(r.reqId, (req as { reqId: number }).reqId);
  }
  assert.equal(chamadas.length, 0);
});

test("hex 44 do estado normaliza para canônico, resolve e grava no canônico", async () => {
  assert.equal(PANO_HEX.length, 44);
  assert.equal(Buffer.from(PANO, "utf8").toString("hex").toUpperCase(), PANO_HEX);

  const chamadas: Chamada[] = [];
  const cache = new CacheResolver(new MemoryStorage());
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
    relogio: () => new Date(T0.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO_HEX, reqId: 4 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.panoId, PANO);
  assert.equal(r.cache, "miss");
  assert.equal(r.lat, LAT);
  assert.equal(r.lng, LNG);
  assert.equal(chamadas.length, 1);
  assert.ok(
    String(chamadas[0]?.init?.body).includes(`[[[2,"${PANO}"]]]`),
    "rede usa o panoId canônico",
  );
  assert.equal(cache.get(PANO, T0).estado, "hit", "gravado sob a chave canônica");

  // O mesmo pano em forma canônica agora é hit, sem rede.
  const r2 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 5 });
  assert.equal(r2.ok, true);
  if (r2.ok) {
    assert.equal(r2.cache, "hit");
    assert.equal(r2.panoId, PANO);
  }
  assert.equal(chamadas.length, 1);

  // Hex minúsculo também é aceito.
  const r3 = await resolver.resolver({
    v: 1,
    tipo: "resolve",
    panoId: PANO_HEX.toLowerCase(),
    reqId: 6,
  });
  assert.equal(r3.ok, true);
  if (r3.ok) assert.equal(r3.panoId, PANO);
  assert.equal(chamadas.length, 1);
});

test("cache expirado + rede falhando: fallback offline devolve entrada com confianca ×0.5", async () => {
  const cache = new CacheResolver(new MemoryStorage());
  cache.set(PANO, { lat: LAT, lng: LNG, pais: "RW", fonte: "keyless-rpc", status: "OK" }, T0);
  const agoraExpirado = new Date(T0.getTime() + 25 * 3_600_000);

  assert.equal(cache.get(PANO, agoraExpirado).estado, "expirado");

  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => {
      throw new Error("offline");
    }, chamadas),
    relogio: () => new Date(agoraExpirado.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 15 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const { latencia_ms, ...resto } = r;
  conferirLatencia(latencia_ms);
  assert.deepEqual(resto, {
    v: 1,
    reqId: 15,
    ok: true,
    panoId: PANO,
    lat: LAT,
    lng: LNG,
    pais: "RW",
    fonte: "keyless-rpc",
    cache: "hit",
    confianca: confiancaPorFonte("keyless-rpc") * 0.5,
    status: "OK",
    ts: T0.toISOString(),
  });
  assert.equal(r.confianca, 0.45);
  assert.equal(chamadas.length, 4, "3 tentativas na rota B + 1 fallback na rota C");
});

test("cache expirado + falha com fallbackExpirado:false → erro TIMEOUT", async () => {
  const cache = new CacheResolver(new MemoryStorage());
  cache.set(PANO, { lat: LAT, lng: LNG, fonte: "keyless-rpc", status: "OK" }, T0);
  const agoraExpirado = new Date(T0.getTime() + 25 * 3_600_000);

  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache,
    fallbackExpirado: false,
    fetchImpl: fetchFake(() => {
      throw new Error("offline");
    }, chamadas),
    relogio: () => new Date(agoraExpirado.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 16 });
  assert.equal(r.ok, false);
  if (r.ok) return;
  const { latencia_ms, ...resto } = r;
  conferirLatencia(latencia_ms);
  assert.deepEqual(resto, { v: 1, reqId: 16, ok: false, erro: "TIMEOUT" });
  assert.equal(chamadas.length, 4, "3 na rota B + 1 fallback na rota C");
});

test("cache expirado + 500: fallback devolve entrada expirada com confianca 0.45", async () => {
  const cache = new CacheResolver(new MemoryStorage());
  cache.set(PANO, { lat: LAT, lng: LNG, fonte: "manual", status: "OK" }, T0);
  const agoraExpirado = new Date(T0.getTime() + 25 * 3_600_000);

  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => new Response("", { status: 500 })),
    relogio: () => new Date(agoraExpirado.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 17 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.cache, "hit");
  assert.equal(r.fonte, "manual");
  assert.equal(r.confianca, 0.25);
  assert.equal(r.ts, T0.toISOString());
});

test("cache corrompida: refaz a rede (miss) e não usa fallback", async () => {
  const storage = new MemoryStorage();
  storage.gravar(PANO, "{corrompido");
  const cache = new CacheResolver(storage);
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
    relogio: () => new Date(T0.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 18 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.cache, "miss");
  assert.equal(r.fonte, "keyless-rpc");
  assert.equal(chamadas.length, 1);
  assert.equal(cache.get(PANO, T0).estado, "hit");

  // Se a rede falha, corrompida não vira fallback: devolve o erro.
  const storage2 = new MemoryStorage();
  storage2.gravar(PANO, "{corrompido");
  const resolver2 = new Resolver({
    cache: new CacheResolver(storage2),
    fetchImpl: fetchFake(() => new Response("", { status: 500 })),
    relogio: () => new Date(T0.getTime()),
  });
  const r2 = await resolver2.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 19 });
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.erro, "UPSTREAM");
});

test("HTTP 500 e 403 viram UPSTREAM; shape inválido vira UPSTREAM", async () => {
  for (const status of [403, 500]) {
    const resolver = new Resolver({
      cache: new CacheResolver(new MemoryStorage()),
      fetchImpl: fetchFake(() => new Response("", { status })),
    });
    const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 20 });
    assert.equal(r.ok, false, `HTTP ${status}`);
    if (r.ok) continue;
    assert.equal(r.erro, "UPSTREAM");
  }

  const resolverShape = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => jsonResponse([[0], [[[2], [2, PANO], null]]])),
  });
  const rs = await resolverShape.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 21 });
  assert.equal(rs.ok, false);
  if (!rs.ok) assert.equal(rs.erro, "UPSTREAM");
});

class RelogioFake implements Relogio {
  readonly esperas: number[] = [];
  #agora = 0;

  agora(): number {
    return this.#agora;
  }

  async dormir(ms: number): Promise<void> {
    this.esperas.push(ms);
    this.#agora += ms;
  }
}

test("429: backoff no RateLimiter injetado + UMA retentativa; sucesso reseta backoff", async () => {
  const relogioRl = new RelogioFake();
  const limiter = new RateLimiter({
    capacidade: 2,
    recargaPorMinuto: 60,
    backoffBaseMs: 100,
    relogio: relogioRl,
  });
  let n = 0;
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    rateLimiter: limiter,
    fetchImpl: fetchFake(() => {
      n += 1;
      return n === 1 ? new Response("quota", { status: 429 }) : respostaRotaBOk();
    }, chamadas),
    relogio: () => new Date(T0.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 60 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.fonte, "keyless-rpc");
  assert.equal(r.confianca, 0.9);
  assert.equal(r.cache, "miss");
  assert.equal(chamadas.length, 2);
  assert.deepEqual(relogioRl.esperas, [100], "dormiu só o backoff (relógio falso)");
  assert.equal(limiter.tentativaBackoff, 0, "sucesso zera o backoff");
});

test("429 duas vezes: registra backoff uma vez, tenta 2× e devolve OVER_QUERY_LIMIT", async () => {
  const relogioRl = new RelogioFake();
  const limiter = new RateLimiter({ backoffBaseMs: 250, relogio: relogioRl });
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    rateLimiter: limiter,
    fetchImpl: fetchFake(() => new Response("quota", { status: 429 }), chamadas),
    relogio: () => new Date(T0.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 61 });
  assert.equal(r.ok, false);
  if (r.ok) return;
  const { latencia_ms, ...resto } = r;
  conferirLatencia(latencia_ms);
  assert.deepEqual(resto, { v: 1, reqId: 61, ok: false, erro: "OVER_QUERY_LIMIT" });
  assert.equal(chamadas.length, 3, "tentativa inicial + uma retentativa na rota B + fallback na rota C");
  assert.deepEqual(relogioRl.esperas, [250]);
  assert.equal(limiter.tentativaBackoff, 1);
});

test("RateLimiter injetado é consultado antes do fetch (adquirir aguarda o relógio)", async () => {
  const relogioRl = new RelogioFake();
  const limiter = new RateLimiter({
    capacidade: 1,
    recargaPorMinuto: 60,
    relogio: relogioRl,
  });
  limiter.tentarAdquirir(1);
  const ordem: string[] = [];
  const dormirOriginal = relogioRl.dormir.bind(relogioRl);
  relogioRl.dormir = async (ms: number): Promise<void> => {
    ordem.push(`dormir:${ms}`);
    await dormirOriginal(ms);
  };
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    rateLimiter: limiter,
    fetchImpl: fetchFake((url) => {
      ordem.push(`fetch:${url}`);
      return respostaRotaBOk();
    }),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 62 });
  assert.equal(r.ok, true);
  assert.equal(ordem.length, 2);
  assert.match(ordem[0] ?? "", /^dormir:/);
  assert.ok((ordem[1] ?? "").startsWith("fetch:"));
});

test("timeout e erro de rede viram TIMEOUT", async () => {
  const rede = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => Promise.reject(new Error("ECONNRESET"))),
  });
  const rRede = await rede.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 25 });
  assert.equal(rRede.ok, false);
  if (!rRede.ok) assert.equal(rRede.erro, "TIMEOUT");

  const lento = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => new Promise<Response>(() => {})),
    timeoutMs: 20,
  });
  const rLento = await lento.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 26 });
  assert.equal(rLento.ok, false);
  if (!rLento.ok) assert.equal(rLento.erro, "TIMEOUT");
});

test("log recebe exatamente uma linha no sucesso miss e nenhuma em hit/erro/fallback", async () => {
  const linhas: Record<string, unknown>[] = [];
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
    relogio: () => new Date(T0.getTime()),
    log: (linha) => linhas.push(linha),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 21 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(linhas.length, 1);
  assert.deepEqual(linhas[0], {
    ts: T0.toISOString(),
    panoId: PANO,
    lat: LAT,
    lng: LNG,
    pais: "RW",
    fonte: "keyless-rpc",
    latencia_ms: r.latencia_ms,
    cache: "miss",
    confianca: 0.9,
  });

  // Hit não loga.
  const r2 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 22 });
  assert.equal(r2.ok, true);
  assert.equal(chamadas.length, 1);
  assert.equal(linhas.length, 1, "hit não deve logar");

  // Erro não loga.
  const linhasErro: Record<string, unknown>[] = [];
  const resolverErro = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => new Response("negado", { status: 403 })),
    log: (linha) => linhasErro.push(linha),
  });
  const r3 = await resolverErro.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 23 });
  assert.equal(r3.ok, false);
  assert.equal(linhasErro.length, 0);

  // Fallback expirado não loga.
  const linhasFallback: Record<string, unknown>[] = [];
  const cacheFb = new CacheResolver(new MemoryStorage());
  cacheFb.set(PANO, { lat: LAT, lng: LNG, fonte: "keyless-rpc", status: "OK" }, T0);
  const agoraExpirado = new Date(T0.getTime() + 25 * 3_600_000);
  const resolverFb = new Resolver({
    cache: cacheFb,
    fetchImpl: fetchFake(() => new Response("", { status: 500 })),
    relogio: () => new Date(agoraExpirado.getTime()),
    log: (linha) => linhasFallback.push(linha),
  });
  const rFb = await resolverFb.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 24 });
  assert.equal(rFb.ok, true);
  if (rFb.ok) assert.equal(rFb.cache, "hit");
  assert.equal(linhasFallback.length, 0);

  // Callback de log que lança não derruba a resposta.
  const resolverLogRuim = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => respostaRotaBOk()),
    relogio: () => new Date(T0.getTime()),
    log: () => {
      throw new Error("log quebrado");
    },
  });
  const r4 = await resolverLogRuim.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 27 });
  assert.equal(r4.ok, true);
});

test("relogio injetável controla ts e expiração do cache", async () => {
  const chamadas: Chamada[] = [];
  let agoraMs = T0.getTime();
  const cache = new CacheResolver(new MemoryStorage());
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
    relogio: () => new Date(agoraMs),
  });

  const r1 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 31 });
  assert.equal(r1.ok, true);
  if (r1.ok) assert.equal(r1.ts, T0.toISOString());
  const entrada = cache.get(PANO, T0);
  assert.equal(entrada.estado, "hit");
  assert.equal(entrada.entrada?.ts, T0.toISOString());
  assert.equal(
    entrada.entrada?.expira_em,
    new Date(T0.getTime() + 24 * 3_600_000).toISOString(),
  );
  assert.equal(chamadas.length, 1);

  // 1 ms antes de expirar: hit, sem rede.
  agoraMs = T0.getTime() + 24 * 3_600_000 - 1;
  const r2 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 32 });
  assert.equal(r2.ok, true);
  if (r2.ok) {
    assert.equal(r2.cache, "hit");
    assert.equal(r2.ts, T0.toISOString());
  }
  assert.equal(chamadas.length, 1);

  // 1 ms após expirar: refetch, novo ts pelo relógio injetado.
  agoraMs = T0.getTime() + 24 * 3_600_000 + 1;
  const ts3 = new Date(agoraMs).toISOString();
  const r3 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 33 });
  assert.equal(r3.ok, true);
  if (r3.ok) {
    assert.equal(r3.cache, "miss");
    assert.equal(r3.ts, ts3);
  }
  assert.equal(chamadas.length, 2);
  assert.equal(cache.get(PANO, new Date(agoraMs)).entrada?.ts, ts3);
});

test("confiancaPorFonte: keyless-rpc 0.9, manual 0.5", () => {
  assert.equal(confiancaPorFonte("keyless-rpc"), 0.9);
  assert.equal(confiancaPorFonte("manual"), 0.5);
});

test("hit de entrada manual devolve fonte manual e confianca 0.5 sem rede", async () => {
  const cache = new CacheResolver(new MemoryStorage());
  cache.set(PANO, { lat: LAT, lng: LNG, fonte: "manual", status: "OK" }, T0);
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => {
      throw new Error("não deveria chamar fetch em hit");
    }, chamadas),
    relogio: () => new Date(T0.getTime() + 1_000),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 40 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.cache, "hit");
  assert.equal(r.fonte, "manual");
  assert.equal(r.confianca, 0.5);
  assert.equal(r.ts, T0.toISOString());
  assert.equal(chamadas.length, 0);
});

class CacheComFalha extends CacheResolver {
  override get(): never {
    throw new Error("storage explodiu");
  }
}

test("exceção interna inesperada vira RespostaErro TIMEOUT sem lançar", async () => {
  const resolver = new Resolver({
    cache: new CacheComFalha(new MemoryStorage()),
    fetchImpl: fetchFake(() => respostaRotaBOk()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 50 });
  assert.equal(r.ok, false);
  if (r.ok) return;
  const { latencia_ms, ...resto } = r;
  conferirLatencia(latencia_ms);
  assert.deepEqual(resto, { v: 1, reqId: 50, ok: false, erro: "TIMEOUT" });
});

test("exceção no cache.set também não escapa: vira TIMEOUT", async () => {
  class CacheSetComFalha extends CacheResolver {
    override set(): never {
      throw new Error("disco cheio");
    }
  }
  const resolver = new Resolver({
    cache: new CacheSetComFalha(new MemoryStorage()),
    fetchImpl: fetchFake(() => respostaRotaBOk()),
  });
  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 51 });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.erro, "TIMEOUT");
});

test("país do RPC keyless: miss propaga pais, cache grava e hit preserva", async () => {
  const chamadas: Chamada[] = [];
  const storage = new MemoryStorage();
  const cache = new CacheResolver(storage);
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => respostaRotaBOk(), chamadas),
    relogio: () => new Date(T0.getTime()),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 71 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.pais, "RW");
  assert.equal(r.cache, "miss");
  const consulta = cache.get(PANO, T0);
  assert.equal(consulta.estado, "hit");
  assert.equal(consulta.entrada?.pais, "RW");
  assert.ok((storage.ler(PANO) ?? "").includes('"pais":"RW"'), "cache persistido com pais");

  const r2 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 72 });
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  assert.equal(r2.cache, "hit");
  assert.equal(r2.pais, "RW");
  assert.equal(chamadas.length, 1, "hit não chama a rede");
});

test("pano sem país (ou token inválido) → pais null no miss, no cache e no hit", async () => {
  const baseCoord = [null, null, LAT, LNG];
  const casos: Array<{ nome: string; dados: unknown[] }> = [
    { nome: "sem token (null)", dados: [baseCoord, [1952.09, null, 1944.74], [178.21, 88.86, 1.14], null, null] },
    { nome: "token minúsculo", dados: [baseCoord, [1952.09, null, 1944.74], [178.21, 88.86, 1.14], null, "rw"] },
    { nome: "token longo", dados: [baseCoord, [1952.09, null, 1944.74], [178.21, 88.86, 1.14], null, "BRA"] },
    { nome: "token numérico", dados: [baseCoord, [1952.09, null, 1944.74], [178.21, 88.86, 1.14], null, 76] },
  ];
  for (const [i, caso] of casos.entries()) {
    const cache = new CacheResolver(new MemoryStorage());
    const resolver = new Resolver({
      cache,
      fetchImpl: fetchFake(() => respostaRotaBOk(PANO, caso.dados)),
      relogio: () => new Date(T0.getTime()),
    });
    const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 73 + i * 2 });
    assert.equal(r.ok, true, caso.nome);
    if (!r.ok) continue;
    assert.equal(r.pais, null, caso.nome);
    assert.equal(cache.get(PANO, T0).entrada?.pais, null, caso.nome);
    const r2 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 74 + i * 2 });
    assert.equal(r2.ok, true, caso.nome);
    if (r2.ok) {
      assert.equal(r2.cache, "hit", caso.nome);
      assert.equal(r2.pais, null, caso.nome);
    }
  }
});

test("cache expirado legado (JSON sem pais) + rede falhando: fallback devolve pais null", async () => {
  const storage = new MemoryStorage();
  storage.gravar(
    PANO,
    JSON.stringify({
      lat: LAT,
      lng: LNG,
      fonte: "keyless-rpc",
      status: "OK",
      ts: T0.toISOString(),
      expira_em: new Date(T0.getTime() + 24 * 3_600_000).toISOString(),
    }),
  );
  const cache = new CacheResolver(storage);
  const agoraExpirado = new Date(T0.getTime() + 25 * 3_600_000);
  const expirada = cache.get(PANO, agoraExpirado);
  assert.equal(expirada.estado, "expirado", "entrada legada continua válida");
  assert.equal(expirada.entrada?.pais, null);

  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(() => {
      throw new Error("offline");
    }),
    relogio: () => new Date(agoraExpirado.getTime()),
  });
  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 81 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.cache, "hit");
  assert.equal(r.pais, null);
  assert.equal(r.lat, LAT);
  assert.equal(r.confianca, 0.45);
});

test("retry UPSTREAM/TIMEOUT: backoff+jitter injetados, sucesso na 2ª/3ª e diagnóstico de status/motivo", async () => {
  const esperas: number[] = [];
  const diag: Record<string, unknown>[] = [];
  let n = 0;
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => {
      n += 1;
      if (n === 1) return new Response("", { status: 503 });
      if (n === 2) return new Response("sem shape", { status: 200 });
      return respostaRotaBOk();
    }, chamadas),
    relogio: () => new Date(T0.getTime()),
    dormir: async (ms) => {
      esperas.push(ms);
    },
    aleatorio: () => 0.5,
    logTentativa: (linha) => diag.push(linha),
  });
  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 90 });
  assert.equal(r.ok, true);
  assert.equal(chamadas.length, 3);
  assert.deepEqual(esperas, [250, 500], "base 250 * 2^n com jitter 1.0 no r=0.5");
  assert.equal(diag.length, 3);
  assert.deepEqual(
    diag.map((d) => [d.tentativa, d.ok, d.erro, d.status, d.motivo, d.retentando]),
    [
      [0, false, "UPSTREAM", 503, "http", true],
      [1, false, "UPSTREAM", 200, "shape", true],
      [2, true, null, null, null, false],
    ],
  );

  // TIMEOUT (rede) também retenta e respeita o máximo configurado.
  const chamadasTimeout: Chamada[] = [];
  let m = 0;
  const esperas2: number[] = [];
  const r2Resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => {
      m += 1;
      if (m === 1) throw new Error("ECONNRESET");
      return respostaRotaBOk();
    }, chamadasTimeout),
    dormir: async (ms) => {
      esperas2.push(ms);
    },
    aleatorio: () => 0,
    retries: 1,
    retryBaseMs: 100,
  });
  const r2 = await r2Resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 91 });
  assert.equal(r2.ok, true);
  assert.equal(chamadasTimeout.length, 2);
  assert.equal(esperas2.length, 1);
  assert.equal(esperas2[0], 75, "base 100 * 0.75 no r=0");

  // retries:0 desliga retentativa na rota B (1 chamada) e ainda tenta a rota C (1 chamada).
  const chamadasZero: Chamada[] = [];
  const r3Resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => new Response("", { status: 500 }), chamadasZero),
    retries: 0,
    dormir: async () => {},
  });
  const r3 = await r3Resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 92 });
  assert.equal(r3.ok, false);
  assert.equal(chamadasZero.length, 2, "1 rota B + 1 fallback rota C");
});

test("single-flight: chamadas concorrentes do mesmo pano compartilham uma unica busca e cache", async () => {
  const chamadas: Chamada[] = [];
  let liberar: (() => void) | null = null;
  const porta = new Promise<void>((ok) => {
    liberar = ok;
  });
  const logs: Record<string, unknown>[] = [];
  const cache = new CacheResolver(new MemoryStorage());
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake(async () => {
      await porta;
      return respostaRotaBOk();
    }, chamadas),
    relogio: () => new Date(T0.getTime()),
    log: (linha) => logs.push(linha),
  });
  const p1 = resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 100 });
  const p2 = resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 101 });
  const p3 = resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 102 });
  await new Promise((ok) => setImmediate(ok));
  await new Promise((ok) => setImmediate(ok));
  if (liberar !== null) (liberar as () => void)();
  const [r1, r2, r3] = await Promise.all([p1, p2, p3]);
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  assert.equal(r3.ok, true);
  assert.equal(chamadas.length, 1, "uma unica chamada de rede para 3 resolves concorrentes");
  assert.equal(logs.length, 1, "um unico log de resolucao");
  assert.equal(r1.reqId, 100);
  assert.equal(r2.reqId, 101);
  assert.equal(r3.reqId, 102);
  if (r1.ok && r2.ok) {
    assert.equal(r1.lat, r2.lat);
    assert.equal(r1.ts, r2.ts);
    assert.equal(r2.cache, "miss");
  }
  // Depois que o voo termina, o cache atende sem rede; falha nao fica presa no mapa de voos.
  const r4 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 103 });
  assert.equal(r4.ok, true);
  if (r4.ok) assert.equal(r4.cache, "hit");
  assert.equal(chamadas.length, 1);

  const chamadasFalha: Chamada[] = [];
  let liberarFalha: (() => void) | null = null;
  const portaFalha = new Promise<void>((ok) => {
    liberarFalha = ok;
  });
  const resolverFalha = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(async () => {
      await portaFalha;
      return new Response("", { status: 500 });
    }, chamadasFalha),
    retries: 0,
    dormir: async () => {},
  });
  const f1 = resolverFalha.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 110 });
  const f2 = resolverFalha.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 111 });
  await new Promise((ok) => setImmediate(ok));
  await new Promise((ok) => setImmediate(ok));
  if (liberarFalha !== null) (liberarFalha as () => void)();
  const [e1, e2] = await Promise.all([f1, f2]);
  assert.equal(e1.ok, false);
  assert.equal(e2.ok, false);
  assert.equal(chamadasFalha.length, 2, "1 voo compartilhado: rota B + fallback rota C");
  const e3 = await resolverFalha.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 112 });
  assert.equal(e3.ok, false);
  assert.equal(chamadasFalha.length, 4, "apos o voo falhar, nova chamada tenta de novo (B + C)");
});

test("RespostaErro não carrega pais (UPSTREAM)", async () => {
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => new Response("", { status: 500 })),
  });
  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 82 });
  assert.equal(r.ok, false);
  assert.equal("pais" in r, false);
});

test("fallback rota C (photometa/v1): rota B 500 vira sucesso keyless, grava cache e próxima é hit", async () => {
  const cache = new CacheResolver(new MemoryStorage());
  const chamadas: Chamada[] = [];
  const logs: Record<string, unknown>[] = [];
  let agoraMs = T0.getTime();
  const resolver = new Resolver({
    cache,
    fetchImpl: fetchFake((url) => {
      if (ehRotaB(url)) return new Response("", { status: 500 });
      if (url.includes("/maps/photometa/v1") && url.includes(PANO)) {
        return new Response(")]}'\n" + JSON.stringify(payloadRotaB(PANO, DADOS_ROTA_B)), {
          status: 200,
        });
      }
      return new Response("", { status: 404 });
    }, chamadas),
    relogio: () => new Date(agoraMs),
    dormir: async () => {},
    retries: 0,
    log: (linha) => logs.push(linha),
  });

  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 120 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  const { latencia_ms, ...resto } = r;
  conferirLatencia(latencia_ms);
  assert.deepEqual(resto, {
    v: 1,
    reqId: 120,
    ok: true,
    panoId: PANO,
    lat: LAT,
    lng: LNG,
    pais: "RW",
    fonte: "keyless-rpc",
    cache: "miss",
    confianca: 0.9,
    status: "OK",
    ts: T0.toISOString(),
  });
  assert.equal(chamadas.length, 2, "1 rota B (500) + 1 rota C (200)");
  assert.ok(ehRotaB(chamadas[0]?.url ?? ""));
  assert.match(chamadas[1]?.url ?? "", /^https:\/\/www\.google\.com\/maps\/photometa\/v1\?/);
  assert.equal(chamadas[1]?.init?.method, "GET");
  assert.equal(logs.length, 1);
  assert.equal(cache.get(PANO, T0).estado, "hit");

  agoraMs += 60_000;
  const r2 = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 121 });
  assert.equal(r2.ok, true);
  if (r2.ok) assert.equal(r2.cache, "hit");
  assert.equal(chamadas.length, 2, "cache hit não chama rede");
});

test("fallback rota C: cobre 429/timeout da rota B; se C falhar preserva o erro da rota B", async () => {
  // Rota B 429 → retentativa 429 → rota C 200.
  const chamadas: Chamada[] = [];
  const limiter = new RateLimiter({
    backoffBaseMs: 10,
    relogio: new RelogioFake(),
  });
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    rateLimiter: limiter,
    fetchImpl: fetchFake((url) => {
      if (ehRotaB(url)) return new Response("quota", { status: 429 });
      return new Response(JSON.stringify(payloadRotaB(PANO, DADOS_ROTA_B)), { status: 200 });
    }, chamadas),
    relogio: () => new Date(T0.getTime()),
    logTentativa: () => {},
  });
  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 122 });
  assert.equal(r.ok, true);
  assert.equal(chamadas.length, 3, "2 rota B (429 + retry) + 1 rota C");
  assert.equal(chamadas[2]?.init?.method, "GET");

  // Rota B TIMEOUT + rota C UPSTREAM → erro final continua TIMEOUT (rota B).
  const diag: Record<string, unknown>[] = [];
  const resolver2 = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake((url) => {
      if (ehRotaB(url)) throw new Error("offline");
      return new Response("", { status: 503 });
    }),
    retries: 0,
    dormir: async () => {},
    logTentativa: (linha) => diag.push(linha),
  });
  const r2 = await resolver2.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 123 });
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.erro, "TIMEOUT");
  assert.deepEqual(
    diag.map((d) => [d.rota, d.tentativa, d.ok, d.erro]),
    [
      ["b", 0, false, "TIMEOUT"],
      ["c", 1, false, "UPSTREAM"],
    ],
  );
});

test("rotasFallback:false desliga a rota C e mantém só a rota B", async () => {
  const chamadas: Chamada[] = [];
  const resolver = new Resolver({
    cache: new CacheResolver(new MemoryStorage()),
    fetchImpl: fetchFake(() => new Response("", { status: 500 }), chamadas),
    retries: 0,
    dormir: async () => {},
    rotasFallback: false,
  });
  const r = await resolver.resolver({ v: 1, tipo: "resolve", panoId: PANO, reqId: 124 });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.erro, "UPSTREAM");
  assert.equal(chamadas.length, 1);
  assert.ok(ehRotaB(chamadas[0]?.url ?? ""));
});
