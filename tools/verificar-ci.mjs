#!/usr/bin/env node
/**
 * Verificacao de coerencia usada no CI: paridade dos bundles core.js e
 * versao unica em package.json, package-lock.json, manifest, Core, extensao
 * (bridge/sw) e instalador. Sai com codigo 1 e mensagem clara se divergir.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel) => readFileSync(path.join(RAIZ, rel), "utf8");
const sha256 = (rel) => createHash("sha256").update(readFileSync(path.join(RAIZ, rel))).digest("hex").toUpperCase();

const falhas = [];
const conferir = (cond, msg) => {
  if (!cond) falhas.push(msg);
};

function exigirConst(rel, regex, esperado, rotulo) {
  const m = ler(rel).match(regex);
  conferir(m !== null, `${rel}: constante ${rotulo} nao encontrada`);
  if (m !== null) conferir(m[1] === esperado, `${rel}: ${rotulo}=${m[1]} != ${esperado}`);
}

const a = sha256("dist/core/core.js");
const b = sha256("extension/dist/core.js");
conferir(a === b, `dist/core/core.js != extension/dist/core.js (${a} vs ${b})`);

const pkg = JSON.parse(ler("package.json"));
const lock = JSON.parse(ler("package-lock.json"));
const manifest = JSON.parse(ler("extension/dist/manifest.json"));
const versao = pkg.version;
conferir(typeof versao === "string" && /^\d+\.\d+\.\d+$/.test(versao), `package.json: versao invalida (${versao})`);
conferir(lock.version === versao, `package-lock.json: version=${lock.version} != ${versao}`);
conferir(lock.packages?.[""]?.version === versao, `package-lock.json: packages[""].version=${lock.packages?.[""]?.version} != ${versao}`);
conferir(manifest.version === versao, `extension/dist/manifest.json: version=${manifest.version} != ${versao}`);
conferir(JSON.parse(ler("src/host/extension/manifest.json")).version === versao, `src/host/extension/manifest.json != ${versao}`);

exigirConst("src/core/nucleo.ts", /VERSAO_CORE\s*=\s*"([^"]+)"/, versao, "VERSAO_CORE");
exigirConst("src/host/extension/bridge.ts", /VERSAO_BRIDGE\s*=\s*"([^"]+)"/, `gg-ext-${versao}`, "VERSAO_BRIDGE");
exigirConst("src/host/extension/sw.ts", /VERSAO_SW\s*=\s*"([^"]+)"/, `gg-ext-${versao}`, "VERSAO_SW");
exigirConst("tools/installer/Instalador.cs", /const\s+string\s+Versao\s*=\s*"([^"]+)"/, versao, "Versao");

if (falhas.length > 0) {
  for (const f of falhas) console.error(`[erro] ${f}`);
  process.exit(1);
}
console.log(`core.js sha256=${a} (paridade OK, versao ${versao} coerente em package/lock/manifest/core/extensao/instalador)`);
