/**
 * Núcleo puro do Core: tipos, configuração dos 58 controles,
 * AUTO, geo/haversine/Web Mercator, histórico e reducer do estado.
 *
 * Browser-safe e sem DOM: nada aqui importa `node:*`, toca `process`, `window`
 * ou `document`. O DOM vive em `ui.ts`; o bootstrap/API em `main.ts`.
 *
 * Fontes alinhadas ao contrato keyless do Resolver (`src/resolver/contract.ts`):
 * `keyless-rpc` (rota B sem API key, confiança 0.9) e `manual` (0.5).
 * `cache` existe só no dropdown do overlay como indicador de origem — o
 * menu.json legado lista a fonte metadata, `cache` e `manual`; aqui a fonte de rede
 * é sempre keyless, então o default é `keyless-rpc` (divergência documentada).
 */

import { type Idioma, normalizarIdioma, t } from "./i18n.js";
import { type ResultadoPistas, resumoPistas } from "./pistas.js";
import {
  janelaRangeHumano,
  RANGES_HUMANO,
  RANGES_HUMANO_SCORE,
  type RangeHumano,
} from "./humanizer.js";

export { RANGES_HUMANO, type RangeHumano };

export const VERSAO_CORE = "1.3.1";
export const CHAVE_CONFIG = "gg_core_cfg_v1";
/** Marca que a dica de primeira sessão do HUD já foi exibida. */
export const CHAVE_DICA = "gg_core_dica_v1";
/** Marca que o wizard de primeira execução (3 cartões) já foi concluído. */
export const CHAVE_ONBOARDING = "gg_core_onboarding_v1";
/** Duração da dica de primeira sessão no HUD (~10 s). */
export const DICA_MS = 10_000;

// ---------------------------------------------------------------------------
// Tipos de configuração
// ---------------------------------------------------------------------------

export type Fonte = "keyless-rpc" | "manual";
export type FonteUi = Fonte | "cache";
export const FONTES_UI = ["keyless-rpc", "manual", "cache"] as const;

export type EstiloMapa = "pin" | "circle" | "crosshair";
export const ESTILOS_MAPA = ["pin", "circle", "crosshair"] as const;

export type CasasDecimais = 4 | 5 | 6;

export interface ConfigLoc {
  on: boolean;
  source: FonteUi;
  cache: boolean;
  ttl: number;
  confirm: boolean;
  hud: boolean;
  decimals: CasasDecimais;
  country: boolean;
}

export interface ConfigMap {
  marker: boolean;
  line: boolean;
  dist: boolean;
  zoom: number;
  style: EstiloMapa;
}

export interface ConfigAuto {
  pin: boolean;
  submit: boolean;
  only_move: boolean;
  delay: number;
  jitter: number;
}

export interface ConfigDiag {
  frames: boolean;
}

export type PerfilHumano = "auto" | "move" | "nomove" | "nmpz";
export const PERFIS_HUMANO: readonly PerfilHumano[] = ["auto", "move", "nomove", "nmpz"];

export type ModoAutoplayCore = "solo" | "team" | "daily" | "competitive";
export const MODOS_AUTOPLAY_CORE: readonly ModoAutoplayCore[] = ["solo", "team", "daily", "competitive"];

export type ModoLegitCore = "vitorias" | "partidas";
export const MODOS_LEGIT_CORE: readonly ModoLegitCore[] = ["vitorias", "partidas"];

export interface ConfigHuman {
  on: boolean;
  perfil: PerfilHumano;
  offset: boolean;
  mouse: boolean;
  actions: boolean;
  max_daily: number;
  /** Range de score plausivel (S3): off/alto/medio/baixo/custom. */
  range: RangeHumano;
  range_min: number;
  range_max: number;
  /** Sessao realista: janela de horario UTC [inicio, fim) em horas. */
  janela_inicio: number;
  janela_fim: number;
  /** A partir de N partidas no dia as pausas crescem ate 1.5x (0 desliga). */
  fadiga_apos: number;
  max_derrotas: number;
  pausa_min: number;
  pausa_max: number;
  pausa_longa_min: number;
  pausa_longa_max: number;
  pausa_longa_apos: number;
}

export interface ConfigPlay {
  on: boolean;
  mode: ModoAutoplayCore;
  requeue: boolean;
  max_hour: number;
  cooldown_s: number;
  max_loss: number;
  /** Modo legit (so Quickplay solo): cede 1 partida por ciclo com palpites errados. */
  legit: boolean;
  legit_mode: ModoLegitCore;
  legit_cada: number;
}

export type ModoCustom = "espelhar" | "gg" | "aleatorio";
export const MODOS_CUSTOM: readonly ModoCustom[] = ["espelhar", "gg", "aleatorio"];

export interface ConfigCustom {
  on: boolean;
  mode: ModoCustom;
  chance: number;
  cooldown_s: number;
}

export interface ConfigCfg {
  hotkey: string;
  kill: string;
  stealth: boolean;
  streamer: boolean;
  /** Injecao profunda no host (hooks/WS/maps/Fetch/ws-send); default true. */
  injecao: boolean;
  /** Card do pais no HUD (tier/pistas do pais resolvido); default true. */
  card: boolean;
  /** Idioma do painel/HUD/diagnostico (`pt` canonico ou `en`). */
  lang?: Idioma;
}

export interface ConfigCore {
  loc: ConfigLoc;
  map: ConfigMap;
  auto: ConfigAuto;
  human: ConfigHuman;
  play: ConfigPlay;
  custom: ConfigCustom;
  diag: ConfigDiag;
  cfg: ConfigCfg;
}

export const CONFIG_PADRAO: ConfigCore = {
  loc: {
    on: true,
    source: "keyless-rpc",
    cache: true,
    ttl: 24,
    confirm: true,
    hud: true,
    decimals: 5,
    country: true,
  },
  map: {
    marker: true,
    line: true,
    dist: true,
    zoom: 3,
    style: "crosshair",
  },
  auto: {
    pin: false,
    submit: false,
    only_move: true,
    delay: 400,
    jitter: 120,
  },
  human: {
    on: false,
    perfil: "auto",
    offset: true,
    mouse: true,
    actions: true,
    max_daily: 30,
    range: "off",
    range_min: 3500,
    range_max: 4700,
    janela_inicio: 0,
    janela_fim: 24,
    fadiga_apos: 10,
    max_derrotas: 3,
    pausa_min: 15,
    pausa_max: 45,
    pausa_longa_min: 60,
    pausa_longa_max: 180,
    pausa_longa_apos: 5,
  },
  play: {
    on: false,
    mode: "solo",
    requeue: true,
    max_hour: 10,
    cooldown_s: 60,
    max_loss: 3,
    legit: false,
    legit_mode: "vitorias",
    legit_cada: 3,
  },
  custom: {
    on: false,
    mode: "espelhar",
    chance: 50,
    cooldown_s: 20,
  },
  diag: {
    frames: false,
  },
  cfg: {
    hotkey: "RSHIFT",
    kill: "F9",
    stealth: true,
    streamer: false,
    injecao: true,
    card: true,
    lang: "pt",
  },
};

export function clonarConfig(config: ConfigCore): ConfigCore {
  return {
    loc: { ...config.loc },
    map: { ...config.map },
    auto: { ...config.auto },
    human: { ...config.human },
    play: { ...config.play },
    custom: { ...config.custom },
    diag: { ...config.diag },
    cfg: { ...config.cfg },
  };
}

// ---------------------------------------------------------------------------
// Catálogo dos 60 controles (56 editáveis + 4 botões), 8 abas
// ---------------------------------------------------------------------------

export type TipoControle = "toggle" | "dropdown" | "slider" | "keybind" | "button";
export type AbaCore =
  | "locator"
  | "mapa"
  | "auto"
  | "human"
  | "play"
  | "custom"
  | "meta"
  | "diag"
  | "cfg";

export interface EspecificacaoControle {
  id: string;
  aba: AbaCore;
  tipo: TipoControle;
  rotulo: string;
  min?: number;
  max?: number;
  step?: number;
  opcoes?: readonly string[];
  unidade?: string;
  padrao?: unknown;
  hotkey?: string;
  nota?: string;
  /** Linha curta de apoio exibida abaixo do rótulo (ex.: "clica GUESS automaticamente"). */
  detalhe?: string;
}

export const CONTROLES: readonly EspecificacaoControle[] = [
  { id: "loc.on", aba: "locator", tipo: "toggle", rotulo: "Resolver pano", padrao: true, hotkey: "F3", nota: "panoId da rodada" },
  { id: "loc.source", aba: "locator", tipo: "dropdown", rotulo: "Fonte", opcoes: FONTES_UI, padrao: "keyless-rpc", nota: "keyless e a unica fonte de rede" },
  { id: "loc.cache", aba: "locator", tipo: "toggle", rotulo: "Cache por panoId", padrao: true },
  { id: "loc.ttl", aba: "locator", tipo: "slider", rotulo: "TTL", min: 1, max: 168, step: 1, unidade: "h", padrao: 24 },
  { id: "loc.confirm", aba: "locator", tipo: "toggle", rotulo: "Confirmar pano", padrao: true },
  { id: "loc.hud", aba: "locator", tipo: "toggle", rotulo: "HUD do pano", padrao: true, hotkey: "F4" },
  { id: "loc.decimals", aba: "locator", tipo: "dropdown", rotulo: "Casas decimais", opcoes: ["4", "5", "6"], padrao: 5 },
  { id: "loc.country", aba: "locator", tipo: "toggle", rotulo: "Pais", padrao: true },
  { id: "map.marker", aba: "mapa", tipo: "toggle", rotulo: "Marcador", padrao: true },
  { id: "map.line", aba: "mapa", tipo: "toggle", rotulo: "Linha do palpite", padrao: true },
  { id: "map.dist", aba: "mapa", tipo: "toggle", rotulo: "Distancia", padrao: true },
  { id: "map.zoom", aba: "mapa", tipo: "slider", rotulo: "Zoom", min: 1, max: 6, step: 1, padrao: 3 },
  { id: "map.style", aba: "mapa", tipo: "dropdown", rotulo: "Estilo", opcoes: ESTILOS_MAPA, padrao: "crosshair" },
  { id: "auto.pin", aba: "auto", tipo: "toggle", rotulo: "Marcar palpite", padrao: false },
  { id: "auto.submit", aba: "auto", tipo: "toggle", rotulo: "Enviar palpite", detalhe: "clica GUESS automaticamente", padrao: false },
  { id: "auto.only_move", aba: "auto", tipo: "toggle", rotulo: "So em movimento", padrao: true },
  { id: "auto.delay", aba: "auto", tipo: "slider", rotulo: "Atraso", min: 50, max: 3000, step: 50, unidade: "ms", padrao: 400 },
  { id: "auto.jitter", aba: "auto", tipo: "slider", rotulo: "Jitter", min: 0, max: 500, step: 10, unidade: "ms", padrao: 120 },
  { id: "human.on", aba: "human", tipo: "toggle", rotulo: "Humanizer", padrao: false, nota: "operacao: timing/offset/mouse humanos" },
  { id: "human.perfil", aba: "human", tipo: "dropdown", rotulo: "Perfil", opcoes: PERFIS_HUMANO, padrao: "auto" },
  { id: "human.offset", aba: "human", tipo: "toggle", rotulo: "Offset espacial", padrao: true },
  { id: "human.mouse", aba: "human", tipo: "toggle", rotulo: "Mouse Bezier", padrao: true },
  { id: "human.actions", aba: "human", tipo: "toggle", rotulo: "Pan/zoom/drag", padrao: true },
  { id: "human.max_daily", aba: "human", tipo: "slider", rotulo: "Max partidas/dia", min: 1, max: 200, step: 1, padrao: 30 },
  { id: "human.range", aba: "human", tipo: "dropdown", rotulo: "Range de score", opcoes: RANGES_HUMANO, padrao: "off", nota: "alvo de pontuacao plausivel por rodada" },
  { id: "human.range_min", aba: "human", tipo: "slider", rotulo: "Range min", min: 0, max: 5000, step: 50, padrao: 3500 },
  { id: "human.range_max", aba: "human", tipo: "slider", rotulo: "Range max", min: 0, max: 5000, step: 50, padrao: 4700 },
  { id: "human.janela_inicio", aba: "human", tipo: "slider", rotulo: "Janela inicio", min: 0, max: 24, step: 1, unidade: "h", padrao: 0 },
  { id: "human.janela_fim", aba: "human", tipo: "slider", rotulo: "Janela fim", min: 0, max: 24, step: 1, unidade: "h", padrao: 24 },
  { id: "human.fadiga_apos", aba: "human", tipo: "slider", rotulo: "Fadiga apos", min: 0, max: 100, step: 1, padrao: 10, nota: "pausas crescem ate 1.5x (0 desliga)" },
  { id: "human.max_derrotas", aba: "human", tipo: "slider", rotulo: "Parar apos derrotas", min: 1, max: 10, step: 1, padrao: 3 },
  { id: "human.pausa_min", aba: "human", tipo: "slider", rotulo: "Pausa min", min: 0, max: 600, step: 5, unidade: "s", padrao: 15 },
  { id: "human.pausa_max", aba: "human", tipo: "slider", rotulo: "Pausa max", min: 0, max: 600, step: 5, unidade: "s", padrao: 45 },
  { id: "human.pausa_longa_min", aba: "human", tipo: "slider", rotulo: "Pausa longa min", min: 0, max: 1800, step: 10, unidade: "s", padrao: 60 },
  { id: "human.pausa_longa_max", aba: "human", tipo: "slider", rotulo: "Pausa longa max", min: 0, max: 1800, step: 10, unidade: "s", padrao: 180 },
  { id: "human.pausa_longa_apos", aba: "human", tipo: "slider", rotulo: "Pausa longa apos", min: 1, max: 50, step: 1, padrao: 5, nota: "a cada N partidas" },
  { id: "play.on", aba: "play", tipo: "toggle", rotulo: "Autoplay Quickplay", padrao: false, nota: "F7 pausa/retoma a fila" },
  { id: "play.mode", aba: "play", tipo: "dropdown", rotulo: "Modo", opcoes: MODOS_AUTOPLAY_CORE, padrao: "solo" },
  { id: "play.requeue", aba: "play", tipo: "toggle", rotulo: "Requeue pos-partida", padrao: true },
  { id: "play.max_hour", aba: "play", tipo: "slider", rotulo: "Max partidas/hora", min: 1, max: 60, step: 1, padrao: 10 },
  { id: "play.cooldown_s", aba: "play", tipo: "slider", rotulo: "Cooldown", min: 0, max: 900, step: 10, unidade: "s", padrao: 60 },
  { id: "play.max_loss", aba: "play", tipo: "slider", rotulo: "Parar apos derrotas", min: 0, max: 10, step: 1, padrao: 3 },
  { id: "play.legit", aba: "play", tipo: "toggle", rotulo: "Modo legit", padrao: false, nota: "so Quickplay solo: cede 1 partida por ciclo" },
  { id: "play.legit_mode", aba: "play", tipo: "dropdown", rotulo: "Legit por", opcoes: MODOS_LEGIT_CORE, padrao: "vitorias" },
  { id: "play.legit_cada", aba: "play", tipo: "slider", rotulo: "Ceder a cada", min: 1, max: 20, step: 1, padrao: 3 },
  { id: "custom.on", aba: "custom", tipo: "toggle", rotulo: "Reagir no chat", padrao: false, nota: "emoji no chat da partida (CUSTOM)" },
  { id: "custom.mode", aba: "custom", tipo: "dropdown", rotulo: "Modo", opcoes: MODOS_CUSTOM, padrao: "espelhar" },
  { id: "custom.chance", aba: "custom", tipo: "slider", rotulo: "Chance", min: 0, max: 100, step: 5, unidade: "%", padrao: 50 },
  { id: "custom.cooldown_s", aba: "custom", tipo: "slider", rotulo: "Cooldown", min: 5, max: 120, step: 5, unidade: "s", padrao: 20 },
  { id: "diag.frames", aba: "diag", tipo: "toggle", rotulo: "Frames de rede", padrao: false },
  { id: "diag.export", aba: "diag", tipo: "button", rotulo: "Exportar log" },
  { id: "diag.sel", aba: "diag", tipo: "button", rotulo: "Inspecionar seletores" },
  { id: "diag.version", aba: "diag", tipo: "button", rotulo: "Versao do app" },
  { id: "cfg.hotkey", aba: "cfg", tipo: "keybind", rotulo: "Atalho do menu", padrao: "RSHIFT" },
  { id: "cfg.kill", aba: "cfg", tipo: "keybind", rotulo: "Atalho de kill switch", padrao: "F9" },
  { id: "cfg.stealth", aba: "cfg", tipo: "toggle", rotulo: "Suprimir excecao", padrao: true },
  { id: "cfg.streamer", aba: "cfg", tipo: "toggle", rotulo: "Modo streamer", padrao: false, nota: "limpa HUD/painel da tela" },
  { id: "cfg.injecao", aba: "cfg", tipo: "toggle", rotulo: "Injecao profunda", padrao: true, nota: "hooks/WS/maps/Fetch no jogo" },
  { id: "cfg.card", aba: "cfg", tipo: "toggle", rotulo: "Card do pais", padrao: true, nota: "HUD com tier e pistas do pais" },
  { id: "cfg.reset", aba: "cfg", tipo: "button", rotulo: "Resetar preferencias" },
];

