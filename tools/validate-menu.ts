// Validador do contrato do menu:
// compara menu.json (abas, secoes, notas, info, 26 controles e hotkeys) e
// config.example.json (22 chaves editaveis) com os literais esperados.
// Nao escreve em redteam-infra/. Uso: node tools/validate-menu.ts [--dir <pasta>]
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

type SecaoSpec = { kind: "section"; label: string };
type NotaSpec = { kind: "note"; text: string };
type ControleSpec = {
  kind?: undefined;
  id: string;
  label: string;
  widget: "toggle" | "dropdown" | "slider" | "button" | "keybind";
  default?: unknown;
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  hotkey?: string;
  data: string;
  offset: string;
};
type LinhaSpec = SecaoSpec | NotaSpec | ControleSpec;
type AbaSpec = {
  id: string;
  label: string;
  note: string;
  rows: LinhaSpec[];
  info: string[];
};

const SECAO = (label: string): SecaoSpec => ({ kind: "section", label });
const NOTA = (text: string): NotaSpec => ({ kind: "note", text });

// Literal esperado de menu.json + notas/info.
const ABAS_ESPERADAS: AbaSpec[] = [
  {
    id: "locator",
    label: "LOCATOR",
    note: "resolucao do pano e exibicao",
    rows: [
      SECAO("Pano"),
      {
        id: "loc.on",
        label: "Resolver pano",
        widget: "toggle",
        default: true,
        hotkey: "F3",
        data: "panoId da rodada",
        offset: "FILL",
      },
      {
        id: "loc.source",
        label: "Fonte",
        widget: "dropdown",
        options: ["metadata-api", "cache", "manual"],
        default: "metadata-api",
        data: "streetview/metadata",
        offset: "FILL",
      },
      {
        id: "loc.cache",
        label: "Cache por panoId",
        widget: "toggle",
        default: true,
        data: "cache por panoId",
        offset: "-",
      },
      {
        id: "loc.ttl",
        label: "TTL",
        widget: "slider",
        min: 1,
        max: 168,
        step: 1,
        default: 24,
        unit: "h",
        data: "-",
        offset: "-",
      },
      SECAO("Exibicao"),
      {
        id: "loc.confirm",
        label: "Confirmar pano",
        widget: "toggle",
        default: true,
        data: "-",
        offset: "-",
      },
      {
        id: "loc.hud",
        label: "HUD do pano",
        widget: "toggle",
        default: true,
        hotkey: "F4",
        data: "-",
        offset: "-",
      },
      {
        id: "loc.decimals",
        label: "Casas decimais",
        widget: "dropdown",
        options: ["4", "5", "6"],
        default: "5",
        data: "location.lat/lng",
        offset: "-",
      },
      {
        id: "loc.country",
        label: "Pais",
        widget: "toggle",
        default: true,
        data: "countryCode",
        offset: "FILL",
      },
      NOTA("data aponta para panoId da rodada; offset real ainda e FILL"),
      NOTA("metadata-api e a fonte primaria presumida; cache e manual sao fallback"),
      NOTA("decimais afetam a leitura de location.lat/lng, nao a resolucao do pano"),
    ],
    info: [
      "panoId da rodada via payload",
      "metadata-api sem key confirmada",
      "sem offset de engine",
    ],
  },
  {
    id: "mapa",
    label: "MAPA",
    note: "marcador e distancia",
    rows: [
      SECAO("Marcador"),
      {
        id: "map.marker",
        label: "Marcador",
        widget: "toggle",
        default: true,
        data: "location.lat/lng",
        offset: "-",
      },
      {
        id: "map.line",
        label: "Linha do palpite",
        widget: "toggle",
        default: true,
        data: "-",
        offset: "-",
      },
      {
        id: "map.dist",
        label: "Distancia",
        widget: "toggle",
        default: true,
        data: "distancia haversine",
        offset: "-",
      },
      SECAO("Mapa"),
      {
        id: "map.zoom",
        label: "Zoom",
        widget: "slider",
        min: 1,
        max: 6,
        step: 1,
        default: 3,
        data: "-",
        offset: "-",
      },
      {
        id: "map.style",
        label: "Estilo",
        widget: "dropdown",
        options: ["pin", "circle", "crosshair"],
        default: "crosshair",
        data: "-",
        offset: "-",
      },
      NOTA("distancia e haversine local entre palpite e coordenada resolvida"),
      NOTA("coordenada vem de metadata externa; o cliente nao calcula posicao"),
    ],
    info: ["location.lat/lng de metadata", "haversine local", "sem offset de engine"],
  },
  {
    id: "auto",
    label: "AUTO",
    note: "palpite automatico",
    rows: [
      SECAO("Execucao"),
      {
        id: "auto.pin",
        label: "Marcar palpite",
        widget: "toggle",
        default: false,
        data: "posicao do palpite",
        offset: "server:validation",
      },
      {
        id: "auto.submit",
        label: "Enviar palpite",
        widget: "toggle",
        default: false,
        data: "envio do palpite",
        offset: "server:validation",
      },
      {
        id: "auto.only_move",
        label: "So em movimento",
        widget: "toggle",
        default: true,
        data: "modo da partida",
        offset: "server:validation",
      },
      SECAO("Tempo"),
      {
        id: "auto.delay",
        label: "Atraso",
        widget: "slider",
        min: 50,
        max: 3000,
        step: 50,
        default: 400,
        unit: "ms",
        data: "-",
        offset: "-",
      },
      {
        id: "auto.jitter",
        label: "Jitter",
        widget: "slider",
        min: 0,
        max: 500,
        step: 10,
        default: 120,
        unit: "ms",
        data: "-",
        offset: "-",
      },
      NOTA("validacao de posicao, distancia e pontuacao ocorre no servidor"),
      NOTA("offset server:validation indica que a regra vive no servidor, nao no binario"),
      NOTA("defaults desligados: envio automatico exige ativacao explicita"),
    ],
    info: [
      "palpite validado server-side",
      "delay + jitter em ms",
      "sem offset de engine",
    ],
  },
  {
    id: "diag",
    label: "DIAG",
    note: "estado e captura",
    rows: [
      SECAO("Captura"),
      {
        id: "diag.frames",
        label: "Frames de rede",
        widget: "toggle",
        default: false,
        data: "frames WSS/XHR",
        offset: "FILL",
      },
      SECAO("Acoes"),
      {
        id: "diag.export",
        label: "Exportar log",
        widget: "button",
        data: "log JSONL",
        offset: "-",
      },
      {
        id: "diag.sel",
        label: "Inspecionar seletores",
        widget: "button",
        data: "seletores DOM",
        offset: "FILL",
      },
      {
        id: "diag.version",
        label: "Versao do app",
        widget: "button",
        data: "app:getVersion = 1.1.143",
        offset: "-",
      },
      NOTA("frames WSS/XHR ainda nao foram capturados; offset FILL"),
      NOTA("seletores DOM sao observaveis sem offset de memoria"),
      NOTA("app:getVersion reporta 1.1.143 no build steam-app"),
    ],
    info: ["frames WSS/XHR pendente", "seletores DOM", "app:getVersion = 1.1.143"],
  },
  {
    id: "cfg",
    label: "CFG",
    note: "preferencias",
    rows: [
      SECAO("Atalhos"),
      {
        id: "cfg.hotkey",
        label: "Atalho do menu",
        widget: "keybind",
        default: "F8",
        data: "-",
        offset: "-",
      },
      {
        id: "cfg.kill",
        label: "Atalho de kill switch",
        widget: "keybind",
        default: "F9",
        data: "-",
        offset: "-",
      },
      SECAO("Comportamento"),
      {
        id: "cfg.stealth",
        label: "Suprimir excecao",
        widget: "toggle",
        default: true,
        data: "supressao de excecao",
        offset: "-",
      },
      {
        id: "cfg.reset",
        label: "Resetar preferencias",
        widget: "button",
        data: "-",
        offset: "-",
      },
      NOTA("F8 abre o menu; F9 encerra a sobreposicao"),
      NOTA("supressao de excecao reduz ruido de UI, nao evasao de AC"),
    ],
    info: ["preferencias locais", "atalhos F8/F9", "sem offset de engine"],
  },
];

