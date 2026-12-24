/**
 * AUTO-PIN no DOM do iframe `www.geoguessr.com` (viewport 1920x1080 medido).
 *
 * O mini-mapa de palpite e um canvas dentro de `div.gm-style`:
 *  - colapsado: 307x201 em [1580.8125, 818.25, 307, 201];
 *  - expandido: 576x416 em [1312, 603.203125, 576, 416] (clique inicial no
 *    centro do colapsado expande e ja posiciona um pino interino).
 * No mapa expandido o mundo e um mapa estatico Mercator de 512 px de largura
 * (Google Maps JS 3.64.14a), com origem absoluta x0=1343.183012,
 * y0=572.126219; relativa ao retangulo expandido: x0Rel=31.183012,
 * y0Rel=-31.076906. O ajuste teve residuo 0.000 px em 3 cliques medidos
 * (evidence/2026-12-16/fase3/auto-probe/calibracao.json + verify-fit.mjs).
 *
 * Sem seletores validos NUNCA clica. A execucao recebe as dependencias de
 * I/O (`avaliar`, `clicar`, `dormir`) para ser testavel sem browser.
 */

import {
  limitarPausaPrazo,
  podeAcaoOpcional,
  RESERVA_EXECUTOR_FINAL_MS,
  type OrcamentoTempo,
} from "../../core/humanizer.js";

