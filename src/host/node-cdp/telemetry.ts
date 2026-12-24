/**
 * Telemetria de rodadas do host (JSONL) e agregados para dashboard:
 * pontuacao plausivel, distancia/erro, pais, urgencia, tempo de palpite,
 * emojis trocados e resultado. Tudo puro e tolerante a lixo.
 */

export interface RegistroTelemetriaRodada {
  ts: string;
  rodada: number | null;
  panoId: string | null;
  pais: string | null;
  modo: string | null;
  lat: number | null;
  lng: number | null;
  palpite: { lat: number; lng: number } | null;
  distanciaM: number | null;
  pontuacao: number | null;
  urgencia: string | null;
  duracaoPalpiteMs: number | null;
  oponentePalpitouMs: number | null;
  emojiReacoes: number;
  oponenteEmotes: number;
  resultado: string | null;
}

export interface EntradaTelemetria {
  agoraMs?: number;
  rodada?: number | null;
  panoId?: string | null;
  pais?: string | null;
  modo?: string | null;
  lat?: number | null;
  lng?: number | null;
  palpite?: { lat: number; lng: number } | null;
  distanciaM?: number | null;
  urgencia?: string | null;
  duracaoPalpiteMs?: number | null;
  oponentePalpitouMs?: number | null;
  emojiReacoes?: number;
  oponenteEmotes?: number;
  resultado?: string | null;
}

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function inteiroNaoNeg(v: unknown): number {
  const n = num(v);
  return n === null ? 0 : Math.max(0, Math.trunc(n));
}

function texto(v: unknown, max = 120): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t.slice(0, max);
}

export function pontuacaoPlausivelM(distanciaM: number | null): number | null {
  if (distanciaM === null || !Number.isFinite(distanciaM) || distanciaM < 0) return null;
  const score = 5000 * Math.exp((-10 * distanciaM) / 18_499_075);
  return Math.min(5000, Math.max(0, Math.round(score)));
}

export function montarRegistroTelemetria(entrada: EntradaTelemetria): RegistroTelemetriaRodada {
  const agoraMs = num(entrada.agoraMs) ?? Date.now();
  const distanciaM = num(entrada.distanciaM);
  const lat = num(entrada.lat);
  const lng = num(entrada.lng);
  const palpiteBruto = entrada.palpite;
  const palpite =
    palpiteBruto !== null &&
    typeof palpiteBruto === "object" &&
    num(palpiteBruto.lat) !== null &&
    num(palpiteBruto.lng) !== null
      ? { lat: num(palpiteBruto.lat) as number, lng: num(palpiteBruto.lng) as number }
      : null;
  return {
    ts: new Date(agoraMs).toISOString(),
    rodada: (() => {
      const n = num(entrada.rodada);
      return n === null ? null : Math.max(0, Math.trunc(n));
    })(),
    panoId: texto(entrada.panoId, 128),
    pais: texto(entrada.pais, 8)?.toUpperCase() ?? null,
    modo: texto(entrada.modo, 16),
    lat,
    lng,
    palpite,
    distanciaM: distanciaM !== null && distanciaM >= 0 ? distanciaM : null,
    pontuacao: pontuacaoPlausivelM(distanciaM),
    urgencia: texto(entrada.urgencia, 16),
    duracaoPalpiteMs: (() => {
      const n = num(entrada.duracaoPalpiteMs);
      return n !== null && n >= 0 ? Math.round(n) : null;
    })(),
    oponentePalpitouMs: num(entrada.oponentePalpitouMs),
    emojiReacoes: inteiroNaoNeg(entrada.emojiReacoes),
    oponenteEmotes: inteiroNaoNeg(entrada.oponenteEmotes),
    resultado: texto(entrada.resultado, 24),
  };
}

export function parseLinhaTelemetria(linha: string): RegistroTelemetriaRodada | null {
  if (typeof linha !== "string" || linha.trim() === "") return null;
  try {
    const o = JSON.parse(linha) as Record<string, unknown>;
    if (o === null || typeof o !== "object" || Array.isArray(o)) return null;
    if (typeof o.ts !== "string") return null;
    return {
      ts: o.ts,
      rodada: num(o.rodada),
      panoId: texto(o.panoId, 128),
      pais: texto(o.pais, 8)?.toUpperCase() ?? null,
      modo: texto(o.modo, 16),
      lat: num(o.lat),
      lng: num(o.lng),
      palpite:
        o.palpite !== null && typeof o.palpite === "object" && !Array.isArray(o.palpite)
          ? (() => {
              const p = o.palpite as Record<string, unknown>;
              const pla = num(p.lat);
              const plo = num(p.lng);
              return pla !== null && plo !== null ? { lat: pla, lng: plo } : null;
            })()
          : null,
      distanciaM: num(o.distanciaM),
      pontuacao: num(o.pontuacao),
      urgencia: texto(o.urgencia, 16),
      duracaoPalpiteMs: num(o.duracaoPalpiteMs),
      oponentePalpitouMs: num(o.oponentePalpitouMs),
      emojiReacoes: inteiroNaoNeg(o.emojiReacoes),
      oponenteEmotes: inteiroNaoNeg(o.oponenteEmotes),
      resultado: texto(o.resultado, 24),
    };
  } catch {
    return null;
  }
}

export interface AgregadoPais {
  pais: string;
  total: number;
  pontuacaoMedia: number | null;
  distanciaMediaM: number | null;
  pctProximo200km: number | null;
}

export interface AgregadoCelula {
  indice: number;
  total: number;
  pontuacaoMedia: number;
  distanciaMediaM: number;
}

