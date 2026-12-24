import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  GEOCLIP_ARQUIVOS,
  GEOCLIP_COORDENADAS,
  GEOCLIP_LADO_IMAGEM,
  GEOCLIP_TAMANHO_BYTES,
  GEOCLIP_VERSAO,
  GeoClipLocal,
  dirGeoClipPadrao,
  instalarArquivosPacote,
  instalarGeoClip,
  normalizarVetor,
  prepararEntradaGeoClip,
  produtoEscalar,
  removerGeoClip,
  statusGeoClip,
  topKGeoClip,
  type ArquivoGeoClip,
} from "../src/host/node-cdp/geoclip.js";

function tempDir(): string {
  return mkdtempSync(path.join(os.tmpdir(), "gg-geoclip-test-"));
}

function sha(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

test("geoclip: manifesto fixa URLs, tamanhos e sha256 e soma ~210 MB", () => {
  assert.equal(GEOCLIP_ARQUIVOS.length, 7);
  assert.equal(GEOCLIP_TAMANHO_BYTES > 220_000_000 && GEOCLIP_TAMANHO_BYTES < 221_000_000, true);
  for (const a of GEOCLIP_ARQUIVOS) {
    assert.match(a.url, /^https:\/\//);
    assert.match(a.sha256, /^[a-f0-9]{64}$/);
    assert.equal(a.bytes > 0, true);
  }
  assert.equal(GEOCLIP_ARQUIVOS.some((a) => a.nome === "vision_model_q4.onnx"), true);
  assert.equal(GEOCLIP_ARQUIVOS.some((a) => a.nome === "ort.wasm.min.mjs"), true);
  assert.equal(dirGeoClipPadrao("/dados").endsWith(path.join("pacotes", "geoclip")), true);
  assert.equal(GEOCLIP_VERSAO.includes("geoclip"), true);
});

test("geoclip: status detecta ausente, parcial e arquivo com tamanho errado", () => {
  const dir = tempDir();
  try {
    const alvo = path.join(dir, "geoclip");
    const s0 = statusGeoClip(alvo);
    assert.equal(s0.instalado, false);
    assert.equal(s0.faltando.length, GEOCLIP_ARQUIVOS.length);
    assert.equal(s0.bytes, 0);
    mkdirSync(alvo, { recursive: true });
    writeFileSync(path.join(alvo, "coordinates_100K.bin"), Buffer.alloc(100));
    const s1 = statusGeoClip(alvo);
    assert.equal(s1.instalado, false);
    assert.equal(s1.faltando.includes("coordinates_100K.bin"), true);
    assert.equal(s1.faltando.includes("vision_model_q4.onnx"), true);
    assert.equal(s1.arquivos.find((a) => a.nome === "coordinates_100K.bin")?.ok, false);
    assert.equal(s1.arquivos.find((a) => a.nome === "coordinates_100K.bin")?.bytes, 100);
    mkdirSync(`${alvo}.parcial`, { recursive: true });
    assert.equal(statusGeoClip(alvo).parcial, true);
    const r = removerGeoClip(alvo);
    assert.equal(r.ok, true);
    assert.equal(existsSync(alvo), false);
    assert.equal(existsSync(`${alvo}.parcial`), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("geoclip: instalador atomico verifica bytes/sha256 e limpa staging em falha", async () => {
  const dir = tempDir();
  try {
    const b1 = Buffer.from("modelo-fake-123");
    const b2 = Buffer.from("coords-fake");
    const arquivos: ArquivoGeoClip[] = [
      { nome: "a.bin", url: "https://exemplo/a.bin", bytes: b1.length, sha256: sha(b1) },
      { nome: "b.bin", url: "https://exemplo/b.bin", bytes: b2.length, sha256: sha(b2) },
    ];
    const chamadas: string[] = [];
    const fetchFake = (async (url: string | URL | Request) => {
      const u = String(url);
      chamadas.push(u);
      const corpo = u.endsWith("/a.bin") ? b1 : b2;
      return new Response(corpo, { status: 200 });
    }) as typeof fetch;
    const alvo = path.join(dir, "pacote");
    const progresso: string[] = [];
    const ok = await instalarArquivosPacote(alvo, arquivos, {
      fetchImpl: fetchFake,
      onProgresso: (p) => progresso.push(`${p.indice + 1}/${p.total}:${p.arquivo}`),
    });
    assert.deepEqual(ok, { ok: true, motivo: null });
    assert.deepEqual(progresso, ["1/2:a.bin", "2/2:b.bin"]);
    assert.deepEqual(readFileSync(path.join(alvo, "a.bin")), b1);
    assert.deepEqual(readFileSync(path.join(alvo, "b.bin")), b2);
    assert.equal(existsSync(`${alvo}.parcial`), false);
    assert.equal(chamadas.length, 2);

    // sha errado no segundo arquivo: staging removido e pacote anterior intacto
    const ruim: ArquivoGeoClip[] = [
      arquivos[0]!,
      { ...arquivos[1]!, sha256: "0".repeat(64) },
    ];
    const falha = await instalarArquivosPacote(alvo, ruim, { fetchImpl: fetchFake });
    assert.equal(falha.ok, false);
    assert.match(falha.motivo ?? "", /b\.bin: sha256 invalido/);
    assert.equal(existsSync(`${alvo}.parcial`), false);
    assert.deepEqual(readFileSync(path.join(alvo, "a.bin")), b1);

    // tamanho errado
    const tamanho = await instalarArquivosPacote(alvo, [{ ...arquivos[0]!, bytes: 999 }], { fetchImpl: fetchFake });
    assert.equal(tamanho.ok, false);
    assert.match(tamanho.motivo ?? "", /tamanho/);

    // HTTP 404
    const fetch404 = (async () => new Response("no", { status: 404 })) as typeof fetch;
    const http = await instalarArquivosPacote(alvo, [arquivos[0]!], { fetchImpl: fetch404 });
    assert.equal(http.ok, false);
    assert.match(http.motivo ?? "", /HTTP 404/);

    // falha de rede (fetch rejeita)
    const fetchErro = (async () => {
      throw new Error("offline");
    }) as typeof fetch;
    const rede = await instalarArquivosPacote(alvo, [arquivos[0]!], { fetchImpl: fetchErro });
    assert.equal(rede.ok, false);
    assert.match(rede.motivo ?? "", /falha de rede/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("geoclip: instalarGeoClip sem pacote real falha no primeiro arquivo e nao cria final", async () => {
  const dir = tempDir();
  try {
    const alvo = path.join(dir, "geoclip");
    const fetchFake = (async () => new Response("x", { status: 200 })) as typeof fetch;
    const r = await instalarGeoClip(alvo, { fetchImpl: fetchFake, timeoutMs: 1000 });
    assert.equal(r.ok, false);
    assert.match(r.motivo ?? "", /tamanho/);
    assert.equal(existsSync(alvo), false);
    assert.equal(existsSync(`${alvo}.parcial`), false);
    assert.equal(r.status.instalado, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("geoclip: pre-processamento CLIP gera CHW 224x224 normalizado", () => {
  const w = 320;
  const h = 200;
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = 255;
    data[i * 4 + 1] = 0;
    data[i * 4 + 2] = 128;
    data[i * 4 + 3] = 255;
  }
  const out = prepararEntradaGeoClip({ width: w, height: h, data });
  assert.equal(out.length, 3 * GEOCLIP_LADO_IMAGEM * GEOCLIP_LADO_IMAGEM);
  const area = GEOCLIP_LADO_IMAGEM * GEOCLIP_LADO_IMAGEM;
  const esperadoR = (255 / 255 - 0.48145466) / 0.26862954;
  const esperadoG = (0 / 255 - 0.4578275) / 0.26130258;
  const esperadoB = (128 / 255 - 0.40821073) / 0.27577711;
  assert.equal(Math.abs(out[0]! - esperadoR) < 1e-4, true);
  assert.equal(Math.abs(out[area]! - esperadoG) < 1e-4, true);
  assert.equal(Math.abs(out[2 * area]! - esperadoB) < 1e-4, true);
  assert.equal(Number.isFinite(out[out.length - 1]!), true);
  // gradiente horizontal e center crop: metade esquerda/escuro vs direita/claro
  const grad = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      grad[i] = x < w / 2 ? 0 : 255;
      grad[i + 3] = 255;
    }
  }
  const og = prepararEntradaGeoClip({ width: w, height: h, data: grad });
  const esquerda = og[Math.floor(224 / 2) - 10]!;
  const direita = og[Math.floor(224 / 2) + 10]!;
  assert.equal(esquerda < -1, true);
  assert.equal(direita > 1, true);
});

test("geoclip: normalizacao, produto escalar e topK com softmax global", () => {
  const v = normalizarVetor(new Float32Array([3, 4]));
  assert.equal(Math.abs(v[0]! - 0.6) < 1e-6, true);
  assert.equal(Math.abs(v[1]! - 0.8) < 1e-6, true);
  const zero = normalizarVetor(new Float32Array([0, 0]));
  assert.deepEqual([...zero], [0, 0]);
  assert.equal(Math.abs(produtoEscalar(new Float32Array([1, 2]), new Float32Array([9, 3, 4]), 1) - 11) < 1e-6, true);

  // logits com pico claro; probabilidades somam 1 e topK ordena
  const n = 1000;
  const logits = new Float32Array(n);
  logits.fill(0);
  logits[10] = 5;
  logits[20] = 4.9;
  logits[30] = 4.8;
  const coords = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    coords[i * 2] = i === 10 ? 46.6 : i === 20 ? 35.68 : i === 30 ? -23.55 : 0;
    coords[i * 2 + 1] = i === 10 ? 2.2 : i === 20 ? 139.69 : i === 30 ? -46.63 : 0;
  }
  const top = topKGeoClip(logits, coords, 3);
  assert.equal(top.length, 3);
  assert.equal(top[0]!.lat, 46.6);
  assert.equal(top[0]!.pais, "FR");
  assert.equal(top[1]!.pais, "JP");
  assert.equal(top[2]!.pais, "BR");
  assert.equal(top[0]!.prob > top[1]!.prob, true);
  assert.equal(top[1]!.prob > top[2]!.prob, true);
  // softmax global inclui os 997 zeros: prob baixa e soma plausivel
  assert.equal(top[0]!.prob < 0.5 && top[0]!.prob > 0.1, true);
  // topK limita a 5
  assert.equal(topKGeoClip(logits, coords, 50).length, 5);
  assert.deepEqual(topKGeoClip(new Float32Array(0), coords, 3), []);
});

test("geoclip: GeoClipLocal sem pacote falha sem lancar e status reflete diretorio", async () => {
  const dir = tempDir();
  try {
    const alvo = path.join(dir, "geoclip");
    const g = new GeoClipLocal({ dir: alvo });
    assert.equal(g.dir, path.resolve(alvo));
    assert.equal(g.status().instalado, false);
    const r = await g.reconhecer(new Uint8Array([1, 2, 3]));
    assert.equal(r.ok, false);
    assert.equal(r.erro, "imagem-invalida");
    // PNG valido minimo (fixture) mas pacote ausente
    const fixture = readFileSync(path.resolve(process.cwd(), "tests", "fixtures", "ocr-sample.png"));
    const r2 = await g.reconhecer(fixture);
    assert.equal(r2.ok, false);
    assert.equal(r2.erro, "pacote-ausente");
    assert.equal(r2.modelo, GEOCLIP_VERSAO);
    assert.deepEqual(r2.candidatos, []);
    assert.equal(typeof r2.duracao_ms, "number");
    // PNG invalido
    const r3 = await g.reconhecer(new Uint8Array(64).fill(7));
    assert.equal(r3.ok, false);
    assert.equal(r3.erro, "png-invalido");
    await g.fechar();
    await g.fechar();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("geoclip: inferencia real (opcional) quando GG_GEOCLIP_DIR aponta para o pacote", async (t) => {
  const dir = process.env.GG_GEOCLIP_DIR;
  if (!dir || !statusGeoClip(dir).completo) {
    t.skip("defina GG_GEOCLIP_DIR com o pacote completo para rodar a inferencia real");
    return;
  }
  const fixture = process.env.GG_GEOCLIP_IMG ?? path.resolve(process.cwd(), "tests", "fixtures", "ocr-sample.png");
  if (!existsSync(fixture)) {
    t.skip("imagem de teste ausente");
    return;
  }
  const g = new GeoClipLocal({ dir });
  const r = await g.reconhecer(readFileSync(fixture), { topK: 3, timeoutMs: 120_000 });
  await g.fechar();
  assert.equal(r.ok, true, r.erro ?? "");
  assert.equal(r.candidatos.length, 3);
  for (const c of r.candidatos) {
    assert.equal(c.lat >= -90 && c.lat <= 90, true);
    assert.equal(c.lng >= -180 && c.lng <= 180, true);
    assert.equal(c.prob > 0 && c.prob <= 1, true);
  }
});
