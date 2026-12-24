#!/usr/bin/env node
// Coletor keyless das fixtures de rodada: grava a resposta crua da rota B
// (GetMetadata, RPC interno do Maps; sem key) em fixtures/rounds/raw/<panoId>.json.
//
// Uso:
//   node tools/record-fixtures.mjs [--fixture fixtures/rounds/rounds.json] [--dry-run] [--help]

import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_FIXTURE = path.join(ROOT, "fixtures", "rounds", "rounds.json");
const ENDPOINT =
  "https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata";
const HEADERS = {
  "content-type": "application/json+protobuf",
  "x-user-agent": "grpc-web-javascript/0.1",
  Referer: "https://www.google.com/maps/",
};
const TIMEOUT_MS = 10000;
const RETRY_BACKOFF_MS = 1000;

const USAGE = `Uso: node tools/record-fixtures.mjs [opcoes]

Opcoes:
  --fixture <caminho>  rounds.json de entrada (default: fixtures/rounds/rounds.json)
  --dry-run            nao faz rede nem grava; lista as saidas raw/<panoId>.json
  --help               mostra esta ajuda

Rota B (GetMetadata) sem key; a unica entrada e o rounds.json.
`;

function parseArgs(argv) {
  const opts = { fixture: DEFAULT_FIXTURE, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--fixture") {
      const value = argv[++i];
      if (!value) {
        throw new Error("--fixture exige um caminho");
      }
      opts.fixture = path.resolve(process.cwd(), value);
    } else {
      throw new Error(`argumento desconhecido: ${arg}`);
    }
  }
  return opts;
}

const PANO_ID_RE = /^[A-Za-z0-9_-]{22}$/;

function isInside(baseDir, target) {
  const rel = path.relative(baseDir, target);
  return rel !== "" && !path.isAbsolute(rel) && rel.split(path.sep)[0] !== "..";
}

function validatePano(pano, fixtureDir, index) {
  const where = `pano[${index}]`;
  if (!pano || typeof pano !== "object") {
    throw new Error(`${where}: objeto ausente`);
  }
  if (typeof pano.panoId !== "string" || !PANO_ID_RE.test(pano.panoId)) {
    throw new Error(`${where}: panoId invalido`);
  }
  const rawPath = pano.raw;
  if (typeof rawPath !== "string" || rawPath.trim() === "") {
    throw new Error(`${where} (${pano.panoId}): raw vazio`);
  }
  if (path.isAbsolute(rawPath)) {
    throw new Error(`${where} (${pano.panoId}): raw absoluto`);
  }
  if (rawPath.split(/[\\/]/).includes("..")) {
    throw new Error(`${where} (${pano.panoId}): raw com '..'`);
  }
  const outPath = path.resolve(fixtureDir, rawPath);
  if (!isInside(fixtureDir, outPath)) {
    throw new Error(`${where} (${pano.panoId}): raw fora da fixture`);
  }
  const normalizedRaw = rawPath.split(/[\\/]/).join("/");
  const expectedRaw = `raw/${pano.panoId}.json`;
  const relPath = path.relative(fixtureDir, outPath);
  if (relPath.split(path.sep)[0] !== "raw" || normalizedRaw !== expectedRaw) {
    throw new Error(`${where} (${pano.panoId}): raw deve ser ${expectedRaw} dentro de raw/`);
  }
}

function loadFixture(fixturePath) {
  const raw = fs.readFileSync(fixturePath, "utf8");
  const parsed = JSON.parse(raw);
  if (!parsed || !Array.isArray(parsed.panos)) {
    throw new Error("fixture invalida: campo 'panos' ausente");
  }
  const fixtureDir = path.dirname(fixturePath);
  parsed.panos.forEach((pano, index) => validatePano(pano, fixtureDir, index));
  return parsed;
}

