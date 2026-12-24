#!/usr/bin/env node
/**
 * Empacota o release limpo do GeoGuessr Menu em um ZIP deterministico.
 *
 * - Allowlist explicita: so entra o que roda + docs + instaladores (sem src/,
 *   tests/, tools/, evidence/, node_modules/, data/cache, data/logs).
 * - Inclui `node/node.exe` (Node.js 24 portatil verificado por SHA-256) para o
 *   pacote rodar sem Node instalado na maquina.
 * - Recria release/staging/geoguessr-menu-v<versao>/ do zero.
 * - Gera ARQUIVOS.sha256 dentro do pacote (formato sha256sum: "<hash>  <path>").
 * - Varredura keyless: aborta se algum arquivo do pacote contiver "AIza..." (API key).
 * - ZIP deterministico: entradas ordenadas, data fixa, sem timestamp local; mesmo
 *   conteudo => mesmo sha256 do zip.
 *
 * Uso: node tools/empacotar.mjs [--out <dir>]
 */
import { createHash } from "node:crypto";
import { deflateRawSync } from "node:zlib";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { garantirNodePortatil } from "./node-portatil.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const ARQUIVOS_RAIZ = [
  "README.md",
  "README.en.md",
  "CHANGELOG.md",
  "CONTRIBUTING.md",
  "LICENSE",
  "docs/TESTES.md",
  "docs/MELHORIAS.md",
  "instalar.bat",
  "instalar.ps1",
  "iniciar-steam.bat",
  "iniciar-steam.ps1",
  "iniciar-steam-autopin.bat",
  "iniciar-steam-auto.bat",
  "iniciar-steam-auto-legit.bat",
  "iniciar-steam-team.bat",
  "iniciar-steam-daily.bat",
  "iniciar-steam-nomove.bat",
  "iniciar-steam-nmpz.bat",
  "extensao.bat",
  "package.json",
  "package-lock.json",
  "config/remoto.json",
  "data/selectors.json",
];
const DIRETORIOS = ["docs/img", "dist", "extension/dist", "node"];

const PADRAO_API_KEY = /AIza[0-9A-Za-z_-]{20,}/;
const EXT_TEXTO = new Set([".js", ".mjs", ".json", ".md", ".ps1", ".bat", ".txt", ".sha256", ".css", ".html"]);

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function listarRecursivo(relDir, raiz) {
  const abs = path.join(raiz, relDir);
  if (!existsSync(abs)) throw new Error(`diretorio obrigatorio ausente: ${relDir}`);
  const achados = [];
  for (const nome of readdirSync(abs).sort()) {
    if (nome === "node_modules" || nome === ".git") continue;
    const rel = `${relDir}/${nome}`;
    const st = statSync(path.join(raiz, rel));
    if (st.isDirectory()) achados.push(...listarRecursivo(rel, raiz));
    else if (st.isFile()) achados.push(rel);
  }
  return achados;
}

function coletar(raiz) {
  const lista = [];
  for (const rel of ARQUIVOS_RAIZ) {
    const abs = path.join(raiz, rel);
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      throw new Error(`arquivo obrigatorio ausente: ${rel}`);
    }
    lista.push(rel);
  }
  for (const dir of DIRETORIOS) lista.push(...listarRecursivo(dir, raiz));
  const unicos = [...new Set(lista)].sort((a, b) => a.localeCompare(b, "en"));
  for (const rel of unicos) {
    if (rel.includes("..") || path.isAbsolute(rel) || rel.includes("\\")) {
      throw new Error(`caminho invalido na allowlist: ${rel}`);
    }
    if (/(^|\/)(node_modules|evidence|\.git)(\/|$)/.test(rel)) {
      throw new Error(`caminho proibido na allowlist: ${rel}`);
    }
  }
  return unicos;
}

// --- ZIP deterministico -----------------------------------------------------
const TABELA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = TABELA_CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// 2026-12-17 00:00:00 (data fixa => zip reproduzivel)
const DOS_HORA = 0;
const DOS_DATA = ((2026 - 1980) << 9) | (12 << 5) | 17;
const FLAGS_UTF8 = 0x0800;

