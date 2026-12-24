import assert from "node:assert/strict";
import { createHash, createPrivateKey, generateKeyPairSync, sign } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { deflateRawSync } from "node:zlib";
import {
  abrirEnvelopeAssinado,
  chavePublicaDeBase64,
  lerHashSha256Sum,
  sha256Hex,
  verificarAssinaturaEd25519,
  verificarSha256,
} from "../src/host/node-cdp/assinatura.js";
import {
  CONFIG_REMOTA_PADRAO,
  abrirConfigRemotaAssinada,
  aplicarRotasRemotas,
  buscarConfigRemota,
  lerConfigRemotaCache,
  normalizarRotasRemotas,
  reescreverHref,
  reescreverRota,
  resolverConfigRemota,
  salvarConfigRemotaCache,
  validarConfigRemota,
  type AliasRota,
} from "../src/host/node-cdp/remote-config.js";
import {
  aplicarAtualizacao,
  avaliarRelease,
  baixarAtualizacao,
  compararVersoes,
  crc32Zip,
  extrairZip,
  lerEstadoUpdates,
  lerVersaoPacote,
  normalizarEntradasPacote,
  rollbackAtualizacao,
  salvarPacoteBaixado,
  verificarAtualizacao,
  verificarPacoteZip,
  type ReleaseInfo,
} from "../src/host/node-cdp/update.js";
import { parseArgsHost } from "../src/host/node-cdp/cli.js";
import { ACOES_HUB, acaoHubValida, validarRequisicaoHub } from "../src/host/node-cdp/dashboard.js";
import { LimiteTaxaPonte } from "../src/host/node-cdp/bridge.js";
import type { SnapshotTelaDom } from "../src/core/tela.js";

function tempDir(t: TestContext, prefixo = "gg-etapa2-"): string {
  const dir = mkdtempSync(join(tmpdir(), prefixo));
  t.after(() => {
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      /* best-effort */
    }
  });
  return dir;
}

function parChaves(): { privada: string; publica: string } {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  return {
    privada: privateKey.export({ type: "pkcs8", format: "pem" }).toString(),
    publica: Buffer.from(publicKey.export({ type: "spki", format: "der" })).subarray(-32).toString("base64"),
  };
}

function assinar(mensagem: Uint8Array | string, privadaPem: string): string {
  const dados = typeof mensagem === "string" ? Buffer.from(mensagem, "utf8") : Buffer.from(mensagem);
  return sign(null, dados, createPrivateKey(privadaPem)).toString("base64");
}

function envelope(corpo: string, privadaPem: string): string {
  return JSON.stringify({ formato: "gg-assinado-v1", corpo, assinatura: assinar(corpo, privadaPem) });
}

interface EntradaTeste {
  nome: string;
  dados: Buffer | string;
  deflate?: boolean;
}

function montarZip(entradas: EntradaTeste[]): Buffer {
  const locais: Buffer[] = [];
  const centrais: Buffer[] = [];
  let offset = 0;
  for (const e of entradas) {
    const dados = typeof e.dados === "string" ? Buffer.from(e.dados, "utf8") : e.dados;
    const nome = Buffer.from(e.nome, "utf8");
    const comprimido = e.deflate === true ? deflateRawSync(dados) : dados;
    const metodo = e.deflate === true ? 8 : 0;
    const crc = crc32Zip(dados);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(metodo, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(comprimido.length, 18);
    local.writeUInt32LE(dados.length, 22);
    local.writeUInt16LE(nome.length, 26);
    const cab = Buffer.concat([local, nome, comprimido]);
    locais.push(cab);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(metodo, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(comprimido.length, 20);
    central.writeUInt32LE(dados.length, 24);
    central.writeUInt16LE(nome.length, 28);
    central.writeUInt32LE(offset, 42);
    centrais.push(Buffer.concat([central, nome]));
    offset += cab.length;
  }
  const cd = Buffer.concat(centrais);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entradas.length, 8);
  eocd.writeUInt16LE(entradas.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...locais, cd, eocd]);
}

