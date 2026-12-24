/**
 * Reações com emoji no chat da partida (aba CUSTOM).
 *
 * Módulo puro: normaliza a config do host (`--emoji-*`), decide se reage a
 * uma mensagem de emote do oponente (modo/chance/cooldown/urgência) e escolhe
 * o slot do picker a clicar. O I/O (WS/CDP/cliques) vive no host.
 */

export type ModoEmoji = "espelhar" | "gg" | "aleatorio";
export const MODOS_EMOJI: readonly ModoEmoji[] = ["espelhar", "gg", "aleatorio"];

export interface ConfigEmojiHost {
  on: boolean;
  mode: ModoEmoji;
  chance: number;
  cooldown_s: number;
}

export interface EmoteMsg {
  emote: string;
  sourceId: string;
}

export interface EmoteWS extends EmoteMsg {
  id: string | null;
  topic: string;
  roomId: string | null;
  contexto: string | null;
}

export const EMOJI_GG = ":gg:";
/** Hotkey do slot do picker -> código do emoji (medido em probe: slot 1 envia :gg:). */
export const EMOJI_POR_HOTKEY: Readonly<Record<string, string>> = { "1": EMOJI_GG };
/** Código do emoji -> hotkey do slot conhecido. */
export const HOTKEY_POR_EMOJI: Readonly<Record<string, string>> = { ":gg:": "1" };
/** Janela segura: nunca reage com o timer da rodada em <= 6 s. */
export const EMOJI_JANELA_SEGURA_S = 6;

export function normalizarConfigEmoji(bruto: {
  on?: unknown;
  mode?: unknown;
  chance?: unknown;
  cooldown_s?: unknown;
}): ConfigEmojiHost {
  const on = bruto.on === true;
  const modoBruto = typeof bruto.mode === "string" ? bruto.mode.trim().toLowerCase() : "";
  const mode: ModoEmoji = (MODOS_EMOJI as readonly string[]).includes(modoBruto)
    ? (modoBruto as ModoEmoji)
    : "espelhar";
  const chanceBruta =
    typeof bruto.chance === "number" && Number.isFinite(bruto.chance) ? bruto.chance : 50;
  const cooldownBruto =
    typeof bruto.cooldown_s === "number" && Number.isFinite(bruto.cooldown_s)
      ? bruto.cooldown_s
      : 20;
  return {
    on,
    mode,
    chance: Math.min(100, Math.max(0, Math.round(chanceBruta))),
    cooldown_s: Math.min(120, Math.max(5, Math.round(cooldownBruto))),
  };
}

/** `:nome:` minúsculo, 1..24 chars `[a-z0-9_+-]`; inválido -> null. */
export function normalizarEmote(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim().toLowerCase();
  return /^:[a-z0-9_+-]{1,24}:$/.test(t) ? t : null;
}

export interface ContextoReacaoEmoji {
  agoraMs: number;
  ultimaReacaoMs: number | null;
  urgencia: "normal" | "pressa" | "emergencia";
  restanteS: number | null;
  ocupado: boolean;
}

export type DecisaoEmoji =
  | {
      acao: "reagir";
      modo: ModoEmoji;
      /** Código do emoji; `null` no modo aleatório (o host escolhe um slot habilitado). */
      emote: string | null;
      hotkeyPreferida: string | null;
      fallbackGg: boolean;
      atrasoMs: number;
    }
  | { acao: "skip"; motivo: string };

function limitar01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.min(1, Math.max(0, v));
}

/**
 * Guardas de "pode enviar agora" (sem chance): usado tanto no planejamento
 * quanto na revalidação no disparo do timer e entre os cliques do picker.
 */
export function podeEnviarEmojiAgora(
  cfg: ConfigEmojiHost,
  ctx: ContextoReacaoEmoji,
): { ok: boolean; motivo: string } {
  if (cfg.on !== true) return { ok: false, motivo: "custom-off" };
  if (ctx.ocupado) return { ok: false, motivo: "ocupado" };
  if (ctx.urgencia !== "normal") return { ok: false, motivo: "sem-tempo" };
  if (ctx.restanteS !== null && ctx.restanteS <= EMOJI_JANELA_SEGURA_S) {
    return { ok: false, motivo: "sem-tempo" };
  }
  if (ctx.ultimaReacaoMs !== null) {
    const decorrido = ctx.agoraMs - ctx.ultimaReacaoMs;
    if (decorrido >= 0 && decorrido < cfg.cooldown_s * 1000) return { ok: false, motivo: "cooldown" };
  }
  return { ok: true, motivo: "" };
}

