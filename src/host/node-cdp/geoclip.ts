/**
 * Modelo local opcional de pais (GeoCLIP, ONNX via onnxruntime-web). 100%
 * offline depois de instalado e sem API key. O pacote (~210 MB) e baixado em
 * 1 clique pelo hub local para `<dataDir>/pacotes/geoclip/`, com tamanho e
 * SHA-256 fixos; nenhum byte executa rede durante a inferencia.
 *
 * Modelo: Xenova/geoclip-large-patch14 (MIT, checkpoint q4) + onnxruntime-web
 * 1.22.0 (Apache-2.0). Saida: top-k coordenadas (lat/lng) + probabilidade.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { decodificarPng } from "./png.js";
import { paisMaisProximo } from "../../core/pistas.js";

export const GEOCLIP_VERSAO = "geoclip-large-patch14-q4";
export const GEOCLIP_LICENCA = "MIT (modelo) + Apache-2.0 (onnxruntime-web)";
export const GEOCLIP_MODEL_ID = "Xenova/geoclip-large-patch14";
export const GEOCLIP_SCORE_ESCALA = Math.exp(3.681034803390503);
export const GEOCLIP_COORDENADAS = 100000;
export const GEOCLIP_LADO_IMAGEM = 224;
export const GEOCLIP_BATCH_COORDS = 512;

export interface ArquivoGeoClip {
  nome: string;
  url: string;
  bytes: number;
  sha256: string;
}

const HF = "https://huggingface.co/Xenova/geoclip-large-patch14/resolve/main";
const JSDELIVR = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist";

export const GEOCLIP_ARQUIVOS: readonly ArquivoGeoClip[] = [
  {
    nome: "vision_model_q4.onnx",
    url: `${HF}/onnx/vision_model_q4.onnx`,
    bytes: 198_558_769,
    sha256: "56ab09986e2645d40d1f1699cb26440f515df27babd4c283f0851b18eeffc310",
  },
  {
    nome: "location_model_quantized.onnx",
    url: `${HF}/onnx/location_model_quantized.onnx`,
    bytes: 9_515_134,
    sha256: "c605968905a634392587673203a75e87b912e61dcb6b8a63d6c94998d7a295f2",
  },
  {
    nome: "coordinates_100K.bin",
    url: `${HF}/gps_gallery/coordinates_100K.bin`,
    bytes: 800_000,
    sha256: "428bce04a09f854bbd4c09b97b7cabccda9cc9d2debc073145e10ccab228979f",
  },
  {
    nome: "preprocessor_config.json",
    url: `${HF}/preprocessor_config.json`,
    bytes: 315,
    sha256: "0a70aaa5de2ccb5e222b0e7e3ea347a3da051c3588c763cdd23b4d80bbf96b65",
  },
  {
    nome: "ort.wasm.min.mjs",
    url: `${JSDELIVR}/ort.wasm.min.mjs`,
    bytes: 48_259,
    sha256: "6ef726f355b791129f7ddf3f62e7877a16b9b777abe87004b8ab306e6b9cf265",
  },
  {
    nome: "ort-wasm-simd-threaded.mjs",
    url: `${JSDELIVR}/ort-wasm-simd-threaded.mjs`,
    bytes: 20_856,
    sha256: "30dd851d9c00622940500f71ddd2ff8820c5cb65270816080175b958705385a8",
  },
  {
    nome: "ort-wasm-simd-threaded.wasm",
    url: `${JSDELIVR}/ort-wasm-simd-threaded.wasm`,
    bytes: 11_210_254,
    sha256: "71aef04959c5c1b6de461b6538e2058e306610034a85aad2742d0c7fd4533fe4",
  },
];

export const GEOCLIP_TAMANHO_BYTES = GEOCLIP_ARQUIVOS.reduce((s, a) => s + a.bytes, 0);

export interface StatusGeoClip {
  instalado: boolean;
  completo: boolean;
  parcial: boolean;
  caminho: string;
  bytes: number;
  total_bytes: number;
  arquivos: Array<{ nome: string; ok: boolean; bytes: number; esperado: number }>;
  faltando: string[];
  versao: string;
  licenca: string;
}

/** Diretorio padrao do pacote: `<dataDir>/pacotes/geoclip`. */
export function dirGeoClipPadrao(dataDir: string = "data"): string {
  return path.join(dataDir, "pacotes", "geoclip");
}