export interface ResumoTelemetria {
  total: number;
  pontuacaoMedia: number | null;
  distanciaMediaM: number | null;
  porPais: AgregadoPais[];
  porCelula: AgregadoCelula[];
  urgencia: Record<string, number>;
  tempoPalpite: { ate3s: number; de3a8s: number; de8a20s: number; acima20s: number; semDado: number };
  emojis: { enviados: number; recebidos: number };
}

/** Celula 36x26 (mesma grade do heatmap do mini-mapa) para lat/lng. */
export function celulaHeatmap(lat: number, lng: number, colunas = 36, linhas = 26): number {
  const c = Math.min(colunas - 1, Math.max(0, Math.floor(((lng + 180) / 360) * colunas)));
  const l = Math.min(linhas - 1, Math.max(0, Math.floor(((90 - lat) / 180) * linhas)));
  return l * colunas + c;
}

export function agregarTelemetria(registros: readonly RegistroTelemetriaRodada[]): ResumoTelemetria {
  const validos = registros.filter((r) => r !== null && typeof r === "object");
  const total = validos.length;
  const somaScore = validos.reduce((s, r) => s + (r.pontuacao ?? 0), 0);
  const comScore = validos.filter((r) => r.pontuacao !== null).length;
  const comDist = validos.filter((r) => r.distanciaM !== null);
  const somaDist = comDist.reduce((s, r) => s + (r.distanciaM ?? 0), 0);

  const paises = new Map<string, { total: number; somaScore: number; comScore: number; somaDist: number; comDist: number; bons: number }>();
  const celulas = new Map<number, { total: number; somaScore: number; comScore: number; somaDist: number; comDist: number }>();
  const urgencia: Record<string, number> = {};
  const tempo = { ate3s: 0, de3a8s: 0, de8a20s: 0, acima20s: 0, semDado: 0 };
  let emojiEnv = 0;
  let emojiRec = 0;
  for (const r of validos) {
    emojiEnv += r.emojiReacoes;
    emojiRec += r.oponenteEmotes;
    const chaveU = r.urgencia ?? "desconhecida";
    urgencia[chaveU] = (urgencia[chaveU] ?? 0) + 1;
    const t = r.duracaoPalpiteMs;
    if (t === null) tempo.semDado++;
    else if (t <= 3000) tempo.ate3s++;
    else if (t <= 8000) tempo.de3a8s++;
    else if (t <= 20000) tempo.de8a20s++;
    else tempo.acima20s++;
    const pais = r.pais ?? "??";
    const ac = paises.get(pais) ?? { total: 0, somaScore: 0, comScore: 0, somaDist: 0, comDist: 0, bons: 0 };
    ac.total++;
    if (r.pontuacao !== null) {
      ac.somaScore += r.pontuacao;
      ac.comScore++;
      if (r.pontuacao >= 4000) ac.bons++;
    }
    if (r.distanciaM !== null) {
      ac.somaDist += r.distanciaM;
      ac.comDist++;
    }
    paises.set(pais, ac);
    if (r.lat !== null && r.lng !== null) {
      const idx = celulaHeatmap(r.lat, r.lng);
      const cc = celulas.get(idx) ?? { total: 0, somaScore: 0, comScore: 0, somaDist: 0, comDist: 0 };
      cc.total++;
      if (r.pontuacao !== null) {
        cc.somaScore += r.pontuacao;
        cc.comScore++;
      }
      if (r.distanciaM !== null) {
        cc.somaDist += r.distanciaM;
        cc.comDist++;
      }
      celulas.set(idx, cc);
    }
  }
  const arred = (v: number): number => Math.round(v * 100) / 100;
  return {
    total,
    pontuacaoMedia: comScore > 0 ? arred(somaScore / comScore) : null,
    distanciaMediaM: comDist.length > 0 ? arred(somaDist / comDist.length) : null,
    porPais: [...paises.entries()]
      .map(([pais, a]) => ({
        pais,
        total: a.total,
        pontuacaoMedia: a.comScore > 0 ? arred(a.somaScore / a.comScore) : null,
        distanciaMediaM: a.comDist > 0 ? arred(a.somaDist / a.comDist) : null,
        pctProximo200km: a.comScore > 0 ? arred((a.bons / a.comScore) * 100) : null,
      }))
      .sort((a, b) => b.total - a.total || a.pais.localeCompare(b.pais)),
    porCelula: [...celulas.entries()]
      .map(([indice, c]) => ({
        indice,
        total: c.total,
        pontuacaoMedia: c.comScore > 0 ? arred(c.somaScore / c.comScore) : 0,
        distanciaMediaM: c.comDist > 0 ? arred(c.somaDist / c.comDist) : 0,
      }))
      .sort((a, b) => b.total - a.total),
    urgencia,
    tempoPalpite: tempo,
    emojis: { enviados: emojiEnv, recebidos: emojiRec },
  };
}

/** Distancia geodesica (Haversine, metros) entre dois pontos; null se invalido. */
export function distanciaHaversineM(lat1: number, lng1: number, lat2: number, lng2: number): number | null {
  if (![lat1, lng1, lat2, lng2].every((v) => typeof v === "number" && Number.isFinite(v))) return null;
  if (Math.abs(lat1) > 90 || Math.abs(lat2) > 90 || Math.abs(lng1) > 180 || Math.abs(lng2) > 180) return null;
  const R = 6_371_008.8;
  const rad = (g: number): number => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
  return R * c;
}

/** Carrega um JSONL de telemetria; linhas invalidas sao ignoradas. */
export function lerJsonlTelemetria(texto: string): RegistroTelemetriaRodada[] {
  const saida: RegistroTelemetriaRodada[] = [];
  if (typeof texto !== "string") return saida;
  for (const linha of texto.split(/\r?\n/)) {
    const r = parseLinhaTelemetria(linha);
    if (r !== null) saida.push(r);
  }
  return saida;
}
