import assert from "node:assert/strict";
import { test } from "node:test";
import { RateLimiter, type Relogio } from "../src/resolver/ratelimit.js";

class RelogioFake implements Relogio {
  readonly esperas: number[] = [];
  #agora = 0;

  agora(): number {
    return this.#agora;
  }

  async dormir(ms: number): Promise<void> {
    this.esperas.push(ms);
    this.#agora += ms;
  }

  avancar(ms: number): void {
    this.#agora += ms;
  }
}

test("token bucket limita e espera a recarga", async () => {
  const relogio = new RelogioFake();
  const rl = new RateLimiter({ capacidade: 2, recargaPorMinuto: 60, relogio });

  assert.equal(rl.tentarAdquirir(), true);
  assert.equal(rl.tentarAdquirir(), true);
  assert.equal(rl.tentarAdquirir(), false);
  assert.equal(rl.disponivel, 0);

  await rl.adquirir();
  assert.deepEqual(relogio.esperas, [1000]);
  assert.equal(rl.disponivel, 0);
});

test("token bucket recarrega com o tempo", () => {
  const relogio = new RelogioFake();
  const rl = new RateLimiter({ capacidade: 2, recargaPorMinuto: 60, relogio });
  assert.equal(rl.tentarAdquirir(), true);
  assert.equal(rl.tentarAdquirir(), true);

  relogio.avancar(1000);
  assert.equal(rl.tentarAdquirir(), true);
  assert.equal(rl.tentarAdquirir(), false);
});

test("backoff exponencial dobra, satura no teto e reseta no sucesso", async () => {
  const relogio = new RelogioFake();
  const rl = new RateLimiter({
    backoffBaseMs: 100,
    backoffFator: 2,
    backoffMaxMs: 250,
    relogio,
  });

  assert.equal(await rl.registrarErroQuota(), 100);
  assert.equal(await rl.registrarErroQuota(), 200);
  assert.equal(await rl.registrarErroQuota(), 250);
  assert.deepEqual(relogio.esperas, [100, 200, 250]);

  rl.registrarSucesso();
  assert.equal(rl.tentativaBackoff, 0);
  assert.equal(await rl.registrarErroQuota(), 100);
});
