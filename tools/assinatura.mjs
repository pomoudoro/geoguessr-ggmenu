#!/usr/bin/env node
/**
 * Assinatura Ed25519 do canal de update e da configuracao remota.
 *
 * A chave PRIVADA fica fora do repositorio (default:
 * `~/.opencode/keys/ggmenu-ed25519.pem`, ou env `GGMENU_SIGNING_KEY`).
 * A chave publica correspondente fica fixada em
 * `src/host/node-cdp/assinatura.ts` (`CHAVE_PUBLICA_GG`).
 *
 * Comandos:
 *   node tools/assinatura.mjs info
 *   node tools/assinatura.mjs gerar-chave [--out <pem>]
 *   node tools/assinatura.mjs assinar <zip> [--key <pem>]
 *       gera <zip>.sig (base64 da assinatura sobre os bytes do zip) e
 *       <zip>.sha256 (formato sha256sum)
 *   node tools/assinatura.mjs verificar <zip> [--pub <base64>]
 *       confere .sha256 e .sig ao lado do zip com a chave publica fixada
 *   node tools/assinatura.mjs assinar-config <json> [--out <destino>] [--key <pem>]
 *       gera envelope `gg-assinado-v1` com `corpo` = JSON exato do arquivo
 */
import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const FORMATO_ENVELOPE = "gg-assinado-v1";
const CHAVE_PUBLICA_GG = "FP6KECouyj3i1tL1PhJcUk+XxdQuCyXhND6hjB+7rbc=";
const PREFIXO_SPKI = Buffer.from("302a300506032b6570032100", "hex");
const CHAVE_PADRAO = path.join(os.homedir(), ".opencode", "keys", "ggmenu-ed25519.pem");

function caminhoChave(argv) {
  const i = argv.indexOf("--key");
  if (i >= 0 && argv[i + 1]) return argv[i + 1];
  return process.env.GGMENU_SIGNING_KEY || CHAVE_PADRAO;
}

function argumento(argv, nome) {
  const i = argv.indexOf(nome);
  return i >= 0 ? argv[i + 1] ?? null : null;
}

/** Primeiro argumento posicional (ignora flags e os valores de --key/--out/--pub). */
function posicional(argv, flagsComValor) {
  const pulados = new Set();
  for (const f of flagsComValor) {
    const i = argv.indexOf(f);
    if (i >= 0) pulados.add(i + 1);
  }
  for (let i = 0; i < argv.length; i++) {
    if (pulados.has(i)) continue;
    if (argv[i].startsWith("--")) continue;
    return argv[i];
  }
  return null;
}

function publicaDePrivada(pem) {
  const priv = createPrivateKey(pem);
  if (priv.asymmetricKeyType !== "ed25519") throw new Error("chave nao e Ed25519");
  const pub = createPublicKey(priv);
  const der = pub.export({ type: "spki", format: "der" });
  return { priv, pubB64: Buffer.from(der).subarray(-32).toString("base64") };
}