export function statusGeoClip(dir: string = dirGeoClipPadrao()): StatusGeoClip {
  const arquivos: StatusGeoClip["arquivos"] = [];
  const faltando: string[] = [];
  let bytes = 0;
  let completo = true;
  for (const a of GEOCLIP_ARQUIVOS) {
    const caminho = path.join(dir, a.nome);
    let tamanho = 0;
    let ok = false;
    try {
      if (existsSync(caminho)) {
        tamanho = statSync(caminho).size;
        ok = tamanho === a.bytes;
      }
    } catch {
      ok = false;
    }
    if (ok) bytes += tamanho;
    else {
      completo = false;
      faltando.push(a.nome);
    }
    arquivos.push({ nome: a.nome, ok, bytes: tamanho, esperado: a.bytes });
  }
  const parcial = existsSync(`${dir}.parcial`);
  return {
    instalado: completo,
    completo,
    parcial,
    caminho: dir,
    bytes,
    total_bytes: GEOCLIP_TAMANHO_BYTES,
    arquivos,
    faltando,
    versao: GEOCLIP_VERSAO,
    licenca: GEOCLIP_LICENCA,
  };
}

export interface ResultadoInstalacaoGeoClip {
  ok: boolean;
  motivo: string | null;
  status: StatusGeoClip;
}

const instalacoesEmCurso = new Set<string>();

