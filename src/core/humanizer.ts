/**
 * Humanizer v1: perfis por modo (Move/NM/NMPZ) para deslocamento espacial,
 * timing, trajetoria de mouse, clique, acoes no pano e guardrails de sessao.
 *
 * Puro e browser-safe. Todo sorteio recebe `aleatorio` injetavel (0..1) para
 * testes deterministicos. O gate de timing do driver (400..520 ms) continua
 * sendo responsabilidade de `calcularAtrasoMs`; o humanizer so vale quando
 * `human.on` esta ligado.
 */

export type ModoHumano = "move" | "nomove" | "nmpz";
export type PerfilHumanoModo = "auto" | ModoHumano;
export const PERFIS_HUMANOS: readonly PerfilHumanoModo[] = ["auto", "move", "nomove", "nmpz"];

export interface PerfilHumanizador {
  modo: ModoHumano;
  offsetMinM: number;
  offsetMaxM: number;
  caudaProb: number;
  caudaMinM: number;
  caudaMaxM: number;
  delayMinMs: number;
  delayMaxMs: number;
  passosMin: number;
  passosMax: number;
  pressMinMs: number;
  pressMaxMs: number;
  mouseDuracaoMinMs: number;
  mouseDuracaoMaxMs: number;
  acoesMin: number;
  acoesMax: number;
  permiteDrag: boolean;
}

export const PERFIS_HUMANIZADORES: Record<ModoHumano, PerfilHumanizador> = {
  move: {
    modo: "move",
    offsetMinM: 20,
    offsetMaxM: 80,
    caudaProb: 0.08,
    caudaMinM: 500,
    caudaMaxM: 3000,
    delayMinMs: 1500,
    delayMaxMs: 6000,
    passosMin: 8,
    passosMax: 25,
    pressMinMs: 60,
    pressMaxMs: 140,
    mouseDuracaoMinMs: 180,
    mouseDuracaoMaxMs: 520,
    acoesMin: 1,
    acoesMax: 3,
    permiteDrag: true,
  },
  nomove: {
    modo: "nomove",
    offsetMinM: 60,
    offsetMaxM: 200,
    caudaProb: 0.06,
    caudaMinM: 500,
    caudaMaxM: 3000,
    delayMinMs: 1500,
    delayMaxMs: 6000,
    passosMin: 8,
    passosMax: 25,
    pressMinMs: 60,
    pressMaxMs: 140,
    mouseDuracaoMinMs: 180,
    mouseDuracaoMaxMs: 520,
    acoesMin: 1,
    acoesMax: 2,
    permiteDrag: false,
  },
  nmpz: {
    modo: "nmpz",
    offsetMinM: 100,
    offsetMaxM: 400,
    caudaProb: 0.05,
    caudaMinM: 500,
    caudaMaxM: 3000,
    delayMinMs: 1500,
    delayMaxMs: 6000,
    passosMin: 8,
    passosMax: 25,
    pressMinMs: 60,
    pressMaxMs: 140,
    mouseDuracaoMinMs: 180,
    mouseDuracaoMaxMs: 520,
    acoesMin: 0,
    acoesMax: 0,
    permiteDrag: false,
  },
};

export const REGRAS_SESSAO_PADRAO = {
  maxDiario: 30,
  maxDerrotasSeguidas: 3,
  pausaMinMs: 15_000,
  pausaMaxMs: 45_000,
  pausaLongaAposPartidas: 5,
  pausaLongaMinMs: 60_000,
  pausaLongaMaxMs: 180_000,
} as const;

// ---------------------------------------------------------------------------
// Range de score (S3): alvo de pontuacao plausivel -> distancia no mapa
// ---------------------------------------------------------------------------

export type RangeHumano = "off" | "alto" | "medio" | "baixo" | "custom";
export const RANGES_HUMANO: readonly RangeHumano[] = ["off", "alto", "medio", "baixo", "custom"];
export const RANGE_CUSTOM_PADRAO = { min: 3500, max: 4700 } as const;

export const RANGES_HUMANO_SCORE: Readonly<
  Record<Exclude<RangeHumano, "off" | "custom">, { min: number; max: number }>
> = {
  alto: { min: 4300, max: 4800 },
  medio: { min: 2800, max: 4300 },
  baixo: { min: 1000, max: 2800 },
};

export interface JanelaRangeHumano {
  min: number;
  max: number;
}

/** Snap de score no slider: 0..5000 em passos de 50; invalido vira padrao. */
export function normalizarScoreHumano(v: unknown, padrao: number): number {
  const n =
    typeof v === "number"
      ? v
      : typeof v === "string" && v.trim() !== ""
        ? Number(v)
        : Number.NaN;
  if (!Number.isFinite(n)) return padrao;
  const limitado = Math.min(5000, Math.max(0, n));
  return Math.min(5000, Math.max(0, Math.round(limitado / 50) * 50));
}

/** Janela de score [min,max] do Range; `off`/invalido devolve null. */
export function janelaRangeHumano(
  range: unknown,
  minScore?: unknown,
  maxScore?: unknown,
): JanelaRangeHumano | null {
  if (range === "alto" || range === "medio" || range === "baixo") {
    return { ...RANGES_HUMANO_SCORE[range] };
  }
  if (range !== "custom") return null;
  let min = normalizarScoreHumano(minScore, RANGE_CUSTOM_PADRAO.min);
  let max = normalizarScoreHumano(maxScore, RANGE_CUSTOM_PADRAO.max);
  if (min > max) [min, max] = [max, min];
  return { min, max };
}

/** Distancia (m) que produz a pontuacao alvo no GeoGuessr (inversa de pontuacaoPlausivel). */
export function distanciaParaPontuacao(pontuacao: number, maxErrorDistance = 18_499_075): number {
  const mapa = Number.isFinite(maxErrorDistance) && maxErrorDistance > 0 ? maxErrorDistance : 18_499_075;
  if (!Number.isFinite(pontuacao) || pontuacao >= 5000) return 0;
  if (pontuacao <= 1) return mapa;
  const s = Math.min(5000, Math.max(1, pontuacao));
  const d = -(mapa / 10) * Math.log(s / 5000);
  return Math.min(mapa, Math.max(0, d));
}

/** Perfis de erro: como o score e distribuido dentro da janela do Range. */
export type PerfilErroHumano = "cuidadoso" | "equilibrado" | "erratico";
export const PERFIS_ERRO_HUMANO: readonly PerfilErroHumano[] = ["cuidadoso", "equilibrado", "erratico"];

export interface PerfilErroDef {
  id: PerfilErroHumano;
  rotulo: string;
  /** Expoente da curva uniforme (1 = uniforme; <1 puxa score alto; >1 puxa baixo). */
  curva: number;
}

export const PERFIS_ERRO_DEF: Readonly<Record<PerfilErroHumano, PerfilErroDef>> = {
  cuidadoso: { id: "cuidadoso", rotulo: "Cuidadoso", curva: 0.72 },
  equilibrado: { id: "equilibrado", rotulo: "Equilibrado", curva: 1 },
  erratico: { id: "erratico", rotulo: "Errático", curva: 1.35 },
};

/** Perfil de erro natural de cada modo de rodada. */
export function perfilErroDoModo(modo: ModoHumano): PerfilErroHumano {
  if (modo === "nomove") return "cuidadoso";
  if (modo === "nmpz") return "erratico";
  return "equilibrado";
}

/**
 * Sorteia um score dentro da janela. Equilibrado = uniforme puro; cuidadoso
 * puxa para o topo da janela e erratico para a base, sempre dentro [min,max].
 */
