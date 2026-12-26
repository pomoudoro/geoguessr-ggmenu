/**
 * DOM do Core: Shadow DOM fechado, HUD S1 (com dica de primeira sessão),
 * painel S2 com presets e blocos (Resolver / AUTO / Humanizer / Autoplay / CUSTOM),
 * avançado com DIAG e CFG, mapa S3 (canvas Web Mercator) e histórico S6.
 *
 * Todo acesso a DOM acontece dentro das funções; o módulo é importável sem
 * `document`. Nada aqui usa `node:*`, `process` ou `require`.
 */
import { ABAS, ABAS_AVANCADAS, ABAS_ESTUDO, ASAR, BLOCOS_PAINEL, CONTROLES, DICA_MS, NOTAS_ABA, PRESETS, STEAM_APPID, VERSOES_APP, controleEhBasico, detectarPreset, dicaControle, distanciaPalpiteM, estadoCabecalho, formatarCoord, formatarDistancia, formatarLatencia, haversineM, lerControle, montarLinhasHud, normalizarLng, projetarMercator, resumoAsar, resumoContadores, resumoVersoes, rotuloFonte, rotuloTecla, teclaDoEvento, truncarPanoId, } from "./nucleo.js";
import { IDIOMAS, dicaControleLang, detalheControleLang, introLang, normalizarIdioma, notaLang, presetTextoLang, rotuloAbaLang, rotuloControleLang, rotuloOpcaoLang, t, } from "./i18n.js";
import { CAMPOS_PISTA_QUIZ, MODOS_QUIZ, PAISES_META, TIERS_META, atualizarPlacarQuiz, buscarPaisesMeta, criarEstadoQuiz, gerarPerguntaQuiz, nomePaisMeta, paisMetaPorId, sortearPaisQuiz, textoMeta, verificarRespostaQuiz, } from "./tierlist.js";
import { resumoPistas } from "./pistas.js";
/**
 * Id aleatório do host no DOM: evita fingerprint por id fixo. Usa
 * crypto.getRandomValues quando disponível e cai para Math.random.
 */