function respostaFake(corpo: Buffer | string, status = 200): Response {
  const buf = typeof corpo === "string" ? Buffer.from(corpo, "utf8") : corpo;
  const headers = new Map<string, string>([["content-length", String(buf.length)]]);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (nome: string) => headers.get(nome.toLowerCase()) ?? null },
    async text() {
      return buf.toString("utf8");
    },
    async arrayBuffer() {
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    },
  } as unknown as Response;
}

// --- assinatura -------------------------------------------------------------
test("assinatura: Ed25519 valida, adulterada e chave errada falham", () => {
  const a = parChaves();
  const b = parChaves();
  const msg = "corpo-assinado";
  const sig = assinar(msg, a.privada);
  assert.equal(verificarAssinaturaEd25519(msg, sig, a.publica), true);
  assert.equal(verificarAssinaturaEd25519(msg + "x", sig, a.publica), false);
  assert.equal(verificarAssinaturaEd25519(msg, sig, b.publica), false);
  assert.equal(verificarAssinaturaEd25519(msg, "nao-base64", a.publica), false);
  assert.equal(verificarAssinaturaEd25519(msg, sig, "curta"), false);
  assert.equal(chavePublicaDeBase64("abc"), null);
});

test("assinatura: sha256, sha256sum e envelope gg-assinado-v1", () => {
  const a = parChaves();
  const dados = Buffer.from("zip-bytes");
  const hex = createHash("sha256").update(dados).digest("hex");
  assert.equal(sha256Hex(dados), hex);
  assert.equal(verificarSha256(dados, hex), true);
  assert.equal(verificarSha256(dados, hex.toUpperCase()), true);
  assert.equal(verificarSha256(dados, "0".repeat(64)), false);
  assert.equal(verificarSha256(dados, "xyz"), false);
  assert.equal(lerHashSha256Sum(`${hex}  geoguessr-menu-v1.3.0.zip\n`), hex);
  assert.equal(lerHashSha256Sum(hex), hex);
  assert.equal(lerHashSha256Sum("nao-e-hash"), null);
  assert.equal(lerHashSha256Sum(""), null);

  const env = envelope('{"versao":1}', a.privada);
  const aberto = abrirEnvelopeAssinado(env, a.publica);
  assert.equal(aberto.ok, true);
  if (aberto.ok) assert.equal(aberto.corpo, '{"versao":1}');
  const adulterado = JSON.stringify({ ...JSON.parse(env), corpo: '{"versao":2}' });
  assert.equal(abrirEnvelopeAssinado(adulterado, a.publica).ok, false);
  assert.equal(abrirEnvelopeAssinado("{}", a.publica).ok, false);
  assert.equal(abrirEnvelopeAssinado("nao-json", a.publica).ok, false);
});

test("config remota: envelope do repositorio verifica com a chave fixada", () => {
  const r = abrirConfigRemotaAssinada(readFileSync("config/remoto.json", "utf8"));
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.config.versao, 1);
    assert.equal(r.config.seletores, null);
    assert.deepEqual(r.config.rotas, []);
  }
});

// --- config remota ----------------------------------------------------------
test("config remota: validacao de schema e aliases de rota", () => {
  assert.notEqual(validarConfigRemota({ versao: 1, rotas: [] }), null);
  assert.equal(validarConfigRemota({ versao: 0, rotas: [] }), null);
  assert.equal(validarConfigRemota({ versao: 1, rotas: "x" }), null);
  assert.equal(validarConfigRemota({ versao: 1, seletores: { foo: 1 }, rotas: [] }), null);
  assert.equal(validarConfigRemota({ versao: 1, geradoEm: "com espaco", rotas: [] }), null);

  assert.deepEqual(normalizarRotasRemotas([{ de: "/novo-quickplay", para: "/quickplay" }]), [
    { de: "/novo-quickplay", para: "/quickplay" },
  ]);
  assert.equal(normalizarRotasRemotas([{ de: "/x", para: "/destino-arbitrario" }]), null);
  assert.equal(normalizarRotasRemotas([{ de: "/../x", para: "/quickplay" }]), null);
  assert.equal(normalizarRotasRemotas([{ de: "/x", para: "https://evil.example" }]), null);
  assert.equal(
    normalizarRotasRemotas([
      { de: "/x", para: "/quickplay" },
      { de: "/x", para: "/steam" },
    ]),
    null,
  );

  const rotas: AliasRota[] = [{ de: "/novo-quickplay", para: "/quickplay" }];
  assert.equal(reescreverRota("/novo-quickplay", rotas), "/quickplay");
  assert.equal(reescreverRota("/novo-quickplay?id=1", rotas), "/quickplay?id=1");
  assert.equal(reescreverRota("/novo-quickplay/sub", rotas), "/quickplay/sub");
  assert.equal(reescreverRota("/novo-quickplayx", rotas), "/novo-quickplayx");
  assert.equal(reescreverHref("https://www.geoguessr.com/novo-quickplay?x=1", rotas), "https://www.geoguessr.com/quickplay?x=1");
  assert.equal(reescreverHref("/outro", rotas), "/outro");
});