export function sortearPontuacaoRange(
  janela: JanelaRangeHumano,
  aleatorio: () => number = Math.random,
  perfilErro: PerfilErroHumano = "equilibrado",
): number {
  const min = Math.min(5000, Math.max(0, janela.min));
  const max = Math.min(5000, Math.max(min, janela.max));
  const u = rng01(aleatorio);
  const curva = PERFIS_ERRO_DEF[perfilErro]?.curva ?? 1;
  const t = curva === 1 ? u : Math.pow(u, curva);
  return min + (max - min) * t;
}

export interface OffsetRangeHumano {
  offsetM: number;
  pontuacaoAlvo: number;
  janela: JanelaRangeHumano;
}

/** Offset (m) sorteado a partir do Range de score; null quando Range desligado. */
export function sortearOffsetRangeM(
  range: unknown,
  rangeMin: unknown,
  rangeMax: unknown,
  aleatorio: () => number = Math.random,
  perfilErro: PerfilErroHumano = "equilibrado",
): OffsetRangeHumano | null {
  const janela = janelaRangeHumano(range, rangeMin, rangeMax);
  if (janela === null) return null;
  const alvo = sortearPontuacaoRange(janela, aleatorio, perfilErro);
  const offsetM = distanciaParaPontuacao(alvo);
  return {
    offsetM: Math.max(1, Number(offsetM.toFixed(1))),
    pontuacaoAlvo: Number(alvo.toFixed(1)),
    janela,
  };
}

/** Personalidade da sessao: pequenos fatores estaveis por sessao (mouse/reação/câmera). */
export interface PersonalidadeSessaoHumana {
  semente: number;
  fatorReacao: number;
  fatorMouse: number;
  fatorCamera: number;
  fatorPausa: number;
}

/** Deriva uma personalidade estavel de uma semente (0..1) ou RNG injetado. */
export function criarPersonalidadeSessao(
  sementeOuRng: number | (() => number) = Math.random,
): PersonalidadeSessaoHumana {
  const r1 =
    typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => sementeOuRng);
  const r2 = typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => (sementeOuRng * 7.31) % 1);
  const r3 = typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => (sementeOuRng * 13.17) % 1);
  const r4 = typeof sementeOuRng === "function" ? rng01(sementeOuRng) : rng01(() => (sementeOuRng * 19.73) % 1);
  const semente =
    typeof sementeOuRng === "number" && Number.isFinite(sementeOuRng)
      ? sementeOuRng
      : Number((r1 * 1000).toFixed(3));
  return {
    semente,
    fatorReacao: Number((0.88 + 0.24 * r1).toFixed(3)),
    fatorMouse: Number((0.9 + 0.22 * r2).toFixed(3)),
    fatorCamera: Number((0.85 + 0.3 * r3).toFixed(3)),
    fatorPausa: Number((0.9 + 0.2 * r4).toFixed(3)),
  };
}

export interface ConfigSessaoHumanaSnake {
  max_daily?: number;
  max_derrotas?: number;
  pausa_min?: number;
  pausa_max?: number;
  pausa_longa_min?: number;
  pausa_longa_max?: number;
  pausa_longa_apos?: number;
  janela_inicio?: number;
  janela_fim?: number;
  fadiga_apos?: number;
}

