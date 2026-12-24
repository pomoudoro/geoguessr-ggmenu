import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { CacheResolver, MemoryStorage } from "../src/resolver/cache.js";
import {
  carregarGroundTruth,
  carregarReveals,
  haversineM,
  opcoesResolverPara,
  parseArgs,
  resolverCaminhoRaw,
  runCli,
  type OpcoesExecucao,
  type ResultadoParseArgs,
} from "../src/resolver/cli-lib.js";
import { URL_ROTA_B } from "../src/resolver/metadata-client.js";

const PANO_8GZC = "8gzc_5BP-ACBDvCSGoGFkw";
const GT_8GZC = { lat: -2.450902, lng: 29.091013 };
const ROTA_B_8GZC = { lat: -2.450865, lng: 29.091015 };
const CRITERIO_ESPERADO =
  "10/10 keyless-rpc com erro_m < 1.0 vs raw/<panoId>.json (sem API key); erro_vs_reveal_m registrado sem exigir < 1 m";

function panoN(i: number): string {
  return `pano${String(i).padStart(2, "0")}${"A".repeat(16)}`;
}

function coordenadas(i: number): { lat: number; lng: number } {
  return { lat: -2.45 + i * 0.001, lng: 29.09 + i * 0.001 };
}

/** Shape da rota B: `$[1][0][5][0][1]` = `[[_,_,lat,lng], ..., null, pais]`. */
function corpoRotaB(
  panoId: string,
  lat: number,
  lng: number,
  pais: string | null = "RW",
): string {
  const dados: unknown[] = [
    [null, null, lat, lng],
    [1952.0911, null, 1944.7397],
    [178.21779, 88.86571, 1.143964],
    null,
    pais,
  ];
  const bloco = [[1], dados, null, [[[2, panoId], null, [dados[0]]]]];
  const payload = [[0], [[[1], [2, panoId], null, null, null, [bloco]]]];
  return ")]}'\n" + JSON.stringify(payload);
}

interface OpcoesRaw {
  lat?: number;
  lng?: number;
  pais?: string | null;
  body?: string;
  shaOverride?: string;
  recordedAt?: string;
  httpStatus?: number;
  fonte?: string;
  panoIdWrapper?: string;
  semBodyRaw?: boolean;
}

function escreverRaw(dir: string, panoId: string, opcoes: OpcoesRaw = {}): void {
  const pais = opcoes.pais === undefined ? "RW" : opcoes.pais;
  const body = opcoes.body ?? corpoRotaB(panoId, opcoes.lat ?? 0, opcoes.lng ?? 0, pais);
  const sha = opcoes.shaOverride ?? createHash("sha256").update(body, "utf8").digest("hex");
  const wrapper: Record<string, unknown> = {
    v: 1,
    panoId: opcoes.panoIdWrapper ?? panoId,
    fonte: opcoes.fonte ?? "keyless-rpc",
    recorded_at: opcoes.recordedAt ?? "2026-12-16T12:00:00Z",
    endpoint: URL_ROTA_B,
    request_body: `[["apiv3",null,null,null,"US",null,null,null,null,null,[[0]]],["en","US"],[[[2,${JSON.stringify(panoId)}]]],[6]]`,
    http_status: opcoes.httpStatus ?? 200,
    wire_bytes: Buffer.byteLength(body, "utf8"),
    body_sha256: sha,
    pais,
    body_raw: body,
  };
  if (opcoes.semBodyRaw) delete wrapper.body_raw;
  mkdirSync(join(dir, "raw"), { recursive: true });
  writeFileSync(join(dir, "raw", `${panoId}.json`), JSON.stringify(wrapper), "utf8");
}

function criarFixture(dir: string, panos: Array<{ panoId: string; raw?: string }>): string {
  const caminho = join(dir, "rounds.json");
  writeFileSync(caminho, JSON.stringify({ v: 1, panos }), "utf8");
  return caminho;
}

