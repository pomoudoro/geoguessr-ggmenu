/**
 * Servidor CDP falso minimo (HTTP /json/version + WebSocket RFC6455 sem
 * dependencias externas) para testes simulados do host.
 *
 * Implementa so o necessario do protocolo: handshake, frames de texto
 * (mascarados do cliente, sem mascara do servidor), ping/pong e close.
 */

import { createHash } from "node:crypto";
import { createServer, type Server } from "node:http";
import type { Duplex } from "node:stream";

export interface ComandoCdp {
  id?: number;
  method?: string;
  params?: Record<string, unknown>;
  sessionId?: string;
}

export type RespostaCdp = Record<string, unknown> | typeof SEM_RESPOSTA | undefined;

export const SEM_RESPOSTA: unique symbol = Symbol("sem-resposta");

export interface FakeCdpOpcoes {
  /** Responde comandos; `undefined` -> `{}`; `SEM_RESPOSTA` nao responde. */
  aoComando?: (msg: ComandoCdp, srv: FakeCdpServer) => RespostaCdp | Promise<RespostaCdp>;
}

const GUID_WS = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

function frameServidor(opcode: number, payload: Buffer): Buffer {
  const cab = opcode === 0x1 ? 0x81 : 0x80 | opcode;
  const len = payload.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.from([cab, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = cab;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = cab;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

export class FakeCdpServer {
  readonly mensagens: ComandoCdp[] = [];
  aoComando: ((msg: ComandoCdp, srv: FakeCdpServer) => RespostaCdp | Promise<RespostaCdp>) | null = null;
  #http: Server | null = null;
  #sockets = new Set<Duplex>();
  #buffers = new WeakMap<Duplex, Buffer>();
  porta = 0;

  get url(): string {
    return `ws://127.0.0.1:${this.porta}/devtools/browser/fake`;
  }

  async iniciar(): Promise<number> {
    if (this.aoComando === null) {
      this.aoComando = (msg) => {
        if (msg.method === "Target.getTargets") return { targetInfos: [] };
        return {};
      };
    }
    const srv = createServer((req, res) => {
      if (req.url === "/json/version") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ Browser: "FakeCdp/1.0", webSocketDebuggerUrl: this.url }));
        return;
      }
      res.writeHead(404);
      res.end("nao encontrado");
    });
    srv.on("upgrade", (req, socket) => {
      const chave = req.headers["sec-websocket-key"];
      if (typeof chave !== "string") {
        socket.destroy();
        return;
      }
      const accept = createHash("sha1").update(`${chave}${GUID_WS}`).digest("base64");
      socket.write(
        `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
      );
      this.#sockets.add(socket);
      this.#buffers.set(socket, Buffer.alloc(0));
      socket.on("data", (chunk: Buffer) => this.#aoDados(socket, chunk));
      const limpar = (): void => {
        this.#sockets.delete(socket);
      };
      socket.on("close", limpar);
      socket.on("error", limpar);
    });
    this.#http = srv;
    await new Promise<void>((resolve, reject) => {
      srv.once("error", reject);
      srv.listen(0, "127.0.0.1", () => resolve());
    });
    const end = srv.address();
    if (end === null || typeof end === "string") throw new Error("sem porta");
    this.porta = end.port;
    return this.porta;
  }

  #aoDados(socket: Duplex, chunk: Buffer): void {
    const atual = this.#buffers.get(socket) ?? Buffer.alloc(0);
    let buf = Buffer.concat([atual, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0] ?? 0;
      const b1 = buf[1] ?? 0;
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const mascarado = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f;
      let offset = 2;
      if (len === 126) {
        if (buf.length < 4) break;
        len = buf.readUInt16BE(2);
        offset = 4;
      } else if (len === 127) {
        if (buf.length < 10) break;
        len = Number(buf.readBigUInt64BE(2));
        offset = 10;
      }
      const maskLen = mascarado ? 4 : 0;
      if (buf.length < offset + maskLen + len) break;
      const mask = mascarado ? buf.subarray(offset, offset + 4) : null;
      offset += maskLen;
      const payload = Buffer.from(buf.subarray(offset, offset + len));
      if (mask !== null) {
        for (let i = 0; i < payload.length; i++) payload[i] = (payload[i] ?? 0) ^ (mask[i % 4] ?? 0);
      }
      buf = buf.subarray(offset + len);
      if (opcode === 0x8) {
        try {
          socket.write(frameServidor(0x8, Buffer.alloc(0)));
        } catch {
          /* socket fechado */
        }
        socket.end();
        return;
      }
      if (opcode === 0x9) {
        try {
          socket.write(frameServidor(0xa, payload));
        } catch {
          /* socket fechado */
        }
        continue;
      }
      if (opcode === 0x1 && fin) {
        this.#aoTexto(socket, payload.toString("utf8"));
      }
    }
    this.#buffers.set(socket, buf);
  }

  #aoTexto(socket: Duplex, texto: string): void {
    let msg: ComandoCdp;
    try {
      msg = JSON.parse(texto) as ComandoCdp;
    } catch {
      return;
    }
    this.mensagens.push(msg);
    void (async () => {
      let resposta: RespostaCdp = {};
      try {
        const r = this.aoComando !== null ? await this.aoComando(msg, this) : {};
        resposta = r === undefined ? {} : r;
      } catch (erro) {
        this.enviarRaw(socket, JSON.stringify({ id: msg.id, error: { code: -32000, message: String(erro) } }));
        return;
      }
      if (resposta === SEM_RESPOSTA || msg.id === undefined) return;
      this.enviarRaw(socket, JSON.stringify({ id: msg.id, result: resposta }));
    })();
  }

  enviarRaw(socket: Duplex, texto: string): void {
    try {
      socket.write(frameServidor(0x1, Buffer.from(texto, "utf8")));
    } catch {
      /* socket fechado */
    }
  }

  /** Envia um evento CDP a todos os clientes conectados. */
  enviarEvento(method: string, params: Record<string, unknown> = {}, sessionId?: string): void {
    const ev: Record<string, unknown> = { method, params };
    if (sessionId !== undefined) ev.sessionId = sessionId;
    const texto = JSON.stringify(ev);
    for (const socket of this.#sockets) this.enviarRaw(socket, texto);
  }

  /** Indice (na lista `mensagens`) do ultimo comando que casa com o filtro. */
  ultimoIndice(pred: (m: ComandoCdp) => boolean): number {
    for (let i = this.mensagens.length - 1; i >= 0; i--) {
      const m = this.mensagens[i];
      if (m !== undefined && pred(m)) return i;
    }
    return -1;
  }

  async fechar(): Promise<void> {
    for (const s of this.#sockets) {
      try {
        s.destroy();
      } catch {
        /* ignora */
      }
    }
    this.#sockets.clear();
    const srv = this.#http;
    this.#http = null;
    if (srv !== null) {
      await new Promise<void>((resolve) => {
        srv.close(() => resolve());
        setTimeout(resolve, 500).unref?.();
      });
    }
  }
}

export async function aguardar(cond: () => boolean, timeoutMs = 5000, rotulo = "condicao"): Promise<void> {
  const limite = Date.now() + timeoutMs;
  while (Date.now() < limite) {
    if (cond()) return;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`timeout aguardando ${rotulo}`);
}