export const IDS_CONTROLES: readonly string[] = CONTROLES.map((c) => c.id);
export const CONTROLES_EDITAVEIS: readonly EspecificacaoControle[] = CONTROLES.filter(
  (c) => c.tipo !== "button",
);
export const CONTROLES_BOTOES: readonly EspecificacaoControle[] = CONTROLES.filter(
  (c) => c.tipo === "button",
);

export const ABAS: readonly { id: AbaCore; label: string }[] = [
  { id: "locator", label: "LOCATOR" },
  { id: "mapa", label: "MAPA" },
  { id: "auto", label: "AUTO" },
  { id: "human", label: "HUMAN" },
  { id: "play", label: "PLAY" },
  { id: "custom", label: "CUSTOM" },
  { id: "meta", label: "META" },
  { id: "diag", label: "DIAG" },
  { id: "cfg", label: "CFG" },
];

/** Aba de estudo (tier list), fora dos blocos de automacao e sem controles. */
export const ABAS_ESTUDO: readonly AbaCore[] = ["meta"];

export const NOTAS_ABA: Record<AbaCore, string> = {
  locator: "fonte unica keyless (GetMetadata, sem API key); cache e indicador de origem",
  mapa: "projecao Web Mercator local; distancia haversine; sem tiles/rede",
  auto: "defaults desligados; only_move exige modo move; validacao no servidor",
  human: "perfis move/nomove/nmpz: offset 20-400 m + cauda rara, timing 1.5-6 s, mouse Bezier, pan/zoom/drag; Range de score e sessao realista (janela, fadiga, pausas, limite diario/derrotas)",
  play: "Quickplay solo/team + Daily Challenge: fila, ready-check, requeue com cooldown, teto por hora e parada por derrotas; recupera falha de fila, timeout e tela travada; modo legit cede 1 partida por ciclo (N vitorias ou N partidas); F7 pausa",
  custom: "emojis no chat da partida: espelhar o oponente, mandar GG ou aleatorio; nunca durante pressa/emergencia",
  meta: "dados locais de estudo (sem rede); tiers S/A/B/C sao referencia rapida, nao regra absoluta",
  diag: "4 versoes medidas; asar sha256; export JSONL do historico",
  cfg: "preferencias em localStorage gg_core_cfg_v1; RShift painel, F9 kill; streamer limpa HUD/painel; card do pais e injecao profunda opcionais",
};

// ---------------------------------------------------------------------------
// Validação e merge de configuração
// ---------------------------------------------------------------------------

const FONTES_SET: ReadonlySet<string> = new Set(FONTES_UI);
const ESTILOS_SET: ReadonlySet<string> = new Set(ESTILOS_MAPA);

const TECLA_VALIDA =
  /^(F([1-9]|1[0-2])|[A-Z0-9]|ARROW(UP|DOWN|LEFT|RIGHT)|SPACE|ESCAPE|TAB|ENTER|BACKSPACE|DELETE|HOME|END|PAGEUP|PAGEDOWN|INSERT|RSHIFT|LSHIFT)$/;

const ALIASES_TECLA: Record<string, string> = {
  ESC: "ESCAPE",
  DEL: "DELETE",
  INS: "INSERT",
  PGUP: "PAGEUP",
  PGDN: "PAGEDOWN",
  // Shift esquerdo/direito: `event.key` é só "Shift"; o lado vem de `event.code`.
  SHIFTRIGHT: "RSHIFT",
  RIGHTSHIFT: "RSHIFT",
  SHIFTLEFT: "LSHIFT",
  LEFTSHIFT: "LSHIFT",
};

function texto(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

function booleano(v: unknown): boolean | null {
  return typeof v === "boolean" ? v : null;
}

export function normalizarSlider(
  v: unknown,
  min: number,
  max: number,
  step: number,
): number | null {
  let n: number | null = null;
  if (typeof v === "number" && Number.isFinite(v)) n = v;
  else if (typeof v === "string" && v.trim() !== "") {
    const p = Number(v);
    if (Number.isFinite(p)) n = p;
  }
  if (n === null) return null;
  const limitado = Math.min(max, Math.max(min, n));
  const passos = Math.round((limitado - min) / step);
  const snapped = min + passos * step;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(6))));
}

export function normalizarFonte(v: unknown): FonteUi | null {
  const t = texto(v);
  return t !== null && FONTES_SET.has(t) ? (t as FonteUi) : null;
}

export function normalizarEstilo(v: unknown): EstiloMapa | null {
  const t = texto(v);
  return t !== null && ESTILOS_SET.has(t) ? (t as EstiloMapa) : null;
}

export function normalizarPerfilHumano(v: unknown): PerfilHumano | null {
  const t = texto(v);
  if (t === null) return null;
  return (PERFIS_HUMANO as readonly string[]).includes(t) ? (t as PerfilHumano) : null;
}

export function normalizarModoAutoplay(v: unknown): ModoAutoplayCore | null {
  const t = texto(v);
  if (t === null) return null;
  return (MODOS_AUTOPLAY_CORE as readonly string[]).includes(t) ? (t as ModoAutoplayCore) : null;
}

export function normalizarModoCustom(v: unknown): ModoCustom | null {
  const t = texto(v);
  if (t === null) return null;
  return (MODOS_CUSTOM as readonly string[]).includes(t) ? (t as ModoCustom) : null;
}

export function normalizarModoLegit(v: unknown): ModoLegitCore | null {
  const t = texto(v);
  if (t === null) return null;
  return (MODOS_LEGIT_CORE as readonly string[]).includes(t) ? (t as ModoLegitCore) : null;
}

export function normalizarRangeHumano(v: unknown): RangeHumano | null {
  const t = texto(v);
  if (t === null) return null;
  return (RANGES_HUMANO as readonly string[]).includes(t) ? (t as RangeHumano) : null;
}

export function normalizarDecimais(v: unknown): CasasDecimais | null {
  const n =
    typeof v === "number"
      ? v
      : typeof v === "string" && v.trim() !== ""
        ? Number(v)
        : Number.NaN;
  return n === 4 || n === 5 || n === 6 ? (n as CasasDecimais) : null;
}

export function normalizarTecla(v: unknown): string | null {
  if (typeof v !== "string") return null;
  if (v === " ") return "SPACE";
  const t = v.trim();
  if (t === "") return null;
  const k = t.toUpperCase();
  const alias = ALIASES_TECLA[k] ?? k;
  return alias.length <= 24 && TECLA_VALIDA.test(alias) ? alias : null;
}

export interface TeclaEventoLike {
  key?: unknown;
  code?: unknown;
}

/**
 * Traduz um evento de teclado para a tecla canônica da config. Para Shift puro
 * (`event.key === "Shift"`), usa `event.code` para distinguir RShift/LShift.
 */
export function teclaDoEvento(evento: TeclaEventoLike | null | undefined): string | null {
  if (!evento) return null;
  const key = typeof evento.key === "string" ? evento.key : "";
  const code = typeof evento.code === "string" ? evento.code : "";
  if (key === "Shift" || key === "ShiftRight" || key === "ShiftLeft") {
    if (code === "ShiftRight") return "RSHIFT";
    if (code === "ShiftLeft") return "LSHIFT";
  }
  return normalizarTecla(evento.key);
}

/** Rótulo curto para a UI (ex.: `RSHIFT` → `RShift`); demais teclas ficam como estão. */
export function rotuloTecla(tecla: string): string {
  const k = normalizarTecla(tecla);
  if (k === "RSHIFT") return "RShift";
  if (k === "LSHIFT") return "LShift";
  return k ?? tecla;
}

/**
 * `true` quando a tecla não pode ser gravada como keybind: inválida, reservada
 * pelo menu (F3 loc.on, F4 HUD) ou igual à outra keybind.
 */
export function teclaConflita(
  tecla: string,
  alvo: "cfg.hotkey" | "cfg.kill",
  cfg: { cfg: Pick<ConfigCfg, "hotkey" | "kill"> },
): boolean {
  const k = normalizarTecla(tecla);
  if (k === null) return true;
  if (k === "F3" || k === "F4") return true;
  return k === (alvo === "cfg.hotkey" ? cfg.cfg.kill : cfg.cfg.hotkey);
}