// Literal esperado de config.example.json.
const CONFIG_ESPERADO: Record<string, unknown> = {
  "loc.on": true,
  "loc.source": "metadata-api",
  "loc.cache": true,
  "loc.ttl": 24,
  "loc.confirm": true,
  "loc.hud": true,
  "loc.decimals": "5",
  "loc.country": true,
  "map.marker": true,
  "map.line": true,
  "map.dist": true,
  "map.zoom": 3,
  "map.style": "crosshair",
  "auto.pin": false,
  "auto.submit": false,
  "auto.only_move": true,
  "auto.delay": 400,
  "auto.jitter": 120,
  "diag.frames": false,
  "cfg.hotkey": "F8",
  "cfg.kill": "F9",
  "cfg.stealth": true,
};

type Diff = { caminho: string; esperado: string; obtido: string };

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function fmt(v: unknown): string {
  return v === undefined ? "(ausente)" : JSON.stringify(v);
}

function comparar(esperado: unknown, obtido: unknown, caminho: string, diffs: Diff[]): void {
  if (Array.isArray(esperado)) {
    if (!Array.isArray(obtido)) {
      diffs.push({ caminho, esperado: fmt(esperado), obtido: fmt(obtido) });
      return;
    }
    if (esperado.length !== obtido.length) {
      diffs.push({
        caminho: `${caminho}.length`,
        esperado: String(esperado.length),
        obtido: String(obtido.length),
      });
    }
    const n = Math.min(esperado.length, obtido.length);
    for (let i = 0; i < n; i++) {
      comparar(esperado[i], obtido[i], `${caminho}[${i}]`, diffs);
    }
    return;
  }
  if (ehObjeto(esperado)) {
    if (!ehObjeto(obtido)) {
      diffs.push({ caminho, esperado: fmt(esperado), obtido: fmt(obtido) });
      return;
    }
    const chavesEsp = Object.keys(esperado);
    const chavesObt = Object.keys(obtido);
    for (const k of chavesEsp) {
      const sub = caminho ? `${caminho}.${k}` : k;
      if (!(k in obtido)) {
        diffs.push({ caminho: sub, esperado: fmt(esperado[k]), obtido: "(ausente)" });
      } else {
        comparar(esperado[k], obtido[k], sub, diffs);
      }
    }
    for (const k of chavesObt) {
      if (!(k in esperado)) {
        const sub = caminho ? `${caminho}.${k}` : k;
        diffs.push({ caminho: sub, esperado: "(ausente)", obtido: fmt(obtido[k]) });
      }
    }
    return;
  }
  if (!Object.is(esperado, obtido)) {
    diffs.push({ caminho: caminho || "(raiz)", esperado: fmt(esperado), obtido: fmt(obtido) });
  }
}