function mensagem(erro: unknown): string {
  if (erro instanceof Error) return erro.message;
  return String(erro);
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export interface OpcoesInstalacaoGeoClip {
  fetchImpl?: typeof fetch;
  /** Timeout por arquivo (default 10 min). */
  timeoutMs?: number;
  onProgresso?: (info: { arquivo: string; indice: number; total: number }) => void;
}

/**
 * Baixa e verifica uma lista de arquivos para `dir` (escrita atomica:
 * staging `.parcial` -> rename). Nunca lanca; usado pelo pacote GeoCLIP e
 * testavel com manifestos pequenos.
 */
export async function instalarArquivosPacote(
  dir: string,
  arquivos: readonly ArquivoGeoClip[],
  opcoes: OpcoesInstalacaoGeoClip = {},
): Promise<{ ok: boolean; motivo: string | null }> {
  const alvo = path.resolve(dir);
  if (instalacoesEmCurso.has(alvo)) return { ok: false, motivo: "instalacao-em-andamento" };
  instalacoesEmCurso.add(alvo);
  const staging = `${alvo}.parcial`;
  const fetchImpl = opcoes.fetchImpl ?? fetch;
  const timeoutMs =
    typeof opcoes.timeoutMs === "number" && Number.isFinite(opcoes.timeoutMs) && opcoes.timeoutMs >= 1000
      ? Math.round(opcoes.timeoutMs)
      : 600_000;
  let falha: string | null = null;
  try {
    rmSync(staging, { recursive: true, force: true });
    mkdirSync(staging, { recursive: true });
    for (let i = 0; i < arquivos.length; i++) {
      const a = arquivos[i]!;
      try {
        opcoes.onProgresso?.({ arquivo: a.nome, indice: i, total: arquivos.length });
      } catch {
        /* callback de progresso nunca derruba */
      }
      let resp: Response;
      try {
        resp = await fetchImpl(a.url, { signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
      } catch (erro) {
        throw new Error(`${a.nome}: falha de rede (${mensagem(erro).slice(0, 120)})`);
      }
      if (!resp.ok) throw new Error(`${a.nome}: HTTP ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.byteLength !== a.bytes) throw new Error(`${a.nome}: tamanho ${buf.byteLength} != ${a.bytes}`);
      const hash = sha256Hex(buf);
      if (hash !== a.sha256) throw new Error(`${a.nome}: sha256 invalido`);
      writeFileSync(path.join(staging, a.nome), buf);
    }
    rmSync(alvo, { recursive: true, force: true });
    mkdirSync(path.dirname(alvo), { recursive: true });
    renameSync(staging, alvo);
    return { ok: true, motivo: null };
  } catch (erro) {
    falha = mensagem(erro).slice(0, 240);
    try {
      rmSync(staging, { recursive: true, force: true });
    } catch {
      /* limpeza best-effort */
    }
    return { ok: false, motivo: falha };
  } finally {
    instalacoesEmCurso.delete(alvo);
  }
}

/**
 * Baixa e verifica o pacote GeoCLIP para `dir` (escrita atomica: staging
 * `.parcial` -> rename). Nunca lanca; devolve o status final.
 */
export async function instalarGeoClip(
  dir: string = dirGeoClipPadrao(),
  opcoes: OpcoesInstalacaoGeoClip = {},
): Promise<ResultadoInstalacaoGeoClip> {
  const alvo = path.resolve(dir);
  const antes = statusGeoClip(alvo);
  if (antes.completo) return { ok: true, motivo: "ja-instalado", status: antes };
  const r = await instalarArquivosPacote(alvo, GEOCLIP_ARQUIVOS, opcoes);
  const depois = statusGeoClip(alvo);
  if (!r.ok) return { ok: false, motivo: r.motivo, status: depois };
  return { ok: depois.completo, motivo: depois.completo ? null : "incompleto", status: depois };
}

/** Remove o pacote instalado (e staging parcial). Nunca lanca. */
export function removerGeoClip(dir: string = dirGeoClipPadrao()): ResultadoInstalacaoGeoClip {
  const alvo = path.resolve(dir);
  try {
    rmSync(alvo, { recursive: true, force: true });
    rmSync(`${alvo}.parcial`, { recursive: true, force: true });
    return { ok: true, motivo: null, status: statusGeoClip(alvo) };
  } catch (erro) {
    return { ok: false, motivo: mensagem(erro).slice(0, 240), status: statusGeoClip(alvo) };
  }
}

export interface CandidatoGeoClip {
  lat: number;
  lng: number;
  prob: number;
  pais: string | null;
}

export interface ResultadoGeoClip {
  ok: boolean;
  candidatos: CandidatoGeoClip[];
  erro: string | null;
  duracao_ms: number;
  modelo: string;
}

const MEDIA_CLIP = [0.48145466, 0.4578275, 0.40821073] as const;
const DESVIO_CLIP = [0.26862954, 0.26130258, 0.27577711] as const;

function limitar(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Pre-processamento CLIP: redimensiona o menor lado para 224 (bilinear),
 * faz center crop 224x224, converte para CHW float32 normalizado.
 */
export function prepararEntradaGeoClip(imagem: { width: number; height: number; data: Uint8Array }): Float32Array {
  const W = imagem.width;
  const H = imagem.height;
  const lado = GEOCLIP_LADO_IMAGEM;
  const escala = lado / Math.min(W, H);
  const rw = Math.max(lado, Math.round(W * escala));
  const rh = Math.max(lado, Math.round(H * escala));
  const red = new Uint8Array(rw * rh * 3);
  for (let y = 0; y < rh; y++) {
    // mapeamento half-pixel (alinha com interpolacao bilinear do PIL/torchvision)
    const sy = limitar((y + 0.5) / escala - 0.5, 0, H - 1);
    const y0 = Math.floor(sy);
    const y1 = Math.min(H - 1, y0 + 1);
    const fy = sy - y0;
    for (let x = 0; x < rw; x++) {
      const sx = limitar((x + 0.5) / escala - 0.5, 0, W - 1);
      const x0 = Math.floor(sx);
      const x1 = Math.min(W - 1, x0 + 1);
      const fx = sx - x0;
      const i00 = (y0 * W + x0) * 4;
      const i10 = (y0 * W + x1) * 4;
      const i01 = (y1 * W + x0) * 4;
      const i11 = (y1 * W + x1) * 4;
      const w00 = (1 - fx) * (1 - fy);
      const w10 = fx * (1 - fy);
      const w01 = (1 - fx) * fy;
      const w11 = fx * fy;
      const o = (y * rw + x) * 3;
      for (let c = 0; c < 3; c++) {
        const v =
          imagem.data[i00 + c]! * w00 +
          imagem.data[i10 + c]! * w10 +
          imagem.data[i01 + c]! * w01 +
          imagem.data[i11 + c]! * w11;
        red[o + c] = Math.round(v);
      }
    }
  }
  const cropX = Math.floor((rw - lado) / 2);
  const cropY = Math.floor((rh - lado) / 2);
  const area = lado * lado;
  const out = new Float32Array(3 * area);
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const src = ((cropY + y) * rw + (cropX + x)) * 3;
      const dst = y * lado + x;
      for (let c = 0; c < 3; c++) {
        const norm = red[src + c]! / 255;
        out[c * area + dst] = (norm - MEDIA_CLIP[c]!) / DESVIO_CLIP[c]!;
      }
    }
  }
  return out;
}

/** Normaliza um vetor float32 in-place; devolve o proprio buffer. */
export function normalizarVetor(v: Float32Array): Float32Array {
  let soma = 0;
  for (let i = 0; i < v.length; i++) soma += v[i]! * v[i]!;
  const n = Math.sqrt(soma);
  if (n > 0) {
    for (let i = 0; i < v.length; i++) v[i] = v[i]! / n;
  }
  return v;
}

export function produtoEscalar(a: Float32Array, b: Float32Array, offsetB = 0): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[offsetB + i]!;
  return s;
}

/** Top-k de logits (maior primeiro) com softmax aplicado sobre todos os logits. */
export function topKGeoClip(
  logits: Float32Array,
  coords: Float32Array,
  k = 3,
): CandidatoGeoClip[] {
  const n = Math.min(logits.length, Math.floor(coords.length / 2));
  if (n <= 0) return [];
  let max = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < n; i++) {
    const v = logits[i]!;
    if (v > max) max = v;
  }
  let soma = 0;
  for (let i = 0; i < n; i++) soma += Math.exp(logits[i]! - max);
  const escolhidos: Array<{ i: number; v: number }> = [];
  const limite = Math.max(1, Math.min(5, Math.round(k)));
  for (let i = 0; i < n; i++) {
    const v = logits[i]!;
    if (escolhidos.length < limite) {
      escolhidos.push({ i, v });
      escolhidos.sort((a, b) => b.v - a.v);
    } else if (v > escolhidos[escolhidos.length - 1]!.v) {
      escolhidos[escolhidos.length - 1] = { i, v };
      escolhidos.sort((a, b) => b.v - a.v);
    }
  }
  return escolhidos.map(({ i, v }) => {
    const lat = coords[i * 2] ?? 0;
    const lng = coords[i * 2 + 1] ?? 0;
    const prob = soma > 0 ? Math.exp(v - max) / soma : 0;
    return {
      lat: Math.round(lat * 1e5) / 1e5,
      lng: Math.round(lng * 1e5) / 1e5,
      prob: Math.round(prob * 1e6) / 1e6,
      pais: paisMaisProximo(lat, lng),
    };
  });
}

interface SessaoOrt {
  inputNames: string[];
  outputNames: string[];
  run(feeds: Record<string, unknown>): Promise<Record<string, { data: Float32Array; dims?: number[] }>>;
  release?(): Promise<void> | void;
}

interface RuntimeOrt {
  Tensor: new (tipo: string, data: Float32Array, dims: number[]) => unknown;
  InferenceSession: {
    create(bytes: Uint8Array, opcoes?: Record<string, unknown>): Promise<SessaoOrt>;
  };
  env?: { logLevel?: string; wasm?: { numThreads?: number; wasmPaths?: string } };
}

interface SessoesGeoClip {
  ort: RuntimeOrt;
  vision: SessaoOrt;
  location: SessaoOrt;
  coords: Float32Array;
  inputVision: string;
  inputLocation: string;
  outputVision: string;
  outputLocation: string;
}

export type CarregadorOrtGeoClip = (caminhoOrt: string) => Promise<RuntimeOrt>;

async function carregarOrtNode(caminho: string): Promise<RuntimeOrt> {
  const mod = (await import(pathToFileURL(caminho).href)) as { default?: RuntimeOrt } & Partial<RuntimeOrt>;
  const ort = mod.default ?? (mod as RuntimeOrt);
  if (!ort || typeof ort.InferenceSession?.create !== "function") throw new Error("ort-invalido");
  return ort;
}

export interface OpcoesGeoClipLocal {
  dir?: string;
  /** Injetavel em testes para nao carregar o runtime real. */
  carregarOrt?: CarregadorOrtGeoClip;
}

/**
 * Inferencia GeoCLIP local: sessoes ONNX criadas sob demanda e reaproveitadas
 * entre rodadas do mesmo host. `reconhecer` nunca lanca.
 */
export class GeoClipLocal {
  readonly #dir: string;
  readonly #carregarOrt: CarregadorOrtGeoClip;
  #sessoes: SessoesGeoClip | null = null;
  #carregando: Promise<SessoesGeoClip> | null = null;

  constructor(opcoes: OpcoesGeoClipLocal = {}) {
    this.#dir = path.resolve(opcoes.dir ?? dirGeoClipPadrao());
    this.#carregarOrt = opcoes.carregarOrt ?? carregarOrtNode;
  }

  get dir(): string {
    return this.#dir;
  }

  status(): StatusGeoClip {
    return statusGeoClip(this.#dir);
  }

  async #obterSessoes(): Promise<SessoesGeoClip> {
    if (this.#sessoes !== null) return this.#sessoes;
    if (this.#carregando !== null) return this.#carregando;
    this.#carregando = (async () => {
      const st = statusGeoClip(this.#dir);
      if (!st.completo) throw new Error("pacote-ausente");
      const ort = await this.#carregarOrt(path.join(this.#dir, "ort.wasm.min.mjs"));
      try {
        if (ort.env?.wasm) {
          ort.env.wasm.numThreads = 1;
          ort.env.wasm.wasmPaths = `${pathToFileURL(this.#dir).href.replace(/\/?$/, "/")}`;
        }
        if (ort.env) ort.env.logLevel = "error";
      } catch {
        /* env pode ser somente leitura em runtime alternativo */
      }
      const opcoesSessao = { executionProviders: ["wasm"] };
      const visionBytes = new Uint8Array(readFileSync(path.join(this.#dir, "vision_model_q4.onnx")));
      const locationBytes = new Uint8Array(readFileSync(path.join(this.#dir, "location_model_quantized.onnx")));
      const vision = await ort.InferenceSession.create(visionBytes, opcoesSessao);
      const location = await ort.InferenceSession.create(locationBytes, opcoesSessao);
      const coordsBytes = readFileSync(path.join(this.#dir, "coordinates_100K.bin"));
      const coords = new Float32Array(
        coordsBytes.buffer.slice(coordsBytes.byteOffset, coordsBytes.byteOffset + coordsBytes.byteLength),
      );
      if (coords.length !== GEOCLIP_COORDENADAS * 2) throw new Error("coordinates-invalido");
      const inputVision = vision.inputNames[0] ?? "pixel_values";
      const inputLocation = location.inputNames[0] ?? "location";
      const outputVision = vision.outputNames[0] ?? "image_embeds";
      const outputLocation = location.outputNames[0] ?? "location_embeds";
      const s: SessoesGeoClip = {
        ort,
        vision,
        location,
        coords,
        inputVision,
        inputLocation,
        outputVision,
        outputLocation,
      };
      this.#sessoes = s;
      return s;
    })();
    try {
      return await this.#carregando;
    } catch (erro) {
      this.#sessoes = null;
      throw erro;
    } finally {
      this.#carregando = null;
    }
  }

  /**
   * Reconhece a localizacao provavel de um PNG em memoria. Nunca lanca:
   * falha vira `{ok:false, erro}`. `topK` 1..5 (default 3).
   */
  async reconhecer(
    imagemPng: Uint8Array,
    opcoes: { topK?: number; timeoutMs?: number } = {},
  ): Promise<ResultadoGeoClip> {
    const inicio = Date.now();
    const base: ResultadoGeoClip = {
      ok: false,
      candidatos: [],
      erro: null,
      duracao_ms: 0,
      modelo: GEOCLIP_VERSAO,
    };
    if (!(imagemPng instanceof Uint8Array) || imagemPng.length < 33) {
      return { ...base, erro: "imagem-invalida", duracao_ms: 0 };
    }
    const imagem = decodificarPng(imagemPng);
    if (imagem === null) return { ...base, erro: "png-invalido", duracao_ms: 0 };
    const limite = opcoes.timeoutMs;
    let timer: ReturnType<typeof setTimeout> | null = null;
    try {
      const tarefa = (async () => {
        const s = await this.#obterSessoes();
        const pixels = prepararEntradaGeoClip(imagem);
        const inV = new s.ort.Tensor("float32", pixels, [1, 3, GEOCLIP_LADO_IMAGEM, GEOCLIP_LADO_IMAGEM]);
        const outV = await s.vision.run({ [s.inputVision]: inV });
        const embVBruto = outV[s.outputVision]?.data;
        if (!embVBruto || embVBruto.length === 0) throw new Error("vision-sem-saida");
        const embV = normalizarVetor(Float32Array.from(embVBruto));
        const dim = embV.length;
        const n = GEOCLIP_COORDENADAS;
        const logits = new Float32Array(n);
        for (let off = 0; off < n; off += GEOCLIP_BATCH_COORDS) {
          const lote = Math.min(GEOCLIP_BATCH_COORDS, n - off);
          const coordsLote = s.coords.subarray(off * 2, (off + lote) * 2);
          const inL = new s.ort.Tensor("float32", coordsLote, [lote, 2]);
          const outL = await s.location.run({ [s.inputLocation]: inL });
          const out = outL[s.outputLocation];
          if (!out) throw new Error("location-sem-saida");
          const data = out.data;
          for (let j = 0; j < lote; j++) {
            const baseJ = j * dim;
            let soma = 0;
            for (let d = 0; d < dim; d++) soma += data[baseJ + d]! * data[baseJ + d]!;
            const norm = Math.sqrt(soma) || 1;
            let dot = 0;
            for (let d = 0; d < dim; d++) dot += data[baseJ + d]! * embV[d]!;
            logits[off + j] = GEOCLIP_SCORE_ESCALA * (dot / norm);
          }
        }
        return topKGeoClip(logits, s.coords, opcoes.topK ?? 3);
      })();
      const candidatos =
        typeof limite === "number" && Number.isFinite(limite) && limite > 0
          ? await Promise.race([
              tarefa,
              new Promise<never>((_, rej) => {
                timer = setTimeout(() => rej(new Error("ia-timeout")), limite);
              }),
            ])
          : await tarefa;
      if (timer !== null) clearTimeout(timer);
      if (candidatos.length === 0) {
        return { ...base, erro: "sem-candidatos", duracao_ms: Date.now() - inicio };
      }
      return { ok: true, candidatos, erro: null, duracao_ms: Date.now() - inicio, modelo: GEOCLIP_VERSAO };
    } catch (erro) {
      if (timer !== null) clearTimeout(timer);
      const motivo = mensagem(erro).replace(/\s+/g, " ").trim().slice(0, 240) || "ia-falhou";
      return { ...base, erro: motivo, duracao_ms: Date.now() - inicio };
    }
  }

  async fechar(): Promise<void> {
    const s = this.#sessoes;
    this.#sessoes = null;
    if (s === null) return;
    try {
      await s.vision.release?.();
    } catch {
      /* sessao ja liberada */
    }
    try {
      await s.location.release?.();
    } catch {
      /* sessao ja liberada */
    }
  }
}
