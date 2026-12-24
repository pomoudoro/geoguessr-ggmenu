/**
 * Node.js portatil embutido no pacote (zero dependencia para o usuario final).
 *
 * Baixa o ZIP oficial do Node.js 24 para Windows x64, confere o SHA-256 contra
 * o hash fixado (obtido de https://nodejs.org/dist/v<versao>/SHASUMS256.txt),
 * extrai apenas `node.exe` para `<raiz>/node/node.exe` e reutiliza o cache em
 * `release/cache/` nas proximas execucoes.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";
import path from "node:path";

export const VERSAO_NODE = "24.15.0";
export const NODE_ZIP_URL = `https://nodejs.org/dist/v${VERSAO_NODE}/node-v${VERSAO_NODE}-win-x64.zip`;
export const NODE_ZIP_SHA256 = "cc5149eabd53779ce1e7bdc5401643622d0c7e6800ade18928a767e940bb0e62";
export const NODE_ENTRADA = `node-v${VERSAO_NODE}-win-x64/node.exe`;

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function extrairEntradaZip(zip, nomeEntrada) {
  let eocd = -1;
  const minimo = Math.max(0, zip.length - 22 - 0xffff);
  for (let i = zip.length - 22; i >= minimo; i--) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("node-portatil: EOCD nao encontrado no zip");
  const total = zip.readUInt16LE(eocd + 10);
  const cdOff = zip.readUInt32LE(eocd + 16);
  let p = cdOff;
  for (let n = 0; n < total; n++) {
    if (zip.readUInt32LE(p) !== 0x02014b50) throw new Error("node-portatil: diretorio central invalido");
    const metodo = zip.readUInt16LE(p + 10);
    const compSize = zip.readUInt32LE(p + 20);
    const nameLen = zip.readUInt16LE(p + 28);
    const extraLen = zip.readUInt16LE(p + 30);
    const commentLen = zip.readUInt16LE(p + 32);
    const localOff = zip.readUInt32LE(p + 42);
    const nome = zip.subarray(p + 46, p + 46 + nameLen).toString("utf8");
    if (nome === nomeEntrada) {
      if (zip.readUInt32LE(localOff) !== 0x04034b50) throw new Error("node-portatil: cabecalho local invalido");
      const lName = zip.readUInt16LE(localOff + 26);
      const lExtra = zip.readUInt16LE(localOff + 28);
      const inicio = localOff + 30 + lName + lExtra;
      const dados = zip.subarray(inicio, inicio + compSize);
      if (metodo === 0) return Buffer.from(dados);
      if (metodo === 8) return inflateRawSync(dados);
      throw new Error(`node-portatil: metodo de compressao nao suportado (${metodo})`);
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error(`node-portatil: entrada ausente no zip (${nomeEntrada})`);
}

export async function garantirNodePortatil(raiz) {
  const destino = path.join(raiz, "node", "node.exe");
  if (existsSync(destino) && statSync(destino).size > 50 * 1024 * 1024) return destino;

  const cacheDir = path.join(raiz, "release", "cache");
  const cacheZip = path.join(cacheDir, `node-v${VERSAO_NODE}-win-x64.zip`);
  let zip = null;
  if (existsSync(cacheZip)) {
    const buf = readFileSync(cacheZip);
    if (sha256(buf) === NODE_ZIP_SHA256) zip = buf;
  }
  if (!zip) {
    console.log(`[node-portatil] baixando ${NODE_ZIP_URL}`);
    const res = await fetch(NODE_ZIP_URL);
    if (!res.ok) throw new Error(`node-portatil: download falhou (HTTP ${res.status})`);
    zip = Buffer.from(await res.arrayBuffer());
    const obtido = sha256(zip);
    if (obtido !== NODE_ZIP_SHA256) {
      throw new Error(`node-portatil: SHA-256 divergente do zip (${obtido} != ${NODE_ZIP_SHA256})`);
    }
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(cacheZip, zip);
  }
  const exe = extrairEntradaZip(zip, NODE_ENTRADA);
  mkdirSync(path.dirname(destino), { recursive: true });
  writeFileSync(destino, exe);
  console.log(`[node-portatil] node v${VERSAO_NODE} extraido: ${path.relative(raiz, destino)} (${exe.length} B, sha256 ${sha256(exe)})`);
  return destino;
}
