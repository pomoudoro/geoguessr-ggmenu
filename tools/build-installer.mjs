#!/usr/bin/env node
/**
 * Gera o instalador autoextraivel `release/geoguessr-menu-v<versao>-setup.exe`:
 *
 * 1. roda o empacotador (`tools/empacotar.mjs`) e usa o ZIP deterministico do
 *    release como payload (inclui node/node.exe portatil);
 * 2. cifra o payload em AES-256-CBC + HMAC-SHA256 (encrypt-then-MAC; chaves via
 *    PBKDF2-HMAC-SHA256 com salt/IV aleatorios);
 * 3. compila `tools/installer/Instalador.cs` com o csc.exe do .NET Framework 4.x
 *    embutindo o payload cifrado como recurso (`payload.enc`);
 * 4. grava o `.exe` e o `.sha256` em `release/`.
 *
 * Uso: node tools/build-installer.mjs [--out <dir>]
 */
import { spawnSync } from "node:child_process";
import { createCipheriv, createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SENHA = "GGMenu-Keyless-2026-Installer-v1";
const ITERACOES = 100000;
const MAGIC = Buffer.from("GGM1", "ascii");

const argv = process.argv.slice(2);
let outDir = path.join(RAIZ, "release");
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--out") {
    const v = argv[++i];
    if (!v) throw new Error("--out exige um diretorio");
    outDir = path.resolve(RAIZ, v);
  } else if (argv[i] === "--help" || argv[i] === "-h") {
    console.log("Uso: node tools/build-installer.mjs [--out <dir>]");
    process.exit(0);
  } else {
    throw new Error(`argumento desconhecido: ${argv[i]}`);
  }
}

function sha256(buf) {
  return createHash("sha256").update(buf).digest("hex");
}

const pkg = JSON.parse(readFileSync(path.join(RAIZ, "package.json"), "utf8"));
const versao = String(pkg.version ?? "");
if (!/^\d+\.\d+\.\d+$/.test(versao)) throw new Error(`versao invalida em package.json: ${versao}`);
const nomeBase = `geoguessr-menu-v${versao}`;

// 1. Empacota o release (ZIP deterministico com node/node.exe portatil).
const empacotar = spawnSync(process.execPath, [path.join(RAIZ, "tools", "empacotar.mjs"), "--out", outDir], {
  cwd: RAIZ,
  stdio: "inherit",
});
if (empacotar.status !== 0) throw new Error("tools/empacotar.mjs falhou");
const zipPath = path.join(outDir, `${nomeBase}.zip`);
const zip = readFileSync(zipPath);

// Confere coerencia do stub C# com a versao do package.json.
const stubPath = path.join(RAIZ, "tools", "installer", "Instalador.cs");
const stub = readFileSync(stubPath, "utf8");
if (!stub.includes(`const string Versao = "${versao}";`)) {
  throw new Error(`tools/installer/Instalador.cs: const string Versao deve ser "${versao}"`);
}

// 2. Cifra o payload (AES-256-CBC + HMAC-SHA256, encrypt-then-MAC).
const salt = randomBytes(16);
const iv = randomBytes(16);
const dk = pbkdf2Sync(Buffer.from(SENHA, "utf8"), salt, ITERACOES, 64, "sha256");
const encKey = dk.subarray(0, 32);
const macKey = dk.subarray(32, 64);
const cipher = createCipheriv("aes-256-cbc", encKey, iv);
const ct = Buffer.concat([cipher.update(zip), cipher.final()]);
const mac = createHmac("sha256", macKey).update(Buffer.concat([MAGIC, salt, iv, ct])).digest();
const payload = Buffer.concat([MAGIC, salt, iv, mac, ct]);

// 3. Compila o stub com o payload como recurso embutido.
const cscCands = [
  path.join(process.env.WINDIR ?? "C:\\Windows", "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe"),
  path.join(process.env.WINDIR ?? "C:\\Windows", "Microsoft.NET", "Framework", "v4.0.30319", "csc.exe"),
];
const csc = cscCands.find((p) => existsSync(p));
if (!csc) throw new Error("csc.exe do .NET Framework 4.x nao encontrado");

const buildDir = path.join(outDir, "build-installer");
rmSync(buildDir, { recursive: true, force: true });
mkdirSync(buildDir, { recursive: true });
const payloadPath = path.join(buildDir, "payload.enc");
writeFileSync(payloadPath, payload);

const exePath = path.join(outDir, `${nomeBase}-setup.exe`);
const args = [
  "/nologo",
  "/optimize+",
  "/target:exe",
  "/platform:anycpu",
  `/out:${exePath}`,
  `/resource:${payloadPath},payload.enc`,
  "/r:System.dll",
  "/r:System.Core.dll",
  "/r:System.IO.Compression.dll",
  "/r:System.IO.Compression.FileSystem.dll",
  stubPath,
];
const comp = spawnSync(csc, args, { cwd: RAIZ, encoding: "utf8" });
if (comp.status !== 0) {
  console.error(comp.stdout);
  console.error(comp.stderr);
  throw new Error(`csc falhou (codigo ${comp.status})`);
}
const exe = readFileSync(exePath);
const hashExe = sha256(exe);
writeFileSync(path.join(outDir, `${nomeBase}-setup.exe.sha256`), `${hashExe}  ${nomeBase}-setup.exe\n`, "utf8");

console.log(
  JSON.stringify(
    {
      exe: path.relative(RAIZ, exePath).replaceAll("\\", "/"),
      bytes: exe.length,
      sha256: hashExe,
      payload_zip_bytes: zip.length,
      payload_zip_sha256: sha256(zip),
      payload_cifrado_bytes: payload.length,
      criptografia: "AES-256-CBC + HMAC-SHA256 (PBKDF2-HMAC-SHA256, 100000 iteracoes)",
    },
    null,
    2,
  ),
);