export function lerControle(config: ConfigCore, id: string): unknown {
  switch (id) {
    case "loc.on": return config.loc.on;
    case "loc.source": return config.loc.source;
    case "loc.cache": return config.loc.cache;
    case "loc.ttl": return config.loc.ttl;
    case "loc.confirm": return config.loc.confirm;
    case "loc.hud": return config.loc.hud;
    case "loc.decimals": return config.loc.decimals;
    case "loc.country": return config.loc.country;
    case "map.marker": return config.map.marker;
    case "map.line": return config.map.line;
    case "map.dist": return config.map.dist;
    case "map.zoom": return config.map.zoom;
    case "map.style": return config.map.style;
    case "auto.pin": return config.auto.pin;
    case "auto.submit": return config.auto.submit;
    case "auto.only_move": return config.auto.only_move;
    case "auto.delay": return config.auto.delay;
    case "auto.jitter": return config.auto.jitter;
    case "human.on": return config.human.on;
    case "human.perfil": return config.human.perfil;
    case "human.offset": return config.human.offset;
    case "human.mouse": return config.human.mouse;
    case "human.actions": return config.human.actions;
    case "human.max_daily": return config.human.max_daily;
    case "human.range": return config.human.range;
    case "human.range_min": return config.human.range_min;
    case "human.range_max": return config.human.range_max;
    case "human.janela_inicio": return config.human.janela_inicio;
    case "human.janela_fim": return config.human.janela_fim;
    case "human.fadiga_apos": return config.human.fadiga_apos;
    case "human.max_derrotas": return config.human.max_derrotas;
    case "human.pausa_min": return config.human.pausa_min;
    case "human.pausa_max": return config.human.pausa_max;
    case "human.pausa_longa_min": return config.human.pausa_longa_min;
    case "human.pausa_longa_max": return config.human.pausa_longa_max;
    case "human.pausa_longa_apos": return config.human.pausa_longa_apos;
    case "play.on": return config.play.on;
    case "play.mode": return config.play.mode;
    case "play.requeue": return config.play.requeue;
    case "play.max_hour": return config.play.max_hour;
    case "play.cooldown_s": return config.play.cooldown_s;
    case "play.max_loss": return config.play.max_loss;
    case "play.legit": return config.play.legit;
    case "play.legit_mode": return config.play.legit_mode;
    case "play.legit_cada": return config.play.legit_cada;
    case "custom.on": return config.custom.on;
    case "custom.mode": return config.custom.mode;
    case "custom.chance": return config.custom.chance;
    case "custom.cooldown_s": return config.custom.cooldown_s;
    case "diag.frames": return config.diag.frames;
    case "cfg.hotkey": return config.cfg.hotkey;
    case "cfg.kill": return config.cfg.kill;
    case "cfg.stealth": return config.cfg.stealth;
    case "cfg.streamer": return config.cfg.streamer;
    case "cfg.injecao": return config.cfg.injecao !== false;
    case "cfg.card": return config.cfg.card !== false;
    case "cfg.lang": return config.cfg.lang ?? "pt";
    default: return undefined;
  }
}

/** Depois de editar range_min/range_max: mantém preset nomeado se a janela bater, senão vira custom. */
function ajustarRangeAposSlider(cfg: ConfigCore): void {
  const r = cfg.human.range;
  if (r === "alto" || r === "medio" || r === "baixo") {
    const p = RANGES_HUMANO_SCORE[r];
    if (cfg.human.range_min === p.min && cfg.human.range_max === p.max) return;
  }
  cfg.human.range = "custom";
}

/** Aplica um único controle validado; devolve `true` se o valor foi aceito. */
function aplicarValor(cfg: ConfigCore, id: string, valor: unknown): boolean {
  switch (id) {
    case "loc.on": { const b = booleano(valor); if (b === null) return false; cfg.loc.on = b; return true; }
    case "loc.source": { const f = normalizarFonte(valor); if (f === null) return false; cfg.loc.source = f; return true; }
    case "loc.cache": { const b = booleano(valor); if (b === null) return false; cfg.loc.cache = b; return true; }
    case "loc.ttl": { const n = normalizarSlider(valor, 1, 168, 1); if (n === null) return false; cfg.loc.ttl = n; return true; }
    case "loc.confirm": { const b = booleano(valor); if (b === null) return false; cfg.loc.confirm = b; return true; }
    case "loc.hud": { const b = booleano(valor); if (b === null) return false; cfg.loc.hud = b; return true; }
    case "loc.decimals": { const d = normalizarDecimais(valor); if (d === null) return false; cfg.loc.decimals = d; return true; }
    case "loc.country": { const b = booleano(valor); if (b === null) return false; cfg.loc.country = b; return true; }
    case "map.marker": { const b = booleano(valor); if (b === null) return false; cfg.map.marker = b; return true; }
    case "map.line": { const b = booleano(valor); if (b === null) return false; cfg.map.line = b; return true; }
    case "map.dist": { const b = booleano(valor); if (b === null) return false; cfg.map.dist = b; return true; }
    case "map.zoom": { const n = normalizarSlider(valor, 1, 6, 1); if (n === null) return false; cfg.map.zoom = n; return true; }
    case "map.style": { const e = normalizarEstilo(valor); if (e === null) return false; cfg.map.style = e; return true; }
    case "auto.pin": { const b = booleano(valor); if (b === null) return false; cfg.auto.pin = b; return true; }
    case "auto.submit": { const b = booleano(valor); if (b === null) return false; cfg.auto.submit = b; return true; }
    case "auto.only_move": { const b = booleano(valor); if (b === null) return false; cfg.auto.only_move = b; return true; }
    case "auto.delay": { const n = normalizarSlider(valor, 50, 3000, 50); if (n === null) return false; cfg.auto.delay = n; return true; }
    case "auto.jitter": { const n = normalizarSlider(valor, 0, 500, 10); if (n === null) return false; cfg.auto.jitter = n; return true; }
    case "human.on": { const b = booleano(valor); if (b === null) return false; cfg.human.on = b; return true; }
    case "human.perfil": { const p = normalizarPerfilHumano(valor); if (p === null) return false; cfg.human.perfil = p; return true; }
    case "human.offset": { const b = booleano(valor); if (b === null) return false; cfg.human.offset = b; return true; }
    case "human.mouse": { const b = booleano(valor); if (b === null) return false; cfg.human.mouse = b; return true; }
    case "human.actions": { const b = booleano(valor); if (b === null) return false; cfg.human.actions = b; return true; }
    case "human.max_daily": { const n = normalizarSlider(valor, 1, 200, 1); if (n === null) return false; cfg.human.max_daily = n; return true; }
    case "human.range": {
      const r = normalizarRangeHumano(valor);
      if (r === null) return false;
      cfg.human.range = r;
      if (r === "alto" || r === "medio" || r === "baixo") {
        cfg.human.range_min = RANGES_HUMANO_SCORE[r].min;
        cfg.human.range_max = RANGES_HUMANO_SCORE[r].max;
      } else if (r === "custom") {
        const j = janelaRangeHumano("custom", cfg.human.range_min, cfg.human.range_max);
        if (j) {
          cfg.human.range_min = j.min;
          cfg.human.range_max = j.max;
        }
      }
      return true;
    }
    case "human.range_min": {
      const n = normalizarSlider(valor, 0, 5000, 50);
      if (n === null) return false;
      cfg.human.range_min = n;
      if (cfg.human.range_max < n) cfg.human.range_max = n;
      ajustarRangeAposSlider(cfg);
      return true;
    }
    case "human.range_max": {
      const n = normalizarSlider(valor, 0, 5000, 50);
      if (n === null) return false;
      cfg.human.range_max = n;
      if (cfg.human.range_min > n) cfg.human.range_min = n;
      ajustarRangeAposSlider(cfg);
      return true;
    }
    case "human.janela_inicio": { const n = normalizarSlider(valor, 0, 24, 1); if (n === null) return false; cfg.human.janela_inicio = n; return true; }
    case "human.janela_fim": { const n = normalizarSlider(valor, 0, 24, 1); if (n === null) return false; cfg.human.janela_fim = n; return true; }
    case "human.fadiga_apos": { const n = normalizarSlider(valor, 0, 100, 1); if (n === null) return false; cfg.human.fadiga_apos = n; return true; }
    case "human.max_derrotas": { const n = normalizarSlider(valor, 1, 10, 1); if (n === null) return false; cfg.human.max_derrotas = n; return true; }
    case "human.pausa_min": {
      const n = normalizarSlider(valor, 0, 600, 5);
      if (n === null) return false;
      cfg.human.pausa_min = n;
      if (cfg.human.pausa_max < n) cfg.human.pausa_max = n;
      return true;
    }
    case "human.pausa_max": {
      const n = normalizarSlider(valor, 0, 600, 5);
      if (n === null) return false;
      cfg.human.pausa_max = n;
      if (cfg.human.pausa_min > n) cfg.human.pausa_min = n;
      return true;
    }
    case "human.pausa_longa_min": {
      const n = normalizarSlider(valor, 0, 1800, 10);
      if (n === null) return false;
      cfg.human.pausa_longa_min = n;
      if (cfg.human.pausa_longa_max < n) cfg.human.pausa_longa_max = n;
      return true;
    }
    case "human.pausa_longa_max": {
      const n = normalizarSlider(valor, 0, 1800, 10);
      if (n === null) return false;
      cfg.human.pausa_longa_max = n;
      if (cfg.human.pausa_longa_min > n) cfg.human.pausa_longa_min = n;
      return true;
    }
    case "human.pausa_longa_apos": { const n = normalizarSlider(valor, 1, 50, 1); if (n === null) return false; cfg.human.pausa_longa_apos = n; return true; }
    case "play.on": { const b = booleano(valor); if (b === null) return false; cfg.play.on = b; return true; }
    case "play.mode": { const m = normalizarModoAutoplay(valor); if (m === null) return false; cfg.play.mode = m; return true; }
    case "play.requeue": { const b = booleano(valor); if (b === null) return false; cfg.play.requeue = b; return true; }
    case "play.max_hour": { const n = normalizarSlider(valor, 1, 60, 1); if (n === null) return false; cfg.play.max_hour = n; return true; }
    case "play.cooldown_s": { const n = normalizarSlider(valor, 0, 900, 10); if (n === null) return false; cfg.play.cooldown_s = n; return true; }
    case "play.max_loss": { const n = normalizarSlider(valor, 0, 10, 1); if (n === null) return false; cfg.play.max_loss = n; return true; }
    case "play.legit": { const b = booleano(valor); if (b === null) return false; cfg.play.legit = b; return true; }
    case "play.legit_mode": { const m = normalizarModoLegit(valor); if (m === null) return false; cfg.play.legit_mode = m; return true; }
    case "play.legit_cada": { const n = normalizarSlider(valor, 1, 20, 1); if (n === null) return false; cfg.play.legit_cada = n; return true; }
    case "custom.on": { const b = booleano(valor); if (b === null) return false; cfg.custom.on = b; return true; }
    case "custom.mode": { const m = normalizarModoCustom(valor); if (m === null) return false; cfg.custom.mode = m; return true; }
    case "custom.chance": { const n = normalizarSlider(valor, 0, 100, 5); if (n === null) return false; cfg.custom.chance = n; return true; }
    case "custom.cooldown_s": { const n = normalizarSlider(valor, 5, 120, 5); if (n === null) return false; cfg.custom.cooldown_s = n; return true; }
    case "diag.frames": { const b = booleano(valor); if (b === null) return false; cfg.diag.frames = b; return true; }
    case "cfg.hotkey": { const k = normalizarTecla(valor); if (k === null) return false; cfg.cfg.hotkey = k; return true; }
    case "cfg.kill": { const k = normalizarTecla(valor); if (k === null) return false; cfg.cfg.kill = k; return true; }
    case "cfg.stealth": { const b = booleano(valor); if (b === null) return false; cfg.cfg.stealth = b; return true; }
    case "cfg.streamer": { const b = booleano(valor); if (b === null) return false; cfg.cfg.streamer = b; return true; }
    case "cfg.injecao": { const b = booleano(valor); if (b === null) return false; cfg.cfg.injecao = b; return true; }
    case "cfg.card": { const b = booleano(valor); if (b === null) return false; cfg.cfg.card = b; return true; }
    case "cfg.lang": { const l = normalizarIdioma(valor); if (l === null) return false; cfg.cfg.lang = l; return true; }
    default: return false;
  }
}

/** Achata `{ loc: { ttl } }` e `{ "loc.ttl": v }` num mapa de ids de controle. */
function achatarPatch(patch: unknown, prefixo = "", saida: Record<string, unknown> = {}): Record<string, unknown> {
  if (patch === null || typeof patch !== "object" || Array.isArray(patch)) return saida;
  for (const [chave, valor] of Object.entries(patch as Record<string, unknown>)) {
    if (chave.includes(".")) {
      saida[prefixo + chave] = valor;
    } else if (valor !== null && typeof valor === "object" && !Array.isArray(valor)) {
      achatarPatch(valor, `${prefixo}${chave}.`, saida);
    } else if (prefixo !== "") {
      saida[prefixo + chave] = valor;
    }
  }
  return saida;
}