export function gerarIdHost() {
    const c = globalThis.crypto;
    if (c && typeof c.getRandomValues === "function") {
        try {
            const bytes = new Uint8Array(8);
            c.getRandomValues(bytes);
            let out = "r";
            for (let i = 0; i < bytes.length; i++)
                out += (bytes[i] ?? 0).toString(16).padStart(2, "0");
            return out;
        }
        catch {
            // fallback abaixo
        }
    }
    let out = "r";
    for (let i = 0; i < 16; i++)
        out += Math.floor(Math.random() * 16).toString(16);
    return out;
}
/** Rótulos claros no painel; o id interno das abas continua o mesmo. */
const ROTULOS_ABAS = {
    locator: "Localizar",
    mapa: "Mapa",
    auto: "Auto",
    human: "Humanizer",
    play: "Autoplay",
    custom: "Emojis",
    meta: "Meta",
    diag: "Diagnóstico",
    cfg: "Ajustes",
};
const INTRO_ABAS = {
    locator: {
        titulo: "Localizar pano",
        descricao: "Resolve o pano pela rota keyless e mostra coordenada, país e fonte.",
    },
    mapa: {
        titulo: "Mapa local",
        descricao: "Compara o local real e o palpite em Web Mercator, sem tiles externos.",
    },
    auto: {
        titulo: "Auto-pin e GUESS",
        descricao: "Marca o palpite resolvido e, se ligado, clica GUESS para você. Desligado no Legit.",
    },
    human: {
        titulo: "Humanizer",
        descricao: "Humaniza timing, offset, mouse e gestos — só age com auto-pin/GUESS ligados. Desligado no Legit.",
    },
    play: {
        titulo: "Autoplay Quickplay",
        descricao: "Entra na fila solo ou team, confirma a partida e repete com guardrails. Desligado no Legit.",
    },
    custom: {
        titulo: "Emojis no chat",
        descricao: "Reage a emojis do oponente durante a partida. Desligado no Legit.",
    },
    meta: {
        titulo: "Meta: países e pistas",
        descricao: "Tier list S/A/B/C com placas, direção, paisagem, bollards e linhas de estrada; busca local em português e inglês; quiz offline.",
    },
    diag: {
        titulo: "Diagnóstico",
        descricao: "Versões, estado do Core, logs, inspeção de seletores e histórico.",
    },
    cfg: {
        titulo: "Ajustes",
        descricao: "Atalhos, kill switch, modo streamer e reset de preferências.",
    },
};
const ROTULOS_OPCOES = {
    "loc.source": { "keyless-rpc": "Keyless (automático)", manual: "Manual", cache: "Somente cache" },
    "map.style": { pin: "Pin", circle: "Círculo", crosshair: "Mira" },
    "human.perfil": { auto: "Automático", move: "Move", nomove: "No Move", nmpz: "NMPZ" },
    "human.range": { off: "Desligado", alto: "Alto (4300–4800)", medio: "Médio (2800–4300)", baixo: "Baixo (1000–2800)", custom: "Personalizado" },
    "play.mode": { solo: "Solo", team: "Team (2v2)", daily: "Daily", competitive: "Competitive" },
    "play.legit_mode": { vitorias: "Vitórias", partidas: "Partidas" },
    "custom.mode": { espelhar: "Espelhar oponente", gg: "GG", aleatorio: "Aleatório" },
};
function langDe(config) {
    return normalizarIdioma(config?.cfg?.lang) ?? "pt";
}
function tt(lang, chave, vars) {
    return t(lang, chave, vars);
}
const SVG_LOGO = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg>`;
const SVG_CHECK = `<svg class="gg-check" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"></path></svg>`;
const SVG_POWER = `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v9"></path><path d="M6.3 6.3a8 8 0 1 0 11.4 0"></path></svg>`;
const CSS = `
:host { all: initial; }
.gg-wrap {
  --gg-bg: #0a1017;
  --gg-bg2: #0e1620;
  --gg-surface: rgba(16, 25, 36, .86);
  --gg-surface2: #16222f;
  --gg-line: rgba(148, 163, 184, .14);
  --gg-line-forte: rgba(148, 163, 184, .26);
  --gg-text: #e7eef6;
  --gg-text2: #a9b8ca;
  --gg-muted: #7b8da2;
  --gg-accent: #34d399;
  --gg-accent-forte: #10b981;
  --gg-accent-soft: rgba(52, 211, 153, .13);
  --gg-blue: #7cc4ff;
  --gg-amber: #fbbf24;
  --gg-red: #f87171;
  position: fixed; inset: 0; pointer-events: none; z-index: 2147483647;
  font: 12px/1.4 ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color: var(--gg-text);
  -webkit-font-smoothing: antialiased;
  color-scheme: dark;
}
.gg-wrap *, .gg-wrap *::before, .gg-wrap *::after { box-sizing: border-box; }
.gg-wrap button, .gg-wrap select, .gg-wrap input { font: inherit; }
.gg-wrap svg { display: block; }

/* ---------- HUD ---------- */
.gg-hud {
  position: absolute; top: 10px; left: 10px; pointer-events: none;
  max-width: min(560px, 92vw); min-width: 0;
  padding: 8px 12px 9px;
  background: linear-gradient(180deg, rgba(13, 21, 30, .93), rgba(8, 13, 19, .93));
  border: 1px solid var(--gg-line-forte);
  border-left: 3px solid var(--gg-accent);
  border-radius: 10px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, .45), inset 0 1px 0 rgba(255, 255, 255, .04);
  animation: gg-hud-in .18s ease-out;
}
.gg-hud.off { border-left-color: var(--gg-muted); }
.gg-hud-main { display: flex; align-items: flex-start; gap: 9px; }
.gg-hud-dot {
  flex: 0 0 auto; width: 7px; height: 7px; margin-top: 5px; border-radius: 50%;
  background: var(--gg-accent); box-shadow: 0 0 9px rgba(52, 211, 153, .8);
}
.gg-hud.off .gg-hud-dot { background: var(--gg-muted); box-shadow: none; }
.gg-hud-text { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.gg-hud-l1 {
  color: #9cc8f5; font-weight: 700; font-size: 10px; letter-spacing: .07em;
  text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  max-width: min(520px, 82vw);
}
.gg-hud-l2 {
  color: var(--gg-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px; line-height: 1.4; word-break: break-word;
}
.gg-dica {
  margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--gg-line);
  color: var(--gg-amber); font-size: 11px; font-weight: 600; line-height: 1.4;
  display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
}
.gg-dica::before {
  content: "DICA"; display: inline-block; padding: 1px 6px; border-radius: 999px;
  border: 1px solid rgba(251, 191, 36, .4); background: rgba(251, 191, 36, .12);
  color: #fcd34d; font-size: 9px; font-weight: 700; letter-spacing: .08em;
}
.gg-evento {
  margin-top: 6px; padding: 4px 8px; border-radius: 6px;
  border: 1px solid var(--gg-line); background: rgba(255, 255, 255, .04);
  color: var(--gg-text); font-size: 11px; line-height: 1.35; word-break: break-word;
}
.gg-evento[data-tom="ok"] { color: #86efac; border-color: rgba(74, 222, 128, .35); }
.gg-evento[data-tom="erro"] { color: #fca5a5; border-color: rgba(248, 113, 113, .35); }
.gg-pais-card {
  margin-top: 8px; padding-top: 8px; border-top: 1px solid var(--gg-line);
  display: flex; flex-direction: column; gap: 4px;
}
.gg-pais-cab { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.gg-pais-nome { color: #f2f7fc; font-size: 12.5px; font-weight: 700; }
.gg-pais-cont { color: var(--gg-muted); font-size: 10px; font-weight: 600; }
.gg-pais-tier {
  font-weight: 800; font-size: 10px; padding: 1px 7px; border-radius: 999px;
  border: 1px solid #2c4258; color: #cfe0f2;
}
.gg-pais-tier[data-tier="S"] { color: #fcd34d; border-color: #7a5b14; }
.gg-pais-tier[data-tier="A"] { color: #6ee7b7; border-color: #1d6b52; }
.gg-pais-linhas { display: grid; gap: 2px; font-size: 10.5px; color: var(--gg-text2); line-height: 1.35; }
.gg-pais-linhas b { color: #cfe0f2; font-weight: 600; }
.gg-pais-dica { color: #fcd34d; }

/* ---------- Painel ---------- */
.gg-panel {
  position: absolute; top: 106px; left: 10px; width: 540px; max-width: calc(100vw - 20px);
  max-height: calc(100vh - 118px); overflow-y: auto; overflow-x: hidden; pointer-events: auto;
  background: linear-gradient(180deg, rgba(14, 22, 32, .985), rgba(8, 13, 19, .985));
  border: 1px solid var(--gg-line-forte); border-radius: 16px;
  box-shadow: 0 28px 70px rgba(0, 0, 0, .62), 0 0 0 1px rgba(255, 255, 255, .025) inset;
  animation: gg-pop .16s ease-out;
  scrollbar-width: thin; scrollbar-color: rgba(148, 163, 184, .28) transparent;
}
.gg-topo {
  position: sticky; top: 0; z-index: 5;
  background: linear-gradient(180deg, #0e1822 0%, #0c151e 100%);
  border-bottom: 1px solid var(--gg-line);
  border-radius: 16px 16px 0 0;
}
.gg-cab { display: flex; align-items: center; gap: 9px; padding: 12px 14px 9px; }
.gg-marca {
  flex: 0 0 auto; width: 30px; height: 30px; display: grid; place-items: center;
  border-radius: 9px; color: #06251c;
  background: linear-gradient(135deg, #6ee7b7, #34d399 55%, #22d3ee);
  box-shadow: 0 4px 14px rgba(52, 211, 153, .28), inset 0 1px 0 rgba(255, 255, 255, .35);
}
.gg-marca-txt { display: flex; flex-direction: column; gap: 0; min-width: 0; }
.gg-titulo { font-size: 13.5px; font-weight: 700; letter-spacing: -.01em; color: #f2f7fc; white-space: nowrap; }
.gg-subtitulo { font-size: 9.5px; color: var(--gg-muted); letter-spacing: .03em; white-space: nowrap; }
.gg-status {
  margin-left: auto; display: inline-block; max-width: 190px; overflow: hidden;
  text-overflow: ellipsis; white-space: nowrap; vertical-align: middle;
  padding: 4px 9px; border-radius: 999px; border: 1px solid var(--gg-line);
  background: rgba(148, 163, 184, .07); color: var(--gg-text2);
  font-size: 10.5px; font-weight: 600; letter-spacing: .01em;
}
.gg-status::before {
  content: ""; display: inline-block; width: 6px; height: 6px; border-radius: 50%;
  margin-right: 6px; vertical-align: 1px; background: var(--gg-muted);
}
.gg-status[data-variante="ok"] { color: #8de8bd; border-color: rgba(52, 211, 153, .35); background: rgba(52, 211, 153, .1); }
.gg-status[data-variante="ok"]::before { background: var(--gg-accent); box-shadow: 0 0 8px rgba(52, 211, 153, .9); }
.gg-status[data-variante="pausa"] { color: #fcd34d; border-color: rgba(251, 191, 36, .38); background: rgba(251, 191, 36, .1); }
.gg-status[data-variante="pausa"]::before { background: var(--gg-amber); }
.gg-status[data-variante="erro"] { color: #fca5a5; border-color: rgba(248, 113, 113, .4); background: rgba(248, 113, 113, .1); }
.gg-status[data-variante="erro"]::before { background: var(--gg-red); }
.gg-status[data-variante="parado"] { color: #cbd5e1; border-color: rgba(148, 163, 184, .32); background: rgba(148, 163, 184, .1); }
.gg-status[data-variante="parado"]::before { background: #94a3b8; }
.gg-status[data-variante="neutro"] { color: #a5c7ee; border-color: rgba(124, 196, 255, .28); background: rgba(124, 196, 255, .08); }
.gg-status[data-variante="neutro"]::before { background: var(--gg-blue); }

.gg-btn {
  flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  padding: 5px 10px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background: rgba(148, 163, 184, .08); color: var(--gg-text); font-size: 11px; font-weight: 600;
  cursor: pointer; transition: background .15s, border-color .15s, color .15s, transform .08s;
  white-space: nowrap;
}
.gg-btn:hover { background: rgba(148, 163, 184, .16); border-color: rgba(148, 163, 184, .45); color: #fff; }
.gg-btn:active { transform: translateY(1px); }
.gg-btn.gg-pausa.ativo { color: #fcd34d; border-color: rgba(251, 191, 36, .45); background: rgba(251, 191, 36, .12); }
.gg-icone {
  flex: 0 0 auto; width: 28px; height: 28px; display: inline-grid; place-items: center;
  border-radius: 8px; border: 1px solid var(--gg-line); background: rgba(148, 163, 184, .06);
  color: var(--gg-text2); font-size: 17px; line-height: 1; cursor: pointer;
  transition: background .15s, border-color .15s, color .15s;
}
.gg-icone:hover { background: rgba(148, 163, 184, .14); border-color: var(--gg-line-forte); color: #fff; }
.gg-kill { color: #f0a3a3; border-color: rgba(248, 113, 113, .25); }
.gg-kill:hover { color: #fff; background: rgba(248, 113, 113, .2); border-color: rgba(248, 113, 113, .55); }

/* presets */
.gg-modos { padding: 2px 14px 0; }
.gg-micro {
  color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .09em;
  text-transform: uppercase; margin-bottom: 5px;
}
.gg-presets { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
.gg-preset {
  display: flex; flex-direction: column; align-items: stretch; gap: 2px; min-width: 0;
  padding: 7px 9px 8px; border-radius: 10px; border: 1px solid var(--gg-line);
  background: rgba(16, 25, 36, .72); color: var(--gg-text2); cursor: pointer; text-align: left;
  transition: border-color .15s, background .15s, color .15s;
}
.gg-preset:hover { border-color: var(--gg-line-forte); background: rgba(22, 34, 47, .9); color: var(--gg-text); }
.gg-preset.ativo { border-color: rgba(52, 211, 153, .55); background: var(--gg-accent-soft); color: #ecfdf5; }
.gg-preset-topo { display: flex; align-items: center; justify-content: space-between; gap: 5px; min-width: 0; }
.gg-preset-nome { font-size: 11.5px; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gg-preset-sub { font-size: 9.5px; color: var(--gg-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gg-preset.ativo .gg-preset-sub { color: #9fe8c8; }
.gg-check { flex: 0 0 auto; color: var(--gg-accent); opacity: 0; transform: scale(.8); transition: opacity .15s, transform .15s; }
.gg-preset.ativo .gg-check { opacity: 1; transform: none; }
.gg-preset-desc {
  margin: 8px 0 0; padding: 7px 9px; border-radius: 8px; border: 1px solid rgba(52, 211, 153, .16);
  background: rgba(52, 211, 153, .055); color: var(--gg-text2); font-size: 10.5px; line-height: 1.45;
}

/* abas */
.gg-abas { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding: 10px 14px 10px; }
.gg-grupo-abas { display: flex; flex-wrap: wrap; gap: 4px; }
.gg-aba {
  padding: 5px 9px; border-radius: 8px; border: 1px solid transparent; background: transparent;
  color: var(--gg-muted); font-size: 11px; font-weight: 600; cursor: pointer;
  transition: background .15s, color .15s, border-color .15s; white-space: nowrap;
}
.gg-aba:hover { color: var(--gg-text); background: rgba(148, 163, 184, .08); }
.gg-aba.ativa { color: #c9f7e4; background: var(--gg-accent-soft); border-color: rgba(52, 211, 153, .32); }
.gg-avancado {
  margin-left: auto; display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px 4px 4px;
  color: var(--gg-muted); font-size: 10.5px; font-weight: 600; cursor: pointer; white-space: nowrap;
  border-radius: 8px; user-select: none;
}
.gg-avancado:hover { color: var(--gg-text2); }

/* switches */
.gg-switch { position: relative; flex: 0 0 auto; width: 36px; height: 20px; display: inline-block; }
.gg-switch input {
  position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; z-index: 1;
}
.gg-knob {
  position: absolute; inset: 0; border-radius: 999px; pointer-events: none;
  background: rgba(148, 163, 184, .2); border: 1px solid rgba(148, 163, 184, .28);
  transition: background .15s, border-color .15s;
}
.gg-knob::after {
  content: ""; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%;
  background: #cbd5e1; box-shadow: 0 1px 3px rgba(0, 0, 0, .45);
  transition: transform .15s, background .15s;
}
.gg-switch input:checked + .gg-knob { background: var(--gg-accent); border-color: var(--gg-accent); }
.gg-switch input:checked + .gg-knob::after { transform: translateX(16px); background: #052e22; }
.gg-switch input:focus-visible + .gg-knob { box-shadow: 0 0 0 3px rgba(52, 211, 153, .28); }
.gg-switch-mini { width: 28px; height: 16px; }
.gg-switch-mini .gg-knob::after { width: 10px; height: 10px; }
.gg-switch-mini input:checked + .gg-knob::after { transform: translateX(12px); }

/* corpo / seções */
.gg-corpo { padding: 13px 14px 14px; }
.gg-secao { display: flex; flex-direction: column; gap: 11px; }
.gg-intro { display: flex; flex-direction: column; gap: 2px; }
.gg-bloco-nome { margin: 0; font-size: 15px; font-weight: 700; letter-spacing: -.01em; color: #f1f6fb; }
.gg-bloco-desc { margin: 0; font-size: 11.5px; color: var(--gg-text2); line-height: 1.45; }
.gg-nota-aba { margin: 5px 0 0; font-size: 10px; color: var(--gg-muted); line-height: 1.45; }
.gg-nota-rodape {
  margin: 0; padding: 8px 10px; border-radius: 9px; border: 1px solid var(--gg-line);
  background: rgba(16, 25, 36, .6); color: var(--gg-muted); font-size: 10.5px; line-height: 1.45;
}
.gg-divisor {
  display: flex; align-items: center; gap: 8px; margin: 3px 0 6px;
  color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase;
}
.gg-divisor::after { content: ""; flex: 1 1 auto; height: 1px; background: var(--gg-line); }
.gg-bloco-avancado { display: flex; flex-direction: column; }

/* controles */
.gg-controles {
  display: flex; flex-direction: column; overflow: hidden;
  background: var(--gg-surface); border: 1px solid var(--gg-line); border-radius: 12px;
}
.gg-linha {
  display: flex; align-items: center; justify-content: space-between; gap: 14px;
  padding: 9px 11px; border-bottom: 1px solid var(--gg-line); min-height: 40px;
}
.gg-linha:last-child { border-bottom: none; }
.gg-linha-toggle { cursor: pointer; }
.gg-linha-toggle:hover, .gg-linha:not(.gg-linha-acao):hover { background: rgba(255, 255, 255, .022); }
.gg-rotulo { display: flex; flex-direction: column; gap: 2px; min-width: 0; color: var(--gg-text); font-size: 12px; font-weight: 500; line-height: 1.35; }
.gg-rotulo kbd {
  display: inline-block; margin-left: 4px; padding: 0 5px; border-radius: 4px;
  border: 1px solid rgba(124, 196, 255, .28); background: rgba(124, 196, 255, .1);
  color: #a5d4ff; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px;
  font-weight: 600; vertical-align: 1px;
}
.gg-detalhe { display: block; color: var(--gg-muted); font-size: 10px; font-weight: 400; line-height: 1.35; }
.gg-wrap select {
  appearance: none; -webkit-appearance: none; min-width: 136px; max-width: 200px;
  padding: 5px 27px 5px 9px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background-color: #0c151f; color: var(--gg-text); font-size: 11.5px; font-weight: 500; cursor: pointer;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238da0b5' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  background-repeat: no-repeat; background-position: right 8px center; background-size: 11px;
  transition: border-color .15s, box-shadow .15s;
}
.gg-wrap select:hover { border-color: rgba(148, 163, 184, .45); }
.gg-wrap select:focus-visible { outline: none; border-color: var(--gg-accent); box-shadow: 0 0 0 3px rgba(52, 211, 153, .18); }
.gg-wrap select option { background: #0c151f; color: var(--gg-text); }
.gg-slider-wrap { display: inline-flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.gg-wrap input[type=range] {
  -webkit-appearance: none; appearance: none; width: 148px; height: 4px; margin: 0;
  border-radius: 999px; background: rgba(148, 163, 184, .26); cursor: pointer; outline: none;
}
.gg-wrap input[type=range]::-webkit-slider-thumb {
  -webkit-appearance: none; width: 14px; height: 14px; border-radius: 50%;
  background: var(--gg-accent); border: 2px solid #0a1017;
  box-shadow: 0 0 0 1px rgba(52, 211, 153, .55); cursor: pointer;
}
.gg-wrap input[type=range]::-moz-range-thumb {
  width: 12px; height: 12px; border-radius: 50%; background: var(--gg-accent);
  border: 2px solid #0a1017; cursor: pointer;
}
.gg-wrap input[type=range]:focus-visible { box-shadow: 0 0 0 3px rgba(52, 211, 153, .22); }
.gg-wrap output {
  min-width: 52px; padding: 2px 7px; border-radius: 6px; text-align: center;
  background: rgba(52, 211, 153, .1); border: 1px solid rgba(52, 211, 153, .24);
  color: #8de8bd; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; font-weight: 600; white-space: nowrap;
}
.gg-tecla {
  min-width: 92px; padding: 5px 11px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background: #0c151f; color: var(--gg-text); cursor: pointer; text-align: center;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px;
  transition: border-color .15s, color .15s, background .15s;
}
.gg-tecla:hover { border-color: rgba(52, 211, 153, .5); color: #fff; }
.gg-tecla.capturando { border-color: rgba(251, 191, 36, .65); color: #fcd34d; background: rgba(251, 191, 36, .1); }
.gg-linha-acao { padding: 6px 8px; }
.gg-botao {
  width: 100%; padding: 7px 10px; border-radius: 8px; border: 1px solid var(--gg-line-forte);
  background: rgba(22, 34, 47, .82); color: var(--gg-text); font-size: 11.5px; font-weight: 600;
  cursor: pointer; text-align: center; transition: border-color .15s, background .15s, color .15s;
}
.gg-botao:hover { border-color: rgba(52, 211, 153, .5); background: rgba(52, 211, 153, .08); color: #fff; }
.gg-botao[data-controle="cfg.reset"]:hover { border-color: rgba(248, 113, 113, .5); background: rgba(248, 113, 113, .08); color: #fecaca; }
.gg-botao-destaque { border-color: rgba(52, 211, 153, .4); background: rgba(52, 211, 153, .12); color: #c9f7e4; }
.gg-botao-destaque:hover { background: rgba(52, 211, 153, .2); border-color: rgba(52, 211, 153, .65); color: #fff; }
.gg-botao-mini { width: auto; padding: 4px 9px; font-size: 10.5px; white-space: nowrap; }
.gg-wrap button:focus-visible { outline: 2px solid var(--gg-accent); outline-offset: 2px; }
.gg-wrap .gg-switch input:focus-visible { outline: none; }

/* cartões / banners */
.gg-cartao {
  background: var(--gg-surface); border: 1px solid var(--gg-line); border-radius: 12px; padding: 11px 12px;
}
.gg-cartao-cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 7px; }
.gg-cartao-titulo { color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; }
.gg-selo {
  display: inline-block; padding: 2px 8px; border-radius: 999px; border: 1px solid rgba(124, 196, 255, .28);
  background: rgba(124, 196, 255, .1); color: #a5d4ff; font-size: 9.5px; font-weight: 600; white-space: nowrap;
}
.gg-resumo-cab { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 4px; }
.gg-resumo-cab-dir { display: flex; align-items: center; gap: 6px; }
.gg-mini {
  padding: 2px 8px; border-radius: 6px; border: 1px solid var(--gg-line-forte);
  background: rgba(148, 163, 184, .08); color: var(--gg-text2); font-size: 10px; font-weight: 600;
  cursor: pointer; transition: border-color .15s, color .15s, background .15s;
}
.gg-mini:hover:not(:disabled) { border-color: rgba(52, 211, 153, .5); color: #fff; background: rgba(52, 211, 153, .1); }
.gg-mini:disabled { opacity: .4; cursor: default; }
.gg-mini[data-estado="ok"] { color: #8de8bd; border-color: rgba(52, 211, 153, .5); }
.gg-mini[data-estado="erro"] { color: #fca5a5; border-color: rgba(248, 113, 113, .5); }
.gg-coord {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 16px;
  font-weight: 700; color: #f1f6fb; letter-spacing: .01em; padding: 1px 0 10px; word-break: break-all;
}
.gg-coord[data-estado="neutro"] { color: var(--gg-muted); font-size: 12px; font-family: inherit; padding-bottom: 4px; }
.gg-coord[data-estado="erro"] { color: #fca5a5; font-size: 12px; font-family: inherit; padding-bottom: 4px; }
.gg-grade { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 10px; }
.gg-dado { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
.gg-dado span { color: var(--gg-muted); font-size: 9px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.gg-dado b {
  color: var(--gg-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11px; font-weight: 600; word-break: break-word;
}
.gg-dado-largo { grid-column: span 2; }
.gg-rodape-cartao {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--gg-line);
  color: var(--gg-muted); font-size: 9.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
}
.gg-rodape-cartao code {
  color: var(--gg-text2); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; font-weight: 500; letter-spacing: 0; text-transform: none; word-break: break-all; text-align: right;
}
.gg-pistas-lista { display: flex; flex-direction: column; gap: 5px; font-size: 11px; color: var(--gg-text2); }
.gg-pista { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.gg-pista b { color: var(--gg-text); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
.gg-pista small { color: var(--gg-muted); font-size: 9.5px; text-align: right; word-break: break-word; }
.gg-pistas-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 7px; }
.gg-tag {
  padding: 1px 6px; border-radius: 5px; border: 1px solid var(--gg-line);
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px; color: var(--gg-text2);
}
.gg-pistas-texto {
  margin: 6px 0 0; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; color: var(--gg-muted); max-height: 52px; overflow: auto; white-space: pre-wrap; word-break: break-word;
}

.gg-banner {
  display: flex; align-items: flex-start; gap: 8px; margin: 0; padding: 8px 10px;
  border-radius: 9px; border: 1px solid var(--gg-line); background: rgba(16, 25, 36, .7);
  color: var(--gg-text2); font-size: 11px; font-weight: 500; line-height: 1.45;
}
.gg-banner::before {
  content: ""; flex: 0 0 auto; width: 6px; height: 6px; margin-top: 5px; border-radius: 50%;
  background: var(--gg-muted);
}
.gg-banner[data-estado="ok"] { border-color: rgba(52, 211, 153, .26); background: rgba(52, 211, 153, .07); color: #b6f0d8; }
.gg-banner[data-estado="ok"]::before { background: var(--gg-accent); box-shadow: 0 0 7px rgba(52, 211, 153, .8); }
.gg-banner[data-estado="info"] { border-color: rgba(124, 196, 255, .26); background: rgba(124, 196, 255, .07); color: #bfdcf8; }
.gg-banner[data-estado="info"]::before { background: var(--gg-blue); }
.gg-banner[data-estado="pausa"] { border-color: rgba(251, 191, 36, .32); background: rgba(251, 191, 36, .08); color: #fde68a; }
.gg-banner[data-estado="pausa"]::before { background: var(--gg-amber); }
.gg-banner[data-estado="off"] { color: var(--gg-muted); }

.gg-estatisticas { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.gg-stat {
  display: flex; flex-direction: column; gap: 1px; min-width: 0; padding: 6px 8px;
  border-radius: 8px; border: 1px solid var(--gg-line); background: rgba(16, 25, 36, .62);
}
.gg-stat span { color: var(--gg-muted); font-size: 8.5px; font-weight: 700; letter-spacing: .07em; text-transform: uppercase; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gg-stat b { color: var(--gg-text); font-size: 13px; font-weight: 700; line-height: 1.25; }
.gg-stat b.gg-ok { color: #8de8bd; }
.gg-stat b.gg-bad { color: #fca5a5; }

/* mapa */
.gg-mapa { padding: 9px; display: flex; flex-direction: column; gap: 8px; }
.gg-mapa canvas {
  display: block; width: 100%; height: auto; aspect-ratio: 480 / 220; border-radius: 9px;
  border: 1px solid var(--gg-line); background: #0a121a;
}
.gg-mapa-rodape { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 2px; flex-wrap: wrap; }
.gg-legenda { color: var(--gg-muted); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 9.5px; word-break: break-word; }
.gg-dist { color: #c9f7e4; font-size: 11px; font-weight: 700; white-space: nowrap; }

/* blocos de texto / diagnóstico */
.gg-pre {
  margin: 0; padding: 8px 9px; border-radius: 8px; border: 1px solid var(--gg-line);
  background: #0a121a; color: #a7bdd3; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 10px; line-height: 1.5; white-space: pre-wrap; word-break: break-word;
  max-height: 170px; overflow: auto;
}
.gg-pre-livre { max-height: none; }
.gg-hist {
  display: flex; flex-direction: column; gap: 4px; max-height: 150px; overflow: auto;
  color: var(--gg-text2); font-size: 10px;
}
.gg-hist > div {
  padding: 5px 8px; border-radius: 6px; border: 1px solid var(--gg-line);
  background: rgba(10, 18, 26, .65); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.gg-rodape {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 8px 14px 10px; border-top: 1px solid var(--gg-line);
  color: var(--gg-muted); font-size: 9.5px; letter-spacing: .02em;
}

.gg-panel::-webkit-scrollbar, .gg-pre::-webkit-scrollbar, .gg-hist::-webkit-scrollbar { width: 8px; height: 8px; }
.gg-panel::-webkit-scrollbar-track, .gg-pre::-webkit-scrollbar-track, .gg-hist::-webkit-scrollbar-track { background: transparent; }
.gg-panel::-webkit-scrollbar-thumb, .gg-pre::-webkit-scrollbar-thumb, .gg-hist::-webkit-scrollbar-thumb {
  background: rgba(148, 163, 184, .24); border-radius: 999px;
}
.gg-panel::-webkit-scrollbar-thumb:hover, .gg-pre::-webkit-scrollbar-thumb:hover, .gg-hist::-webkit-scrollbar-thumb:hover {
  background: rgba(148, 163, 184, .4);
}

@keyframes gg-pop { from { opacity: 0; transform: translateY(-5px) scale(.995); } to { opacity: 1; transform: none; } }
@keyframes gg-hud-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }

/* onboarding (A3): wizard de primeira execucao (3 cartoes) */
.gg-onb {
  position: fixed; inset: 0; z-index: 30; display: flex; align-items: center; justify-content: center;
  padding: 16px; pointer-events: auto; background: rgba(3, 7, 12, .58);
}
.gg-onb-card {
  width: 500px; max-width: calc(100vw - 24px); max-height: calc(100vh - 32px); overflow: auto;
  padding: 16px 18px 14px; border-radius: 16px; border: 1px solid var(--gg-line-forte);
  background: linear-gradient(180deg, rgba(14, 22, 32, .99), rgba(8, 13, 19, .99));
  box-shadow: 0 28px 70px rgba(0, 0, 0, .66), 0 0 0 1px rgba(255, 255, 255, .025) inset;
}
.gg-onb-top { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; }
.gg-onb-titulo { font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--gg-blue); }
.gg-onb-top .gg-selo { margin-left: auto; }
.gg-onb-card .gg-mini { cursor: pointer; }
.gg-onb-card-tit { margin: 0 0 8px; font-size: 17px; font-weight: 700; color: #f2f7fc; }
.gg-onb-card-txt { margin: 0 0 12px; color: var(--gg-text2); font-size: 12.5px; line-height: 1.55; white-space: pre-line; }
.gg-onb-status {
  margin: 0 0 10px; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--gg-line);
  background: rgba(124, 196, 255, .07); color: #b9d6f2; font-size: 11.5px; line-height: 1.45;
}
.gg-onb-status[data-tom="ok"] { color: #8de8bd; border-color: rgba(52, 211, 153, .35); background: rgba(52, 211, 153, .09); }
.gg-onb-status[data-tom="aviso"] { color: #fcd34d; border-color: rgba(251, 191, 36, .38); background: rgba(251, 191, 36, .09); }
.gg-onb-acoes { display: flex; gap: 8px; flex-wrap: wrap; margin: 4px 0 12px; }
.gg-onb-acoes .gg-botao, .gg-onb-nav .gg-botao, .gg-onb-rodape .gg-mini { cursor: pointer; }
.gg-onb-rodape { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding-top: 10px; border-top: 1px solid var(--gg-line); }
.gg-onb-nav { display: inline-flex; gap: 8px; margin-left: auto; }
.gg-idioma { display: inline-flex; align-items: center; }
.gg-idioma select { background: #0d1722; color: #e6edf5; border: 1px solid #223243; border-radius: 6px; padding: 2px 4px; font: inherit; font-size: 11px; cursor: pointer; }
.gg-meta-busca { display: flex; gap: 8px; align-items: center; margin-bottom: 10px; flex-wrap: wrap; }
.gg-meta-busca input[type=search], .gg-meta-busca select { background: #0d1722; color: #e6edf5; border: 1px solid #223243; border-radius: 8px; padding: 6px 8px; font: inherit; }
.gg-meta-busca input[type=search] { flex: 1; min-width: 180px; }
.gg-meta-contagem { font-size: 11px; color: #7b8da2; margin-left: auto; }
.gg-meta-lista { display: grid; gap: 8px; max-height: 360px; overflow: auto; padding-right: 2px; }
.gg-meta-card { background: #0d1722; border: 1px solid #1b2a3a; border-radius: 10px; padding: 10px 12px; }
.gg-meta-top { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.gg-meta-nome { font-weight: 700; color: #e6edf5; }
.gg-meta-tier { font-weight: 800; font-size: 11px; padding: 2px 8px; border-radius: 999px; border: 1px solid #2c4258; color: #cfe0f2; }
.gg-meta-tier[data-tier="S"] { color: #fcd34d; border-color: #7a5b14; }
.gg-meta-tier[data-tier="A"] { color: #6ee7b7; border-color: #1d6b52; }
.gg-meta-linhas { margin-top: 6px; display: grid; gap: 3px; font-size: 12px; color: #a9b8ca; line-height: 1.35; }
.gg-meta-linhas b { color: #cfe0f2; font-weight: 600; }
.gg-meta-dica { color: #fcd34d; }
.gg-quiz { margin-top: 12px; }
.gg-quiz-controles { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 8px 0; }
.gg-quiz-controles label { display: inline-flex; align-items: center; gap: 5px; color: var(--gg-muted); font-size: 10px; font-weight: 600; }
.gg-quiz-controles select { background: #0d1722; color: #e6edf5; border: 1px solid #223243; border-radius: 8px; padding: 5px 7px; font: inherit; font-size: 11px; cursor: pointer; }
.gg-quiz-placar { color: #7b8da2; font-size: 10.5px; margin: 4px 0 2px; }
.gg-quiz-enunciado { margin: 8px 0 4px; color: #e6edf5; font-size: 12px; font-weight: 600; line-height: 1.4; }
.gg-quiz-sub { margin: 0 0 6px; color: #7b8da2; font-size: 10.5px; }
.gg-quiz-opcoes { display: grid; gap: 5px; margin-top: 6px; }
.gg-quiz-opcao { text-align: left; }
.gg-quiz-opcao[data-estado="ok"] { border-color: rgba(52, 211, 153, .6); background: rgba(52, 211, 153, .12); color: #c9f7e4; }
.gg-quiz-opcao[data-estado="erro"] { border-color: rgba(248, 113, 113, .55); background: rgba(248, 113, 113, .1); color: #fca5a5; }
.gg-quiz-acoes { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.gg-quiz-resposta { margin: 6px 0; padding: 7px 9px; border-radius: 8px; border: 1px solid var(--gg-line); background: rgba(16, 25, 36, .62); color: #fcd34d; font-size: 11.5px; line-height: 1.45; }
.gg-quiz-feedback { margin: 6px 0 0; font-size: 11px; font-weight: 600; color: var(--gg-text2); }
.gg-quiz-feedback[data-tom="ok"] { color: #8de8bd; }
.gg-quiz-feedback[data-tom="erro"] { color: #fca5a5; }
@media (prefers-reduced-motion: reduce) {
  .gg-panel, .gg-hud { animation: none; }
  .gg-wrap * { transition: none !important; }
}
@media (max-width: 600px) {
  .gg-grade { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gg-dado-largo { grid-column: span 1; }
  .gg-estatisticas { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gg-presets { grid-template-columns: 1fr; }
  .gg-wrap input[type=range] { width: 110px; }
}
`;
function escaparAtributo(texto) {
    return texto
        .replace(/&/g, "&amp;")
        .replace(/"/g, "&quot;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
}
function htmlRotulo(c, lang) {
    const rotulo = rotuloControleLang(c.id, lang, c.rotulo);
    const detalheTxt = detalheControleLang(c.id, lang, c.detalhe);
    const detalhe = detalheTxt ? `<small class="gg-detalhe">${escaparAtributo(detalheTxt)}</small>` : "";
    return `<span class="gg-rotulo"><span>${escaparAtributo(rotulo)}${c.hotkey ? ` <kbd>${escaparAtributo(c.hotkey)}</kbd>` : ""}</span>${detalhe}</span>`;
}
function htmlOpcoes(c, lang) {
    const mapa = ROTULOS_OPCOES[c.id];
    return (c.opcoes ?? [])
        .map((o) => {
        const pt = mapa?.[o] ?? o;
        return `<option value="${escaparAtributo(o)}">${escaparAtributo(rotuloOpcaoLang(c.id, o, lang, pt))}</option>`;
    })
        .join("");
}
function htmlControle(c, lang) {
    const rotulo = htmlRotulo(c, lang);
    const tip = dicaControleLang(c.id, lang, dicaControle(c.id));
    const title = tip !== "" ? ` title="${escaparAtributo(tip)}"` : "";
    const rotuloBtn = rotuloControleLang(c.id, lang, c.rotulo);
    switch (c.tipo) {
        case "toggle":
            return `<label class="gg-linha gg-linha-toggle" data-linha="${c.id}"${title}>${rotulo}<span class="gg-switch"><input type="checkbox" role="switch" data-controle="${c.id}"><span class="gg-knob" aria-hidden="true"></span></span></label>`;
        case "dropdown":
            return `<label class="gg-linha" data-linha="${c.id}"${title}>${rotulo}<select data-controle="${c.id}">${htmlOpcoes(c, lang)}</select></label>`;
        case "slider":
            return `<label class="gg-linha" data-linha="${c.id}"${title}>${rotulo}<span class="gg-slider-wrap"><input type="range" data-controle="${c.id}" min="${c.min}" max="${c.max}" step="${c.step}"><output data-saida="${c.id}"></output></span></label>`;
        case "keybind":
            return `<div class="gg-linha" data-linha="${c.id}"${title}>${rotulo}<button type="button" class="gg-tecla" data-controle="${c.id}">${rotuloTecla(String(c.padrao ?? ""))}</button></div>`;
        case "button":
            return `<div class="gg-linha gg-linha-acao" data-linha="${c.id}"><button type="button" class="gg-botao" data-controle="${c.id}"${title}>${escaparAtributo(rotuloBtn)}</button></div>`;
    }
}
function htmlControles(itens, lang) {
    if (itens.length === 0)
        return "";
    return `<div class="gg-controles">${itens.map((c) => htmlControle(c, lang)).join("")}</div>`;
}
function htmlAbas(lang) {
    const grupos = BLOCOS_PAINEL.map((b) => {
        const rotuloBloco = lang !== "pt" && b.id === "resolver" ? tt(lang, "ui.resolver") : b.rotulo;
        const botoes = b.abas
            .map((id) => {
            const a = ABAS.find((x) => x.id === id);
            if (!a)
                return "";
            const rotulo = rotuloAbaLang(a.id, lang, ROTULOS_ABAS[a.id]);
            return `<button type="button" class="gg-aba" role="tab" aria-selected="false" data-aba="${a.id}" title="${escaparAtributo(`${rotuloBloco}: ${b.descricao}`)}">${escaparAtributo(rotulo)}</button>`;
        })
            .join("");
        return `<span class="gg-grupo-abas" data-grupo-abas="${b.id}">${botoes}</span>`;
    }).join("");
    const estudo = ABAS.filter((a) => ABAS_ESTUDO.includes(a.id) && !ABAS_AVANCADAS.includes(a.id))
        .map((a) => {
        const titulo = introLang(a.id, lang, INTRO_ABAS[a.id]).titulo;
        return `<button type="button" class="gg-aba" role="tab" aria-selected="false" data-aba="${a.id}" title="${escaparAtributo(titulo)}">${escaparAtributo(rotuloAbaLang(a.id, lang, ROTULOS_ABAS[a.id]))}</button>`;
    })
        .join("");
    const avancadas = ABAS.filter((a) => ABAS_AVANCADAS.includes(a.id))
        .map((a) => `<button type="button" class="gg-aba" role="tab" aria-selected="false" data-aba="${a.id}" title="${escaparAtributo(tt(lang, "ui.abaAvancada"))}">${escaparAtributo(rotuloAbaLang(a.id, lang, ROTULOS_ABAS[a.id]))}</button>`)
        .join("");
    return `${grupos}${estudo !== "" ? `<span class="gg-grupo-abas" data-grupo-estudo>${estudo}</span>` : ""}<span class="gg-grupo-abas gg-grupo-avancado" data-grupo-avancado>${avancadas}</span>`;
}
function htmlIntro(aba, lang) {
    const intro = introLang(aba, lang, INTRO_ABAS[aba]);
    const nota = notaLang(aba, lang, NOTAS_ABA[aba]);
    return `<header class="gg-intro"><h2 class="gg-bloco-nome">${escaparAtributo(intro.titulo)}</h2><p class="gg-bloco-desc">${escaparAtributo(intro.descricao)}</p><p class="gg-nota-aba">${escaparAtributo(nota)}</p></header>`;
}
function htmlMeta(lang) {
    const opcoesTier = TIERS_META.map((tier) => `<option value="${tier}">${tier}</option>`).join("");
    const opcoesModo = MODOS_QUIZ.map((m) => `<option value="${m}">${escaparAtributo(tt(lang, m === "flashcard" ? "quiz.modo.flashcard" : "quiz.modo.multipla"))}</option>`).join("");
    const opcoesCampo = [
        `<option value="aleatoria">${escaparAtributo(tt(lang, "quiz.campo.aleatoria"))}</option>`,
        ...CAMPOS_PISTA_QUIZ.map((c) => `<option value="${c}">${escaparAtributo(tt(lang, `meta.${c}`))}</option>`),
    ].join("");
    return `<div class="gg-meta-busca">
  <input type="search" data-meta-busca placeholder="${escaparAtributo(tt(lang, "meta.buscaPlaceholder"))}" aria-label="${escaparAtributo(tt(lang, "meta.buscaAria"))}">
  <select data-meta-tier aria-label="${escaparAtributo(tt(lang, "meta.filtroTier"))}"><option value="todos">${escaparAtributo(tt(lang, "meta.todos"))}</option>${opcoesTier}</select>
  <span class="gg-meta-contagem" data-meta-contagem></span>
</div>
<div class="gg-meta-lista" data-meta-lista></div>
<div class="gg-cartao gg-quiz" data-quiz>
  <div class="gg-cartao-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "quiz.titulo"))}</span>
    <span class="gg-selo" data-quiz-selo></span>
  </div>
  <p class="gg-nota-rodape">${escaparAtributo(tt(lang, "quiz.descricao"))}</p>
  <div class="gg-quiz-controles">
    <label>${escaparAtributo(tt(lang, "quiz.modo"))} <select data-quiz-modo>${opcoesModo}</select></label>
    <label>${escaparAtributo(tt(lang, "quiz.campo"))} <select data-quiz-campo>${opcoesCampo}</select></label>
    <button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="iniciar">${escaparAtributo(tt(lang, "quiz.iniciar"))}</button>
  </div>
  <div class="gg-quiz-placar" data-quiz-placar></div>
  <div data-quiz-corpo></div>
  <p class="gg-nota-rodape">${escaparAtributo(tt(lang, "quiz.atalhos"))}</p>
</div>`;
}
function htmlExtrasAntes(aba, lang) {
    switch (aba) {
        case "locator":
            return `<div class="gg-cartao gg-resumo" data-resumo>
  <div class="gg-resumo-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.ultimaResolucao"))}</span>
    <span class="gg-resumo-cab-dir"><span class="gg-selo" data-resumo-fonte>—</span><button type="button" class="gg-mini" data-copiar-coord title="${escaparAtributo(tt(lang, "ui.copiarCoordTitle"))}" disabled>${escaparAtributo(tt(lang, "ui.copiar"))}</button></span>
  </div>
  <div class="gg-coord" data-resumo-coord data-estado="neutro">${escaparAtributo(tt(lang, "ui.aguardandoPano"))}</div>
  <div class="gg-grade">
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.pais"))}</span><b data-resumo-pais>—</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.onde"))}</span><b data-resumo-onde>—</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.confianca"))}</span><b data-resumo-conf>—</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.palpite"))}</span><b data-resumo-palpite>—</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.distancia"))}</span><b data-resumo-dist>—</b></div>
    <div class="gg-dado"><span>${escaparAtributo(tt(lang, "ui.latencia"))}</span><b data-resumo-latencia>—</b></div>
  </div>
  <div class="gg-rodape-cartao"><span>${escaparAtributo(tt(lang, "ui.pano"))}</span><code data-resumo-pano>—</code></div>
</div>
<div class="gg-cartao" data-pistas-card>
  <div class="gg-cartao-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.pistasTitulo"))}</span>
    <span class="gg-selo" data-pistas-selo>—</span>
  </div>
  <div class="gg-pistas-lista" data-pistas-lista><span class="gg-nota-rodape">${escaparAtributo(tt(lang, "ui.pistasVazio"))}</span></div>
  <div class="gg-pistas-tags" data-pistas-tags></div>
  <pre class="gg-pistas-texto" data-pistas-texto style="display:none"></pre>
</div>
<div class="gg-cartao" data-ia-card>
  <div class="gg-cartao-cab">
    <span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.iaTitulo"))}</span>
    <span class="gg-selo" data-ia-selo>—</span>
  </div>
  <div class="gg-pistas-lista" data-ia-lista><span class="gg-nota-rodape">${escaparAtributo(tt(lang, "ui.iaVazio"))}</span></div>
  <div class="gg-rodape-cartao"><span data-ia-modelo>—</span><span data-ia-tempo></span></div>
</div>`;
        case "mapa":
            return `<div class="gg-cartao gg-mapa"><canvas width="480" height="220" data-canvas></canvas><div class="gg-mapa-rodape"><span class="gg-legenda" data-legenda>${escaparAtributo(tt(lang, "ui.legenda", { real: "—", palpite: "—" }))}</span><strong class="gg-dist" data-dist>${escaparAtributo(tt(lang, "ui.distLine", { dist: "—" }))}</strong></div></div>`;
        case "auto":
            return `<p class="gg-banner" data-auto data-estado="off">${escaparAtributo(tt(lang, "ui.autoOffBanner"))}</p>`;
        case "play":
            return `<p class="gg-banner" data-play data-estado="off">${escaparAtributo(tt(lang, "ui.autoplayOff"))}</p>
<div class="gg-estatisticas" data-play-stats style="display:none">
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statPartidas"))}</span><b data-play-partidas>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statVitorias"))}</span><b class="gg-ok" data-play-vitorias>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statDerrotas"))}</span><b class="gg-bad" data-play-derrotas>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statEmpates"))}</span><b data-play-empates>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statWinrate"))}</span><b data-play-winrate>—</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statUltimaHora"))}</span><b data-play-hora>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statSequencia"))}</span><b data-play-sequencia>0</b></div>
  <div class="gg-stat"><span>${escaparAtributo(tt(lang, "ui.statCliques"))}</span><b data-play-cliques>0</b></div>
</div>`;
        case "custom":
            return `<p class="gg-banner" data-custom data-estado="off">${escaparAtributo(tt(lang, "ui.customOff"))}</p>`;
        case "meta":
            return htmlMeta(lang);
        default:
            return "";
    }
}
function htmlExtrasDepois(aba, lang) {
    switch (aba) {
        case "human":
            return `<p class="gg-nota-rodape">${escaparAtributo(tt(lang, "ui.humanNota"))}</p>`;
        case "play":
            return `<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.partidaAtual"))}</span></div><pre class="gg-pre gg-pre-livre" data-jogo>${escaparAtributo(tt(lang, "ui.partidaAguardando"))}</pre></div>`;
        case "diag":
            return `<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.estadoCore"))}</span><button type="button" class="gg-botao gg-botao-destaque gg-botao-mini" data-copiar-diag title="${escaparAtributo(tt(lang, "ui.copiarDiagTitle"))}">${escaparAtributo(tt(lang, "ui.copiarDiag"))}</button></div><pre class="gg-pre" data-diag>diag: —</pre></div>
<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.inspecao"))}</span></div><pre class="gg-pre" data-inspecao>${escaparAtributo(tt(lang, "ui.inspecaoVazia"))}</pre></div>
<div class="gg-cartao"><div class="gg-cartao-cab"><span class="gg-cartao-titulo">${escaparAtributo(tt(lang, "ui.historicoRecente"))}</span></div><div class="gg-hist" data-hist>${escaparAtributo(tt(lang, "ui.historicoVazio"))}</div></div>`;
        case "cfg":
            return `<p class="gg-nota-rodape" data-nota-cfg>${escaparAtributo(tt(lang, "ui.cfgNota"))}</p>`;
        default:
            return "";
    }
}
function htmlSecao(aba, lang) {
    const todos = CONTROLES.filter((c) => c.aba === aba);
    const basicos = todos.filter((c) => controleEhBasico(c.id));
    const avancados = todos.filter((c) => !controleEhBasico(c.id));
    const grupos = [];
    if (basicos.length > 0)
        grupos.push(htmlControles(basicos, lang));
    if (avancados.length > 0) {
        const divisor = basicos.length > 0 ? `<div class="gg-divisor">${escaparAtributo(tt(lang, "ui.avancado"))}</div>` : "";
        grupos.push(`<div class="gg-bloco-avancado" data-grupo-controles-avancado style="display:none">${divisor}${htmlControles(avancados, lang)}</div>`);
    }
    return `<section class="gg-secao" role="tabpanel" data-painel="${aba}" aria-hidden="true" style="display:none">${htmlIntro(aba, lang)}${htmlExtrasAntes(aba, lang)}${grupos.join("")}${htmlExtrasDepois(aba, lang)}</section>`;
}
function htmlHud(lang) {
    const linha1 = tt(lang, "hud.linha1", { pano: "—", rodada: "—", total: "—", pais: "—" });
    const linha2 = tt(lang, "hud.aguardando");
    return `<div class="gg-hud" data-hud style="display:none">
      <div class="gg-hud-main">
        <span class="gg-hud-dot" aria-hidden="true"></span>
        <div class="gg-hud-text">
          <div class="gg-hud-l1" data-hud-l1>${escaparAtributo(linha1)}</div>
          <div class="gg-hud-l2" data-hud-l2>${escaparAtributo(linha2)}</div>
        </div>
      </div>
      <div class="gg-pais-card" data-pais-card style="display:none"></div>
      <div class="gg-dica" data-dica style="display:none"></div>
      <div class="gg-evento" data-hud-evento data-tom="info" style="display:none"></div>
    </div>`;
}
function htmlPresets(lang) {
    return PRESETS.map((p) => {
        const sub = presetTextoLang(p.id, "subtitulo", lang, p.subtitulo);
        const desc = presetTextoLang(p.id, "descricao", lang, p.descricao);
        return `<button type="button" class="gg-preset" data-preset="${p.id}" aria-pressed="false" title="${escaparAtributo(`${p.rotulo}: ${desc}`)}"><span class="gg-preset-topo"><span class="gg-preset-nome">${escaparAtributo(p.rotulo)}</span>${SVG_CHECK}</span>${sub ? `<span class="gg-preset-sub">${escaparAtributo(sub)}</span>` : ""}</button>`;
    }).join("");
}
function htmlOnboarding(lang) {
    return `<div class="gg-onb" data-onb style="display:none" role="dialog" aria-modal="true" aria-label="${escaparAtributo(tt(lang, "onb.titulo"))}">
  <section class="gg-onb-card">
    <div class="gg-onb-top">
      <span class="gg-onb-titulo">${escaparAtributo(tt(lang, "onb.titulo"))}</span>
      <span class="gg-selo" data-onb-passo></span>
      <button type="button" class="gg-mini" data-onb-fechar aria-label="${escaparAtributo(tt(lang, "onb.fechar"))}">×</button>
    </div>
    <h3 class="gg-onb-card-tit" data-onb-card-titulo></h3>
    <p class="gg-onb-card-txt" data-onb-card-texto></p>
    <p class="gg-onb-status" data-onb-steam style="display:none"></p>
    <p class="gg-onb-status" data-onb-update style="display:none"></p>
    <div class="gg-onb-acoes" data-onb-acoes style="display:none">
      <button type="button" class="gg-botao" data-onb-extensao>${escaparAtributo(tt(lang, "onb.cartao3.extensao"))}</button>
      <button type="button" class="gg-botao" data-onb-update-btn>${escaparAtributo(tt(lang, "onb.cartao3.update"))}</button>
    </div>
    <div class="gg-onb-rodape">
      <button type="button" class="gg-mini" data-onb-pular>${escaparAtributo(tt(lang, "onb.pular"))}</button>
      <span class="gg-onb-nav">
        <button type="button" class="gg-botao" data-onb-anterior>${escaparAtributo(tt(lang, "onb.anterior"))}</button>
        <button type="button" class="gg-botao gg-botao-destaque" data-onb-proximo>${escaparAtributo(tt(lang, "onb.proximo"))}</button>
      </span>
    </div>
  </section>
</div>`;
}
function htmlPainel(lang) {
    const abasHtml = htmlAbas(lang);
    const corpoHtml = ABAS.map((a) => htmlSecao(a.id, lang)).join("");
    const presetsHtml = htmlPresets(lang);
    const [hudHtml] = [htmlHud(lang)];
    return `${hudHtml}
    <div class="gg-panel" data-painel style="display:none" role="dialog" aria-label="GeoGuessr Menu">
      <div class="gg-topo">
        <div class="gg-cab">
          <span class="gg-marca" aria-hidden="true">${SVG_LOGO}</span>
          <span class="gg-marca-txt">
            <span class="gg-titulo" title="${escaparAtributo(tt(lang, "ui.tituloTitle"))}">GeoGuessr Menu</span>
            <span class="gg-subtitulo">${escaparAtributo(tt(lang, "ui.subtitulo"))}</span>
          </span>
          <span class="gg-status" data-status data-variante="neutro" role="status" title="${escaparAtributo(tt(lang, "ui.statusTitle"))}">${escaparAtributo(tt(lang, "status.aguardando"))}</span>
          <span class="gg-idioma"><select data-idioma title="${escaparAtributo(tt(lang, "ui.idiomaTitle"))}" aria-label="${escaparAtributo(tt(lang, "ui.idiomaAria"))}">${IDIOMAS.map((id) => `<option value="${id}"${lang === id ? " selected" : ""}>${id.toUpperCase()}</option>`).join("")}</select></span>
          <button type="button" class="gg-btn gg-pausa" data-acao="pausa" title="${escaparAtributo(tt(lang, "ui.pausaTitle"))}" style="display:none">${escaparAtributo(tt(lang, "ui.pausar"))}</button>
          <button type="button" class="gg-icone gg-kill" data-acao="kill" title="${escaparAtributo(tt(lang, "ui.killBtn", { tecla: "F9" }))}" aria-label="${escaparAtributo(tt(lang, "ui.killBtn", { tecla: "F9" }))}">${SVG_POWER}</button>
          <button type="button" class="gg-icone" data-acao="fechar" title="${escaparAtributo(tt(lang, "ui.fecharBtn", { tecla: "RShift" }))}" aria-label="${escaparAtributo(tt(lang, "ui.fecharBtn", { tecla: "RShift" }))}">×</button>
        </div>
        <div class="gg-modos">
          <div class="gg-micro">${escaparAtributo(tt(lang, "ui.modo"))}</div>
          <div class="gg-presets" role="group" aria-label="${escaparAtributo(tt(lang, "ui.presetsAria"))}">${presetsHtml}</div>
          <p class="gg-preset-desc" data-preset-desc>—</p>
        </div>
        <div class="gg-abas" data-abas role="tablist" aria-label="${escaparAtributo(tt(lang, "ui.abasAria"))}">${abasHtml}<label class="gg-avancado" title="${escaparAtributo(tt(lang, "ui.avancadoTitle"))}"><span class="gg-switch gg-switch-mini"><input type="checkbox" data-toggle-avancado><span class="gg-knob" aria-hidden="true"></span></span>${escaparAtributo(tt(lang, "ui.avancado"))}</label></div>
      </div>
      <div class="gg-corpo">${corpoHtml}</div>
      <div class="gg-rodape" data-hint-atalhos>${escaparAtributo(tt(lang, "ui.hint", { hotkey: "RShift", kill: "F9" }))}</div>
    </div>
    ${htmlOnboarding(lang)}`;
}
export function criarUi(doc, acoes, configInicial) {
    const host = doc.createElement("div");
    host.id = gerarIdHost();
    host.setAttribute("data-gg-host", "1");
    host.style.cssText =
        "all: initial; position: fixed; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647;";
    const shadow = host.attachShadow({ mode: "closed" });
    const style = doc.createElement("style");
    style.textContent = CSS;
    shadow.appendChild(style);
    const wrap = doc.createElement("div");
    wrap.className = "gg-wrap";
    let idiomaRenderizado = langDe(configInicial);
    wrap.innerHTML = htmlPainel(idiomaRenderizado);
    shadow.appendChild(wrap);
    const destino = doc.body ?? doc.documentElement;
    destino.appendChild(host);
    let anexado = true;
    let abaAtiva = "locator";
    let painelAberto = false;
    let removido = false;
    let capturando = null;
    let inspecaoTexto = "inspeção: —";
    let ultimoEstado = null;
    let ultimaConfig = configInicial;
    let ultimosExtras = {};
    let modoAvancado = false;
    let dicaMostrada = false;
    let dicaTimer = null;
    let eventoHudTimer = null;
    let ultimoEventoHudSeq = 0;
    let copiarTimer = null;
    let onbCartao = 0;
    let onbConcluido = false;
    let quizModo = "multipla";
    let quizCampo = "aleatoria";
    let quizEstado = criarEstadoQuiz();
    let quizPergunta = null;
    let quizRespondida = null;
    let quizRevelado = false;
    let quizAvaliado = false;
    let quizAcertou = null;
    function q(seletor) {
        return shadow.querySelector(seletor);
    }
    function setTexto(seletor, valor) {
        const el = q(seletor);
        if (el)
            el.textContent = valor;
    }
    function setDisplay(seletor, visivel) {
        const el = q(seletor);
        if (el)
            el.style.display = visivel ? "block" : "none";
    }
    function sincronizarControles(config) {
        for (const c of CONTROLES) {
            if (c.tipo === "button")
                continue;
            const el = q(`[data-controle="${c.id}"]`);
            if (!el)
                continue;
            const focado = shadow.activeElement === el;
            const valor = lerControle(config, c.id);
            switch (c.tipo) {
                case "toggle": {
                    const input = el;
                    if (!focado)
                        input.checked = valor === true;
                    break;
                }
                case "dropdown": {
                    const select = el;
                    if (!focado)
                        select.value = String(valor ?? "");
                    break;
                }
                case "slider": {
                    const input = el;
                    if (!focado)
                        input.value = String(valor ?? "");
                    const out = q(`[data-saida="${c.id}"]`);
                    if (out)
                        out.textContent = `${String(valor ?? "")}${c.unidade ? ` ${c.unidade}` : ""}`;
                    break;
                }
                case "keybind": {
                    if (!capturando || capturando.id !== c.id)
                        el.textContent = rotuloTecla(String(valor ?? ""));
                    break;
                }
            }
        }
        const lang = langDe(config);
        const notaCfg = q("[data-nota-cfg]");
        if (notaCfg) {
            notaCfg.textContent = tt(lang, "ui.cfgNotaLonga", {
                hotkey: rotuloTecla(config.cfg.hotkey),
                kill: rotuloTecla(config.cfg.kill),
            });
        }
        const hint = q("[data-hint-atalhos]");
        if (hint) {
            hint.textContent = tt(lang, "ui.hint", {
                hotkey: rotuloTecla(config.cfg.hotkey),
                kill: rotuloTecla(config.cfg.kill),
            });
        }
        const killBtn = q('[data-acao="kill"]');
        if (killBtn) {
            const rotuloKill = tt(lang, "ui.killBtn", { tecla: rotuloTecla(config.cfg.kill) });
            killBtn.title = rotuloKill;
            killBtn.setAttribute("aria-label", rotuloKill);
        }
        const fecharBtn = q('[data-acao="fechar"]');
        if (fecharBtn) {
            const rotuloFechar = tt(lang, "ui.fecharBtn", { tecla: rotuloTecla(config.cfg.hotkey) });
            fecharBtn.title = rotuloFechar;
            fecharBtn.setAttribute("aria-label", rotuloFechar);
        }
    }
    function renderizarMeta(config) {
        const lista = q("[data-meta-lista]");
        if (!lista)
            return;
        const lang = langDe(config);
        const buscaEl = q("[data-meta-busca]");
        const tierEl = q("[data-meta-tier]");
        const busca = buscaEl?.value ?? "";
        const tierBruto = tierEl?.value ?? "todos";
        const tier = TIERS_META.includes(tierBruto) ? tierBruto : "todos";
        const itens = buscarPaisesMeta(busca, tier);
        setTexto("[data-meta-contagem]", tt(lang, "meta.contagem", { n: itens.length, total: PAISES_META.length }));
        if (itens.length === 0) {
            lista.innerHTML = `<p class="gg-nota-rodape">${escaparAtributo(tt(lang, "meta.vazio"))}</p>`;
            return;
        }
        const linha = (rotulo, valor) => `<div><b>${escaparAtributo(rotulo)}:</b> ${escaparAtributo(valor)}</div>`;
        lista.innerHTML = itens
            .map((p) => {
            const direcao = tt(lang, p.direcao === "esquerda" ? "meta.esquerda" : "meta.direita");
            return `<article class="gg-meta-card" data-pais="${escaparAtributo(p.id)}">
  <div class="gg-meta-top"><span class="gg-meta-nome">${escaparAtributo(nomePaisMeta(p, lang))}</span><span class="gg-meta-tier" data-tier="${p.tier}">${p.tier}</span></div>
  <div class="gg-meta-linhas">
    ${linha(tt(lang, "meta.continente"), textoMeta(p.continente, lang))}
    ${linha(tt(lang, "meta.direcao"), direcao)}
    ${linha(tt(lang, "meta.placas"), textoMeta(p.placas, lang))}
    ${linha(tt(lang, "meta.paisagem"), textoMeta(p.paisagem, lang))}
    ${linha(tt(lang, "meta.bollards"), textoMeta(p.bollards, lang))}
    ${linha(tt(lang, "meta.linhas"), textoMeta(p.linhas, lang))}
    <div class="gg-meta-dica"><b>${escaparAtributo(tt(lang, "meta.dica"))}:</b> ${escaparAtributo(textoMeta(p.dica, lang))}</div>
  </div>
</article>`;
        })
            .join("");
    }
    function renderizarCardPais(estado, config, lang) {
        const card = q("[data-pais-card]");
        if (!card)
            return;
        const r = estado.resposta;
        const pais = r && r.ok && r.pais ? paisMetaPorId(r.pais) : null;
        const visivel = estado.ativo &&
            !estado.morto &&
            config.loc.hud &&
            config.cfg.card !== false &&
            pais !== null;
        if (!visivel || !pais) {
            card.style.display = "none";
            card.innerHTML = "";
            return;
        }
        const direcao = tt(lang, pais.direcao === "esquerda" ? "meta.esquerda" : "meta.direita");
        const linha = (rotulo, valor) => `<div><b>${escaparAtributo(rotulo)}:</b> ${escaparAtributo(valor)}</div>`;
        card.innerHTML = `<div class="gg-pais-cab"><span class="gg-pais-nome">${escaparAtributo(nomePaisMeta(pais, lang))}</span><span class="gg-pais-tier" data-tier="${pais.tier}">${pais.tier}</span><span class="gg-pais-cont">${escaparAtributo(textoMeta(pais.continente, lang))}</span></div>
<div class="gg-pais-linhas">
  ${linha(tt(lang, "meta.placas"), textoMeta(pais.placas, lang))}
  ${linha(tt(lang, "meta.direcao"), direcao)}
  ${linha(tt(lang, "meta.bollards"), textoMeta(pais.bollards, lang))}
  <div class="gg-pais-dica"><b>${escaparAtributo(tt(lang, "meta.dica"))}:</b> ${escaparAtributo(textoMeta(pais.dica, lang))}</div>
</div>`;
        card.style.display = "flex";
    }
    function lerSelecaoQuiz() {
        const modoEl = q("[data-quiz-modo]");
        if (modoEl && MODOS_QUIZ.includes(modoEl.value))
            quizModo = modoEl.value;
        const campoEl = q("[data-quiz-campo]");
        if (campoEl) {
            const v = campoEl.value;
            if (v === "aleatoria")
                quizCampo = "aleatoria";
            else if (CAMPOS_PISTA_QUIZ.includes(v))
                quizCampo = v;
        }
    }
    function renderizarQuiz(config) {
        const corpo = q("[data-quiz-corpo]");
        if (!corpo)
            return;
        const lang = langDe(config);
        const modoEl = q("[data-quiz-modo]");
        if (modoEl)
            modoEl.value = quizModo;
        const campoEl = q("[data-quiz-campo]");
        if (campoEl)
            campoEl.value = quizCampo;
        const modoAtivo = quizPergunta?.modo ?? quizModo;
        setTexto("[data-quiz-selo]", tt(lang, modoAtivo === "flashcard" ? "quiz.modo.flashcard" : "quiz.modo.multipla"));
        setTexto("[data-quiz-placar]", tt(lang, "quiz.placar", {
            acertos: quizEstado.acertos,
            total: quizEstado.total,
            sequencia: quizEstado.sequencia,
            melhor: quizEstado.melhorSequencia,
        }));
        const pergunta = quizPergunta;
        if (!pergunta) {
            corpo.innerHTML = `<p class="gg-nota-rodape" data-quiz-vazio>${escaparAtributo(tt(lang, "quiz.vazio"))}</p>`;
            return;
        }
        if (pergunta.modo === "flashcard") {
            const partes = [
                `<p class="gg-quiz-sub">${escaparAtributo(tt(lang, "quiz.perguntaFlash"))}</p>`,
                `<div class="gg-quiz-enunciado">${escaparAtributo(pergunta.enunciado)}</div>`,
            ];
            if (!quizRevelado) {
                partes.push(`<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="revelar">${escaparAtributo(tt(lang, "quiz.revelar"))}</button></div>`);
            }
            else {
                partes.push(`<div class="gg-quiz-resposta">${escaparAtributo(pergunta.resposta)}</div>`);
                if (!quizAvaliado) {
                    partes.push(`<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini" data-quiz-acao="acertei">${escaparAtributo(tt(lang, "quiz.acertei"))}</button><button type="button" class="gg-botao gg-botao-mini" data-quiz-acao="errei">${escaparAtributo(tt(lang, "quiz.errei"))}</button></div>`);
                }
                else {
                    const ok = quizAcertou === true;
                    partes.push(`<p class="gg-quiz-feedback" data-quiz-feedback data-tom="${ok ? "ok" : "erro"}">${escaparAtributo(tt(lang, ok ? "quiz.correto" : "quiz.errei"))}</p>`);
                    partes.push(`<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="proxima">${escaparAtributo(tt(lang, "quiz.proxima"))}</button></div>`);
                }
            }
            corpo.innerHTML = partes.join("");
            return;
        }
        const partes = [
            `<p class="gg-quiz-sub">${escaparAtributo(tt(lang, "quiz.pergunta"))}</p>`,
            `<div class="gg-quiz-enunciado">${escaparAtributo(pergunta.enunciado)}</div>`,
        ];
        const opcoes = [];
        for (let i = 0; i < pergunta.opcoes.length; i++) {
            const texto = pergunta.opcoes[i] ?? "";
            let estado = "";
            if (quizRespondida !== null) {
                if (i === pergunta.indiceCorreto)
                    estado = "ok";
                else if (i === quizRespondida)
                    estado = "erro";
            }
            opcoes.push(`<button type="button" class="gg-botao gg-quiz-opcao" data-quiz-opcao="${i}"${estado ? ` data-estado="${estado}"` : ""}>${i + 1}. ${escaparAtributo(texto)}</button>`);
        }
        partes.push(`<div class="gg-quiz-opcoes">${opcoes.join("")}</div>`);
        if (quizRespondida !== null) {
            const ok = quizAcertou === true;
            partes.push(`<p class="gg-quiz-feedback" data-quiz-feedback data-tom="${ok ? "ok" : "erro"}">${escaparAtributo(ok ? tt(lang, "quiz.correto") : tt(lang, "quiz.incorreto", { resposta: pergunta.resposta }))}</p>`);
            partes.push(`<div class="gg-quiz-acoes"><button type="button" class="gg-botao gg-botao-mini gg-botao-destaque" data-quiz-acao="proxima">${escaparAtributo(tt(lang, "quiz.proxima"))}</button></div>`);
        }
        corpo.innerHTML = partes.join("");
    }
    function iniciarDesafioQuiz(config) {
        lerSelecaoQuiz();
        const lang = langDe(config);
        const anterior = quizPergunta?.paisId ?? null;
        let pais = sortearPaisQuiz(PAISES_META);
        if (pais && anterior !== null && pais.id === anterior && PAISES_META.length > 1) {
            pais = sortearPaisQuiz(PAISES_META.filter((p) => p.id !== anterior)) ?? pais;
        }
        quizRespondida = null;
        quizRevelado = false;
        quizAvaliado = false;
        quizAcertou = null;
        if (!pais) {
            quizPergunta = null;
        }
        else {
            const campo = quizCampo === "aleatoria" ? undefined : quizCampo;
            quizPergunta = gerarPerguntaQuiz(pais, PAISES_META, lang, quizModo, Math.random, campo);
        }
        renderizarQuiz(config);
    }
    function responderQuiz(indice, config) {
        const pergunta = quizPergunta;
        if (!pergunta || pergunta.modo !== "multipla" || quizRespondida !== null)
            return;
        if (!Number.isInteger(indice) || indice < 0 || indice >= pergunta.opcoes.length)
            return;
        const ok = verificarRespostaQuiz(pergunta, indice);
        quizEstado = atualizarPlacarQuiz(quizEstado, ok);
        quizRespondida = indice;
        quizAcertou = ok;
        renderizarQuiz(config);
    }
    function avaliarFlashcardQuiz(acertou, config) {
        const pergunta = quizPergunta;
        if (!pergunta || pergunta.modo !== "flashcard" || !quizRevelado || quizAvaliado)
            return;
        quizEstado = atualizarPlacarQuiz(quizEstado, acertou);
        quizAvaliado = true;
        quizAcertou = acertou;
        renderizarQuiz(config);
    }
    function traduzirQuizAtual(lang) {
        const pergunta = quizPergunta;
        if (!pergunta)
            return;
        const pais = paisMetaPorId(pergunta.paisId);
        if (!pais)
            return;
        const campo = pergunta.campo === "nome" ? undefined : pergunta.campo;
        quizPergunta = gerarPerguntaQuiz(pais, PAISES_META, lang, pergunta.modo, Math.random, campo);
        quizRespondida = null;
        quizRevelado = false;
        quizAvaliado = false;
        quizAcertou = null;
    }
    function trocarIdiomaRender(lang) {
        if (capturando)
            cancelarCaptura();
        const estadoAnterior = ultimoEstado;
        const configAnterior = ultimaConfig;
        const extrasAnteriores = ultimosExtras;
        const painelEstavaAberto = painelAberto;
        traduzirQuizAtual(lang);
        wrap.innerHTML = htmlPainel(lang);
        idiomaRenderizado = lang;
        setDisplay("[data-painel]", painelEstavaAberto);
        aplicarModoAvancado();
        abrirAba(abaAtiva);
        sincronizarControles(configAnterior);
        const sel = q("[data-idioma]");
        if (sel)
            sel.value = lang;
        renderizarMeta(configAnterior);
        renderizarQuiz(configAnterior);
        if (estadoAnterior) {
            atualizarResumo(estadoAnterior, configAnterior, extrasAnteriores);
            renderizarCardPais(estadoAnterior, configAnterior, lang);
        }
        atualizarOnboarding(configAnterior, extrasAnteriores);
    }
    function desenharMapa(canvas, estado, config) {
        const ctx = canvas.getContext("2d");
        if (!ctx)
            return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = "#0a121a";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#15212d";
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x + 0.5, 0);
            ctx.lineTo(x + 0.5, h);
            ctx.stroke();
        }
        for (let y = 0; y < h; y += 40) {
            ctx.beginPath();
            ctx.moveTo(0, y + 0.5);
            ctx.lineTo(w, y + 0.5);
            ctx.stroke();
        }
        ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
        const r = estado.resposta;
        const real = r && r.ok && r.lat !== null && r.lng !== null ? { lat: r.lat, lng: r.lng } : null;
        const palpite = estado.palpite
            ? { lat: estado.palpite.lat, lng: estado.palpite.lng }
            : null;
        let centro = null;
        if (real && palpite) {
            const dLng = normalizarLng(palpite.lng - real.lng);
            centro = { lat: (real.lat + palpite.lat) / 2, lng: normalizarLng(real.lng + dLng / 2) };
        }
        else {
            centro = real ?? palpite;
        }
        if (!centro) {
            ctx.fillStyle = "#7b8da2";
            ctx.textAlign = "center";
            ctx.fillText(tt(langDe(config), "ui.semCoordenada"), w / 2, h / 2);
            return;
        }
        const opcoes = {
            centroLat: centro.lat,
            centroLng: centro.lng,
            zoom: config.map.zoom,
            largura: w,
            altura: h,
        };
        const limitar = (p) => ({
            x: Math.min(w - 12, Math.max(12, p.x)),
            y: Math.min(h - 12, Math.max(12, p.y)),
        });
        const pr = real ? limitar(projetarMercator(real.lat, real.lng, opcoes)) : null;
        const pp = palpite ? limitar(projetarMercator(palpite.lat, palpite.lng, opcoes)) : null;
        if (pr && pp && config.map.line) {
            ctx.save();
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.moveTo(pr.x, pr.y);
            ctx.lineTo(pp.x, pp.y);
            ctx.stroke();
            ctx.restore();
        }
        const marcador = (p, estilo, cor) => {
            ctx.save();
            ctx.strokeStyle = cor;
            ctx.fillStyle = cor;
            ctx.lineWidth = 1.8;
            if (estilo === "circle") {
                ctx.beginPath();
                ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
                ctx.stroke();
                ctx.globalAlpha = 0.22;
                ctx.fill();
            }
            else if (estilo === "pin") {
                ctx.beginPath();
                ctx.arc(p.x, p.y - 7, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(p.x - 4, p.y - 3.5);
                ctx.lineTo(p.x, p.y + 4.5);
                ctx.lineTo(p.x + 4, p.y - 3.5);
                ctx.closePath();
                ctx.fill();
            }
            else {
                ctx.beginPath();
                ctx.moveTo(p.x - 8, p.y);
                ctx.lineTo(p.x + 8, p.y);
                ctx.moveTo(p.x, p.y - 8);
                ctx.lineTo(p.x, p.y + 8);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        };
        const rotulo = (p, nome, cor, dy) => {
            ctx.fillStyle = cor;
            ctx.textAlign = "left";
            ctx.fillText(nome, p.x + 11, Math.min(h - 4, Math.max(10, p.y + dy)));
        };
        if (config.map.marker) {
            const lang = langDe(config);
            if (pr)
                marcador(pr, config.map.style, "#34d399");
            if (pp)
                marcador(pp, config.map.style, "#fbbf24");
            if (pr)
                rotulo(pr, tt(lang, "ui.real"), "#6ee7b7", -8);
            if (pp)
                rotulo(pp, tt(lang, "ui.palpiteLower"), "#fcd34d", 16);
        }
        if (real && palpite && pr && pp && config.map.dist) {
            ctx.fillStyle = "#a9b8ca";
            ctx.textAlign = "left";
            ctx.fillText(formatarDistancia(haversineM(real, palpite)), 10, h - 10);
        }
    }
    function atualizarMapa(estado, config) {
        const canvas = q("[data-canvas]");
        if (!canvas)
            return;
        desenharMapa(canvas, estado, config);
        const r = estado.resposta;
        const realTxt = r && r.ok && r.lat !== null && r.lng !== null
            ? formatarCoord(r.lat, r.lng, config.loc.decimals)
            : "—";
        const palpiteTxt = estado.palpite
            ? formatarCoord(estado.palpite.lat, estado.palpite.lng, config.loc.decimals)
            : "—";
        const lang = langDe(config);
        setTexto("[data-legenda]", tt(lang, "ui.legenda", { real: realTxt, palpite: palpiteTxt }));
        setTexto("[data-dist]", tt(lang, "ui.distLine", { dist: formatarDistancia(distanciaPalpiteM(estado)) }));
    }
    function atualizarDiag(estado, config, extras) {
        const lang = langDe(config);
        const r = estado.resposta;
        const auto = estado.ultimaAuto;
        const respostaTxt = r
            ? r.ok
                ? tt(lang, "diagui.respostaOk", {
                    coord: formatarCoord(r.lat ?? Number.NaN, r.lng ?? Number.NaN, config.loc.decimals),
                    fonte: rotuloFonte(r.fonte),
                    latencia: formatarLatencia(r.latencia_ms),
                    conf: (r.confianca ?? 0).toFixed(2),
                })
                : tt(lang, "diagui.respostaErro", { erro: r.erro ?? "—" })
            : "—";
        const linhas = [
            resumoVersoes(),
            resumoAsar(),
            `Steam AppID ${STEAM_APPID}`,
            resumoContadores(estado, lang),
            tt(lang, "diagui.status", { status: estado.status, ativo: estado.ativo, morto: estado.morto }),
            tt(lang, "diagui.pano", {
                pano: estado.pano?.panoId ?? "—",
                rodada: estado.pano?.rodada ?? "—",
                total: estado.pano?.total ?? "—",
                modo: estado.pano?.modo ?? "—",
            }),
            tt(lang, "diagui.resposta", { v: respostaTxt }),
            tt(lang, "diagui.pistas", {
                v: estado.pistas
                    ? `${estado.pistas.fonte} · ${resumoPistas(estado.pistas) || "—"}${estado.pistas.confianca_ocr !== null ? ` · ocr ${estado.pistas.confianca_ocr}%` : ""}`
                    : "—",
            }),
            tt(lang, "diagui.ia", {
                v: estado.ia
                    ? estado.ia.ok && estado.ia.candidatos[0]
                        ? `${estado.ia.modelo} · ${Math.round(estado.ia.candidatos[0].prob * 100)}% · ${estado.ia.duracao_ms ?? "—"} ms`
                        : `erro ${estado.ia.erro ?? "—"}`
                    : "—",
            }),
            tt(lang, "diagui.auto", { v: auto ? `${auto.acao}: ${auto.motivo}` : "—" }),
            tt(lang, "diagui.frames", { frames: extras.frames ?? 0, estado: config.diag.frames ? "on" : "off" }),
            tt(lang, "diagui.versoes", { exe: VERSOES_APP.exe, pacote: VERSOES_APP.pacote, ipc: VERSOES_APP.ipc }),
        ];
        setTexto("[data-diag]", linhas.join("\n"));
        setTexto("[data-inspecao]", inspecaoTexto);
        const hist = q("[data-hist]");
        if (!hist)
            return;
        hist.textContent = "";
        const itens = (extras.historico ?? []).slice(-8).reverse();
        if (itens.length === 0) {
            hist.textContent = tt(lang, "ui.historicoVazio");
            return;
        }
        for (const e of itens) {
            const linha = doc.createElement("div");
            const partes = [
                e.ts.slice(11, 19),
                truncarPanoId(e.panoId),
                e.auto ?? "",
                e.erro ? `erro:${e.erro}` : "",
                e.distancia_m !== null ? `d=${formatarDistancia(e.distancia_m)}` : "",
            ];
            linha.textContent = partes.filter((p) => p !== "").join(" ");
            hist.appendChild(linha);
        }
    }
    function atualizarPistas(estado, config) {
        const lang = langDe(config);
        const p = estado.pistas;
        const selo = q("[data-pistas-selo]");
        const lista = q("[data-pistas-lista]");
        const tags = q("[data-pistas-tags]");
        const textoEl = q("[data-pistas-texto]");
        if (selo) {
            selo.textContent = p
                ? `${p.fonte}${p.confianca_ocr !== null ? ` · ${Math.round(p.confianca_ocr)}%` : ""}${p.duracao_ms !== null ? ` · ${p.duracao_ms} ms` : ""}`
                : "—";
        }
        if (lista) {
            lista.textContent = "";
            if (!p) {
                const vazio = doc.createElement("span");
                vazio.className = "gg-nota-rodape";
                vazio.textContent = tt(lang, "ui.pistasVazio");
                lista.appendChild(vazio);
            }
            else if (p.candidatos.length === 0) {
                const vazio = doc.createElement("span");
                vazio.className = "gg-nota-rodape";
                vazio.textContent = tt(lang, "ui.pistasSemPistas");
                lista.appendChild(vazio);
            }
            else {
                for (const c of p.candidatos.slice(0, 3)) {
                    const linha = doc.createElement("div");
                    linha.className = "gg-pista";
                    const nome = doc.createElement("b");
                    nome.textContent = `${c.pais} ${c.nome} · ${Math.round(c.confianca * 100)}%`;
                    linha.appendChild(nome);
                    const motivos = doc.createElement("small");
                    motivos.textContent = c.motivos.slice(0, 3).join(" · ");
                    linha.appendChild(motivos);
                    lista.appendChild(linha);
                }
            }
        }
        if (tags) {
            tags.textContent = "";
            if (p) {
                const itens = [];
                if (p.idiomas.length > 0) {
                    itens.push(`${tt(lang, "ui.pistasIdiomas")}: ${p.idiomas.slice(0, 3).map((i) => `${i.idioma} ${i.pontos}`).join(", ")}`);
                }
                if (p.placas.length > 0)
                    itens.push(`${tt(lang, "ui.pistasPlacas")}: ${p.placas.slice(0, 3).join(", ")}`);
                if (p.tlds.length > 0)
                    itens.push(`${tt(lang, "ui.pistasTlds")}: ${p.tlds.slice(0, 3).map((t) => `.${t}`).join(" ")}`);
                if (p.telefones.length > 0)
                    itens.push(`${tt(lang, "ui.pistasTelefones")}: ${p.telefones.slice(0, 3).join(" ")}`);
                for (const item of itens) {
                    const tag = doc.createElement("span");
                    tag.className = "gg-tag";
                    tag.textContent = item;
                    tags.appendChild(tag);
                }
            }
        }
        if (textoEl) {
            if (p && p.texto !== "") {
                textoEl.style.display = "";
                textoEl.textContent = p.texto.slice(0, 400);
                textoEl.title = tt(lang, "ui.pistasTexto");
            }
            else {
                textoEl.style.display = "none";
                textoEl.textContent = "";
            }
        }
        const ia = estado.ia;
        const iaSelo = q("[data-ia-selo]");
        const iaLista = q("[data-ia-lista]");
        if (iaSelo) {
            iaSelo.textContent = ia ? (ia.ok ? "GeoCLIP" : "off") : "—";
        }
        if (iaLista) {
            iaLista.textContent = "";
            if (!ia) {
                const vazio = doc.createElement("span");
                vazio.className = "gg-nota-rodape";
                vazio.textContent = tt(lang, "ui.iaVazio");
                iaLista.appendChild(vazio);
            }
            else if (!ia.ok) {
                const erro = doc.createElement("span");
                erro.className = "gg-nota-rodape";
                erro.textContent = tt(lang, "ui.iaErro", { erro: ia.erro ?? "—" });
                iaLista.appendChild(erro);
            }
            else {
                for (const c of ia.candidatos.slice(0, 3)) {
                    const linha = doc.createElement("div");
                    linha.className = "gg-pista";
                    const coord = doc.createElement("b");
                    const base = tt(lang, "ui.iaCandidato", {
                        lat: c.lat.toFixed(3),
                        lng: c.lng.toFixed(3),
                        pct: Math.round(c.prob * 100),
                    });
                    coord.textContent = c.pais ? `${c.pais} · ${base}` : base;
                    linha.appendChild(coord);
                    iaLista.appendChild(linha);
                }
            }
        }
        setTexto("[data-ia-modelo]", ia ? tt(lang, "ui.iaModelo", { v: ia.modelo }) : "—");
        setTexto("[data-ia-tempo]", ia?.duracao_ms !== null && ia?.duracao_ms !== undefined ? tt(lang, "ui.iaTempo", { ms: ia.duracao_ms }) : "");
    }
    function atualizarResumo(estado, config, extras = {}) {
        const lang = langDe(config);
        const r = estado.resposta;
        const temCoord = r !== null && r !== undefined && r.ok === true && r.lat !== null && r.lng !== null;
        const coordEl = q("[data-resumo-coord]");
        if (coordEl) {
            if (temCoord && r && r.lat !== null && r.lng !== null) {
                coordEl.textContent = formatarCoord(r.lat, r.lng, config.loc.decimals);
                coordEl.dataset.estado = "ok";
            }
            else if (r && !r.ok) {
                coordEl.textContent = `${tt(lang, "ui.falhaResolver")}${r.erro ? `: ${r.erro}` : ""}`;
                coordEl.dataset.estado = "erro";
            }
            else {
                coordEl.textContent = tt(lang, "ui.aguardandoPano");
                coordEl.dataset.estado = "neutro";
            }
        }
        setTexto("[data-resumo-fonte]", r?.fonte ? rotuloFonte(r.fonte) : "—");
        setTexto("[data-resumo-pais]", config.loc.country ? (r?.pais ?? "—") : tt(lang, "ui.oculto"));
        setTexto("[data-resumo-onde]", config.loc.on === true && config.loc.country ? (r?.onde ?? "—") : "—");
        setTexto("[data-resumo-latencia]", formatarLatencia(r?.latencia_ms ?? null));
        setTexto("[data-resumo-conf]", r?.confianca !== null && r?.confianca !== undefined ? r.confianca.toFixed(2) : "—");
        setTexto("[data-resumo-palpite]", estado.palpite ? formatarCoord(estado.palpite.lat, estado.palpite.lng, config.loc.decimals) : "—");
        setTexto("[data-resumo-dist]", formatarDistancia(distanciaPalpiteM(estado)));
        const panoTxt = estado.pano
            ? tt(lang, "ui.panoRodada", {
                pano: estado.pano.panoId,
                rodada: estado.pano.rodada ?? "—",
                total: estado.pano.total ?? "—",
            })
            : "—";
        setTexto("[data-resumo-pano]", panoTxt);
        const copiarBtn = q("[data-copiar-coord]");
        if (copiarBtn) {
            copiarBtn.disabled = !temCoord;
            copiarBtn.title = temCoord ? tt(lang, "ui.copiarCoordTitle") : tt(lang, "ui.semCoordTitle");
        }
        const autoEl = q("[data-auto]");
        if (autoEl) {
            const a = estado.ultimaAuto;
            autoEl.textContent = a
                ? tt(lang, "ui.ultimaAcao", { acao: a.acao, motivo: a.motivo })
                : tt(lang, "ui.autoResumo", {
                    pin: config.auto.pin ? tt(lang, "ui.on") : tt(lang, "ui.off"),
                    guess: config.auto.submit ? tt(lang, "ui.on") : tt(lang, "ui.off"),
                    move: config.auto.only_move ? tt(lang, "ui.sim") : tt(lang, "ui.nao"),
                });
            autoEl.dataset.estado = a ? "info" : config.auto.pin ? "ok" : "off";
        }
        const host = extras.resumoAutoplay ?? null;
        const playEl = q("[data-play]");
        if (playEl) {
            const partes = [];
            if (config.play.on) {
                const modoTexto = config.play.mode === "team"
                    ? tt(lang, "ui.modoTeam")
                    : config.play.mode === "daily"
                        ? tt(lang, "ui.modoDaily")
                        : config.play.mode === "competitive"
                            ? tt(lang, "ui.modoCompetitive")
                            : tt(lang, "ui.modoSolo");
                partes.push(tt(lang, "ui.autoplayOn", { modo: modoTexto }));
                partes.push(tt(lang, "ui.requeue", { v: config.play.requeue ? tt(lang, "ui.sim") : tt(lang, "ui.nao") }));
                partes.push(tt(lang, "ui.maxHora", { n: config.play.max_hour }));
                partes.push(tt(lang, "ui.cooldown", { n: config.play.cooldown_s }));
                partes.push(config.play.max_loss > 0
                    ? tt(lang, "ui.paraDerrotas", { n: config.play.max_loss })
                    : tt(lang, "ui.semParadaDerrotas"));
                if (config.play.legit) {
                    const unidade = config.play.legit_mode === "partidas" ? tt(lang, "ui.partidas") : tt(lang, "ui.vitorias");
                    const sufixo = config.play.mode === "team"
                        ? tt(lang, "ui.ignoradoTeam")
                        : config.play.mode === "daily"
                            ? tt(lang, "ui.ignoradoDaily")
                            : config.play.mode === "competitive"
                                ? tt(lang, "ui.ignoradoCompetitive")
                                : "";
                    partes.push(tt(lang, "ui.legitResumo", { n: config.play.legit_cada, unidade, sufixo }));
                    if (host) {
                        partes.push(tt(lang, "ui.ciclo", {
                            atual: config.play.legit_mode === "partidas" ? host.legitPartidasCiclo : host.legitVitoriasCiclo,
                            total: config.play.legit_cada,
                            cedidas: host.legitCedidas,
                        }));
                        if (host.legitCedendo)
                            partes.push(tt(lang, "ui.proximaCedida"));
                    }
                }
                if (extras.pausadoAutoplay || host?.pausado)
                    partes.push(tt(lang, "ui.pausadoF7"));
            }
            else {
                partes.push(tt(lang, "ui.autoplayOff"));
            }
            if (config.play.on && !host)
                partes.push(tt(lang, "ui.hostNaoConectado"));
            if (host)
                partes.push(tt(lang, "ui.hostFase", { fase: host.fase, motivo: host.motivoParada ? ` (${host.motivoParada})` : "" }));
            playEl.textContent = partes.join(" · ");
            const hostParado = host !== null &&
                host.motivoParada !== null &&
                (host.fase === "abortado" || host.fase === "parado");
            playEl.dataset.estado =
                extras.pausadoAutoplay || host?.pausado || hostParado
                    ? "pausa"
                    : config.play.on
                        ? host
                            ? "ok"
                            : "info"
                        : "off";
        }
        const statsEl = q("[data-play-stats]");
        if (statsEl) {
            statsEl.style.display = host ? "grid" : "none";
            if (host) {
                const decididas = host.vitorias + host.derrotas;
                const winrate = decididas > 0
                    ? `${((host.vitorias / decididas) * 100).toFixed(1).replace(".", lang === "en" ? "." : ",")}%`
                    : "—";
                setTexto("[data-play-partidas]", String(host.partidas));
                setTexto("[data-play-vitorias]", String(host.vitorias));
                setTexto("[data-play-derrotas]", String(host.derrotas));
                setTexto("[data-play-empates]", String(host.empates));
                setTexto("[data-play-winrate]", winrate);
                setTexto("[data-play-hora]", `${host.partidasUltimaHora}/${config.play.max_hour}`);
                setTexto("[data-play-sequencia]", String(host.sequenciaDerrotas));
                setTexto("[data-play-cliques]", String(host.cliques));
            }
        }
        const jogoEl = q("[data-jogo]");
        if (jogoEl) {
            const j = extras.jogo;
            jogoEl.textContent = j
                ? tt(lang, "ui.partidaLinha", {
                    modo: String(j.modo ?? "—"),
                    movimento: String(j.movimento ?? "—"),
                    rodada: String(j.rodadaAtual ?? "—"),
                    total: String(j.totalRodadas ?? "—"),
                    mult: String(j.multiplicador ?? "—"),
                    codigo: String(j.codigo ?? "—"),
                })
                : tt(lang, "ui.partidaAguardando");
        }
        const customEl = q("[data-custom]");
        if (customEl) {
            customEl.textContent = config.custom.on
                ? tt(lang, "ui.customOn", {
                    modo: config.custom.mode,
                    chance: config.custom.chance,
                    cooldown: config.custom.cooldown_s,
                })
                : tt(lang, "ui.customOff");
            customEl.dataset.estado = config.custom.on ? "ok" : "off";
        }
    }
    function atualizarCabecalhoPresets(estado, config, extras) {
        const lang = langDe(config);
        const st = estadoCabecalho(estado, config, {
            resumoAutoplay: extras.resumoAutoplay ?? null,
            pausadoAutoplay: extras.pausadoAutoplay === true,
        }, lang);
        const statusEl = q("[data-status]");
        if (statusEl) {
            statusEl.textContent = st.texto;
            statusEl.setAttribute("data-variante", st.variante);
        }
        const pausaBtn = q('[data-acao="pausa"]');
        if (pausaBtn) {
            pausaBtn.textContent = st.pausado ? tt(lang, "ui.retomar") : tt(lang, "ui.pausar");
            pausaBtn.classList.toggle("ativo", st.pausado);
            pausaBtn.title = st.pausado ? tt(lang, "ui.retomaTitle") : tt(lang, "ui.pausaTitle");
            pausaBtn.setAttribute("aria-pressed", st.pausado ? "true" : "false");
            const mostrarPausa = config.play.on === true ||
                st.pausado ||
                extras.pausadoAutoplay === true ||
                extras.resumoAutoplay?.pausado === true;
            pausaBtn.style.display = mostrarPausa ? "" : "none";
        }
        const presetAtivo = detectarPreset(config);
        for (const p of PRESETS) {
            const botao = q(`[data-preset="${p.id}"]`);
            if (!botao)
                continue;
            botao.classList.toggle("ativo", p.id === presetAtivo);
            botao.setAttribute("aria-pressed", p.id === presetAtivo ? "true" : "false");
        }
        const preset = PRESETS.find((p) => p.id === presetAtivo);
        setTexto("[data-preset-desc]", preset
            ? presetTextoLang(preset.id, "descricao", lang, preset.descricao)
            : tt(lang, "ui.presetCustom"));
    }
    function aplicarModoAvancado() {
        for (const el of shadow.querySelectorAll("[data-linha]")) {
            const id = el.getAttribute("data-linha") ?? "";
            el.style.display = modoAvancado || controleEhBasico(id) ? "" : "none";
        }
        for (const grupo of shadow.querySelectorAll("[data-grupo-controles-avancado]")) {
            grupo.style.display = modoAvancado ? "flex" : "none";
        }
        const avancadas = q("[data-grupo-avancado]");
        if (avancadas)
            avancadas.style.display = modoAvancado ? "flex" : "none";
        const chk = q("[data-toggle-avancado]");
        if (chk)
            chk.checked = modoAvancado;
    }
    function atualizarDicaHud(estado, config, extras) {
        if (dicaMostrada)
            return;
        const texto = extras.dicaHud;
        if (typeof texto !== "string" || texto === "")
            return;
        if (!estado.ativo || estado.morto || config.loc.hud !== true || config.cfg.streamer === true)
            return;
        dicaMostrada = true;
        const dicaEl = q("[data-dica]");
        if (dicaEl) {
            dicaEl.textContent = texto;
            dicaEl.style.display = "flex";
        }
        acoes.dicaExibida();
        if (dicaTimer !== null)
            clearTimeout(dicaTimer);
        dicaTimer = setTimeout(() => {
            dicaTimer = null;
            const el = q("[data-dica]");
            if (el) {
                el.style.display = "none";
                el.textContent = "";
            }
        }, DICA_MS);
    }
    function atualizarEventoHud(config, extras) {
        const ev = extras.eventoHud ?? null;
        const seq = typeof extras.eventoHudSeq === "number" && Number.isFinite(extras.eventoHudSeq)
            ? Math.trunc(extras.eventoHudSeq)
            : 0;
        if (ev === null || seq <= 0 || seq === ultimoEventoHudSeq)
            return;
        if (config.cfg.streamer === true)
            return;
        // Consome o seq mesmo com o HUD desligado: evento transitório não repete depois.
        ultimoEventoHudSeq = seq;
        const el = q("[data-hud-evento]");
        if (!el)
            return;
        el.textContent = ev.texto;
        el.dataset.tom = ev.tom;
        el.style.display = "block";
        if (eventoHudTimer !== null)
            clearTimeout(eventoHudTimer);
        eventoHudTimer = setTimeout(() => {
            eventoHudTimer = null;
            const atual = q("[data-hud-evento]");
            if (atual) {
                atual.style.display = "none";
                atual.textContent = "";
            }
        }, DICA_MS);
    }
    function atualizarOnboarding(config, extras) {
        const onb = q("[data-onb]");
        if (!onb)
            return;
        const lang = langDe(config);
        const info = extras.onboarding;
        const pendente = info?.pendente === true && !onbConcluido && config.cfg.streamer !== true;
        if (!pendente) {
            onb.style.display = "none";
            return;
        }
        onb.style.display = "flex";
        if (onbCartao < 0 || onbCartao > 2)
            onbCartao = 0;
        const atual = onbCartao + 1;
        const hotkey = rotuloTecla(config.cfg.hotkey);
        const kill = rotuloTecla(config.cfg.kill);
        setTexto("[data-onb-passo]", tt(lang, "onb.passo", { atual, total: 3 }));
        setTexto("[data-onb-card-titulo]", tt(lang, `onb.cartao${atual}.titulo`));
        setTexto("[data-onb-card-texto]", tt(lang, `onb.cartao${atual}.texto`, { hotkey, kill }));
        const steamEl = q("[data-onb-steam]");
        if (steamEl) {
            if (atual === 2 && typeof info?.detectado === "boolean") {
                steamEl.style.display = "";
                steamEl.textContent = tt(lang, info.detectado ? "onb.cartao2.detectado" : "onb.cartao2.naoDetectado");
                steamEl.dataset.tom = info.detectado ? "ok" : "aviso";
            }
            else {
                steamEl.style.display = "none";
            }
        }
        const updEl = q("[data-onb-update]");
        if (updEl) {
            const disp = info?.atualizacao;
            if (atual === 3 && typeof disp === "string" && disp !== "") {
                updEl.style.display = "";
                updEl.textContent = tt(lang, "onb.cartao3.updateDisponivel", { versao: disp });
                updEl.dataset.tom = "aviso";
            }
            else if (atual === 3 && info?.statusUpdate === "sem") {
                updEl.style.display = "";
                updEl.textContent = tt(lang, "onb.cartao3.semAtualizacao");
                updEl.dataset.tom = "ok";
            }
            else if (atual === 3 && info?.statusUpdate === "erro") {
                updEl.style.display = "";
                updEl.textContent = tt(lang, "onb.cartao3.updateErro");
                updEl.dataset.tom = "aviso";
            }
            else {
                updEl.style.display = "none";
            }
        }
        const acoesEl = q("[data-onb-acoes]");
        if (acoesEl)
            acoesEl.style.display = atual === 3 ? "flex" : "none";
        const ant = q("[data-onb-anterior]");
        if (ant)
            ant.style.display = atual > 1 ? "" : "none";
        const prox = q("[data-onb-proximo]");
        if (prox)
            prox.textContent = tt(lang, atual === 3 ? "onb.concluir" : "onb.proximo");
        const extBtn = q("[data-onb-extensao]");
        if (extBtn)
            extBtn.textContent = tt(lang, "onb.cartao3.extensao");
        const updBtn = q("[data-onb-update-btn]");
        if (updBtn)
            updBtn.textContent = tt(lang, "onb.cartao3.update");
    }
    function concluirOnboarding() {
        onbConcluido = true;
        const onb = q("[data-onb]");
        if (onb)
            onb.style.display = "none";
        acoes.onboardingConcluido?.();
    }
    function limparHudStreamer() {
        const hud = q("[data-hud]");
        if (hud) {
            hud.style.display = "none";
            hud.classList.toggle("off", false);
        }
        setTexto("[data-hud-l1]", "");
        setTexto("[data-hud-l2]", "");
        const cardEl = q("[data-pais-card]");
        if (cardEl) {
            cardEl.style.display = "none";
            cardEl.innerHTML = "";
        }
        const dicaEl = q("[data-dica]");
        if (dicaEl) {
            dicaEl.style.display = "none";
            dicaEl.textContent = "";
        }
        if (dicaTimer !== null) {
            clearTimeout(dicaTimer);
            dicaTimer = null;
        }
        const eventoEl = q("[data-hud-evento]");
        if (eventoEl) {
            eventoEl.style.display = "none";
            eventoEl.textContent = "";
        }
        if (eventoHudTimer !== null) {
            clearTimeout(eventoHudTimer);
            eventoHudTimer = null;
        }
    }
    function atualizar(estado, config, extras = {}) {
        if (removido)
            return;
        ultimoEstado = estado;
        ultimaConfig = config;
        ultimosExtras = extras;
        const streamer = config.cfg.streamer === true;
        if (streamer) {
            // Modo streamer: remove o host do DOM (não só esconde) e apaga HUD/dica.
            // O atalho do painel e o kill switch (F9) seguem ativos no listener global.
            if (painelAberto)
                fechar();
            limparHudStreamer();
            if (anexado) {
                try {
                    host.remove();
                }
                catch {
                    // host já removido
                }
                anexado = false;
            }
            return;
        }
        if (!anexado) {
            try {
                destino.appendChild(host);
                anexado = true;
            }
            catch {
                // sem destino no DOM: segue invisível até o próximo update
            }
        }
        const lang = langDe(config);
        if (lang !== idiomaRenderizado)
            trocarIdiomaRender(lang);
        const linhas = montarLinhasHud(estado, config);
        const hud = q("[data-hud]");
        if (hud) {
            hud.style.display = estado.ativo && !estado.morto && config.loc.hud ? "block" : "none";
            hud.classList.toggle("off", config.loc.on !== true);
        }
        setTexto("[data-hud-l1]", linhas.linha1);
        setTexto("[data-hud-l2]", linhas.linha2);
        renderizarCardPais(estado, config, lang);
        atualizarDicaHud(estado, config, extras);
        atualizarEventoHud(config, extras);
        atualizarCabecalhoPresets(estado, config, extras);
        sincronizarControles(config);
        atualizarResumo(estado, config, extras);
        atualizarPistas(estado, config);
        atualizarDiag(estado, config, extras);
        atualizarMapa(estado, config);
        atualizarOnboarding(config, extras);
    }
    function abrirAba(id) {
        cancelarCaptura();
        const aba = ABAS.find((a) => a.id === id);
        if (!aba)
            return;
        if (!modoAvancado && ABAS_AVANCADAS.includes(aba.id))
            return;
        abaAtiva = aba.id;
        for (const a of ABAS) {
            const botao = q(`[data-aba="${a.id}"]`);
            if (botao) {
                botao.classList.toggle("ativa", a.id === abaAtiva);
                botao.setAttribute("aria-selected", a.id === abaAtiva ? "true" : "false");
            }
            const secao = q(`[data-painel="${a.id}"]`);
            if (secao) {
                secao.style.display = a.id === abaAtiva ? "flex" : "none";
                secao.setAttribute("aria-hidden", a.id === abaAtiva ? "false" : "true");
            }
        }
        const painel = q("[data-painel]");
        if (painel)
            painel.scrollTop = 0;
        if (ultimoEstado)
            atualizarMapa(ultimoEstado, ultimaConfig);
    }
    function abrir() {
        if (removido)
            return;
        if (ultimaConfig.cfg.streamer === true)
            return;
        painelAberto = true;
        setDisplay("[data-painel]", true);
        if (ultimoEstado) {
            atualizar(ultimoEstado, ultimaConfig, ultimosExtras);
            abrirAba(abaAtiva);
        }
    }
    function fechar() {
        cancelarCaptura();
        painelAberto = false;
        setDisplay("[data-painel]", false);
    }
    function alternar() {
        cancelarCaptura();
        if (painelAberto)
            fechar();
        else
            abrir();
    }
    function cancelarCaptura() {
        if (!capturando)
            return;
        const botao = q(`[data-controle="${capturando.id}"]`);
        if (botao) {
            botao.textContent = capturando.anterior;
            botao.classList.remove("capturando");
        }
        capturando = null;
        sincronizarControles(ultimaConfig);
    }
    function iniciarCaptura(id) {
        if (capturando)
            cancelarCaptura();
        const botao = q(`[data-controle="${id}"]`);
        capturando = { id, anterior: botao?.textContent ?? "" };
        if (botao) {
            botao.textContent = tt(langDe(ultimaConfig), "ui.pressione");
            botao.classList.add("capturando");
        }
    }
    function tratarCaptura(evento) {
        if (!capturando)
            return;
        const tecla = teclaDoEvento(evento);
        if (tecla === null)
            return;
        // As keybinds configuradas nunca são engolidas pela captura: o handler global
        // mata (cfg.kill) ou abre/fecha o painel (cfg.hotkey).
        if (tecla === ultimaConfig.cfg.kill || tecla === ultimaConfig.cfg.hotkey)
            return;
        evento.preventDefault();
        evento.stopImmediatePropagation();
        if (tecla === "ESCAPE") {
            cancelarCaptura();
            return;
        }
        const { id } = capturando;
        cancelarCaptura();
        acoes.capturarHotkey(id, tecla);
    }
    function soltarFocoQuiz() {
        const ativo = shadow.activeElement;
        if (ativo && typeof ativo.blur === "function") {
            try {
                ativo.blur();
            }
            catch {
                // sem foco para soltar
            }
        }
    }
    function copiarCoordenada() {
        const r = ultimoEstado?.resposta;
        if (!r || !r.ok || r.lat === null || r.lng === null)
            return;
        const texto = formatarCoord(r.lat, r.lng, ultimaConfig.loc.decimals);
        const btn = q("[data-copiar-coord]");
        const lang = langDe(ultimaConfig);
        const sinal = (ok) => {
            if (removido || !btn)
                return;
            btn.textContent = ok ? tt(lang, "ui.copiado") : tt(lang, "ui.falhou");
            btn.dataset.estado = ok ? "ok" : "erro";
            if (copiarTimer !== null)
                clearTimeout(copiarTimer);
            copiarTimer = setTimeout(() => {
                copiarTimer = null;
                if (removido)
                    return;
                btn.textContent = tt(langDe(ultimaConfig), "ui.copiar");
                delete btn.dataset.estado;
            }, 1400);
        };
        try {
            const nav = globalThis
                .navigator;
            const escrever = nav?.clipboard?.writeText;
            if (typeof escrever === "function") {
                void escrever.call(nav?.clipboard, texto).then(() => sinal(true), () => sinal(false));
                return;
            }
        }
        catch {
            // sem clipboard: avisa abaixo
        }
        sinal(false);
    }
    function acionarBotao(id) {
        switch (id) {
            case "diag.export":
                acoes.exportarLog();
                break;
            case "diag.sel":
                acoes.inspecionarSeletores();
                break;
            case "diag.version":
                acoes.mostrarVersao();
                break;
            case "cfg.reset":
                cancelarCaptura();
                acoes.resetarConfig();
                break;
        }
    }
    const aoClicar = (evento) => {
        const alvo = evento.target;
        if (!alvo)
            return;
        if (alvo.closest("[data-onb-fechar]") || alvo.closest("[data-onb-pular]")) {
            concluirOnboarding();
            return;
        }
        if (alvo.closest("[data-onb-anterior]")) {
            if (onbCartao > 0)
                onbCartao--;
            atualizarOnboarding(ultimaConfig, ultimosExtras);
            return;
        }
        if (alvo.closest("[data-onb-proximo]")) {
            if (onbCartao < 2) {
                onbCartao++;
                atualizarOnboarding(ultimaConfig, ultimosExtras);
            }
            else {
                concluirOnboarding();
            }
            return;
        }
        if (alvo.closest("[data-onb-extensao]")) {
            acoes.onboardingAcao?.("extensao");
            return;
        }
        if (alvo.closest("[data-onb-update-btn]")) {
            acoes.onboardingAcao?.("update");
            return;
        }
        if (alvo.closest("[data-copiar-coord]")) {
            copiarCoordenada();
            return;
        }
        const quizAcao = alvo.closest("[data-quiz-acao]")?.getAttribute("data-quiz-acao");
        if (quizAcao) {
            if (quizAcao === "iniciar" || quizAcao === "proxima")
                iniciarDesafioQuiz(ultimaConfig);
            else if (quizAcao === "revelar") {
                if (quizPergunta?.modo === "flashcard" && !quizRevelado) {
                    quizRevelado = true;
                    renderizarQuiz(ultimaConfig);
                }
            }
            else if (quizAcao === "acertei")
                avaliarFlashcardQuiz(true, ultimaConfig);
            else if (quizAcao === "errei")
                avaliarFlashcardQuiz(false, ultimaConfig);
            soltarFocoQuiz();
            return;
        }
        const quizOpcao = alvo.closest("[data-quiz-opcao]")?.getAttribute("data-quiz-opcao");
        if (quizOpcao !== null && quizOpcao !== undefined) {
            const indice = Number(quizOpcao);
            if (Number.isInteger(indice))
                responderQuiz(indice, ultimaConfig);
            soltarFocoQuiz();
            return;
        }
        const acao = alvo.closest("[data-acao]")?.getAttribute("data-acao");
        if (acao === "fechar") {
            acoes.fecharPainel();
            return;
        }
        if (acao === "kill") {
            acoes.kill();
            return;
        }
        if (acao === "pausa") {
            acoes.alternarPausa();
            return;
        }
        const preset = alvo.closest("[data-preset]")?.getAttribute("data-preset");
        if (preset) {
            acoes.aplicarPreset(preset);
            return;
        }
        if (alvo.closest("[data-copiar-diag]")) {
            acoes.copiarDiagnostico();
            return;
        }
        const aba = alvo.closest("[data-aba]")?.getAttribute("data-aba");
        if (aba) {
            abrirAba(aba);
            return;
        }
        const controle = alvo.closest("[data-controle]");
        const id = controle?.getAttribute("data-controle");
        if (!id)
            return;
        const spec = CONTROLES.find((c) => c.id === id);
        if (!spec)
            return;
        if (spec.tipo === "button")
            acionarBotao(id);
        else if (spec.tipo === "keybind")
            iniciarCaptura(id);
    };
    const aoMudar = (evento) => {
        const alvo = evento.target;
        if (alvo && alvo.hasAttribute("data-toggle-avancado")) {
            modoAvancado = alvo.checked;
            aplicarModoAvancado();
            const destino = !modoAvancado && ABAS_AVANCADAS.includes(abaAtiva) ? "locator" : abaAtiva;
            abrirAba(destino);
            return;
        }
        if (alvo && alvo.hasAttribute("data-idioma")) {
            const lang = normalizarIdioma(alvo.value);
            if (lang)
                acoes.setConfig({ "cfg.lang": lang });
            return;
        }
        if (alvo && alvo.hasAttribute("data-meta-tier")) {
            renderizarMeta(ultimaConfig);
            return;
        }
        if (alvo && (alvo.hasAttribute("data-quiz-modo") || alvo.hasAttribute("data-quiz-campo"))) {
            lerSelecaoQuiz();
            if (quizPergunta !== null)
                iniciarDesafioQuiz(ultimaConfig);
            return;
        }
        const id = alvo?.getAttribute("data-controle");
        if (!id)
            return;
        const spec = CONTROLES.find((c) => c.id === id);
        if (!spec)
            return;
        if (spec.tipo === "toggle")
            acoes.setConfig({ [id]: alvo.checked });
        else if (spec.tipo === "dropdown")
            acoes.setConfig({ [id]: alvo.value });
    };
    const aoInput = (evento) => {
        const alvo = evento.target;
        if (alvo && alvo.hasAttribute("data-meta-busca")) {
            renderizarMeta(ultimaConfig);
            return;
        }
        const id = alvo?.getAttribute("data-controle");
        if (!id)
            return;
        const spec = CONTROLES.find((c) => c.id === id);
        if (!spec || spec.tipo !== "slider")
            return;
        const out = q(`[data-saida="${id}"]`);
        if (out)
            out.textContent = `${alvo?.value ?? ""}${spec.unidade ? ` ${spec.unidade}` : ""}`;
        acoes.setConfig({ [id]: Number(alvo?.value) });
    };
    const aoTeclar = (evento) => {
        if (capturando) {
            tratarCaptura(evento);
            return;
        }
        if (!painelAberto || abaAtiva !== "meta" || removido)
            return;
        const focado = shadow.activeElement;
        const tagFoco = focado?.tagName?.toUpperCase?.() ?? "";
        if (tagFoco === "INPUT" || tagFoco === "SELECT" || tagFoco === "TEXTAREA")
            return;
        const tecla = teclaDoEvento(evento);
        if (tecla === null)
            return;
        const emControle = tagFoco === "BUTTON" || tagFoco === "A";
        const pergunta = quizPergunta;
        if (!pergunta) {
            if (tecla === "ENTER" && !emControle) {
                evento.preventDefault();
                iniciarDesafioQuiz(ultimaConfig);
            }
            return;
        }
        if (pergunta.modo === "multipla") {
            if (tecla === "1" || tecla === "2" || tecla === "3" || tecla === "4") {
                evento.preventDefault();
                evento.stopPropagation();
                responderQuiz(Number(tecla) - 1, ultimaConfig);
                return;
            }
            if (tecla === "ENTER" && !emControle && quizRespondida !== null) {
                evento.preventDefault();
                iniciarDesafioQuiz(ultimaConfig);
            }
            return;
        }
        if (emControle)
            return;
        if (tecla === "SPACE" && !quizRevelado) {
            evento.preventDefault();
            quizRevelado = true;
            renderizarQuiz(ultimaConfig);
            return;
        }
        if (quizRevelado && !quizAvaliado && (tecla === "1" || tecla === "2")) {
            evento.preventDefault();
            avaliarFlashcardQuiz(tecla === "1", ultimaConfig);
            return;
        }
        if (tecla === "ENTER" && quizAvaliado) {
            evento.preventDefault();
            iniciarDesafioQuiz(ultimaConfig);
        }
    };
    shadow.addEventListener("click", aoClicar);
    shadow.addEventListener("change", aoMudar);
    shadow.addEventListener("input", aoInput);
    doc.addEventListener("keydown", aoTeclar, true);
    aplicarModoAvancado();
    abrirAba("locator");
    sincronizarControles(configInicial);
    renderizarMeta(configInicial);
    renderizarQuiz(configInicial);
    return {
        host,
        atualizar,
        abrir,
        fechar,
        alternar,
        abrirAba,
        estaAberto: () => painelAberto,
        estaCapturando: () => capturando !== null,
        mostrarInspecao(texto) {
            inspecaoTexto = texto.length > 4000 ? `${texto.slice(0, 4000)}…` : texto;
            setTexto("[data-inspecao]", inspecaoTexto);
        },
        remover() {
            if (removido)
                return;
            removido = true;
            if (dicaTimer !== null) {
                clearTimeout(dicaTimer);
                dicaTimer = null;
            }
            if (eventoHudTimer !== null) {
                clearTimeout(eventoHudTimer);
                eventoHudTimer = null;
            }
            if (copiarTimer !== null) {
                clearTimeout(copiarTimer);
                copiarTimer = null;
            }
            try {
                doc.removeEventListener("keydown", aoTeclar, true);
            }
            catch {
                // listener já inativo
            }
            shadow.removeEventListener("click", aoClicar);
            shadow.removeEventListener("change", aoMudar);
            shadow.removeEventListener("input", aoInput);
            if (anexado) {
                try {
                    host.remove();
                }
                catch {
                    // host já fora do DOM
                }
                anexado = false;
            }
            limparHudStreamer();
        },
    };
}
/** Download de texto (Blob + <a download>); `false` quando indisponível. */
export function baixarTexto(doc, nome, texto, tipo = "application/json") {
    try {
        const BlobCtor = globalThis.Blob;
        const URLCtor = globalThis.URL;
        if (!BlobCtor || !URLCtor || typeof URLCtor.createObjectURL !== "function")
            return false;
        const blob = new BlobCtor([texto], { type: tipo });
        const url = URLCtor.createObjectURL(blob);
        const a = doc.createElement("a");
        a.href = url;
        a.download = nome;
        a.style.display = "none";
        (doc.body ?? doc.documentElement).appendChild(a);
        a.click();
        a.remove();
        try {
            setTimeout(() => URLCtor.revokeObjectURL(url), 1500);
        }
        catch {
            // revoke best-effort
        }
        return true;
    }
    catch {
        return false;
    }
}
export const MARCA_HOST_CORE = "data-gg-host";
