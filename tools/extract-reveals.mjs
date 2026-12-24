#!/usr/bin/env node
// Extrai os reveals reais (lat/lng pos-reveal) das capturas CDP e grava
// fixtures/rounds/reveals.json para os panoIds de fixtures/rounds/rounds.json.
//
// Uso:
//   node tools/extract-reveals.mjs
//
// Somente leitura sobre evidence/; deterministico; sem rede.
// Um reveal so e aceito em frame pos-reveal (hasProcessedRoundTimeout === true
// ou code DuelRoundTimedOut) com panorama de coordenada real (fora do
// placeholder 37.826655,-122.42289) e lat/lng finitas.

import { createReadStream, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROUNDS_PATH = path.join(ROOT, "fixtures", "rounds", "rounds.json");
const REVEALS_PATH = path.join(ROOT, "fixtures", "rounds", "reveals.json");
const CAPTURES = [
  "evidence/2026-12-16/cdp-net.jsonl",
  "evidence/2026-12-16/fase1-match/cdp-net.jsonl",
];
const FONTE = CAPTURES.join("; ");

const PLACEHOLDER_LAT = 37.826655;
const PLACEHOLDER_LNG = -122.42289;
const PANO_ID_RE = /^[A-Za-z0-9_-]{22}$/;

function decodePanoId(valor) {
  if (typeof valor !== "string") return null;
  if (PANO_ID_RE.test(valor)) return valor;
  if (/^[0-9a-fA-F]{44}$/.test(valor)) {
    const s = Buffer.from(valor, "hex").toString("utf8");
    return PANO_ID_RE.test(s) ? s : null;
  }
  return null;
}

function isPlaceholderPano(p) {
  if (!p) return false;
  const lat = Number(p.lat);
  const lng = Number(p.lng);
  const latOk = Number.isFinite(lat) && Math.abs(lat - PLACEHOLDER_LAT) < 1e-4;
  const lngOk = Number.isFinite(lng) && Math.abs(lng - PLACEHOLDER_LNG) < 1e-4;
  const ccOk = !p.countryCode || p.countryCode === "";
  return latOk && lngOk && ccOk;
}

function isRealPano(p) {
  if (!p) return false;
  const lat = Number(p.lat);
  const lng = Number(p.lng);
  const latReal = Number.isFinite(lat) && Math.abs(lat - PLACEHOLDER_LAT) >= 1e-4;
  const lngReal = Number.isFinite(lng) && Math.abs(lng - PLACEHOLDER_LNG) >= 1e-4;
  const ccReal = typeof p.countryCode === "string" && p.countryCode !== "";
  return latReal || lngReal || ccReal;
}

function getDuelState(p) {
  if (!p || typeof p !== "object") return null;
  const cands = [p.duel && p.duel.state, p.duelState, p.state];
  for (const c of cands) if (c && Array.isArray(c.rounds)) return c;
  return null;
}

function normalizarPais(cc) {
  return typeof cc === "string" && /^[A-Za-z]{2}$/.test(cc) ? cc.toUpperCase() : null;
}

async function extrairCaptura(relPath, panosAlvo) {
  const absPath = path.join(ROOT, relPath);
  const rl = createInterface({
    input: createReadStream(absPath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });
  const rounds = new Map(); // gameId|roundNumber -> { panoId, reveal }
  let framesWs = 0;
  let linhas = 0;

  for await (const line of rl) {
    linhas++;
    if (!line) continue;
    let e;
    try {
      e = JSON.parse(line);
    } catch {
      continue;
    }
    if (!e || e.type !== "ws" || typeof e.payload !== "string") continue;
    let p;
    try {
      p = JSON.parse(e.payload);
    } catch {
      continue;
    }
    const st = getDuelState(p);
    if (!st) continue;
    framesWs++;
    const code = typeof p.code === "string" ? p.code : "";
    const gameId = typeof st.gameId === "string" ? st.gameId : "(sem-gameId)";
    for (const r of st.rounds) {
      if (!r || typeof r.roundNumber !== "number") continue;
      const key = `${gameId}|${r.roundNumber}`;
      let rec = rounds.get(key);
      if (!rec) {
        rec = { panoId: null, reveal: null };
        rounds.set(key, rec);
      }
      const pano = r.panorama;
      const panoIdFrame = pano ? decodePanoId(pano.panoId) : null;
      if (panoIdFrame) rec.panoId = panoIdFrame;
      if (rec.reveal || !pano) continue;
      const posReveal = r.hasProcessedRoundTimeout === true || code === "DuelRoundTimedOut";
      const lat = Number(pano.lat);
      const lng = Number(pano.lng);
      if (
        !posReveal ||
        isPlaceholderPano(pano) ||
        !isRealPano(pano) ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng)
      ) {
        continue;
      }
      const panoId = panoIdFrame ?? rec.panoId;
      if (!panoId || !panosAlvo.has(panoId)) continue;
      rec.reveal = {
        panoId,
        lat,
        lng,
        pais: normalizarPais(pano.countryCode),
        origem: relPath,
        ts: typeof e.ts === "string" ? e.ts : null,
      };
      rec.panoId = panoId;
    }
  }

  const reveals = new Map();
  for (const rec of rounds.values()) {
    if (rec.reveal && !reveals.has(rec.reveal.panoId)) {
      reveals.set(rec.reveal.panoId, rec.reveal);
    }
  }
  return { relPath, linhas, framesWs, rounds: rounds.size, reveals };
}

async function main() {
  const fixture = JSON.parse(await readFile(ROUNDS_PATH, "utf8"));
  if (!fixture || !Array.isArray(fixture.panos)) {
    throw new Error("fixture invalida: campo 'panos' ausente");
  }
  const panos = fixture.panos.map((p) => p.panoId);
  const panosAlvo = new Set(panos);

  const porPano = new Map();
  const resumos = [];
  for (const relPath of CAPTURES) {
    const res = await extrairCaptura(relPath, panosAlvo);
    resumos.push(res);
    for (const [panoId, rev] of res.reveals) {
      if (!porPano.has(panoId)) porPano.set(panoId, rev);
    }
  }

  const reveals = [];
  for (const panoId of panos) {
    const rev = porPano.get(panoId);
    if (rev) reveals.push(rev);
  }

  const linhas = [];
  linhas.push("{");
  linhas.push(`  "v": 1,`);
  linhas.push(`  "fonte": ${JSON.stringify(FONTE)},`);
  linhas.push(`  "reveals": [`);
  reveals.forEach((rev, i) => {
    const item = {
      panoId: rev.panoId,
      lat: rev.lat,
      lng: rev.lng,
      pais: rev.pais,
      origem: rev.origem,
      ts: rev.ts,
    };
    linhas.push(`    ${JSON.stringify(item)}${i === reveals.length - 1 ? "" : ","}`);
  });
  linhas.push("  ]");
  linhas.push("}");
  const conteudo = `${linhas.join("\n")}\n`;
  writeFileSync(REVEALS_PATH, conteudo, "utf8");

  for (const res of resumos) {
    console.log(
      `${res.relPath}: linhas=${res.linhas} rodadas=${res.rounds} reveals-em-panos[]=${res.reveals.size}`,
    );
  }
  console.log(`panos[] com reveal: ${reveals.length}/${panos.length}`);
  for (const panoId of panos) {
    const rev = porPano.get(panoId);
    if (rev) {
      console.log(
        `  OK ${panoId} lat=${rev.lat} lng=${rev.lng} pais=${rev.pais ?? "-"} origem=${rev.origem} ts=${rev.ts}`,
      );
    } else {
      console.log(`  SEM-REVEAL ${panoId}`);
    }
  }
  console.log(`escrito: fixtures/rounds/reveals.json (${Buffer.byteLength(conteudo, "utf8")} bytes)`);
  return 0;
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    process.stderr.write(`erro: ${err?.message ?? err}\n`);
    process.exitCode = 1;
  },
);
