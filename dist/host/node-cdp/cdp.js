/**
 * Cliente CDP mínimo do host (Node 24, WebSocket nativo) em flatten mode.
 * Sessões são registradas pelo host a partir dos eventos do browser.
 */
export class ClienteCDP {
    #ws;
    #proximoId = 0;
    #pendentes = new Map();
    #fechado = false;
    aoEvento = null;
    aoFecharCb = null;
    constructor(ws) {
        this.#ws = ws;
        ws.addEventListener("message", (ev) => { this.#aoMensagem(ev); });
        ws.addEventListener("close", () => { this.#aoFechar(); });
        ws.addEventListener("error", () => { });
    }
    get fechado() {
        return this.#fechado;
    }
    #texto(dados) {
        if (typeof dados === "string")
            return dados;
        if (dados instanceof ArrayBuffer)
            return Buffer.from(dados).toString("utf8");
        if (ArrayBuffer.isView(dados))
            return Buffer.from(dados.buffer, dados.byteOffset, dados.byteLength).toString("utf8");
        return String(dados);
    }
    #aoMensagem(ev) {
        let msg;
        try {
            msg = JSON.parse(this.#texto(ev.data));
        }
        catch {
            return;
        }
        const id = typeof msg.id === "number" ? msg.id : null;
        if (id !== null) {
            const pendente = this.#pendentes.get(id);
            if (pendente !== undefined) {
                this.#pendentes.delete(id);
                clearTimeout(pendente.timer);
                const result = (msg.result !== null && typeof msg.result === "object" ? msg.result : {});
                const erro = msg.error;
                if (erro !== null && typeof erro === "object") {
                    const e = erro;
                    pendente.resolver({
                        result,
                        error: {
                            ...(typeof e.code === "number" ? { code: e.code } : {}),
                            ...(typeof e.message === "string" ? { message: e.message } : {}),
                        },
                    });
                }
                else {
                    pendente.resolver({ result });
                }
                return;
            }
        }
        const method = typeof msg.method === "string" ? msg.method : null;
        if (method === null)
            return;
        const params = (msg.params !== null && typeof msg.params === "object" ? msg.params : {});
        const sessionId = typeof msg.sessionId === "string" ? msg.sessionId : null;
        try {
            this.aoEvento?.({ method, params, sessionId });
        }
        catch {
            /* handler nunca derruba o cliente */
        }
    }
    #aoFechar() {
        if (this.#fechado)
            return;
        this.#fechado = true;
        for (const [, pendente] of this.#pendentes) {
            clearTimeout(pendente.timer);
            pendente.resolver({ error: { message: "CDP fechado" } });
        }
        this.#pendentes.clear();
        try {
            this.aoFecharCb?.();
        }
        catch {
            /* ignora */
        }
    }
    enviarBruto(method, params = {}, sessionId, timeoutMs = 15000) {
        if (this.#fechado)
            return Promise.resolve({ error: { message: "CDP fechado" } });
        const id = ++this.#proximoId;
        const msg = { id, method, params };
        if (sessionId !== undefined)
            msg.sessionId = sessionId;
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
            }
            catch (erro) {
                clearTimeout(timer);
                this.#pendentes.delete(id);
                resolve({ error: { message: String(erro) } });
            }
        });
    }
    async enviar(method, params = {}, sessionId, timeoutMs) {
        const r = await this.enviarBruto(method, params, sessionId, timeoutMs);
        if (r.error !== undefined)
            throw new Error(`${method}: ${r.error.message ?? "erro CDP"}`);
        return r.result ?? {};
    }
    fechar() {
        if (this.#fechado)
            return;
        try {
            this.#ws.close();
        }
        catch {
            /* ignora */
        }
        this.#aoFechar();
    }
}