function publicaDeB64(b64) {
  const raw = Buffer.from(b64, "base64");
  if (raw.length !== 32) throw new Error("chave publica invalida");
  return createPublicKey({ key: Buffer.concat([PREFIXO_SPKI, raw]), format: "der", type: "spki" });
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

function comandoInfo() {
  console.log(JSON.stringify({ publica: CHAVE_PUBLICA_GG, chavePrivadaPadrao: CHAVE_PADRAO }, null, 2));
}

function comandoGerarChave(argv) {
  const destino = argumento(argv, "--out") || CHAVE_PADRAO;
  if (existsSync(destino)) {
    const { pubB64 } = publicaDePrivada(readFileSync(destino));
    console.error(`chave ja existe: ${destino}`);
    console.log(JSON.stringify({ publica: pubB64, confereComFixada: pubB64 === CHAVE_PUBLICA_GG }, null, 2));
    if (pubB64 !== CHAVE_PUBLICA_GG) process.exitCode = 2;
    return;
  }
  mkdirSync(path.dirname(destino), { recursive: true });
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  writeFileSync(destino, privateKey.export({ type: "pkcs8", format: "pem" }));
  const pubB64 = Buffer.from(publicKey.export({ type: "spki", format: "der" })).subarray(-32).toString("base64");
  console.log(JSON.stringify({ criada: destino, publica: pubB64, confereComFixada: pubB64 === CHAVE_PUBLICA_GG }, null, 2));
  if (pubB64 !== CHAVE_PUBLICA_GG) {
    console.error("ATENCAO: chave publica nova difere de CHAVE_PUBLICA_GG em src/host/node-cdp/assinatura.ts");
    process.exitCode = 2;
  }
}

function comandoAssinar(argv) {
  const zip = posicional(argv, ["--key"]);
  if (!zip || !existsSync(zip)) throw new Error("uso: assinar <zip> [--key <pem>]");
  const { priv, pubB64 } = publicaDePrivada(readFileSync(caminhoChave(argv)));
  if (pubB64 !== CHAVE_PUBLICA_GG && !argv.includes("--forca")) {
    throw new Error(`chave privada nao corresponde a CHAVE_PUBLICA_GG (pub=${pubB64}); use --forca para assinar mesmo assim`);
  }
  const bytes = readFileSync(zip);
  const assinatura = sign(null, bytes, priv).toString("base64");
  const hash = sha256(bytes);
  writeFileSync(`${zip}.sig`, `${assinatura}\n`, "utf8");
  writeFileSync(`${zip}.sha256`, `${hash}  ${path.basename(zip)}\n`, "utf8");
  console.log(JSON.stringify({ zip, sha256: hash, sig: `${zip}.sig`, bytes: bytes.length }, null, 2));
}

function comandoVerificar(argv) {
  const zip = posicional(argv, ["--pub"]);
  if (!zip || !existsSync(zip)) throw new Error("uso: verificar <zip> [--pub <base64>]");
  const pubB64 = argumento(argv, "--pub") || CHAVE_PUBLICA_GG;
  const bytes = readFileSync(zip);
  const hash = sha256(bytes);
  const hashTxt = readFileSync(`${zip}.sha256`, "utf8").trim().split(/\s+/)[0];
  const sig = readFileSync(`${zip}.sig`, "utf8").trim();
  const okHash = hash === hashTxt;
  const okSig = verify(null, bytes, publicaDeB64(pubB64), Buffer.from(sig, "base64"));
  console.log(JSON.stringify({ zip, okHash, okSig, sha256: hash }, null, 2));
  if (!okHash || !okSig) process.exitCode = 1;
}

function comandoAssinarConfig(argv) {
  const entrada = posicional(argv, ["--key", "--out"]);
  if (!entrada || !existsSync(entrada)) throw new Error("uso: assinar-config <json> [--out <destino>] [--key <pem>]");
  const { priv, pubB64 } = publicaDePrivada(readFileSync(caminhoChave(argv)));
  if (pubB64 !== CHAVE_PUBLICA_GG && !argv.includes("--forca")) {
    throw new Error(`chave privada nao corresponde a CHAVE_PUBLICA_GG (pub=${pubB64}); use --forca para assinar mesmo assim`);
  }
  const corpo = readFileSync(entrada, "utf8").trim();
  JSON.parse(corpo); // valida JSON antes de assinar
  const assinatura = sign(null, Buffer.from(corpo, "utf8"), priv).toString("base64");
  const envelope = JSON.stringify({ formato: FORMATO_ENVELOPE, corpo, assinatura }, null, 2) + "\n";
  const destino = argumento(argv, "--out");
  if (destino) {
    mkdirSync(path.dirname(destino), { recursive: true });
    writeFileSync(destino, envelope, "utf8");
    console.log(JSON.stringify({ envelope: destino, bytes: Buffer.byteLength(envelope, "utf8"), assinatura: assinatura.slice(0, 16) + "..." }, null, 2));
  } else {
    process.stdout.write(envelope);
  }
}

const [, , cmd, ...resto] = process.argv;
try {
  if (cmd === "info") comandoInfo();
  else if (cmd === "gerar-chave") comandoGerarChave(resto);
  else if (cmd === "assinar") comandoAssinar(resto);
  else if (cmd === "verificar") comandoVerificar(resto);
  else if (cmd === "assinar-config") comandoAssinarConfig(resto);
  else {
    console.error("uso: node tools/assinatura.mjs <info|gerar-chave|assinar|verificar|assinar-config> ...");
    process.exitCode = 1;
  }
} catch (erro) {
  console.error(`assinatura: ${erro instanceof Error ? erro.message : String(erro)}`);
  process.exitCode = 1;
}