/** Merge parcial validado: chaves desconhecidas e valores inválidos são ignorados. */
export function aplicarPatch(base: ConfigCore, patch: unknown): ConfigCore {
  const novo = clonarConfig(base);
  const plano = achatarPatch(patch);
  const entradas = Object.entries(plano);
  for (const [id, valor] of entradas) {
    if (id === "human.range") continue;
    aplicarValor(novo, id, valor);
  }
  // `human.range` por último: preset nomeado/off sobrescreve range_min/range_max do mesmo patch.
  if (Object.prototype.hasOwnProperty.call(plano, "human.range")) {
    aplicarValor(novo, "human.range", plano["human.range"]);
  }
  // Keybinds são validados em par (permite trocar as duas keybinds no mesmo patch): tecla
  // reservada por F3/F4 ou igual à outra keybind volta ao valor anterior.
  if (teclaConflita(novo.cfg.hotkey, "cfg.hotkey", novo)) novo.cfg.hotkey = base.cfg.hotkey;
  if (teclaConflita(novo.cfg.kill, "cfg.kill", novo)) novo.cfg.kill = base.cfg.kill;
  return novo;
}

// ---------------------------------------------------------------------------
// Persistência com storage injetável (localStorage no browser, memória fallback)
// ---------------------------------------------------------------------------

export interface StorageLike {
  getItem(chave: string): string | null;
  setItem(chave: string, valor: string): void;
  removeItem?(chave: string): void;
}

export class MemoryStorageCore implements StorageLike {
  readonly #dados = new Map<string, string>();

  getItem(chave: string): string | null {
    return this.#dados.get(chave) ?? null;
  }

  setItem(chave: string, valor: string): void {
    this.#dados.set(chave, valor);
  }

  removeItem(chave: string): void {
    this.#dados.delete(chave);
  }

  get tamanho(): number {
    return this.#dados.size;
  }
}

export function carregarConfig(storage: StorageLike | null | undefined): ConfigCore {
  if (!storage) return clonarConfig(CONFIG_PADRAO);
  let bruto: string | null;
  try {
    bruto = storage.getItem(CHAVE_CONFIG);
  } catch {
    return clonarConfig(CONFIG_PADRAO);
  }
  if (bruto === null || bruto.trim() === "") return clonarConfig(CONFIG_PADRAO);
  try {
    const dados: unknown = JSON.parse(bruto);
    if (dados === null || typeof dados !== "object" || Array.isArray(dados)) {
      return clonarConfig(CONFIG_PADRAO);
    }
    return aplicarPatch(CONFIG_PADRAO, dados);
  } catch {
    return clonarConfig(CONFIG_PADRAO);
  }
}

export function salvarConfig(
  storage: StorageLike | null | undefined,
  config: ConfigCore,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CHAVE_CONFIG, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

export function resetarConfig(storage: StorageLike | null | undefined): ConfigCore {
  const config = clonarConfig(CONFIG_PADRAO);
  salvarConfig(storage, config);
  return config;
}

// ---------------------------------------------------------------------------
// AUTO (decisão pura + pedido)
// ---------------------------------------------------------------------------

export interface EstadoAuto {
  modo?: string | null;
  temCoordenada?: boolean;
  panoId?: string | null;
}

export interface DecisaoAuto {
  acao: "auto-pin" | "skip";
  motivo: string;
}

export interface PedidoAutoPin {
  lat: number;
  lng: number;
  submit: boolean;
  panoId: string | null;
}

/**
 * Só marca palpite com `auto.pin===true` E (`only_move===false` OU modo
 * conhecido === "move"). Modo ausente/desconhecido/≠move NUNCA vira auto-pin.
 */
export function decidirAutoPano(
  estado: EstadoAuto | null | undefined,
  config: ConfigCore,
): DecisaoAuto {
  if (config.auto.pin !== true) return { acao: "skip", motivo: "auto.pin desligado" };
  if (estado?.temCoordenada === false) return { acao: "skip", motivo: "sem coordenada" };
  if (config.auto.only_move === true) {
    const modo = typeof estado?.modo === "string" ? estado.modo.trim().toLowerCase() : "";
    if (modo === "") return { acao: "skip", motivo: "only_move: modo ausente" };
    if (modo !== "move") return { acao: "skip", motivo: `only_move: modo "${modo}"` };
  }
  return {
    acao: "auto-pin",
    motivo: config.auto.only_move === true ? "only_move: modo move" : "pin habilitado",
  };
}

/**
 * Revalidação no disparo do timer: a decisão é recalculada com o estado e a
 * config atuais, e o pano agendado precisa continuar sendo o pano atual.
 * `panoId` nulo no agendamento dispensa a checagem de pano.
 */
export function podeDispararAuto(
  estado: EstadoAuto | null | undefined,
  config: ConfigCore,
  panoId: string | null,
): DecisaoAuto {
  if (config.auto.pin !== true) return { acao: "skip", motivo: "auto.pin desligado no disparo" };
  if (panoId !== null && estado?.panoId !== panoId) {
    return { acao: "skip", motivo: "pano mudou antes do disparo" };
  }
  return decidirAutoPano(estado, config);
}

export function calcularAtrasoMs(
  config: ConfigCore,
  aleatorio: () => number = Math.random,
): number {
  const base = normalizarSlider(config.auto.delay, 50, 3000, 50) ?? 400;
  const jitter = normalizarSlider(config.auto.jitter, 0, 500, 10) ?? 0;
  let r = 0;
  try {
    r = aleatorio();
  } catch {
    r = 0;
  }
  const fator = Number.isFinite(r) ? Math.min(1, Math.max(0, r)) : 0;
  return Math.max(0, Math.round(base + jitter * fator));
}

export function montarPedidoAuto(
  lat: number,
  lng: number,
  panoId: string | null,
  config: ConfigCore,
): PedidoAutoPin {
  return { lat, lng, submit: config.auto.submit === true, panoId };
}

// ---------------------------------------------------------------------------
// Geo: haversine, Web Mercator local, formatação
// ---------------------------------------------------------------------------

export interface PontoGeo {
  lat: number;
  lng: number;
}

export const RAIO_TERRA_M = 6_371_008.8;
export const LAT_MAX_MERCATOR = 85.05112878;
/**
 * Pixels do mundo por zoom. O canvas local (340×170) cobre escala de cidade:
 * zoom 1 ≈ 52 km de largura, zoom 6 ≈ 1,6 km (256 px × 2^9 × 2^zoom).
 */
export const ESCALA_MUNDO_BASE_PX = 256 * 512;

export interface OpcoesProjecao {
  centroLat: number;
  centroLng: number;
  zoom: number;
  largura: number;
  altura: number;
}

function rad(graus: number): number {
  return (graus * Math.PI) / 180;
}

export function normalizarLng(lng: number): number {
  if (!Number.isFinite(lng)) return 0;
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}

export function escalaMundoPx(zoom: number): number {
  const z = Number.isFinite(zoom) ? Math.min(6, Math.max(1, zoom)) : 1;
  return ESCALA_MUNDO_BASE_PX * 2 ** z;
}

export function haversineM(a: PontoGeo, b: PontoGeo): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(normalizarLng(b.lng - a.lng));
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * RAIO_TERRA_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

function xMundo(lng: number, escala: number): number {
  return ((normalizarLng(lng) + 180) / 360) * escala;
}

function yMundo(lat: number, escala: number): number {
  const phi = rad(Math.min(LAT_MAX_MERCATOR, Math.max(-LAT_MAX_MERCATOR, lat)));
  return ((1 - Math.log(Math.tan(Math.PI / 4 + phi / 2)) / Math.PI) / 2) * escala;
}

export function projetarMercator(
  lat: number,
  lng: number,
  opcoes: OpcoesProjecao,
): { x: number; y: number } {
  const escala = escalaMundoPx(opcoes.zoom);
  const xc = xMundo(opcoes.centroLng, escala);
  const yc = yMundo(opcoes.centroLat, escala);
  let dx = xMundo(lng, escala) - xc;
  if (dx > escala / 2) dx -= escala;
  else if (dx < -escala / 2) dx += escala;
  return {
    x: opcoes.largura / 2 + dx,
    y: opcoes.altura / 2 + (yMundo(lat, escala) - yc),
  };
}

export function desprojetarMercator(
  x: number,
  y: number,
  opcoes: OpcoesProjecao,
): PontoGeo {
  const escala = escalaMundoPx(opcoes.zoom);
  const xc = xMundo(opcoes.centroLng, escala);
  const yc = yMundo(opcoes.centroLat, escala);
  let xm = xc + (x - opcoes.largura / 2);
  xm = ((xm % escala) + escala) % escala;
  const lng = normalizarLng((xm / escala) * 360 - 180);
  const ym = yc + (y - opcoes.altura / 2);
  const n = Math.PI * (1 - (2 * ym) / escala);
  const lat = (Math.atan(Math.sinh(n)) * 180) / Math.PI;
  return { lat, lng };
}

export function formatarCoord(
  lat: number,
  lng: number,
  decimals: CasasDecimais = 5,
): string {
  const d = normalizarDecimais(decimals) ?? 5;
  const fmt = (v: number): string => {
    if (!Number.isFinite(v)) return "—";
    const limite = 0.5 * 10 ** -d;
    const limpo = Math.abs(v) < limite ? 0 : v;
    return limpo.toFixed(d);
  };
  return `${fmt(lat)}, ${fmt(lng)}`;
}

export function formatarDistancia(m: number | null | undefined): string {
  if (typeof m !== "number" || !Number.isFinite(m) || m < 0) return "—";
  if (m < 999.5) return `${Math.round(m)} m`;
  const km = m / 1000;
  return km < 100 ? `${km.toFixed(2)} km` : `${km.toFixed(1)} km`;
}

export function truncarPanoId(
  panoId: string | null | undefined,
  inicio = 8,
  fim = 4,
): string {
  if (typeof panoId !== "string" || panoId.trim() === "") return "—";
  const p = panoId.trim();
  if (p.length <= inicio + fim + 1) return p;
  return `${p.slice(0, inicio)}…${p.slice(-fim)}`;
}

export function formatarLatencia(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "—";
  return `${Math.round(ms)} ms`;
}

export function rotuloFonte(fonte: string | null | undefined): string {
  switch (fonte) {
    case "keyless-rpc": return "keyless";
    case "manual": return "manual";
    case "cache": return "cache";
    default: return "—";
  }
}

export function confiancaDe(fonte: string | null | undefined): number {
  return fonte === "manual" ? 0.5 : 0.9;
}

// ---------------------------------------------------------------------------
// Histórico (ring de 50)
// ---------------------------------------------------------------------------

export const CAPACIDADE_HISTORICO = 50;

export interface EntradaHistorico {
  ts: string;
  panoId: string | null;
  rodada: number | null;
  lat: number | null;
  lng: number | null;
  fonte: string | null;
  confianca: number | null;
  latencia_ms: number | null;
  erro: string | null;
  palpite: PontoGeo | null;
  distancia_m: number | null;
  auto: string | null;
  motivo: string | null;
}

export function entradaHistorico(
  parcial: Partial<EntradaHistorico> = {},
  agora: Date = new Date(),
): EntradaHistorico {
  return {
    ts: parcial.ts ?? agora.toISOString(),
    panoId: parcial.panoId ?? null,
    rodada: parcial.rodada ?? null,
    lat: parcial.lat ?? null,
    lng: parcial.lng ?? null,
    fonte: parcial.fonte ?? null,
    confianca: parcial.confianca ?? null,
    latencia_ms: parcial.latencia_ms ?? null,
    erro: parcial.erro ?? null,
    palpite: parcial.palpite ? { lat: parcial.palpite.lat, lng: parcial.palpite.lng } : null,
    distancia_m: parcial.distancia_m ?? null,
    auto: parcial.auto ?? null,
    motivo: parcial.motivo ?? null,
  };
}

export class Historico {
  readonly #itens: EntradaHistorico[] = [];

  adicionar(entrada: EntradaHistorico): void {
    this.#itens.push(entrada);
    if (this.#itens.length > CAPACIDADE_HISTORICO) {
      this.#itens.splice(0, this.#itens.length - CAPACIDADE_HISTORICO);
    }
  }

  listar(): EntradaHistorico[] {
    return this.#itens.map((e) => ({
      ...e,
      palpite: e.palpite ? { lat: e.palpite.lat, lng: e.palpite.lng } : null,
    }));
  }

  get tamanho(): number {
    return this.#itens.length;
  }

  limpar(): void {
    this.#itens.length = 0;
  }

  exportarJsonl(): string {
    if (this.#itens.length === 0) return "";
    return `${this.#itens.map((e) => JSON.stringify(e)).join("\n")}\n`;
  }
}

// ---------------------------------------------------------------------------
// Estado + reducer puro + store
// ---------------------------------------------------------------------------

export type StatusResolucao = "aguardando" | "resolvendo" | "ok" | "erro";

export interface PanoAtual {
  panoId: string;
  rodada: number | null;
  total: number | null;
  modo: string | null;
  url: string | null;
  ts: string;
}

