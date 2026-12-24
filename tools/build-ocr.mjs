#!/usr/bin/env node
/**
 * Monta o runtime OCR local embutido em `dist/ocr/`.
 *
 * - `runtime.cjs`: tesseract.js (Apache-2.0) empacotado pelo esbuild (Node).
 * - `worker.cjs`: worker thread do tesseract.js com o core WASM SIMD LSTM
 *   fixado (um unico par JS+WASM, sem depender de node_modules no runtime).
 * - `tesseract-core-simd-lstm.wasm` + `eng.traineddata.gz` + `por.traineddata.gz`.
 *
 * Tudo sai de devDependencies; o pacote final leva apenas `dist/`. Sem rede.
 */
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NM = path.join(RAIZ, "node_modules");
const SAIDA = path.join(RAIZ, "dist", "ocr");

function exigir(rel) {
  const abs = path.join(NM, rel);
  if (!existsSync(abs)) throw new Error(`dependencia ausente para OCR embutido: node_modules/${rel} (rode npm install)`);
  return abs;
}

function sha256(abs) {
  return createHash("sha256").update(readFileSync(abs)).digest("hex");
}

const TESSERACT = exigir("tesseract.js/package.json");
const TESSERACT_DIR = path.dirname(TESSERACT);
const CORE_DIR = path.dirname(exigir("tesseract.js-core/package.json"));
const CORE_JS = path.join(CORE_DIR, "tesseract-core-simd-lstm.js");
const CORE_WASM = path.join(CORE_DIR, "tesseract-core-simd-lstm.wasm");
exigir("tesseract.js-core/tesseract-core-simd-lstm.js");
exigir("tesseract.js-core/tesseract-core-simd-lstm.wasm");

mkdirSync(SAIDA, { recursive: true });

const fixarCore = {
  name: "fixar-core-simd-lstm",
  setup(b) {
    b.onResolve({ filter: /^tesseract\.js-core\/tesseract-core/ }, () => ({ path: CORE_JS }));
  },
};

// Runtime principal (createWorker/PSM/OEM).
const tmpRuntime = path.join(SAIDA, ".runtime-entry.cjs");
writeFileSync(tmpRuntime, 'module.exports = require("tesseract.js");\n', "utf8");
await build({
  entryPoints: [tmpRuntime],
  absWorkingDir: RAIZ,
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  outfile: path.join(SAIDA, "runtime.cjs"),
  logLevel: "warning",
  plugins: [fixarCore],
});

// Worker (roda em worker_threads; core WASM fixado em simd-lstm).
const tmpWorker = path.join(SAIDA, ".worker-entry.cjs");
writeFileSync(tmpWorker, 'require("tesseract.js/src/worker-script/node/index.js");\n', "utf8");
await build({
  entryPoints: [tmpWorker],
  absWorkingDir: RAIZ,
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node20",
  outfile: path.join(SAIDA, "worker.cjs"),
  logLevel: "warning",
  plugins: [fixarCore],
});

copyFileSync(CORE_WASM, path.join(SAIDA, "tesseract-core-simd-lstm.wasm"));

const LINGUAS = ["eng", "por"];
for (const lang of LINGUAS) {
  const src = path.join(NM, "@tesseract.js-data", lang, "4.0.0_best_int", `${lang}.traineddata.gz`);
  if (!existsSync(src)) throw new Error(`traineddata ausente: ${lang} (instale @tesseract.js-data/${lang})`);
  copyFileSync(src, path.join(SAIDA, `${lang}.traineddata.gz`));
}

// Remove os entrypoints temporarios de forma sincrona (apos o build).
for (const tmp of [tmpRuntime, tmpWorker]) {
  try {
    unlinkSync(tmp);
  } catch {
    /* best-effort */
  }
}

const manifest = {
  runtime: "tesseract.js 6.0.1 (Apache-2.0)",
  core: "tesseract.js-core simd-lstm (Apache-2.0)",
  linguas: LINGUAS,
  arquivos: {
    "runtime.cjs": { bytes: statSync(path.join(SAIDA, "runtime.cjs")).size, sha256: sha256(path.join(SAIDA, "runtime.cjs")) },
    "worker.cjs": { bytes: statSync(path.join(SAIDA, "worker.cjs")).size, sha256: sha256(path.join(SAIDA, "worker.cjs")) },
    "tesseract-core-simd-lstm.wasm": {
      bytes: statSync(path.join(SAIDA, "tesseract-core-simd-lstm.wasm")).size,
      sha256: sha256(path.join(SAIDA, "tesseract-core-simd-lstm.wasm")),
    },
    ...Object.fromEntries(
      LINGUAS.map((l) => [
        `${l}.traineddata.gz`,
        { bytes: statSync(path.join(SAIDA, `${l}.traineddata.gz`)).size, sha256: sha256(path.join(SAIDA, `${l}.traineddata.gz`)) },
      ]),
    ),
  },
};
writeFileSync(path.join(SAIDA, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", "utf8");

console.log(
  `ocr: dist/ocr pronto (${Object.values(manifest.arquivos)
    .reduce((a, b) => a + b.bytes, 0)
    .toLocaleString("en-US")} bytes, linguas ${LINGUAS.join("+")})`,
);
