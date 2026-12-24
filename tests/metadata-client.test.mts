import assert from "node:assert/strict";
import { test } from "node:test";
import type { ErroCodigo } from "../src/resolver/contract.js";
import {
  URL_ROTA_B,
  extrairCoordenadasRotaB,
  fetchRotaB,
  fetchRotaC,
  montarUrlRotaC,
  type ResultadoMetadata,
} from "../src/resolver/metadata-client.js";

const PANO_RW = "8gzc_5BP-ACBDvCSGoGFkw";
const PANO_AR = "1B5eQeo_WrfGr4lLaZpoug";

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

function exigirOk(r: ResultadoMetadata): Extract<ResultadoMetadata, { ok: true }> {
  if (!r.ok) assert.fail(`esperava sucesso, veio erro ${r.erro}`);
  return r;
}

function exigirErro(r: ResultadoMetadata): Extract<ResultadoMetadata, { ok: false }> {
  if (r.ok) assert.fail(`esperava erro, veio sucesso ${r.lat},${r.lng}`);
  return r;
}

function conferirLatencia(valor: number): void {
  assert.equal(typeof valor, "number");
  assert.ok(Number.isInteger(valor), `latencia_ms deve ser inteiro: ${valor}`);
  assert.ok(valor >= 0, `latencia_ms deve ser >= 0: ${valor}`);
}

/** Shape medido em 8gzc_5BP-ACBDvCSGoGFkw (5 itens, país "RW" no índice 4). */
const DADOS_RW = [
  [null, null, -2.4508646682022626, 29.091014622241435],
  [1952.0911, null, 1944.7397],
  [178.21779, 88.86571, 1.143964],
  null,
  "RW",
];

/** Shape medido em 1B5eQeo_WrfGr4lLaZpoug (sem país). */
const DADOS_AR = [
  [null, null, -31.885719051208262, -58.238262674863378],
  [19.044102],
  [245.55568, 80.822784, 348.54358],
];

/** Monta payload com `$[1][0][5][0][1]` = `dados`. */
function payloadRotaB(panoId: string, dados: unknown[]): unknown[] {
  const bloco = [[1], dados, null, [[[2, panoId], null, [dados[0]]]]];
  return [[0], [[[1], [2, panoId], null, null, null, [bloco]]]];
}

test("rota B: shape real devolve lat/lng/país e envia URL, headers e body corretos", async () => {
  const chamadas: Chamada[] = [];
  const corpo = payloadRotaB(PANO_RW, DADOS_RW);
  const fetchImpl = fetchFake(
    () =>
      new Response(JSON.stringify(corpo), {
        status: 200,
        headers: { "content-type": "application/json+protobuf; charset=UTF-8" },
      }),
    chamadas,
  );

  const r = exigirOk(await fetchRotaB({ panoId: PANO_RW, fetchImpl }));

  assert.equal(r.lat, -2.4508646682022626);
  assert.equal(r.lng, 29.091014622241435);
  assert.equal(r.pais, "RW");
  assert.equal(r.status, "OK");
  assert.equal(r.fonte, "keyless-rpc");
  conferirLatencia(r.latencia_ms);

  assert.equal(chamadas.length, 1);
  const chamada = chamadas[0];
  assert.equal(chamada?.url, URL_ROTA_B);
  assert.equal(
    chamada?.url,
    "https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata",
  );
  assert.equal(chamada?.init?.method, "POST");
  const headers = new Headers(chamada?.init?.headers);
  assert.equal(headers.get("content-type"), "application/json+protobuf");
  assert.equal(headers.get("x-user-agent"), "grpc-web-javascript/0.1");
  assert.equal(headers.get("referer"), "https://www.google.com/maps/");
  const body = String(chamada?.init?.body);
  assert.ok(body.includes(`[[[2,"${PANO_RW}"]]]`), `body sem a query do pano: ${body}`);
  assert.equal(
    body,
    `[["apiv3",null,null,null,"US",null,null,null,null,null,[[0]]],["en","US"],[[[2,"${PANO_RW}"]]],[6]]`,
  );
});

test("rota B: prefixo anti-XSSI é removido antes do JSON.parse", async () => {
  const corpo = JSON.stringify(payloadRotaB(PANO_RW, DADOS_RW));
  for (const prefixo of [")]}'\n", ")]}',\n", ")]}'"]) {
    const fetchImpl = fetchFake(() => new Response(prefixo + corpo, { status: 200 }));
    const r = exigirOk(await fetchRotaB({ panoId: PANO_RW, fetchImpl }));
    assert.equal(r.lat, -2.4508646682022626);
    assert.equal(r.lng, 29.091014622241435);
    assert.equal(r.pais, "RW");
  }
});