/** Converte a config snake_case do host/core para regras de SessaoHumanizada. */
export function regrasSessaoDeConfig(
  cfg: ConfigSessaoHumanaSnake | null | undefined,
): Partial<RegrasSessaoHumana> {
  if (!cfg || typeof cfg !== "object") return {};
  const out: Partial<RegrasSessaoHumana> = {};
  const num = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? v : null;
  const maxD = num(cfg.max_daily);
  if (maxD !== null) out.maxDiario = Math.min(200, Math.max(1, Math.trunc(maxD)));
  const maxDer = num(cfg.max_derrotas);
  if (maxDer !== null) out.maxDerrotasSeguidas = Math.min(10, Math.max(1, Math.trunc(maxDer)));
  const pMin = num(cfg.pausa_min);
  if (pMin !== null) out.pausaMinMs = Math.min(600, Math.max(0, pMin)) * 1000;
  const pMax = num(cfg.pausa_max);
  if (pMax !== null) out.pausaMaxMs = Math.min(600, Math.max(0, pMax)) * 1000;
  const plMin = num(cfg.pausa_longa_min);
  if (plMin !== null) out.pausaLongaMinMs = Math.min(1800, Math.max(0, plMin)) * 1000;
  const plMax = num(cfg.pausa_longa_max);
  if (plMax !== null) out.pausaLongaMaxMs = Math.min(1800, Math.max(0, plMax)) * 1000;
  const plApos = num(cfg.pausa_longa_apos);
  if (plApos !== null) out.pausaLongaAposPartidas = Math.min(50, Math.max(1, Math.trunc(plApos)));
  const ji = num(cfg.janela_inicio);
  if (ji !== null) out.janelaInicioH = Math.min(24, Math.max(0, Math.trunc(ji)));
  const jf = num(cfg.janela_fim);
  if (jf !== null) out.janelaFimH = Math.min(24, Math.max(0, Math.trunc(jf)));
  const fad = num(cfg.fadiga_apos);
  if (fad !== null) out.fadigaAposPartidas = Math.min(100, Math.max(0, Math.trunc(fad)));
  return out;
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function rng01(aleatorio: () => number): number {
  let r = 0;
  try {
    r = aleatorio();
  } catch {
    r = 0;
  }
  return Number.isFinite(r) ? limitar(r, 0, 1) : 0;
}

function uniforme(min: number, max: number, r: number): number {
  return min + (max - min) * r;
}

/** Normal(0,1) via Box-Muller com duas amostras do RNG injetado. */
export function normalPadrao(aleatorio: () => number): number {
  const u1 = Math.max(1e-9, rng01(aleatorio));
  const u2 = rng01(aleatorio);
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function perfilHumanizador(perfil: ModoHumano | PerfilHumanoModo): PerfilHumanizador {
  if (perfil === "nomove") return PERFIS_HUMANIZADORES.nomove;
  if (perfil === "nmpz") return PERFIS_HUMANIZADORES.nmpz;
  return PERFIS_HUMANIZADORES.move;
}

/** Resolve o perfil efetivo: config `auto` usa movimento do GameState/pano. */
export function resolverPerfilHumano(
  perfilConfig: PerfilHumanoModo,
  modoPano: string | null | undefined = null,
  movimento: string | null | undefined = null,
): ModoHumano {
  if (perfilConfig === "move" || perfilConfig === "nomove" || perfilConfig === "nmpz") {
    return perfilConfig;
  }
  const mov = typeof movimento === "string" ? movimento.trim().toLowerCase() : "";
  if (mov === "nmpz" || mov === "nomove" || mov === "move") return mov;
  const pano = typeof modoPano === "string" ? modoPano.trim().toLowerCase() : "";
  if (pano === "nomove" || pano === "nmpz") return pano;
  return "move";
}

// ---------------------------------------------------------------------------
// Offset espacial plausivel
// ---------------------------------------------------------------------------

/** Sorteia offset em metros (nunca 0): faixa do perfil + cauda rara 0.5..3 km. */
export function sortearOffsetM(
  perfilBruto: ModoHumano | PerfilHumanoModo,
  aleatorio: () => number = Math.random,
): number {
  const p = perfilHumanizador(perfilBruto);
  const rCauda = rng01(aleatorio);
  const rValor = rng01(aleatorio);
  const m =
    rCauda < p.caudaProb
      ? uniforme(p.caudaMinM, p.caudaMaxM, rValor)
      : uniforme(p.offsetMinM, p.offsetMaxM, rValor);
  return Math.max(1, Number(m.toFixed(1)));
}

const RAIO_M = 6_371_008.8;

export interface PontoHumano {
  lat: number;
  lng: number;
  offsetM: number;
  bearingRad: number;
  perfil: ModoHumano;
  /** Score alvo do Range (quando Range ativo); null no offset por perfil. */
  pontuacaoAlvo?: number | null;
}

export interface RangePontoHumano {
  range: RangeHumano;
  range_min?: number;
  range_max?: number;
  perfilErro?: PerfilErroHumano;
}

/** Destino esferico a partir de (lat,lng) por offsetM no rumo bearingRad. */
export function deslocarPonto(lat: number, lng: number, offsetM: number, bearingRad: number): { lat: number; lng: number } {
  const latBase = limitar((lat * Math.PI) / 180, -Math.PI / 2 + 1e-6, Math.PI / 2 - 1e-6);
  const lngBase = (lng * Math.PI) / 180;
  const d = Math.max(0, offsetM) / RAIO_M;
  if (d === 0) return { lat, lng };
  const lat2 = Math.asin(
    Math.sin(latBase) * Math.cos(d) + Math.cos(latBase) * Math.sin(d) * Math.cos(bearingRad),
  );
  const lng2 =
    lngBase +
    Math.atan2(
      Math.sin(bearingRad) * Math.sin(d) * Math.cos(latBase),
      Math.cos(d) - Math.sin(latBase) * Math.sin(lat2),
    );
  const latGraus = limitar((lat2 * 180) / Math.PI, -85, 85);
  let lngGraus = (lng2 * 180) / Math.PI;
  lngGraus = ((((lngGraus + 180) % 360) + 360) % 360) - 180;
  return { lat: Number(latGraus.toFixed(6)), lng: Number(lngGraus.toFixed(6)) };
}

/** Ponto humanizado: offset nunca nulo e coordenadas validas. */
export function sortearPontoHumano(
  lat: number,
  lng: number,
  perfilBruto: ModoHumano | PerfilHumanoModo,
  aleatorio: () => number = Math.random,
  range?: RangePontoHumano | null,
): PontoHumano {
  const perfil = perfilHumanizador(perfilBruto).modo;
  const rangeRes = range
    ? sortearOffsetRangeM(
        range.range,
        range.range_min,
        range.range_max,
        aleatorio,
        range.perfilErro ?? perfilErroDoModo(perfil),
      )
    : null;
  const offsetM = rangeRes !== null ? rangeRes.offsetM : sortearOffsetM(perfil, aleatorio);
  const bearingRad = uniforme(0, Math.PI * 2, rng01(aleatorio));
  let destino = deslocarPonto(lat, lng, offsetM, bearingRad);
  // Garante deslocamento nao nulo mesmo apos arredondamento.
  if (Math.abs(destino.lat - lat) < 1e-7 && Math.abs(destino.lng - lng) < 1e-7) {
    destino = deslocarPonto(lat, lng, Math.max(offsetM, 1.5), bearingRad + 0.1);
  }
  return {
    lat: destino.lat,
    lng: destino.lng,
    offsetM,
    bearingRad,
    perfil,
    pontuacaoAlvo: rangeRes !== null ? rangeRes.pontuacaoAlvo : null,
  };
}

export interface PontoCedido {
  lat: number;
  lng: number;
  offsetM: number;
  bearingRad: number;
}

/** Distancia do palpite propositalmente errado do modo legit: 1500..4500 km. */
export const CEDIDO_OFFSET_MIN_M = 1_500_000;
export const CEDIDO_OFFSET_MAX_M = 4_500_000;

/**
 * Ponto propositalmente errado para o modo legit: desloca o alvo resolvido
 * 1500..4500 km num rumo aleatorio. Longe o bastante para perder a rodada
 * sem virar um pino impossivel; o resto da automacao (humanizer, mouse,
 * GUESS) roda normal em cima deste alvo.
 */
export function sortearPontoCedido(
  lat: number,
  lng: number,
  aleatorio: () => number = Math.random,
): PontoCedido {
  const offsetM = Math.round(uniforme(CEDIDO_OFFSET_MIN_M, CEDIDO_OFFSET_MAX_M, rng01(aleatorio)));
  const bearingRad = uniforme(0, Math.PI * 2, rng01(aleatorio));
  let destino = deslocarPonto(lat, lng, offsetM, bearingRad);
  // Perto dos polos o clamp de latitude encurta o deslocamento; reflete o
  // rumo para o outro lado (equador) quando isso acontece.
  if (Math.abs(destino.lat) >= 84.5) {
    destino = deslocarPonto(lat, lng, offsetM, bearingRad + Math.PI);
  }
  return { lat: destino.lat, lng: destino.lng, offsetM, bearingRad };
}

// ---------------------------------------------------------------------------
// Timing, mouse, press e acoes
// ---------------------------------------------------------------------------

/** Atraso humano em ms: lognormal limitado a [delayMinMs, delayMaxMs] do perfil. */
export function sortearAtrasoHumanoMs(
  perfilBruto: ModoHumano | PerfilHumanoModo,
  aleatorio: () => number = Math.random,
  fatorReacao = 1,
): number {
  const p = perfilHumanizador(perfilBruto);
  const mu = Math.log(Math.sqrt(p.delayMinMs * p.delayMaxMs));
  const sigma = 0.32;
  const z = normalPadrao(aleatorio);
  const bruto = Math.exp(mu + sigma * z);
  const fator = Number.isFinite(fatorReacao) ? limitar(fatorReacao, 0.7, 1.3) : 1;
  return Math.round(limitar(bruto * fator, p.delayMinMs, p.delayMaxMs));
}

export function sortearPressMs(
  perfilBruto: ModoHumano | PerfilHumanoModo,
  aleatorio: () => number = Math.random,
): number {
  const p = perfilHumanizador(perfilBruto);
  return Math.round(uniforme(p.pressMinMs, p.pressMaxMs, rng01(aleatorio)));
}

export interface PontoMouse {
  x: number;
  y: number;
  /** Espera em ms antes de enviar o `mouseMoved` para este ponto. */
  esperaMs: number;
}

export interface TrajetoriaMouse {
  pontos: PontoMouse[];
  passos: number;
  duracaoMs: number;
  pausaEm: number | null;
  overshoot: boolean;
}

export interface Ponto2D {
  x: number;
  y: number;
}

/**
 * Trajetoria Bezier cubica com 8..25 passos, variacao de velocidade, pausa
 * curta e sobressalto ocasional (overshoot) que volta ao alvo exato.
 */
export function trajetoriaBezier(
  inicio: Ponto2D,
  fim: Ponto2D,
  perfilBruto: ModoHumano | PerfilHumanoModo = "move",
  aleatorio: () => number = Math.random,
): TrajetoriaMouse {
  const p = perfilHumanizador(perfilBruto);
  const passos = Math.round(uniforme(p.passosMin, p.passosMax, rng01(aleatorio)));
  const dx = fim.x - inicio.x;
  const dy = fim.y - inicio.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;
  const overshoot = dist > 30 && rng01(aleatorio) < 0.28;
  const extra = overshoot ? uniforme(4, 16, rng01(aleatorio)) : 0;
  const alvoX = fim.x + ux * extra;
  const alvoY = fim.y + uy * extra;
  const curva1 = uniforme(-0.22, 0.22, rng01(aleatorio)) * dist;
  const curva2 = uniforme(-0.22, 0.22, rng01(aleatorio)) * dist;
  const c1 = { x: inicio.x + (alvoX - inicio.x) * 0.33 + px * curva1, y: inicio.y + (alvoY - inicio.y) * 0.33 + py * curva1 };
  const c2 = { x: inicio.x + (alvoX - inicio.x) * 0.66 + px * curva2, y: inicio.y + (alvoY - inicio.y) * 0.66 + py * curva2 };
  const duracaoMs = Math.round(
    limitar(
      uniforme(p.mouseDuracaoMinMs, p.mouseDuracaoMaxMs, rng01(aleatorio)) + Math.min(260, dist * 0.35),
      p.mouseDuracaoMinMs,
      p.mouseDuracaoMaxMs + 260,
    ),
  );
  const pausaEm = passos >= 10 && rng01(aleatorio) < 0.65 ? Math.floor(passos * uniforme(0.35, 0.65, rng01(aleatorio))) : null;
  const pontos: PontoMouse[] = [];
  const totalCurva = overshoot ? passos - 3 : passos;
  const bez = (t: number): Ponto2D => {
    const u = 1 - t;
    return {
      x: u * u * u * inicio.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * alvoX,
      y: u * u * u * inicio.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * alvoY,
    };
  };
  // Pesos de velocidade: ease-in/out + jitter deterministico do RNG.
  const pesos: number[] = [];
  for (let i = 1; i <= totalCurva; i++) {
    const t = i / totalCurva;
    const ease = 0.45 + 1.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) + uniforme(-0.25, 0.25, rng01(aleatorio));
    pesos.push(Math.max(0.15, ease));
  }
  const somaPesos = pesos.reduce((a, b) => a + b, 0) || 1;
  const duracaoCurva = overshoot ? duracaoMs * 0.82 : duracaoMs;
  let acumulado = 0;
  for (let i = 1; i <= totalCurva; i++) {
    const t = i / totalCurva;
    const pt = bez(t);
    const w = pesos[i - 1] ?? 1;
    let espera = i === 1 ? 0 : (w / somaPesos) * duracaoCurva;
    if (pausaEm !== null && i - 1 === pausaEm) espera += uniforme(35, 90, rng01(aleatorio));
    acumulado += espera;
    pontos.push({
      x: i === totalCurva && !overshoot ? fim.x : Number(pt.x.toFixed(2)),
      y: i === totalCurva && !overshoot ? fim.y : Number(pt.y.toFixed(2)),
      esperaMs: Math.round(espera),
    });
  }
  if (overshoot) {
    const ultimo = pontos.at(-1) ?? { x: alvoX, y: alvoY, esperaMs: 0 };
    const restante = Math.max(1, passos - pontos.length);
    for (let i = 1; i <= restante; i++) {
      const t = i / restante;
      const x = ultimo.x + (fim.x - ultimo.x) * t;
      const y = ultimo.y + (fim.y - ultimo.y) * t;
      pontos.push({
        x: i === restante ? fim.x : Number(x.toFixed(2)),
        y: i === restante ? fim.y : Number(y.toFixed(2)),
        esperaMs: Math.round(uniforme(14, 42, rng01(aleatorio))),
      });
    }
  }
  const ultimoPonto = pontos.at(-1);
  if (ultimoPonto) {
    ultimoPonto.x = fim.x;
    ultimoPonto.y = fim.y;
  }
  const duracaoReal = pontos.reduce((a, pnt) => a + pnt.esperaMs, 0);
  return {
    pontos,
    passos: pontos.length,
    duracaoMs: duracaoReal,
    pausaEm,
    overshoot,
  };
}

export type TipoAcaoPano = "pan" | "zoom" | "drag" | "andar" | "scan360";

export interface AcaoHumanaPano {
  tipo: TipoAcaoPano;
  dx: number;
  dy: number;
  deltaZoom: number;
  duracaoMs: number;
  /** Para `tipo === "zoom"`: da zoom e volta ao enquadramento anterior. */
  retorno?: boolean;
  /** Para `tipo === "scan360"`: quantidade de giros horizontais (default 3). */
  giros?: number;
  /** Para `tipo === "andar"`: passos com as setas (1 ou 2). */
  passos?: number;
  /** Micro-pausa humana depois desta acao (ms). */
  pausaMs?: number;
  /** Rotulo da variacao de gesto (drag-only, zoom-out, keyboard-walk...). */
  variacao?: "pan" | "drag" | "drag-only" | "zoom" | "zoom-out" | "scan" | "keyboard-walk";
}

function acaoScan360(aleatorio: () => number): AcaoHumanaPano {
  return {
    tipo: "scan360",
    dx: 0,
    dy: 0,
    deltaZoom: 0,
    duracaoMs: Math.round(uniforme(440, 820, rng01(aleatorio))),
    giros: 3,
  };
}

function acaoPan(aleatorio: () => number): AcaoHumanaPano {
  return {
    tipo: "pan",
    dx: Math.round(uniforme(-170, 170, rng01(aleatorio))),
    dy: Math.round(uniforme(-90, 90, rng01(aleatorio))),
    deltaZoom: 0,
    duracaoMs: Math.round(uniforme(340, 760, rng01(aleatorio))),
    variacao: "pan",
  };
}

/** Drag horizontal curto (quase sem dy): gesto de "drag-only". */
function acaoDragLeve(aleatorio: () => number): AcaoHumanaPano {
  const sinal = rng01(aleatorio) < 0.5 ? -1 : 1;
  return {
    tipo: "drag",
    dx: sinal * Math.round(uniforme(90, 300, rng01(aleatorio))),
    dy: Math.round(uniforme(-12, 12, rng01(aleatorio))),
    deltaZoom: 0,
    duracaoMs: Math.round(uniforme(460, 980, rng01(aleatorio))),
    variacao: "drag-only",
  };
}

function acaoAndar(aleatorio: () => number): AcaoHumanaPano {
  const passos = rng01(aleatorio) < 0.72 ? 1 : 2;
  return {
    tipo: "andar",
    dx: 0,
    dy: 0,
    deltaZoom: 0,
    duracaoMs: Math.round(uniforme(260, 620, rng01(aleatorio))),
    passos,
    variacao: "keyboard-walk",
  };
}

/** Zoom suave; em ~50% dos casos da zoom e volta ao enquadramento. */
function acaoZoom(aleatorio: () => number, retornoProb = 0.5): AcaoHumanaPano {
  const sinal = rng01(aleatorio) < 0.5 ? -1 : 1;
  const retorno = rng01(aleatorio) < retornoProb;
  return {
    tipo: "zoom",
    dx: 0,
    dy: 0,
    deltaZoom: sinal * Math.round(uniforme(140, 380, rng01(aleatorio))),
    duracaoMs: Math.round(uniforme(420, 950, rng01(aleatorio))),
    retorno,
    variacao: "zoom",
  };
}

/** Zoom-out explicito (afastar para ver o entorno), sem retorno na maioria. */
function acaoZoomOut(aleatorio: () => number): AcaoHumanaPano {
  const retorno = rng01(aleatorio) < 0.25;
  return {
    tipo: "zoom",
    dx: 0,
    dy: 0,
    deltaZoom: -Math.round(uniforme(140, 380, rng01(aleatorio))),
    duracaoMs: Math.round(uniforme(380, 860, rng01(aleatorio))),
    retorno,
    variacao: "zoom-out",
  };
}

function acaoScan(aleatorio: () => number): AcaoHumanaPano {
  const a = acaoScan360(aleatorio);
  a.variacao = "scan";
  return a;
}

function acaoDrag(aleatorio: () => number): AcaoHumanaPano {
  return {
    tipo: "drag",
    dx: Math.round(uniforme(-300, 300, rng01(aleatorio))),
    dy: Math.round(uniforme(-130, 130, rng01(aleatorio))),
    deltaZoom: 0,
    duracaoMs: Math.round(uniforme(520, 1080, rng01(aleatorio))),
    variacao: "drag",
  };
}

/** Micro-pausas (120..650 ms) depois de cada acao, para o ritmo nao ser robotico. */
function aplicarMicroPausas(acoes: AcaoHumanaPano[], aleatorio: () => number): AcaoHumanaPano[] {
  for (const a of acoes) {
    if (a.pausaMs === undefined) a.pausaMs = Math.round(uniforme(120, 650, rng01(aleatorio)));
  }
  return acoes;
}

/**
 * Ritual de camera com variabilidade de "viewer":
 * - Move: persona sorteada quiet/explorer/normal; 0..4 acoes (nunca mais que
 *   isso), no maximo 1 scan360 e 1 andar (keyboard walk), zooms com retorno
 *   ~50%, gestos variados (pan, drag, drag-only horizontal, zoom-out, andar)
 *   e micro-pausa `pausaMs` em cada acao.
 * - NM: 0..2 acoes, so pan/zoom (zoom-out incluido), sem drag/scan/andar.
 * - NMPZ: nenhuma acao.
 */
export function planejarAcoesPano(
  perfilBruto: ModoHumano | PerfilHumanoModo,
  aleatorio: () => number = Math.random,
): AcaoHumanaPano[] {
  const p = perfilHumanizador(perfilBruto);
  if (p.acoesMax <= 0 || p.modo === "nmpz") return [];
  if (p.modo === "nomove") {
    const r = rng01(aleatorio);
    const qtd = r < 0.15 ? 0 : r < 0.5 ? 1 : 2;
    const acoes: AcaoHumanaPano[] = [];
    for (let i = 0; i < qtd; i++) {
      const g = rng01(aleatorio);
      if (g < 0.56) acoes.push(acaoPan(aleatorio));
      else if (g < 0.84) acoes.push(acaoZoom(aleatorio, 0.5));
      else acoes.push(acaoZoomOut(aleatorio));
    }
    return aplicarMicroPausas(acoes, aleatorio);
  }

  // Move: persona define o apetite de camera (0..4 acoes).
  const rPersona = rng01(aleatorio);
  const persona = rPersona < 0.28 ? "quiet" : rPersona < 0.64 ? "normal" : "explorer";
  let qtd: number;
  if (persona === "quiet") {
    const r = rng01(aleatorio);
    qtd = r < 0.2 ? 0 : r < 0.64 ? 1 : 2;
  } else if (persona === "normal") {
    qtd = rng01(aleatorio) < 0.58 ? 2 : 3;
  } else {
    const r = rng01(aleatorio);
    qtd = r < 0.28 ? 2 : r < 0.72 ? 3 : 4;
  }
  if (qtd <= 0) return [];
  const acoes: AcaoHumanaPano[] = [];
  let temScan = false;
  let temAndar = false;
  const adicionarScan = (): void => {
    acoes.push(acaoScan(aleatorio));
    temScan = true;
  };
  const adicionarAndar = (): void => {
    acoes.push(acaoAndar(aleatorio));
    temAndar = true;
  };

  if (qtd === 1) {
    const r = rng01(aleatorio);
    if (r < 0.2) adicionarScan();
    else if (r < 0.34) acoes.push(acaoDragLeve(aleatorio));
    else if (r < 0.52) acoes.push(acaoZoom(aleatorio, 0.5));
    else if (r < 0.66) acoes.push(acaoZoomOut(aleatorio));
    else if (r < 0.86) adicionarAndar();
    else acoes.push(acaoPan(aleatorio));
    return aplicarMicroPausas(acoes, aleatorio);
  }

  // 2+ acoes: ritual base = olhar ao redor + zoom, ordem sorteada.
  const rOlhar = rng01(aleatorio);
  let olhar: AcaoHumanaPano;
  if (rOlhar < 0.32) {
    olhar = acaoScan(aleatorio);
    temScan = true;
  } else if (rOlhar < 0.68) {
    olhar = acaoDrag(aleatorio);
  } else {
    olhar = acaoPan(aleatorio);
  }
  const zoom = rng01(aleatorio) < 0.3 ? acaoZoomOut(aleatorio) : acaoZoom(aleatorio, 0.5);
  if (rng01(aleatorio) < 0.5) acoes.push(zoom, olhar);
  else acoes.push(olhar, zoom);

  while (acoes.length < qtd) {
    const r = rng01(aleatorio);
    if (r < 0.1 && !temScan) {
      adicionarScan();
    } else if (r < 0.28) {
      acoes.push(acaoDragLeve(aleatorio));
    } else if (r < 0.44) {
      acoes.push(acaoZoomOut(aleatorio));
    } else if (r < 0.72 && !temAndar) {
      adicionarAndar();
    } else if (r < 0.88) {
      acoes.push(acaoDrag(aleatorio));
    } else {
      acoes.push(acaoPan(aleatorio));
    }
  }
  return aplicarMicroPausas(acoes, aleatorio);
}

// ---------------------------------------------------------------------------
// Palpite humanizado no mini-mapa (hesitacao / ajuste antes do pino final)
// ---------------------------------------------------------------------------

export interface ToqueMapaHumano {
  /** Deslocamento em px do mini-mapa expandido em relacao ao alvo. */
  dx: number;
  dy: number;
  /** Pausa em ms depois deste clique antes do proximo. */
  pausaMs: number;
}

/** Gesto humano no mini-mapa antes de fixar o pino: zoom suave + arrasto curto. */
export interface GestoMapaHumano {
  /** Delta total de wheel (negativo = zoom in; ~2-3 notches de -60). */
  zoomDelta: number;
  /** Pausa apos o zoom para a animacao assentar. */
  pausaAposZoomMs: number;
  /** Arrasto do mapa em px (viewport) antes do pino. */
  arrasto: { dx: number; dy: number };
  /** Pausa apos o arrasto antes dos cliques. */
  pausaAposArrastoMs: number;
}

export interface PlanoPalpiteHumano {
  intermediarios: ToqueMapaHumano[];
  /** Presente em ~80% dos palpites: zoom in + arrasto leve no mapa. */
  gestos?: GestoMapaHumano | null;
}

/**
 * Humanizacao do palpite no mapa: as vezes marca direto no alvo, as vezes
 * clica em 1..2 pontos proximos (hesitacao/exploracao) antes de fixar o pino
 * final no ponto escolhido, e na maioria das vezes da antes um zoom suave e
 * arrasta o mapa um pouco. O host limita os pontos/gestos a area segura.
 */
export function planejarPalpiteHumano(
  perfilBruto: ModoHumano | PerfilHumanoModo = "move",
  aleatorio: () => number = Math.random,
): PlanoPalpiteHumano {
  void perfilBruto;
  const r = rng01(aleatorio);
  const qtd = r < 0.35 ? 0 : r < 0.75 ? 1 : 2;
  const intermediarios: ToqueMapaHumano[] = [];
  for (let i = 0; i < qtd; i++) {
    const raio =
      i === 0 && qtd === 2
        ? uniforme(22, 78, rng01(aleatorio))
        : uniforme(10, 52, rng01(aleatorio));
    const angulo = uniforme(0, Math.PI * 2, rng01(aleatorio));
    let dx = Math.round(Math.cos(angulo) * raio);
    let dy = Math.round(Math.sin(angulo) * raio);
    if (dx === 0 && dy === 0) dx = 8;
    intermediarios.push({
      dx,
      dy,
      pausaMs: Math.round(uniforme(340, 1100, rng01(aleatorio))),
    });
  }
  let gestos: GestoMapaHumano | null = null;
  if (rng01(aleatorio) < 0.8) {
    const notches = rng01(aleatorio) < 0.6 ? 2 : 3;
    const zoomDelta = -(notches * 80);
    const anguloArrasto = uniforme(0, Math.PI * 2, rng01(aleatorio));
    const distancia = uniforme(18, 54, rng01(aleatorio));
    let dx = Math.round(Math.cos(anguloArrasto) * distancia);
    let dy = Math.round(Math.sin(anguloArrasto) * distancia);
    if (Math.abs(dx) < 6 && Math.abs(dy) < 6) dx = dx < 0 ? -12 : 12;
    gestos = {
      zoomDelta,
      pausaAposZoomMs: Math.round(uniforme(550, 1050, rng01(aleatorio))),
      arrasto: { dx, dy },
      pausaAposArrastoMs: Math.round(uniforme(350, 800, rng01(aleatorio))),
    };
  }
  return { intermediarios, gestos };
}

// ---------------------------------------------------------------------------
// Orcamento de tempo da rodada (insta guess do oponente / timer pos-palpite)
// ---------------------------------------------------------------------------

/**
 * O timer pos-palpite do duelo so aparece depois que o primeiro jogador
 * palpita (ex.: 15 s). Se o oponente da insta guess, a humanizacao precisa
 * caber no que resta: normal mantem o ritual completo, pressa enxuga camera/
 * gestos/intermediarios, emergencia so faz o essencial (alvo + GUESS, nunca
 * pula o clique final).
 */
export type NivelUrgencia = "normal" | "pressa" | "emergencia";

export const MARGEM_SEGURANCA_TIMER_S = 2.5;
/** Reserva minima para alvo + GUESS em modo rapido (ms). */
export const RESERVA_EXECUTOR_FINAL_MS = 1800;
/** Reserva para o executor depois que a camera termina (ms). */
export const RESERVA_EXECUTOR_CAMERA_MS = 4500;
/** Tempo que o Core deve deixar para o host executar o AUTO-PIN (ms). */
export const RESERVA_HOST_CORE_MS = 5500;
export const DURACAO_POS_PALPITE_PADRAO_S = 15;

export interface OrcamentoTempo {
  nivel: NivelUrgencia;
  /** Segundos restantes efetivos usados no calculo (timer ou insta guess); null = sem timer. */
  restanteS: number | null;
  /** Prazo absoluto (epoch ms do relogio local) para concluir o palpite; null sem timer. */
  prazoMs: number | null;
  margemS: number;
  permiteGestos: boolean;
  permiteIntermediarios: boolean;
  permiteCamera: boolean;
  /** Pausa maxima permitida para acoes opcionais (ms). */
  pausaMaxMs: number;
  motivo: string;
}

export interface EntradaOrcamentoTempo {
  restanteS?: number | null;
  agoraMs: number;
  /** Epoch ms em que o oponente palpitou antes de nos (insta guess). */
  oponentePalpitouMs?: number | null;
  duracaoPosPalpiteS?: number;
  margemS?: number;
}

/** Interpreta o texto do timer da rodada ("mm:ss") em segundos; null se invalido. */
export function interpretarTextoTimer(texto: string | null | undefined): number | null {
  if (typeof texto !== "string") return null;
  const m = texto.trim().match(/^(\d{1,3}):([0-5]\d)$/);
  if (m === null) return null;
  const minutos = Number(m[1]);
  const segundos = Number(m[2]);
  if (!Number.isFinite(minutos) || !Number.isFinite(segundos)) return null;
  return minutos * 60 + segundos;
}

/** Parametros de trajetoria/press por nivel de urgencia. */
export interface PerfilClickUrgencia {
  passosMin: number;
  passosMax: number;
  duracaoMinMs: number;
  duracaoMaxMs: number;
  pressMinMs: number;
  pressMaxMs: number;
  pausaPossivel: boolean;
  overshootPossivel: boolean;
}

export function perfilClickHumano(nivel: NivelUrgencia): PerfilClickUrgencia {
  if (nivel === "emergencia") {
    return {
      passosMin: 2,
      passosMax: 4,
      duracaoMinMs: 40,
      duracaoMaxMs: 110,
      pressMinMs: 25,
      pressMaxMs: 55,
      pausaPossivel: false,
      overshootPossivel: false,
    };
  }
  if (nivel === "pressa") {
    return {
      passosMin: 4,
      passosMax: 8,
      duracaoMinMs: 130,
      duracaoMaxMs: 320,
      pressMinMs: 40,
      pressMaxMs: 80,
      pausaPossivel: false,
      overshootPossivel: false,
    };
  }
  return {
    passosMin: 8,
    passosMax: 25,
    duracaoMinMs: 180,
    duracaoMaxMs: 520,
    pressMinMs: 60,
    pressMaxMs: 140,
    pausaPossivel: true,
    overshootPossivel: true,
  };
}

export function sortearPressUrgenciaMs(
  nivel: NivelUrgencia,
  aleatorio: () => number = Math.random,
): number {
  const p = perfilClickHumano(nivel);
  return Math.round(uniforme(p.pressMinMs, p.pressMaxMs, rng01(aleatorio)));
}

/**
 * Trajetoria Bezier enxuta para pressa/emergencia: menos passos, mais rapida,
 * sem micro-pausa e (em emergencia) sem overshoot. Mantem o alvo exato no fim.
 */
export function trajetoriaBezierRapida(
  inicio: Ponto2D,
  fim: Ponto2D,
  nivel: NivelUrgencia = "pressa",
  aleatorio: () => number = Math.random,
): TrajetoriaMouse {
  const cfg = perfilClickHumano(nivel);
  const passos = Math.max(1, Math.round(uniforme(cfg.passosMin, cfg.passosMax, rng01(aleatorio))));
  const dx = fim.x - inicio.x;
  const dy = fim.y - inicio.y;
  const dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist;
  const uy = dy / dist;
  const px = -uy;
  const py = ux;
  const overshoot = cfg.overshootPossivel && dist > 30 && rng01(aleatorio) < 0.2;
  const extra = overshoot ? uniforme(3, 10, rng01(aleatorio)) : 0;
  const alvoX = fim.x + ux * extra;
  const alvoY = fim.y + uy * extra;
  const curva1 = uniforme(-0.14, 0.14, rng01(aleatorio)) * dist;
  const curva2 = uniforme(-0.14, 0.14, rng01(aleatorio)) * dist;
  const c1 = { x: inicio.x + (alvoX - inicio.x) * 0.33 + px * curva1, y: inicio.y + (alvoY - inicio.y) * 0.33 + py * curva1 };
  const c2 = { x: inicio.x + (alvoX - inicio.x) * 0.66 + px * curva2, y: inicio.y + (alvoY - inicio.y) * 0.66 + py * curva2 };
  const duracaoMs = Math.round(
    limitar(
      uniforme(cfg.duracaoMinMs, cfg.duracaoMaxMs, rng01(aleatorio)) + Math.min(60, dist * 0.08),
      cfg.duracaoMinMs,
      cfg.duracaoMaxMs + 60,
    ),
  );
  const pontos: PontoMouse[] = [];
  const totalCurva = overshoot ? Math.max(1, passos - 1) : passos;
  const bez = (t: number): Ponto2D => {
    const u = 1 - t;
    return {
      x: u * u * u * inicio.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * alvoX,
      y: u * u * u * inicio.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * alvoY,
    };
  };
  const pesos: number[] = [];
  for (let i = 1; i <= totalCurva; i++) {
    const t = i / totalCurva;
    const ease = 0.55 + 0.9 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) + uniforme(-0.12, 0.12, rng01(aleatorio));
    pesos.push(Math.max(0.25, ease));
  }
  const somaPesos = pesos.reduce((a, b) => a + b, 0) || 1;
  for (let i = 1; i <= totalCurva; i++) {
    const t = i / totalCurva;
    const pt = bez(t);
    const espera = i === 1 ? 0 : ((pesos[i - 1] ?? 1) / somaPesos) * duracaoMs;
    pontos.push({
      x: i === totalCurva && !overshoot ? fim.x : Number(pt.x.toFixed(2)),
      y: i === totalCurva && !overshoot ? fim.y : Number(pt.y.toFixed(2)),
      esperaMs: Math.round(espera),
    });
  }
  if (overshoot) {
    pontos.push({ x: fim.x, y: fim.y, esperaMs: Math.max(6, Math.round(uniforme(8, 24, rng01(aleatorio)))) });
  }
  const ultimo = pontos.at(-1);
  if (ultimo) {
    ultimo.x = fim.x;
    ultimo.y = fim.y;
  }
  const duracaoReal = pontos.reduce((a, pnt) => a + pnt.esperaMs, 0);
  return { pontos, passos: pontos.length, duracaoMs: duracaoReal, pausaEm: null, overshoot };
}

