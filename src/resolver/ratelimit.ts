/**
 * Rate limit local do Resolver: token bucket conservador
 * (default 60 req/min, muito abaixo do teto do provedor) + backoff
 * exponencial para erro de quota. O relógio é injetável para testes sem sleep.
 */

export interface Relogio {
  agora(): number;
  dormir(ms: number): Promise<void>;
}

export const relogioReal: Relogio = {
  agora: () => Date.now(),
  dormir: (ms) =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, ms);
    }),
};

export interface OpcoesRateLimiter {
  /** Capacidade do balde em tokens; default 60. */
  capacidade?: number;
  /** Recarga do balde em tokens por minuto; default 60. */
  recargaPorMinuto?: number;
  /** Espera do primeiro backoff; default 1000 ms. */
  backoffBaseMs?: number;
  /** Multiplicador do backoff; default 2. */
  backoffFator?: number;
  /** Teto do backoff; default 60_000 ms. */
  backoffMaxMs?: number;
  relogio?: Relogio;
}

export class RateLimiter {
  readonly #capacidade: number;
  readonly #taxaPorMs: number;
  readonly #backoffBaseMs: number;
  readonly #backoffFator: number;
  readonly #backoffMaxMs: number;
  readonly #relogio: Relogio;
  #tokens: number;
  #ultimoMs: number;
  #tentativaBackoff = 0;

  constructor(opcoes: OpcoesRateLimiter = {}) {
    const capacidade = opcoes.capacidade ?? 60;
    const recargaPorMinuto = opcoes.recargaPorMinuto ?? 60;
    const backoffBaseMs = opcoes.backoffBaseMs ?? 1000;
    const backoffFator = opcoes.backoffFator ?? 2;
    const backoffMaxMs = opcoes.backoffMaxMs ?? 60_000;

    if (!Number.isFinite(capacidade) || capacidade <= 0) {
      throw new RangeError("capacidade deve ser > 0");
    }
    if (!Number.isFinite(recargaPorMinuto) || recargaPorMinuto <= 0) {
      throw new RangeError("recargaPorMinuto deve ser > 0");
    }
    if (!(backoffBaseMs >= 0) || !(backoffFator >= 1) || !(backoffMaxMs >= backoffBaseMs)) {
      throw new RangeError("parâmetros de backoff inválidos");
    }

    this.#capacidade = capacidade;
    this.#taxaPorMs = recargaPorMinuto / 60_000;
    this.#backoffBaseMs = backoffBaseMs;
    this.#backoffFator = backoffFator;
    this.#backoffMaxMs = backoffMaxMs;
    this.#relogio = opcoes.relogio ?? relogioReal;
    this.#tokens = capacidade;
    this.#ultimoMs = this.#relogio.agora();
  }

  /** Tokens disponíveis agora (após recarga). */
  get disponivel(): number {
    this.#recarregar(this.#relogio.agora());
    return this.#tokens;
  }

  /** Nº da próxima tentativa de backoff (0 = sem falha pendente). */
  get tentativaBackoff(): number {
    return this.#tentativaBackoff;
  }

  /** Consome sem esperar; `false` se não há tokens. */
  tentarAdquirir(tokens = 1): boolean {
    this.#validarTokens(tokens);
    this.#recarregar(this.#relogio.agora());
    if (this.#tokens < tokens) return false;
    this.#tokens -= tokens;
    return true;
  }

  /** Consome, dormindo o necessário pelo relógio injetado. */
  async adquirir(tokens = 1): Promise<void> {
    this.#validarTokens(tokens);
    for (;;) {
      this.#recarregar(this.#relogio.agora());
      if (this.#tokens >= tokens) {
        this.#tokens -= tokens;
        return;
      }
      const falta = tokens - this.#tokens;
      const esperaMs = Math.max(1, Math.ceil(falta / this.#taxaPorMs));
      await this.#relogio.dormir(esperaMs);
    }
  }

  /**
   * Espera exponencial após erro de quota (429 / OVER_QUERY_LIMIT).
   * Retorna a espera aplicada em ms.
   */
  async registrarErroQuota(): Promise<number> {
    const esperaMs = Math.min(
      this.#backoffMaxMs,
      Math.round(this.#backoffBaseMs * this.#backoffFator ** this.#tentativaBackoff),
    );
    this.#tentativaBackoff += 1;
    await this.#relogio.dormir(esperaMs);
    return esperaMs;
  }

  /** Zera o backoff após resposta bem-sucedida. */
  registrarSucesso(): void {
    this.#tentativaBackoff = 0;
  }

  #recarregar(agora: number): void {
    if (agora <= this.#ultimoMs) return;
    this.#tokens = Math.min(this.#capacidade, this.#tokens + (agora - this.#ultimoMs) * this.#taxaPorMs);
    this.#ultimoMs = agora;
  }

  #validarTokens(tokens: number): void {
    if (!Number.isInteger(tokens) || tokens < 1 || tokens > this.#capacidade) {
      throw new RangeError(`tokens deve ser inteiro em 1..${this.#capacidade}: ${tokens}`);
    }
  }
}
