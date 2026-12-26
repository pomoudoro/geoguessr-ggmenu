/**
 * Fase 5: screencast opcional do CDP (`Page.startScreencast`) para OCR/visao.
 *
 * Mantem apenas o ultimo frame PNG em memoria (sem gravar em disco), com
 * fps/qualidade/dimensoes limitados por `normalizarConfigScreencast`, responde
 * `Page.screencastFrameAck` em todo frame (o Chrome pausa o fluxo se o ack nao
 * vier) e para com `Page.stopScreencast` no shutdown. O host usa o frame
 * recente no lugar do `Page.captureScreenshot` quando disponivel; sem frame
 * fresco (ou em formato JPEG) cai no screenshot normal.
 */
import { recortarPngCentro } from "./png.js";

export type FormatoScreencast = "png" | "jpeg";

export interface ConfigScreencast {
  formato: FormatoScreencast;
  /** Qualidade JPEG (1..100); ignorada em PNG. */
  qualidade: number;
  maxWidth: number;
  maxHeight: number;
  /** Envia 1 a cada N frames (1 = todos; 10 ~= 6 fps a 60 Hz). */
  everyNthFrame: number;
  /** Idade maxima (ms) do frame para reutilizar no OCR/visao. */
  maxIdadeMs: number;
  /** Recorta a regiao central do pano (como o clip do screenshot). */
  recorte: boolean;
}

export const SCREENCAST_PADRAO: Readonly<ConfigScreencast> = {
  formato: "png",
  qualidade: 70,
  maxWidth: 1280,
  maxHeight: 720,
  everyNthFrame: 10,
  maxIdadeMs: 1000,
  recorte: true,
};

export const SCREENCAST_LIMITES = {
  qualidade: [1, 100],
  maxWidth: [320, 1920],
  maxHeight: [240, 1080],
  everyNthFrame: [1, 60],
  maxIdadeMs: [150, 5000],
} as const;

const MAX_BASE64_SCREENCAST = 12_000_000;
const MAX_BYTES_FRAME = 8_000_000;

function inteiroFaixa(v: unknown, padrao: number, min: number, max: number): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : Number.NaN;
  if (!Number.isFinite(n)) return padrao;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

export function normalizarConfigScreencast(bruto?: Partial<ConfigScreencast> | null): ConfigScreencast {
  const b = (bruto ?? {}) as Partial<ConfigScreencast>;
  const formato: FormatoScreencast = b.formato === "jpeg" ? "jpeg" : "png";
  return {
    formato,
    qualidade: inteiroFaixa(b.qualidade, SCREENCAST_PADRAO.qualidade, SCREENCAST_LIMITES.qualidade[0], SCREENCAST_LIMITES.qualidade[1]),
    maxWidth: inteiroFaixa(b.maxWidth, SCREENCAST_PADRAO.maxWidth, SCREENCAST_LIMITES.maxWidth[0], SCREENCAST_LIMITES.maxWidth[1]),
    maxHeight: inteiroFaixa(b.maxHeight, SCREENCAST_PADRAO.maxHeight, SCREENCAST_LIMITES.maxHeight[0], SCREENCAST_LIMITES.maxHeight[1]),
    everyNthFrame: inteiroFaixa(
      b.everyNthFrame,
      SCREENCAST_PADRAO.everyNthFrame,
      SCREENCAST_LIMITES.everyNthFrame[0],
      SCREENCAST_LIMITES.everyNthFrame[1],
    ),
    maxIdadeMs: inteiroFaixa(b.maxIdadeMs, SCREENCAST_PADRAO.maxIdadeMs, SCREENCAST_LIMITES.maxIdadeMs[0], SCREENCAST_LIMITES.maxIdadeMs[1]),
    recorte: b.recorte !== false,
  };
}

export interface CdpScreencast {
  enviarBruto(
    method: string,
    params?: Record<string, unknown>,
    sessionId?: string,
    timeoutMs?: number,
  ): Promise<{ error?: { message?: string }; result?: Record<string, unknown> }>;
}

export interface QuadroPronto {
  png: Uint8Array;
  idadeMs: number;
  recortado: boolean;
}

export interface ResumoScreencast {
  ativo: boolean;
  sessao: string | null;
  config: ConfigScreencast;
  frames: number;
  acks: number;
  erros: number;
  recusas: number;
  ultimoFrameBytes: number | null;
  ultimoFrameIdadeMs: number | null;
}

interface UltimoFrame {
  png: Uint8Array;
  recebidoMs: number;
  /** Recorte central memoizado (null = ainda nao calculado; igual a png = sem recorte). */
  recorte: Uint8Array | null;
}

export class ScreencastLocal {
  readonly config: ConfigScreencast;
  #sessaoCdp: string | null = null;
  #ultimo: UltimoFrame | null = null;
  #frames = 0;
  #acks = 0;
  #erros = 0;
  #recusas = 0;
  #ultimoFrameBytes: number | null = null;

  constructor(config?: Partial<ConfigScreencast> | null) {
    this.config = normalizarConfigScreencast(config);
  }

  get ativa(): boolean {
    return this.#sessaoCdp !== null;
  }