/**
 * Planeja o orcamento de tempo a partir do timer lido e/ou do instante do
 * palpite do oponente. Sem timer e sem insta guess: nivel normal sem prazo.
 */
export function planejarOrcamentoTempo(entrada: EntradaOrcamentoTempo): OrcamentoTempo {
  const agoraMs = typeof entrada.agoraMs === "number" && Number.isFinite(entrada.agoraMs) ? entrada.agoraMs : Date.now();
  const margemS =
    typeof entrada.margemS === "number" && Number.isFinite(entrada.margemS) && entrada.margemS >= 0
      ? entrada.margemS
      : MARGEM_SEGURANCA_TIMER_S;
  const duracaoS =
    typeof entrada.duracaoPosPalpiteS === "number" && Number.isFinite(entrada.duracaoPosPalpiteS) && entrada.duracaoPosPalpiteS > 0
      ? entrada.duracaoPosPalpiteS
      : DURACAO_POS_PALPITE_PADRAO_S;
  let restante: number | null =
    typeof entrada.restanteS === "number" && Number.isFinite(entrada.restanteS) ? entrada.restanteS : null;
  let origem = restante !== null ? "timer" : "sem-timer";
  if (typeof entrada.oponentePalpitouMs === "number" && Number.isFinite(entrada.oponentePalpitouMs)) {
    const decorrido = (agoraMs - entrada.oponentePalpitouMs) / 1000;
    if (decorrido >= 0 && decorrido <= duracaoS + 3) {
      const porOponente = duracaoS - decorrido;
      if (restante === null || porOponente < restante) {
        restante = porOponente;
        origem = "insta-guess";
      }
    }
  }
  if (restante === null) {
    return {
      nivel: "normal",
      restanteS: null,
      prazoMs: null,
      margemS,
      permiteGestos: true,
      permiteIntermediarios: true,
      permiteCamera: true,
      pausaMaxMs: 2500,
      motivo: "sem timer ativo",
    };
  }
  restante = Math.max(0, restante);
  const utilS = restante - margemS;
  const prazoMs = agoraMs + Math.max(0, Math.round(utilS * 1000));
  const nivel: NivelUrgencia = utilS >= 10 ? "normal" : utilS >= 4 ? "pressa" : "emergencia";
  return {
    nivel,
    restanteS: Number(restante.toFixed(2)),
    prazoMs,
    margemS,
    permiteGestos: nivel === "normal",
    permiteIntermediarios: nivel === "normal",
    permiteCamera: nivel === "normal",
    pausaMaxMs: nivel === "normal" ? 2500 : nivel === "pressa" ? 300 : 0,
    motivo: `${origem} ${restante.toFixed(1)}s · util ${Math.max(0, utilS).toFixed(1)}s`,
  };
}