export interface RespostaAtual {
  ok: boolean;
  lat: number | null;
  lng: number | null;
  fonte: FonteUi | null;
  confianca: number | null;
  latencia_ms: number | null;
  erro: string | null;
  pais: string | null;
  /** Rótulo de local do Google Maps (ex.: "2QXQ+7R2 Rio de Janeiro, RJ"); opcional. */
  onde: string | null;
  cache: string | null;
  erro_vs_reveal_m: number | null;
  ts: string;
}

export interface PalpiteAtual extends PontoGeo {
  auto: boolean;
  ts: string;
}

export interface Contadores {
  eventos: number;
  panos: number;
  ok: number;
  erro: number;
  autoPins: number;
  errosInternos: number;
}

export interface UltimaAuto {
  acao: string;
  motivo: string;
  ts: string;
}

/** Resultado do OCR/heuristicas locais para o pano atual (S4). */
export interface PistasAtuais extends ResultadoPistas {
  fonte: "ocr" | "heuristica";
  /** Confianca media do OCR (0-100) quando veio do host; senao null. */
  confianca_ocr: number | null;
  duracao_ms: number | null;
  ts: string;
}

export interface IaCandidato {
  lat: number;
  lng: number;
  prob: number;
  pais: string | null;
}

/** Saida do modelo local opcional de pais (GeoCLIP ONNX) para o pano atual. */
export interface IaAtual {
  ok: boolean;
  candidatos: IaCandidato[];
  erro: string | null;
  duracao_ms: number | null;
  modelo: string;
  ts: string;
}

export interface EstadoCore {
  ativo: boolean;
  morto: boolean;
  status: StatusResolucao;
  pano: PanoAtual | null;
  resposta: RespostaAtual | null;
  palpite: PalpiteAtual | null;
  pistas: PistasAtuais | null;
  ia: IaAtual | null;
  contadores: Contadores;
  ultimaAuto: UltimaAuto | null;
  iniciadoEm: string;
}

export function criarEstado(agora: Date = new Date()): EstadoCore {
  return {
    ativo: true,
    morto: false,
    status: "aguardando",
    pano: null,
    resposta: null,
    palpite: null,
    pistas: null,
    ia: null,
    contadores: {
      eventos: 0,
      panos: 0,
      ok: 0,
      erro: 0,
      autoPins: 0,
      errosInternos: 0,
    },
    ultimaAuto: null,
    iniciadoEm: agora.toISOString(),
  };
}

export function clonarEstado(estado: EstadoCore): EstadoCore {
  return {
    ...estado,
    pano: estado.pano ? { ...estado.pano } : null,
    resposta: estado.resposta ? { ...estado.resposta } : null,
    palpite: estado.palpite ? { ...estado.palpite } : null,
    pistas: estado.pistas
      ? {
          ...estado.pistas,
          candidatos: estado.pistas.candidatos.map((c) => ({ ...c, motivos: [...c.motivos] })),
          idiomas: estado.pistas.idiomas.map((i) => ({ ...i })),
          tlds: [...estado.pistas.tlds],
          telefones: [...estado.pistas.telefones],
          placas: [...estado.pistas.placas],
          evidencias: estado.pistas.evidencias.map((e) => ({ ...e })),
        }
      : null,
    ia: estado.ia
      ? { ...estado.ia, candidatos: estado.ia.candidatos.map((c) => ({ ...c })) }
      : null,
    contadores: { ...estado.contadores },
    ultimaAuto: estado.ultimaAuto ? { ...estado.ultimaAuto } : null,
  };
}

function inteiroNaoNegativo(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  const n = Math.trunc(v);
  return n >= 0 ? n : null;
}