  get sessao(): string | null {
    return this.#sessaoCdp;
  }

  /** Inicia o screencast na sessao CDP indicada (parametros normalizados/limitados). */
  async iniciar(cdp: CdpScreencast, sessionId: string): Promise<boolean> {
    if (typeof sessionId !== "string" || sessionId === "") return false;
    if (this.#sessaoCdp === sessionId) return true;
    if (this.#sessaoCdp !== null) await this.parar(cdp);
    const params: Record<string, unknown> = {
      format: this.config.formato,
      maxWidth: this.config.maxWidth,
      maxHeight: this.config.maxHeight,
      everyNthFrame: this.config.everyNthFrame,
    };
    if (this.config.formato === "jpeg") params.quality = this.config.qualidade;
    try {
      const r = await cdp.enviarBruto("Page.startScreencast", params, sessionId, 3000);
      if (r.error !== undefined) {
        this.#erros++;
        return false;
      }
      this.#sessaoCdp = sessionId;
      this.#ultimo = null;
      return true;
    } catch {
      this.#erros++;
      return false;
    }
  }

  /**
   * Trata `Page.screencastFrame`: responde o ack (best-effort) e guarda o
   * ultimo frame PNG valido dentro do teto de memoria. Nunca lanca.
   */
  async aoFrame(
    cdp: CdpScreencast,
    cdpSessionId: string | undefined,
    params: Record<string, unknown>,
    agoraMs: number = Date.now(),
  ): Promise<void> {
    const frameSessao = params.sessionId;
    try {
      if (cdpSessionId === undefined || cdpSessionId !== this.#sessaoCdp) {
        this.#recusas++;
        return;
      }
      if (typeof frameSessao === "number" && Number.isFinite(frameSessao) && typeof cdpSessionId === "string") {
        try {
          const ack = await cdp.enviarBruto(
            "Page.screencastFrameAck",
            { sessionId: Math.trunc(frameSessao) },
            cdpSessionId,
            1500,
          );
          if (ack.error === undefined) this.#acks++;
          else this.#erros++;
        } catch {
          this.#erros++;
        }
      }
      this.#frames++;
      if (this.config.formato !== "png") {
        // JPEG nao e consumido pelo OCR local (precisa PNG); so conta o frame.
        this.#recusas++;
        return;
      }
      const data = params.data;
      if (typeof data !== "string" || data === "" || data.length > MAX_BASE64_SCREENCAST) {
        this.#erros++;
        return;
      }
      const bytes = Buffer.from(data, "base64");
      if (bytes.length === 0 || bytes.length > MAX_BYTES_FRAME || bytes[0] !== 137 || bytes[1] !== 80) {
        this.#erros++;
        return;
      }
      this.#ultimo = { png: bytes, recebidoMs: agoraMs, recorte: null };
      this.#ultimoFrameBytes = bytes.length;
    } catch {
      this.#erros++;
    }
  }

  /** Frame PNG recente (ja recortado no centro quando `recorte` esta ligado). */
  quadroFresco(agoraMs: number = Date.now()): QuadroPronto | null {
    const ultimo = this.#ultimo;
    if (ultimo === null || this.config.formato !== "png") return null;
    const idadeMs = agoraMs - ultimo.recebidoMs;
    if (idadeMs < 0 || idadeMs > this.config.maxIdadeMs) return null;
    if (!this.config.recorte) return { png: ultimo.png, idadeMs, recortado: false };
    if (ultimo.recorte === null) ultimo.recorte = recortarPngCentro(ultimo.png);
    return { png: ultimo.recorte, idadeMs, recortado: ultimo.recorte !== ultimo.png };
  }

  /** Para o screencast (best-effort) e limpa o frame em memoria. */
  async parar(cdp: CdpScreencast | null): Promise<void> {
    const sid = this.#sessaoCdp;
    this.#sessaoCdp = null;
    this.#ultimo = null;
    if (sid === null || cdp === null) return;
    try {
      await cdp.enviarBruto("Page.stopScreencast", {}, sid, 1500);
    } catch {
      /* sessao pode ter sumido */
    }
  }

  /** Sessao CDP sumiu (detach/reconexao): limpa sem enviar comando. */
  aoDessanexar(sessionId: string): void {
    if (this.#sessaoCdp !== sessionId) return;
    this.#sessaoCdp = null;
    this.#ultimo = null;
  }

  limpar(): void {
    this.#sessaoCdp = null;
    this.#ultimo = null;
  }

  resumo(agoraMs: number = Date.now()): ResumoScreencast {
    const idade = this.#ultimo === null ? null : Math.max(0, agoraMs - this.#ultimo.recebidoMs);
    return {
      ativo: this.#sessaoCdp !== null,
      sessao: this.#sessaoCdp === null ? null : this.#sessaoCdp.slice(0, 8),
      config: { ...this.config },
      frames: this.#frames,
      acks: this.#acks,
      erros: this.#erros,
      recusas: this.#recusas,
      ultimoFrameBytes: this.#ultimoFrameBytes,
      ultimoFrameIdadeMs: idade,
    };
  }
}
