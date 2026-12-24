/**
 * Storage de cache em disco (Node). Fica fora de `cache.ts` para que o
 * núcleo do Resolver (`cache`, `pano`, `metadata-client`, `resolver`,
 * `ratelimit`) permaneça livre de imports `node:*` e possa ser bundleado
 * para browser.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { CacheStorage } from "./cache.js";

export class FileStorage implements CacheStorage {
  readonly #diretorio: string;

  constructor(diretorio: string) {
    this.#diretorio = diretorio;
  }

  ler(panoId: string): string | null {
    try {
      return readFileSync(this.#caminho(panoId), "utf8");
    } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw erro;
    }
  }

  gravar(panoId: string, bruto: string): void {
    mkdirSync(this.#diretorio, { recursive: true });
    writeFileSync(this.#caminho(panoId), bruto, "utf8");
  }

  #caminho(panoId: string): string {
    if (!/^[A-Za-z0-9_-]+$/.test(panoId)) {
      throw new Error(`panoId inseguro para nome de arquivo: ${JSON.stringify(panoId)}`);
    }
    return join(this.#diretorio, `${panoId}.json`);
  }
}