export interface RetanguloPx {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SeletoresAuto {
  versao: number;
  viewport: { width: number; height: number };
  miniMapa: {
    seletorGmStyle: string;
    seletorCanvas: string;
    classeExcluida: string;
    colapsado: RetanguloPx;
    expandido: RetanguloPx;
    toleranciaPx: number;
    tempoEsperaExpandirMs: number;
    tempoAssentarMs: number;
    intervaloEsperaMs: number;
  };
  guess: {
    seletor: string;
    texto: string;
    classe: string;
    esperaHabilitarMs: number;
    intervaloMs: number;
  };
  calibracao: {
    larguraMundoPx: number;
    x0Rel: number;
    y0Rel: number;
    margemCliquePx: number;
  };
}

export interface PinoAuto {
  lat: number;
  lng: number;
  submit: boolean;
  panoId: string | null;
}

export interface CliqueRegistro {
  x: number;
  y: number;
  /** Epoch (ms) do `mousePressed` (inicio do clique sintetico). */
  epochMs: number;
  /** Epoch (ms) do `mouseReleased`, quando o transporte informa. */
  releasedMs?: number;
}

export interface ResultadoCliqueAuto {
  ok: boolean;
  motivo?: string;
  epochMs?: number;
  releasedMs?: number;
  /** Quando o clique saiu pelo fallback DOM (CDP falhou/ocluido). */
  fallback?: "dom";
}

export interface ResultadoAvaliacaoAuto {
  ok: boolean;
  valor?: unknown;
  motivo?: string;
}

export interface PalpiteHumanoMapa {
  intermediarios: Array<{ dx: number; dy: number; pausaMs: number }>;
  /** Gestos no mini-mapa antes do pino: zoom in suave e arrasto leve. */
  gestos?: {
    zoomDelta?: number;
    pausaAposZoomMs?: number;
    arrasto?: { dx: number; dy: number };
    pausaAposArrastoMs?: number;
  } | null;
}

/** Estado vivo do mapa Google do mini-mapa (lido no mundo principal). */
export interface EstadoMapa {
  zoom: number;
  lat: number;
  lng: number;
}

export interface ResultadoGestoMapaAuto {
  ok: boolean;
  motivo?: string;
}

export interface ResultadoGestoMapaDom {
  tipo: "zoom" | "arrasto";
  ok: boolean;
  motivo: string | null;
  deltaZoom?: number;
  dx?: number;
  dy?: number;
  zoomAntes?: number | null;
  zoomDepois?: number | null;
}

/** Imagem RGBA (screenshot do mini-mapa) usada para a mascara terra/agua. */
export interface ImagemMapa {
  width: number;
  height: number;
  data: Uint8Array;
}

/** Registro de clique no mapa para log/heatmap (intermediario, alvo ou GUESS). */
export interface CliqueMapaRegistro {
  tipo: "intermediario" | "alvo" | "guess";
  /** 1..2 para intermediarios; 0 para alvo/GUESS. */
  indice: number;
  x: number;
  y: number;
  /** Posicao planejada quando o clique foi desviado para terra. */
  pedidoX?: number;
  pedidoY?: number;
  /** Coordenadas normalizadas (0..1) dentro do retangulo expandido do mini-mapa. */
  fx: number | null;
  fy: number | null;
  geo: { lat: number; lng: number } | null;
  /** true = caiu na agua (ou foi desviado de ponto na agua); null = sem mascara. */
  agua: boolean | null;
  ajustado: boolean;
  epochMs: number;
  releasedMs?: number;
}

export interface DependenciasAutoPin {
  avaliar(expressao: string): Promise<ResultadoAvaliacaoAuto>;
  clicar(x: number, y: number): Promise<ResultadoCliqueAuto>;
  dormir(ms: number): Promise<void>;
  agora?: () => number;
  /** Palpite humanizado: cliques intermediarios no mapa antes do alvo final. */
  palpite?: PalpiteHumanoMapa | null;
  /** Le zoom/centro atuais do mapa Google do mini-mapa (para projecao dinamica). */
  estadoMapa?: () => Promise<EstadoMapa | null>;
  /** Envia wheel suave no mini-mapa (deltaY negativo = zoom in). */
  zoomMapa?: (x: number, y: number, deltaY: number) => Promise<ResultadoGestoMapaAuto>;
  /** Arrasta o mini-mapa com Bezier entre dois pontos do viewport. */
  arrastarMapa?: (inicio: { x: number; y: number }, fim: { x: number; y: number }) => Promise<ResultadoGestoMapaAuto>;
  /** Captura screenshot RGBA do retangulo expandido do mini-mapa. */
  capturarMapa?: (rect: RetanguloPx) => Promise<ImagemMapa | null>;
  /** Restaura zoom/centro exatos do mapa (baseline) antes de recalcular o pino. */
  restaurarMapa?: (estado: EstadoMapa) => Promise<boolean>;
  /**
   * Orcamento de tempo da rodada (timer pos-palpite / insta guess do oponente):
   * em pressa/emergencia enxuga gestos, intermediarios e pausas. O clique final
   * no alvo e no GUESS NUNCA e pulado por orcamento.
   */
  orcamento?: OrcamentoTempo | null;
  /** Prazo absoluto (epoch ms, relogio de `agora`) para terminar o palpite+GUESS. */
  prazoMs?: number | null;
}

export interface SetaPanoDom {
  label: string;
  x: number;
  y: number;
}

/** Expressao que le as setas de deslocamento do Street View no pano atual. */
export function montarExpressaoSetasPano(): string {
  return `(() => {
    const out = [];
    const acerta = (p, x, y) => {
      const el = document.elementFromPoint(x, y);
      return el === p || (el !== null && p.contains(el));
    };
    for (const p of document.querySelectorAll('path[role="button"][aria-label]')) {
      const label = String(p.getAttribute('aria-label') || '').trim();
      if (!label.startsWith('Go ')) continue;
      const r = p.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      let x = Math.round(r.x + r.width / 2);
      let y = Math.round(r.y + r.height / 2);
      if (!acerta(p, x, y)) {
        let achou = false;
        try {
          const ctm = p.getScreenCTM();
          const total = p.getTotalLength();
          if (ctm !== null && typeof ctm === 'object' && total > 0) {
            for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
              const pt = p.getPointAtLength(total * f);
              const sx = Math.round(pt.x * ctm.a + pt.y * ctm.c + ctm.e);
              const sy = Math.round(pt.x * ctm.b + pt.y * ctm.d + ctm.f);
              if (acerta(p, sx, sy)) {
                x = sx;
                y = sy;
                achou = true;
                break;
              }
            }
          }
        } catch (e) {
          achou = false;
        }
        if (!achou) continue;
      }
      out.push({ label: label.slice(0, 80), x, y });
    }
    return JSON.stringify(out.slice(0, 4));
  })()`;
}

/** Valida o retorno de `montarExpressaoSetasPano` (JSON string ou array). */
export function interpretarSetasPano(valor: unknown): SetaPanoDom[] {
  let bruto: unknown = valor;
  if (typeof valor === "string") {
    try {
      bruto = JSON.parse(valor);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(bruto)) return [];
  const setas: SetaPanoDom[] = [];
  for (const item of bruto.slice(0, 8)) {
    if (item === null || typeof item !== "object" || Array.isArray(item)) continue;
    const o = item as Record<string, unknown>;
    const label = typeof o.label === "string" && o.label.startsWith("Go ") ? o.label.slice(0, 80) : null;
    const x = typeof o.x === "number" && Number.isFinite(o.x) ? o.x : null;
    const y = typeof o.y === "number" && Number.isFinite(o.y) ? o.y : null;
    if (label === null || x === null || y === null) continue;
    if (x < 0 || y < 0 || x > 10000 || y > 10000) continue;
    setas.push({ label, x, y });
  }
  return setas;
}

export interface SondagemMiniMapa {
  ok: boolean;
  motivo: string;
  mini: RetanguloPx | null;
  tipo: "colapsado" | "expandido" | "desconhecido";
  candidatosMini: number;
  guess: { presente: boolean; habilitado: boolean; rect: RetanguloPx | null; qtd: number };
  autoPin: boolean;
  morto: boolean;
  viewport: { width: number; height: number } | null;
  href: string;
  agoraMs: number | null;
}

export interface ResultadoExpansaoMiniMapa {
  ok: boolean;
  motivo: string;
  jaExpandido: boolean;
  expandiu: boolean;
  clique: CliqueRegistro | null;
  rectExpandido: RetanguloPx | null;
  rectAntes: RetanguloPx | null;
  sondagens: number;
}

export interface ResultadoGuessEspera {
  ok: boolean;
  motivo: string;
  rect: RetanguloPx | null;
  sondagens: number;
}

export interface ResultadoAutoPinDom {
  executado: boolean;
  motivo: string;
  pino: PinoAuto | null;
  alvo: { lat: number; lng: number } | null;
  cursor: { lat: number; lng: number } | null;
  pixel: { x: number; y: number; clampado: boolean } | null;
  rectExpandido: RetanguloPx | null;
  expansao: ResultadoExpansaoMiniMapa | null;
  clique: CliqueRegistro | null;
  /** Cliques intermediarios do palpite humanizado (0..2), antes do alvo. */
  intermediarios: CliqueRegistro[];
  /** Gestos humanizados feitos no mini-mapa antes do pino (zoom/arrasto). */
  gestosMapa: ResultadoGestoMapaDom[];
  /** Todos os cliques no mini-mapa/GUESS para log e heatmap. */
  cliquesMapa: CliqueMapaRegistro[];
  /** Disponibilidade da mascara terra/agua capturada do mini-mapa. */
  mascaraAgua: { disponivel: boolean } | null;
  submitSolicitado: boolean;
  guess: { clicado: boolean; motivo: string; clique: CliqueRegistro | null; rect: RetanguloPx | null };
  passos: string[];
}

function objeto(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

function numeroEntre(v: unknown, min: number, max: number): number | null {
  return typeof v === "number" && Number.isFinite(v) && v >= min && v <= max ? v : null;
}

function textoCom(v: unknown, regex: RegExp, max: number): string | null {
  if (typeof v !== "string" || v.length === 0 || v.length > max) return null;
  return regex.test(v) ? v : null;
}

function retanguloValido(v: unknown): RetanguloPx | null {
  const o = objeto(v);
  if (o === null) return null;
  const x = numeroEntre(o.x, -100_000, 100_000);
  const y = numeroEntre(o.y, -100_000, 100_000);
  const width = numeroEntre(o.width, 1, 100_000);
  const height = numeroEntre(o.height, 1, 100_000);
  if (x === null || y === null || width === null || height === null) return null;
  return { x, y, width, height };
}

function retanguloNormalizado(v: unknown): RetanguloPx | null {
  const r = retanguloValido(v);
  if (r === null) return null;
  return { x: r.x, y: r.y, width: r.width, height: r.height };
}

const RE_SELETOR_ESTRUTURAL = /^[a-z][a-z0-9-]*(?:\.[A-Za-z_][A-Za-z0-9_-]*)?$/;
const RE_SELETOR_SIMPLES = /^[a-z][a-z0-9-]*$/;
const RE_CLASSE = /^[A-Za-z0-9_-]*$/;
const RE_TEXTO_BOTAO = /^[A-Za-z0-9 _-]{1,32}$/;

/**
 * Valida o JSON de seletores/calibracao. Qualquer campo ausente, tipo errado,
 * retangulo invalido ou seletor fora do formato conhecido devolve `null`.
 */
export function validarSeletoresAuto(bruto: unknown): SeletoresAuto | null {
  const raiz = objeto(bruto);
  if (raiz === null) return null;
  const versao = numeroEntre(raiz.versao, 1, 1000);
  if (versao === null || !Number.isInteger(versao)) return null;

  const vp = objeto(raiz.viewport);
  if (vp === null) return null;
  const vw = numeroEntre(vp.width, 320, 10_000);
  const vh = numeroEntre(vp.height, 240, 10_000);
  if (vw === null || vh === null) return null;

  const mini = objeto(raiz.miniMapa);
  if (mini === null) return null;
  const seletorGmStyle = textoCom(mini.seletorGmStyle, RE_SELETOR_ESTRUTURAL, 80);
  const seletorCanvas = textoCom(mini.seletorCanvas, RE_SELETOR_SIMPLES, 32);
  const classeExcluida = textoCom(mini.classeExcluida, RE_CLASSE, 80);
  const colapsado = retanguloNormalizado(mini.colapsado);
  const expandido = retanguloNormalizado(mini.expandido);
  const toleranciaPx = numeroEntre(mini.toleranciaPx, 1, 50);
  const tempoEsperaExpandirMs = numeroEntre(mini.tempoEsperaExpandirMs, 100, 10_000);
  const tempoAssentarMs = numeroEntre(mini.tempoAssentarMs, 0, 5000);
  const intervaloEsperaMs = numeroEntre(mini.intervaloEsperaMs, 5, 500);
  if (
    seletorGmStyle === null ||
    seletorCanvas === null ||
    classeExcluida === null ||
    colapsado === null ||
    expandido === null ||
    toleranciaPx === null ||
    tempoEsperaExpandirMs === null ||
    tempoAssentarMs === null ||
    intervaloEsperaMs === null
  ) {
    return null;
  }

  const guess = objeto(raiz.guess);
  if (guess === null) return null;
  const seletorGuess = textoCom(guess.seletor, RE_SELETOR_SIMPLES, 32);
  const textoGuess = textoCom(guess.texto, RE_TEXTO_BOTAO, 32);
  const classeGuess = textoCom(guess.classe, RE_CLASSE, 80);
  const esperaHabilitarMs = numeroEntre(guess.esperaHabilitarMs, 100, 10_000);
  const intervaloGuessMs = numeroEntre(guess.intervaloMs, 5, 500);
  if (
    seletorGuess === null ||
    textoGuess === null ||
    classeGuess === null ||
    esperaHabilitarMs === null ||
    intervaloGuessMs === null
  ) {
    return null;
  }

  const cal = objeto(raiz.calibracao);
  if (cal === null) return null;
  const larguraMundoPx = numeroEntre(cal.larguraMundoPx, 128, 4096);
  const x0Rel = numeroEntre(cal.x0Rel, -4096, 4096);
  const y0Rel = numeroEntre(cal.y0Rel, -4096, 4096);
  const margemCliquePx = numeroEntre(cal.margemCliquePx, 0, 50);
  if (larguraMundoPx === null || x0Rel === null || y0Rel === null || margemCliquePx === null) {
    return null;
  }

  return {
    versao,
    viewport: { width: vw, height: vh },
    miniMapa: {
      seletorGmStyle,
      seletorCanvas,
      classeExcluida,
      colapsado,
      expandido,
      toleranciaPx,
      tempoEsperaExpandirMs,
      tempoAssentarMs,
      intervaloEsperaMs,
    },
    guess: {
      seletor: seletorGuess,
      texto: textoGuess,
      classe: classeGuess,
      esperaHabilitarMs,
      intervaloMs: intervaloGuessMs,
    },
    calibracao: { larguraMundoPx, x0Rel, y0Rel, margemCliquePx },
  };
}

/** Valida o pedido vindo do Core; `submit` so e true quando estritamente true. */
export function validarPinoAuto(bruto: unknown): PinoAuto | null {
  const o = objeto(bruto);
  if (o === null) return null;
  const lat = typeof o.lat === "number" && Number.isFinite(o.lat) && o.lat >= -90 && o.lat <= 90 ? o.lat : null;
  const lng = typeof o.lng === "number" && Number.isFinite(o.lng) && o.lng >= -180 && o.lng <= 180 ? o.lng : null;
  if (lat === null || lng === null) return null;
  const panoId = typeof o.panoId === "string" && o.panoId.trim() !== "" ? o.panoId.trim().slice(0, 256) : null;
  return { lat, lng, submit: o.submit === true, panoId };
}

/** Classifica o canvas do mini-mapa pela largura/altura dentro da tolerancia. */
export function classificarMiniMapa(
  rect: RetanguloPx | null | undefined,
  seletores: SeletoresAuto,
): "colapsado" | "expandido" | "desconhecido" {
  if (rect === null || rect === undefined) return "desconhecido";
  const perto = (a: number, b: number): boolean => Math.abs(a - b) <= seletores.miniMapa.toleranciaPx;
  // Colapsado: a geometria (largura/altura) identifica; o clique de expansao usa o
  // retangulo real medido, entao a posicao nao precisa bater com a calibracao.
  if (perto(rect.width, seletores.miniMapa.colapsado.width) && perto(rect.height, seletores.miniMapa.colapsado.height)) {
    return "colapsado";
  }
  // Expandido: exige a posicao calibrada (x/y) alem do tamanho, senao um retangulo
  // no meio de animacao poderia ser aceito e os pixels calculados fora do mapa.
  const exp = seletores.miniMapa.expandido;
  if (
    perto(rect.x, exp.x) &&
    perto(rect.y, exp.y) &&
    perto(rect.width, exp.width) &&
    perto(rect.height, exp.height)
  ) {
    return "expandido";
  }
  return "desconhecido";
}

function yMercator(lat: number): number {
  const rad = (lat * Math.PI) / 180;
  return (1 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / Math.PI) / 2;
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * lat/lng -> pixel do mini-mapa expandido (coordenadas do viewport).
 * Usa o retangulo expandido real (x/y) + offsets relativos calibrados.
 * Coordenadas fora da area visivel do mapa sao limitadas a margem interna
 * (`clampado: true`).
 */
export function geoParaPixelMiniMapa(
  lat: number,
  lng: number,
  calibracao: SeletoresAuto["calibracao"],
  rectExpandido: RetanguloPx,
): { x: number; y: number; clampado: boolean } | null {
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180 ||
    !Number.isFinite(rectExpandido.x) ||
    !Number.isFinite(rectExpandido.y) ||
    !(rectExpandido.width > 0) ||
    !(rectExpandido.height > 0) ||
    !Number.isFinite(calibracao.larguraMundoPx) ||
    !(calibracao.larguraMundoPx > 0) ||
    !Number.isFinite(calibracao.x0Rel) ||
    !Number.isFinite(calibracao.y0Rel) ||
    !Number.isFinite(calibracao.margemCliquePx)
  ) {
    return null;
  }
  const xBruto = rectExpandido.x + calibracao.x0Rel + calibracao.larguraMundoPx * ((lng + 180) / 360);
  const yBruto = rectExpandido.y + calibracao.y0Rel + calibracao.larguraMundoPx * yMercator(lat);
  const margem = limitar(
    calibracao.margemCliquePx,
    0,
    Math.max(0, Math.min(rectExpandido.width, rectExpandido.height) / 2 - 0.5),
  );
  const x = limitar(xBruto, rectExpandido.x + margem, rectExpandido.x + rectExpandido.width - margem);
  const y = limitar(yBruto, rectExpandido.y + margem, rectExpandido.y + rectExpandido.height - margem);
  return { x, y, clampado: x !== xBruto || y !== yBruto };
}

/** Inversa do mapa estatico: pixel do mini-mapa expandido -> lat/lng. */
export function pixelParaGeoMiniMapa(
  x: number,
  y: number,
  calibracao: SeletoresAuto["calibracao"],
  rectExpandido: RetanguloPx,
): { lat: number; lng: number } | null {
  if (
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(rectExpandido.x) ||
    !Number.isFinite(rectExpandido.y) ||
    !Number.isFinite(calibracao.larguraMundoPx) ||
    !(calibracao.larguraMundoPx > 0) ||
    !Number.isFinite(calibracao.x0Rel) ||
    !Number.isFinite(calibracao.y0Rel)
  ) {
    return null;
  }
  const w = calibracao.larguraMundoPx;
  const xNorm = (x - rectExpandido.x - calibracao.x0Rel) / w;
  const yNorm = (y - rectExpandido.y - calibracao.y0Rel) / w;
  const lngBruto = xNorm * 360 - 180;
  const lng = ((((lngBruto + 180) % 360) + 360) % 360) - 180;
  const latBruto = (2 * Math.atan(Math.exp(Math.PI * (1 - 2 * yNorm))) - Math.PI / 2) * (180 / Math.PI);
  const lat = limitar(latBruto, -90, 90);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

/**
 * O Chromium entrega eventos de mouse com `clientX`/`clientY` inteiros:
 * coordenadas fracionarias enviadas pelo CDP sao truncadas para baixo antes
 * de chegar ao Google Maps. Arredondar o pixel alvo para o inteiro mais
 * proximo e o que minimiza o erro (ate 0,5 px) na posicao final do pino.
 */
export function pixelCliqueEfetivo(x: number, y: number): { x: number; y: number } {
  return { x: Math.round(x), y: Math.round(y) };
}

/**
 * Estado (zoom/centro) da calibracao estatica: o pixel central do retangulo
 * expandido mapeia para o centro geografico calibrado. E a base fixa da
 * projecao transformada; o mapa vivo pode iniciar deslocado (ex.: desafio
 * diario) e deve ser corrigido contra esta base, nao contra si mesmo.
 */
export function estadoMapaCalibracao(
  calibracao: SeletoresAuto["calibracao"],
  rectExpandido: RetanguloPx,
): EstadoMapa | null {
  const centro = pixelParaGeoMiniMapa(
    rectExpandido.x + rectExpandido.width / 2,
    rectExpandido.y + rectExpandido.height / 2,
    calibracao,
    rectExpandido,
  );
  if (centro === null) return null;
  return { zoom: 1, lat: centro.lat, lng: centro.lng };
}

export function estadoMapaValido(e: unknown): e is EstadoMapa {
  if (e === null || typeof e !== "object" || Array.isArray(e)) return false;
  const o = e as Record<string, unknown>;
  return (
    typeof o.zoom === "number" &&
    Number.isFinite(o.zoom) &&
    o.zoom >= 0 &&
    o.zoom <= 22 &&
    typeof o.lat === "number" &&
    Number.isFinite(o.lat) &&
    o.lat >= -90 &&
    o.lat <= 90 &&
    typeof o.lng === "number" &&
    Number.isFinite(o.lng) &&
    o.lng >= -180 &&
    o.lng <= 180
  );
}

/** Normaliza lat/lng para coordenadas normalizadas do mundo Mercator (0..1). */
function mundoNormalizado(lat: number, lng: number): { x: number; y: number } {
  return { x: (lng + 180) / 360, y: yMercator(lat) };
}

function calibrarRetangulo(
  calibracao: SeletoresAuto["calibracao"],
  rectExpandido: RetanguloPx,
): { ax: number; ay: number; baseScale: number; margem: number } | null {
  if (
    !Number.isFinite(rectExpandido.x) ||
    !Number.isFinite(rectExpandido.y) ||
    !(rectExpandido.width > 0) ||
    !(rectExpandido.height > 0) ||
    !Number.isFinite(calibracao.larguraMundoPx) ||
    !(calibracao.larguraMundoPx > 0) ||
    !Number.isFinite(calibracao.x0Rel) ||
    !Number.isFinite(calibracao.y0Rel) ||
    !Number.isFinite(calibracao.margemCliquePx)
  ) {
    return null;
  }
  const margem = limitar(
    calibracao.margemCliquePx,
    0,
    Math.max(0, Math.min(rectExpandido.width, rectExpandido.height) / 2 - 0.5),
  );
  return {
    ax: rectExpandido.x + calibracao.x0Rel,
    ay: rectExpandido.y + calibracao.y0Rel,
    baseScale: calibracao.larguraMundoPx,
    margem,
  };
}

/**
 * Projeta lat/lng -> pixel do mini-mapa considerando que o mapa foi
 * movido (centro/zoom atuais lidos do Google Maps) em relacao ao estado
 * calibrado (`base`, capturado antes dos gestos). Quando `estado` e igual a
 * `base`, coincide exatamente com `geoParaPixelMiniMapa`.
 */
export function geoParaPixelMiniMapaTransformado(
  lat: number,
  lng: number,
  calibracao: SeletoresAuto["calibracao"],
  rectExpandido: RetanguloPx,
  estado: EstadoMapa,
  base: EstadoMapa,
): { x: number; y: number; clampado: boolean } | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  if (!estadoMapaValido(estado) || !estadoMapaValido(base)) return null;
  const cfg = calibrarRetangulo(calibracao, rectExpandido);
  if (cfg === null) return null;
  const w = mundoNormalizado(lat, lng);
  const wBase = mundoNormalizado(base.lat, base.lng);
  const wCur = mundoNormalizado(estado.lat, estado.lng);
  const scale = cfg.baseScale * Math.pow(2, estado.zoom - base.zoom);
  if (!Number.isFinite(scale) || !(scale > 0)) return null;
  const xBruto = cfg.ax + scale * w.x + wBase.x * cfg.baseScale - wCur.x * scale;
  const yBruto = cfg.ay + scale * w.y + wBase.y * cfg.baseScale - wCur.y * scale;
  if (!Number.isFinite(xBruto) || !Number.isFinite(yBruto)) return null;
  const x = limitar(xBruto, rectExpandido.x + cfg.margem, rectExpandido.x + rectExpandido.width - cfg.margem);
  const y = limitar(yBruto, rectExpandido.y + cfg.margem, rectExpandido.y + rectExpandido.height - cfg.margem);
  return { x, y, clampado: x !== xBruto || y !== yBruto };
}

/** Inversa da projecao transformada: pixel do mini-mapa -> lat/lng. */
export function pixelParaGeoMiniMapaTransformado(
  x: number,
  y: number,
  calibracao: SeletoresAuto["calibracao"],
  rectExpandido: RetanguloPx,
  estado: EstadoMapa,
  base: EstadoMapa,
): { lat: number; lng: number } | null {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  if (!estadoMapaValido(estado) || !estadoMapaValido(base)) return null;
  const cfg = calibrarRetangulo(calibracao, rectExpandido);
  if (cfg === null) return null;
  const scale = cfg.baseScale * Math.pow(2, estado.zoom - base.zoom);
  if (!Number.isFinite(scale) || !(scale > 0)) return null;
  const wBase = mundoNormalizado(base.lat, base.lng);
  const wCur = mundoNormalizado(estado.lat, estado.lng);
  const wX = (x - cfg.ax - wBase.x * cfg.baseScale + wCur.x * scale) / scale;
  const wY = (y - cfg.ay - wBase.y * cfg.baseScale + wCur.y * scale) / scale;
  if (!Number.isFinite(wX) || !Number.isFinite(wY)) return null;
  const lngBruto = wX * 360 - 180;
  const lng = ((((lngBruto + 180) % 360) + 360) % 360) - 180;
  const latBruto = (2 * Math.atan(Math.exp(Math.PI * (1 - 2 * wY))) - Math.PI / 2) * (180 / Math.PI);
  const lat = limitar(latBruto, -90, 90);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

function montarExpressaoMapaMiniMapa(seletores: SeletoresAuto, corpo: string): string {
  const alvo = JSON.stringify(seletores.miniMapa.expandido);
  const tol = Math.max(4, seletores.miniMapa.toleranciaPx);
  return `(() => {
    const alvo = ${alvo};
    const tol = ${tol};
    const gm = [...document.querySelectorAll('div.gm-style')].find((el) => {
      try {
        const r = el.getBoundingClientRect();
        return Math.abs(r.width - alvo.width) <= tol && Math.abs(r.height - alvo.height) <= tol &&
          Math.abs(r.x - alvo.x) <= tol && Math.abs(r.y - alvo.y) <= tol;
      } catch { return false; }
    });
    if (!gm) return JSON.stringify({ ok: false, motivo: 'mini-mapa expandido ausente' });
    const isMapLike = (v) => {
      try { return !!v && typeof v === 'object' && typeof v.getProjection === 'function' && typeof v.getBounds === 'function' && typeof v.getCenter === 'function' && typeof v.getZoom === 'function'; }
      catch { return false; }
    };
    const scan = (obj, depth, seen) => {
      if (!obj || typeof obj !== 'object' || depth > 4 || seen.has(obj)) return null;
      seen.add(obj);
      if (isMapLike(obj)) return obj;
      for (const k of Object.keys(obj).slice(0, 30)) {
        if (/^_|^__react|^__sentry/.test(k)) continue;
        let v; try { v = obj[k]; } catch { continue; }
        if (v && typeof v === 'object') { const r = scan(v, depth + 1, seen); if (r) return r; }
      }
      return null;
    };
    let map = null, el = gm, hops = 0;
    while (el && hops < 8 && !map) {
      for (const key of Object.keys(el)) {
        if (!key.startsWith('__reactFiber')) continue;
        let f = el[key], steps = 0;
        while (f && steps < 30 && !map) {
          for (const slot of ['memoizedProps', 'memoizedState']) {
            map = scan(f[slot], 0, new Set());
            if (map) break;
          }
          f = f.return; steps++;
        }
        if (map) break;
      }
      el = el.parentElement; hops++;
    }
    if (!map) return JSON.stringify({ ok: false, motivo: 'instancia do mapa ausente' });
    ${corpo}
  })()`;
}

/**
 * Expressao (para o mundo principal do iframe) que localiza a instancia
 * Google Maps do mini-mapa expandido via React fiber e devolve zoom/centro.
 */
export function montarExpressaoEstadoMapaMiniMapa(seletores: SeletoresAuto): string {
  return montarExpressaoMapaMiniMapa(
    seletores,
    `try {
      const c = map.getCenter();
      return JSON.stringify({ ok: true, zoom: map.getZoom(), lat: c.lat(), lng: c.lng() });
    } catch (e) {
      return JSON.stringify({ ok: false, motivo: String((e && e.message) || e) });
    }`,
  );
}

/**
 * Expressao (mundo principal) que restaura zoom/centro exatos do mini-mapa
 * (baseline calibrado) via instancia Google Maps.
 */
export function montarExpressaoRestaurarMapaMiniMapa(seletores: SeletoresAuto, estado: EstadoMapa): string {
  const zoom = Number.isFinite(estado.zoom) ? estado.zoom : 1;
  const lat = Number.isFinite(estado.lat) ? estado.lat : 0;
  const lng = Number.isFinite(estado.lng) ? estado.lng : 0;
  return montarExpressaoMapaMiniMapa(
    seletores,
    `try {
      if (typeof map.setZoom === 'function') map.setZoom(${zoom});
      if (typeof map.setCenter === 'function') map.setCenter({ lat: ${lat}, lng: ${lng} });
      const c = map.getCenter();
      return JSON.stringify({ ok: true, zoom: map.getZoom(), lat: c.lat(), lng: c.lng() });
    } catch (e) {
      return JSON.stringify({ ok: false, motivo: String((e && e.message) || e) });
    }`,
  );
}

/** Valida o retorno de `montarExpressaoEstadoMapaMiniMapa`. */
export function interpretarEstadoMapa(valor: unknown): EstadoMapa | null {
  let bruto: unknown = valor;
  if (typeof valor === "string") {
    try {
      bruto = JSON.parse(valor);
    } catch {
      return null;
    }
  }
  const o = objeto(bruto);
  if (o === null || o.ok === false) return null;
  const candidato = { zoom: o.zoom, lat: o.lat, lng: o.lng };
  return estadoMapaValido(candidato) ? candidato : null;
}

/**
 * Classifica um pixel do mapa Google como agua (oceanos/lagos/rios usam o
 * azul ~#90b6f6; terra/estrada/rotulo ficam fora da faixa azul dominante).
 */
export function classificarPixelAgua(r: number, g: number, b: number): boolean {
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return false;
  return b >= 200 && b - r >= 40 && b - g >= 25 && g >= 120 && r <= 215;
}

export interface MascaraAguaMapa {
  width: number;
  height: number;
  rect: RetanguloPx;
  /** 1 = agua, 0 = terra (linha a linha, largura x altura). */
  agua: Uint8Array;
}

export function construirMascaraAgua(img: ImagemMapa, rect: RetanguloPx): MascaraAguaMapa | null {
  if (img === null || typeof img !== "object") return null;
  const { width, height, data } = img;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    width > 20_000 ||
    height > 20_000 ||
    !(data instanceof Uint8Array) ||
    data.length < width * height * 4 ||
    !Number.isFinite(rect.x) ||
    !Number.isFinite(rect.y) ||
    !(rect.width > 0) ||
    !(rect.height > 0)
  ) {
    return null;
  }
  const agua = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < agua.length; i++, p += 4) {
    agua[i] = classificarPixelAgua(data[p] ?? 0, data[p + 1] ?? 0, data[p + 2] ?? 0) ? 1 : 0;
  }
  // Remove ruido isolado (pixel azul solto no meio da terra, ex.: icone/placa):
  // agua sem nenhum vizinho de agua em 4-direcoes vira terra.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (agua[idx] !== 1) continue;
      const vizinhosAgua =
        (x > 0 ? (agua[idx - 1] ?? 0) : 0) +
        (x + 1 < width ? (agua[idx + 1] ?? 0) : 0) +
        (y > 0 ? (agua[idx - width] ?? 0) : 0) +
        (y + 1 < height ? (agua[idx + width] ?? 0) : 0);
      if (vizinhosAgua === 0) agua[idx] = 0;
    }
  }
  return { width, height, rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, agua };
}