function resumoSpec() {
  const controles = ABAS_ESPERADAS.flatMap((a) => a.rows).filter(
    (r): r is ControleSpec => r.kind === undefined,
  );
  const botoes = controles.filter((c) => c.widget === "button");
  const editaveis = controles.filter((c) => c.widget !== "button");
  const ids = controles.map((c) => c.id);
  const idsUnicos = new Set(ids);
  if (controles.length !== 26 || botoes.length !== 4 || editaveis.length !== 22) {
    throw new Error(
      `especificacao interna invalida: ${controles.length} controles, ${botoes.length} botoes, ${editaveis.length} editaveis`,
    );
  }
  if (idsUnicos.size !== controles.length) {
    throw new Error("especificacao interna invalida: id de controle duplicado");
  }
  const chavesEditaveis = editaveis.map((c) => c.id);
  const chavesConfig = Object.keys(CONFIG_ESPERADO);
  if (
    chavesEditaveis.length !== chavesConfig.length ||
    chavesEditaveis.some((id, i) => id !== chavesConfig[i])
  ) {
    throw new Error("especificacao interna invalida: ordem das chaves de config diverge dos controles");
  }
  for (const c of editaveis) {
    if (!Object.is(c.default, CONFIG_ESPERADO[c.id])) {
      throw new Error(`especificacao interna invalida: default de ${c.id} diverge do config`);
    }
  }
  return { controles, botoes, editaveis };
}

function lerJson(caminho: string): { valor: unknown; bytes: Buffer } {
  const bytes = readFileSync(caminho);
  let texto = bytes.toString("utf8");
  if (texto.charCodeAt(0) === 0xfeff) texto = texto.slice(1);
  return { valor: JSON.parse(texto), bytes };
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex").toUpperCase();
}

function parseArgs(argv: string[]): { dir: string | null; help: boolean } {
  let dir: string | null = null;
  let help = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i] ?? "";
    if (a === "-h" || a === "--help") {
      help = true;
    } else if (a === "--dir") {
      const v = argv[++i];
      if (!v) throw new Error("--dir exige um caminho");
      dir = v;
    } else if (a.startsWith("--dir=")) {
      const v = a.slice("--dir=".length);
      if (!v) throw new Error("--dir= exige um caminho");
      dir = v;
    } else {
      throw new Error(`argumento desconhecido: ${a}`);
    }
  }
  return { dir, help };
}