test("rota B: pano sem país no payload devolve pais null", async () => {
  const corpo = payloadRotaB(PANO_AR, DADOS_AR);
  const r = exigirOk(
    await fetchRotaB({ panoId: PANO_AR, fetchImpl: fetchFake(() => jsonResponse(corpo)) }),
  );

  assert.equal(r.lat, -31.885719051208262);
  assert.equal(r.lng, -58.238262674863378);
  assert.equal(r.pais, null);
  assert.equal(r.status, "OK");
  assert.equal(r.fonte, "keyless-rpc");
  conferirLatencia(r.latencia_ms);
});

test("rota B: país fora do padrão /^[A-Z]{2}$/ vira null", async () => {
  const dados = [...DADOS_RW.slice(0, 3), null, "rww"];
  const corpo = payloadRotaB(PANO_RW, dados);
  const r = exigirOk(
    await fetchRotaB({ panoId: PANO_RW, fetchImpl: fetchFake(() => jsonResponse(corpo)) }),
  );
  assert.equal(r.lat, -2.4508646682022626);
  assert.equal(r.pais, null);
});

test("rota B: HTTP 429 -> OVER_QUERY_LIMIT; 403/500/outro -> UPSTREAM", async () => {
  const casos: Array<[number, ErroCodigo]> = [
    [429, "OVER_QUERY_LIMIT"],
    [403, "UPSTREAM"],
    [500, "UPSTREAM"],
    [404, "UPSTREAM"],
    [503, "UPSTREAM"],
  ];

  for (const [status, esperado] of casos) {
    const r = await fetchRotaB({
      panoId: PANO_RW,
      fetchImpl: fetchFake(() => new Response("", { status })),
    });
    const erro = exigirErro(r);
    assert.equal(erro.erro, esperado, `HTTP ${status}`);
    conferirLatencia(erro.latencia_ms);
  }
});

test("rota B: erro de rede e timeout viram TIMEOUT e abortam o sinal", async () => {
  const rede = await fetchRotaB({
    panoId: PANO_RW,
    fetchImpl: fetchFake(() => Promise.reject(new Error("ECONNRESET"))),
  });
  assert.equal(exigirErro(rede).erro, "TIMEOUT");
  conferirLatencia(exigirErro(rede).latencia_ms);

  let sinal: AbortSignal | undefined;
  const lento = fetchFake((_url, init) => {
    sinal = init?.signal ?? undefined;
    return new Promise<Response>(() => {});
  });
  const timeout = await fetchRotaB({ panoId: PANO_RW, fetchImpl: lento, timeoutMs: 20 });
  const erroTimeout = exigirErro(timeout);
  assert.equal(erroTimeout.erro, "TIMEOUT");
  conferirLatencia(erroTimeout.latencia_ms);
  assert.equal(sinal?.aborted, true);
});

test("rota B: JSON inválido ou shape inválido vira UPSTREAM sem lançar", async () => {
  const respostasInvalidas: Array<() => Response> = [
    () => new Response("{oops", { status: 200 }),
    () => new Response("<html>erro</html>", { status: 200 }),
    () => new Response("", { status: 200 }),
    () => jsonResponse({ status: "OK" }),
    () => jsonResponse([1, 2, 3]),
    () => jsonResponse(payloadRotaB(PANO_RW, [[null, null, "x", "y"], [], []])),
    () => jsonResponse(payloadRotaB(PANO_RW, [[null, null, null, null], [], []])),
    () => jsonResponse(payloadRotaB(PANO_RW, [[null, null, 1], [], []])),
    // Probe de panoId inexistente (2026-12-17): HTTP 200 sem coordenadas.
    () =>
      jsonResponse([
        [0],
        [[[2], [2, "AAAAAAAAAAAAAAAAAAAAAA"], null, null, null, null, null, [], null, null, null, null, null, null, null, null, null, null, null, null, null, ["jwt"]]],
      ]),
  ];

  for (const criarResposta of respostasInvalidas) {
    const r = await fetchRotaB({
      panoId: PANO_RW,
      fetchImpl: fetchFake(() => criarResposta()),
    });
    const erro = exigirErro(r);
    assert.equal(erro.erro, "UPSTREAM");
    conferirLatencia(erro.latencia_ms);
  }
});

