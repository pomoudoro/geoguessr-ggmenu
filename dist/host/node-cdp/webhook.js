/**
 * Notificacoes por webhook (Discord/Slack/generico) em paradas do autoplay,
 * fim de sessao e erros repetidos. POST JSON com timeout curto; nunca lanca.
 */
export const WEBHOOK_TIMEOUT_PADRAO_MS = 5000;
export function urlWebhookValida(url) {
    if (typeof url !== "string" || url.trim() === "")
        return false;
    try {
        const u = new URL(url.trim());
        return u.protocol === "http:" || u.protocol === "https:";
    }
    catch {
        return false;
    }
}
export async function enviarWebhook(url, payload, opcoes = {}) {
    if (!urlWebhookValida(url))
        return { ok: false, status: null, erro: "url invalida" };
    const fetchImpl = opcoes.fetchImpl ?? fetch;
    const timeoutMs = typeof opcoes.timeoutMs === "number" && Number.isFinite(opcoes.timeoutMs) && opcoes.timeoutMs > 0
        ? Math.min(30_000, Math.round(opcoes.timeoutMs))
        : WEBHOOK_TIMEOUT_PADRAO_MS;
    const ctrl = new AbortController();
    let timer;
    const timeout = new Promise((resolve) => {
        timer = setTimeout(() => {
            try {
                ctrl.abort();
            }
            catch {
                /* ja abortado */
            }
            resolve({ ok: false, status: null, erro: "timeout" });
        }, timeoutMs);
    });
    const pedido = (async () => {
        try {
            const resp = await fetchImpl(url.trim(), {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(payload),
                signal: ctrl.signal,
            });
            const status = typeof resp.status === "number" ? resp.status : null;
            return status !== null && status >= 200 && status < 300
                ? { ok: true, status, erro: null }
                : { ok: false, status, erro: `HTTP ${status ?? "?"}` };
        }
        catch (erro) {
            const m = erro instanceof Error ? erro.message : String(erro);
            return { ok: false, status: null, erro: m.slice(0, 200) };
        }
    })();
    try {
        return await Promise.race([pedido, timeout]);
    }
    finally {
        if (timer !== undefined)
            clearTimeout(timer);
    }
}