function montarZip(entradas) {
  const locais = [];
  const centrais = [];
  let offset = 0;
  for (const { nome, dados } of entradas) {
    const nomeBuf = Buffer.from(nome, "utf8");
    const comprimido = deflateRawSync(dados, { level: 9 });
    const usarDeflate = comprimido.length < dados.length;
    const corpo = usarDeflate ? comprimido : dados;
    const metodo = usarDeflate ? 8 : 0;
    const crc = crc32(dados);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(FLAGS_UTF8, 6);
    local.writeUInt16LE(metodo, 8);
    local.writeUInt16LE(DOS_HORA, 10);
    local.writeUInt16LE(DOS_DATA, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(corpo.length, 18);
    local.writeUInt32LE(dados.length, 22);
    local.writeUInt16LE(nomeBuf.length, 26);
    local.writeUInt16LE(0, 28);
    locais.push(local, nomeBuf, corpo);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(FLAGS_UTF8, 8);
    central.writeUInt16LE(metodo, 10);
    central.writeUInt16LE(DOS_HORA, 12);
    central.writeUInt16LE(DOS_DATA, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(corpo.length, 20);
    central.writeUInt32LE(dados.length, 24);
    central.writeUInt16LE(nomeBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centrais.push(central, nomeBuf);

    offset += local.length + nomeBuf.length + corpo.length;
  }
  const cd = Buffer.concat(centrais);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(0, 4);
  fim.writeUInt16LE(0, 6);
  fim.writeUInt16LE(entradas.length, 8);
  fim.writeUInt16LE(entradas.length, 10);
  fim.writeUInt32LE(cd.length, 12);
  fim.writeUInt32LE(offset, 16);
  fim.writeUInt16LE(0, 20);
  return Buffer.concat([...locais, cd, fim]);
}

// --- main -------------------------------------------------------------------
const argv = process.argv.slice(2);
let outDir = path.join(RAIZ, "release");
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--out") {
    const v = argv[++i];
    if (!v) throw new Error("--out exige um diretorio");
    outDir = path.resolve(RAIZ, v);
  } else if (argv[i] === "--help" || argv[i] === "-h") {
    console.log("Uso: node tools/empacotar.mjs [--out <dir>]");
    process.exit(0);
  } else {
    throw new Error(`argumento desconhecido: ${argv[i]}`);
  }
}

const pkg = JSON.parse(readFileSync(path.join(RAIZ, "package.json"), "utf8"));
const versao = String(pkg.version ?? "");
if (!/^\d+\.\d+\.\d+$/.test(versao)) throw new Error(`versao invalida em package.json: ${versao}`);
const nomeBase = `geoguessr-menu-v${versao}`;

// Confere coerencia das versoes (manifest da extensao e package-lock)
const manifestExt = JSON.parse(readFileSync(path.join(RAIZ, "extension/dist/manifest.json"), "utf8"));
if (manifestExt.version !== versao) {
  throw new Error(`extension/dist/manifest.json version=${manifestExt.version} != package ${versao} (rode npm run build:ext)`);
}
const lock = JSON.parse(readFileSync(path.join(RAIZ, "package-lock.json"), "utf8"));
if (lock.name !== pkg.name || lock.version !== versao || lock.packages?.[""]?.version !== versao) {
  throw new Error(`package-lock.json desatualizado (${lock.name}@${lock.version}) vs ${pkg.name}@${versao}`);
}

await garantirNodePortatil(RAIZ);
const arquivos = coletar(RAIZ);
const staging = path.join(outDir, "staging", nomeBase);
rmSync(staging, { recursive: true, force: true });
mkdirSync(staging, { recursive: true });

const entradas = [];
for (const rel of arquivos) {
  const dados = readFileSync(path.join(RAIZ, rel));
  if (EXT_TEXTO.has(path.extname(rel).toLowerCase())) {
    const m = PADRAO_API_KEY.exec(dados.toString("utf8"));
    if (m) throw new Error(`varredura keyless: padrao de API key em ${rel} (${m[0].slice(0, 8)}...)`);
  }
  mkdirSync(path.dirname(path.join(staging, rel)), { recursive: true });
  writeFileSync(path.join(staging, rel), dados);
  entradas.push({ nome: rel, dados });
}

// ARQUIVOS.sha256 (fora da lista de entradas; inclui todos os arquivos do pacote)
const linhas = entradas
  .map(({ nome, dados }) => `${createHash("sha256").update(dados).digest("hex")}  ${nome}`)
  .join("\n");
entradas.push({ nome: "ARQUIVOS.sha256", dados: Buffer.from(`${linhas}\n`, "utf8") });
entradas.sort((a, b) => a.nome.localeCompare(b.nome, "en"));
writeFileSync(path.join(staging, "ARQUIVOS.sha256"), entradas.find((e) => e.nome === "ARQUIVOS.sha256").dados);

const prefixo = `${nomeBase}/`;
const zipEntradas = entradas.map(({ nome, dados }) => ({ nome: prefixo + nome, dados }));
const zip = montarZip(zipEntradas);
mkdirSync(outDir, { recursive: true });
const zipPath = path.join(outDir, `${nomeBase}.zip`);
writeFileSync(zipPath, zip);
const hashZip = sha256(zip);
writeFileSync(path.join(outDir, `${nomeBase}.zip.sha256`), `${hashZip}  ${nomeBase}.zip\n`, "utf8");

console.log(
  JSON.stringify(
    {
      zip: path.relative(RAIZ, zipPath).replaceAll("\\", "/"),
      bytes: zip.length,
      sha256: hashZip,
      arquivos: zipEntradas.length,
      staging: path.relative(RAIZ, staging).replaceAll("\\", "/"),
    },
    null,
    2,
  ),
);
