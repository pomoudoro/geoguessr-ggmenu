// Build da extensão MV3:
//  - esbuild: sw.ts -> extension/dist/sw.js (ESM, browser)
//             main-hook.ts -> extension/dist/main-hook.js (IIFE, mundo MAIN)
//             bridge.ts -> extension/dist/bridge.js (IIFE, isolated world)
//  - copia dist/core/core.js INALTERADO -> extension/dist/core.js (mesmo sha256
//    do bundle validado no host Steam) e manifest.json;
//  - falha se algum artefato contiver padrão de API key;
//  - grava extension/dist/build-manifest.json (bytes + sha256).
import { build } from "esbuild";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const origem = path.join(raiz, "src", "host", "extension");
const destino = path.join(raiz, "extension", "dist");
const coreOrigem = path.join(raiz, "dist", "core", "core.js");

mkdirSync(destino, { recursive: true });

const comum = {
  bundle: true,
  target: "es2022",
  absWorkingDir: raiz,
  logLevel: "warning",
  sourcemap: false,
  legalComments: "none",
};

await build({
  ...comum,
  entryPoints: [path.join(origem, "sw.ts")],
  format: "esm",
  platform: "browser",
  outfile: path.join(destino, "sw.js"),
});

await build({
  ...comum,
  entryPoints: [path.join(origem, "main-hook.ts")],
  format: "iife",
  platform: "browser",
  outfile: path.join(destino, "main-hook.js"),
});

await build({
  ...comum,
  entryPoints: [path.join(origem, "bridge.ts")],
  format: "iife",
  platform: "browser",
  outfile: path.join(destino, "bridge.js"),
});

copyFileSync(coreOrigem, path.join(destino, "core.js"));
copyFileSync(path.join(origem, "manifest.json"), path.join(destino, "manifest.json"));

const PADRAO_KEY = /AIza[0-9A-Za-z_-]{20,}/;
const arquivos = ["manifest.json", "sw.js", "main-hook.js", "bridge.js", "core.js"];
const manifesto = { v: 1, arquivos: {} };

for (const nome of arquivos) {
  const caminho = path.join(destino, nome);
  const bytes = readFileSync(caminho);
  if (PADRAO_KEY.test(bytes.toString("utf8"))) {
    throw new Error(`API key encontrada em ${nome}; build keyless abortado`);
  }
  manifesto.arquivos[nome] = {
    bytes: statSync(caminho).size,
    sha256: createHash("sha256").update(bytes).digest("hex").toUpperCase(),
  };
}

writeFileSync(
  path.join(destino, "build-manifest.json"),
  `${JSON.stringify(manifesto, null, 2)}\n`,
  "utf8",
);

console.log(JSON.stringify(manifesto, null, 2));