export function coordenadaValida(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function sanitizarPano(entrada: unknown, agora: Date = new Date()): PanoAtual | null {
  if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
  const e = entrada as Record<string, unknown>;
  const panoId = typeof e.panoId === "string" ? e.panoId.trim() : "";
  if (panoId === "" || panoId.length > 256) return null;
  return {
    panoId,
    rodada: inteiroNaoNegativo(e.rodada),
    total: inteiroNaoNegativo(e.total),
    modo: texto(e.modo),
    url: typeof e.url === "string" ? e.url.slice(0, 2048) : null,
    ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString(),
  };
}

const ERROS_CONHECIDOS: ReadonlySet<string> = new Set([
  "OVER_QUERY_LIMIT",
  "NOT_FOUND",
  "TIMEOUT",
  "BAD_PANOID",
  "UPSTREAM",
]);

function erroConhecido(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim().toUpperCase();
  return ERROS_CONHECIDOS.has(t) ? t : null;
}

export const ONDE_MAX_CHARS = 120;

/**
 * Normaliza o rótulo `onde` vindo do host (texto do Google Maps): remove
 * caracteres de controle/glifos de ícone (PUA), colapsa espaços e limita a
 * 120 caracteres. Vazio, não-string ou só ruído → `null`.
 */
export function sanitizarOnde(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const limpo = v
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, " ")
    .replace(/[\uE000-\uF8FF]/g, " ")
    .replace(/[\u{F0000}-\u{FFFFD}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (limpo === "") return null;
  return limpo.length > ONDE_MAX_CHARS ? limpo.slice(0, ONDE_MAX_CHARS).trimEnd() : limpo;
}

export function sanitizarResposta(
  entrada: unknown,
  agora: Date = new Date(),
): RespostaAtual {
  const e = (entrada !== null && typeof entrada === "object" && !Array.isArray(entrada)
    ? entrada
    : {}) as Record<string, unknown>;
  const okBruto = e.ok === true;
  const lat = typeof e.lat === "number" && Number.isFinite(e.lat) && e.lat >= -90 && e.lat <= 90 ? e.lat : null;
  const lng = typeof e.lng === "number" && Number.isFinite(e.lng) && e.lng >= -180 && e.lng <= 180 ? e.lng : null;
  const ok = okBruto && lat !== null && lng !== null;
  const fonte = normalizarFonte(e.fonte) ?? (ok ? "keyless-rpc" : null);
  const confBruta =
    typeof e.confianca === "number" && Number.isFinite(e.confianca)
      ? Math.min(1, Math.max(0, e.confianca))
      : null;
  const confianca = ok ? (confBruta ?? confiancaDe(fonte)) : null;
  const latencia =
    typeof e.latencia_ms === "number" && Number.isFinite(e.latencia_ms) && e.latencia_ms >= 0
      ? Math.round(e.latencia_ms)
      : null;
  const paisBruto = typeof e.pais === "string" ? e.pais.trim().toUpperCase() : "";
  const pais = /^[A-Z]{2}$/.test(paisBruto) ? paisBruto : null;
  const onde = sanitizarOnde(e.onde);
  const cache = e.cache === "hit" || e.cache === "miss" ? e.cache : null;
  const erroReveal =
    typeof e.erro_vs_reveal_m === "number" && Number.isFinite(e.erro_vs_reveal_m) && e.erro_vs_reveal_m >= 0
      ? e.erro_vs_reveal_m
      : null;
  return {
    ok,
    lat: ok ? lat : null,
    lng: ok ? lng : null,
    fonte,
    confianca,
    latencia_ms: latencia,
    erro: ok ? null : (erroConhecido(e.erro) ?? "UPSTREAM"),
    pais,
    onde,
    cache,
    erro_vs_reveal_m: erroReveal,
    ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString(),
  };
}

export function sanitizarPalpite(
  entrada: unknown,
  agora: Date = new Date(),
): PalpiteAtual | null {
  const e = (entrada !== null && typeof entrada === "object" && !Array.isArray(entrada)
    ? entrada
    : {}) as Record<string, unknown>;
  if (!coordenadaValida(e.lat, e.lng)) return null;
  return {
    lat: e.lat as number,
    lng: e.lng as number,
    auto: e.auto === true,
    ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString(),
  };
}

/** Sanitiza o resultado do modelo local (IA) vindo do host/API. */
export function sanitizarIa(entrada: unknown, agora: Date = new Date()): IaAtual | null {
  if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
  const e = entrada as Record<string, unknown>;
  const okBruto = e.ok === true;
  const candidatos: IaCandidato[] = [];
  if (okBruto && Array.isArray(e.candidatos)) {
    for (const bruto of e.candidatos) {
      if (candidatos.length >= 5) break;
      if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) continue;
      const c = bruto as Record<string, unknown>;
      // Reaproveita coordenadaValida (declarada abaixo; hoisted).
      if (!coordenadaValida(c.lat, c.lng)) continue;
      const prob = typeof c.prob === "number" && Number.isFinite(c.prob) ? Math.min(1, Math.max(0, c.prob)) : 0;
      if (!(prob > 0)) continue;
      const paisBruto = typeof c.pais === "string" ? c.pais.trim().toUpperCase() : "";
      const pais = /^[A-Z]{2}$/.test(paisBruto) ? paisBruto : null;
      candidatos.push({ lat: c.lat as number, lng: c.lng as number, prob, pais });
    }
    candidatos.sort((a, b) => b.prob - a.prob);
  }
  const ok = okBruto && candidatos.length > 0;
  const erroBruto = typeof e.erro === "string" ? e.erro.trim().slice(0, 120) : "";
  if (!ok && !okBruto && erroBruto === "") return null;
  if (!ok && okBruto) {
    // ok=true sem candidato valido vira erro explicito, nunca estado "ok" vazio.
    return {
      ok: false,
      candidatos: [],
      erro: "sem-candidatos",
      duracao_ms: duracaoMsValida(e.duracao_ms),
      modelo: typeof e.modelo === "string" && e.modelo.trim() !== "" ? e.modelo.trim().slice(0, 60) : "geoclip",
      ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString(),
    };
  }
  return {
    ok,
    candidatos: ok ? candidatos : [],
    erro: ok ? null : erroBruto || "ia-falhou",
    duracao_ms: duracaoMsValida(e.duracao_ms),
    modelo: typeof e.modelo === "string" && e.modelo.trim() !== "" ? e.modelo.trim().slice(0, 60) : "geoclip",
    ts: typeof e.ts === "string" && e.ts !== "" ? e.ts : agora.toISOString(),
  };
}

function duracaoMsValida(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : null;
}

export function reduzirPano(
  estado: EstadoCore,
  pano: PanoAtual,
  locOn: boolean,
): EstadoCore {
  const c = estado.contadores;
  return {
    ...estado,
    status: locOn ? "resolvendo" : "aguardando",
    pano,
    resposta: null,
    palpite: null,
    pistas: null,
    ia: null,
    ultimaAuto: null,
    contadores: { ...c, eventos: c.eventos + 1, panos: c.panos + 1 },
  };
}

/** Aplica pistas de OCR/heuristicas ao pano atual (puro; o chamador valida o pano). */
export function reduzirPistas(estado: EstadoCore, pistas: PistasAtuais): EstadoCore {
  return { ...estado, pistas };
}

/** Aplica o resultado do modelo local de pais ao pano atual. */
export function reduzirIa(estado: EstadoCore, ia: IaAtual): EstadoCore {
  return { ...estado, ia };
}

export function reduzirResposta(estado: EstadoCore, resposta: RespostaAtual): EstadoCore {
  const c = estado.contadores;
  // `onde` é um enriquecimento opcional do mesmo pano: se uma reentrega da
  // resposta (ex.: pano→resposta após meta tardia) vier sem o rótulo, preserva
  // o que já foi obtido para este pano.
  const efetiva: RespostaAtual =
    resposta.ok && resposta.onde === null && estado.resposta?.ok === true && estado.resposta.onde !== null
      ? { ...resposta, onde: estado.resposta.onde }
      : resposta;
  return {
    ...estado,
    status: efetiva.ok ? "ok" : "erro",
    resposta: efetiva,
    contadores: {
      ...c,
      eventos: c.eventos + 1,
      ok: c.ok + (efetiva.ok ? 1 : 0),
      erro: c.erro + (efetiva.ok ? 0 : 1),
    },
  };
}

/**
 * Aplica o rótulo `onde` (Google Maps) ao pano atual. Só vale quando há
 * resposta ok do mesmo pano; devolve `null` quando não se aplica ou não muda.
 * Puro: o chamador (Core) decide log/UI.
 */
export function reduzirOnde(estado: EstadoCore, panoId: string, textoBruto: unknown): EstadoCore | null {
  if (!estado.ativo || estado.morto) return null;
  const atual = estado.pano?.panoId ?? null;
  if (atual === null || typeof panoId !== "string" || panoId.trim() !== atual) return null;
  if (estado.resposta === null || !estado.resposta.ok) return null;
  const texto = sanitizarOnde(textoBruto);
  if (texto === null || estado.resposta.onde === texto) return null;
  return { ...estado, resposta: { ...estado.resposta, onde: texto } };
}

export type VereditoResposta = "aceitar" | "stale" | "duplicada" | "ignorada";

/**
 * Decide se uma resposta de resolução deve ser aplicada ao estado atual:
 * `stale` quando informa panoId diferente do pano atual; `duplicada` quando já
 * existe resposta ok para o pano atual; `ignorada` quando não há pano atual e
 * a resposta não informa panoId; `aceitar` caso contrário.
 */
export function respostaAceitavel(
  estado: Pick<EstadoCore, "pano" | "resposta">,
  resposta: { panoId?: unknown } | null | undefined,
): VereditoResposta {
  const bruto = resposta?.panoId;
  const informado =
    typeof bruto === "string" && bruto.trim() !== "" ? bruto.trim().slice(0, 256) : null;
  const atual = estado.pano?.panoId ?? null;
  if (informado !== null) {
    if (atual === null || informado !== atual) return "stale";
  } else if (atual === null) {
    return "ignorada";
  }
  if (estado.resposta?.ok === true) return "duplicada";
  return "aceitar";
}

export function reduzirPalpite(estado: EstadoCore, palpite: PalpiteAtual): EstadoCore {
  const c = estado.contadores;
  return {
    ...estado,
    palpite,
    contadores: { ...c, eventos: c.eventos + 1 },
  };
}

export function distanciaPalpiteM(estado: EstadoCore): number | null {
  const r = estado.resposta;
  const p = estado.palpite;
  if (!r || !r.ok || r.lat === null || r.lng === null || !p) return null;
  return haversineM({ lat: r.lat, lng: r.lng }, { lat: p.lat, lng: p.lng });
}

export function registrarAuto(
  estado: EstadoCore,
  acao: string,
  motivo: string,
  agora: Date = new Date(),
): EstadoCore {
  return { ...estado, ultimaAuto: { acao, motivo, ts: agora.toISOString() } };
}

export function registrarPin(estado: EstadoCore): EstadoCore {
  return {
    ...estado,
    contadores: { ...estado.contadores, autoPins: estado.contadores.autoPins + 1 },
  };
}

export function registrarFrame(estado: EstadoCore): EstadoCore {
  return {
    ...estado,
    contadores: { ...estado.contadores, eventos: estado.contadores.eventos + 1 },
  };
}

export function registrarErroInterno(estado: EstadoCore): EstadoCore {
  return {
    ...estado,
    contadores: { ...estado.contadores, errosInternos: estado.contadores.errosInternos + 1 },
  };
}

export function aplicarKill(estado: EstadoCore): EstadoCore {
  return { ...estado, ativo: false, morto: true };
}

export interface LinhasHud {
  linha1: string;
  linha2: string;
}

export function montarLinhasHud(estado: EstadoCore, config: ConfigCore): LinhasHud {
  const lang = config.cfg.lang ?? "pt";
  const pano = estado.pano;
  const r = estado.resposta;
  const pais = config.loc.country ? (r?.pais ?? "—") : "—";
  if (lang !== "pt") {
    const linha1 = t(lang, "hud.linha1", {
      pano: truncarPanoId(pano?.panoId ?? null),
      rodada: pano?.rodada ?? "—",
      total: pano?.total ?? "—",
      pais,
    });
    let linha2: string;
    if (config.loc.on !== true) linha2 = t(lang, "hud.off");
    else if (!pano) linha2 = t(lang, "hud.aguardando");
    else if (estado.status === "resolvendo") linha2 = t(lang, "hud.resolvendo", { pano: truncarPanoId(pano.panoId) });
    else if (estado.status === "erro" || (r !== null && !r.ok)) {
      linha2 = t(lang, "hud.erro", { erro: r?.erro ?? "UPSTREAM", latencia: formatarLatencia(r?.latencia_ms ?? null) });
    } else if (estado.status === "ok" && r?.ok && r.lat !== null && r.lng !== null) {
      const partes = [
        formatarCoord(r.lat, r.lng, config.loc.decimals),
        rotuloFonte(r.fonte),
        formatarLatencia(r.latencia_ms),
        t(lang, "hud.conf", { v: (r.confianca ?? confiancaDe(r.fonte)).toFixed(2) }),
      ];
      if (r.cache === "hit") partes.push(t(lang, "hud.cacheHit"));
      if (config.loc.country === true && typeof r.onde === "string" && r.onde !== "") {
        partes.push(t(lang, "hud.onde", { onde: r.onde }));
      }
      linha2 = partes.join(" · ");
    } else linha2 = t(lang, "hud.aguardando");
    linha2 += sufixoPistasHud(estado, lang);
    return { linha1, linha2 };
  }
  const linha1 = `PANO ${truncarPanoId(pano?.panoId ?? null)} · RODADA ${pano?.rodada ?? "—"}/${pano?.total ?? "—"} · PAIS ${pais}`;
  let linha2: string;
  if (config.loc.on !== true) {
    linha2 = "locator off · F3 liga · F4 HUD";
  } else if (!pano) {
    linha2 = "aguardando pano";
  } else if (estado.status === "resolvendo") {
    linha2 = `resolvendo ${truncarPanoId(pano.panoId)}…`;
  } else if (estado.status === "erro" || (r !== null && !r.ok)) {
    linha2 = `ERRO ${r?.erro ?? "UPSTREAM"} · ${formatarLatencia(r?.latencia_ms ?? null)}`;
  } else if (estado.status === "ok" && r?.ok && r.lat !== null && r.lng !== null) {
    const partes = [
      formatarCoord(r.lat, r.lng, config.loc.decimals),
      rotuloFonte(r.fonte),
      formatarLatencia(r.latencia_ms),
      `conf ${(r.confianca ?? confiancaDe(r.fonte)).toFixed(2)}`,
    ];
    if (r.cache === "hit") partes.push("cache hit");
    if (config.loc.country === true && typeof r.onde === "string" && r.onde !== "") {
      partes.push(`ONDE ${r.onde}`);
    }
    linha2 = partes.join(" · ");
  } else {
    linha2 = "aguardando pano";
  }
  linha2 += sufixoPistasHud(estado, lang);
  return { linha1, linha2 };
}

/** Sufixo compacto no HUD para pistas de OCR/IA; vazio quando nao ha dados. */
function sufixoPistasHud(estado: EstadoCore, lang: Idioma): string {
  const partes: string[] = [];
  const p = estado.pistas;
  if (p !== null && p.candidatos.length > 0) {
    partes.push(t(lang, "hud.pistasOcrBase", { v: resumoPistas(p) }));
  }
  const ia = estado.ia;
  if (ia !== null && ia.ok && ia.candidatos.length > 0) {
    const top = ia.candidatos[0];
    if (top) {
      partes.push(t(lang, "hud.pistasIa", { pct: Math.round(top.prob * 100) }));
    }
  }
  return partes.length > 0 ? ` · ${partes.join(" · ")}` : "";
}

export function resumoContadores(estado: EstadoCore, lang: Idioma = "pt"): string {
  const c = estado.contadores;
  if (lang !== "pt") {
    return t(lang, "hud.contadores", {
      eventos: c.eventos,
      panos: c.panos,
      ok: c.ok,
      erro: c.erro,
      autoPins: c.autoPins,
      errosInternos: c.errosInternos,
    });
  }
  return `eventos ${c.eventos} · panos ${c.panos} · ok ${c.ok} · erro ${c.erro} · auto-pins ${c.autoPins} · erros internos ${c.errosInternos}`;
}

// ---------------------------------------------------------------------------
// Onboarding, presets, blocos do painel, tooltips, cabeçalho e diagnóstico
// ---------------------------------------------------------------------------

export type PresetId = "legit" | "auto-pin" | "autoplay-solo" | "competitive";

export interface PresetCore {
  id: PresetId;
  rotulo: string;
  subtitulo: string;
  descricao: string;
  patch: Record<string, unknown>;
}

/**
 * Presets na cara do painel. Os patches espelham os perfis dos iniciadores:
 * `Legit` = perfil padrão / launcher padrão e -SomenteOverlay (overlay + HUD +
 * resolvedor + mini-mapa, sem automação), `Auto-pin` = -AutoPin (auto-pin +
 * GUESS + humanizer, sem autoplay), `Autoplay solo` = -Auto (6/h, 10 s).
 * Aliases antigos aceitos em aplicarPreset: `manual` → `legit`, `recomendado` → `auto-pin`.
 */
export const PRESETS: readonly PresetCore[] = [
  {
    id: "legit",
    rotulo: "Legit",
    subtitulo: "Jogo normal",
    descricao:
      "Perfil padrão: overlay, HUD e mini-mapa ligados; você marca e confirma o palpite. Sem auto-pin, humanizer, autoplay ou emojis.",
    patch: {
      auto: { pin: false, submit: false, only_move: true, delay: 400, jitter: 120 },
      human: {
        on: false, perfil: "auto", offset: true, mouse: true, actions: true, max_daily: 30,
        range: "off", range_min: 3500, range_max: 4700,
        janela_inicio: 0, janela_fim: 24, fadiga_apos: 10, max_derrotas: 3,
        pausa_min: 15, pausa_max: 45, pausa_longa_min: 60, pausa_longa_max: 180, pausa_longa_apos: 5,
      },
      play: { on: false, mode: "solo", requeue: true, max_hour: 10, cooldown_s: 60, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
      custom: { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 },
      diag: { frames: false },
    },
  },
  {
    id: "auto-pin",
    rotulo: "Auto-pin",
    subtitulo: "Marca + GUESS",
    descricao:
      "Overlay + auto-pin: o HUD resolve o pano, marca o palpite e clica GUESS para você (humanizer auto, sem autoplay nem emojis).",
    patch: {
      auto: { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 },
      human: {
        on: true, perfil: "auto", offset: true, mouse: true, actions: true, max_daily: 30,
        range: "off", range_min: 3500, range_max: 4700,
        janela_inicio: 0, janela_fim: 24, fadiga_apos: 10, max_derrotas: 3,
        pausa_min: 15, pausa_max: 45, pausa_longa_min: 60, pausa_longa_max: 180, pausa_longa_apos: 5,
      },
      play: { on: false, mode: "solo", requeue: true, max_hour: 10, cooldown_s: 60, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
      custom: { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 },
      diag: { frames: false },
    },
  },
  {
    id: "autoplay-solo",
    rotulo: "Autoplay solo",
    subtitulo: "Fila Quickplay",
    descricao:
      "Auto-pin + humanizer, fila Quickplay solo (6/h, cooldown 10 s, para após 3 derrotas) e emojis CUSTOM.",
    patch: {
      auto: { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 },
      human: {
        on: true, perfil: "auto", offset: true, mouse: true, actions: true, max_daily: 30,
        range: "off", range_min: 3500, range_max: 4700,
        janela_inicio: 0, janela_fim: 24, fadiga_apos: 10, max_derrotas: 3,
        pausa_min: 15, pausa_max: 45, pausa_longa_min: 60, pausa_longa_max: 180, pausa_longa_apos: 5,
      },
      play: { on: true, mode: "solo", requeue: true, max_hour: 6, cooldown_s: 10, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
      custom: { on: true, mode: "espelhar", chance: 50, cooldown_s: 20 },
      diag: { frames: false },
    },
  },
  {
    id: "competitive",
    rotulo: "Competitivo",
    subtitulo: "Ranqueado (opt-in)",
    descricao:
      "Competitive Solo/Team: auto-pin + humanizer, fila ranqueada com requeue (3/h, cooldown 60 s, para após 3 derrotas). Exige assinatura e confirmação.",
    patch: {
      auto: { pin: true, submit: true, only_move: true, delay: 400, jitter: 120 },
      human: {
        on: true, perfil: "auto", offset: true, mouse: true, actions: true, max_daily: 30,
        range: "off", range_min: 3500, range_max: 4700,
        janela_inicio: 0, janela_fim: 24, fadiga_apos: 10, max_derrotas: 3,
        pausa_min: 15, pausa_max: 45, pausa_longa_min: 60, pausa_longa_max: 180, pausa_longa_apos: 5,
      },
      play: { on: true, mode: "competitive", requeue: true, max_hour: 3, cooldown_s: 60, max_loss: 3, legit: false, legit_mode: "vitorias", legit_cada: 3 },
      custom: { on: false, mode: "espelhar", chance: 50, cooldown_s: 20 },
      diag: { frames: false },
    },
  },
];

const ALIASES_PRESET: Record<string, PresetId> = {
  manual: "legit",
  recomendado: "auto-pin",
};

function resolverIdPreset(id: string): PresetId | null {
  if (PRESETS.some((p) => p.id === id)) return id as PresetId;
  return ALIASES_PRESET[id] ?? null;
}

/**
 * Aplica um preset: parte de CONFIG_PADRAO, preserva keybinds/stealth/streamer
 * atuais (`cfg`) e sobrescreve os campos do modo escolhido. Aceita os ids
 * antigos (`manual`, `recomendado`); id desconhecido devolve clone.
 */
export function aplicarPreset(config: ConfigCore, id: string): ConfigCore {
  const preset = PRESETS.find((p) => p.id === resolverIdPreset(id));
  if (!preset) return clonarConfig(config);
  return aplicarPatch(CONFIG_PADRAO, {
    ...preset.patch,
    cfg: {
      hotkey: config.cfg.hotkey,
      kill: config.cfg.kill,
      stealth: config.cfg.stealth,
      streamer: config.cfg.streamer,
      injecao: config.cfg.injecao !== false,
      card: config.cfg.card !== false,
      lang: config.cfg.lang ?? "pt",
    },
  });
}

function presetCombina(config: ConfigCore, preset: PresetCore): boolean {
  for (const [secao, valores] of Object.entries(preset.patch)) {
    if (valores === null || typeof valores !== "object" || Array.isArray(valores)) continue;
    const atual = (config as unknown as Record<string, Record<string, unknown>>)[secao];
    if (atual === undefined || atual === null) return false;
    for (const [chave, esperado] of Object.entries(valores as Record<string, unknown>)) {
      if (atual[chave] !== esperado) return false;
    }
  }
  return true;
}

/** Qual preset descreve o modo atual; qualquer ajuste de automação/emojis fora do patch vira `null` (Personalizado). */
export function detectarPreset(config: ConfigCore): PresetId | null {
  for (const preset of PRESETS) {
    if (presetCombina(config, preset)) return preset.id;
  }
  return null;
}

export function rotuloPreset(id: PresetId | null): string {
  const preset = PRESETS.find((p) => p.id === id);
  return preset ? preset.rotulo : "Personalizado";
}

export type BlocoPainelId = "resolver" | "auto" | "humanizer" | "autoplay" | "custom";

export interface BlocoPainelCore {
  id: BlocoPainelId;
  rotulo: string;
  abas: readonly AbaCore[];
  descricao: string;
  /** Controles visíveis no modo básico; o restante fica atrás de "Avançado". */
  basicos: readonly string[];
}

export const BLOCOS_PAINEL: readonly BlocoPainelCore[] = [
  {
    id: "resolver",
    rotulo: "Resolver",
    abas: ["locator", "mapa"],
    descricao: "Resolve o pano pela rota keyless e mostra HUD e mini-mapa.",
    basicos: ["loc.on", "loc.hud", "map.marker", "map.line", "map.dist", "map.zoom", "map.style"],
  },
  {
    id: "auto",
    rotulo: "AUTO",
    abas: ["auto"],
    descricao: "Marca o palpite resolvido e, se ligado, clica GUESS.",
    basicos: ["auto.pin", "auto.submit"],
  },
  {
    id: "humanizer",
    rotulo: "Humanizer",
    abas: ["human"],
    descricao: "Timing, offset espacial, mouse e pan/zoom humanos.",
    basicos: ["human.on", "human.perfil"],
  },
  {
    id: "autoplay",
    rotulo: "Autoplay",
    abas: ["play"],
    descricao: "Fila Quickplay solo/team com requeue, cooldown e guardrails.",
    basicos: ["play.on", "play.mode"],
  },
  {
    id: "custom",
    rotulo: "CUSTOM",
    abas: ["custom"],
    descricao: "Emojis no chat da partida: espelhar o oponente, mandar GG ou aleatório.",
    basicos: ["custom.on", "custom.mode"],
  },
];

export const CONTROLES_BASICOS: readonly string[] = BLOCOS_PAINEL.flatMap((b) => [...b.basicos]);

/** Abas que só aparecem com "Avançado" ligado. */
export const ABAS_AVANCADAS: readonly AbaCore[] = ["diag", "cfg"];

export function controleEhBasico(id: string): boolean {
  return CONTROLES_BASICOS.includes(id);
}

/** Tooltip de cada um dos 60 controles (56 editáveis + 4 botões). */
export const TOOLTIPS_CONTROLES: Readonly<Record<string, string>> = {
  "loc.on": "Resolve automaticamente o panoId da rodada pela rota keyless (F3 liga/desliga).",
  "loc.source": "Fonte da resolução: keyless-rpc é a única fonte de rede (GetMetadata sem API key); manual e cache são indicadores locais.",
  "loc.cache": "Guarda a coordenada resolvida por panoId no cache local e reutiliza dentro do TTL.",
  "loc.ttl": "Tempo de validade do cache por panoId, em horas (1–168).",
  "loc.confirm": "Confirma o pano no HUD quando há coordenada resolvida.",
  "loc.hud": "Mostra ou esconde o HUD do pano no canto superior esquerdo (F4).",
  "loc.decimals": "Casas decimais exibidas nas coordenadas (4, 5 ou 6).",
  "loc.country": "Mostra o país e o rótulo ONDE (quando disponível) no HUD e no resumo.",
  "map.marker": "Desenha os marcadores de real e palpite no mini-mapa.",
  "map.line": "Liga real e palpite com uma linha tracejada no mini-mapa.",
  "map.dist": "Mostra a distância haversine entre palpite e local real no mini-mapa.",
  "map.zoom": "Zoom do mini-mapa (1 = continente, 6 = quarteirão).",
  "map.style": "Estilo do marcador: pin, circle ou crosshair.",
  "auto.pin": "Marca o palpite no mapa com a coordenada resolvida assim que a resposta chega.",
  "auto.submit": "Enviar palpite: clica GUESS automaticamente depois de marcar o palpite (desligado = só marca).",
  "auto.only_move": "Só age em rodadas do tipo Move; desligado permite agir em No Move e NMPZ.",
  "auto.delay": "Atraso base antes de marcar o palpite, em milissegundos (50–3000).",
  "auto.jitter": "Variação aleatória somada ao atraso, em milissegundos (0–500).",
  "human.on": "Ativa o Humanizer: timing, offset espacial, mouse Bézier e pan/zoom humanos.",
  "human.perfil": "Perfil do humanizer: auto escolhe pelo tipo de rodada; move/nomove/nmpz forçam o modo.",
  "human.offset": "Desloca o palpite em metros (nunca 0 m) conforme o perfil, com cauda rara.",
  "human.mouse": "Move o mouse em curva Bézier com overshoot e micro-pausas.",
  "human.actions": "Faz pan/zoom/drag no street view conforme o tipo de rodada.",
  "human.max_daily": "Limite de partidas por dia com o humanizer ligado (1–200).",
  "human.range": "Range de score plausível por rodada: off (offset por perfil), alto (4300–4800), medio (2800–4300), baixo (1000–2800) ou custom; o alvo de score vira distância no mapa.",
  "human.range_min": "Score mínimo do Range custom (0–5000, passo 50). Editar um slider ajusta o outro para manter min ≤ max e troca o Range para custom.",
  "human.range_max": "Score máximo do Range custom (0–5000, passo 50). Editar um slider ajusta o outro para manter min ≤ max e troca o Range para custom.",
  "human.janela_inicio": "Início da janela de horário permitida em horas UTC (0–24); com fim ≤ início a janela fica desligada (24 h).",
  "human.janela_fim": "Fim da janela de horário permitida em horas UTC (0–24); fora dela a sessão pausa.",
  "human.fadiga_apos": "Depois de N partidas no dia, as pausas entre partidas crescem até 1,5× (0 desliga).",
  "human.max_derrotas": "A sessão para após N derrotas seguidas (1–10).",
  "human.pausa_min": "Pausa mínima entre partidas, em segundos (0–600).",
  "human.pausa_max": "Pausa máxima entre partidas, em segundos (0–600).",
  "human.pausa_longa_min": "Pausa longa mínima a cada N partidas, em segundos (0–1800).",
  "human.pausa_longa_max": "Pausa longa máxima a cada N partidas, em segundos (0–1800).",
  "human.pausa_longa_apos": "A cada N partidas a sessão adiciona uma pausa longa (1–50).",
  "play.on": "Liga o Autoplay Quickplay no Core; o host precisa ser iniciado com --autoplay (-Auto) para a fila rodar.",
  "play.mode": "Modo da fila: solo (Quickplay solo), team (Team Duels 2v2), daily (Daily Challenge gratis, uma vez por dia) ou competitive (Duels ranqueados, opt-in, 3 duelos com PLAY NEXT DUEL).",
  "play.requeue": "Após a tela de resultado, espera o cooldown e clica em Play again.",
  "play.max_hour": "Teto de partidas concluídas na última hora; ao atingir, para com limite-hora.",
  "play.cooldown_s": "Espera em segundos após uma nova tela de resultado antes do requeue.",
  "play.max_loss": "Para após N derrotas seguidas (0 desliga).",
  "play.legit": "Modo legit (só Quickplay solo): cede 1 partida por ciclo com palpites errados (1500–4500 km do alvo), mantendo humanizer, mouse e GUESS normais. Sem efeito no modo team.",
  "play.legit_mode": "Como contar o ciclo do modo legit: por vitórias (cede após N vitórias) ou por partidas (cede a N-ésima partida).",
  "play.legit_cada": "Tamanho do ciclo do modo legit: N vitórias ou N partidas até ceder uma (1–20).",
  "custom.on": "Reage no chat da partida com emojis (aba CUSTOM); desligado por padrão, ligado pelo preset Autoplay solo e por -Auto.",
  "custom.mode": "Como escolher o emoji: espelhar (mesmo emoji do oponente), gg (sempre :gg:) ou aleatório entre os slots disponíveis.",
  "custom.chance": "Probabilidade de reagir a cada mensagem do oponente, em porcentagem (0–100).",
  "custom.cooldown_s": "Espera mínima entre reações no chat, em segundos (5–120).",
  "diag.frames": "Registra frames de rede recebidos no diagnóstico (uso técnico).",
  "diag.export": "Baixa o histórico em JSONL (ou copia para a área de transferência).",
  "diag.sel": "Lista botões, canvas e data-testid da página no diagnóstico.",
  "diag.version": "Mostra as 4 versões medidas do app e o sha256 do app.asar.",
  "cfg.hotkey": "Atalho que abre e fecha o painel (padrão RShift).",
  "cfg.kill": "Atalho do kill switch: remove o overlay e para o Core (padrão F9).",
  "cfg.stealth": "Não escreve logs do Core no console quando ligado.",
  "cfg.streamer": "Modo streamer: esconde HUD e painel e limpa a tela para transmissão (host usa --streamer).",
  "cfg.injecao": "Injeção profunda: hooks de main world (WS/fetch/XHR/maps), Fetch.enable e envio WS do host; desligada mantém overlay, auto-pin e resolução keyless sem hooks (host usa --no-injecao).",
  "cfg.card": "Card do país no HUD: mostra tier, continente, placas, direção, bollards e dica de ouro do país resolvido; oculto no modo streamer.",
  "cfg.reset": "Volta todas as preferências aos padrões e salva no localStorage.",
};

export function dicaControle(id: string): string {
  return TOOLTIPS_CONTROLES[id] ?? "";
}

/** Texto da dica de primeira sessão no HUD (reflete keybinds atuais). */
export function textoDicaHud(config: Pick<ConfigCore, "cfg"> | null | undefined): string {
  const hotkey = rotuloTecla(config?.cfg.hotkey ?? "RSHIFT");
  const kill = rotuloTecla(config?.cfg.kill ?? "F9");
  const lang = config?.cfg.lang ?? "pt";
  if (lang !== "pt") return t(lang, "hud.dica", { hotkey, kill });
  return `${hotkey} painel · F7 pausa · ${kill} desliga`;
}

/** `true` quando a dica de primeira sessão ainda não foi exibida neste navegador. */
export function dicaPendente(storage: StorageLike | null | undefined): boolean {
  if (!storage) return true;
  try {
    return storage.getItem(CHAVE_DICA) !== "1";
  } catch {
    return true;
  }
}

export function marcarDicaVista(storage: StorageLike | null | undefined): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CHAVE_DICA, "1");
    return true;
  } catch {
    return false;
  }
}

/** `true` quando o wizard de primeira execução ainda não foi concluído neste navegador. */
export function onboardingPendente(storage: StorageLike | null | undefined): boolean {
  if (!storage) return true;
  try {
    return storage.getItem(CHAVE_ONBOARDING) !== "1";
  } catch {
    return true;
  }
}

export function marcarOnboardingVisto(storage: StorageLike | null | undefined): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CHAVE_ONBOARDING, "1");
    return true;
  } catch {
    return false;
  }
}