test("config remota: rotas reescrevem snapshot sem alterar o original", () => {
  const base: SnapshotTelaDom = {
    ok: true,
    href: "https://www.geoguessr.com/novo-quickplay",
    rota: "/novo-quickplay",
    titulo: "x",
    texto: "y",
    botoes: [
      { texto: "PLAY", x: 0, y: 0, largura: 10, altura: 10, desabilitado: false, testid: null, contexto: "", href: "/novo-quickplay?auto=1" },
    ],
    guessPresente: false,
    miniMapaPresente: false,
    corePresente: false,
    overlayPresente: false,
    viewport: null,
    agoraMs: 1,
    timerRodada: null,
  };
  const rotas: AliasRota[] = [{ de: "/novo-quickplay", para: "/quickplay" }];
  assert.equal(aplicarRotasRemotas(base, []), base);
  const novo = aplicarRotasRemotas(base, rotas);
  assert.notEqual(novo, base);
  assert.equal(novo.rota, "/quickplay");
  assert.equal(novo.href, "https://www.geoguessr.com/quickplay");
  assert.equal(novo.botoes[0]?.href, "/quickplay?auto=1");
  assert.equal(base.rota, "/novo-quickplay");
  assert.equal(base.botoes[0]?.href, "/novo-quickplay?auto=1");
});

test("config remota: resolver usa remota valida -> cache -> padrao", async (t) => {
  const dir = tempDir(t);
  const cachePath = join(dir, "remote-config.json");
  const a = parChaves();
  const corpo = JSON.stringify({ versao: 3, geradoEm: "2026-12-24", seletores: null, rotas: [{ de: "/novo", para: "/quickplay" }] });
  const env = envelope(corpo, a.privada);
  let online = true;
  const fetchImpl = (async (url: string | URL | Request) => {
    if (!online) throw new Error("offline");
    void url;
    return respostaFake(env);
  }) as typeof fetch;
  const url = "https://exemplo.invalid/remoto.json";

  const r1 = await resolverConfigRemota({ fetchImpl, url, cachePath, chavePublicaB64: a.publica });
  assert.equal(r1.fonte, "remota");
  assert.equal(r1.config.versao, 3);
  assert.equal(r1.config.rotas.length, 1);
  assert.equal(r1.motivo, null);
  assert.equal(r1.cacheSalvo, true);

  online = false;
  const r2 = await resolverConfigRemota({ fetchImpl, url, cachePath, chavePublicaB64: a.publica });
  assert.equal(r2.fonte, "cache");
  assert.equal(r2.config.versao, 3);
  assert.equal(r2.motivo, "rede");

  // Cache adulterado nunca e aceito.
  const cache = JSON.parse(readFileSync(cachePath, "utf8")) as { corpo: string; assinatura: string; formato: string };
  writeFileSync(cachePath, JSON.stringify({ ...cache, corpo: JSON.stringify({ versao: 9, rotas: [] }) }), "utf8");
  const lido = lerConfigRemotaCache(cachePath, a.publica);
  assert.equal(lido.ok, false);
  const r3 = await resolverConfigRemota({ fetchImpl, url, cachePath, chavePublicaB64: a.publica });
  assert.equal(r3.fonte, "padrao");
  assert.deepEqual(r3.config, CONFIG_REMOTA_PADRAO);

  // Envelope com assinatura de outra chave e invalido.
  const r4 = await buscarConfigRemota({ fetchImpl, url, chavePublicaB64: parChaves().publica });
  assert.equal(r4.ok, false);
});

