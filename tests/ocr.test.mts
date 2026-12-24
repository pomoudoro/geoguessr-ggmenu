import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  OCR_LINGUAS_PADRAO,
  OCR_TEXTO_MAX,
  OcrLocal,
  dirOcrPadrao,
  lerManifestOcr,
  ocrDisponivel,
  sanitizarTextoOcr,
  type RuntimeOcr,
  type TrabalhadorOcr,
} from "../src/host/node-cdp/ocr.js";

function dirFakeOcr(): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "gg-ocr-"));
  for (const nome of ["runtime.cjs", "worker.cjs", "tesseract-core-simd-lstm.wasm", "eng.traineddata.gz", "por.traineddata.gz"]) {
    writeFileSync(path.join(dir, nome), "x");
  }
  writeFileSync(
    path.join(dir, "manifest.json"),
    JSON.stringify({
      runtime: "fake",
      linguas: ["eng", "por"],
      arquivos: {
        "runtime.cjs": { bytes: 10, sha256: "a" },
        "worker.cjs": { bytes: 20, sha256: "b" },
      },
    }),
  );
  return dir;
}

test("ocr: sanitizarTextoOcr limpa controles, bidi, PUA e limita tamanho", () => {
  assert.equal(sanitizarTextoOcr(undefined), "");
  assert.equal(sanitizarTextoOcr(123), "");
  assert.equal(sanitizarTextoOcr("  Rua\u0000 das\u200b Flores\n\n123  "), "Rua das Flores\n123");
  assert.equal(sanitizarTextoOcr("A\u202eB\ufeffC\uE000D"), "A B C D");
  assert.equal(sanitizarTextoOcr("x".repeat(OCR_TEXTO_MAX + 50)).length, OCR_TEXTO_MAX);
  assert.equal(sanitizarTextoOcr("abcdef", 4), "abcd");
});

