/**
 * Cliente CDP mínimo do host (Node 24, WebSocket nativo) em flatten mode.
 * Sessões são registradas pelo host a partir dos eventos do browser.
 */

export interface EventoCDP {
  method: string;
  params: Record<string, unknown>;
  sessionId: string | null;
}

export interface ResultadoCDP {
  result?: Record<string, unknown>;
  error?: { code?: number; message?: string };
}

interface Pendente {
  resolver: (v: ResultadoCDP) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class ClienteCDP {
  readonly #ws: WebSocket;
  #proximoId = 0;
  readonly #pendentes = new Map<number, Pendente>();
  #fechado = false;
  aoEvento: ((evento: EventoCDP) => void) | null = null;
  aoFecharCb: (() => void) | null = null;

  constructor(ws: WebSocket) {
    this.#ws = ws;
    ws.addEventListener("message", (ev) => { this.#aoMensagem(ev); });
    ws.addEventListener("close", () => { this.#aoFechar(); });
    ws.addEventListener("error", () => { /* o close vem em seguida */ });
  }

  get fechado(): boolean {
    return this.#fechado;
  }

  #texto(dados: unknown): string {
    if (typeof dados === "string") return dados;
    if (dados instanceof ArrayBuffer) return Buffer.from(dados).toString("utf8");
    if (ArrayBuffer.isView(dados)) return Buffer.from(dados.buffer, dados.byteOffset, dados.byteLength).toString("utf8");
    return String(dados);
  }

  #aoMensagem(ev: MessageEvent): void {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(this.#texto(ev.data)) as Record<string, unknown>;
    } catch {
      return;
    }
    const id = typeof msg.id === "number" ? msg.id : null;
    if (id !== null) {
      const pendente = this.#pendentes.get(id);
      if (pendente !== undefined) {
        this.#pendentes.delete(id);
        clearTimeout(pendente.timer);
        const result = (msg.result !== null && typeof msg.result === "object" ? msg.result : {}) as Record<string, unknown>;
        const erro = msg.error;
        if (erro !== null && typeof erro === "object") {
          const e = erro as { code?: unknown; message?: unknown };
          pendente.resolver({
            result,
            error: {
              ...(typeof e.code === "number" ? { code: e.code } : {}),
              ...(typeof e.message === "string" ? { message: e.message } : {}),
            },
          });
        } else {
          pendente.resolver({ result });
        }
        return;
      }
    }
    const method = typeof msg.method === "string" ? msg.method : null;
    if (method === null) return;
    const params = (msg.params !== null && typeof msg.params === "object" ? msg.params : {}) as Record<string, unknown>;
    const sessionId = typeof msg.sessionId === "string" ? msg.sessionId : null;
    try {
      this.aoEvento?.({ method, params, sessionId });
    } catch {
      /* handler nunca derruba o cliente */
    }
  }

  #aoFechar(): void {
    if (this.#fechado) return;
    this.#fechado = true;
    for (const [, pendente] of this.#pendentes) {
      clearTimeout(pendente.timer);
      pendente.resolver({ error: { message: "CDP fechado" } });
    }
    this.#pendentes.clear();
    try {
      this.aoFecharCb?.();
    } catch {
      /* ignora */
    }
  }

  enviarBruto(method: string, params: Record<string, unknown> = {}, sessionId?: string, timeoutMs = 15000): Promise<ResultadoCDP> {
    if (this.#fechado) return Promise.resolve({ error: { message: "CDP fechado" } });
    const id = ++this.#proximoId;
    const msg: Record<string, unknown> = { id, method, params };
    if (sessionId !== undefined) msg.sessionId = sessionId;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        if (this.#pendentes.has(id)) {
          this.#pendentes.delete(id);
          resolve({ error: { code: -1, message: `timeout ${method}` } });
        }
      }, timeoutMs);
      this.#pendentes.set(id, { resolver: resolve, timer });
      try {
        this.#ws.send(JSON.stringify(msg));
      } catch (erro) {
        clearTimeout(timer);
        this.#pendentes.delete(id);
        resolve({ error: { message: String(erro) } });
      }
    });
  }

  async enviar(method: string, params: Record<string, unknown> = {}, sessionId?: string, timeoutMs?: number): Promise<Record<string, unknown>> {
    const r = await this.enviarBruto(method, params, sessionId, timeoutMs);
    if (r.error !== undefined) throw new Error(`${method}: ${r.error.message ?? "erro CDP"}`);
    return r.result ?? {};
  }

  fechar(): void {
    if (this.#fechado) return;
    try {
      this.#ws.close();
    } catch {
      /* ignora */
    }
    this.#aoFechar();
  }
}