/**
 * Ha tempo para uma acao opcional de custo estimado sem invadir a reserva
 * final (alvo + GUESS)? Sem prazo (rodada sem timer) sempre pode.
 */
export function podeAcaoOpcional(
  prazoMs: number | null | undefined,
  agoraMs: number,
  custoEstimadoMs: number,
  reservaFinalMs: number = RESERVA_EXECUTOR_FINAL_MS,
): boolean {
  if (typeof prazoMs !== "number" || !Number.isFinite(prazoMs)) return true;
  const custo = typeof custoEstimadoMs === "number" && Number.isFinite(custoEstimadoMs) && custoEstimadoMs > 0 ? custoEstimadoMs : 0;
  const reserva =
    typeof reservaFinalMs === "number" && Number.isFinite(reservaFinalMs) && reservaFinalMs >= 0
      ? reservaFinalMs
      : RESERVA_EXECUTOR_FINAL_MS;
  return prazoMs - agoraMs >= custo + reserva;
}

/** Nivel de urgencia para cliques/acoes no instante atual, derivado do prazo. */
export function nivelPorPrazo(prazoMs: number | null | undefined, agoraMs: number): NivelUrgencia {
  if (typeof prazoMs !== "number" || !Number.isFinite(prazoMs)) return "normal";
  const restante = prazoMs - agoraMs;
  if (restante >= 7000) return "normal";
  if (restante >= 2500) return "pressa";
  return "emergencia";
}

