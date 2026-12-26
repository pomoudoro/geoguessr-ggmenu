/**
 * Dashboard local do host: le logs (telemetria JSONL, mapa-heatmap.json,
 * mapa-cliques.jsonl, autoplay-*.jsonl) e gera um HTML unico sem dependencias
 * externas. Pode ser servido ao vivo em 127.0.0.1 por um HTTP embutido que
 * regenera os dados a cada requisicao (/ e /api/dados).
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import {
  agregarTelemetria,
  lerJsonlTelemetria,
  type RegistroTelemetriaRodada,
  type ResumoTelemetria,
} from "./telemetry.js";
import { LIMITE_CORPO_PONTE_BYTES, LIMITE_PONTE_POR_MINUTO_PADRAO, LimiteTaxaPonte, tokenPonteValido } from "./bridge.js";
import type { Idioma } from "../../core/i18n.js";

export interface HeatmapDados {
  colunas: number;
  linhas: number;
  total: number;
  totalAguaEvitada: number;
  celulas: number[];
}

export interface CliquesResumo {
  total: number;
  agua: number;
  ajustados: number;
  ultimos: Array<{ ts: string; tipo: string | null; fx: number | null; fy: number | null; agua: boolean | null }>;
}

export interface AutoplayResumoDashboard {
  partidas: number;
  vitorias: number;
  derrotas: number;
  empates: number;
  winrate: number | null;
  paradas: Array<{ ts: string; motivo: string | null }>;
}

export interface DadosDashboard {
  geradoEm: string;
  telemetria: ResumoTelemetria;
  rodadas: RegistroTelemetriaRodada[];
  heatmap: HeatmapDados;
  cliques: CliquesResumo;
  autoplay: AutoplayResumoDashboard;
}

export const HEATMAP_COLUNAS = 36;
export const HEATMAP_LINHAS = 26;

function heatmapVazio(colunas = HEATMAP_COLUNAS, linhas = HEATMAP_LINHAS): HeatmapDados {
  return { colunas, linhas, total: 0, totalAguaEvitada: 0, celulas: new Array<number>(colunas * linhas).fill(0) };
}

function normalizarHeatmap(bruto: unknown): HeatmapDados {
  const base = heatmapVazio();
  if (bruto === null || typeof bruto !== "object" || Array.isArray(bruto)) return base;
  const o = bruto as Record<string, unknown>;
  if (o.colunas !== HEATMAP_COLUNAS || o.linhas !== HEATMAP_LINHAS || !Array.isArray(o.celulas) || o.celulas.length !== HEATMAP_COLUNAS * HEATMAP_LINHAS) {
    return base;
  }
  base.celulas = o.celulas.map((v) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.trunc(v) : 0));
  base.total = typeof o.total === "number" && Number.isFinite(o.total) && o.total >= 0 ? Math.trunc(o.total) : base.celulas.reduce((a, b) => a + b, 0);
  base.totalAguaEvitada =
    typeof o.totalAguaEvitada === "number" && Number.isFinite(o.totalAguaEvitada) && o.totalAguaEvitada >= 0
      ? Math.trunc(o.totalAguaEvitada)
      : 0;
  return base;
}

export function agregarCliques(texto: string): CliquesResumo {
  const linhas = texto.split(/\r?\n/);
  const ultimos: CliquesResumo["ultimos"] = [];
  let total = 0;
  let agua = 0;
  let ajustados = 0;
  for (const linha of linhas) {
    if (linha.trim() === "") continue;
    let o: Record<string, unknown>;
    try {
      const v = JSON.parse(linha) as unknown;
      if (v === null || typeof v !== "object" || Array.isArray(v)) continue;
      o = v as Record<string, unknown>;
    } catch {
      continue;
    }
    total++;
    if (o.agua === true) agua++;
    if (o.ajustado === true) ajustados++;
    ultimos.push({
      ts: typeof o.ts === "string" ? o.ts : "",
      tipo: typeof o.tipo === "string" ? o.tipo : null,
      fx: typeof o.fx === "number" && Number.isFinite(o.fx) ? Math.round(o.fx * 1000) / 1000 : null,
      fy: typeof o.fy === "number" && Number.isFinite(o.fy) ? Math.round(o.fy * 1000) / 1000 : null,
      agua: typeof o.agua === "boolean" ? o.agua : null,
    });
  }
  return { total, agua, ajustados, ultimos: ultimos.slice(-50) };
}

export function agregarAutoplayLogs(texto: string): AutoplayResumoDashboard {
  const paradas: AutoplayResumoDashboard["paradas"] = [];
  let estado: Record<string, unknown> | null = null;
  for (const linha of texto.split(/\r?\n/)) {
    if (linha.trim() === "") continue;
    let o: Record<string, unknown>;
    try {
      const v = JSON.parse(linha) as unknown;
      if (v === null || typeof v !== "object" || Array.isArray(v)) continue;
      o = v as Record<string, unknown>;
    } catch {
      continue;
    }
    if (o.estado !== null && typeof o.estado === "object" && !Array.isArray(o.estado)) {
      estado = o.estado as Record<string, unknown>;
    }
    if (o.evento === "parada") {
      paradas.push({
        ts: typeof o.ts === "string" ? o.ts : "",
        motivo: typeof o.motivo === "string" ? o.motivo : null,
      });
    }
  }
  const n = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.trunc(v) : 0);
  const partidas = estado ? n(estado.partidas) : 0;
  const vitorias = estado ? n(estado.vitorias) : 0;
  const derrotas = estado ? n(estado.derrotas) : 0;
  const empates = estado ? n(estado.empates) : 0;
  const decididas = vitorias + derrotas;
  return {
    partidas,
    vitorias,
    derrotas,
    empates,
    winrate: decididas > 0 ? Math.round((vitorias / decididas) * 1000) / 10 : null,
    paradas: paradas.slice(-20),
  };
}

export function agregarDashboard(entrada: {
  telemetria?: readonly RegistroTelemetriaRodada[];
  heatmap?: unknown;
  cliques?: CliquesResumo;
  autoplay?: AutoplayResumoDashboard;
  agoraMs?: number;
}): DadosDashboard {
  const regs = Array.isArray(entrada.telemetria) ? entrada.telemetria : [];
  const cliques: CliquesResumo = entrada.cliques ?? { total: 0, agua: 0, ajustados: 0, ultimos: [] };
  const autoplay: AutoplayResumoDashboard =
    entrada.autoplay ?? { partidas: 0, vitorias: 0, derrotas: 0, empates: 0, winrate: null, paradas: [] };
  return {
    geradoEm: new Date(entrada.agoraMs ?? Date.now()).toISOString(),
    telemetria: agregarTelemetria(regs),
    rodadas: regs.slice(-50).reverse(),
    heatmap: normalizarHeatmap(entrada.heatmap),
    cliques,
    autoplay,
  };
}

function lerTextoSeExistir(caminho: string): string {
  try {
    return existsSync(caminho) ? readFileSync(caminho, "utf8") : "";
  } catch {
    return "";
  }
}

/** Le todos os logs do diretorio e monta os dados do dashboard (ao vivo). */
export function lerDadosDashboard(logDir: string, agoraMs: number = Date.now()): DadosDashboard {
  const telemetria = lerJsonlTelemetria(lerTextoSeExistir(join(logDir, "telemetria.jsonl")));
  let heatmap: unknown = null;
  try {
    const h = lerTextoSeExistir(join(logDir, "mapa-heatmap.json"));
    if (h !== "") heatmap = JSON.parse(h) as unknown;
  } catch {
    heatmap = null;
  }
  const cliques = agregarCliques(lerTextoSeExistir(join(logDir, "mapa-cliques.jsonl")));
  let autoplayTexto = "";
  try {
    const arquivos = readdirSync(logDir)
      .filter((f) => /^autoplay-.*\.jsonl$/.test(f))
      .sort();
    const ultimo = arquivos.at(-1);
    if (ultimo !== undefined) autoplayTexto = lerTextoSeExistir(join(logDir, ultimo));
  } catch {
    autoplayTexto = "";
  }
  return agregarDashboard({
    telemetria,
    heatmap,
    cliques,
    autoplay: agregarAutoplayLogs(autoplayTexto),
    agoraMs,
  });
}