test("config remota: cache grava e rejeita cache invalido/ausente", (t) => {
  const dir = tempDir(t);
  const a = parChaves();
  const env = envelope(JSON.stringify({ versao: 2, rotas: [] }), a.privada);
  const cachePath = join(dir, "sub", "remote-config.json");
  assert.equal(lerConfigRemotaCache(cachePath, a.publica).ok, false);
  assert.equal(salvarConfigRemotaCache(cachePath, env), true);
  const ok = lerConfigRemotaCache(cachePath, a.publica);
  assert.equal(ok.ok, true);
  if (ok.ok) assert.equal(ok.config.versao, 2);
  writeFileSync(cachePath, "lixo", "utf8");
  const bad = lerConfigRemotaCache(cachePath, a.publica);
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.match(bad.motivo, /^cache-/);
});

// --- update -----------------------------------------------------------------
test("update: compararVersoes e avaliarRelease", () => {
  assert.equal(compararVersoes("1.2.0", "1.2.0"), 0);
  assert.equal(compararVersoes("1.3.0", "1.2.0"), 1);
  assert.equal(compararVersoes("1.2.0", "1.10.0"), -1);
  assert.equal(compararVersoes("v1.2.1", "1.2.0"), 1);
  assert.equal(compararVersoes("1.2.0-beta.1", "1.2.0"), -1);
  assert.equal(compararVersoes("1.2.0", "1.2.0-beta.1"), 1);
  assert.equal(compararVersoes("1.2.0-beta.1", "1.2.0-beta.2"), -1);
  assert.equal(compararVersoes("abc", "1.2.0"), null);

  const release = (versao: string, extra: Record<string, unknown> = {}) => ({
    tag_name: `v${versao}`,
    draft: false,
    prerelease: false,
    body: "notas",
    published_at: "2026-12-24T00:00:00Z",
    assets: [
      { name: `geoguessr-menu-v${versao}.zip`, browser_download_url: `https://github.com/o/r/releases/download/v${versao}/geoguessr-menu-v${versao}.zip` },
      { name: `geoguessr-menu-v${versao}.zip.sha256`, browser_download_url: `https://github.com/o/r/releases/download/v${versao}/geoguessr-menu-v${versao}.zip.sha256` },
      { name: `geoguessr-menu-v${versao}.zip.sig`, browser_download_url: `https://github.com/o/r/releases/download/v${versao}/geoguessr-menu-v${versao}.zip.sig` },
    ],
    ...extra,
  });

  const nova = avaliarRelease(release("1.3.0"), "1.2.0");
  assert.equal(nova.ok, true);
  if (nova.ok) {
    assert.equal(nova.disponivel, true);
    assert.equal(nova.ultima, "1.3.0");
    assert.equal(nova.release?.zipNome, "geoguessr-menu-v1.3.0.zip");
  }
  const igual = avaliarRelease(release("1.2.0"), "1.2.0");
  assert.equal(igual.ok, true);
  if (igual.ok) assert.equal(igual.disponivel, false);
  const antiga = avaliarRelease(release("1.1.0"), "1.2.0");
  assert.equal(antiga.ok, true);
  if (antiga.ok) assert.equal(antiga.disponivel, false);
  assert.equal(avaliarRelease(release("1.3.0", { draft: true }), "1.2.0").ok, false);
  assert.equal(avaliarRelease(release("1.3.0", { prerelease: true }), "1.2.0").ok, false);
  const semSig = release("1.3.0");
  semSig.assets = semSig.assets.filter((a) => !a.name.endsWith(".sig"));
  assert.equal(avaliarRelease(semSig, "1.2.0").ok, false);
  const httpUrl = release("1.3.0");
  httpUrl.assets[0]!.browser_download_url = "http://github.com/o/r/x.zip";
  assert.equal(avaliarRelease(httpUrl, "1.2.0").ok, false);
  assert.equal(avaliarRelease("lixo", "1.2.0").ok, false);
  assert.equal(avaliarRelease(release("1.3.0"), "invalida").ok, false);
});