/** Limita uma espera opcional ao prazo restante (nunca dorme alem do prazo). */
export function limitarPausaPrazo(
  ms: number,
  prazoMs: number | null | undefined,
  agoraMs: number,
  pisoMs = 0,
): number {
  const base = typeof ms === "number" && Number.isFinite(ms) ? Math.max(0, ms) : 0;
  if (typeof prazoMs !== "number" || !Number.isFinite(prazoMs)) return base;
  const max = Math.max(0, prazoMs - (Number.isFinite(agoraMs) ? agoraMs : Date.now()));
  if (max >= base) return base;
  return base > 0 ? Math.max(Math.max(0, pisoMs), max) : 0;
}

// ---------------------------------------------------------------------------
// Sessao humanizada (limites, pausas, sequencia de derrotas)
// ---------------------------------------------------------------------------

export interface RegrasSessaoHumana {
  maxDiario: number;
  maxDerrotasSeguidas: number;
  pausaMinMs: number;
  pausaMaxMs: number;
  pausaLongaAposPartidas: number;
  pausaLongaMinMs: number;
  pausaLongaMaxMs: number;
  /** Janela de horario permitida em horas UTC [inicio, fim); default 0..24 (sempre). */
  janelaInicioH: number;
  janelaFimH: number;
  /** A partir de N partidas no dia, as pausas crescem ate 1.5x (cansaco). 0 desliga. */
  fadigaAposPartidas: number;
}