test("ocr: disponibilidade e manifest em diretorio fake e ausente", () => {
  const dir = dirFakeOcr();
  try {
    assert.equal(ocrDisponivel(dir), true);
    const m = lerManifestOcr(dir);
    assert.equal(m?.runtime, "fake");
    assert.deepEqual(m?.linguas, ["eng", "por"]);
    const ocr = new OcrLocal({ dir });
    const st = ocr.status();
    assert.equal(st.disponivel, true);
    assert.equal(st.inicializado, false);
    assert.equal(st.bytes, 30);
    assert.deepEqual(st.linguas, ["eng", "por"]);
    assert.equal(st.erro, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const vazio = mkdtempSync(path.join(os.tmpdir(), "gg-ocr-vazio-"));
  try {
    assert.equal(ocrDisponivel(vazio), false);
    assert.equal(lerManifestOcr(vazio), null);
    const ocr = new OcrLocal({ dir: vazio });
    assert.equal(ocr.status().disponivel, false);
  } finally {
    rmSync(vazio, { recursive: true, force: true });
  }
});

test("ocr: diretorio padrao e dist/ocr (ou GG_OCR_DIR)", () => {
  const anterior = process.env.GG_OCR_DIR;
  try {
    delete process.env.GG_OCR_DIR;
    assert.equal(dirOcrPadrao().replace(/\\/g, "/").endsWith("/ocr"), true);
    process.env.GG_OCR_DIR = path.join(os.tmpdir(), "ocr-custom");
    assert.equal(dirOcrPadrao(), path.resolve(os.tmpdir(), "ocr-custom"));
  } finally {
    if (anterior === undefined) delete process.env.GG_OCR_DIR;
    else process.env.GG_OCR_DIR = anterior;
  }
});

test("ocr: reconhecer usa worker sob demanda, reaproveita e sanitiza texto", async () => {
  const dir = dirFakeOcr();
  try {
    const chamadas: string[] = [];
    const encerrados: number[] = [];
    let reconhecer = 0;
    const worker: TrabalhadorOcr = {
      async recognize(imagem) {
        reconhecer++;
        assert.equal(imagem instanceof Uint8Array, true);
        return { data: { text: "\u200bRua das Flores 123\nBoulangerie de Paris\u0000", confidence: 94.567 } };
      },
      async terminate() {
        encerrados.push(1);
        return true;
      },
    };
    const runtime: RuntimeOcr = {
      async createWorker(linguas, oem, opcoes) {
        chamadas.push(linguas, String(oem), String(opcoes.cacheMethod), String(opcoes.gzip));
        assert.equal(opcoes.workerPath, path.join(dir, "worker.cjs"));
        assert.equal(opcoes.langPath, dir);
        return worker;
      },
    };
    let carregamentos = 0;
    const ocr = new OcrLocal({
      dir,
      carregarRuntime: (caminho) => {
        carregamentos++;
        assert.equal(caminho, path.join(dir, "runtime.cjs"));
        return runtime;
      },
    });
    const img = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
    const r1 = await ocr.reconhecer(img);
    assert.equal(r1.ok, true);
    assert.equal(r1.texto, "Rua das Flores 123\nBoulangerie de Paris");
    assert.equal(r1.confianca, 94.6);
    assert.deepEqual(r1.idiomas, ["eng", "por"]);
    assert.equal(r1.erro, null);
    assert.equal(typeof r1.duracao_ms, "number");
    assert.equal(ocr.status().inicializado, true);
    const r2 = await ocr.reconhecer(img);
    assert.equal(r2.ok, true);
    assert.equal(carregamentos, 1);
    assert.equal(reconhecer, 2);
    assert.equal(chamadas[0], OCR_LINGUAS_PADRAO);
    assert.equal(chamadas[2], "none");
    assert.equal(chamadas[3], "true");
    await ocr.fechar();
    assert.equal(encerrados.length, 1);
    assert.equal(ocr.status().inicializado, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("ocr: entradas invalidas, diretorio ausente e falhas do worker nao lancam", async () => {
  const dir = dirFakeOcr();
  try {
    const ocr = new OcrLocal({ dir, carregarRuntime: () => ({}) });
    const invalida = await ocr.reconhecer(new Uint8Array([1, 2]));
    assert.equal(invalida.ok, false);
    assert.equal(invalida.erro, "imagem-invalida");
    const r = await ocr.reconhecer(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 9]));
    assert.equal(r.ok, false);
    assert.equal(r.erro, "runtime-ocr-invalido");
    assert.equal(ocr.status().inicializado, false);
    // segunda tentativa continua permitida (worker promise resetado apos erro)
    const r2 = await ocr.reconhecer(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 9]));
    assert.equal(r2.ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const ocrVazio = new OcrLocal({ dir: path.join(os.tmpdir(), "gg-ocr-nao-existe-xyz") });
  const r = await ocrVazio.reconhecer(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]));
  assert.equal(r.ok, false);
  assert.equal(r.erro, "ocr-indisponivel");
});

test("ocr: worker que lanca ou estoura timeout vira resultado de erro", async () => {
  const dir = dirFakeOcr();
  try {
    const runtime: RuntimeOcr = {
      async createWorker() {
        return {
          async recognize() {
            throw new Error("wasm explodiu");
          },
          terminate() {},
        };
      },
    };
    const ocr = new OcrLocal({ dir, carregarRuntime: () => runtime });
    const r = await ocr.reconhecer(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1]));
    assert.equal(r.ok, false);
    assert.match(r.erro ?? "", /wasm explodiu/);
    assert.match(ocr.status().erro ?? "", /wasm explodiu/);
    await ocr.fechar();

    const lento: RuntimeOcr = {
      async createWorker() {
        return {
          recognize: () => new Promise(() => undefined),
          terminate() {},
        };
      },
    };
    const ocr2 = new OcrLocal({ dir, carregarRuntime: () => lento });
    const r2 = await ocr2.reconhecer(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1]), { timeoutMs: 15 });
    assert.equal(r2.ok, false);
    assert.equal(r2.erro, "ocr-timeout");
    await ocr2.fechar();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("ocr: runtime real em dist/ocr reconhece o PNG de fixture", async (t) => {
  const dir = path.resolve(process.cwd(), "dist", "ocr");
  if (!ocrDisponivel(dir)) {
    t.skip("dist/ocr ausente (rode npm run build:ocr)");
    return;
  }
  const fixture = path.resolve(process.cwd(), "tests", "fixtures", "ocr-sample.png");
  if (!existsSync(fixture)) {
    t.skip("fixture ocr-sample.png ausente");
    return;
  }
  const ocr = new OcrLocal({ dir });
  try {
    const r = await ocr.reconhecer(readFileSync(fixture), { timeoutMs: 30000 });
    assert.equal(r.ok, true, r.erro ?? "");
    assert.match(r.texto, /Flores/i);
    assert.match(r.texto, /Paris/i);
    assert.equal((r.confianca ?? 0) > 50, true);
    assert.equal(ocr.status().inicializado, true);
  } finally {
    await ocr.fechar();
  }
});