test("update: verificarAtualizacao (feliz, sem update, erro HTTP/rede)", async () => {
  const release = {
    tag_name: "v1.3.0",
    draft: false,
    prerelease: false,
    assets: [
      { name: "geoguessr-menu-v1.3.0.zip", browser_download_url: "https://github.com/o/r/releases/download/v1.3.0/geoguessr-menu-v1.3.0.zip" },
      { name: "geoguessr-menu-v1.3.0.zip.sha256", browser_download_url: "https://github.com/o/r/releases/download/v1.3.0/geoguessr-menu-v1.3.0.zip.sha256" },
      { name: "geoguessr-menu-v1.3.0.zip.sig", browser_download_url: "https://github.com/o/r/releases/download/v1.3.0/geoguessr-menu-v1.3.0.zip.sig" },
    ],
  };
  let modo: "ok" | "404" | "rede" = "ok";
  const fetchImpl = (async () => {
    if (modo === "404") return respostaFake("{}", 404);
    if (modo === "rede") throw new Error("offline");
    return respostaFake(JSON.stringify(release));
  }) as typeof fetch;
  const r = await verificarAtualizacao({ fetchImpl, versaoAtual: "1.2.0" });
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.disponivel, true);
  const mesmo = await verificarAtualizacao({ fetchImpl, versaoAtual: "1.3.0" });
  assert.equal(mesmo.ok, true);
  if (mesmo.ok) assert.equal(mesmo.disponivel, false);
  modo = "404";
  const e404 = await verificarAtualizacao({ fetchImpl, versaoAtual: "1.2.0" });
  assert.equal(e404.ok, false);
  if (!e404.ok) assert.equal(e404.motivo, "http-404");
  modo = "rede";
  const ered = await verificarAtualizacao({ fetchImpl, versaoAtual: "1.2.0" });
  assert.equal(ered.ok, false);
  if (!ered.ok) assert.equal(ered.motivo, "rede");
  // API fora do GitHub e recusada.
  const ruim = await verificarAtualizacao({ fetchImpl, versaoAtual: "1.2.0", apiUrl: "https://evil.example/releases" });
  assert.equal(ruim.ok, false);
});

const ENTREGAVEIS_ZIP: EntradaTeste[] = [
  { nome: "geoguessr-menu-v1.3.0/package.json", dados: JSON.stringify({ name: "geoguessr-menu", version: "1.3.0" }), deflate: true },
  { nome: "geoguessr-menu-v1.3.0/dist/core/core.js", dados: "// novo core\n", deflate: true },
  { nome: "geoguessr-menu-v1.3.0/dist/host/node-cdp/cli.js", dados: "// novo cli\n" },
  { nome: "geoguessr-menu-v1.3.0/dist/novo.js", dados: "// arquivo novo\n" },
  { nome: "geoguessr-menu-v1.3.0/node/node.exe", dados: "NAO-TOCAR-NO-NODE" },
  { nome: "geoguessr-menu-v1.3.0/data/selectors.json", dados: "{\"nao\":\"tocar\"}" },
];