export function dentroJanelaHorario(agora: Date, inicioH: number, fimH: number): boolean {
  if (!(fimH > inicioH)) return true;
  const h = agora.getUTCHours() + agora.getUTCMinutes() / 60;
  return h >= inicioH && h < fimH;
}

export interface EstadoSessaoHumana {
  dia: string;
  partidas: number;
  vitorias: number;
  derrotas: number;
  empates: number;
  sequenciaDerrotas: number;
  paradaPor: string | null;
  ultimaPartidaEm: string | null;
}

function diaUtc(agora: Date): string {
  return agora.toISOString().slice(0, 10);
}

function normalizarRegrasSessao(regras: Partial<RegrasSessaoHumana>): RegrasSessaoHumana {
  const r: RegrasSessaoHumana = {
    maxDiario: inteiroMin(regras.maxDiario, REGRAS_SESSAO_PADRAO.maxDiario, 1),
    maxDerrotasSeguidas: inteiroMin(
      regras.maxDerrotasSeguidas,
      REGRAS_SESSAO_PADRAO.maxDerrotasSeguidas,
      1,
    ),
    pausaMinMs: inteiroMin(regras.pausaMinMs, REGRAS_SESSAO_PADRAO.pausaMinMs, 0),
    pausaMaxMs: inteiroMin(regras.pausaMaxMs, REGRAS_SESSAO_PADRAO.pausaMaxMs, 0),
    pausaLongaAposPartidas: inteiroMin(
      regras.pausaLongaAposPartidas,
      REGRAS_SESSAO_PADRAO.pausaLongaAposPartidas,
      1,
    ),
    pausaLongaMinMs: inteiroMin(regras.pausaLongaMinMs, REGRAS_SESSAO_PADRAO.pausaLongaMinMs, 0),
    pausaLongaMaxMs: inteiroMin(regras.pausaLongaMaxMs, REGRAS_SESSAO_PADRAO.pausaLongaMaxMs, 0),
    janelaInicioH:
      typeof regras.janelaInicioH === "number" && Number.isFinite(regras.janelaInicioH)
        ? Math.min(24, Math.max(0, Math.trunc(regras.janelaInicioH)))
        : 0,
    janelaFimH:
      typeof regras.janelaFimH === "number" && Number.isFinite(regras.janelaFimH)
        ? Math.min(24, Math.max(0, Math.trunc(regras.janelaFimH)))
        : 24,
    fadigaAposPartidas: inteiroMin(regras.fadigaAposPartidas, 0, 0),
  };
  if (r.pausaMaxMs < r.pausaMinMs) r.pausaMaxMs = r.pausaMinMs;
  if (r.pausaLongaMaxMs < r.pausaLongaMinMs) r.pausaLongaMaxMs = r.pausaLongaMinMs;
  return r;
}

