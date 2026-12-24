/**
 * OCR local embutido (tesseract.js WASM, Apache-2.0) para ler placas, nomes de
 * rua e idioma de um screenshot do pano. 100% offline e sem API key.
 *
 * O runtime vive em `dist/ocr/` (gerado por `npm run build:ocr`): o worker e o
 * core WASM ficam fixos em `worker.cjs`/`tesseract-core-simd-lstm.wasm`, com
 * `eng` + `por` traineddata. O `OcrLocal` carrega o runtime sob demanda e
 * reaproveita o worker entre chamadas; nada e baixado da rede.
 */
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
export const OCR_TEXTO_MAX = 2000;
export const OCR_LINGUAS_PADRAO = "eng+por";
function mensagem(erro) {
    if (erro instanceof Error)
        return erro.message;
    return String(erro);
}
function truncarErro(texto) {
    return texto.replace(/\s+/g, " ").trim().slice(0, 240);
}
/** Diretorio do runtime OCR: `GG_OCR_DIR` ou `dist/ocr` relativo ao modulo. */
export function dirOcrPadrao() {
    const env = process.env.GG_OCR_DIR;
    if (typeof env === "string" && env.trim() !== "")
        return path.resolve(env.trim());
    return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "ocr");
}
/** Normaliza o texto do OCR: remove controles/bidi/PUA, colapsa espacos e limita. */
export function sanitizarTextoOcr(v, max = OCR_TEXTO_MAX) {
    if (typeof v !== "string")
        return "";
    return v
        .replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, " ")
        .replace(/[\uE000-\uF8FF]/g, " ")
        .replace(/[\u{F0000}-\u{FFFFD}]/gu, " ")
        .replace(/[ \t]+/g, " ")
        .replace(/\s*\n\s*/g, "\n")
        .replace(/\n{2,}/g, "\n")
        .trim()
        .slice(0, Math.max(0, max));
}
/** Le e valida o manifest do runtime OCR; `null` se ausente/invalido. */
export function lerManifestOcr(dir = dirOcrPadrao()) {
    try {
        const bruto = JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8"));
        if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto))
            return null;
        return bruto;
    }
    catch {
        return null;
    }
}
function arquivosObrigatorios(dir) {
    const m = lerManifestOcr(dir);
    const nomes = new Set(["runtime.cjs", "worker.cjs", "tesseract-core-simd-lstm.wasm"]);
    for (const lingua of m?.linguas ?? ["eng", "por"])
        nomes.add(`${lingua}.traineddata.gz`);
    return [...nomes];
}
/** `true` quando runtime, worker, core WASM e traineddata existem no diretorio. */
export function ocrDisponivel(dir = dirOcrPadrao()) {
    try {
        return arquivosObrigatorios(dir).every((nome) => existsSync(path.join(dir, nome)));
    }
    catch {
        return false;
    }
}
function carregarRuntimeNode(caminho) {
    const req = createRequire(import.meta.url);
    return req(caminho);
}
export class OcrLocal {
    #dir;
    #carregar;
    #workerPromise = null;
    #worker = null;
    #inicializado = false;
    #erro = null;
    #ultimoErro = null;
    #linguas;
    constructor(opcoes = {}) {
        this.#dir = path.resolve(opcoes.dir ?? dirOcrPadrao());
        this.#carregar = opcoes.carregarRuntime ?? carregarRuntimeNode;
        this.#linguas = opcoes.linguas ?? OCR_LINGUAS_PADRAO;
    }
    get dir() {
        return this.#dir;
    }
    status() {
        const m = lerManifestOcr(this.#dir);
        const disponivel = ocrDisponivel(this.#dir);
        let bytes = 0;
        for (const info of Object.values(m?.arquivos ?? {})) {
            if (typeof info?.bytes === "number" && Number.isFinite(info.bytes))
                bytes += info.bytes;
        }
        if (bytes === 0 && disponivel) {
            try {
                for (const nome of arquivosObrigatorios(this.#dir))
                    bytes += statSync(path.join(this.#dir, nome)).size;
            }
            catch {
                bytes = 0;
            }
        }
        return {
            disponivel,
            inicializado: this.#inicializado,
            dir: this.#dir,
            linguas: [...(m?.linguas ?? ["eng", "por"])],
            bytes,
            erro: this.#erro ?? this.#ultimoErro,
        };
    }
    #obterWorker() {
        if (this.#workerPromise !== null)
            return this.#workerPromise;
        const runtimePath = path.join(this.#dir, "runtime.cjs");
        if (!ocrDisponivel(this.#dir)) {
            return Promise.reject(new Error("ocr-indisponivel"));
        }
        this.#workerPromise = (async () => {
            try {
                const runtime = this.#carregar(runtimePath);
                const createWorker = runtime.createWorker ?? runtime.default?.createWorker;
                if (typeof createWorker !== "function")
                    throw new Error("runtime-ocr-invalido");
                const worker = await createWorker(this.#linguas, 1, {
                    workerPath: path.join(this.#dir, "worker.cjs"),
                    langPath: this.#dir,
                    cacheMethod: "none",
                    gzip: true,
                    logger: () => undefined,
                });
                this.#worker = worker;
                this.#inicializado = true;
                this.#erro = null;
                return worker;
            }
            catch (erro) {
                this.#workerPromise = null;
                this.#worker = null;
                this.#inicializado = false;
                this.#erro = truncarErro(mensagem(erro));
                throw erro;
            }
        })();
        return this.#workerPromise;
    }
    /**
     * Reconhece o texto de uma imagem PNG/JPEG em memoria. Nunca lanca:
     * disponibilidade/erro viram `{ok:false, erro}`.
     */
    async reconhecer(imagem, opcoes = {}) {
        const inicio = Date.now();
        const base = {
            ok: false,
            texto: "",
            confianca: null,
            duracao_ms: null,
            idiomas: [],
            erro: null,
        };
        if (!(imagem instanceof Uint8Array) || imagem.length < 8) {
            return { ...base, erro: "imagem-invalida", duracao_ms: 0 };
        }
        if (!ocrDisponivel(this.#dir)) {
            return { ...base, erro: "ocr-indisponivel", duracao_ms: 0 };
        }
        let timer = null;
        try {
            const limite = opcoes.timeoutMs;
            const tarefa = (async () => {
                const worker = await this.#obterWorker();
                return worker.recognize(imagem);
            })();
            const res = limite !== undefined && limite > 0
                ? await Promise.race([
                    tarefa,
                    new Promise((_, rej) => {
                        timer = setTimeout(() => rej(new Error("ocr-timeout")), limite);
                    }),
                ])
                : await tarefa;
            if (timer !== null)
                clearTimeout(timer);
            const texto = sanitizarTextoOcr(res?.data?.text);
            const confBruta = res?.data?.confidence;
            const confianca = typeof confBruta === "number" && Number.isFinite(confBruta)
                ? Math.max(0, Math.min(100, Math.round(confBruta * 10) / 10))
                : null;
            const duracao = Date.now() - inicio;
            this.#ultimoErro = null;
            if (texto === "") {
                return {
                    ok: true,
                    texto: "",
                    confianca,
                    duracao_ms: duracao,
                    idiomas: this.status().linguas,
                    erro: null,
                };
            }
            return {
                ok: true,
                texto,
                confianca,
                duracao_ms: duracao,
                idiomas: this.status().linguas,
                erro: null,
            };
        }
        catch (erro) {
            if (timer !== null)
                clearTimeout(timer);
            const motivo = truncarErro(mensagem(erro)) || "ocr-falhou";
            this.#ultimoErro = motivo;
            return { ...base, erro: motivo, duracao_ms: Date.now() - inicio };
        }
    }
    async fechar() {
        const worker = this.#worker;
        this.#worker = null;
        this.#workerPromise = null;
        this.#inicializado = false;
        if (worker === null)
            return;
        try {
            await worker.terminate();
        }
        catch {
            /* worker ja encerrado */
        }
    }
}