test("update: extrairZip (store/deflate, CRC, caminho inseguro)", () => {
  const zip = montarZip(ENTREGAVEIS_ZIP);
  const r = extrairZip(zip);
  assert.equal(r.ok, true);
  if (r.ok) {
    assert.equal(r.entradas.length, ENTREGAVEIS_ZIP.length);
    assert.equal(r.entradas[0]?.dados.toString("utf8"), ENTREGAVEIS_ZIP[0]?.dados);
    const norm = normalizarEntradasPacote(r.entradas);
    assert.notEqual(norm, null);
    assert.equal(norm?.[0]?.nome, "package.json");
  }
  assert.equal(extrairZip(Buffer.from("nao-zip")).ok, false);
  const ruim = montarZip([{ nome: "../evil.txt", dados: "x" }]);
  const r2 = extrairZip(ruim);
  assert.equal(r2.ok, false);
  if (!r2.ok) assert.equal(r2.motivo, "zip-caminho-inseguro");
  const zipCorrompido = montarZip([{ nome: "a.txt", dados: "conteudo" }]);
  zipCorrompido[30 + 5] = (zipCorrompido[30 + 5] ?? 0) ^ 0xff;
  assert.equal(extrairZip(zipCorrompido).ok, false);
});

test("update: verificarPacoteZip e baixarAtualizacao", async () => {
  const zip = montarZip(ENTREGAVEIS_ZIP);
  const a = parChaves();
  const hex = sha256Hex(zip);
  const sig = assinar(zip, a.privada);
  assert.equal(verificarPacoteZip({ bytes: zip, sha256Texto: `${hex}  x.zip\n`, assinaturaB64: sig, chavePublicaB64: a.publica }).ok, true);
  const badHash = verificarPacoteZip({ bytes: zip, sha256Texto: `${"0".repeat(64)}  x.zip\n`, assinaturaB64: sig, chavePublicaB64: a.publica });
  assert.equal(badHash.ok, false);
  if (!badHash.ok) assert.equal(badHash.motivo, "hash-divergente");
  const badSig = verificarPacoteZip({ bytes: zip, sha256Texto: hex, assinaturaB64: sig, chavePublicaB64: parChaves().publica });
  assert.equal(badSig.ok, false);
  if (!badSig.ok) assert.equal(badSig.motivo, "assinatura-invalida");

  const release: ReleaseInfo = {
    tag: "v1.3.0",
    versao: "1.3.0",
    zipNome: "geoguessr-menu-v1.3.0.zip",
    zipUrl: "https://github.com/o/r/releases/download/v1.3.0/geoguessr-menu-v1.3.0.zip",
    sha256Url: "https://github.com/o/r/releases/download/v1.3.0/geoguessr-menu-v1.3.0.zip.sha256",
    sigUrl: "https://github.com/o/r/releases/download/v1.3.0/geoguessr-menu-v1.3.0.zip.sig",
    notas: "",
    publicadoEm: null,
  };
  let defeito: "nenhum" | "sig" | "hash" | "zip-404" = "nenhum";
  const fetchImpl = (async (url: string | URL | Request) => {
    const u = String(url);
    if (u === release.sigUrl) return respostaFake(defeito === "sig" ? assinar(Buffer.from("outro"), a.privada) : `${sig}\n`);
    if (u === release.sha256Url) return respostaFake(defeito === "hash" ? `${"1".repeat(64)}  x.zip\n` : `${hex}  x.zip\n`);
    if (u === release.zipUrl) return defeito === "zip-404" ? respostaFake("", 404) : respostaFake(zip);
    return respostaFake("", 404);
  }) as typeof fetch;

  const ok = await baixarAtualizacao({ fetchImpl, release, chavePublicaB64: a.publica });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.pacote.sha256, hex);
    assert.equal(ok.pacote.bytes.length, zip.length);
  }
  defeito = "sig";
  const s = await baixarAtualizacao({ fetchImpl, release, chavePublicaB64: a.publica });
  assert.equal(s.ok, false);
  if (!s.ok) assert.equal(s.motivo, "assinatura-invalida");
  defeito = "hash";
  const h = await baixarAtualizacao({ fetchImpl, release, chavePublicaB64: a.publica });
  assert.equal(h.ok, false);
  if (!h.ok) assert.equal(h.motivo, "hash-divergente");
  defeito = "zip-404";
  const z = await baixarAtualizacao({ fetchImpl, release, chavePublicaB64: a.publica });
  assert.equal(z.ok, false);
  if (!z.ok) assert.equal(z.motivo, "http-404");
});

