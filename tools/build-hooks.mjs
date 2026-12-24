#!/usr/bin/env node
/**
 * Bundle IIFE dos hooks de main world compartilhados (host CDP + extensao):
 *   src/host/hooks/entrada.ts -> dist/host/hooks/hooks.js
 *
 * O bundle roda no main world do jogo via
 * `Page.addScriptToEvaluateOnNewDocument`; a extensao importa o mesmo nucleo
 * diretamente no bundle `main-hook.js` (tools/build-extension.mjs).
 *
 * - browser-safe: sem `node:*`, sem `require`, sem `process`;
 * - keyless: falha se aparecer padrao de API key;
 * - sem sourcemap/legalComments (arquivo unico leve).
 */
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const entrada = path.join(raiz, "src", "host", "hooks", "entrada.ts");
const saidaDir = path.join(raiz, "dist", "host", "hooks");
const saida = path.join(saidaDir, "hooks.js");

mkdirSync(saidaDir, { recursive: true });

await build({
  entryPoints: [entrada],
  outfile: saida,
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2022",
  absWorkingDir: raiz,
  logLevel: "warning",
  sourcemap: false,
  legalComments: "none",
});

const bytes = readFileSync(saida);
const texto = bytes.toString("utf8");
const PADRAO_KEY = /AIza[0-9A-Za-z_-]{20,}/;
if (PADRAO_KEY.test(texto)) {
  throw new Error("API key encontrada em dist/host/hooks/hooks.js; build keyless abortado");
}
for (const proibido of [/\bfrom\s*["']node:/, /\brequire\(/, /\bprocess\./]) {
  if (proibido.test(texto)) {
    throw new Error(`APIs Node proibidas em dist/host/hooks/hooks.js (${proibido})`);
  }
}
if (!texto.includes("__GG_HOOKS__")) {
  throw new Error("bundle de hooks sem marca __GG_HOOKS__");
}

const sha256 = createHash("sha256").update(bytes).digest("hex").toUpperCase();
console.log(`hooks: dist/host/hooks/hooks.js ${statSync(saida).size} B sha256=${sha256}`);