export interface ResumoAutoplayCore {
  fase: string;
  pausado: boolean;
  motivoParada: string | null;
  partidas: number;
  vitorias: number;
  derrotas: number;
  empates: number;
  sequenciaDerrotas: number;
  partidasUltimaHora: number;
  cliques: number;
  legitVitoriasCiclo: number;
  legitPartidasCiclo: number;
  legitCedidas: number;
  legitCedendo: boolean;
}

function inteiroOuZero(v: unknown): number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.min(1_000_000, Math.trunc(v)) : 0;
}

/** Valida o resumo do autoplay vindo do host (`resumoAutoplay`). */
export function sanitizarResumoAutoplay(entrada: unknown): ResumoAutoplayCore | null {
  if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
  const e = entrada as Record<string, unknown>;
  const faseBruta = typeof e.fase === "string" ? e.fase.trim() : "";
  if (faseBruta === "" || faseBruta.length > 40) return null;
  const motivoBruto = typeof e.motivoParada === "string" ? e.motivoParada.trim() : "";
  return {
    fase: faseBruta,
    pausado: e.pausado === true,
    motivoParada: motivoBruto === "" ? null : motivoBruto.slice(0, 80),
    partidas: inteiroOuZero(e.partidas),
    vitorias: inteiroOuZero(e.vitorias),
    derrotas: inteiroOuZero(e.derrotas),
    empates: inteiroOuZero(e.empates),
    sequenciaDerrotas: inteiroOuZero(e.sequenciaDerrotas),
    partidasUltimaHora: inteiroOuZero(e.partidasUltimaHora),
    cliques: inteiroOuZero(e.cliques),
    legitVitoriasCiclo: inteiroOuZero(e.legitVitoriasCiclo),
    legitPartidasCiclo: inteiroOuZero(e.legitPartidasCiclo),
    legitCedidas: inteiroOuZero(e.legitCedidas),
    legitCedendo: e.legitCedendo === true,
  };
}

