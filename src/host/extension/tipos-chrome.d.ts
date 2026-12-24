// Declarações mínimas das APIs `chrome.*` usadas pela extensão MV3 (sem @types/chrome).
// Só o que sw.ts / bridge.ts consomem; qualquer ampliação deve espelhar o uso real.

declare namespace chrome {
  interface Port {
    readonly name: string;
    postMessage(message: unknown): void;
    disconnect(): void;
    readonly onMessage: { addListener(callback: (message: unknown) => void): void };
    readonly onDisconnect: { addListener(callback: () => void): void };
  }

  namespace runtime {
    function connect(connectInfo?: { name?: string }): Port;
    const onConnect: { addListener(callback: (port: Port) => void): void };
  }

  namespace storage {
    interface StorageArea {
      get(keys?: string | string[] | Record<string, unknown> | null): Promise<Record<string, unknown>>;
      set(items: Record<string, unknown>): Promise<void>;
      remove(keys: string | string[]): Promise<void>;
    }
    const local: StorageArea;
  }
}
