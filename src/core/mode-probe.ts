/**
 * Sonda de modo: registra evidencias de WS, DOM e transicoes de rota/tela/modo
 * por rota do jogo. Pura (sem I/O): o host drena os registros e grava JSONL.
 */

import {
  avaliarTeamDuelsV2,
  extrairGameStateV2,
  mesclarGameStateV2,
  resumoGameStateV2,
  type AvaliacaoTeamDuelsV2,
  type GameStateV2,
  type ModoJogo,
  type ModoMovimento,
} from "./gamestate.js";
import {
  classificarTela,
  type ResultadoPartida,
  type SnapshotTelaDom,
  type TelaAutoplay,
} from "./tela.js";

export interface RegistroSonda {
  ts: string;
  epochMs: number;
  tipo: "ws" | "dom" | "transicao" | "modo" | "team-duels";
  rota: string;
  tela: TelaAutoplay;
  modo: ModoJogo;
  movimento: ModoMovimento;
  codigo: string | null;
  resumo: string;
  dados: Record<string, unknown>;
}

export interface EstadoSondaModo {
  rota: string;
  tela: TelaAutoplay;
  modo: ModoJogo;
  movimento: ModoMovimento;
  codigo: string | null;
  emFila: boolean;
  timeDuplas: boolean;
  eventosWs: number;
  eventosDom: number;
  transicoes: number;
  ultimoTitulo: string;
  ultimoSnapshot: SnapshotTelaDom | null;
  gameState: GameStateV2 | null;
  avaliacaoTeamDuels: AvaliacaoTeamDuelsV2 | null;
}

export class SondaModo {
  #estado: EstadoSondaModo;
  #fila: RegistroSonda[] = [];
  #seq = 0;