function sha256Hex(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function buildRequestBody(panoId) {
  return (
    `[["apiv3",null,null,null,"US",null,null,null,null,null,[[0]]],["en","US"],` +
    `[[[2,${JSON.stringify(panoId)}]]],[6]]`
  );
}

function stripXssi(texto) {
  const t = texto.trimStart();
  if (!t.startsWith(")]}'")) return texto;
  const quebra = t.indexOf("\n");
  if (quebra !== -1) return t.slice(quebra + 1);
  return t.slice(4).replace(/^,\s*/, "");
}

function pegarIndice(valor, indices) {
  let atual = valor;
  for (const i of indices) {
    if (!Array.isArray(atual)) return undefined;
    atual = atual[i];
  }
  return atual;
}

function analisarResposta(bodyRaw) {
  let json;
  try {
    json = JSON.parse(stripXssi(bodyRaw));
  } catch {
    return { ok: false, motivo: "json invalido" };
  }
  const coord = pegarIndice(json, [1, 0, 5, 0, 1, 0]);
  if (!Array.isArray(coord)) {
    return { ok: false, motivo: "coords ausentes" };
  }
  const lat = coord[2];
  const lng = coord[3];
  if (
    typeof lat !== "number" ||
    !Number.isFinite(lat) ||
    typeof lng !== "number" ||
    !Number.isFinite(lng)
  ) {
    return { ok: false, motivo: "coords invalidas" };
  }
  const tokenPais = pegarIndice(json, [1, 0, 5, 0, 1, 4]);
  const pais = typeof tokenPais === "string" && /^[A-Z]{2}$/.test(tokenPais) ? tokenPais : null;
  return { ok: true, lat, lng, pais };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tentarFetch(panoId) {
  const requestBody = buildRequestBody(panoId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: HEADERS,
      body: requestBody,
      signal: controller.signal,
    });
    const bodyRaw = await res.text();
    return { ok: true, status: res.status, bodyRaw, requestBody };
  } catch (err) {
    const motivo = controller.signal.aborted
      ? `timeout ${TIMEOUT_MS / 1000}s`
      : `rede: ${err?.message ?? err}`;
    return { ok: false, status: 0, motivo, requestBody };
  } finally {
    clearTimeout(timer);
  }
}

function deveRetentar(status) {
  return status === 429 || (status >= 500 && status <= 599);
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    process.stderr.write(`${err.message}\n${USAGE}`);
    return 2;
  }

  if (opts.help) {
    process.stdout.write(USAGE);
    return 0;
  }

  let fixture;
  try {
    fixture = loadFixture(opts.fixture);
  } catch (err) {
    process.stderr.write(`fixture ilegivel (${opts.fixture}): ${err.message}\n`);
    return 1;
  }

  const fixtureDir = path.dirname(opts.fixture);

  if (opts.dryRun) {
    for (const pano of fixture.panos) {
      process.stdout.write(`DRY-RUN raw/${pano.panoId}.json\n`);
    }
    return 0;
  }

  let failures = 0;
  for (const pano of fixture.panos) {
    let attempt = await tentarFetch(pano.panoId);
    if (attempt.ok && deveRetentar(attempt.status)) {
      await sleep(RETRY_BACKOFF_MS);
      attempt = await tentarFetch(pano.panoId);
    }

    if (!attempt.ok) {
      process.stdout.write(`FALHA ${pano.panoId} http=${attempt.status} ${attempt.motivo}\n`);
      failures++;
      continue;
    }
    if (attempt.status !== 200) {
      process.stdout.write(`FALHA ${pano.panoId} http=${attempt.status} http nao-200\n`);
      failures++;
      continue;
    }
    const parsed = analisarResposta(attempt.bodyRaw);
    if (!parsed.ok) {
      process.stdout.write(`FALHA ${pano.panoId} http=${attempt.status} ${parsed.motivo}\n`);
      failures++;
      continue;
    }

    const wireBytes = Buffer.byteLength(attempt.bodyRaw, "utf8");
    const record = {
      v: 1,
      panoId: pano.panoId,
      fonte: "keyless-rpc",
      recorded_at: new Date().toISOString(),
      endpoint: ENDPOINT,
      request_body: attempt.requestBody,
      http_status: attempt.status,
      wire_bytes: wireBytes,
      body_sha256: sha256Hex(attempt.bodyRaw),
      pais: parsed.pais,
      body_raw: attempt.bodyRaw,
    };

    const outPath = path.resolve(fixtureDir, pano.raw);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, `${JSON.stringify(record)}\n`, "utf8");
    process.stdout.write(
      `OK ${pano.panoId} ${attempt.status} ${wireBytes}B pais=${parsed.pais ?? "-"}\n`,
    );
  }

  return failures === 0 ? 0 : 1;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    process.stderr.write(`erro inesperado: ${err?.message ?? err}\n`);
    process.exitCode = 1;
  },
);