test("update: aplicar, rollback e falhas preservam o pacote", (t) => {
  const dir = tempDir(t);
  const raiz = join(dir, "pacote");
  const dataDir = join(dir, "data");
  mkdirSync(join(raiz, "dist", "core"), { recursive: true });
  mkdirSync(join(raiz, "dist", "host", "node-cdp"), { recursive: true });
  mkdirSync(join(raiz, "node"), { recursive: true });
  mkdirSync(join(raiz, "data"), { recursive: true });
  writeFileSync(join(raiz, "package.json"), JSON.stringify({ name: "geoguessr-menu", version: "1.2.0" }));
  writeFileSync(join(raiz, "dist", "core", "core.js"), "// core antigo\n");
  writeFileSync(join(raiz, "dist", "host", "node-cdp", "cli.js"), "// cli antigo\n");
  writeFileSync(join(raiz, "node", "node.exe"), "NODE-ATUAL");
  writeFileSync(join(raiz, "data", "selectors.json"), "{\"local\":true}");
  writeFileSync(join(raiz, "dist", "remover.txt"), "nao existe no zip");
  assert.equal(lerVersaoPacote(raiz), "1.2.0");

  const zip = montarZip(ENTREGAVEIS_ZIP);
  const a = parChaves();
  const hex = sha256Hex(zip);
  const sig = assinar(zip, a.privada);
  const zipPath = join(dataDir, "updates", "geoguessr-menu-v1.3.0.zip");
  mkdirSync(join(dataDir, "updates"), { recursive: true });
  writeFileSync(zipPath, zip);

  // Hash errado e assinatura errada nao tocam em nada.
  const rh = aplicarAtualizacao({ dataDir, raizPacote: raiz, zipPath, versaoNova: "1.3.0", versaoAnterior: "1.2.0", sha256Esperado: "0".repeat(64), assinaturaB64: sig, chavePublicaB64: a.publica });
  assert.equal(rh.ok, false);
  if (!rh.ok) assert.equal(rh.motivo, "hash-divergente");
  const rs = aplicarAtualizacao({ dataDir, raizPacote: raiz, zipPath, versaoNova: "1.3.0", versaoAnterior: "1.2.0", sha256Esperado: hex, assinaturaB64: sig, chavePublicaB64: parChaves().publica });
  assert.equal(rs.ok, false);
  if (!rs.ok) assert.equal(rs.motivo, "assinatura-invalida");
  assert.equal(readFileSync(join(raiz, "dist", "core", "core.js"), "utf8"), "// core antigo\n");

  const ok = aplicarAtualizacao({ dataDir, raizPacote: raiz, zipPath, versaoNova: "1.3.0", versaoAnterior: "1.2.0", sha256Esperado: hex, assinaturaB64: sig, chavePublicaB64: a.publica });
  assert.equal(ok.ok, true);
  assert.equal(ok.arquivos, 4);
  assert.equal(lerVersaoPacote(raiz), "1.3.0");
  assert.equal(readFileSync(join(raiz, "dist", "core", "core.js"), "utf8"), "// novo core\n");
  assert.equal(readFileSync(join(raiz, "dist", "host", "node-cdp", "cli.js"), "utf8"), "// novo cli\n");
  assert.equal(readFileSync(join(raiz, "dist", "novo.js"), "utf8"), "// arquivo novo\n");
  assert.equal(readFileSync(join(raiz, "dist", "remover.txt"), "utf8"), "nao existe no zip");
  assert.equal(readFileSync(join(raiz, "node", "node.exe"), "utf8"), "NODE-ATUAL");
  assert.equal(readFileSync(join(raiz, "data", "selectors.json"), "utf8"), "{\"local\":true}");
  const est = lerEstadoUpdates(dataDir);
  assert.equal(est.ultimaAcao, "aplicado");
  assert.equal(est.instalado?.versaoNova, "1.3.0");

  const rb = rollbackAtualizacao({ dataDir, raizPacote: raiz });
  assert.equal(rb.ok, true);
  assert.equal(rb.versaoRestaurada, "1.2.0");
  assert.equal(lerVersaoPacote(raiz), "1.2.0");
  assert.equal(readFileSync(join(raiz, "dist", "core", "core.js"), "utf8"), "// core antigo\n");
  assert.equal(readFileSync(join(raiz, "dist", "host", "node-cdp", "cli.js"), "utf8"), "// cli antigo\n");
  assert.equal(readFileSync(join(raiz, "dist", "remover.txt"), "utf8"), "nao existe no zip");
  assert.equal(lerEstadoUpdates(dataDir).instalado, null);
  const rb2 = rollbackAtualizacao({ dataDir, raizPacote: raiz });
  assert.equal(rb2.ok, false);
  if (!rb2.ok) assert.equal(rb2.motivo, "sem-atualizacao");
});

