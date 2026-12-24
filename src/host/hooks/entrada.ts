/**
 * Entrada IIFE dos hooks de main world usada pelo host CDP via
 * `Page.addScriptToEvaluateOnNewDocument` (e fallback `Runtime.evaluate`).
 *
 * Le `globalThis.__GG_HOOKS_CONFIG__` (gravado pelo host antes do bundle):
 *   { binding: "__ggHooksHostNotify", origem: "host",
 *     config: { ws, fetch, maps, wsSend, clones } }
 *
 * Cada evento e serializado como JSON `{ v: 1, ...evento }` e entregue ao host
 * pela funcao de binding criada com `Runtime.addBinding`. Se o binding ainda
 * nao existir, os eventos ficam numa fila curta e sao drenados em retentativas
 * limitadas (sem timers eternos). Tudo em try/catch: nunca derruba a pagina.
 *
 * Browser-safe: sem `node:*`, sem `process`.
 */

import { HOOK_BINDING } from "../node-cdp/parse.js";
import { instalarHooks } from "./nucleo.js";
import { HOOKS_CONFIG_GLOBAL, type EventoHook } from "./tipos.js";

(function () {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const g = globalThis as unknown as Record<string, any>;
    const bruto = g[HOOKS_CONFIG_GLOBAL];
    const cfg: Record<string, unknown> =
      bruto !== null && typeof bruto === "object" && !Array.isArray(bruto) ? (bruto as Record<string, unknown>) : {};
    const binding =
      typeof cfg.binding === "string" && /^[A-Za-z_$][A-Za-z0-9_$]{0,80}$/.test(cfg.binding) ? cfg.binding : HOOK_BINDING;
    const origem = typeof cfg.origem === "string" && cfg.origem !== "" ? cfg.origem.slice(0, 40) : "host";
    const configParcial =
      cfg.config !== null && typeof cfg.config === "object" && !Array.isArray(cfg.config)
        ? (cfg.config as Record<string, unknown>)
        : cfg;
    const fila: string[] = [];
    let timer: ReturnType<typeof setTimeout> | null = null;
    let tentativas = 0;

    const chamarBinding = (payload: string): boolean => {
      try {
        const fn = g[binding];
        if (typeof fn !== "function") return false;
        fn(payload);
        return true;
      } catch {
        return false;
      }
    };

    const drenar = (): void => {
      while (fila.length > 0) {
        const proximo = fila[0];
        if (proximo === undefined) {
          fila.shift();
          continue;
        }
        if (!chamarBinding(proximo)) return;
        fila.shift();
      }
    };

    const MAX_TENTATIVAS = 8;
    const agendar = (): void => {
      if (timer !== null || tentativas >= MAX_TENTATIVAS) return;
      const agendarFn = g.setTimeout;
      if (typeof agendarFn !== "function") return;
      tentativas++;
      try {
        timer = agendarFn(() => {
          timer = null;
          drenar();
          if (fila.length === 0) {
            tentativas = 0;
            return;
          }
          if (tentativas >= MAX_TENTATIVAS) {
            // Binding indisponivel (ex.: host sem Runtime.addBinding): descarta
            // a fila e para de agendar para nao manter timer eterno na pagina.
            fila.length = 0;
            tentativas = 0;
            return;
          }
          agendar();
        }, 250) as ReturnType<typeof setTimeout>;
        const t = timer as unknown as { unref?: () => void } | null;
        t?.unref?.();
      } catch {
        timer = null;
      }
    };

    const enviar = (evento: EventoHook): void => {
      let payload: string;
      try {
        payload = JSON.stringify({ v: 1, ...evento });
      } catch {
        return;
      }
      if (fila.length === 0 && chamarBinding(payload)) return;
      fila.push(payload);
      if (fila.length > 64) fila.splice(0, fila.length - 64);
      // Nova atividade reinicia o orcamento de retentativas do ciclo atual.
      if (tentativas >= MAX_TENTATIVAS) tentativas = MAX_TENTATIVAS - 1;
      agendar();
    };

    const win = (typeof window !== "undefined" ? window : g) as unknown as Record<string, any>;
    instalarHooks({
      win,
      origem,
      config: configParcial,
      emitir: enviar,
    });
    drenar();
  } catch {
    // hooks nunca derrubam a pagina do jogo
  }
})();