  constructor() {
    this.#estado = {
      rota: "",
      tela: "desconhecida",
      modo: "desconhecido",
      movimento: "unknown",
      codigo: null,
      emFila: false,
      timeDuplas: false,
      eventosWs: 0,
      eventosDom: 0,
      transicoes: 0,
      ultimoTitulo: "",
      ultimoSnapshot: null,
      gameState: null,
      avaliacaoTeamDuels: null,
    };
  }

  get estado(): EstadoSondaModo {
    return { ...this.#estado };
  }

  #criar(
    tipo: RegistroSonda["tipo"],
    agora: number,
    resumo: string,
    dados: Record<string, unknown>,
  ): RegistroSonda {
    this.#seq++;
    const st = this.#estado;
    return {
      ts: new Date(agora).toISOString(),
      epochMs: agora,
      tipo,
      rota: st.rota,
      tela: st.tela,
      modo: st.modo,
      movimento: st.movimento,
      codigo: st.codigo,
      resumo,
      dados: { seq: this.#seq, ...dados },
    };
  }

  #verificarTransicao(
    agora: number,
    antes: { rota: string; tela: TelaAutoplay; modo: ModoJogo; movimento: ModoMovimento },
    origem: "ws" | "dom",
    dados: Record<string, unknown> = {},
  ): void {
    const depois = {
      rota: this.#estado.rota,
      tela: this.#estado.tela,
      modo: this.#estado.modo,
      movimento: this.#estado.movimento,
    };
    const mudancas: string[] = [];
    if (antes.rota !== depois.rota) mudancas.push(`rota:${antes.rota || "—"}->${depois.rota || "—"}`);
    if (antes.tela !== depois.tela) mudancas.push(`tela:${antes.tela}->${depois.tela}`);
    if (antes.modo !== depois.modo) mudancas.push(`modo:${antes.modo}->${depois.modo}`);
    if (antes.movimento !== depois.movimento) mudancas.push(`movimento:${antes.movimento}->${depois.movimento}`);
    if (mudancas.length === 0) return;
    this.#estado.transicoes++;
    this.#fila.push(
      this.#criar("transicao", agora, mudancas.join(" · "), {
        origem,
        antes,
        depois,
        ...dados,
      }),
    );
  }

  /** Registra um frame WS bruto. Devolve o game state atual (se houver) e se mudou. */
  registrarWs(bruto: unknown, agoraMs: number = Date.now()): { estado: GameStateV2 | null; mudou: boolean } {
    const st = this.#estado;
    const antes = { rota: st.rota, tela: st.tela, modo: st.modo, movimento: st.movimento };
    const novo = extrairGameStateV2(bruto, new Date(agoraMs));
    if (novo === null) return { estado: st.gameState, mudou: false };
    const anterior = st.gameState;
    const mesclado = mesclarGameStateV2(anterior, novo);
    const resumo = resumoGameStateV2(mesclado);
    const mudou = JSON.stringify(resumo) !== JSON.stringify(anterior ? resumoGameStateV2(anterior) : null);
    st.gameState = mesclado;
    st.codigo = mesclado.codigo;
    st.modo = mesclado.modo;
    st.movimento = mesclado.movimento;
    st.emFila = mesclado.emFila;
    st.timeDuplas = mesclado.modo === "team-duel";
    st.eventosWs++;
    st.avaliacaoTeamDuels = avaliarTeamDuelsV2(mesclado);
    this.#fila.push(
      this.#criar("ws", agoraMs, `${mesclado.codigo} · ${resumo.modo} · ${resumo.movimento}`, {
        mudou,
        gameState: resumo,
        timeDuplas: st.timeDuplas,
        emFila: mesclado.emFila,
        rodada: mesclado.rodada
          ? {
              numero: mesclado.rodada.roundNumber,
              panoId: mesclado.rodada.panoId,
              isHealingRound: mesclado.rodada.isHealingRound,
              multiplier: mesclado.rodada.multiplier,
              damageMultiplier: mesclado.rodada.damageMultiplier,
            }
          : null,
      }),
    );
    if (st.avaliacaoTeamDuels.aplicavel) {
      this.#fila.push(
        this.#criar("team-duels", agoraMs, st.avaliacaoTeamDuels.valido ? "2v2 valido" : "2v2 incompleto", {
          avaliacao: st.avaliacaoTeamDuels,
        }),
      );
    }
    this.#verificarTransicao(agoraMs, antes, "ws");
    return { estado: mesclado, mudou };
  }

  /** Registra um snapshot DOM (classifica tela e detecta transicoes de tela/rota). */
  registrarDom(snapshot: SnapshotTelaDom, agoraMs: number = Date.now()): { tela: TelaAutoplay; mudou: boolean } {
    const st = this.#estado;
    const antes = { rota: st.rota, tela: st.tela, modo: st.modo, movimento: st.movimento };
    if (!snapshot.ok) {
      const registro = this.#criar("dom", agoraMs, "sonda DOM falhou", { ok: false, href: snapshot.href });
      this.#fila.push(registro);
      return { tela: st.tela, mudou: false };
    }
    const tela = classificarTela(snapshot);
    const rota = snapshot.rota || st.rota;
    const mudouTela = tela !== st.tela || rota !== st.rota;
    st.ultimoSnapshot = snapshot;
    st.ultimoTitulo = snapshot.titulo;
    st.rota = rota;
    st.tela = tela;
    st.eventosDom++;
    if (mudouTela) {
      this.#fila.push(
        this.#criar("dom", agoraMs, `rota ${rota} · tela ${tela}`, {
          href: snapshot.href,
          rota,
          tela,
          titulo: snapshot.titulo,
          botoes: snapshot.botoes.slice(0, 12).map((b) => ({
            texto: b.texto,
            desabilitado: b.desabilitado,
            x: Math.round(b.x),
            y: Math.round(b.y),
          })),
          guessPresente: snapshot.guessPresente,
          miniMapaPresente: snapshot.miniMapaPresente,
          corePresente: snapshot.corePresente,
          texto: snapshot.texto.slice(0, 240),
          agoraMs: snapshot.agoraMs,
        }),
      );
    }
    this.#verificarTransicao(agoraMs, antes, "dom", { tela, rota });
    return { tela, mudou: mudouTela };
  }

  registrarResultado(resultado: ResultadoPartida, agoraMs: number = Date.now()): void {
    this.#fila.push(this.#criar("modo", agoraMs, `resultado ${resultado}`, { resultado }));
  }

  /** Drena os registros acumulados desde a ultima chamada. */
  drenar(): RegistroSonda[] {
    if (this.#fila.length === 0) return [];
    return this.#fila.splice(0, this.#fila.length);
  }

  resumo(): Record<string, unknown> {
    const st = this.#estado;
    return {
      rota: st.rota,
      tela: st.tela,
      modo: st.modo,
      movimento: st.movimento,
      emFila: st.emFila,
      timeDuplas: st.timeDuplas,
      eventosWs: st.eventosWs,
      eventosDom: st.eventosDom,
      transicoes: st.transicoes,
      teamDuelsValido: st.avaliacaoTeamDuels?.valido ?? false,
      gameId: st.gameState?.gameId ?? null,
    };
  }
}