test("rota C keyless (photometa/v1): GET com URL, XSSI, coords/país e rota c", async () => {
  const chamadas: Chamada[] = [];
  const url = montarUrlRotaC(PANO_RW);
  assert.match(url, /^https:\/\/www\.google\.com\/maps\/photometa\/v1\?/);
  assert.ok(url.includes(`!2s${PANO_RW}!4m57`));
  assert.ok(url.includes(encodeURIComponent(PANO_RW)));

  const corpo = ")]}'\n" + JSON.stringify(payloadRotaB(PANO_RW, DADOS_RW));
  const r = exigirOk(
    await fetchRotaC({
      panoId: PANO_RW,
      fetchImpl: fetchFake(
        (u) => (u === url ? new Response(corpo, { status: 200 }) : new Response("", { status: 404 })),
        chamadas,
      ),
    }),
  );
  assert.equal(r.lat, -2.4508646682022626);
  assert.equal(r.lng, 29.091014622241435);
  assert.equal(r.pais, "RW");
  assert.equal(r.fonte, "keyless-rpc");
  assert.equal(r.rota, "c");
  conferirLatencia(r.latencia_ms);
  assert.equal(chamadas.length, 1);
  assert.equal(chamadas[0]?.url, url);
  assert.equal(chamadas[0]?.init?.method, "GET");
  assert.equal(new Headers(chamadas[0]?.init?.headers).get("referer"), "https://www.google.com/maps/");
});

test("rota C: mesmo mapeamento de erro da rota B (429/HTTP/rede/timeout/shape)", async () => {
  const casos: Array<[number, ErroCodigo]> = [
    [429, "OVER_QUERY_LIMIT"],
    [403, "UPSTREAM"],
    [500, "UPSTREAM"],
    [404, "UPSTREAM"],
  ];
  for (const [status, esperado] of casos) {
    const erro = exigirErro(
      await fetchRotaC({
        panoId: PANO_RW,
        fetchImpl: fetchFake(() => new Response("", { status })),
      }),
    );
    assert.equal(erro.erro, esperado, `HTTP ${status}`);
    conferirLatencia(erro.latencia_ms);
  }
  const rede = await fetchRotaC({
    panoId: PANO_RW,
    fetchImpl: fetchFake(() => Promise.reject(new Error("offline"))),
  });
  assert.equal(exigirErro(rede).erro, "TIMEOUT");

  let sinal: AbortSignal | undefined;
  const lento = fetchFake((_url, init) => {
    sinal = init?.signal ?? undefined;
    return new Promise<Response>(() => {});
  });
  const timeout = await fetchRotaC({ panoId: PANO_RW, fetchImpl: lento, timeoutMs: 20 });
  assert.equal(exigirErro(timeout).erro, "TIMEOUT");
  assert.equal(sinal?.aborted, true);

  for (const body of [
    "{oops",
    "[]",
    JSON.stringify(payloadRotaB(PANO_RW, [[null, null, "x", "y"], [], []])),
    "",
  ]) {
    const shape = await fetchRotaC({
      panoId: PANO_RW,
      fetchImpl: fetchFake(() => new Response(body, { status: 200 })),
    });
    assert.equal(exigirErro(shape).erro, "UPSTREAM");
  }
});

test("extrairCoordenadasRotaB: com e sem XSSI, país válido/ausente, null para inválidos", () => {
  const cru = JSON.stringify(payloadRotaB(PANO_RW, DADOS_RW));
  for (const texto of [cru, ")]}'\n" + cru, ")]}',\n" + cru]) {
    assert.deepEqual(extrairCoordenadasRotaB(texto), {
      lat: -2.4508646682022626,
      lng: 29.091014622241435,
      pais: "RW",
    });
  }

  assert.deepEqual(extrairCoordenadasRotaB(JSON.stringify(payloadRotaB(PANO_AR, DADOS_AR))), {
    lat: -31.885719051208262,
    lng: -58.238262674863378,
    pais: null,
  });

  const paisMinusculo = JSON.stringify(
    payloadRotaB(PANO_RW, [...DADOS_RW.slice(0, 3), null, "rw"]),
  );
  assert.equal(extrairCoordenadasRotaB(paisMinusculo)?.pais, null);

  const paisLongo = JSON.stringify(
    payloadRotaB(PANO_RW, [...DADOS_RW.slice(0, 3), null, "RWA"]),
  );
  assert.equal(extrairCoordenadasRotaB(paisLongo)?.pais, null);

  for (const invalido of [
    "",
    "{oops",
    "null",
    "[]",
    JSON.stringify({ status: "OK" }),
    JSON.stringify(payloadRotaB(PANO_RW, [[null, null, NaN, 1], [], []])),
    JSON.stringify([[0], [[[1], "sem-shape"]]]),
  ]) {
    assert.equal(extrairCoordenadasRotaB(invalido), null, `deveria ser null: ${invalido}`);
  }
});