function indiceImagemMapa(mascara: MascaraAguaMapa, x: number, y: number): { ix: number; iy: number } | null {
  const fx = ((x - mascara.rect.x) / mascara.rect.width) * mascara.width;
  const fy = ((y - mascara.rect.y) / mascara.rect.height) * mascara.height;
  if (!Number.isFinite(fx) || !Number.isFinite(fy)) return null;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  if (ix < 0 || iy < 0 || ix >= mascara.width || iy >= mascara.height) return null;
  return { ix, iy };
}

/** true/false para agua/terra; null quando o ponto cai fora do screenshot. */
export function pixelEhAgua(mascara: MascaraAguaMapa, x: number, y: number): boolean | null {
  const idx = indiceImagemMapa(mascara, x, y);
  if (idx === null) return null;
  return mascara.agua[idx.iy * mascara.width + idx.ix] === 1;
}

export interface LimiteMapaPx {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export interface ResultadoPontoTerra {
  x: number;
  y: number;
  /** true quando o ponto pedido originalmente era agua. */
  agua: boolean;
  /** true quando o ponto foi deslocado para terra firme. */
  ajustado: boolean;
}

/**
 * Se o ponto pedido cai em terra, devolve-o intacto. Se cai na agua, procura
 * o pixel de terra mais proximo dentro de `maxRaioPx` (respeitando `limite`),
 * preferindo celulas com vizinhanca tambem de terra. Sem terra no raio -> null.
 */
export function ajustarPontoParaTerra(
  mascara: MascaraAguaMapa,
  x: number,
  y: number,
  opcoes: { maxRaioPx: number; limite?: LimiteMapaPx },
): ResultadoPontoTerra | null {
  const idx = indiceImagemMapa(mascara, x, y);
  if (idx === null) return null;
  if (mascara.agua[idx.iy * mascara.width + idx.ix] !== 1) {
    return { x, y, agua: false, ajustado: false };
  }
  if (!Number.isFinite(opcoes.maxRaioPx) || opcoes.maxRaioPx <= 0) return null;
  const { width, height, rect, agua } = mascara;
  const rx = Math.max(1, Math.ceil((opcoes.maxRaioPx / rect.width) * width));
  const ry = Math.max(1, Math.ceil((opcoes.maxRaioPx / rect.height) * height));
  const limite = opcoes.limite;
  // Prefere terra firme (varios vizinhos de terra em 5x5) para nao cair em
  // rotulo/ilha falsa no meio do oceano; se nao houver, aceita qualquer terra.
  let melhorFirme: { x: number; y: number; score: number } | null = null;
  let melhorQualquer: { x: number; y: number; score: number } | null = null;
  for (let dy = -ry; dy <= ry; dy++) {
    const iy = idx.iy + dy;
    if (iy < 0 || iy >= height) continue;
    for (let dx = -rx; dx <= rx; dx++) {
      const ix = idx.ix + dx;
      if (ix < 0 || ix >= width) continue;
      if (agua[iy * width + ix] !== 0) continue;
      const cx = rect.x + ((ix + 0.5) / width) * rect.width;
      const cy = rect.y + ((iy + 0.5) / height) * rect.height;
      if (limite !== undefined) {
        if (cx < limite.xMin || cx > limite.xMax || cy < limite.yMin || cy > limite.yMax) continue;
      }
      const distancia = Math.hypot(cx - x, cy - y);
      if (distancia > opcoes.maxRaioPx + 1e-6) continue;
      let terraVizinhos = 0;
      for (let ny = Math.max(0, iy - 2); ny <= Math.min(height - 1, iy + 2); ny++) {
        for (let nx = Math.max(0, ix - 2); nx <= Math.min(width - 1, ix + 2); nx++) {
          if (nx === ix && ny === iy) continue;
          if (agua[ny * width + nx] === 0) terraVizinhos++;
        }
      }
      const score = distancia - terraVizinhos * 0.05;
      if (melhorQualquer === null || score < melhorQualquer.score) melhorQualquer = { x: cx, y: cy, score };
      if (terraVizinhos >= 16 && (melhorFirme === null || score < melhorFirme.score)) {
        melhorFirme = { x: cx, y: cy, score };
      }
    }
  }
  const melhor = melhorFirme ?? melhorQualquer;
  if (melhor === null) return null;
  return { x: melhor.x, y: melhor.y, agua: true, ajustado: true };
}

function agoraDe(deps: DependenciasAutoPin): number {
  try {
    const fn = deps.agora;
    if (typeof fn === "function") {
      const n = fn();
      if (typeof n === "number" && Number.isFinite(n)) return n;
    }
  } catch {
    /* usa relogio local */
  }
  return Date.now();
}

/**
 * Expressao executada no isolated world do iframe. Le o mini-mapa (ultimo
 * canvas visivel sob `div.gm-style` com geometria conhecida), o botao GUESS
 * (texto exato + classe primaria + disabled) e o estado do Core.
 */
export function montarExpressaoSondaMiniMapa(seletores: SeletoresAuto): string {
  const cfg = {
    rootSel: seletores.miniMapa.seletorGmStyle,
    canvasSel: seletores.miniMapa.seletorCanvas,
    clsExcl: seletores.miniMapa.classeExcluida,
    colW: seletores.miniMapa.colapsado.width,
    colH: seletores.miniMapa.colapsado.height,
    expW: seletores.miniMapa.expandido.width,
    expH: seletores.miniMapa.expandido.height,
    tol: seletores.miniMapa.toleranciaPx,
    guessSel: seletores.guess.seletor,
    guessTexto: seletores.guess.texto,
    guessClasse: seletores.guess.classe,
  };
  return `(() => {
    const cfg = ${JSON.stringify(cfg)};
    const vis = (e) => { try { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; } catch { return false; } };
    const rectOf = (r) => ({ x: r.x, y: r.y, width: r.width, height: r.height });
    const perto = (a, b) => Math.abs(a - b) <= cfg.tol;
    const vw = window.innerWidth || 0, vh = window.innerHeight || 0;
    const candidatos = [];
    for (const root of document.querySelectorAll(cfg.rootSel)) {
      if (!vis(root)) continue;
      for (const c of root.querySelectorAll(cfg.canvasSel)) {
        if (!vis(c)) continue;
        const cls = typeof c.className === 'string' ? c.className : '';
        if (cfg.clsExcl && cls.includes(cfg.clsExcl)) continue;
        const r = rectOf(c.getBoundingClientRect());
        if (r.width >= vw * 0.9 && r.height >= vh * 0.9) continue;
        candidatos.push(r);
      }
    }
    let mini = null;
    for (const r of candidatos) {
      if ((perto(r.width, cfg.colW) && perto(r.height, cfg.colH)) || (perto(r.width, cfg.expW) && perto(r.height, cfg.expH))) mini = r;
    }
    const txtOf = (e) => String((e.innerText || e.textContent || '')).replace(/\\s+/g, ' ').trim();
    let guessQtd = 0, guessHabilitado = false, guessRect = null;
    for (const e of document.querySelectorAll(cfg.guessSel)) {
      if (!vis(e)) continue;
      if (txtOf(e) !== cfg.guessTexto) continue;
      const cls = typeof e.className === 'string' ? e.className : '';
      if (cfg.guessClasse && !cls.includes(cfg.guessClasse)) continue;
      guessQtd++;
      const r = rectOf(e.getBoundingClientRect());
      if (e.disabled !== true && !guessHabilitado) { guessHabilitado = true; guessRect = r; }
    }
    let morto = false, autoPin = false;
    try {
      const core = window.__GG_CORE__;
      if (core && typeof core.estado === 'function') morto = core.estado().morto === true;
      if (core && typeof core.config === 'function') autoPin = core.config().auto.pin === true;
    } catch {}
    return {
      ok: true,
      mini,
      candidatosMini: candidatos.length,
      guess: { presente: guessQtd > 0, habilitado: guessHabilitado, rect: guessRect, qtd: guessQtd },
      autoPin,
      morto,
      viewport: { width: vw, height: vh },
      href: String(location.href).slice(0, 200),
      agoraMs: Date.now(),
    };
  })()`;
}

function sondagemFalha(motivo: string): SondagemMiniMapa {
  return {
    ok: false,
    motivo,
    mini: null,
    tipo: "desconhecido",
    candidatosMini: 0,
    guess: { presente: false, habilitado: false, rect: null, qtd: 0 },
    autoPin: false,
    morto: false,
    viewport: null,
    href: "",
    agoraMs: null,
  };
}

/** Le o DOM uma vez e normaliza o retorno da expressao. */
export async function sondarMiniMapaDom(
  seletores: SeletoresAuto,
  deps: DependenciasAutoPin,
): Promise<SondagemMiniMapa> {
  let r: ResultadoAvaliacaoAuto;
  try {
    r = await deps.avaliar(montarExpressaoSondaMiniMapa(seletores));
  } catch (erro) {
    return sondagemFalha(`sonda lancou: ${erro instanceof Error ? erro.message : String(erro)}`);
  }
  if (!r.ok) return sondagemFalha(r.motivo ?? "falha ao avaliar DOM");
  let valor: unknown = r.valor;
  if (typeof valor === "string") {
    try {
      valor = JSON.parse(valor);
    } catch {
      return sondagemFalha("sonda retornou texto invalido");
    }
  }
  const o = objeto(valor);
  if (o === null) return sondagemFalha("sonda retornou valor invalido");
  const mini = retanguloValido(o.mini);
  const tipo = classificarMiniMapa(mini, seletores);
  const g = objeto(o.guess) ?? {};
  const guessRect = retanguloValido(g.rect);
  const vp = objeto(o.viewport);
  const vw = vp ? numeroEntre(vp.width, 0, 100_000) : null;
  const vh = vp ? numeroEntre(vp.height, 0, 100_000) : null;
  const candidatosMini = typeof o.candidatosMini === "number" && Number.isFinite(o.candidatosMini)
    ? Math.max(0, Math.trunc(o.candidatosMini))
    : 0;
  return {
    ok: true,
    motivo: "",
    mini,
    tipo,
    candidatosMini,
    guess: {
      presente: g.presente === true,
      habilitado: g.habilitado === true && guessRect !== null,
      rect: guessRect,
      qtd: typeof g.qtd === "number" && Number.isFinite(g.qtd) ? Math.max(0, Math.trunc(g.qtd)) : 0,
    },
    autoPin: o.autoPin === true,
    morto: o.morto === true,
    viewport: vw !== null && vh !== null ? { width: vw, height: vh } : null,
    href: typeof o.href === "string" ? o.href : "",
    agoraMs: typeof o.agoraMs === "number" && Number.isFinite(o.agoraMs) ? o.agoraMs : null,
  };
}

/**
 * Garante o mini-mapa expandido: se ja estiver expandido nao clica; se
 * colapsado, clica no centro (expande + pino interino), espera a expansao e
 * o tempo de assentamento. Nunca clica com seletores invalidos.
 */
export async function expandirMiniMapaDom(
  seletoresBruto: unknown,
  deps: DependenciasAutoPin,
): Promise<ResultadoExpansaoMiniMapa> {
  const seletores = validarSeletoresAuto(seletoresBruto);
  if (seletores === null) {
    return { ok: false, motivo: "sem seletores", jaExpandido: false, expandiu: false, clique: null, rectExpandido: null, rectAntes: null, sondagens: 0 };
  }
  let sondagens = 0;
  const s0 = await sondarMiniMapaDom(seletores, deps);
  sondagens++;
  if (!s0.ok) {
    return { ok: false, motivo: s0.motivo, jaExpandido: false, expandiu: false, clique: null, rectExpandido: null, rectAntes: null, sondagens };
  }
  if (s0.morto) {
    return { ok: false, motivo: "core morto", jaExpandido: false, expandiu: false, clique: null, rectExpandido: null, rectAntes: s0.mini, sondagens };
  }
  if (s0.tipo === "expandido" && s0.mini !== null) {
    return { ok: true, motivo: "mini-mapa ja expandido", jaExpandido: true, expandiu: false, clique: null, rectExpandido: s0.mini, rectAntes: s0.mini, sondagens };
  }
  if (s0.tipo !== "colapsado" || s0.mini === null) {
    const motivo = s0.candidatosMini > 0 ? "geometria do mini-mapa desconhecida" : "mini-mapa ausente";
    return { ok: false, motivo, jaExpandido: false, expandiu: false, clique: null, rectExpandido: null, rectAntes: s0.mini, sondagens };
  }

  const rectAntes = s0.mini;
  const cx = rectAntes.x + rectAntes.width / 2;
  const cy = rectAntes.y + rectAntes.height / 2;
  let clique: CliqueRegistro;
  try {
    const r = await deps.clicar(cx, cy);
    if (!r.ok) {
      return { ok: false, motivo: `clique de expansao falhou: ${r.motivo ?? "erro"}`, jaExpandido: false, expandiu: false, clique: null, rectExpandido: null, rectAntes, sondagens };
    }
    clique = {
      x: cx,
      y: cy,
      epochMs: typeof r.epochMs === "number" && Number.isFinite(r.epochMs) ? r.epochMs : agoraDe(deps),
    };
    if (typeof r.releasedMs === "number" && Number.isFinite(r.releasedMs)) clique.releasedMs = r.releasedMs;
  } catch (erro) {
    return { ok: false, motivo: `clique de expansao lancou: ${erro instanceof Error ? erro.message : String(erro)}`, jaExpandido: false, expandiu: false, clique: null, rectExpandido: null, rectAntes, sondagens };
  }

  const limite = agoraDe(deps) + seletores.miniMapa.tempoEsperaExpandirMs;
  let ultimoMotivo = "timeout aguardando mini-mapa expandir";
  for (;;) {
    const s = await sondarMiniMapaDom(seletores, deps);
    sondagens++;
    if (!s.ok) {
      ultimoMotivo = s.motivo;
    } else if (s.morto) {
      ultimoMotivo = "core morto";
    } else if (s.tipo === "expandido" && s.mini !== null) {
      let final = s;
      if (seletores.miniMapa.tempoAssentarMs > 0) {
        try {
          await deps.dormir(seletores.miniMapa.tempoAssentarMs);
        } catch {
          /* dormir e so espera */
        }
        final = await sondarMiniMapaDom(seletores, deps);
        sondagens++;
      }
      if (!final.ok) {
        ultimoMotivo = final.motivo;
      } else if (final.morto) {
        ultimoMotivo = "core morto";
      } else if (final.tipo === "expandido" && final.mini !== null) {
        return { ok: true, motivo: "mini-mapa expandido", jaExpandido: false, expandiu: true, clique, rectExpandido: final.mini, rectAntes, sondagens };
      }
    }
    if (agoraDe(deps) >= limite) break;
    try {
      await deps.dormir(seletores.miniMapa.intervaloEsperaMs);
    } catch {
      /* segue */
    }
  }
  return { ok: false, motivo: ultimoMotivo, jaExpandido: false, expandiu: false, clique, rectExpandido: null, rectAntes, sondagens };
}

/** Espera o botao GUESS (texto exato + classe primaria) ficar habilitado. */
export async function esperarGuessHabilitadoDom(
  seletoresBruto: unknown,
  deps: DependenciasAutoPin,
): Promise<ResultadoGuessEspera> {
  const seletores = validarSeletoresAuto(seletoresBruto);
  if (seletores === null) return { ok: false, motivo: "sem seletores", rect: null, sondagens: 0 };
  const limite = agoraDe(deps) + seletores.guess.esperaHabilitarMs;
  let sondagens = 0;
  let ultimo = "GUESS nao encontrado";
  for (;;) {
    const s = await sondarMiniMapaDom(seletores, deps);
    sondagens++;
    if (!s.ok) {
      ultimo = s.motivo;
    } else if (s.morto) {
      return { ok: false, motivo: "core morto", rect: null, sondagens };
    } else if (s.guess.habilitado && s.guess.rect !== null) {
      return { ok: true, motivo: "GUESS habilitado", rect: s.guess.rect, sondagens };
    } else {
      ultimo = s.guess.presente ? "GUESS desabilitado" : "GUESS ausente";
    }
    if (agoraDe(deps) >= limite) break;
    try {
      await deps.dormir(seletores.guess.intervaloMs);
    } catch {
      /* segue */
    }
  }
  return { ok: false, motivo: `timeout aguardando GUESS: ${ultimo}`, rect: null, sondagens };
}

/**
 * Executa um AUTO-PIN: expande o mini-mapa se preciso, clica no pixel alvo
 * (lat/lng -> Mercator calibrado) e, somente com `submit === true`, clica em
 * GUESS habilitado. Devolve registro completo para log/evidencia.
 */
export async function executarAutoPinNoDom(
  pinoBruto: unknown,
  seletoresBruto: unknown,
  deps: DependenciasAutoPin,
): Promise<ResultadoAutoPinDom> {
  const seletores = validarSeletoresAuto(seletoresBruto);
  const pino = validarPinoAuto(pinoBruto);
  const base: ResultadoAutoPinDom = {
    executado: false,
    motivo: "",
    pino,
    alvo: pino ? { lat: pino.lat, lng: pino.lng } : null,
    cursor: null,
    pixel: null,
    rectExpandido: null,
    expansao: null,
    clique: null,
    intermediarios: [],
    gestosMapa: [],
    cliquesMapa: [],
    mascaraAgua: null,
    submitSolicitado: pino?.submit === true,
    guess: { clicado: false, motivo: "submit desligado", clique: null, rect: null },
    passos: [],
  };
  if (seletores === null) return { ...base, motivo: "sem seletores" };
  if (pino === null) return { ...base, motivo: "pino invalido" };

  const expansao = await expandirMiniMapaDom(seletores, deps);
  base.expansao = expansao;
  if (expansao.expandiu) base.passos.push("expandir");
  if (!expansao.ok || expansao.rectExpandido === null) {
    return { ...base, motivo: expansao.motivo };
  }
  const rect = expansao.rectExpandido;
  base.rectExpandido = rect;
  const calibracao = seletores.calibracao;
  const margemBase = calibracao.margemCliquePx;
  const limiteMapa: LimiteMapaPx = {
    xMin: rect.x + margemBase,
    xMax: rect.x + rect.width - margemBase,
    yMin: rect.y + margemBase,
    yMax: rect.y + rect.height - margemBase,
  };
  const orcamento = deps.orcamento ?? null;
  const prazoFinal =
    typeof deps.prazoMs === "number" && Number.isFinite(deps.prazoMs)
      ? deps.prazoMs
      : (orcamento?.prazoMs ?? null);
  const pausa = async (msBruto: number): Promise<void> => {
    let ms = Math.min(2500, Math.max(0, Math.round(Number.isFinite(msBruto) ? msBruto : 0)));
    if (orcamento !== null) ms = Math.min(ms, orcamento.pausaMaxMs);
    ms = limitarPausaPrazo(ms, prazoFinal, agoraDe(deps));
    if (ms <= 0) return;
    try {
      await deps.dormir(ms);
    } catch {
      /* pausa e so espera */
    }
  };
  const lerEstadoMapa = async (): Promise<EstadoMapa | null> => {
    if (deps.estadoMapa === undefined) return null;
    try {
      return await deps.estadoMapa();
    } catch {
      return null;
    }
  };
  const lerMascara = async (): Promise<MascaraAguaMapa | null> => {
    if (deps.capturarMapa === undefined) return null;
    try {
      const img = await deps.capturarMapa(rect);
      if (img === null) return null;
      return construirMascaraAgua(img, rect);
    } catch {
      return null;
    }
  };

  // Base fixa da calibracao estatica (zoom 1, centro calibrado). O mapa vivo
  // pode iniciar deslocado (ex.: desafio diario) ou ser movido por gestos;
  // projetamos sempre contra a base calibrada usando o estado vivo atual.
  const estadoCalibracao = estadoMapaCalibracao(calibracao, rect);
  const estadoInicial = await lerEstadoMapa();
  let estadoAtual: EstadoMapa | null = estadoInicial;
  const projetar = (lat: number, lng: number): { x: number; y: number; clampado: boolean } | null => {
    if (estadoCalibracao !== null && estadoAtual !== null) {
      return geoParaPixelMiniMapaTransformado(lat, lng, calibracao, rect, estadoAtual, estadoCalibracao);
    }
    return geoParaPixelMiniMapa(lat, lng, calibracao, rect);
  };
  const geoDePixel = (x: number, y: number): { lat: number; lng: number } | null => {
    if (estadoCalibracao !== null && estadoAtual !== null) {
      return pixelParaGeoMiniMapaTransformado(x, y, calibracao, rect, estadoAtual, estadoCalibracao);
    }
    return pixelParaGeoMiniMapa(x, y, calibracao, rect);
  };
  const releituraMapa = async (): Promise<EstadoMapa | null> => {
    const lido = await lerEstadoMapa();
    if (lido !== null) estadoAtual = lido;
    return lido;
  };
  const pixelBase = projetar(pino.lat, pino.lng);
  if (pixelBase === null) return { ...base, motivo: "projecao geografica invalida" };

  // Palpite humanizado: zoom in suave + arrasto curto no mini-mapa antes de
  // fixar o pino. So executa com estado vivo do mapa disponivel para reprojetar.
  // Em pressa/emergencia (orcamento) os gestos sao pulados; falha de leitura do
  // estado depois do gesto desfaz o gesto em vez de abortar sem clicar.
  const planoMapa = deps.palpite ?? null;
  const gestos = planoMapa?.gestos ?? null;
  let gestoMudouMapa = false;
  let zoomAplicado = false;
  let anchorZoom: { x: number; y: number } | null = null;
  const zoomDelta = typeof gestos?.zoomDelta === "number" && Number.isFinite(gestos.zoomDelta) ? gestos.zoomDelta : 0;
  const desfazerGestos = async (): Promise<boolean> => {
    let restaurou = false;
    if (deps.restaurarMapa !== undefined && estadoInicial !== null) {
      try {
        restaurou = await deps.restaurarMapa(estadoInicial);
      } catch {
        restaurou = false;
      }
    }
    if (!restaurou && zoomAplicado && anchorZoom !== null && zoomDelta !== 0 && deps.zoomMapa !== undefined) {
      try {
        const rz = await deps.zoomMapa(anchorZoom.x, anchorZoom.y, -zoomDelta);
        restaurou = rz.ok;
      } catch {
        restaurou = false;
      }
    }
    if (restaurou) {
      base.passos.push("gesto-desfeito");
      estadoAtual = estadoInicial;
      gestoMudouMapa = false;
      zoomAplicado = false;
    }
    return restaurou;
  };
  const gestosPermitidos =
    orcamento === null ||
    (orcamento.permiteGestos !== false &&
      (prazoFinal === null ||
        podeAcaoOpcional(prazoFinal, agoraDe(deps), 3200, RESERVA_EXECUTOR_FINAL_MS)));
  let gestoInviabilizado = false;
  if (gestos !== null && gestos !== undefined && estadoInicial !== null && gestosPermitidos) {
    if (zoomDelta !== 0 && deps.zoomMapa !== undefined) {
      const ax = limitar(pixelBase.x, rect.x + Math.min(96, rect.width * 0.2), rect.x + rect.width - Math.min(64, rect.width * 0.14));
      const ay = limitar(pixelBase.y, rect.y + Math.min(76, rect.height * 0.2), rect.y + rect.height - Math.min(82, rect.height * 0.22));
      anchorZoom = { x: ax, y: ay };
      let ok = false;
      let motivo: string | null = null;
      try {
        const rz = await deps.zoomMapa(ax, ay, zoomDelta);
        ok = rz.ok;
        motivo = rz.ok ? null : (rz.motivo ?? "erro");
      } catch (erro) {
        motivo = erro instanceof Error ? erro.message : String(erro);
      }
      base.gestosMapa.push({ tipo: "zoom", ok, motivo, deltaZoom: zoomDelta, zoomAntes: estadoInicial.zoom, zoomDepois: null });
      if (ok) {
        base.passos.push("mapa-zoom");
        gestoMudouMapa = true;
        zoomAplicado = true;
        await pausa(typeof gestos.pausaAposZoomMs === "number" ? gestos.pausaAposZoomMs : 650);
        const lido = await releituraMapa();
        if (lido === null && (await releituraMapa()) === null) {
          const desfez = await desfazerGestos();
          if (!desfez) return { ...base, motivo: "estado do mapa indisponivel apos zoom" };
          await pausa(300);
          gestoInviabilizado = true;
        } else {
          const gestoZoom = base.gestosMapa[base.gestosMapa.length - 1];
          if (gestoZoom !== undefined) gestoZoom.zoomDepois = estadoAtual?.zoom ?? null;
        }
      }
    }
    const arrasto = gestos.arrasto;
    if (
      !gestoInviabilizado &&
      estadoAtual !== null &&
      arrasto !== undefined &&
      arrasto !== null &&
      typeof arrasto.dx === "number" &&
      Number.isFinite(arrasto.dx) &&
      typeof arrasto.dy === "number" &&
      Number.isFinite(arrasto.dy) &&
      (arrasto.dx !== 0 || arrasto.dy !== 0) &&
      deps.arrastarMapa !== undefined
    ) {
      const gxMin = rect.x + Math.min(110, rect.width * 0.22);
      const gxMax = rect.x + rect.width - Math.min(110, rect.width * 0.22);
      const gyMin = rect.y + Math.min(84, rect.height * 0.22);
      const gyMax = rect.y + rect.height - Math.min(96, rect.height * 0.26);
      const dxMax = Math.max(0, (gxMax - gxMin) / 2);
      const dyMax = Math.max(0, (gyMax - gyMin) / 2);
      const dx = limitar(arrasto.dx, -dxMax, dxMax);
      const dy = limitar(arrasto.dy, -dyMax, dyMax);
      const cx = (gxMin + gxMax) / 2;
      const cy = (gyMin + gyMax) / 2;
      const inicio = { x: cx - dx / 2, y: cy - dy / 2 };
      const fim = { x: cx + dx / 2, y: cy + dy / 2 };
      let ok = false;
      let motivo: string | null = null;
      try {
        const ra = await deps.arrastarMapa(inicio, fim);
        ok = ra.ok;
        motivo = ra.ok ? null : (ra.motivo ?? "erro");
      } catch (erro) {
        motivo = erro instanceof Error ? erro.message : String(erro);
      }
      base.gestosMapa.push({ tipo: "arrasto", ok, motivo, dx: Math.round(fim.x - inicio.x), dy: Math.round(fim.y - inicio.y) });
      if (ok) {
        base.passos.push("mapa-arrasto");
        gestoMudouMapa = true;
        await pausa(typeof gestos.pausaAposArrastoMs === "number" ? gestos.pausaAposArrastoMs : 500);
        const lido = await releituraMapa();
        if (lido === null && (await releituraMapa()) === null) {
          const desfez = await desfazerGestos();
          if (!desfez) return { ...base, motivo: "estado do mapa indisponivel apos arrasto" };
          await pausa(300);
        }
      }
    }
    if (gestoMudouMapa) await releituraMapa();
  }

  let pixelProjetado = projetar(pino.lat, pino.lng);
  if (pixelProjetado === null) return { ...base, motivo: "projecao geografica invalida" };

  // Alvo fora da area visivel depois de zoom/arrasto (projecao clampada para
  // a borda): desfaz os gestos e reprojeta no estado base. Clicar na borda
  // significaria centenas/milhares de km de erro.
  if (pixelProjetado.clampado && gestoMudouMapa) {
    const desfez = await desfazerGestos();
    if (desfez) {
      await pausa(350);
      await releituraMapa();
      const reprojetado = projetar(pino.lat, pino.lng);
      if (reprojetado !== null) pixelProjetado = reprojetado;
    }
  }

  // Mascara terra/agua capturada no estado atual do mapa (depois dos gestos).
  let mascara: MascaraAguaMapa | null = await lerMascara();
  base.mascaraAgua = { disponivel: mascara !== null };
  if (mascara !== null) base.passos.push("mascara");

  interface PontoResolvido {
    x: number;
    y: number;
    agua: boolean | null;
    ajustado: boolean;
    semTerra: boolean;
  }
  const resolverPonto = (
    mx: number,
    my: number,
    raioPx: number,
    limite: LimiteMapaPx,
  ): PontoResolvido => {
    if (mascara === null) return { x: mx, y: my, agua: null, ajustado: false, semTerra: false };
    const agua = pixelEhAgua(mascara, mx, my);
    if (agua === null) return { x: mx, y: my, agua: null, ajustado: false, semTerra: false };
    if (!agua) return { x: mx, y: my, agua: false, ajustado: false, semTerra: false };
    const ajuste = ajustarPontoParaTerra(mascara, mx, my, { maxRaioPx: raioPx, limite });
    if (ajuste === null) return { x: mx, y: my, agua: true, ajustado: false, semTerra: true };
    return { x: ajuste.x, y: ajuste.y, agua: true, ajustado: true, semTerra: false };
  };
  const registrarClique = (
    tipo: CliqueMapaRegistro["tipo"],
    indice: number,
    resolvido: PontoResolvido,
    pedidoX: number,
    pedidoY: number,
    epochMs: number,
    releasedMs?: number,
  ): CliqueMapaRegistro => {
    const fx = (resolvido.x - rect.x) / rect.width;
    const fy = (resolvido.y - rect.y) / rect.height;
    return {
      tipo,
      indice,
      x: resolvido.x,
      y: resolvido.y,
      ...(resolvido.ajustado ? { pedidoX, pedidoY } : {}),
      fx: Number.isFinite(fx) ? fx : null,
      fy: Number.isFinite(fy) ? fy : null,
      geo: geoDePixel(resolvido.x, resolvido.y),
      agua: resolvido.agua,
      ajustado: resolvido.ajustado,
      epochMs,
      ...(typeof releasedMs === "number" && Number.isFinite(releasedMs) ? { releasedMs } : {}),
    };
  };

  // 0..2 cliques intermediarios proximos do alvo (hesitacao/exploracao) antes
  // do pino final; pontos na agua sao desviados para terra ou pulados.
  const segXMin = rect.x + Math.max(margemBase, 96);
  const segXMax = rect.x + rect.width - Math.max(margemBase, 18);
  const segYMin = rect.y + Math.max(margemBase, 64);
  const segYMax = rect.y + rect.height - Math.max(margemBase, 34);
  const limiteIntermediario: LimiteMapaPx = {
    xMin: Math.min(segXMin, segXMax),
    xMax: Math.max(segXMin, segXMax),
    yMin: Math.min(segYMin, segYMax),
    yMax: Math.max(segYMin, segYMax),
  };
  const intermediariosPermitidos = orcamento === null || orcamento.permiteIntermediarios !== false;
  if (
    intermediariosPermitidos &&
    planoMapa !== null &&
    Array.isArray(planoMapa.intermediarios) &&
    planoMapa.intermediarios.length > 0
  ) {
    for (let i = 0; i < Math.min(2, planoMapa.intermediarios.length); i++) {
      if (!podeAcaoOpcional(prazoFinal, agoraDe(deps), 1400, RESERVA_EXECUTOR_FINAL_MS)) {
        base.passos.push(`mapa-${i + 1}-pulado-tempo`);
        break;
      }
      const toque = planoMapa.intermediarios[i];
      if (toque === undefined || !Number.isFinite(toque.dx) || !Number.isFinite(toque.dy)) continue;
      const ix = limitar(pixelProjetado.x + toque.dx, limiteIntermediario.xMin, limiteIntermediario.xMax);
      const iy = limitar(pixelProjetado.y + toque.dy, limiteIntermediario.yMin, limiteIntermediario.yMax);
      const resolvido = resolverPonto(ix, iy, 110, limiteIntermediario);
      if (resolvido.semTerra) {
        base.passos.push(`mapa-${i + 1}-pulado`);
        continue;
      }
      try {
        // Intermediarios tambem sao cliques reais: arredondar mantem o
        // heatmap e o registro honestos quanto ao pixel que o Chromium entrega.
        const ponto = pixelCliqueEfetivo(resolvido.x, resolvido.y);
        const resolvidoEfetivo = { ...resolvido, x: ponto.x, y: ponto.y };
        const ri = await deps.clicar(ponto.x, ponto.y);
        if (!ri.ok) {
          return { ...base, motivo: `clique intermediario falhou: ${ri.motivo ?? "erro"}` };
        }
        const epochMs = typeof ri.epochMs === "number" && Number.isFinite(ri.epochMs) ? ri.epochMs : agoraDe(deps);
        base.intermediarios.push({
          x: ponto.x,
          y: ponto.y,
          epochMs,
          ...(typeof ri.releasedMs === "number" && Number.isFinite(ri.releasedMs) ? { releasedMs: ri.releasedMs } : {}),
        });
        base.cliquesMapa.push(
          registrarClique("intermediario", i + 1, resolvidoEfetivo, resolvido.x, resolvido.y, epochMs, ri.releasedMs),
        );
        base.passos.push(`mapa-${i + 1}`);
      } catch (erro) {
        return {
          ...base,
          motivo: `clique intermediario lancou: ${erro instanceof Error ? erro.message : String(erro)}`,
        };
      }
      const pausaMs = typeof toque.pausaMs === "number" && Number.isFinite(toque.pausaMs) ? toque.pausaMs : 0;
      await pausa(pausaMs);
    }
  }

  // Pino final: o pixel projetado do alvo e a melhor estimativa da posicao
  // real. Panoramas ficam em terra; ilhas pequenas e litorais aparecem como
  // "agua" no mapa-mundi (1 px ~ 78 km no zoom base), entao a mascara so
  // desvia cliques intermediarios (decorativos). Deslocar o alvo final para
  // "terra firme" ja custou rodadas ao vivo (Guam -> Nova Guine, 1854 km;
  // Creta -> Libia, 431 km): o alvo final nunca e ajustado pela mascara.
  // O evento de mouse chega ao mapa com coordenada inteira (Chromium trunca
  // a fracao); arredondar para o inteiro mais proximo reduz o erro maximo de
  // ~1 px para <= 0,5 px (ex.: 0,95 px no eixo Y viravam ~18 km no zoom 3).
  const pixelEfetivo = pixelCliqueEfetivo(pixelProjetado.x, pixelProjetado.y);
  const pixelFinal: PontoResolvido = {
    x: pixelEfetivo.x,
    y: pixelEfetivo.y,
    agua: mascara !== null ? pixelEhAgua(mascara, pixelEfetivo.x, pixelEfetivo.y) : null,
    ajustado: false,
    semTerra: false,
  };
  const clickX = pixelFinal.x;
  const clickY = pixelFinal.y;
  const cursor = geoDePixel(clickX, clickY);
  if (cursor === null) return { ...base, motivo: "conversao pixel->geo invalida" };
  base.pixel = { x: clickX, y: clickY, clampado: pixelProjetado.clampado || pixelFinal.ajustado };
  base.cursor = cursor;

  let clique: CliqueRegistro;
  try {
    const r = await deps.clicar(clickX, clickY);
    if (!r.ok) return { ...base, motivo: `clique no alvo falhou: ${r.motivo ?? "erro"}` };
    const epochMs = typeof r.epochMs === "number" && Number.isFinite(r.epochMs) ? r.epochMs : agoraDe(deps);
    clique = { x: clickX, y: clickY, epochMs };
    if (typeof r.releasedMs === "number" && Number.isFinite(r.releasedMs)) clique.releasedMs = r.releasedMs;
    base.cliquesMapa.push(registrarClique("alvo", 0, pixelFinal, pixelFinal.x, pixelFinal.y, epochMs, r.releasedMs));
  } catch (erro) {
    return { ...base, motivo: `clique no alvo lancou: ${erro instanceof Error ? erro.message : String(erro)}` };
  }
  base.clique = { ...clique };
  base.passos.push("alvo");

  if (pino.submit) {
    const espera = await esperarGuessHabilitadoDom(seletores, deps);
    base.guess.rect = espera.rect;
    if (!espera.ok || espera.rect === null) {
      base.guess.motivo = espera.motivo;
    } else {
      const gx = espera.rect.x + espera.rect.width / 2;
      const gy = espera.rect.y + espera.rect.height / 2;
      try {
        const gc = await deps.clicar(gx, gy);
        if (gc.ok) {
          const epochMs = typeof gc.epochMs === "number" && Number.isFinite(gc.epochMs) ? gc.epochMs : agoraDe(deps);
          base.guess = {
            clicado: true,
            motivo: "GUESS clicado",
            clique: {
              x: gx,
              y: gy,
              epochMs,
              ...(typeof gc.releasedMs === "number" && Number.isFinite(gc.releasedMs)
                ? { releasedMs: gc.releasedMs }
                : {}),
            },
            rect: espera.rect,
          };
          base.cliquesMapa.push({
            tipo: "guess",
            indice: 0,
            x: gx,
            y: gy,
            fx: null,
            fy: null,
            geo: null,
            agua: null,
            ajustado: false,
            epochMs,
            ...(typeof gc.releasedMs === "number" && Number.isFinite(gc.releasedMs)
              ? { releasedMs: gc.releasedMs }
              : {}),
          });
          base.passos.push("guess");
        } else {
          base.guess.motivo = `clique GUESS falhou: ${gc.motivo ?? "erro"}`;
        }
      } catch (erro) {
        base.guess.motivo = `clique GUESS lancou: ${erro instanceof Error ? erro.message : String(erro)}`;
      }
    }
  }

  return {
    ...base,
    executado: true,
    motivo: pino.submit
      ? base.guess.clicado
        ? "pino posicionado e GUESS clicado"
        : `pino posicionado; GUESS nao clicado (${base.guess.motivo})`
      : "pino posicionado (submit=false)",
  };
}