test("update: pacote sem layout obrigatorio e rejeitado; estado persiste baixado", (t) => {
  const dir = tempDir(t);
  const raiz = join(dir, "pacote");
  const dataDir = join(dir, "data");
  mkdirSync(raiz, { recursive: true });
  const zip = montarZip([{ nome: "geoguessr-menu-v1.3.0/apenas.txt", dados: "x" }]);
  const zipPath = join(dir, "invalido.zip");
  writeFileSync(zipPath, zip);
  const r = aplicarAtualizacao({ dataDir, raizPacote: raiz, zipPath, versaoNova: "1.3.0", versaoAnterior: "1.2.0" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(r.motivo, "pacote-invalido");

  const a = parChaves();
  const valido = montarZip(ENTREGAVEIS_ZIP);
  const hex = sha256Hex(valido);
  const sig = assinar(valido, a.privada);
  const info = salvarPacoteBaixado(dataDir, {
    bytes: valido,
    sha256: hex,
    assinatura: sig,
    release: {
      tag: "v1.3.0",
      versao: "1.3.0",
      zipNome: "geoguessr-menu-v1.3.0.zip",
      zipUrl: "https://github.com/o/r/x.zip",
      sha256Url: "https://github.com/o/r/x.zip.sha256",
      sigUrl: "https://github.com/o/r/x.zip.sig",
      notas: "",
      publicadoEm: null,
    },
  });
  assert.notEqual(info, null);
  assert.equal(info?.sha256, hex);
  assert.equal(lerEstadoUpdates(dataDir).baixado?.versao, "1.3.0");
  assert.equal(readFileSync(info!.arquivo).length, valido.length);
});

// --- CLI + hub --------------------------------------------------------------
test("etapa 2: CLI flags de config remota", () => {
  const padrao = parseArgsHost([]);
  assert.equal(padrao.ok, true);
  if (padrao.ok) {
    assert.equal(padrao.args.remoteConfig, true);
    assert.match(padrao.args.remoteConfigUrl, /^https:\/\/raw\.githubusercontent\.com\//);
  }
  const off = parseArgsHost(["--no-remote-config"]);
  assert.equal(off.ok, true);
  if (off.ok) assert.equal(off.args.remoteConfig, false);
  const custom = parseArgsHost(["--remote-config-url", "https://exemplo.invalid/remoto.json"]);
  assert.equal(custom.ok, true);
  if (custom.ok) assert.equal(custom.args.remoteConfigUrl, "https://exemplo.invalid/remoto.json");
  assert.equal(parseArgsHost(["--remote-config-url"]).ok, false);
  assert.equal(parseArgsHost(["--remote-config-url", "ftp://x"]).ok, false);
});

test("etapa 2: acoes do hub allow-list", () => {
  for (const acao of ["update-check", "update-instalar", "update-rollback", "remote-config-refresh"]) {
    assert.equal((ACOES_HUB as readonly string[]).includes(acao), true);
    assert.equal(acaoHubValida(acao), true);
  }
  assert.equal(acaoHubValida("exec-shell"), false);
  const limite = new LimiteTaxaPonte(10, 60_000, () => 1);
  const v = validarRequisicaoHub({
    metodo: "POST",
    corpo: JSON.stringify({ acao: "update-check" }),
    cabecalhos: {},
    token: null,
    limite,
  });
  assert.equal(v.ok, true);
  if (v.ok) assert.equal(v.acao, "update-check");
});