export interface EventoHudCore {
  texto: string;
  tom: "info" | "ok" | "erro";
}

/**
 * Valida um evento HUD transitório vindo do host (Fase 4): texto curto, sem
 * caracteres de controle e com tom restrito. Devolve `null` para lixo.
 */
export function sanitizarEventoHud(entrada: unknown): EventoHudCore | null {
  if (entrada === null || typeof entrada !== "object" || Array.isArray(entrada)) return null;
  const e = entrada as Record<string, unknown>;
  if (typeof e.texto !== "string") return null;
  const limpo = e.texto
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  if (limpo === "") return null;
  const tom: EventoHudCore["tom"] = e.tom === "ok" || e.tom === "erro" ? e.tom : "info";
  return { texto: limpo, tom };
}

export type VarianteStatus = "neutro" | "ok" | "pausa" | "erro" | "parado";

export interface EstadoCabecalho {
  texto: string;
  pausado: boolean;
  parado: boolean;
  variante: VarianteStatus;
}

/**
 * Estado real exibido no cabeçalho do painel. Precedência: kill switch →
 * autoplay parado (abortado/parado com motivo) → pausa (F7) → estado do pano.
 */
export function estadoCabecalho(
  estado: EstadoCore,
  config: ConfigCore,
  extras: { resumoAutoplay?: ResumoAutoplayCore | null; pausadoAutoplay?: boolean } = {},
  lang?: Idioma,
): EstadoCabecalho {
  const idioma = lang ?? config.cfg.lang ?? "pt";
  const resumo = extras.resumoAutoplay ?? null;
  const pausado = extras.pausadoAutoplay === true || resumo?.pausado === true;
  if (estado.morto) {
    return {
      texto: idioma === "pt" ? "Parado: kill switch" : t(idioma, "status.paradoKill"),
      pausado,
      parado: true,
      variante: "parado",
    };
  }
  if (
    resumo !== null &&
    resumo.motivoParada !== null &&
    (resumo.fase === "abortado" || resumo.fase === "parado")
  ) {
    return {
      texto: idioma === "pt" ? `Parado: ${resumo.motivoParada}` : t(idioma, "status.parado", { motivo: resumo.motivoParada }),
      pausado,
      parado: true,
      variante: "parado",
    };
  }
  if (pausado) {
    return {
      texto: idioma === "pt" ? "Pausado (F7)" : t(idioma, "status.pausado"),
      pausado: true,
      parado: false,
      variante: "pausa",
    };
  }
  if (estado.status === "ok" && estado.resposta?.ok === true) {
    return {
      texto: idioma === "pt" ? "Pano resolvido" : t(idioma, "status.ok"),
      pausado: false,
      parado: false,
      variante: "ok",
    };
  }
  if (estado.status === "erro") {
    return {
      texto: idioma === "pt" ? "Erro no pano" : t(idioma, "status.erro"),
      pausado: false,
      parado: false,
      variante: "erro",
    };
  }
  if (estado.status === "resolvendo") {
    return {
      texto: idioma === "pt" ? "Resolvendo pano" : t(idioma, "status.resolvendo"),
      pausado: false,
      parado: false,
      variante: "neutro",
    };
  }
  return {
    texto: idioma === "pt" ? "Aguardando pano" : t(idioma, "status.aguardando"),
    pausado: false,
    parado: false,
    variante: "neutro",
  };
}

export interface DadosDiagnostico {
  estado: EstadoCore;
  config: ConfigCore;
  autoplay?: ResumoAutoplayCore | null;
  pausadoAutoplay?: boolean;
  historico?: readonly EntradaHistorico[];
  agora?: Date;
}

/** Texto do botão "Copiar diagnóstico": versão, config efetiva, autoplay e últimos erros. */
export function montarDiagnostico(dados: DadosDiagnostico): string {
  const agora = dados.agora ?? new Date();
  const { estado, config } = dados;
  const resumo = dados.autoplay ?? null;
  const idioma = config.cfg.lang ?? "pt";
  if (idioma !== "pt") {
    const en: string[] = [];
    en.push(t(idioma, "diag.titulo"));
    en.push(t(idioma, "diag.gerado", { ts: agora.toISOString() }));
    en.push(t(idioma, "diag.versao", { v: VERSAO_CORE }));
    en.push(t(idioma, "diag.versoesApp", { v: resumoVersoes() }));
    en.push(t(idioma, "diag.asar", { v: resumoAsar(), id: STEAM_APPID }));
    en.push(
      t(idioma, "diag.estado", {
        status: estado.status,
        ativo: estado.ativo,
        morto: estado.morto,
        pano: estado.pano?.panoId ?? "—",
        rodada: estado.pano?.rodada ?? "—",
        total: estado.pano?.total ?? "—",
        modo: estado.pano?.modo ?? "—",
      }),
    );
    en.push(t(idioma, "diag.contadores", { v: resumoContadores(estado, idioma) }));
    if (estado.ultimaAuto !== null) {
      en.push(
        t(idioma, "diag.ultimaAcao", {
          acao: estado.ultimaAuto.acao,
          motivo: estado.ultimaAuto.motivo,
          ts: estado.ultimaAuto.ts,
        }),
      );
    }
    en.push(t(idioma, "diag.configEfetiva"));
    en.push(JSON.stringify(config, null, 2));
    en.push(t(idioma, "diag.autoplay"));
    en.push(t(idioma, "diag.playOn", { on: config.play.on === true, pausado: dados.pausadoAutoplay === true }));
    en.push(
      resumo === null
        ? t(idioma, "diag.hostSemResumo")
        : t(idioma, "diag.hostResumo", {
            fase: resumo.fase,
            pausado: resumo.pausado,
            motivo: resumo.motivoParada ?? "—",
            partidas: resumo.partidas,
            vitorias: resumo.vitorias,
            derrotas: resumo.derrotas,
            empates: resumo.empates,
            seq: resumo.sequenciaDerrotas,
            hora: resumo.partidasUltimaHora,
            cliques: resumo.cliques,
          }),
    );
    en.push(
      t(idioma, "diag.legit", {
        on: config.play.legit === true,
        modo: config.play.legit_mode,
        cada: config.play.legit_cada,
        vc: resumo?.legitVitoriasCiclo ?? 0,
        pc: resumo?.legitPartidasCiclo ?? 0,
        ced: resumo?.legitCedidas ?? 0,
        cedendo: resumo?.legitCedendo === true,
      }),
    );
    const errosEn = (dados.historico ?? []).filter((e) => typeof e.erro === "string" && e.erro !== "");
    en.push(t(idioma, "diag.ultimosErros", { n: errosEn.length }));
    if (errosEn.length === 0) en.push(t(idioma, "diag.nenhum"));
    else {
      for (const e of errosEn.slice(-5)) {
        en.push(
          t(idioma, "diag.erroLinha", {
            ts: e.ts,
            erro: e.erro ?? "—",
            auto: e.auto ?? "—",
            motivo: e.motivo ?? "—",
            pano: e.panoId ?? "—",
            rodada: e.rodada ?? "—",
          }),
        );
      }
    }
    return en.join("\n");
  }
  const linhas: string[] = [];
  linhas.push("GeoGuessr Menu - diagnostico");
  linhas.push(`gerado: ${agora.toISOString()}`);
  linhas.push(`versao: core ${VERSAO_CORE} (API ${VERSAO_CORE})`);
  linhas.push(`versoes do app: ${resumoVersoes()}`);
  linhas.push(`asar: ${resumoAsar()} · Steam AppID ${STEAM_APPID}`);
  linhas.push(
    `estado: status=${estado.status} ativo=${estado.ativo} morto=${estado.morto} pano=${estado.pano?.panoId ?? "—"} rodada=${estado.pano?.rodada ?? "—"}/${estado.pano?.total ?? "—"} modo=${estado.pano?.modo ?? "—"}`,
  );
  linhas.push(`contadores: ${resumoContadores(estado)}`);
  if (estado.ultimaAuto !== null) {
    linhas.push(`ultima acao auto: ${estado.ultimaAuto.acao} (${estado.ultimaAuto.motivo}) em ${estado.ultimaAuto.ts}`);
  }
  linhas.push("config efetiva:");
  linhas.push(JSON.stringify(config, null, 2));
  linhas.push("autoplay:");
  linhas.push(
    `  play.on=${config.play.on === true} · pausado (F7)=${dados.pausadoAutoplay === true}`,
  );
  linhas.push(
    resumo === null
      ? "  host: sem resumo (host nao iniciado com --autoplay ou aguardando o 1o tick)"
      : `  host: fase=${resumo.fase} pausado=${resumo.pausado} motivoParada=${resumo.motivoParada ?? "—"} partidas=${resumo.partidas} vitorias=${resumo.vitorias} derrotas=${resumo.derrotas} empates=${resumo.empates} sequenciaDerrotas=${resumo.sequenciaDerrotas} ultimaHora=${resumo.partidasUltimaHora} cliques=${resumo.cliques}`,
  );
  linhas.push(
    `  legit: on=${config.play.legit === true} modo=${config.play.legit_mode} cada=${config.play.legit_cada} vitoriasCiclo=${resumo?.legitVitoriasCiclo ?? 0} partidasCiclo=${resumo?.legitPartidasCiclo ?? 0} cedidas=${resumo?.legitCedidas ?? 0} cedendo=${resumo?.legitCedendo === true}`,
  );
  const erros = (dados.historico ?? []).filter((e) => typeof e.erro === "string" && e.erro !== "");
  linhas.push(`ultimos erros (${erros.length} no historico):`);
  if (erros.length === 0) {
    linhas.push("  (nenhum)");
  } else {
    for (const e of erros.slice(-5)) {
      linhas.push(
        `  - ${e.ts} · erro=${e.erro} · auto=${e.auto ?? "—"} · motivo=${e.motivo ?? "—"} · pano=${e.panoId ?? "—"} · rodada=${e.rodada ?? "—"}`,
      );
    }
  }
  return linhas.join("\n");
}

// ---------------------------------------------------------------------------
// Fatos medidos do cliente (S4/DIAG)
// ---------------------------------------------------------------------------

export const VERSOES_APP = {
  exe: "1.3.1.0",
  pacote: "1.3.1",
  ipc: "1.1.143",
  sentry: "steam-app@1.1.143+3810171",
} as const;

export const ASAR = {
  sha256: "C6F689CD265F1E5C6AD9B7EB3A0426855D626776FD6363BAC579161FE1E19C4B",
  bytes: 561_915,
} as const;

export const STEAM_APPID = 3_478_870;

export function resumoVersoes(): string {
  return `EXE ${VERSOES_APP.exe} · package.json ${VERSOES_APP.pacote} · IPC app:getVersion ${VERSOES_APP.ipc} · Sentry ${VERSOES_APP.sentry}`;
}

export function resumoAsar(): string {
  return `app.asar ${ASAR.sha256} · ${ASAR.bytes} bytes`;
}

// ---------------------------------------------------------------------------
// Store com assinatura
// ---------------------------------------------------------------------------

export type Assinante = (estado: EstadoCore) => void;

export class StoreCore {
  #estado: EstadoCore;
  readonly #assinantes = new Set<Assinante>();

  constructor(inicial: EstadoCore = criarEstado()) {
    this.#estado = inicial;
  }

  get estado(): EstadoCore {
    return this.#estado;
  }

  definir(novo: EstadoCore): void {
    this.#estado = novo;
    for (const fn of [...this.#assinantes]) {
      try {
        fn(novo);
      } catch {
        // assinante isolado: nunca derruba o Core
      }
    }
  }

  atualizar(fn: (estado: EstadoCore) => EstadoCore): void {
    this.definir(fn(this.#estado));
  }

  assinar(fn: Assinante): () => void {
    this.#assinantes.add(fn);
    return () => {
      this.#assinantes.delete(fn);
    };
  }

  get assinantes(): number {
    return this.#assinantes.size;
  }
}