function escaparHtml(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function jsonSeguro(v: unknown): string {
  return JSON.stringify(v).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

function fmtNum(v: number | null | undefined, casas = 0): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return "—";
  return v.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

function tagResultado(v: unknown): string {
  const s = String(v ?? "").toLowerCase();
  if (s === "vitoria" || s === "vitória" || s === "ok") return "ok";
  if (s === "derrota" || s === "erro") return "bad";
  if (s === "empate" || s === "pausa") return "warn";
  return "";
}

function barrasHtml(mapa: Record<string, number>, vazio: string): string {
  const entradas = Object.entries(mapa).sort((a, b) => b[1] - a[1]);
  if (entradas.length === 0) return `<li class="vazio">${escaparHtml(vazio)}</li>`;
  const max = Math.max(1, ...entradas.map((e) => e[1]));
  return entradas
    .map(([k, v]) => {
      const pct = Math.max(4, Math.round((v / max) * 100));
      return `<li><span class="bl">${escaparHtml(k)}</span><span class="bt"><span class="bf" style="width:${pct}%"></span></span><b>${v}</b></li>`;
    })
    .join("");
}

/** HTML unico (CSS+JS inline, sem dependencias externas). */
export function gerarDashboardHtml(dados: DadosDashboard): string {
  const t = dados.telemetria;
  const a = dados.autoplay;
  const cliques = dados.cliques;
  const linhasPais = t.porPais
    .map(
      (p) =>
        `<tr><td><span class="cc">${escaparHtml(p.pais)}</span></td><td class="num">${p.total}</td><td class="num">${fmtNum(p.pontuacaoMedia)}</td><td class="num">${fmtNum(p.distanciaMediaM)} m</td><td class="num">${p.pctProximo200km === null ? "—" : fmtNum(p.pctProximo200km, 1) + "%"}</td></tr>`,
    )
    .join("");
  const urgencias = barrasHtml(t.urgencia, "sem dados de urgência");
  const tempos = barrasHtml(t.tempoPalpite, "sem dados de tempo");
  const rodadas = dados.rodadas
    .slice(0, 20)
    .map((r) => {
      const cls = tagResultado(r.resultado);
      return `<tr><td class="mono">${escaparHtml(r.ts)}</td><td class="num">${escaparHtml(r.rodada ?? "—")}</td><td><span class="cc">${escaparHtml(r.pais ?? "—")}</span></td><td class="num">${r.pontuacao ?? "—"}</td><td class="num">${r.distanciaM === null ? "—" : fmtNum(r.distanciaM) + " m"}</td><td><span class="tag blue">${escaparHtml(r.urgencia ?? "—")}</span></td><td><span class="tag ${cls}">${escaparHtml(r.resultado ?? "—")}</span></td></tr>`;
    })
    .join("");
  const paradas = a.paradas
    .slice(-6)
    .reverse()
    .map((p) => `<li><span class="mono">${escaparHtml(p.ts)}</span><span class="tag warn">${escaparHtml(p.motivo ?? "—")}</span></li>`)
    .join("");
  const horaTs = (ts: string): string => {
    const m = /T(\d{2}:\d{2}:\d{2})/.exec(ts);
    return m ? m[1] ?? ts : ts || "—";
  };
  const cliquesRecentes = cliques.ultimos
    .slice(-6)
    .reverse()
    .map(
      (c) =>
        `<li class="click"><div class="click-l"><span class="mono">${escaparHtml(horaTs(c.ts))}</span><span class="tag blue">${escaparHtml(c.tipo ?? "clique")}</span>${c.agua === true ? '<span class="tag ok">água</span>' : ""}</div><span class="mini-coord">${c.fx === null || c.fy === null ? "—" : `${fmtNum(c.fx, 3)}, ${fmtNum(c.fy, 3)}`}</span></li>`,
    )
    .join("");
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GeoGuessr Helper — Dashboard</title>
<style>
  :root { color-scheme: dark; --bg:#070c12; --line:rgba(148,163,184,.14); --line2:rgba(148,163,184,.26); --txt:#e7eef6; --txt2:#a9b8ca; --dim:#7b8da2; --ok:#34d399; --ok2:#8de8bd; --warn:#fbbf24; --bad:#f87171; --blue:#7cc4ff; --mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; }
  * { box-sizing:border-box; }
  html { background:var(--bg); }
  body {
    margin:0; min-height:100vh; color:var(--txt);
    font:13px/1.45 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
    -webkit-font-smoothing:antialiased;
    background:
      radial-gradient(900px 480px at 88% -12%, rgba(52,211,153,.11), transparent 62%),
      radial-gradient(760px 430px at -8% 12%, rgba(64,140,255,.11), transparent 62%),
      var(--bg);
  }
  .wrap { max-width:1200px; margin:0 auto; padding:26px 22px 46px; }
  .top { display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap; margin-bottom:18px; }
  .brand { display:flex; align-items:center; gap:12px; min-width:0; }
  .marca {
    flex:0 0 auto; width:40px; height:40px; border-radius:12px; display:grid; place-items:center;
    color:#052e22; background:linear-gradient(135deg,#6ee7b7,#34d399 55%,#22d3ee);
    box-shadow:0 6px 20px rgba(52,211,153,.28), inset 0 1px 0 rgba(255,255,255,.35);
  }
  h1 { margin:0; font-size:18px; font-weight:700; letter-spacing:-.01em; color:#f2f7fc; }
  .sub { color:var(--dim); font-size:11.5px; }
  .top-meta { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  .pill {
    display:inline-flex; align-items:center; gap:6px; padding:5px 10px; border-radius:999px;
    border:1px solid var(--line); background:rgba(148,163,184,.07); color:var(--txt2);
    font-size:11px; font-weight:600; white-space:nowrap;
  }
  .pill.live { color:var(--ok2); border-color:rgba(52,211,153,.35); background:rgba(52,211,153,.1); }
  .pill.live::before { content:""; width:6px; height:6px; border-radius:50%; background:var(--ok); box-shadow:0 0 8px rgba(52,211,153,.9); }
  .pill time { font-family:var(--mono); font-size:10px; color:var(--dim); }
  .kpis { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:10px; margin-bottom:14px; }
  .kpi {
    position:relative; overflow:hidden; min-width:0; padding:12px 13px 11px; border-radius:13px;
    border:1px solid var(--line); background:linear-gradient(180deg, rgba(17,27,39,.92), rgba(11,18,27,.92));
    box-shadow:inset 0 1px 0 rgba(255,255,255,.03);
  }
  .kpi::after { content:""; position:absolute; left:0; top:0; bottom:0; width:3px; background:rgba(148,163,184,.28); }
  .kpi.ok::after { background:var(--ok); }
  .kpi.warn::after { background:var(--warn); }
  .kpi.bad::after { background:var(--bad); }
  .kpi .rot { color:var(--dim); font-size:10px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
  .kpi .val { font-size:23px; font-weight:700; line-height:1.2; margin-top:3px; color:#f1f6fb; font-variant-numeric:tabular-nums; }
  .kpi .val.ok { color:var(--ok2); }
  .kpi .val.warn { color:#fde68a; }
  .kpi .val.bad { color:#fca5a5; }
  .card {
    min-width:0; padding:15px 16px 16px; border-radius:14px; border:1px solid var(--line);
    background:linear-gradient(180deg, rgba(15,23,33,.9), rgba(10,17,25,.9));
    box-shadow:0 14px 34px rgba(0,0,0,.26), inset 0 1px 0 rgba(255,255,255,.025);
  }
  .card h2 {
    display:flex; align-items:baseline; justify-content:space-between; gap:8px; flex-wrap:wrap;
    margin:0 0 11px; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.09em; color:var(--blue);
  }
  .card h2 small { color:var(--dim); font-weight:600; text-transform:none; letter-spacing:0; font-size:10.5px; }
  .cols { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:14px; margin-bottom:14px; }
  .col-7 { grid-column:span 7; }
  .col-5 { grid-column:span 5; }
  .grid-cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:14px; margin-bottom:14px; }
  .heat-shell { padding:6px; border-radius:12px; border:1px solid var(--line); background:#081018; }
  canvas { display:block; width:100%; height:auto; aspect-ratio:36 / 26; border-radius:8px; }
  .legend { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-top:9px; }
  .legend .sub { font-family:var(--mono); font-size:10.5px; }
  .table-wrap { overflow:auto; border:1px solid var(--line); border-radius:11px; max-height:420px; }
  table { width:100%; border-collapse:collapse; font-size:12px; font-variant-numeric:tabular-nums; }
  th, td { text-align:left; padding:8px 10px; border-bottom:1px solid var(--line); white-space:nowrap; }
  tbody tr:last-child td { border-bottom:none; }
  th {
    position:sticky; top:0; z-index:1; background:#0f1924; color:var(--dim);
    font-weight:700; font-size:9.5px; text-transform:uppercase; letter-spacing:.08em;
  }
  tbody tr:hover { background:rgba(255,255,255,.025); }
  td.num, th.num { text-align:right; }
  td.mono, .mono { font-family:var(--mono); font-size:11px; color:var(--txt2); }
  .cc {
    display:inline-block; min-width:30px; text-align:center; padding:1px 7px; border-radius:6px;
    border:1px solid rgba(124,196,255,.24); background:rgba(124,196,255,.09);
    color:#a5d4ff; font-family:var(--mono); font-size:10.5px; font-weight:700;
  }
  .tag {
    display:inline-block; padding:1px 7px; border-radius:999px; border:1px solid var(--line);
    background:rgba(148,163,184,.07); color:var(--txt2); font-size:10px; font-weight:600; white-space:nowrap;
  }
  .tag.ok { color:var(--ok2); border-color:rgba(52,211,153,.3); background:rgba(52,211,153,.09); }
  .tag.warn { color:#fde68a; border-color:rgba(251,191,36,.3); background:rgba(251,191,36,.09); }
  .tag.bad { color:#fca5a5; border-color:rgba(248,113,113,.32); background:rgba(248,113,113,.09); }
  .tag.blue { color:#a5d4ff; border-color:rgba(124,196,255,.28); background:rgba(124,196,255,.09); }
  .bars { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:9px; }
  .bars li { display:grid; grid-template-columns:minmax(64px,1fr) minmax(56px,1.35fr) auto; align-items:center; gap:9px; font-size:11.5px; color:var(--txt2); }
  .bars .bl { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .bars .bt { height:6px; border-radius:999px; background:rgba(148,163,184,.14); overflow:hidden; }
  .bars .bf { display:block; height:100%; border-radius:999px; background:linear-gradient(90deg,#34d399,#22d3ee); }
  .bars.tempo .bf { background:linear-gradient(90deg,#7cc4ff,#60a5fa); }
  .bars li b { color:var(--txt); font-family:var(--mono); font-size:11px; min-width:20px; text-align:right; }
  .bars li.vazio { display:block; color:var(--dim); font-size:11.5px; }
  .chips { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; margin-bottom:10px; }
  .chip { min-width:0; padding:7px 9px; border-radius:9px; border:1px solid var(--line); background:rgba(16,25,36,.62); }
  .chip span { display:block; color:var(--dim); font-size:9px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; white-space:nowrap; }
  .chip b { font-size:15px; font-weight:700; color:var(--txt); font-variant-numeric:tabular-nums; }
  .chip b.ok { color:var(--ok2); }
  .chip b.bad { color:#fca5a5; }
  .lista { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:6px; }
  .lista li {
    display:flex; align-items:center; gap:7px; min-width:0; padding:5px 8px; border-radius:8px;
    border:1px solid var(--line); background:rgba(10,18,26,.6); font-size:10.5px; color:var(--txt2);
  }
  .lista li .mono { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
  .lista li .tag { flex:0 0 auto; }
  .lista li.click { flex-direction:column; align-items:stretch; gap:2px; }
  .click-l { display:flex; align-items:center; gap:6px; min-width:0; }
  .click-l .mono { flex:0 0 auto; color:var(--txt2); }
  .lista .mini-coord { margin-left:auto; font-family:var(--mono); font-size:10px; color:var(--dim); white-space:nowrap; text-align:right; }
  .sub-bloco { margin:11px 0 6px; color:var(--dim); font-size:9.5px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
  .vazio { color:var(--dim); font-size:11.5px; padding:6px 2px; }
  .rodape { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-top:14px; padding-top:11px; border-top:1px solid var(--line); color:var(--dim); font-size:10.5px; }
  .rodape code { font-family:var(--mono); color:var(--txt2); font-size:10px; }
  .hub { margin-bottom:14px; }
  .hub-grid { display:grid; grid-template-columns:minmax(0,1.25fr) minmax(0,1fr); gap:14px; }
  .hub-col { min-width:0; }
  .hub-acoes { display:flex; align-items:center; gap:7px; flex-wrap:wrap; margin-bottom:9px; }
  .hub button {
    appearance:none; border:1px solid var(--line2); border-radius:8px; padding:6px 11px; cursor:pointer;
    background:rgba(124,196,255,.1); color:#cfe6ff; font:600 11.5px/1.2 inherit; white-space:nowrap;
  }
  .hub button:hover { background:rgba(124,196,255,.18); }
  .hub button:disabled { opacity:.45; cursor:not-allowed; }
  .hub button.primario { background:rgba(52,211,153,.14); border-color:rgba(52,211,153,.4); color:var(--ok2); }
  .hub button.perigo { background:rgba(248,113,113,.12); border-color:rgba(248,113,113,.35); color:#fca5a5; }
  .hub-form { display:grid; grid-template-columns:repeat(auto-fit,minmax(128px,1fr)); gap:8px; }
  .hub-form label { display:flex; flex-direction:column; gap:3px; color:var(--dim); font-size:10px; font-weight:700; letter-spacing:.05em; text-transform:uppercase; }
  .hub-form label.inline { flex-direction:row; align-items:center; gap:6px; text-transform:none; font-size:11px; }
  .hub select, .hub input[type=text], .hub input[type=password], .hub input[type=number] {
    background:#0d1722; color:#e6edf5; border:1px solid #223243; border-radius:7px; padding:5px 7px;
    font:500 12px/1.25 inherit; min-width:0; width:100%;
  }
  .hub input[type=checkbox] { accent-color:#34d399; width:14px; height:14px; }
  .hub-status { grid-column:1 / -1; display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:8px; }
  .hub-log {
    margin:0; padding:8px 9px; border-radius:9px; border:1px solid var(--line); background:#081018; color:var(--txt2);
    font:10.5px/1.45 var(--mono); max-height:150px; overflow:auto; white-space:pre-wrap; word-break:break-word;
  }
  .hub-msg { color:var(--dim); font-size:10.5px; min-height:15px; margin-top:6px; }
  .hub-msg.ok { color:var(--ok2); }
  .hub-msg.bad { color:#fca5a5; }
  @media (max-width: 760px) { .hub-grid { grid-template-columns:1fr; } }
  @media (max-width: 920px) {
    .col-7, .col-5 { grid-column:1 / -1; }
  }
  @media (max-width: 760px) {
    .kpis { grid-template-columns:repeat(2,minmax(0,1fr)); }
  }
  @media (max-width: 600px) {
    .wrap { padding:18px 12px 34px; }
  }
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <div class="brand">
      <span class="marca" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"></path></svg></span>
      <div>
        <h1>GeoGuessr Helper — Dashboard</h1>
        <div class="sub">Telemetria, mapa de cliques e autoplay do host local</div>
      </div>
    </div>
    <div class="top-meta">
      <span class="pill">gerado em <time id="gerado">${escaparHtml(dados.geradoEm)}</time></span>
      <span class="pill" id="modo">snapshot</span>
    </div>
  </header>

  <section class="card hub" id="hub" aria-label="Central de controle">
    <h2>Central de controle <small id="hubPill">hub local · 127.0.0.1</small></h2>
    <div class="hub-grid">
      <div class="hub-col">
        <div class="sub-bloco">Fila e autoplay</div>
        <div class="hub-acoes">
          <button type="button" class="primario" data-hub-acao="autoplay-on">Iniciar fila</button>
          <button type="button" class="perigo" data-hub-acao="autoplay-off">Parar fila</button>
          <button type="button" data-hub-acao="pausar">Pausar</button>
          <button type="button" data-hub-acao="retomar">Retomar</button>
        </div>
        <div class="hub-form">
          <label>Preset
            <select data-hub-campo="preset">
              <option value="">—</option>
              <option value="legit">Legit</option>
              <option value="auto-pin">Auto-pin</option>
              <option value="autoplay-solo">Autoplay solo</option>
              <option value="competitive">Competitivo (opt-in)</option>
            </select>
          </label>
          <label>Modo
            <select data-hub-campo="mode">
              <option value="solo">solo</option>
              <option value="team">team</option>
              <option value="daily">daily</option>
              <option value="competitive">competitive</option>
            </select>
          </label>
          <label>Perfil humano
            <select data-hub-campo="humanPerfil">
              <option value="auto">auto</option>
              <option value="move">move</option>
              <option value="nomove">nomove</option>
              <option value="nmpz">nmpz</option>
            </select>
          </label>
          <label>Range de score
            <select data-hub-campo="humanRange">
              <option value="off">off</option>
              <option value="alto">alto 4300–4800</option>
              <option value="medio">medio 2800–4300</option>
              <option value="baixo">baixo 1000–2800</option>
              <option value="custom">custom</option>
            </select>
          </label>
          <label>Range min (0–5000)
            <input type="number" min="0" max="5000" step="50" data-hub-campo="humanRangeMin" value="3500">
          </label>
          <label>Range max (0–5000)
            <input type="number" min="0" max="5000" step="50" data-hub-campo="humanRangeMax" value="4700">
          </label>
          <label>Janela inicio UTC (0–24)
            <input type="number" min="0" max="24" step="1" data-hub-campo="humanJanelaInicio" value="0">
          </label>
          <label>Janela fim UTC (0–24)
            <input type="number" min="0" max="24" step="1" data-hub-campo="humanJanelaFim" value="24">
          </label>
          <label>Max partidas/dia (1–200)
            <input type="number" min="1" max="200" step="1" data-hub-campo="humanMaxDaily" value="30">
          </label>
          <label>Fadiga apos (0–100)
            <input type="number" min="0" max="100" step="1" data-hub-campo="humanFadigaApos" value="10">
          </label>
          <label>Parar apos derrotas (1–10)
            <input type="number" min="1" max="10" step="1" data-hub-campo="humanMaxDerrotas" value="3">
          </label>
          <label>Pausa min s (0–600)
            <input type="number" min="0" max="600" step="5" data-hub-campo="humanPausaMin" value="15">
          </label>
          <label>Pausa max s (0–600)
            <input type="number" min="0" max="600" step="5" data-hub-campo="humanPausaMax" value="45">
          </label>
          <label>Pausa longa min s (0–1800)
            <input type="number" min="0" max="1800" step="10" data-hub-campo="humanPausaLongaMin" value="60">
          </label>
          <label>Pausa longa max s (0–1800)
            <input type="number" min="0" max="1800" step="10" data-hub-campo="humanPausaLongaMax" value="180">
          </label>
          <label>Pausa longa apos N (1–50)
            <input type="number" min="1" max="50" step="1" data-hub-campo="humanPausaLongaApos" value="5">
          </label>
          <label class="inline"><input type="checkbox" data-hub-campo="humanOffset"> Offset</label>
          <label class="inline"><input type="checkbox" data-hub-campo="humanMouse"> Mouse Bézier</label>
          <label class="inline"><input type="checkbox" data-hub-campo="humanActions"> Ações pano</label>
          <label>Legit modo
            <select data-hub-campo="legit_mode">
              <option value="vitorias">vitorias</option>
              <option value="partidas">partidas</option>
            </select>
          </label>
          <label>Cada (1–20)
            <input type="number" min="1" max="20" step="1" data-hub-campo="legit_cada" value="3">
          </label>
          <label>Idioma
            <select data-hub-campo="lang">
              <option value="pt">pt</option>
              <option value="en">en</option>
              <option value="es">es</option>
              <option value="fr">fr</option>
              <option value="de">de</option>
            </select>
          </label>
          <label class="inline"><input type="checkbox" data-hub-campo="legit"> Legit</label>
          <label class="inline"><input type="checkbox" data-hub-campo="humanOn"> Humano</label>
          <label class="inline"><input type="checkbox" data-hub-campo="emojiOn"> Emojis</label>
          <label class="inline"><input type="checkbox" data-hub-campo="streamer"> Streamer</label>
          <label class="inline"><input type="checkbox" data-hub-campo="injecao"> Injeção profunda</label>
          <label class="inline"><input type="checkbox" data-hub-campo="card"> Card do país</label>
        </div>
        <div class="hub-acoes" style="margin-top:9px">
          <button type="button" id="hubAplicar">Aplicar config</button>
          <span class="hub-msg" id="hubMsg"></span>
        </div>
      </div>
      <div class="hub-col">
        <div class="sub-bloco">Emoji no chat</div>
        <div class="hub-acoes">
          <input type="text" id="hubEmote" value=":gg:" maxlength="40" aria-label="Emote" style="flex:1;min-width:110px">
          <button type="button" id="hubEnviarEmoji">Enviar</button>
        </div>
        <div class="sub-bloco">WS sint&eacute;tico (Fase 4)</div>
        <div class="hub-acoes">
          <input type="text" id="hubWsEmote" value=":gg:" maxlength="40" aria-label="Emote WS" style="flex:1;min-width:110px">
          <button type="button" id="hubEnviarWs">Enviar WS</button>
        </div>
        <div class="sub-bloco">Token da ponte (opcional)</div>
        <div class="hub-acoes">
          <input type="password" id="hubToken" placeholder="x-bridge-token" autocomplete="off" aria-label="Token" style="flex:1;min-width:110px">
        </div>
        <div class="sub-bloco">OCR local e modelo de pa&iacute;s (100% offline)</div>
        <div class="hub-acoes">
          <button type="button" data-hub-acao="ocr-on">OCR on</button>
          <button type="button" data-hub-acao="ocr-off">OCR off</button>
          <button type="button" data-hub-acao="ia-on">IA on</button>
          <button type="button" data-hub-acao="ia-off">IA off</button>
          <button type="button" data-hub-acao="geoclip-install">Instalar GeoCLIP (~210 MB)</button>
          <button type="button" data-hub-acao="geoclip-remove">Remover GeoCLIP</button>
        </div>
        <div class="sub-bloco">Atualiza&ccedil;&atilde;o e config remota</div>
        <div class="hub-acoes">
          <button type="button" data-hub-acao="update-check">Verificar update</button>
          <button type="button" data-hub-acao="update-instalar">Atualizar agora</button>
          <button type="button" data-hub-acao="update-rollback">Rollback</button>
          <button type="button" data-hub-acao="remote-config-refresh">Atualizar config remota</button>
        </div>
        <div class="sub-bloco">Log recente do host</div>
        <pre class="hub-log" id="hubLogs">—</pre>
      </div>
      <div class="hub-status" id="hubStatus">
        <div class="chip"><span>Fase</span><b id="hubFase">—</b></div>
        <div class="chip"><span>Pausado</span><b id="hubPausado">—</b></div>
        <div class="chip"><span>Partidas</span><b id="hubPartidas">—</b></div>
        <div class="chip"><span>V / D / E</span><b id="hubVde">—</b></div>
        <div class="chip"><span>Winrate</span><b id="hubWinrate">—</b></div>
        <div class="chip"><span>Legit</span><b id="hubLegit">—</b></div>
        <div class="chip"><span>Vers&atilde;o</span><b id="hubVersao">-</b></div>
        <div class="chip"><span>Update</span><b id="hubUpdate">-</b></div>
        <div class="chip"><span>Config remota</span><b id="hubRemota">-</b></div>
        <div class="chip"><span>OCR</span><b id="hubOcr">-</b></div>
        <div class="chip"><span>IA geo</span><b id="hubIa">-</b></div>
      </div>
    </div>
  </section>

  <section class="kpis" id="cards" aria-label="Indicadores"></section>

  <section class="cols">
    <div class="card col-7">
      <h2>Heatmap de cliques no mapa <small>${dados.heatmap.colunas}×${dados.heatmap.linhas} · Web Mercator</small></h2>
      <div class="heat-shell"><canvas id="heat" width="720" height="520"></canvas></div>
      <div class="legend"><span class="sub" id="heatInfo"></span><span class="sub">água evitada: ${dados.heatmap.totalAguaEvitada}</span></div>
    </div>
    <div class="card col-5">
      <h2>Desempenho por país <small>${t.porPais.length} país(es)</small></h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>País</th><th class="num">Rodadas</th><th class="num">Score médio</th><th class="num">Dist. média</th><th class="num">≤200 km</th></tr></thead>
          <tbody id="paises">${linhasPais || '<tr><td colspan="5" class="vazio">sem rodadas ainda</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="grid-cards">
    <div class="card">
      <h2>Distribuição de urgência</h2>
      <ul class="bars" id="urgencia">${urgencias}</ul>
    </div>
    <div class="card">
      <h2>Tempo de palpite</h2>
      <ul class="bars tempo" id="tempos">${tempos}</ul>
    </div>
    <div class="card">
      <h2>Autoplay <small>${escaparHtml(String(a.partidas))} partida(s)</small></h2>
      <div class="chips" id="autoplay"></div>
      <div class="sub-bloco">Paradas recentes</div>
      <ul class="lista" id="paradas">${paradas || '<li class="vazio">sem paradas registradas</li>'}</ul>
    </div>
    <div class="card">
      <h2>Cliques no mapa <small>${escaparHtml(String(cliques.total))} no total</small></h2>
      <div class="chips">
        <div class="chip"><span>Total</span><b id="cliques-total">${cliques.total}</b></div>
        <div class="chip"><span>Água</span><b class="ok" id="cliques-agua">${cliques.agua}</b></div>
        <div class="chip"><span>Ajustados</span><b id="cliques-ajustados">${cliques.ajustados}</b></div>
      </div>
      <div class="sub-bloco">Últimos cliques</div>
      <ul class="lista" id="cliques">${cliquesRecentes || '<li class="vazio">sem cliques ainda</li>'}</ul>
    </div>
  </section>

  <section class="card">
    <h2>Últimas rodadas <small>até 20 mais recentes</small></h2>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Quando</th><th class="num">Rodada</th><th>País</th><th class="num">Score</th><th class="num">Distância</th><th>Urgência</th><th>Resultado</th></tr></thead>
        <tbody id="rodadas">${rodadas || '<tr><td colspan="7" class="vazio">sem rodadas ainda</td></tr>'}</tbody>
      </table>
    </div>
  </section>

  <footer class="rodape">
    <span>Dados locais em 127.0.0.1 · sem dependências externas</span>
    <span><code>/api/dados</code> · <code>/mapa-heatmap.json</code></span>
  </footer>
</div>
<script>
const DADOS = ${jsonSeguro(dados)};
let atual = DADOS;
function fmt(v, c) { return v === null || v === undefined || !isFinite(v) ? "—" : Number(v).toLocaleString("pt-BR", { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }); }
function esc(s) { return String(s === null || s === undefined ? "" : s).replace(/[&<>"']/g, function (ch) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]; }); }
function fmtTs(ts) {
  if (!ts) return "—";
  var d = new Date(ts);
  if (isNaN(d.getTime())) return String(ts);
  var dd = String(d.getDate()).padStart(2, "0"), mm = String(d.getMonth() + 1).padStart(2, "0");
  var hh = String(d.getHours()).padStart(2, "0"), mi = String(d.getMinutes()).padStart(2, "0"), ss = String(d.getSeconds()).padStart(2, "0");
  return dd + "/" + mm + " " + hh + ":" + mi + ":" + ss;
}
function fmtHora(ts) {
  if (!ts) return "—";
  var d = new Date(ts);
  if (isNaN(d.getTime())) return String(ts);
  return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0") + ":" + String(d.getSeconds()).padStart(2, "0");
}
function tagResultado(v) {
  var s = String(v === null || v === undefined ? "" : v).toLowerCase();
  if (s === "vitoria" || s === "vitória" || s === "ok") return "ok";
  if (s === "derrota" || s === "erro") return "bad";
  if (s === "empate" || s === "pausa") return "warn";
  return "";
}
function barrasHtml(mapa, vazio) {
  var entradas = Object.entries(mapa || {}).sort(function (a, b) { return b[1] - a[1]; });
  if (entradas.length === 0) return '<li class="vazio">' + esc(vazio) + "</li>";
  var max = 1;
  for (var i = 0; i < entradas.length; i++) if (entradas[i][1] > max) max = entradas[i][1];
  return entradas.map(function (e) {
    var pct = Math.max(4, Math.round((e[1] / max) * 100));
    return '<li><span class="bl">' + esc(e[0]) + '</span><span class="bt"><span class="bf" style="width:' + pct + '%"></span></span><b>' + e[1] + "</b></li>";
  }).join("");
}
function desenharHeat() {
  const cv = document.getElementById("heat"); const ctx = cv.getContext("2d");
  const h = atual.heatmap; const cw = cv.width / h.colunas, ch = cv.height / h.linhas;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = "#081018"; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.strokeStyle = "rgba(148, 163, 184, .07)"; ctx.lineWidth = 1;
  for (let x = 0; x <= h.colunas; x++) { ctx.beginPath(); ctx.moveTo(x * cw + .5, 0); ctx.lineTo(x * cw + .5, cv.height); ctx.stroke(); }
  for (let y = 0; y <= h.linhas; y++) { ctx.beginPath(); ctx.moveTo(0, y * ch + .5); ctx.lineTo(cv.width, y * ch + .5); ctx.stroke(); }
  let max = 0; for (const v of h.celulas) if (v > max) max = v;
  for (let i = 0; i < h.celulas.length; i++) {
    const v = h.celulas[i]; if (!v) continue;
    const col = i % h.colunas, row = Math.floor(i / h.colunas);
    const a = 0.22 + 0.78 * (v / Math.max(1, max));
    ctx.fillStyle = "rgba(52, 211, 153, " + a.toFixed(3) + ")";
    const px = col * cw + 1.5, py = row * ch + 1.5, pw = cw - 3, ph = ch - 3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 3); else ctx.rect(px, py, pw, ph);
    ctx.fill();
  }
  const info = max === 0 ? "sem cliques registrados ainda" : "cliques no mapa: " + h.total + " · máximo por célula: " + max;
  document.getElementById("heatInfo").textContent = info;
}
function render() {
  const t = atual.telemetria, a = atual.autoplay, cl = atual.cliques;
  document.getElementById("gerado").textContent = atual.geradoEm;
  const cards = [
    ["Rodadas", t.total, "", ""],
    ["Score médio", fmt(t.pontuacaoMedia), t.total === 0 ? "" : t.pontuacaoMedia >= 4000 ? "ok" : t.pontuacaoMedia >= 2500 ? "warn" : "bad", t.total === 0 ? "" : "ok"],
    ["Distância média", t.distanciaMediaM === null ? "—" : fmt(t.distanciaMediaM) + " m", "", ""],
    ["Partidas", a.partidas, "", ""],
    ["Vitórias", a.vitorias, "ok", ""],
    ["Winrate", a.winrate === null ? "—" : fmt(a.winrate, 1) + "%", a.winrate === null ? "" : a.winrate >= 50 ? "ok" : "warn", a.winrate === null ? "" : a.winrate >= 50 ? "ok" : "warn"],
    ["Emojis (env/rec)", t.emojis.enviados + " / " + t.emojis.recebidos, "", ""],
    ["Água evitada", atual.heatmap.totalAguaEvitada, "", "ok"]
  ];
  document.getElementById("cards").innerHTML = cards.map(function (c) {
    const cls = c[2] || c[3] || "";
    return '<div class="kpi ' + cls + '"><div class="rot">' + esc(c[0]) + '</div><div class="val ' + esc(c[2] || "") + '">' + esc(c[1]) + "</div></div>";
  }).join("");
  document.getElementById("paises").innerHTML = t.porPais.length === 0 ? '<tr><td colspan="5" class="vazio">sem rodadas ainda</td></tr>' : t.porPais.map(function (p) {
    return '<tr><td><span class="cc">' + esc(p.pais) + '</span></td><td class="num">' + p.total + '</td><td class="num">' + fmt(p.pontuacaoMedia) + '</td><td class="num">' + fmt(p.distanciaMediaM) + ' m</td><td class="num">' + (p.pctProximo200km === null ? "—" : fmt(p.pctProximo200km, 1) + "%") + "</td></tr>";
  }).join("");
  document.getElementById("urgencia").innerHTML = barrasHtml(t.urgencia, "sem dados de urgência");
  document.getElementById("tempos").innerHTML = barrasHtml(t.tempoPalpite, "sem dados de tempo");
  document.getElementById("autoplay").innerHTML =
    '<div class="chip"><span>V / D / E</span><b>' + a.vitorias + " / " + a.derrotas + " / " + a.empates + "</b></div>" +
    '<div class="chip"><span>Winrate</span><b>' + (a.winrate === null ? "—" : fmt(a.winrate, 1) + "%") + "</b></div>" +
    '<div class="chip"><span>Partidas</span><b>' + a.partidas + "</b></div>";
  document.getElementById("paradas").innerHTML = a.paradas.length === 0 ? '<li class="vazio">sem paradas registradas</li>' : a.paradas.slice(-6).reverse().map(function (p) {
    return '<li><span class="mono">' + esc(fmtTs(p.ts)) + '</span><span class="tag warn">' + esc(p.motivo || "—") + "</span></li>";
  }).join("");
  document.getElementById("cliques-total").textContent = cl.total;
  document.getElementById("cliques-agua").textContent = cl.agua;
  document.getElementById("cliques-ajustados").textContent = cl.ajustados;
  document.getElementById("cliques").innerHTML = cl.ultimos.length === 0 ? '<li class="vazio">sem cliques ainda</li>' : cl.ultimos.slice(-6).reverse().map(function (c) {
    return '<li class="click"><div class="click-l"><span class="mono">' + esc(fmtHora(c.ts)) + '</span><span class="tag blue">' + esc(c.tipo || "clique") + "</span>" + (c.agua === true ? '<span class="tag ok">água</span>' : "") + '</div><span class="mini-coord">' + (c.fx === null || c.fy === null ? "—" : fmt(c.fx, 3) + ", " + fmt(c.fy, 3)) + "</span></li>";
  }).join("");
  document.getElementById("rodadas").innerHTML = atual.rodadas.length === 0 ? '<tr><td colspan="7" class="vazio">sem rodadas ainda</td></tr>' : atual.rodadas.slice(0, 20).map(function (r) {
    const cls = tagResultado(r.resultado);
    return '<tr><td class="mono">' + esc(fmtTs(r.ts)) + '</td><td class="num">' + esc(r.rodada === null || r.rodada === undefined ? "—" : r.rodada) + '</td><td><span class="cc">' + esc(r.pais || "—") + '</span></td><td class="num">' + esc(r.pontuacao === null || r.pontuacao === undefined ? "—" : r.pontuacao) + '</td><td class="num">' + (r.distanciaM === null || r.distanciaM === undefined ? "—" : fmt(r.distanciaM) + " m") + '</td><td><span class="tag blue">' + esc(r.urgencia || "—") + '</span></td><td><span class="tag ' + cls + '">' + esc(r.resultado || "—") + "</span></td></tr>";
  }).join("");
  desenharHeat();
}
var HUB_TOKEN = "";
try { HUB_TOKEN = sessionStorage.getItem("ggHubToken") || ""; } catch (e) {}
var hubDirty = false;
function hubMsg(texto, cls) {
  var el = document.getElementById("hubMsg");
  if (!el) return;
  el.textContent = texto || "";
  el.className = "hub-msg" + (cls ? " " + cls : "");
}
async function hub(acao, extra) {
  var headers = { "content-type": "application/json" };
  if (HUB_TOKEN) headers["x-bridge-token"] = HUB_TOKEN;
  var corpo = Object.assign({ acao: acao }, extra || {});
  var r = await fetch("/api/hub", { method: "POST", headers: headers, body: JSON.stringify(corpo) });
  var j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j || j.ok !== true) throw new Error((j && j.erro) || ("HTTP " + r.status));
  return j.resultado;
}
function hubCampo(campo) { return document.querySelector('[data-hub-campo="' + campo + '"]'); }
function hubSet(campo, val) {
  var el = hubCampo(campo);
  if (!el) return;
  if (el.type === "checkbox") el.checked = val === true;
  else el.value = val === undefined || val === null ? "" : String(val);
}
function hubPreencher(res) {
  if (!res || typeof res !== "object") return;
  var a = res.autoplay || {};
  document.getElementById("hubFase").textContent = res.fase || "—";
  document.getElementById("hubPausado").textContent = res.pausado ? "sim" : "não";
  document.getElementById("hubPartidas").textContent = a.partidas === undefined ? "—" : a.partidas;
  document.getElementById("hubVde").textContent = (a.vitorias || 0) + " / " + (a.derrotas || 0) + " / " + (a.empates || 0);
  document.getElementById("hubWinrate").textContent = a.winrate === null || a.winrate === undefined ? "—" : fmt(a.winrate, 1) + "%";
  var lg = res.legit || {};
  document.getElementById("hubLegit").textContent = lg.legit ? ("on · " + lg.legit_mode + " " + lg.legit_cada) : "off";
  var up = res.update || {};
  var est = up.estado || {};
  var versaoEl = document.getElementById("hubVersao");
  if (versaoEl) versaoEl.textContent = up.versaoAtual || "-";
  var updateEl = document.getElementById("hubUpdate");
  if (updateEl) {
    var updTxt = "sem checagem";
    if (up.emAndamento) updTxt = "instalando...";
    else if (est.instalado) updTxt = "v" + est.instalado.versaoNova + " aplicada (rollback disp.)";
    else if (est.disponivel) updTxt = "disponivel v" + est.disponivel.versao;
    else if (est.ultimaAcao === "verificado") updTxt = "em dia";
    else if (est.ultimaAcao === "rollback") updTxt = "rollback feito";
    updateEl.textContent = updTxt;
  }
  var remotaEl = document.getElementById("hubRemota");
  if (remotaEl) {
    var cr = res.configRemota || {};
    remotaEl.textContent = cr.fonte
      ? (cr.fonte + (cr.versao ? " v" + cr.versao : "") + (cr.rotas ? " rotas:" + cr.rotas : "") + (cr.seletores ? " sel" : ""))
      : "-";
  }
  var ex = res.extras || {};
  var ocr = ex.ocr || {};
  var ia = ex.ia || {};
  var ocrEl2 = document.getElementById("hubOcr");
  if (ocrEl2) {
    var ocrSt = ocr.status || {};
    ocrEl2.textContent = ocr.ativo ? ("on" + (ocrSt.disponivel ? "" : " (sem runtime)")) : (ocrSt.disponivel ? "off (pronto)" : "off");
  }
  var iaEl2 = document.getElementById("hubIa");
  if (iaEl2) {
    var pct = ia.total_bytes ? Math.round(((ia.bytes || 0) / ia.total_bytes) * 100) : 0;
    iaEl2.textContent = ia.instalando ? ("instalando " + pct + "%") : ia.ativo ? "on" : (ia.instalado ? "off (pacote ok)" : (ia.parcial ? "parcial " + pct + "%" : "pacote ausente"));
  }
  var cfg = res.config || {};
  var play = cfg.play || {};
  var human = cfg.human || null;
  var custom = cfg.custom || {};
  if (!hubDirty) {
    hubSet("mode", play.mode);
    hubSet("legit", play.legit === true);
    hubSet("legit_mode", play.legit_mode);
    hubSet("legit_cada", play.legit_cada);
    hubSet("humanPerfil", human && human.perfil ? human.perfil : "auto");
    hubSet("humanOn", cfg.humanAtivo === true || (human && human.on === true));
    hubSet("humanRange", human && human.range ? human.range : "off");
    hubSet("humanRangeMin", human && human.range_min !== undefined ? human.range_min : 3500);
    hubSet("humanRangeMax", human && human.range_max !== undefined ? human.range_max : 4700);
    hubSet("humanJanelaInicio", human && human.janela_inicio !== undefined ? human.janela_inicio : 0);
    hubSet("humanJanelaFim", human && human.janela_fim !== undefined ? human.janela_fim : 24);
    hubSet("humanMaxDaily", human && human.max_daily !== undefined ? human.max_daily : 30);
    hubSet("humanFadigaApos", human && human.fadiga_apos !== undefined ? human.fadiga_apos : 10);
    hubSet("humanMaxDerrotas", human && human.max_derrotas !== undefined ? human.max_derrotas : 3);
    hubSet("humanPausaMin", human && human.pausa_min !== undefined ? human.pausa_min : 15);
    hubSet("humanPausaMax", human && human.pausa_max !== undefined ? human.pausa_max : 45);
    hubSet("humanPausaLongaMin", human && human.pausa_longa_min !== undefined ? human.pausa_longa_min : 60);
    hubSet("humanPausaLongaMax", human && human.pausa_longa_max !== undefined ? human.pausa_longa_max : 180);
    hubSet("humanPausaLongaApos", human && human.pausa_longa_apos !== undefined ? human.pausa_longa_apos : 5);
    hubSet("humanOffset", !human || human.offset !== false);
    hubSet("humanMouse", !human || human.mouse !== false);
    hubSet("humanActions", !human || human.actions !== false);
    hubSet("emojiOn", custom.on === true);
    hubSet("streamer", res.streamer === true);
    hubSet("injecao", res.injecao !== false);
    hubSet("card", res.card !== false);
    hubSet("lang", res.lang || "pt");
  }
  var logs = res.logs || [];
  var pre = document.getElementById("hubLogs");
  if (logs.length === 0) pre.textContent = "—";
  else pre.textContent = logs.slice(-20).reverse().map(function (l) {
    var ts = l && l.ts ? fmtHora(l.ts) : "";
    var ev = l && l.evento ? l.evento : "log";
    var resto = "";
    if (l && typeof l === "object") {
      resto = Object.keys(l).filter(function (k) { return k !== "ts" && k !== "evento"; }).map(function (k) {
        var v = l[k];
        if (v === null || typeof v !== "object") return k + "=" + String(v);
        return k + "=…";
      }).join(" ");
    }
    return ts + " " + ev + (resto ? " · " + resto : "");
  }).join("\\n");
}
async function hubAtualizar() {
  try {
    var res = await hub("status");
    var pill = document.getElementById("hubPill");
    if (pill) pill.textContent = "ao vivo · hub conectado";
    hubPreencher(res);
  } catch (e) {
    var pill2 = document.getElementById("hubPill");
    if (pill2) pill2.textContent = "hub offline" + (e && e.message ? " · " + e.message : "");
  }
}
function hubInit() {
  if (location.protocol !== "http:" && location.protocol !== "https:") {
    var pill = document.getElementById("hubPill");
    if (pill) pill.textContent = "snapshot (sem hub)";
    document.querySelectorAll("#hub button").forEach(function (b) { b.disabled = true; });
    return;
  }
  var tokenEl = document.getElementById("hubToken");
  if (tokenEl) {
    tokenEl.value = HUB_TOKEN;
    tokenEl.addEventListener("change", function () {
      HUB_TOKEN = tokenEl.value.trim();
      try { sessionStorage.setItem("ggHubToken", HUB_TOKEN); } catch (e) {}
      hubAtualizar();
    });
  }
  document.querySelectorAll("#hub [data-hub-campo]").forEach(function (el) {
    el.addEventListener("input", function () { hubDirty = true; });
    el.addEventListener("change", function () { hubDirty = true; });
  });
  var presetEl = hubCampo("preset");
  if (presetEl) presetEl.addEventListener("change", async function () {
    if (!presetEl.value) return;
    var escolhido = presetEl.value;
    if (escolhido === "competitive") {
      var okCompetitivo = window.confirm("Preset Competitivo (opt-in): exige assinatura e ativa auto-pin, humanizer e fila ranqueada Competitive Solo/Team (3/h, cooldown 60 s, para apos 3 derrotas). O host vai marcar, clicar GUESS e entrar em filas ranqueadas. Confirmar?");
      if (!okCompetitivo) { presetEl.value = ""; return; }
    }
    try {
      await hub("config", { preset: escolhido });
      hubDirty = false;
      await hubAtualizar();
      hubMsg("preset aplicado: " + escolhido, "ok");
    } catch (e) { hubMsg(String(e && e.message || e), "bad"); }
    presetEl.value = "";
  });
  document.querySelectorAll("#hub [data-hub-acao]").forEach(function (b) {
    b.addEventListener("click", async function () {
      var acao = b.getAttribute("data-hub-acao");
      try {
        if (acao === "geoclip-install") hubMsg("baixando GeoCLIP (~210 MB)...", "");
        if (acao === "geoclip-remove") hubMsg("removendo GeoCLIP...", "");
        var res = await hub(acao);
        await hubAtualizar();
        var msg = acao + " ok";
        if (res && res.ok === false) msg = acao + " recusado" + (res.motivo ? " (" + res.motivo + ")" : "");
        else if (acao === "update-instalar" && res) {
          if (res.atualizado === true) msg = "atualizado para v" + res.versaoNova + " - reinicie o host";
          else if (res.atualizado === false) msg = "sem atualizacao (" + (res.atual || "") + ")";
        } else if (acao === "geoclip-install" && res) {
          msg = "GeoCLIP instalado (" + Math.round((res.bytes || 0) / 1048576) + " MB)";
        }
        hubMsg(msg, res && res.ok === false ? "bad" : "ok");
      } catch (e) { hubMsg(String(e && e.message || e), "bad"); }
    });
  });
  var aplicar = document.getElementById("hubAplicar");
  if (aplicar) aplicar.addEventListener("click", async function () {
    var val = function (campo) { var el = hubCampo(campo); if (!el) return undefined; return el.type === "checkbox" ? el.checked : el.value; };
    var legitCada = parseInt(val("legit_cada"), 10);
    var num = function (campo, padrao) { var n = parseInt(val(campo), 10); return isFinite(n) ? n : padrao; };
    var extra = {
      play: { mode: val("mode"), legit: val("legit") === true, legit_mode: val("legit_mode"), legit_cada: isFinite(legitCada) ? legitCada : 3 },
      human: {
        on: val("humanOn") === true,
        perfil: val("humanPerfil"),
        offset: val("humanOffset") === true,
        mouse: val("humanMouse") === true,
        actions: val("humanActions") === true,
        range: val("humanRange"),
        range_min: num("humanRangeMin", 3500),
        range_max: num("humanRangeMax", 4700),
        janela_inicio: num("humanJanelaInicio", 0),
        janela_fim: num("humanJanelaFim", 24),
        max_daily: num("humanMaxDaily", 30),
        fadiga_apos: num("humanFadigaApos", 10),
        max_derrotas: num("humanMaxDerrotas", 3),
        pausa_min: num("humanPausaMin", 15),
        pausa_max: num("humanPausaMax", 45),
        pausa_longa_min: num("humanPausaLongaMin", 60),
        pausa_longa_max: num("humanPausaLongaMax", 180),
        pausa_longa_apos: num("humanPausaLongaApos", 5)
      },
      custom: { on: val("emojiOn") === true },
      cfg: { lang: val("lang"), streamer: val("streamer") === true, injecao: val("injecao") === true, card: val("card") === true }
    };
    try {
      var res = await hub("config", extra);
      hubDirty = false;
      await hubAtualizar();
      hubMsg(res && res.ok === false ? "config recusada: " + (res.motivo || "") : "config aplicada", res && res.ok === false ? "bad" : "ok");
    } catch (e) { hubMsg(String(e && e.message || e), "bad"); }
  });
  var enviar = document.getElementById("hubEnviarEmoji");
  if (enviar) enviar.addEventListener("click", async function () {
    var el = document.getElementById("hubEmote");
    try {
      var res = await hub("emoji", { emote: el ? el.value : ":gg:" });
      await hubAtualizar();
      var okEmoji = res && res.ok !== false;
      hubMsg(okEmoji ? ("emoji: " + (res.emote || "enviado")) : ("emoji recusado: " + ((res && res.motivo) || "falhou")), okEmoji ? "ok" : "bad");
    } catch (e) { hubMsg(String(e && e.message || e), "bad"); }
  });
  var enviarWs = document.getElementById("hubEnviarWs");
  if (enviarWs) enviarWs.addEventListener("click", async function () {
    var el = document.getElementById("hubWsEmote");
    try {
      var res = await hub("ws-send", { emote: el ? el.value : ":gg:" });
      await hubAtualizar();
      var okWs = res && res.ok === true;
      hubMsg(okWs ? ("ws-send: " + (res.emote || "enviado")) : ("ws-send recusado: " + ((res && res.motivo) || "falhou")), okWs ? "ok" : "bad");
    } catch (e) { hubMsg(String(e && e.message || e), "bad"); }
  });
  hubAtualizar();
  setInterval(function () { if (!document.hidden) hubAtualizar(); }, 3000);
}
render();
hubInit();
if (location.protocol === "http:" || location.protocol === "https:") {
  const pillModo = document.getElementById("modo");
  pillModo.textContent = "ao vivo · 5 s";
  pillModo.classList.add("live");
  setInterval(async () => {
    try { const r = await fetch("/api/dados"); if (r.ok) { atual = await r.json(); render(); } } catch (e) {}
  }, 5000);
}
</script>
</body>
</html>`;
}

/** Regenera o snapshot HTML do dashboard em `destino`. */
export function escreverDashboardHtml(logDir: string, destino: string, agoraMs: number = Date.now()): string {
  const dados = lerDadosDashboard(logDir, agoraMs);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, gerarDashboardHtml(dados), "utf8");
  return destino;
}

export interface ServidorDashboard {
  porta: number;
  url: string;
  fechar(): Promise<void>;
}

function responder(res: ServerResponse, status: number, tipo: string, corpo: string): void {
  res.writeHead(status, { "content-type": tipo, "cache-control": "no-store" });
  res.end(corpo);
}

/** Acoes da central de controle local (dashboard). */
export const ACOES_HUB = [
  "status",
  "logs",
  "autoplay-on",
  "autoplay-off",
  "pausar",
  "retomar",
  "config",
  "emoji",
  "ws-send",
  "update-check",
  "update-instalar",
  "update-rollback",
  "remote-config-refresh",
  "ocr-on",
  "ocr-off",
  "ia-on",
  "ia-off",
  "geoclip-install",
  "geoclip-remove",
] as const;
export type AcaoHub = (typeof ACOES_HUB)[number];

export function acaoHubValida(v: unknown): v is AcaoHub {
  return typeof v === "string" && (ACOES_HUB as readonly string[]).includes(v);
}

export type ResultadoValidacaoHub =
  | { ok: true; acao: AcaoHub; dados: Record<string, unknown> }
  | { ok: false; status: number; erro: string };

export type PresetHub = "legit" | "auto-pin" | "autoplay-solo" | "competitive";

export interface PatchPlayHub {
  on?: boolean;
  mode?: "solo" | "team" | "daily" | "competitive";
  requeue?: boolean;
  max_hour?: number;
  cooldown_s?: number;
  max_loss?: number;
  legit?: boolean;
  legit_mode?: "vitorias" | "partidas";
  legit_cada?: number;
}

export interface PatchHumanHub {
  on?: boolean;
  perfil?: "auto" | "move" | "nomove" | "nmpz";
  offset?: boolean;
  mouse?: boolean;
  actions?: boolean;
  max_daily?: number;
  range?: "off" | "alto" | "medio" | "baixo" | "custom";
  range_min?: number;
  range_max?: number;
  janela_inicio?: number;
  janela_fim?: number;
  fadiga_apos?: number;
  max_derrotas?: number;
  pausa_min?: number;
  pausa_max?: number;
  pausa_longa_min?: number;
  pausa_longa_max?: number;
  pausa_longa_apos?: number;
}

export interface PatchCustomHub {
  on?: boolean;
  mode?: "espelhar" | "gg" | "aleatorio";
  chance?: number;
  cooldown_s?: number;
}

export interface PatchAutoHub {
  pin?: boolean;
  submit?: boolean;
  only_move?: boolean;
  delay?: number;
  jitter?: number;
}

export interface PatchCfgHub {
  lang?: Idioma;
  streamer?: boolean;
  injecao?: boolean;
  card?: boolean;
}

export interface PatchConfigHub {
  preset?: PresetHub;
  play?: PatchPlayHub;
  human?: PatchHumanHub;
  custom?: PatchCustomHub;
  auto?: PatchAutoHub;
  cfg?: PatchCfgHub;
}

function objetoPlano(v: unknown): Record<string, unknown> | null {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function lerBooleano(obj: Record<string, unknown>, chave: string, alvo: Record<string, unknown>): string | null {
  if (!(chave in obj) || obj[chave] === undefined) return null;
  const v = obj[chave];
  if (typeof v !== "boolean") return `${chave} deve ser booleano`;
  alvo[chave] = v;
  return null;
}

function lerInteiro(obj: Record<string, unknown>, chave: string, min: number, max: number, alvo: Record<string, unknown>): string | null {
  if (!(chave in obj) || obj[chave] === undefined) return null;
  const v = obj[chave];
  if (typeof v !== "number" || !Number.isInteger(v) || v < min || v > max) return `${chave} deve ser inteiro entre ${min} e ${max}`;
  alvo[chave] = v;
  return null;
}

function lerEnumerado(obj: Record<string, unknown>, chave: string, opcoes: readonly string[], alvo: Record<string, unknown>): string | null {
  if (!(chave in obj) || obj[chave] === undefined) return null;
  const v = obj[chave];
  if (typeof v !== "string" || !opcoes.includes(v)) return `${chave} invalido`;
  alvo[chave] = v;
  return null;
}

/**
 * Valida o patch de configuracao vindo do hub (puro). Rejeita tipo/faixa
 * invalidos em vez de coagir em silencio; campos desconhecidos sao ignorados.
 */
export function validarPatchConfigHub(dados: Record<string, unknown>): { ok: true; patch: PatchConfigHub } | { ok: false; motivo: string } {
  const patch: PatchConfigHub = {};
  if (dados.preset !== undefined) {
    if (
      dados.preset !== "legit" &&
      dados.preset !== "auto-pin" &&
      dados.preset !== "autoplay-solo" &&
      dados.preset !== "competitive"
    ) {
      return { ok: false, motivo: "preset invalido" };
    }
    patch.preset = dados.preset;
  }
  const primeiroErro = (regras: Array<string | null>): string | null => regras.find((r) => r !== null) ?? null;
  if (dados.play !== undefined) {
    const o = objetoPlano(dados.play);
    if (o === null) return { ok: false, motivo: "play deve ser objeto" };
    const p: Record<string, unknown> = {};
    const erro = primeiroErro([
      lerBooleano(o, "on", p),
      lerEnumerado(o, "mode", ["solo", "team", "daily", "competitive"], p),
      lerBooleano(o, "requeue", p),
      lerInteiro(o, "max_hour", 1, 60, p),
      lerInteiro(o, "cooldown_s", 0, 900, p),
      lerInteiro(o, "max_loss", 0, 10, p),
      lerBooleano(o, "legit", p),
      lerEnumerado(o, "legit_mode", ["vitorias", "partidas"], p),
      lerInteiro(o, "legit_cada", 1, 20, p),
    ]);
    if (erro !== null) return { ok: false, motivo: `play.${erro}` };
    patch.play = p as PatchPlayHub;
  }
  if (dados.human !== undefined) {
    const o = objetoPlano(dados.human);
    if (o === null) return { ok: false, motivo: "human deve ser objeto" };
    const h: Record<string, unknown> = {};
    const erro = primeiroErro([
      lerBooleano(o, "on", h),
      lerEnumerado(o, "perfil", ["auto", "move", "nomove", "nmpz"], h),
      lerBooleano(o, "offset", h),
      lerBooleano(o, "mouse", h),
      lerBooleano(o, "actions", h),
      lerInteiro(o, "max_daily", 1, 200, h),
      lerEnumerado(o, "range", ["off", "alto", "medio", "baixo", "custom"], h),
      lerInteiro(o, "range_min", 0, 5000, h),
      lerInteiro(o, "range_max", 0, 5000, h),
      lerInteiro(o, "janela_inicio", 0, 24, h),
      lerInteiro(o, "janela_fim", 0, 24, h),
      lerInteiro(o, "fadiga_apos", 0, 100, h),
      lerInteiro(o, "max_derrotas", 1, 10, h),
      lerInteiro(o, "pausa_min", 0, 600, h),
      lerInteiro(o, "pausa_max", 0, 600, h),
      lerInteiro(o, "pausa_longa_min", 0, 1800, h),
      lerInteiro(o, "pausa_longa_max", 0, 1800, h),
      lerInteiro(o, "pausa_longa_apos", 1, 50, h),
    ]);
    if (erro !== null) return { ok: false, motivo: `human.${erro}` };
    patch.human = h as PatchHumanHub;
  }
  if (dados.custom !== undefined) {
    const o = objetoPlano(dados.custom);
    if (o === null) return { ok: false, motivo: "custom deve ser objeto" };
    const c: Record<string, unknown> = {};
    const erro = primeiroErro([
      lerBooleano(o, "on", c),
      lerEnumerado(o, "mode", ["espelhar", "gg", "aleatorio"], c),
      lerInteiro(o, "chance", 0, 100, c),
      lerInteiro(o, "cooldown_s", 5, 120, c),
    ]);
    if (erro !== null) return { ok: false, motivo: `custom.${erro}` };
    patch.custom = c as PatchCustomHub;
  }
  if (dados.auto !== undefined) {
    const o = objetoPlano(dados.auto);
    if (o === null) return { ok: false, motivo: "auto deve ser objeto" };
    const a: Record<string, unknown> = {};
    const erro = primeiroErro([
      lerBooleano(o, "pin", a),
      lerBooleano(o, "submit", a),
      lerBooleano(o, "only_move", a),
      lerInteiro(o, "delay", 0, 3000, a),
      lerInteiro(o, "jitter", 0, 500, a),
    ]);
    if (erro !== null) return { ok: false, motivo: `auto.${erro}` };
    patch.auto = a as PatchAutoHub;
  }
  if (dados.cfg !== undefined) {
    const o = objetoPlano(dados.cfg);
    if (o === null) return { ok: false, motivo: "cfg deve ser objeto" };
    const g: Record<string, unknown> = {};
    const erro = primeiroErro([
      lerEnumerado(o, "lang", ["pt", "en", "es", "fr", "de"], g),
      lerBooleano(o, "streamer", g),
      lerBooleano(o, "injecao", g),
      lerBooleano(o, "card", g),
    ]);
    if (erro !== null) return { ok: false, motivo: `cfg.${erro}` };
    patch.cfg = g as PatchCfgHub;
  }
  return { ok: true, patch };
}

/**
 * Valida uma requisicao do hub local (puro): metodo, tamanho, token, rate
 * limit, JSON e allow-list de acoes. Mesmas travas da ponte, allow-list propria.
 */
export function validarRequisicaoHub(entrada: {
  metodo: string | undefined;
  corpo: string;
  bytes?: number;
  cabecalhos?: Record<string, string | string[] | undefined>;
  token: string | null;
  limite: LimiteTaxaPonte;
}): ResultadoValidacaoHub {
  if (entrada.metodo !== "POST") return { ok: false, status: 405, erro: "metodo nao permitido" };
  const bytes = entrada.bytes ?? Buffer.byteLength(entrada.corpo, "utf8");
  if (bytes > LIMITE_CORPO_PONTE_BYTES) return { ok: false, status: 413, erro: "corpo maior que 4 KB" };
  if (!tokenPonteValido(entrada.cabecalhos ?? {}, entrada.token)) {
    return { ok: false, status: 401, erro: "token invalido" };
  }
  if (!entrada.limite.permitir()) return { ok: false, status: 429, erro: "rate limit" };
  let obj: unknown;
  try {
    obj = JSON.parse(entrada.corpo === "" ? "{}" : entrada.corpo) as unknown;
  } catch {
    return { ok: false, status: 400, erro: "json invalido" };
  }
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
    return { ok: false, status: 400, erro: "corpo deve ser objeto JSON" };
  }
  const dados = obj as Record<string, unknown>;
  if (!acaoHubValida(dados.acao)) {
    return { ok: false, status: 400, erro: "acao nao permitida" };
  }
  return { ok: true, acao: dados.acao, dados };
}

/**
 * Servidor HTTP local do dashboard (127.0.0.1): `/` serve o HTML gerado na
 * hora, `/api/dados` devolve JSON atualizado e `/mapa-heatmap.json` o heatmap;
 * le os logs a cada requisicao. `POST /api/hub` expoe a central de controle
 * (token opcional, rate limit, corpo <= 4 KB) quando `aoAcao` e informado.
 */
export function iniciarServidorDashboard(opcoes: {
  logDir: string;
  porta: number;
  host?: string;
  agora?: () => number;
  token?: string | null;
  maxPorMinuto?: number;
  aoAcao?: (acao: AcaoHub, dados: Record<string, unknown>) => Promise<unknown> | unknown;
}): Promise<ServidorDashboard> {
  const host = opcoes.host ?? "127.0.0.1";
  if (!Number.isInteger(opcoes.porta) || opcoes.porta < 0 || opcoes.porta > 65535) {
    return Promise.reject(new Error(`porta de dashboard invalida: ${opcoes.porta}`));
  }
  return new Promise((resolve, reject) => {
    const agora = opcoes.agora ?? (() => Date.now());
    const token = typeof opcoes.token === "string" && opcoes.token.trim() !== "" ? opcoes.token.trim() : null;
    const limite = new LimiteTaxaPonte(opcoes.maxPorMinuto ?? LIMITE_PONTE_POR_MINUTO_PADRAO, 60_000, agora);
    const responderJson = (res: ServerResponse, status: number, corpo: Record<string, unknown>): void => {
      responder(res, status, "application/json; charset=utf-8", JSON.stringify(corpo));
    };
    const servidor: Server = createServer((req: IncomingMessage, res: ServerResponse) => {
      try {
        const url = (req.url ?? "/").split("?")[0] ?? "/";
        if (url === "/api/hub") {
          if (req.method !== "POST") {
            responderJson(res, 405, { ok: false, erro: "metodo nao permitido" });
            return;
          }
          const partes: Buffer[] = [];
          let bytes = 0;
          let estourado = false;
          req.on("data", (chunk: Buffer) => {
            if (estourado) return;
            bytes += chunk.length;
            if (bytes > LIMITE_CORPO_PONTE_BYTES) {
              estourado = true;
              responderJson(res, 413, { ok: false, erro: "corpo maior que 4 KB" });
              req.destroy();
              return;
            }
            partes.push(chunk);
          });
          req.on("end", () => {
            if (estourado) return;
            const corpo = Buffer.concat(partes).toString("utf8");
            const v = validarRequisicaoHub({
              metodo: req.method,
              corpo,
              bytes,
              cabecalhos: req.headers as Record<string, string | string[] | undefined>,
              token,
              limite,
            });
            if (!v.ok) {
              responderJson(res, v.status, { ok: false, erro: v.erro });
              return;
            }
            if (opcoes.aoAcao === undefined) {
              responderJson(res, 503, { ok: false, erro: "hub indisponivel" });
              return;
            }
            const executar = opcoes.aoAcao;
            Promise.resolve()
              .then(() => executar(v.acao, v.dados))
              .then((resultado) => {
                responderJson(res, 200, { ok: true, acao: v.acao, resultado: resultado ?? null });
              })
              .catch(() => {
                responderJson(res, 500, { ok: false, erro: "falha ao executar acao" });
              });
          });
          req.on("error", () => {
            if (!estourado) responderJson(res, 400, { ok: false, erro: "requisicao invalida" });
          });
          return;
        }
        if (req.method !== "GET" && req.method !== "HEAD") {
          responder(res, 405, "text/plain; charset=utf-8", "metodo nao permitido");
          return;
        }
        if (url === "/api/dados") {
          responder(res, 200, "application/json; charset=utf-8", JSON.stringify(lerDadosDashboard(opcoes.logDir, agora())));
          return;
        }
        if (url === "/" || url === "/index.html") {
          responder(res, 200, "text/html; charset=utf-8", gerarDashboardHtml(lerDadosDashboard(opcoes.logDir, agora())));
          return;
        }
        if (url === "/mapa-heatmap.json") {
          const dados = lerDadosDashboard(opcoes.logDir, agora());
          responder(res, 200, "application/json; charset=utf-8", JSON.stringify(dados.heatmap));
          return;
        }
        responder(res, 404, "text/plain; charset=utf-8", "nao encontrado");
      } catch {
        responder(res, 500, "text/plain; charset=utf-8", "erro interno");
      }
    });
    servidor.once("error", (erro) => reject(erro));
    servidor.listen(opcoes.porta, host, () => {
      const end = servidor.address();
      const porta = end !== null && typeof end === "object" ? end.port : opcoes.porta;
      resolve({
        porta,
        url: `http://${host}:${porta}/`,
        fechar: () =>
          new Promise<void>((ok) => {
            try {
              servidor.close(() => ok());
            } catch {
              ok();
            }
          }),
      });
    });
  });
}