export class SessaoHumanizada {
  #regras: RegrasSessaoHumana;
  #estado: EstadoSessaoHumana;

  constructor(regras: Partial<RegrasSessaoHumana> = {}, agora: Date = new Date()) {
    this.#regras = normalizarRegrasSessao(regras);
    this.#estado = {
      dia: diaUtc(agora),
      partidas: 0,
      vitorias: 0,
      derrotas: 0,
      empates: 0,
      sequenciaDerrotas: 0,
      paradaPor: null,
      ultimaPartidaEm: null,
    };
  }

  /** Atualiza as regras sem perder os contadores do dia (patch do hub/config). */
  atualizarRegras(regras: Partial<RegrasSessaoHumana>): void {
    this.#regras = normalizarRegrasSessao(regras);
  }

  #virarDia(agora: Date): void {
    const dia = diaUtc(agora);
    if (dia === this.#estado.dia) return;
    this.#estado = {
      dia,
      partidas: 0,
      vitorias: 0,
      derrotas: 0,
      empates: 0,
      sequenciaDerrotas: 0,
      paradaPor: null,
      ultimaPartidaEm: this.#estado.ultimaPartidaEm,
    };
  }

  get regras(): RegrasSessaoHumana {
    return { ...this.#regras };
  }

  snapshot(agora: Date = new Date()): EstadoSessaoHumana {
    this.#virarDia(agora);
    return { ...this.#estado };
  }

  registrarResultado(
    resultado: "vitoria" | "derrota" | "empate",
    agora: Date = new Date(),
  ): EstadoSessaoHumana {
    this.#virarDia(agora);
    const e = this.#estado;
    e.partidas++;
    if (resultado === "vitoria") {
      e.vitorias++;
      e.sequenciaDerrotas = 0;
    } else if (resultado === "derrota") {
      e.derrotas++;
      e.sequenciaDerrotas++;
    } else {
      e.empates++;
    }
    e.ultimaPartidaEm = agora.toISOString();
    if (e.partidas >= this.#regras.maxDiario) e.paradaPor = "limite-diario";
    else if (e.sequenciaDerrotas >= this.#regras.maxDerrotasSeguidas) e.paradaPor = "sequencia-derrotas";
    return { ...e };
  }

  podeContinuar(agora: Date = new Date()): { ok: boolean; motivo: string | null; estado: EstadoSessaoHumana } {
    this.#virarDia(agora);
    const e = this.#estado;
    let ok = true;
    let motivo: string | null = null;
    if (!dentroJanelaHorario(agora, this.#regras.janelaInicioH, this.#regras.janelaFimH)) {
      return { ok: false, motivo: "fora-da-janela", estado: { ...e } };
    }
    if (e.paradaPor !== null) {
      ok = false;
      motivo = e.paradaPor;
    } else if (e.partidas >= this.#regras.maxDiario) {
      ok = false;
      motivo = "limite-diario";
      e.paradaPor = motivo;
    } else if (e.sequenciaDerrotas >= this.#regras.maxDerrotasSeguidas) {
      ok = false;
      motivo = "sequencia-derrotas";
      e.paradaPor = motivo;
    }
    return { ok, motivo, estado: { ...e } };
  }

  /**
   * Pausa entre partidas; a cada N partidas adiciona pausa longa. Com
   * `fadigaAposPartidas > 0`, depois desse tanto de partidas no dia a pausa
   * cresce linearmente ate 1.5x (cansaco).
   */
  sortearPausaMs(aleatorio: () => number = Math.random): number {
    const r = this.#regras;
    const e = this.#estado;
    let base = Math.round(uniforme(r.pausaMinMs, r.pausaMaxMs, rng01(aleatorio)));
    if (r.fadigaAposPartidas > 0 && e.partidas > r.fadigaAposPartidas) {
      const extra = Math.min(r.fadigaAposPartidas, e.partidas - r.fadigaAposPartidas);
      const fator = 1 + 0.5 * (extra / r.fadigaAposPartidas);
      base = Math.round(base * fator);
    }
    if (e.partidas > 0 && e.partidas % r.pausaLongaAposPartidas === 0) {
      return base + Math.round(uniforme(r.pausaLongaMinMs, r.pausaLongaMaxMs, rng01(aleatorio)));
    }
    return base;
  }

  /** Restaura contadores persistidos do mesmo dia (reinicio do host); outro dia zera. */
  restaurar(bruto: unknown, agora: Date = new Date()): EstadoSessaoHumana {
    this.#virarDia(agora);
    if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return { ...this.#estado };
    const o = bruto as Record<string, unknown>;
    const dia = typeof o.dia === "string" ? o.dia : "";
    if (dia !== diaUtc(agora)) return { ...this.#estado };
    const n = (v: unknown): number =>
      typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.trunc(v) : 0;
    this.#estado = {
      dia,
      partidas: n(o.partidas),
      vitorias: n(o.vitorias),
      derrotas: n(o.derrotas),
      empates: n(o.empates),
      sequenciaDerrotas: n(o.sequenciaDerrotas),
      paradaPor: typeof o.paradaPor === "string" && o.paradaPor !== "" ? o.paradaPor : null,
      ultimaPartidaEm: typeof o.ultimaPartidaEm === "string" ? o.ultimaPartidaEm : null,
    };
    return { ...this.#estado };
  }
}

function inteiroMin(v: unknown, padrao: number, min: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.trunc(v)) : padrao;
}

/** Pontuacao plausivel no GeoGuessr (0..5000) para uma distancia em metros. */
export function pontuacaoPlausivel(distanciaM: number, maxErrorDistance = 18_499_075): number {
  if (!Number.isFinite(distanciaM) || distanciaM < 0) return 0;
  const mapa = Number.isFinite(maxErrorDistance) && maxErrorDistance > 0 ? maxErrorDistance : 18_499_075;
  const score = 5000 * Math.exp((-10 * distanciaM) / mapa);
  return Math.min(5000, Math.max(0, Math.round(score)));
}