function dirTemp(t: TestContext): string {
  const dir = mkdtempSync(join(tmpdir(), "gg-cli-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

function exigirExecucao(resultado: ResultadoParseArgs): OpcoesExecucao {
  if (!resultado.ok) throw new Error(`esperava sucesso, veio erro: ${resultado.erro}`);
  if (resultado.opcoes.ajuda) throw new Error("esperava execução, veio --help");
  return resultado.opcoes;
}

function exigirErro(resultado: ResultadoParseArgs): string {
  if (resultado.ok) throw new Error("esperava erro de uso, veio sucesso");
  return resultado.erro;
}

interface LinhaSaida {
  reqId: number;
  panoId: string;
  ok: boolean;
  erro: string | null;
  lat: number | null;
  lng: number | null;
  lat_6: number | null;
  lng_6: number | null;
  fonte: string | null;
  status: string | null;
  cache: string | null;
  confianca: number | null;
  latencia_ms: number | null;
  gt: {
    presente: boolean;
    sha_ok: boolean;
    lat: number | null;
    lng: number | null;
    recorded_at: string | null;
  } | null;
  erro_m: number | null;
  erro_m_lt_1m: boolean | null;
  erro_vs_reveal_m: number | null;
  aceito: boolean;
  motivo: string | null;
}

interface DocSaida {
  v: number;
  ts: string;
  modo: string;
  fixture: string;
  total: number;
  resolvidos: number;
  aceitos: number;
  p50_latencia_ms: number | null;
  aceite: boolean;
  criterio: string;
  panos: LinhaSaida[];
}

function lerSaida(caminho: string): DocSaida {
  return JSON.parse(readFileSync(caminho, "utf8")) as DocSaida;
}

interface ChamadaFake {
  url: string;
  method: string;
  body: string;
}

/** Fetch fake da rota B (testes): responde a partir do panoId do `init.body`. */
function fakeFetchRotaB(
  respostas: ReadonlyMap<string, { lat: number; lng: number; status?: number }>,
  chamadas: ChamadaFake[] = [],
): typeof fetch {
  const fake = async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const body = String(init?.body ?? "");
    chamadas.push({ url, method: String(init?.method ?? "GET"), body });
    const casa = /\[2,"([^"]+)"\]/.exec(body);
    const pano = casa?.[1];
    const dados = pano === undefined ? undefined : respostas.get(pano);
    if (pano === undefined || dados === undefined) return new Response("", { status: 500 });
    if (dados.status !== undefined && dados.status !== 200) {
      return new Response("", { status: dados.status });
    }
    return new Response(corpoRotaB(pano, dados.lat, dados.lng), {
      status: 200,
      headers: { "content-type": "application/json+protobuf" },
    });
  };
  return fake as unknown as typeof fetch;
}

// --- parseArgs -------------------------------------------------------------

test("parseArgs: online e offline válidos", () => {
  const online = exigirExecucao(
    parseArgs(["--fixture", "f.json", "--out", "o.json", "--online"]),
  );
  assert.equal(online.modo, "online");
  assert.equal(online.fixture, "f.json");
  assert.equal(online.out, "o.json");
  assert.equal(online.timeoutMs, undefined);
  assert.equal("rota" in online, false);

  const offline = exigirExecucao(
    parseArgs(["--fixture", "f.json", "--out", "o.json", "--offline", "--timeout-ms", "2500"]),
  );
  assert.equal(offline.modo, "offline");
  assert.equal(offline.timeoutMs, 2500);
});

test("parseArgs: --fixture e --out são obrigatórios", () => {
  assert.match(exigirErro(parseArgs(["--out", "o.json", "--offline"])), /--fixture/);
  assert.match(exigirErro(parseArgs(["--fixture", "f.json", "--offline"])), /--out/);
});

test("parseArgs: exige exatamente um modo", () => {
  assert.match(
    exigirErro(parseArgs(["--fixture", "f.json", "--out", "o.json"])),
    /--online\/--offline/,
  );
  assert.match(
    exigirErro(
      parseArgs(["--fixture", "f.json", "--out", "o.json", "--online", "--offline"]),
    ),
    /--online\/--offline/,
  );
});

test("parseArgs: --rota não existe mais (flag desconhecida)", () => {
  assert.match(
    exigirErro(
      parseArgs(["--fixture", "f.json", "--out", "o.json", "--offline", "--rota", "B"]),
    ),
    /flag desconhecida: --rota/,
  );
  assert.match(
    exigirErro(
      parseArgs(["--fixture", "f.json", "--out", "o.json", "--online", "--rota", "A"]),
    ),
    /flag desconhecida: --rota/,
  );
});

test("parseArgs: flag desconhecida, posicional e valores inválidos", () => {
  assert.match(exigirErro(parseArgs(["--bogus"])), /flag desconhecida/);
  assert.match(exigirErro(parseArgs(["fixtures/rounds.json"])), /posicional/);
  assert.match(
    exigirErro(
      parseArgs(["--fixture", "f.json", "--out", "o.json", "--offline", "--timeout-ms", "0"]),
    ),
    /--timeout-ms/,
  );
  assert.match(
    exigirErro(
      parseArgs(["--fixture", "f.json", "--out", "o.json", "--online", "--timeout-ms", "-1"]),
    ),
    /--timeout-ms/,
  );
  assert.match(
    exigirErro(parseArgs(["--fixture", "f.json", "--out", "o.json", "--offline", "--fixture"])),
    /falta valor/,
  );
  assert.match(
    exigirErro(
      parseArgs(["--fixture", "f.json", "--out", "o.json", "--online", "--timeout-ms", "600001"]),
    ),
    /--timeout-ms/,
  );
  const noTeto = exigirExecucao(
    parseArgs(["--fixture", "f.json", "--out", "o.json", "--online", "--timeout-ms", "600000"]),
  );
  assert.equal(noTeto.timeoutMs, 600000);
  const minimo = exigirExecucao(
    parseArgs(["--fixture", "f.json", "--out", "o.json", "--online", "--timeout-ms", "1"]),
  );
  assert.equal(minimo.timeoutMs, 1);
});

test("parseArgs: --help vence as obrigatoriedades", () => {
  const resultado = parseArgs(["--help"]);
  assert.equal(resultado.ok, true);
  assert.equal(resultado.ok && resultado.opcoes.ajuda, true);
});

// --- opções do Resolver -----------------------------------------------------

test("opcoesResolverPara: só cache e timeout opcional", () => {
  const cache = new CacheResolver(new MemoryStorage());
  const base = { ajuda: false as const, fixture: "f.json", out: "o.json" };

  const online = opcoesResolverPara({ ...base, modo: "online" }, cache);
  assert.deepEqual(online, { cache });

  const offline = opcoesResolverPara(
    { ...base, modo: "offline", timeoutMs: 5000 },
    cache,
  );
  assert.deepEqual(offline, { cache, timeoutMs: 5000 });
});

// --- haversine -------------------------------------------------------------

test("haversineM: mesmo ponto = 0", () => {
  assert.equal(haversineM(GT_8GZC.lat, GT_8GZC.lng, GT_8GZC.lat, GT_8GZC.lng), 0);
});

test("haversineM: 1e-5° de latitude ≈ 1.112 m", () => {
  const d = haversineM(0, 0, 1e-5, 0);
  assert.ok(Math.abs(d - 1.112) < 0.001, `d=${d}`);
});

test("haversineM: par 8gzc (ground truth x rota B) ≈ 4.1 m", () => {
  const d = haversineM(GT_8GZC.lat, GT_8GZC.lng, ROTA_B_8GZC.lat, ROTA_B_8GZC.lng);
  assert.ok(Math.abs(d - 4.1) < 0.2, `d=${d}`);
});

// --- ground truth ----------------------------------------------------------

test("ground truth: wrapper keyless válido", (t) => {
  const dir = dirTemp(t);
  escreverRaw(dir, PANO_8GZC, { ...GT_8GZC });
  const gt = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(gt.motivo, null);
  assert.ok(gt.gt);
  assert.equal(gt.gt.presente, true);
  assert.equal(gt.gt.sha_ok, true);
  assert.equal(gt.gt.lat, GT_8GZC.lat);
  assert.equal(gt.gt.lng, GT_8GZC.lng);
  assert.equal(gt.gt.recorded_at, "2026-12-16T12:00:00Z");
  assert.ok(typeof gt.bodyRaw === "string");

  // Sem panoIdEsperado não valida o campo panoId do wrapper.
  const semEsperado = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`));
  assert.equal(semEsperado.motivo, null);
});

test("ground truth: sha errado -> sha_invalido", (t) => {
  const dir = dirTemp(t);
  escreverRaw(dir, PANO_8GZC, { ...GT_8GZC, shaOverride: "0".repeat(64) });
  const gt = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(gt.motivo, "sha_invalido");
  assert.ok(gt.gt);
  assert.equal(gt.gt.sha_ok, false);
});

test("ground truth: http_status != 200 ou fonte errada -> corpo_invalido", (t) => {
  const dir = dirTemp(t);
  escreverRaw(dir, PANO_8GZC, { ...GT_8GZC, httpStatus: 500 });
  const gtStatus = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(gtStatus.motivo, "corpo_invalido");
  assert.ok(gtStatus.gt);
  assert.equal(gtStatus.gt.sha_ok, true);
  assert.equal(gtStatus.gt.lat, GT_8GZC.lat);

  escreverRaw(dir, PANO_8GZC, { ...GT_8GZC, fonte: "manual" });
  const gtFonte = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(gtFonte.motivo, "corpo_invalido");
  assert.ok(gtFonte.gt);
  assert.equal(gtFonte.gt.lat, GT_8GZC.lat);
});

test("ground truth: panoId do wrapper divergente do esperado -> corpo_invalido", (t) => {
  const dir = dirTemp(t);
  escreverRaw(dir, PANO_8GZC, { ...GT_8GZC, panoIdWrapper: "1B5eQeo_WrfGr4lLaZpoug" });
  const gt = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(gt.motivo, "corpo_invalido");
  assert.ok(gt.gt);
  assert.equal(gt.gt.sha_ok, true);
});

test("ground truth: body_raw ausente -> corpo_invalido sem bodyRaw", (t) => {
  const dir = dirTemp(t);
  escreverRaw(dir, PANO_8GZC, { ...GT_8GZC, semBodyRaw: true });
  const gt = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(gt.motivo, "corpo_invalido");
  assert.equal(gt.bodyRaw, null);
  assert.ok(gt.gt);
  assert.equal(gt.gt.sha_ok, false);
});

test("ground truth: body_raw sem coordenadas (shape da rota B ausente) -> corpo_invalido", (t) => {
  const dir = dirTemp(t);
  const bodyInvalido = ")]}'\n" + JSON.stringify([[0], [[[2], [2, PANO_8GZC], null]]]);
  escreverRaw(dir, PANO_8GZC, { body: bodyInvalido });
  const gt = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(gt.motivo, "corpo_invalido");
  assert.ok(gt.gt);
  assert.equal(gt.gt.sha_ok, true);
  assert.equal(gt.gt.lat, null);
  assert.equal(gt.gt.lng, null);
});

test("ground truth: JSON quebrado -> corpo_invalido; ausente -> raw_ausente", (t) => {
  const dir = dirTemp(t);
  mkdirSync(join(dir, "raw"), { recursive: true });
  writeFileSync(join(dir, "raw", `${PANO_8GZC}.json`), "{oops", "utf8");
  const quebrado = carregarGroundTruth(join(dir, "raw", `${PANO_8GZC}.json`), PANO_8GZC);
  assert.equal(quebrado.motivo, "corpo_invalido");
  assert.equal(quebrado.bodyRaw, null);

  const ausente = carregarGroundTruth(join(dir, "raw", "nao-existe.json"), PANO_8GZC);
  assert.equal(ausente.motivo, "raw_ausente");
  assert.equal(ausente.gt, null);
  assert.equal(ausente.bodyRaw, null);
});

test("resolverCaminhoRaw: rejeita '..', absoluto fora da fixture e raw vazio", (t) => {
  const dir = dirTemp(t);
  assert.equal(resolverCaminhoRaw(dir, PANO_8GZC).ok, true);
  const comPontoPonto = resolverCaminhoRaw(dir, PANO_8GZC, "..\\fora.json");
  assert.equal(comPontoPonto.ok, false);
  const absolutoFora = resolverCaminhoRaw(dir, PANO_8GZC, join(dir, "..", "fora.json"));
  assert.equal(absolutoFora.ok, false);
  const vazio = resolverCaminhoRaw(dir, PANO_8GZC, "");
  assert.equal(vazio.ok, false);
  const soEspacos = resolverCaminhoRaw(dir, PANO_8GZC, "   ");
  assert.equal(soEspacos.ok, false);
});

test("carregarReveals: lê reveals válidos, ignora ausente/inválido", (t) => {
  const dir = dirTemp(t);
  assert.equal(carregarReveals(dir).size, 0);

  writeFileSync(join(dir, "reveals.json"), "{oops", "utf8");
  assert.equal(carregarReveals(dir).size, 0);

  writeFileSync(join(dir, "reveals.json"), JSON.stringify({ v: 1, reveals: "x" }), "utf8");
  assert.equal(carregarReveals(dir).size, 0);

  writeFileSync(
    join(dir, "reveals.json"),
    JSON.stringify({
      v: 1,
      fonte: "teste",
      reveals: [
        { panoId: PANO_8GZC, lat: GT_8GZC.lat, lng: GT_8GZC.lng, pais: "RW", origem: "x", ts: "t" },
        { panoId: "curto", lat: 0, lng: 0 },
        { panoId: panoN(1), lat: "x", lng: 0 },
        { panoId: panoN(2), lat: 0, lng: 999 },
      ],
    }),
    "utf8",
  );
  const reveals = carregarReveals(dir);
  assert.equal(reveals.size, 1);
  assert.deepEqual(reveals.get(PANO_8GZC), { lat: GT_8GZC.lat, lng: GT_8GZC.lng });
});

test("runCli: fixture com raw vazio -> exit 2 com erro claro", async (t) => {
  const dir = dirTemp(t);
  const fixture = criarFixture(dir, [{ panoId: panoN(0), raw: "" }]);
  let stderr = "";
  const codigo = await runCli(
    ["--fixture", fixture, "--out", join(dir, "x.json"), "--offline"],
    { escreverSaida: () => {}, escreverErro: (texto) => { stderr += texto; } },
  );
  assert.equal(codigo, 2);
  assert.match(stderr, /raw de pano00A+ está vazio/);
});

test("runCli: raw com traversal '..' -> exit 2", async (t) => {
  const dir = dirTemp(t);
  const fixture = criarFixture(dir, [{ panoId: panoN(0), raw: "..\\fora.json" }]);
  let stderr = "";
  const codigo = await runCli(
    ["--fixture", fixture, "--out", join(dir, "x.json"), "--offline"],
    { escreverSaida: () => {}, escreverErro: (texto) => { stderr += texto; } },
  );
  assert.equal(codigo, 2);
  assert.match(stderr, /"\.\."/);
});

// --- execução offline ------------------------------------------------------

test("offline: 10 panos válidos -> exit 0, 10 aceitos, erro_m 0 e manifest", async (t) => {
  const dir = dirTemp(t);
  const panos: Array<{ panoId: string }> = [];
  for (let i = 0; i < 10; i += 1) {
    const panoId = panoN(i);
    const { lat, lng } = coordenadas(i);
    escreverRaw(dir, panoId, { lat, lng });
    panos.push({ panoId });
  }
  const fixture = criarFixture(dir, panos);
  const out = join(dir, "saida", "resolver-10.json");

  let stdout = "";
  let stderr = "";
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
    escreverSaida: (texto) => {
      stdout += texto;
    },
    escreverErro: (texto) => {
      stderr += texto;
    },
    fetchImpl: () => {
      throw new Error("offline não deve usar o fetchImpl online");
    },
  });

  assert.equal(stderr, "");
  assert.equal(codigo, 0);

  const doc = lerSaida(out);
  assert.equal(doc.v, 1);
  assert.equal(doc.modo, "offline");
  assert.equal("rota" in doc, false);
  assert.equal(doc.fixture, fixture);
  assert.equal(doc.total, 10);
  assert.equal(doc.resolvidos, 10);
  assert.equal(doc.aceitos, 10);
  assert.equal(doc.aceite, true);
  assert.equal(doc.criterio, CRITERIO_ESPERADO);
  assert.ok(doc.p50_latencia_ms !== null);
  assert.equal(typeof doc.p50_latencia_ms, "number");

  for (const [i, linha] of doc.panos.entries()) {
    const { lat, lng } = coordenadas(i);
    assert.equal(linha.reqId, i + 1);
    assert.equal(linha.panoId, panoN(i));
    assert.equal(linha.ok, true);
    assert.equal(linha.erro, null);
    assert.equal(linha.fonte, "keyless-rpc");
    assert.equal(linha.status, "OK");
    assert.equal(linha.cache, "miss");
    assert.equal(linha.confianca, 0.9);
    assert.equal(linha.lat, lat);
    assert.equal(linha.lng, lng);
    assert.equal(linha.lat_6, Math.round(lat * 1e6) / 1e6);
    assert.equal(linha.lng_6, Math.round(lng * 1e6) / 1e6);
    assert.equal(linha.erro_m, 0);
    assert.equal(linha.erro_m_lt_1m, true);
    assert.equal(linha.erro_vs_reveal_m, null);
    assert.equal(linha.aceito, true);
    assert.equal(linha.motivo, null);
    assert.ok(linha.gt);
    assert.equal(linha.gt.presente, true);
    assert.equal(linha.gt.sha_ok, true);
  }

  assert.match(
    stdout,
    /\[1\] pano00A+ ok=true fonte=keyless-rpc erro=- erro_m=0\.00 latencia_ms=\d+ reveal_m=-/,
  );
  assert.match(stdout, /TOTAL=10 resolvidos=10 aceitos=10 aceite=true p50_latencia_ms=/);

  const manifest = readFileSync(join(dir, "saida", "manifest.jsonl"), "utf8").trim().split("\n");
  assert.equal(manifest.length, 1);
  const ultima = manifest.at(-1);
  assert.ok(ultima !== undefined);
  const entrada = JSON.parse(ultima) as Record<string, unknown>;
  const buf = readFileSync(out);
  assert.equal(entrada.arquivo, out);
  assert.equal(entrada.sha256, createHash("sha256").update(buf).digest("hex"));
  assert.equal(entrada.bytes, buf.length);
  assert.equal(entrada.modo, "offline");
  assert.equal(entrada.total, 10);
  assert.equal(entrada.resolvidos, 10);
  assert.equal(entrada.aceitos, 10);
  assert.equal(entrada.aceite, true);

  // Uma linha por execução no manifest.
  const out2 = join(dir, "saida", "resolver-10b.json");
  const codigo2 = await runCli(["--fixture", fixture, "--out", out2, "--offline"], {
    escreverSaida: () => {},
    escreverErro: () => {},
  });
  assert.equal(codigo2, 0);
  const manifest2 = readFileSync(join(dir, "saida", "manifest.jsonl"), "utf8").trim().split("\n");
  assert.equal(manifest2.length, 2);
});

test("offline: 2 panos resolvidos não bastam para o aceite (total >= 10)", async (t) => {
  const dir = dirTemp(t);
  const panos: Array<{ panoId: string }> = [];
  for (let i = 0; i < 2; i += 1) {
    const panoId = panoN(i);
    const { lat, lng } = coordenadas(i);
    escreverRaw(dir, panoId, { lat, lng });
    panos.push({ panoId });
  }
  const fixture = criarFixture(dir, panos);
  const out = join(dir, "resolver-2.json");

  const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
    escreverSaida: () => {},
    escreverErro: () => {},
  });

  const doc = lerSaida(out);
  assert.equal(doc.total, 2);
  assert.equal(doc.aceitos, 2);
  assert.equal(doc.aceite, false);
  assert.equal(codigo, 1);
});

test("offline: pano sem raw não chama o resolver e sai com raw_ausente", async (t) => {
  const dir = dirTemp(t);
  const panoId = panoN(0);
  const fixture = criarFixture(dir, [{ panoId }]);
  const out = join(dir, "resolver-sem-raw.json");

  const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
    escreverSaida: () => {},
    escreverErro: () => {},
  });

  const doc = lerSaida(out);
  const linha = doc.panos[0];
  assert.ok(linha);
  assert.equal(linha.ok, false);
  assert.equal(linha.erro, null);
  assert.equal(linha.latencia_ms, null);
  assert.equal(linha.erro_vs_reveal_m, null);
  assert.equal(linha.aceito, false);
  assert.equal(linha.motivo, "raw_ausente");
  assert.equal(linha.gt, null);
  assert.equal(doc.resolvidos, 0);
  assert.equal(codigo, 1);
});

test("offline: raw com sha inválido não aceita", async (t) => {
  const dir = dirTemp(t);
  const panoId = panoN(0);
  escreverRaw(dir, panoId, { ...GT_8GZC, shaOverride: "f".repeat(64) });
  const fixture = criarFixture(dir, [{ panoId }]);
  const out = join(dir, "resolver-sha.json");

  const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
    escreverSaida: () => {},
    escreverErro: () => {},
  });

  const linha = lerSaida(out).panos[0];
  assert.ok(linha);
  assert.equal(linha.ok, true);
  assert.equal(linha.fonte, "keyless-rpc");
  assert.equal(linha.aceito, false);
  assert.equal(linha.motivo, "sha_invalido");
  assert.equal(linha.erro_m, null);
  assert.equal(codigo, 1);
});

test("offline: raw com wrapper inválido (http_status != 200, fonte, panoId) não aceita", async (t) => {
  const casos: Array<{ nome: string; opcoes: OpcoesRaw }> = [
    { nome: "http_status", opcoes: { ...GT_8GZC, httpStatus: 500 } },
    { nome: "fonte", opcoes: { ...GT_8GZC, fonte: "manual" } },
    { nome: "panoId", opcoes: { ...GT_8GZC, panoIdWrapper: panoN(9) } },
  ];
  for (const caso of casos) {
    const dir = dirTemp(t);
    const panoId = panoN(0);
    escreverRaw(dir, panoId, caso.opcoes);
    const fixture = criarFixture(dir, [{ panoId }]);
    const out = join(dir, `resolver-${caso.nome}.json`);
    const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
      escreverSaida: () => {},
      escreverErro: () => {},
    });
    const linha = lerSaida(out).panos[0];
    assert.ok(linha);
    assert.equal(linha.ok, true, caso.nome);
    assert.equal(linha.aceito, false, caso.nome);
    assert.equal(linha.motivo, "corpo_invalido", caso.nome);
    assert.equal(linha.erro_m, null, caso.nome);
    assert.equal(codigo, 1, caso.nome);
  }
});

test("offline: raw com JSON quebrado não chama o resolver e sai com corpo_invalido", async (t) => {
  const dir = dirTemp(t);
  const panoId = panoN(0);
  mkdirSync(join(dir, "raw"), { recursive: true });
  writeFileSync(join(dir, "raw", `${panoId}.json`), "{quebrado", "utf8");
  const fixture = criarFixture(dir, [{ panoId }]);
  const out = join(dir, "resolver-quebrado.json");
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
    escreverSaida: () => {},
    escreverErro: () => {},
  });
  const linha = lerSaida(out).panos[0];
  assert.ok(linha);
  assert.equal(linha.ok, false);
  assert.equal(linha.erro, null);
  assert.equal(linha.motivo, "corpo_invalido");
  assert.equal(linha.aceito, false);
  assert.equal(codigo, 1);
});

test("online: erro_m >= 1 m em um pano não aceita (limiar < 1.0)", async (t) => {
  const dir = dirTemp(t);
  const panos: Array<{ panoId: string }> = [];
  const respostas = new Map<string, { lat: number; lng: number }>();
  for (let i = 0; i < 10; i += 1) {
    const panoId = panoN(i);
    const { lat, lng } = coordenadas(i);
    escreverRaw(dir, panoId, { lat, lng });
    // Pano 0: resposta ~111 m deslocada da ground truth.
    respostas.set(panoId, { lat: i === 0 ? lat + 0.001 : lat, lng });
    panos.push({ panoId });
  }
  const fixture = criarFixture(dir, panos);
  const out = join(dir, "resolver-desvio.json");
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--online"], {
    escreverSaida: () => {},
    escreverErro: () => {},
    fetchImpl: fakeFetchRotaB(respostas),
  });
  const doc = lerSaida(out);
  assert.equal(doc.total, 10);
  assert.equal(doc.resolvidos, 10);
  assert.equal(doc.aceitos, 9);
  assert.equal(doc.aceite, false);
  assert.equal(codigo, 1);
  const linha0 = doc.panos[0];
  assert.ok(linha0);
  assert.equal(linha0.ok, true);
  assert.equal(linha0.erro_m_lt_1m, false);
  assert.equal(linha0.aceito, false);
  assert.ok((linha0.erro_m ?? 0) > 100);
});

// --- reveals ---------------------------------------------------------------

test("offline: reveals.json preenche erro_vs_reveal_m (2 casas) e stdout reveal_m", async (t) => {
  const dir = dirTemp(t);
  const panos: Array<{ panoId: string }> = [];
  for (let i = 0; i < 10; i += 1) {
    const panoId = panoN(i);
    const { lat, lng } = coordenadas(i);
    escreverRaw(dir, panoId, { lat, lng });
    panos.push({ panoId });
  }
  const c0 = coordenadas(0);
  const c1 = coordenadas(1);
  const reveal1 = { lat: c1.lat + 0.001, lng: c1.lng };
  writeFileSync(
    join(dir, "reveals.json"),
    JSON.stringify({
      v: 1,
      fonte: "teste",
      reveals: [
        { panoId: panoN(0), lat: c0.lat, lng: c0.lng, pais: "RW", origem: "x", ts: "t" },
        { panoId: panoN(1), ...reveal1, pais: "RW", origem: "x", ts: "t" },
      ],
    }),
    "utf8",
  );
  const fixture = criarFixture(dir, panos);
  const out = join(dir, "resolver-reveals.json");
  let stdout = "";
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
    escreverSaida: (texto) => {
      stdout += texto;
    },
    escreverErro: () => {},
  });
  assert.equal(codigo, 0);
  const doc = lerSaida(out);
  assert.equal(doc.panos[0]?.erro_vs_reveal_m, 0);
  const esperado1 = Math.round(haversineM(c1.lat, c1.lng, reveal1.lat, reveal1.lng) * 100) / 100;
  assert.equal(doc.panos[1]?.erro_vs_reveal_m, esperado1);
  assert.ok((doc.panos[1]?.erro_vs_reveal_m ?? 0) > 100);
  for (let i = 2; i < 10; i += 1) {
    assert.equal(doc.panos[i]?.erro_vs_reveal_m, null);
  }
  // Reveal não entra no aceite: continua 10/10.
  assert.equal(doc.aceitos, 10);
  assert.equal(doc.aceite, true);
  assert.match(stdout, /\[1\] pano00A+[^\n]* erro_m=0\.00 [^\n]* reveal_m=0\.00/);
  assert.match(stdout, /\[3\] pano02A+[^\n]* reveal_m=-/);
});

test("offline: reveals.json inválido é ignorado (erro_vs_reveal_m null)", async (t) => {
  const dir = dirTemp(t);
  const panoId = panoN(0);
  const { lat, lng } = coordenadas(0);
  escreverRaw(dir, panoId, { lat, lng });
  writeFileSync(join(dir, "reveals.json"), "{nao-json", "utf8");
  const fixture = criarFixture(dir, [{ panoId }]);
  const out = join(dir, "resolver-reveals-invalido.json");
  let stdout = "";
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--offline"], {
    escreverSaida: (texto) => {
      stdout += texto;
    },
    escreverErro: () => {},
  });
  assert.equal(codigo, 1);
  const linha = lerSaida(out).panos[0];
  assert.equal(linha?.erro_vs_reveal_m, null);
  assert.match(stdout, /reveal_m=-\n/);
});

// --- execução online (fetch fake; nunca rede real) -------------------------

test("online com fetchImpl fake (rota B viva): exit 0, 10/10, erro_m 0", async (t) => {
  const dir = dirTemp(t);
  const panos: Array<{ panoId: string }> = [];
  const respostas = new Map<string, { lat: number; lng: number }>();
  for (let i = 0; i < 10; i += 1) {
    const panoId = panoN(i);
    const { lat, lng } = coordenadas(i);
    escreverRaw(dir, panoId, { lat, lng });
    respostas.set(panoId, { lat, lng });
    panos.push({ panoId });
  }
  const fixture = criarFixture(dir, panos);
  const out = join(dir, "resolver-online.json");
  const chamadas: ChamadaFake[] = [];
  let stdout = "";
  let stderr = "";
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--online"], {
    escreverSaida: (texto) => {
      stdout += texto;
    },
    escreverErro: (texto) => {
      stderr += texto;
    },
    fetchImpl: fakeFetchRotaB(respostas, chamadas),
  });

  assert.equal(stderr, "");
  assert.equal(codigo, 0);

  const doc = lerSaida(out);
  assert.equal(doc.modo, "online");
  assert.equal("rota" in doc, false);
  assert.equal(doc.total, 10);
  assert.equal(doc.resolvidos, 10);
  assert.equal(doc.aceitos, 10);
  assert.equal(doc.aceite, true);
  assert.equal(doc.criterio, CRITERIO_ESPERADO);
  assert.ok(doc.p50_latencia_ms !== null);

  for (const [i, linha] of doc.panos.entries()) {
    const { lat, lng } = coordenadas(i);
    assert.equal(linha.ok, true);
    assert.equal(linha.fonte, "keyless-rpc");
    assert.equal(linha.cache, "miss");
    assert.equal(linha.confianca, 0.9);
    assert.equal(linha.lat, lat);
    assert.equal(linha.lng, lng);
    assert.equal(linha.erro_m, 0);
    assert.equal(linha.erro_m_lt_1m, true);
    assert.equal(linha.erro_vs_reveal_m, null);
    assert.equal(linha.aceito, true);
    assert.equal(linha.motivo, null);
  }

  assert.equal(chamadas.length, 10);
  for (const [i, chamada] of chamadas.entries()) {
    assert.equal(chamada.url, URL_ROTA_B);
    assert.equal(chamada.method, "POST");
    assert.ok(chamada.body.includes(`[[[2,"${panoN(i)}"]]]`), chamada.body);
  }
  assert.match(stdout, /\[1\] pano00A+ ok=true fonte=keyless-rpc erro=- erro_m=0\.00/);
  assert.match(stdout, /TOTAL=10 resolvidos=10 aceitos=10 aceite=true p50_latencia_ms=/);

  // Online também grava o manifest com sha256/bytes do out.
  const manifest = readFileSync(join(dir, "manifest.jsonl"), "utf8").trim().split("\n");
  const entrada = JSON.parse(manifest.at(-1) ?? "{}") as Record<string, unknown>;
  const buf = readFileSync(out);
  assert.equal(entrada.sha256, createHash("sha256").update(buf).digest("hex"));
  assert.equal(entrada.bytes, buf.length);
  assert.equal(entrada.modo, "online");
  assert.equal(entrada.aceite, true);
});

test("online com falha (HTTP 500): erros UPSTREAM, p50 null, exit 1", async (t) => {
  const dir = dirTemp(t);
  const fixture = criarFixture(dir, [{ panoId: panoN(0) }, { panoId: panoN(1) }]);
  const out = join(dir, "resolver-online-erro.json");
  const chamadas: ChamadaFake[] = [];
  let stderr = "";
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--online"], {
    escreverSaida: () => {},
    escreverErro: (texto) => {
      stderr += texto;
    },
    fetchImpl: fakeFetchRotaB(new Map(), chamadas),
  });
  assert.equal(stderr, "");
  assert.equal(codigo, 1);
  assert.equal(chamadas.length, 6, "2 panos x 3 tentativas (inicial + 2 retries UPSTREAM)");

  const doc = lerSaida(out);
  assert.equal(doc.modo, "online");
  assert.equal(doc.total, 2);
  assert.equal(doc.resolvidos, 0);
  assert.equal(doc.aceitos, 0);
  assert.equal(doc.aceite, false);
  assert.equal(doc.p50_latencia_ms, null);
  for (const linha of doc.panos) {
    assert.equal(linha.ok, false);
    assert.equal(linha.erro, "UPSTREAM");
    assert.equal(linha.aceito, false);
    assert.equal(linha.motivo, "resolver_UPSTREAM");
    assert.equal(linha.lat, null);
    assert.equal(linha.erro_vs_reveal_m, null);
    assert.equal(typeof linha.latencia_ms, "number");
  }
});

test("online: pano sem raw ainda resolve, mas não é aceito sem ground truth", async (t) => {
  const dir = dirTemp(t);
  const panoSemRaw = panoN(0);
  const panoComRaw = panoN(1);
  const c1 = coordenadas(1);
  escreverRaw(dir, panoComRaw, c1);
  const fixture = criarFixture(dir, [{ panoId: panoSemRaw }, { panoId: panoComRaw }]);
  const out = join(dir, "resolver-online-sem-raw.json");
  const respostas = new Map<string, { lat: number; lng: number }>([
    [panoSemRaw, { lat: -10, lng: 20 }],
    [panoComRaw, c1],
  ]);
  const codigo = await runCli(["--fixture", fixture, "--out", out, "--online"], {
    escreverSaida: () => {},
    escreverErro: () => {},
    fetchImpl: fakeFetchRotaB(respostas),
  });
  assert.equal(codigo, 1);
  const doc = lerSaida(out);
  assert.equal(doc.resolvidos, 2);
  assert.equal(doc.aceitos, 1);
  assert.equal(doc.aceite, false);

  const linha0 = doc.panos[0];
  assert.ok(linha0);
  assert.equal(linha0.ok, true);
  assert.equal(linha0.fonte, "keyless-rpc");
  assert.equal(linha0.gt, null);
  assert.equal(linha0.motivo, "raw_ausente");
  assert.equal(linha0.erro_m, null);
  assert.equal(linha0.aceito, false);

  const linha1 = doc.panos[1];
  assert.ok(linha1);
  assert.equal(linha1.aceito, true);
  assert.equal(linha1.erro_m, 0);
});

// --- erros de uso na execução ----------------------------------------------

test("runCli: flag desconhecida e --rota -> exit 2 com stderr curto", async (t) => {
  const dir = dirTemp(t);
  const fixture = criarFixture(dir, []);
  const out = join(dir, "x.json");

  let stderr = "";
  const codigo = await runCli(
    ["--fixture", fixture, "--out", out, "--offline", "--rota", "B"],
    { escreverSaida: () => {}, escreverErro: (texto) => { stderr += texto; } },
  );
  assert.equal(codigo, 2);
  assert.match(stderr, /flag desconhecida: --rota/);
  assert.ok(stderr.length < 200);

  stderr = "";
  const codigo2 = await runCli(["--nope"], {
    escreverSaida: () => {},
    escreverErro: (texto) => {
      stderr += texto;
    },
  });
  assert.equal(codigo2, 2);
  assert.match(stderr, /flag desconhecida/);
});

test("runCli: --timeout-ms fora da faixa (0 e 600001) -> exit 2", async (t) => {
  const dir = dirTemp(t);
  const fixture = criarFixture(dir, []);
  const out = join(dir, "x.json");
  for (const valor of ["0", "600001"]) {
    let stderr = "";
    const codigo = await runCli(
      ["--fixture", fixture, "--out", out, "--offline", "--timeout-ms", valor],
      { escreverSaida: () => {}, escreverErro: (texto) => { stderr += texto; } },
    );
    assert.equal(codigo, 2);
    assert.match(stderr, /--timeout-ms inválido/);
  }
});

test("runCli: fixture inexistente -> exit 2", async (t) => {
  const dir = dirTemp(t);
  let stderr = "";
  const codigo = await runCli(
    ["--fixture", join(dir, "nao-existe.json"), "--out", join(dir, "x.json"), "--offline"],
    { escreverSaida: () => {}, escreverErro: (texto) => { stderr += texto; } },
  );
  assert.equal(codigo, 2);
  assert.match(stderr, /fixture/);
});

test("runCli: --help -> exit 0 com uso em stdout (sem --rota)", async () => {
  let stdout = "";
  const codigo = await runCli(["--help"], {
    escreverSaida: (texto) => {
      stdout += texto;
    },
    escreverErro: () => {},
  });
  assert.equal(codigo, 0);
  assert.match(stdout, /Uso: npm run test:resolver/);
  assert.match(stdout, /--fixture/);
  assert.match(stdout, /--out/);
  assert.match(stdout, /--online \| --offline/);
  assert.match(stdout, /--timeout-ms/);
  assert.match(stdout, /--help/);
  assert.doesNotMatch(stdout, /--rota/);
});