function main(): number {
  let args: { dir: string | null; help: boolean };
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`validate-menu: ${String((e as Error).message)}`);
    return 2;
  }
  if (args.help) {
    console.log(
      "Uso: node tools/validate-menu.ts [--dir <pasta>]\n" +
        "Default: ../redteam-infra/menus/geoguessr-duels (relativo a este repositorio)",
    );
    return 0;
  }

  const padrao = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "..",
    "redteam-infra",
    "menus",
    "geoguessr-duels",
  );
  const dir = path.resolve(args.dir ?? padrao);
  const alvoMenu = path.join(dir, "menu.json");
  const alvoConfig = path.join(dir, "config.example.json");

  const spec = resumoSpec();
  const diffs: Diff[] = [];
  const problemas: string[] = [];
  let menuSha = "";
  let configSha = "";
  let menuBytes = 0;
  let configBytes = 0;

  try {
    const menu = lerJson(alvoMenu);
    menuSha = sha256(menu.bytes);
    menuBytes = menu.bytes.length;
    if (!ehObjeto(menu.valor)) {
      problemas.push("menu.json: raiz deve ser um objeto JSON");
    } else {
      comparar(ABAS_ESPERADAS, menu.valor.tabs, "tabs", diffs);
    }
  } catch (e) {
    problemas.push(`menu.json: falha ao ler/interpretar ${alvoMenu}: ${String((e as Error).message)}`);
  }

  try {
    const cfg = lerJson(alvoConfig);
    configSha = sha256(cfg.bytes);
    configBytes = cfg.bytes.length;
    if (!ehObjeto(cfg.valor)) {
      problemas.push("config.example.json: raiz deve ser um objeto JSON");
    } else {
      const real = cfg.valor;
      const chavesEsp = Object.keys(CONFIG_ESPERADO);
      const chavesObt = Object.keys(real);
      for (const k of chavesEsp) {
        if (!(k in real)) {
          diffs.push({
            caminho: `config.${k}`,
            esperado: fmt(CONFIG_ESPERADO[k]),
            obtido: "(ausente)",
          });
        } else if (!Object.is(CONFIG_ESPERADO[k], real[k])) {
          diffs.push({
            caminho: `config.${k}`,
            esperado: fmt(CONFIG_ESPERADO[k]),
            obtido: fmt(real[k]),
          });
        }
      }
      for (const k of chavesObt) {
        if (!(k in CONFIG_ESPERADO)) {
          diffs.push({
            caminho: `config.${k}`,
            esperado: "(ausente)",
            obtido: fmt(real[k]),
          });
        }
      }
      if (
        chavesObt.length === chavesEsp.length &&
        chavesEsp.every((k) => k in real) &&
        chavesEsp.some((k, i) => chavesObt[i] !== k)
      ) {
        const i = chavesEsp.findIndex((k, idx) => chavesObt[idx] !== k);
        diffs.push({
          caminho: "config.(ordem das chaves)",
          esperado: JSON.stringify(chavesEsp),
          obtido: JSON.stringify(chavesObt),
        });
        problemas.push(`config.example.json: ordem das chaves diverge de §7.3 (primeira em [${i}])`);
      }
    }
  } catch (e) {
    problemas.push(
      `config.example.json: falha ao ler/interpretar ${alvoConfig}: ${String((e as Error).message)}`,
    );
  }

  if (problemas.length > 0 || diffs.length > 0) {
    console.error("validate-menu: FALHOU");
    console.error(`dir: ${dir}`);
    for (const p of problemas) console.error(`ERRO ${p}`);
    for (const d of diffs) {
      console.error(`DIFF ${d.caminho}: esperado=${d.esperado} obtido=${d.obtido}`);
    }
    console.error(`total: ${problemas.length} erro(s), ${diffs.length} divergencia(s)`);
    return 1;
  }

  const secoes = ABAS_ESPERADAS.flatMap((a) => a.rows).filter((r) => r.kind === "section").length;
  const notas = ABAS_ESPERADAS.flatMap((a) => a.rows).filter((r) => r.kind === "note").length;
  const infos = ABAS_ESPERADAS.reduce((n, a) => n + a.info.length, 0);
  console.log("validate-menu: OK");
  console.log(`dir: ${dir}`);
  console.log(
    `menu.json: ${ABAS_ESPERADAS.length} abas (${ABAS_ESPERADAS.map((a) => a.label).join("/")}), ` +
      `${spec.controles.length} controles (${spec.botoes.length} botoes, ${spec.editaveis.length} editaveis), ` +
      `${secoes} secoes, ${notas} notas, ${infos} infos, hotkeys/data/offset/faixas/defaults identicos ao contrato do menu`,
  );
  console.log(
    `config.example.json: ${Object.keys(CONFIG_ESPERADO).length} chaves editaveis na ordem de §7.3, valores identicos`,
  );
  console.log(`arquivos: menu.json ${menuBytes} B sha256=${menuSha}; config.example.json ${configBytes} B sha256=${configSha}`);
  console.log("menu.md: nao validado (inconsistente com menu.json; correcao e do dono do redteam-infra na Fase 5)");
  return 0;
}

try {
  process.exitCode = main();
} catch (e) {
  console.error(`validate-menu: erro interno: ${String((e as Error).stack ?? e)}`);
  process.exitCode = 2;
}