/**
 * Decide a reação a um emote do oponente. Ordem: ligado -> não é meu ->
 * emote válido -> ocupado -> urgência/timer -> cooldown -> chance -> modo.
 * `atrasoMs` é humanizado (0.6–2.6 s) e consome mais um número do `aleatorio`.
 */
export function planejarReacaoEmoji(
  msg: EmoteMsg,
  selfId: string | null,
  cfg: ConfigEmojiHost,
  ctx: ContextoReacaoEmoji,
  aleatorio: () => number = Math.random,
): DecisaoEmoji {
  if (cfg.on !== true) return { acao: "skip", motivo: "custom-off" };
  if (selfId !== null && msg.sourceId === selfId) return { acao: "skip", motivo: "self" };
  const emote = normalizarEmote(msg.emote);
  if (emote === null) return { acao: "skip", motivo: "emote-invalido" };
  const base = podeEnviarEmojiAgora(cfg, ctx);
  if (!base.ok) return { acao: "skip", motivo: base.motivo };
  if (cfg.chance <= 0) return { acao: "skip", motivo: "chance" };
  const rChance = limitar01(aleatorio());
  if (cfg.chance < 100 && rChance * 100 >= cfg.chance) return { acao: "skip", motivo: "chance" };
  const rAtraso = limitar01(aleatorio());
  const atrasoMs = Math.round(600 + rAtraso * 2000);
  if (cfg.mode === "gg") {
    return {
      acao: "reagir",
      modo: "gg",
      emote: EMOJI_GG,
      hotkeyPreferida: HOTKEY_POR_EMOJI[EMOJI_GG] ?? null,
      fallbackGg: false,
      atrasoMs,
    };
  }
  if (cfg.mode === "aleatorio") {
    return {
      acao: "reagir",
      modo: "aleatorio",
      emote: null,
      hotkeyPreferida: null,
      fallbackGg: false,
      atrasoMs,
    };
  }
  // espelhar: mesmo emoji quando o slot é conhecido; senão cai para :gg:.
  const hotkey = HOTKEY_POR_EMOJI[emote] ?? null;
  if (hotkey !== null) {
    return {
      acao: "reagir",
      modo: "espelhar",
      emote,
      hotkeyPreferida: hotkey,
      fallbackGg: false,
      atrasoMs,
    };
  }
  return {
    acao: "reagir",
    modo: "espelhar",
    emote: EMOJI_GG,
    hotkeyPreferida: HOTKEY_POR_EMOJI[EMOJI_GG] ?? null,
    fallbackGg: true,
    atrasoMs,
  };
}

export interface SlotEmojiPicker {
  hotkey: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  src?: string;
}

/**
 * Escolhe o slot do picker: hotkey preferida (espelhar/gg) -> aleatório entre
 * os habilitados -> fallback hotkey 1 -> primeiro slot. `null` se não há slots.
 */
export function escolherSlotEmoji(
  slots: readonly SlotEmojiPicker[],
  decisao: Extract<DecisaoEmoji, { acao: "reagir" }>,
  aleatorio: () => number = Math.random,
): SlotEmojiPicker | null {
  if (slots.length === 0) return null;
  if (decisao.hotkeyPreferida !== null) {
    const exato = slots.find((s) => s.hotkey === decisao.hotkeyPreferida);
    if (exato !== undefined) return exato;
  }
  if (decisao.modo === "aleatorio") {
    const idx = Math.min(slots.length - 1, Math.max(0, Math.floor(limitar01(aleatorio()) * slots.length)));
    return slots[idx] ?? null;
  }
  const gg = slots.find((s) => s.hotkey === "1");
  return gg ?? slots[0] ?? null;
}
