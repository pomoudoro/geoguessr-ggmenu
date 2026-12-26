# GeoGuessr Menu

```text
  ____  _____   ___    ____  _   _  _____  ____   ____   ____      __  __  _____  _   _  _   _ 
 / ___|| ____| / _ \  / ___|| | | || ____|/ ___| / ___| |  _ \    |  \/  || ____|| \ | || | | |
| |  _ |  _|  | | | || |  _ | | | ||  _|  \___ \ \___ \ | |_) |   | |\/| ||  _|  |  \| || | | |
| |_| || |___ | |_| || |_| || |_| || |___  ___) | ___) ||  _ <    | |  | || |___ | |\  || |_| |
 \____||_____| \___/  \____| \___/ |_____||____/ |____/ |_| \_\   |_|  |_||_____||_| \_| \___/ 
```

**Overlay (HUD + panel) + keyless resolver + local minimap + AUTO-PIN/GUESS with humanized mouse + Humanizer + Quickplay Autoplay** for **GeoGuessr Duels** — both in the Steam app (via CDP, no injection) and as an MV3 extension for Chromium browsers (Chrome/Edge).

> **100% keyless** · no API key · no injection · no telemetry · no admin · **PT/EN/ES/FR/DE** · [README em português](README.md)

| `408` unit tests | `Node 24.15.0` portable runtime bundled | `Steam` app 3478870 | `Chrome/Edge` ≥ 116 |
|---|---|---|---|
| `node:test`, 0 fail | `node\node.exe` SHA-256 verified | CDP host + Core | MV3 extension |

---

## Contents

- [Download and run (2 minutes)](#download-and-run-2-minutes)
- [What it does](#what-it-does)
- [Requirements](#requirements)
- [Using it on Steam (GeoGuessr Duels)](#using-it-on-steam-geoguessr-duels)
- [Using it in the browser (MV3 extension)](#using-it-in-the-browser-mv3-extension)
- [Panel, HUD and shortcuts](#panel-hud-and-shortcuts)
- [Local dashboard and hub](#local-dashboard-and-hub)
- [AUTO-PIN, GUESS and Humanizer](#auto-pin-guess-and-humanizer)
- [Quickplay Autoplay and Legit mode](#quickplay-autoplay-and-legit-mode)
- [Host flags (advanced)](#host-flags-advanced)
- [Testing status](#testing-status)
- [Development](#development)
- [Privacy and keyless mode](#privacy-and-keyless-mode)
- [Version and integrity](#version-and-integrity)

---

## Download and run (2 minutes)

**Option A — `.exe` installer (recommended; no admin, no Node install):**

1. Download `geoguessr-menu-v1.4.0-setup.exe` from Releases and double-click it. (An unsigned binary may trigger SmartScreen: "More info" → "Run anyway".)
2. The installer asks for a folder (default `%LOCALAPPDATA%\GeoGuessrMenu`), decrypts the payload in memory, extracts the files, verifies `ARQUIVOS.sha256`, creates Desktop shortcuts (**Steam/Legit**, **Auto-pin**, **Autoplay**, **Autoplay legit**, **Extension**) and runs the verification with the bundled Node 24.
3. With Steam open and logged in, launch the game through **GeoGuessr Menu (Steam)** (profile **Legit**) or pick another shortcut. In-game, `RShift` opens the panel.

Silent install: `geoguessr-menu-v1.4.0-setup.exe /silent /dir "C:\GeoGuessrMenu" /no-shortcuts` (see `/help`).

**Option B — portable ZIP (no installer):**

1. Download `geoguessr-menu-v1.4.0.zip`, extract it (e.g. `C:\GeoGuessrMenu`) and run `instalar.bat` (or `instalar.bat -Verificar`). The portable Node 24 is included as `node\node.exe`.
2. Open the game through one of the launchers (`iniciar-steam.bat`, `iniciar-steam-autopin.bat`, `iniciar-steam-auto.bat`, `iniciar-steam-auto-legit.bat`, `iniciar-steam-team.bat`, `iniciar-steam-nomove.bat` or `iniciar-steam-nmpz.bat`).

In either option, the first-session tip shows in the HUD for ~10 s (`RShift painel · F7 pausa · F9 desliga`) and the panel opens a **3-card onboarding wizard** (welcome, Steam/game detection, update + extension helper). Press `RShift` to open the panel and choose a preset (**Legit** / **Auto-pin** / **Autoplay solo** / opt-in **Competitive**), the language (**PT/EN/ES/FR/DE** in the header), the **META** tab (117-country tier list, clues, country card and offline quiz) or enable "Avançado" for DIAG/CFG. The launcher also auto-detects Steam/game, prints an update notice, shows a tray icon (`-SemTray` / `-SemUpdate` disable them) and accepts `-SemInjecao` to start without deep injection (`--no-injecao`) and `-SemCard` to hide the HUD country card (`--no-card`).

> Building from source: `npm ci && npm run build && npm run build:core && npm run build:ext && npm run empacotar && npm run build:installer` produces the ZIP and `.exe` in `release/`.

### Quick checklist

- [ ] The folder contains `iniciar-steam.bat`, `instalar.ps1` and `dist\host\node-cdp\cli.js`.
- [ ] `iniciar-steam.bat -DryRun` prints the `GeoGuessr.exe` path and host command with no errors.
- [ ] With Steam open and logged in, `iniciar-steam.bat` connects and the HUD appears in the top-left corner.
- [ ] `RShift` opens the panel, `F3`/`F4` toggle resolver/HUD and `F9` is the kill switch.
- [ ] Pick a profile: **Legit** (manual), **Auto-pin** (`-AutoPin`), **Autoplay solo** (`-Auto`), **Autoplay legit** (`-AutoLegit`), **Team** (`-Team`) or **No Move/NMPZ** (`-NoMove`/`-NMPZ`).

---

## What it does

- **Pano HUD**: pano ID, round, country, coordinates, distance to guess, source and resolution latency (2 lines, top-left).
- **GG panel (`RShift`)**: dark "slate glass" UI with preset cards (**Legit**, **Auto-pin**, **Autoplay solo**, **Competitive**), a **PT/EN/ES/FR/DE** language selector in the header, live status + **Pause/Resume** + kill switch, 5 blocks (Resolver / AUTO / Humanizer / Autoplay / CUSTOM) and basic/Advanced grouping. Without "Advanced" you get 15 essential controls and 7 tabs (including **META**); "Advanced" reveals all 60 controls (56 editable + 4 buttons) and 9 tabs (`DIAG`/`CFG`). Preferences live in `localStorage` (`gg_core_cfg_v1`).
- **PT/EN/ES/FR/DE i18n**: panel, HUD, presets, tooltips, onboarding and diagnostics are translated through central dictionaries (`src/core/i18n.ts` + ES/FR/DE catalogs); `cfg.lang` defaults to `pt`, selected in the header or via host `--lang`. Data and existing IDs never change.
- **META tier list, country card and offline quiz**: a **META** tab with 117 countries in tiers **S/A/B/C**, plates, driving side, landscape, bollards, road lines and a clue; local search in PT or EN (accent-insensitive, any field), tier filter and an offline quiz (multiple choice or flashcard), no network. The HUD country card shows tier, continent, clues and key clue for the resolved country (controlled by `cfg.card`, default on).
- **Keyless resolver**: resolves country and approximate coordinates for the current pano through the public `GetMetadata` route (no API key), with a one-shot keyless fallback route (`rota: "b"|"c"`) when the primary route exhausts retries. Network source: `keyless-rpc`; `manual` is also supported. Local cache per `panoId` with TTL, expired-cache fallback at ×0.5 confidence, retry with backoff+jitter for `UPSTREAM`/`TIMEOUT`, **single-flight per `panoId`** (concurrent calls for the same pano share one fetch/cache/log) and status/reason diagnostics.
- **Local minimap**: Web Mercator projection, pano/guess markers, guess line, haversine distance, zoom and styles — no external tiles; land/water mask that never shifts the final guess click.
- **AUTO-PIN + GUESS**: places the resolved guess on the map and optionally clicks GUESS; by default only on Move rounds (`auto.only_move`). Retries and DOM fallback when CDP times out.
- **Humanizer**: per-profile spatial offset (never 0 m; rare 0.5–3 km tail), lognormal delay (1.5–6 s), Bezier mouse with overshoot/micro-pauses, 60–140 ms press time, Street View camera actions (`zoom`, `drag`, `scan360`, `andar`) and minimap gestures.
- **Quickplay Autoplay**: full solo/team/daily queue flow (Quickplay → mode → lobby → PLAY → ready/rejoin → match → result → cooldown → Play again), state and humanized session persistence, hourly cap, loss streak stop, F7 pause/resume, safe abort on unknown/ranked screens, **deterministic Legit mode** (cedes 1 match per cycle), profiles for Team Duels 2v2, No Move and NMPZ, and an **opt-in Competitive mode** (`--autoplay-mode competitive`: Duels placement series with `PLAY NEXT DUEL`, `JOIN DIVISION`/`CONTINUE` and clean `competitive-liga` stop).
- **CUSTOM / chat emojis**: reacts to opponent chat emojis (mirror, GG or random) with cooldown and safety guard; off by default, enabled by the Autoplay solo preset and `-Auto`.
- **Local dashboard and hub**: dark dashboard at `http://127.0.0.1:8765/` (KPIs, heatmap, country performance, urgency/time, autoplay, map clicks and rounds) plus a **Control Center** card (autoplay on/off, pause/resume, preset/mode/legit/emoji/language/deep injection, status and recent logs) backed by `POST /api/hub`. Telemetry JSONL, PNG+JSON snapshots, optional webhook and a local HTTP bridge (`127.0.0.1:8787`).
- **Streamer mode and kill switch**: `--streamer` hides HUD/panel/tip; `F9` tears down the overlay and stops work immediately.
- **Verifiable distribution**: deterministic ZIP with `ARQUIVOS.sha256` and an `.exe` installer whose payload is encrypted with **AES-256-CBC + HMAC-SHA256** (PBKDF2-HMAC-SHA256, 100k iterations), decrypted only in memory after HMAC validation; ZIP and `.exe` hashes ship as release assets.
- **Local OCR + optional country model (Stage 4)**: embedded WASM OCR (`tesseract.js`, Apache-2.0, ~8.3 MB in `dist/ocr/`, `eng+por`) reads signs/street names/language from the pano screenshot with zero network; clue heuristics (`core/pistas.ts`) combine plates, TLD, phone, currency, script and country names (115-country centroids). The optional **GeoCLIP** pack (~210 MB, ONNX q4 via onnxruntime-web, MIT/Apache-2.0) is installed with one hub click, verified by pinned size + SHA-256, runs 100% locally (~30 s CPU), and is never required.
- **Quality**: 408 unit tests (`node:test`, 407 pass + 1 optional skipped), TypeScript/esbuild builds, GitHub Actions CI (tests, builds, `core.js` parity, keyless/browser-safe guards) and recorded live verification in [docs/TESTES.md](docs/TESTES.md).
- **Main-world hooks and optional deep injection (S-tier)**: boot script in all game frames/workers (`--hooks`), `Fetch.enable` with an explicit allowlist and fail-safe (`--fetch-intercept`), `google.maps` instrumentation with opt-in direct mode (`--maps-hook`, `--maps-direct`), synthetic game WebSocket sending (`--ws-send`, `ChatMessage`/`Emote` actions validated against the observed-frame allowlist, with transient HUD feedback) and `ws-send` parity in the hub/bridge/extension. The **Deep injection** toggle (`cfg.injecao`, default on) in the CFG tab, the hub checkbox, `--injecao/--no-injecao` and launcher `-SemInjecao` turn hooks/Fetch/ws-send off at boot or at runtime while keeping overlay, auto-pin, keyless resolution, onboarding and the DOM fallback working; re-enabling reinstalls hooks/Fetch on active sessions.
- **Onboarding and launcher (Stage 5)**: first-run 3-card wizard (welcome/shortcuts, host-provided Steam/game detection, update + extension helper) persisted in `gg_core_onboarding_v1`; the launcher auto-detects Steam/game via registry + `libraryfolders.vdf`, starts Steam when closed, shows an update notice (local cache + GitHub, `-SemUpdate` disables), runs a tray icon with menu (dashboard HTML, logs, extension helper, exit; `-SemTray` disables) and `extensao.bat` validates hashes, opens the folder, copies the path, opens the browser and tells you to type `edge://extensions`/`chrome://extensions` in the address bar (internal pages do not open from the command line).
- **MV3 browser extension**: ships the same Core bundle plus a keyless service worker resolver and a bridge that detects the page `panoId` on GeoGuessr and, through main-hook adapters, on open-source clones **OpenGuessr**, **WorldGuessr**, **FreeGuessr**, **GuessWhereYouAre** (`.com`/`.info`) and **Geotastic** (tile/embed/FreeGuessr wrapper URLs, WS/API JSON, DOM and resources; no network, never copies clone API keys from URLs). Clone parity (URL/DOM/resource/WS/fetch/`ws-send`) is exercised against the real `extension/dist/main-hook.js` and `bridge.js` bundles in a sandbox.
- **Optional CDP screencast and extension parity (S-tier, Stage 5)**: `--screencast` (default off) enables `Page.startScreencast` in the host and uses the latest fresh PNG frame (memoized center crop, age/size caps in memory, `Page.screencastFrameAck` on every frame) as the OCR/AI image source, falling back to `Page.captureScreenshot` with a center clip when no fresh frame exists or the format is JPEG; `Page.stopScreencast` is sent on detach, reconnect and shutdown. The MV3 extension keeps `permissions: ["storage"]` and the shared main hook on clones; the `chrome.debugger`/`declarativeNetRequest` feasibility review lives in [docs/SPIKE-EXTENSAO.md](docs/SPIKE-EXTENSAO.md) (no extra permissions).
- **HUD country card and offline quiz (S-tier, Stage 6)**: the country card appears in the HUD once the country is resolved (`estado.resposta.pais`), showing name, tier, continent, plates, driving side, landscape, bollards, road lines and key clue in all 5 languages; it hides and clears when the HUD is off, in streamer mode, after the kill switch, with `cfg.card` off or for a country outside the tier list. The tier list (`src/core/tierlist.ts`) grew from 42 to **117 countries**, ID-aligned with every country in `src/core/pistas.ts` (tiers S 11, A 36, B 59, C 11) while keeping the original 42 entries and PT/EN strings, with case/trim-tolerant `paisMetaPorId`. The offline quiz in the **META** tab offers multiple choice (4 options) and flashcard (reveal), clue fields clue/landscape/plates/bollards/lines/random, in-memory score/correct/streak/best, `1`–`4`/`Enter`/`Space` shortcuts (only with the panel open on META and outside text fields), no network and no dependencies; the pure logic (`criarEstadoQuiz`, `gerarPerguntaQuiz`, `verificarRespostaQuiz`, `atualizarPlacarQuiz`, `sortearPaisQuiz`) accepts an injectable RNG. The card is controlled by `cfg.card` (default on) in the CFG tab, hub checkbox, `--card/--no-card` and launcher `-SemCard`.
- **Isolated native-injection spike (S-tier, Stage 7)**: [docs/SPIKE-NATIVO.md](docs/SPIKE-NATIVO.md) (PT) records the static review of the Steam client (`GeoGuessr.exe` x64 on Electron, `resources/app.asar`, `webPreferences`, game iframe, OAuth popup, `steam_api64.dll` via `koffi`) and compares the current CDP + MV3 extension path with in-process/CEF evaluation, MinHook on WinHTTP/WebSocket and DLL injection (`CreateRemoteThread`/manual map/proxy/`AppInit_DLLs`/`--inspect`). Recommendation: **no-go** for native injection in the default package at this stage, with revisit conditions; no injector/DLL/MinHook was compiled or executed and the report stays out of the ZIP/installer.

---

## Requirements

- Windows 10/11 (x64) for the launchers/installers.
- **GeoGuessr Duels** installed through Steam (default path `C:\Program Files (x86)\Steam\steamapps\common\GeoGuessr Duels\GeoGuessr.exe`; use `-Jogo` for another path).
- **Steam** open and logged in to the game account.
- Chrome, Edge or another Chromium browser ≥ 116 for the extension.
- **End users do not need Node.js**: the package bundles `node\node.exe` (Node 24.15.0, SHA-256 verified). Node 24 on `PATH` is only a fallback and is required for development/tests.

The release package needs **no `npm install`**: `dist/`, `extension/dist/` and `node/node.exe` ship ready. The `.exe` installer uses only .NET Framework 4.x and Windows PowerShell.

---

## Using it on Steam (GeoGuessr Duels)

| Script | Profile |
|---|---|
| `iniciar-steam.bat` | **Default / Legit**: overlay + HUD + panel + keyless resolver + minimap (`--port 9222 --no-onde`). You play normally and mark/confirm the guess — no auto-pin, humanizer, autoplay or emojis. |
| `iniciar-steam-autopin.bat` | **Auto-pin**: same as `iniciar-steam.bat -AutoPin` + `--auto-pin --auto-submit --human --human-profile auto` (no autoplay/emojis). |
| `iniciar-steam.bat -AutoPin` | Same **Auto-pin** profile via the main launcher. |
| `iniciar-steam-auto.bat` | **Autoplay solo**: Auto-pin + solo Quickplay queue + CUSTOM emojis (`--autoplay --autoplay-mode solo --autoplay-requeue --autoplay-cooldown-s 10 --autoplay-max-hour 6 --autoplay-max-loss 3 --emoji-react ...`). |
| `iniciar-steam-auto-legit.bat` | **Autoplay solo + Legit mode**: `-Auto` plus `--autoplay-legit --autoplay-legit-mode vitorias --autoplay-legit-cada 3` (or `-AutoLegit -AutoLegitMode partidas -AutoLegitCada 5`). Cedes 1 match per cycle with guesses 1,500–4,500 km away; humanizer/mouse/GUESS stay normal. |
| `iniciar-steam-team.bat` | **Team Duels 2v2 Autoplay**: `-Auto` with `--autoplay-mode team` (Legit mode does not apply to Team; CUSTOM emojis on). |
| `iniciar-steam-daily.bat` | **Free Daily Challenge Autoplay**: `-Auto` with `--autoplay-mode daily` (plays the 5 rounds of the day and stops with `daily-concluido`). |
| `iniciar-steam-nomove.bat` | **Auto-pin No Move**: `--human-profile nomove --no-auto-only-move`; add `-Auto`, `-AutoLegit` or `-Team` to include the queue. |
| `iniciar-steam-nmpz.bat` | **Auto-pin NMPZ**: `--human-profile nmpz --no-auto-only-move`; add `-Auto`, `-AutoLegit` or `-Team` to include the queue. |
| `iniciar-steam.bat -SomenteOverlay` | Compatibility alias for the default **Legit** profile. |
| `iniciar-steam.bat -Auto` / `-AutoLegit` / `-Team` | Same as the matching shortcut (`-AutoLegitMode vitorias\|partidas`, `-AutoLegitCada 1..20`). |
| `iniciar-steam.bat -NoMove` / `-NMPZ` | Same as the adapted Auto-pin profiles (mutually exclusive). |
| `iniciar-steam.bat -DryRun` | Prints the plan and exact host command without opening the game. |
| `iniciar-steam.bat -Help` | Help. |

Other launcher options: `-Jogo <exe>`, `-Porta <n>` (CDP, default 9222), `-DuracaoMs <n>`, `-SemInjecao` (passes `--no-injecao`: no deep hooks/Fetch/ws-send, overlay/auto-pin/keyless resolution still work), `-SemCard` (passes `--no-card`: hides the HUD country card, overlay/auto-pin/keyless resolution and the META quiz still work), and extra flags forwarded to the host after the options (e.g. `iniciar-steam.bat -Auto --autoplay-cooldown-s 20 --autoplay-max-hour 10`). `Ctrl+C` stops the host; the game stays open.

**Logs and cache** live under `data/` (Git-ignored, not in the ZIP):

```text
  data/
  ├─ logs/host-*.jsonl        host driver: clicks, pins, deliveries, errors, telemetry
  ├─ logs/probe-*.jsonl       mode probe (when --probe)
  ├─ logs/autoplay-*.jsonl    autoplay decisions (when --autoplay)
  ├─ logs/telemetria.jsonl    one line per round (distance, score, urgency, result)
  ├─ logs/mapa-cliques.jsonl  minimap clicks + mapa-heatmap.json
  ├─ autoplay-state.json      autoplay persistence (includes Legit cycle counters)
  ├─ sessao-humana.json       humanized session persistence
  ├─ dashboard.html           local dashboard + snapshots/ (PNG+JSON)
  └─ cache/                   resolver cache per panoId
```

---

## Using it in the browser (MV3 extension)

The extension is ready in `extension/dist/` (also included in the ZIP):

1. Run `extensao.bat` (validates hashes, opens the folder, copies the path and opens the browser; type `edge://extensions` or `chrome://extensions` in the address bar, since browsers block opening internal pages from the command line) or open the extensions page manually.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `extension/dist`.
4. Open `https://www.geoguessr.com/`, sign in, and use the HUD and panel (`RShift`) as in the Steam app. The manifest also matches OpenGuessr (`openguessr.com`), WorldGuessr (`worldguessr.com`), FreeGuessr (`freeguessr.com` + `guesswhereyouare.info` assets) and Geotastic (`geotastic.net`); live validation on clones requires accounts on those sites and has not been performed.

```text
  geoguessr.com page
  main-hook.js (MAIN, document_start)   observes WebSocket/fetch/XHR -> panoId
        | window.postMessage gg-ext-v1
        v
  bridge.js (ISOLATED) ---- validates channel, delivers to Core
        |                                |
        v                                v
  Core (__GG_CORE__)              sw.js (MV3 service worker)
  HUD + panel + auto-pin          port gg-resolve -> GetMetadata (keyless)
```

`core.js` is the **same bundle validated in the Steam host** (same SHA-256). The MV3 service worker may be suspended by the browser when idle; `swPronto` in `data-gg-ext` reflects that.

---

## Panel, HUD and shortcuts

| Key | Action |
|---|---|
| `RShift` (right) | Open/close the panel (configurable in `cfg.hotkey`) |
| `F9` | Kill switch: `matar()` in Core — removes the overlay and stops work (configurable in `cfg.kill`) |
| `F7` | Pause/resume the **autoplay queue**; does not cancel an in-progress pin/guess |
| `F3` | Toggle "Resolve pano" (`loc.on`) |
| `F4` | Toggle the pano HUD (`loc.hud`) |

Held keys do not repeat; invalid or reserved keybinds (`F3`, `F4`, `F7`) are rejected. Preferences live in `localStorage` (`gg_core_cfg_v1`); "Reset preferences" in CFG restores defaults.

### HUD

```text
  +-------------------------------------------------------------------------------+
  | PANO abc123...  ·  ROUND 2/5  ·  COUNTRY BR                                   |
  | -15.793889, -47.882778  ·  keyless  ·  42 ms  ·  conf 0.90  ·  18 km           |
  +-------------------------------------------------------------------------------+
```

### Panel tabs (9 tabs, 60 controls)

| Tab | Contents |
|---|---|
| **LOCATOR** | Resolve pano (F3), Source (`keyless-rpc`), Cache by panoId, TTL (1–168 h), Confirm pano, Pano HUD (F4), Decimals (4/5/6), Country; last-resolution summary with panoId, coordinates, country, where, confidence, latency and guess/distance. |
| **MAP** | Marker, Guess line, Distance, Zoom (1–6), Style — all 5 visible in basic mode too. |
| **AUTO** | Mark guess, Send guess, Move only, Delay (50–3000 ms), Jitter (0–500 ms). |
| **HUMAN** | Humanizer on/off, Profile (`auto`/`move`/`nomove`/`nmpz`), Spatial offset, Bezier mouse, Pan/zoom/drag, Max matches/day, Score range (`off`/`alto`/`medio`/`baixo`/`custom` + min/max), UTC time window, fatigue, stop after loss streak, pauses (min/max) and long pause (min/max/every N). |
| **PLAY** | Autoplay Quickplay on/off, Mode (`solo`/`team`), Requeue after match, Max matches/hour (1–60), Cooldown (0–900 s), Stop after losses (0–10; 0 disables), Legit mode, Legit by (`vitorias`/`partidas`), Cede every (1–20); stats cards and current match. |
| **CUSTOM** | React in chat (emojis), Mode (`espelhar`/`gg`/`aleatorio`), Chance (0–100%) and Cooldown (5–120 s). |
| **META** | 117-country tier list (S/A/B/C) with plates, driving side, landscape, bollards, road lines and clue; local PT/EN search, tier filter and offline quiz (multiple choice/flashcard, 1–4/Enter/Space shortcuts, in-memory score). |
| **DIAG** | Copy diagnostics (version, effective config, autoplay, latest errors); network frames, export log, inspect selectors and app version (Advanced). |
| **CFG** | Menu hotkey, Kill switch hotkey, Suppress exceptions, Deep injection (`cfg.injecao`, default on), Country card (`cfg.card`, default on), Reset preferences. Language lives in the header selector (`cfg.lang`). |

### Local dashboard and hub

With `--dashboard-port 8765`, `http://127.0.0.1:8765/` (and `/api/dados`) renders an inline-HTML dashboard (no external dependencies): 8 KPIs, Web Mercator click heatmap, country performance, urgency distribution, guess timing, autoplay summary, map clicks, round table, and the **Control Center** card (hub). The page is also written to `data/dashboard.html`.

`POST /api/hub` accepts JSON `{"acao": "...", ...}` (≤ 4 KB), with the optional token from `--bridge-token` (`x-bridge-token` or `Authorization: Bearer`), a rate limit of ~90 req/min, and the allow-list `status`, `logs`, `autoplay-on`, `autoplay-off`, `pausar`, `retomar`, `config`, `emoji`, `update-check`, `update-instalar`, `update-rollback`, `remote-config-refresh`, `ocr-on`, `ocr-off`, `ia-on`, `ia-off`, `geoclip-install`, `geoclip-remove`. Responses are `200 {"ok":true,"acao":"...","resultado":...}` or `4xx/5xx {"ok":false,"erro":"..."}`. `config` validates types/ranges strictly (no silent coercion; invalid fields return `{ok:false, motivo}` inside `resultado`), applies the patch and reapplies the effective config to Core; `cfg.injecao` toggles the host's deep-injection stack along with the Core setting, and `cfg.card` toggles the HUD country card. Without `aoAcao` (standalone server), `POST /api/hub` returns `503 hub indisponivel`. Everything stays bound to `127.0.0.1`.

**Local OCR and GeoCLIP (Stage 4)**: `ocr-on`/`ocr-off` and `ia-on`/`ia-off` toggle the embedded OCR and the local model at runtime (`ia-on` refuses with `geoclip-nao-instalado` until the pack exists); `geoclip-install` downloads the ~210 MB pack into `<data-dir>/pacotes/geoclip/`, verifying each file's size + SHA-256 and logging progress; `geoclip-remove` deletes the pack and turns IA off. The dashboard exposes **OCR** and **IA geo** chips/buttons and `status` includes `extras.ocr` / `extras.ia`. OCR text is parsed locally into clues (plates, language, TLD, phone, currency, script, country names); the GeoCLIP pack returns top-3 candidate coordinates/country labels. Neither sends images or text anywhere.

---

**Update and remote config (Stage 2)**: `update-check` calls GitHub `/releases/latest` (the only request, no telemetry); `update-instalar` downloads the ZIP + `.sha256` + `.sig`, requires SHA-256 and Ed25519 signature against the pinned key in `src/host/node-cdp/assinatura.ts`, backs up to `data/updates/` and applies to the package (never touches `node/` or `data/`); `update-rollback` restores the backup. `remote-config-refresh` fetches the signed `config/remoto.json` envelope (auto-pin selectors + route aliases), verifies the signature, writes a local cache and falls back remote -> cache -> built-in default; the host loads it on boot (`--remote-config` / `--no-remote-config`). The signing private key stays outside the repository (`~/.opencode/keys/ggmenu-ed25519.pem`, used by `tools/assinatura.mjs`).

---

## AUTO-PIN, GUESS and Humanizer

- `--auto-pin` / **Mark guess** (`auto.pin`): places the marker with the resolved coordinates.
- `--auto-submit` / **Send guess** (`auto.submit`): clicks GUESS after the pin.
- **Move only** (`auto.only_move`, default on): only acts on Move rounds; disable it for No Move/NMPZ.
- `--auto-delay` (default 400 ms) and `--auto-jitter` (default 120 ms) control timing.
- Humanizer v1 (`--human`, `--human-profile auto|move|nomove|nmpz`): spatial offset per profile (never 0 m), lognormal 1.5–6 s timing, Bezier mouse with overshoot, 60–140 ms press, Street View camera actions (Move 1–3, No Move pan/zoom only, NMPZ none), minimap gestures and an exact final click. `human.max_daily` caps matches per day.
- **Range + realistic session (Stage 3)**: `human.range` (`off`/`alto 4300–4800`/`medio 2800–4300`/`baixo 1000–2800`/`custom`) draws the target score inside the window with a per-error-profile curve (`nomove`→careful, `nmpz`→erratic, `move`→balanced); `SessaoHumanizada` enforces the UTC time window, daily cap, fatigue (pauses up to 1.5× after `fadiga_apos` matches), a long pause every N matches and stopping after `max_derrotas` straight losses; a per-session personality varies reaction/mouse/camera/pause. Host flags: `--human-range`, `--human-range-min/max`, `--human-janela-inicio/fim`, `--human-fadiga-apos`, `--human-max-derrotas`, `--human-pausa-min/max`, `--human-pausa-longa-min/max/apos`, `--human-max-daily`, `--human-offset/mouse/actions`.
- **Stealth (A2)**: the overlay root gets a random ID (`r` + 16 hex) and a `data-gg-host` marker; with `cfg.streamer` the host is removed from the DOM and HUD/tip are cleared (reattached when turned off); the auxiliary Chrome CDP port (`--maps-port 0`) and temp profile are randomized per run, and `iniciar-steam.ps1` picks a free port + `--js-flags=--random-seed=<random>` when `-Porta 0` (default).

---

## Quickplay Autoplay and Legit mode

Enabled by `--autoplay` (or `-Auto` / the **Autoplay solo** preset / `play.on`). Flow: home → Quickplay → select mode (`solo`/`team`) → lobby → PLAY → matchmaking/rejoin → match → real result screen (`VICTORY!`/defeat/draw) → cooldown → "Play again".

Guardrails: `limite-hora` (`max_hour`), `sequencia-derrotas` (`max_loss`, 0 disables), `requeue-desligado`, `tela-desconhecida` (aborts instead of blind clicks), `modo-ranked` (routes `/competitive`, `/ranked`, `/battle-royale`, `isRated: true`, or ranked-only lobby text), `modo-nao-suportado` (WS mode `outro`), `rejoin-falhou`. Pause/resume with `F7`; states and decisions are logged to `data/logs/autoplay-*.jsonl`.

**Legit mode (solo only)** — `play.legit` / `--autoplay-legit` / `-AutoLegit`:

```text
  vitorias (legit_cada = 3):  V V V -> [CEDED] -> V V V -> [CEDED]
                              (natural loss does not reset the cycle)
  partidas (legit_cada = 5):  P P P P [CEDED] -> P P P P [CEDED]
```

On the ceded match the guess target is replaced by a random point 1,500–4,500 km from the real location (`sortearPontoCedido`), while humanizer, mouse, gestures and the final GUESS click stay normal. Counters (`legitVitoriasCiclo`, `legitPartidasCiclo`, `legitCedidas`, `legitCedendo`) persist in `data/autoplay-state.json` and show in the PLAY tab and logs. Legit mode is ignored in Team mode. `encontrarBotao` waits instead of clicking when multiple buttons match without context (e.g. Team mode selection).

---

## Host flags (advanced)

`node dist\host\node-cdp\cli.js --help` lists everything, including: `--port`, `--core`, `--cache-dir`, `--log-dir`, `--selectors`, `--duration-ms`, `--connect-timeout-ms`, `--once`, `--onde/--no-onde`, `--auto-pin/--no-auto-pin`, `--auto-submit/--no-auto-submit`, `--auto-only-move/--no-auto-only-move`, `--auto-delay`, `--auto-jitter`, `--human/--no-human`, `--human-profile`, `--probe/--no-probe`, `--autoplay/--no-autoplay`, `--autoplay-mode`, `--autoplay-requeue/--no-autoplay-requeue`, `--autoplay-max-hour`, `--autoplay-cooldown-s`, `--autoplay-max-loss`, `--autoplay-legit/--no-autoplay-legit`, `--autoplay-legit-mode`, `--autoplay-legit-cada`, `--emoji-react/--no-emoji-react`, `--emoji-mode`, `--emoji-chance`, `--emoji-cooldown-s`, `--player-id`, `--streamer/--no-streamer`, `--lang`, `--webhook-url`, `--bridge-port`, `--bridge-token`, `--dashboard-port`, `--snapshots/--no-snapshots`, `--data-dir`, `--remote-config/--no-remote-config`, `--remote-config-url`, `--ocr/--no-ocr`, `--ocr-timeout-ms`, `--ia/--no-ia`, `--ia-timeout-ms`, `--geoclip-dir`, `--hooks/--no-hooks`, `--fetch-intercept/--no-fetch-intercept`, `--fetch-block-telemetry/--no-fetch-block-telemetry`, `--fetch-block-scripts/--no-fetch-block-scripts`, `--fetch-block-url`, `--fetch-rewrite/--no-fetch-rewrite`, `--fetch-rewrite-rule`, `--fetch-timeout-ms`, `--maps-hook/--no-maps-hook`, `--maps-direct/--no-maps-direct`, `--ws-send/--no-ws-send`, `--screencast/--no-screencast`, `--screencast-every-nth`, `--screencast-quality`, `--screencast-max-width`, `--screencast-max-height`, `--screencast-max-idade-ms`, `--injecao/--no-injecao`, `--card/--no-card`.

`--injecao` (default on) gates the deep-injection stack: main-world hooks, `Fetch.enable`, `google.maps` instrumentation and synthetic `ws-send`. With `--no-injecao` or `cfg.injecao=false` (CFG tab checkbox, hub checkbox, or launcher `-SemInjecao`), the host still injects Core, auto-pin, the keyless resolver, onboarding and the DOM fallback; turning it offline at runtime removes boot scripts (`Page.removeScriptToEvaluateOnNewDocument`) and disables Fetch, and turning it back on reinstalls them on active game sessions.

`--card` (default on) shows the HUD country card with tier, continent, clues and key clue for the resolved country; `--no-card` or `cfg.card=false` (CFG tab checkbox, hub checkbox, or launcher `-SemCard`) hides and clears it while keeping overlay, auto-pin, keyless resolution and the META quiz.

`--fetch-intercept` also enables CDP `Fetch.enable` on game/clone pages, iframes and workers with an explicit allowlist of game API routes and Maps metadata endpoints (never `*`). Every paused request is auto-continued on timeout/error; telemetry/script blocking is opt-in (`--fetch-block-telemetry`, `--fetch-block-scripts`, `--fetch-block-url`) and URL rewriting is research-only behind `--fetch-rewrite` + `--fetch-rewrite-rule`. Captured lat/lng/country metadata takes priority over the Resolver, with automatic late upgrade after a resolver error.

`--maps-hook` instruments `google.maps.Map`/`StreetViewPanorama`/`importLibrary` at boot and exposes `__GG_MAPS__` (latLng↔pixel projection, yaw/pitch/zoom, pano links and arrows); `mapa` events (pano/links/pov/center) feed pano resolution and host logs. `--maps-direct` is opt-in and uses `__GG_MAPS__` for AUTO preparation (direct projection, camera/minimap gestures, arrows); when the API is absent or returns invalid data it silently falls back to DOM/calibration, logging `maps-direto` only on state transitions.

`--screencast` is opt-in and independent of `--injecao`. It starts `Page.startScreencast` on the active game page session (`--screencast-every-nth` default 10, `--screencast-max-width` 1280, `--screencast-max-height` 720, `--screencast-max-idade-ms` 1000, JPEG quality 1–100 via `--screencast-quality`), acknowledges every frame with `Page.screencastFrameAck`, keeps only the latest PNG frame in memory (center-cropped, up to 8 MB, ignored when older than `maxIdadeMs` or when JPEG), and stops with `Page.stopScreencast` on detach, reconnect and shutdown. OCR/AI extras prefer the fresh frame and fall back to `Page.captureScreenshot` with the center clip; logs `screencast-inicio`, `screencast-fim` and `extras-captura` show the source (`screencast`/`screenshot`) and frame age.

Exit codes: `0` graceful shutdown, `1` invalid arguments, `2` CDP unreachable or preparation failure.

---

## Testing status

- **Unit tests**: `npm test` → **408 tests, 407 pass, 0 fail, 1 optional skipped** (the real GeoCLIP inference test runs when `GG_GEOCLIP_DIR` points to the installed pack; the real OCR test runs against `dist/ocr/` + `tests/fixtures/ocr-sample.png`). Suites: `core`, `features`, `etapa2`, `i18n-meta`, `host-cdp`, `host-modulos`, `resolver`, `ocr`, `geoclip`, `pistas`, `extension-adapters`, `hooks`, `hooks-host`, `fetch-intercept`, `screencast`, `launchers`, plus resolver/metadata/cli updates. S-tier phases and the complementary live verifications are recorded in [docs/TESTES.md](docs/TESTES.md) §18–§27.
- **S-tier live verification (2026-12-25/26)**: two Steam app sessions with solo Quickplay autoplay. Session 1 (injection, card, screencast and OCR on): 4 matches completed (4W/0L), 31 panoramas resolved (27 keyless + 4 from intercepted Fetch metadata), 93 metadata responses intercepted, 7,326 screencast frames with 7,326 acks (0 errors), 31 OCR captures delivered from `origem:"screencast"`, country card visible in a live match, offline quiz (multiple choice and flashcard, keyboard and EN/PT switch), synthetic `ws-send` accepted, `cfg.card`/`cfg.injecao` toggles through hub and panel, and F9 kill switch (removed overlay/HUD/card/panel). Session 2 (`-SemInjecao -SemCard`): 0 hooks/Fetch installed, card hidden, `ws-send` refused (`ws-send-desligado`) and 1 match completed (0W/1L) through the base CDP path (keyless, DOM fallback, screencast+OCR). `__GG_MAPS__` was installed but no `google.maps` instances were observed; sanitized summary and limitations in [docs/TESTES.md](docs/TESTES.md) §25.
- **Complementary live verification (2026-12-26):** silent installer and upgrade (exit 0, 85 files, 84 hashes verified, data preserved); MV3 extension in headed Edge 159 (6 domains with Core/hooks, closed shadow DOM, onboarding/panel and a FreeGuessr adapter resolving a synthetic wrapper via `keyless-rpc`, JP); fresh-profile onboarding (wizard 1/3 → `gg_core_onboarding_v1="1"`); session 3 with legit mode (1 win + 1 conceded match through the `partidas`/`legit_cada:2` cycle), `move` humanizer (8/8 `human-acao`), synthetic `ws-send` accepted with a matching 594 B `ChatMessage` frame, emoji attempts refused (`ocupado`/`sem-tempo`), screencast+OCR (8 ok, 7 delivered); No Move and NMPZ (1 match won each, 3 rounds, `nomove` with no drag/scan360/walk and `nmpz` with no camera actions); GeoCLIP install through the hub (7 files, 220,153,587 B, SHA-256 verified) and `--ia` session (1 win; 4/4 `ia` ok/delivered in 33.6–34.1 s, top-1 confidence 0.3–2.7%; OCR 3/4 with 1 `ocr-timeout`); Competitive limited by subscription (`SUBSCRIBE TO PLAY`) with guards/preset verified live; tray icon/menu clicked for real (dashboard in Brave, logs folder, extension helper, `Encerrar host`) and `extensao.bat` run directly (exit 0, `RESULTADO: OK`, clipboard/Explorer/Edge). Real limits (authenticated in-browser/clone match and qualitative OCR/GeoCLIP accuracy) and aggregates in [docs/TESTES.md](docs/TESTES.md) §26. In the following round (§27), `Encerrar host` now stops only the host/launcher while keeping the game open, the helper instructs users to type the internal URL (blocked from the command line), and the `google.maps` hook keeps polling for an API that loads after 30 s, verified live with `--maps-direct` (3 `map` + 3 `panorama` instances, zoom through `maps`, 2/2 `auto-mapa-pronto` with `fonte:"maps"`).
- **v1.2.0 features**: PT/EN i18n, META tier list, dashboard hub (`POST /api/hub`) and resolver single-flight are unit/HTTP tested (token, rate limit, body limit, allow-list, strict config patch, HTML card).
- **Stage 5 (5 languages, onboarding, tray, Competitive preset, clone adapters)**: unit/static tested; fresh-profile onboarding, tray (icon/menu/actions) and the `extensao.bat` helper were exercised live on 2026-12-26; clone adapters were validated in real Edge only with a synthetic FreeGuessr wrapper; the Competitive/ranked live queue requires an active subscription (the free account sits at the `SUBSCRIBE TO PLAY` paywall, while guards and preset were verified live). Summaries in [docs/TESTES.md](docs/TESTES.md) §15 and §25–§27.
- **Legit mode, Team, No Move/NMPZ**: implemented and covered by unit tests and launcher `-DryRun`; **verified live** — Team Duels 2v2 on 2026-12-24, and legit mode (`partidas`/`legit_cada:2` cycle, 1 win + 1 conceded match) plus No Move/NMPZ (1 win each) on 2026-12-26 ([docs/TESTES.md](docs/TESTES.md) §25–§26).
- **Live STEAM playtests** (2026-12-17, 2026-12-24 and 2026-12-25/26) and full limitations are recorded in [docs/TESTES.md](docs/TESTES.md). Kill switch `F9` was exercised live on 2026-12-24 on the singleplayer daily challenge and again on 2026-12-25/26 (overlay/HUD/card/panel removed; main-world hooks remain). Not exercised live: the authenticated in-browser/clone match flow (login/captcha required; the clone adapter was validated in real Edge with a synthetic wrapper) and qualitative OCR/GeoCLIP accuracy (pipeline, timing and delivery only). Competitive/ranked remains blocked by subscription (free account at the `SUBSCRIBE TO PLAY` paywall). Team Duels 2v2, No Move, NMPZ, legit mode, the extension in real Edge, silent installer+upgrade, tray, extension helper, fresh-profile onboarding, `--maps-direct` with a late `google.maps` load and `Encerrar host` keeping the game open were exercised live on 2026-12-24–26 (§25–§27). The installer has no commercial code-signing certificate, so SmartScreen may warn; verify the release hashes instead.

---

## Development

```bash
npm ci                                # devDependencies (esbuild, typescript, @types/node)
npm run build                         # tsc -> dist/host, dist/resolver, dist/core + tools/build-ocr.mjs -> dist/ocr
npm run build:ocr                     # rebuild embedded OCR runtime (dist/ocr/, ~8.3 MB)
npm run build:core                    # esbuild -> dist/core/core.js (IIFE bundle)
npm run build:ext                     # esbuild -> extension/dist/* + build-manifest.json
npm test                              # build:test + node --test (408 tests)
npm run empacotar                     # portable Node + clean staging + deterministic release ZIP
npm run build:installer               # packs again + builds encrypted release .exe
```

CI (`.github/workflows/ci.yml`) runs tests, builds, checks `dist/core/core.js` == `extension/dist/core.js` and version coherence across `package.json`/`package-lock.json`/manifest, blocks Node APIs in `src/core`/`src/resolver`, and scans artifacts for `AIza...` API keys. `npm run validate:menu` validates local audit artifacts outside the repository and is not part of CI.

`tools/empacotar.mjs` uses an explicit allowlist, writes `ARQUIVOS.sha256`, rejects API-key patterns and produces deterministic ZIPs. `tools/build-installer.mjs` compiles `tools/installer/Instalador.cs` with the encrypted payload as a resource (`GGM1` + salt + IV + HMAC-SHA256 + AES-256-CBC ciphertext, encrypt-then-MAC, constant-time HMAC verification, path-traversal protection, hash validation).

---

## Privacy and keyless mode

- **No API key** in code, bundles or extension; the installer and packager fail if `AIza...` appears.
- **Network source**: `keyless-rpc` — the public `GetMetadata` route (no key), with keyless fallback, used to discover pano country/coordinates; `manual` is a local alternative. OCR and GeoCLIP run 100% locally (no network during inference); the only optional download is the GeoCLIP pack, started by you in the hub and verified against pinned SHA-256 hashes.
- **No telemetry**: nothing is sent to project servers. Cache (`data/cache/`) and logs (`data/logs/`) are local and Git-ignored.
- **Update/remote config**: the host only makes HTTPS requests to GitHub (release API and signed envelope raw file) when `--remote-config` is on or through the hub/onboarding button; the launcher performs one lightweight GitHub `releases/latest` request at startup unless `-SemUpdate` (or `GG_NO_UPDATE=1`) is set; no telemetry.
- The host uses only the game's local CDP (`127.0.0.1:9222`); the extension requests only `storage` and host permissions for `geoguessr.com`, `maps.googleapis.com`, OpenGuessr (`openguessr.com`), WorldGuessr (`worldguessr.com`), FreeGuessr (`freeguessr.com`, assets on `guesswhereyouare.info`) and Geotastic (`geotastic.net`). Clone names/domains are only manifest entries; no clone API key or cookie is read, copied or embedded.
- The panel map is drawn locally (Web Mercator + haversine), with no external tiles.

---

## Version and integrity

- Version: **1.4.0** (`package.json`, `package-lock.json`, `src/core/nucleo.ts`, `src/host/extension/manifest.json`, `extension/dist/manifest.json`, `extension/dist/build-manifest.json`, `tools/installer/Instalador.cs`). Release **v1.4.0** consolidates the S-tier content from Stages 0–6 (main-world WebSocket/fetch/XHR hooks, `Fetch.enable` interception with allowlist and fail-safe, `google.maps` instrumentation and `--maps-direct` mode, synthetic `ws-send` and HUD events, optional deep injection, optional CDP screencast, country card in the HUD, full 117-country tier list and offline quiz, clone parity) and the post-§26 fixes (tray `Encerrar host` keeping the game open, extension helper instructing the internal page URL, continuous `google.maps` polling), while keeping the free modes, signed auto-update + remote config, humanization/realistic session, OCR/GeoCLIP, 5 languages, onboarding, tray and adapters. Previous v1.3.1, v1.3.0, v1.2.0, v1.1.0 and v1.0.0 releases remain untouched.
- Artifacts: ZIP (`geoguessr-menu-v1.4.0.zip`, 93 files, `ARQUIVOS.sha256` with 92 hashes), installer (`geoguessr-menu-v1.4.0-setup.exe`), signature (`geoguessr-menu-v1.4.0.zip.sig` for auto-update) and their `.sha256` files are attached to the GitHub release; hashes of individual build artifacts are also in [docs/TESTES.md](docs/TESTES.md) §28 and in `ARQUIVOS.sha256` inside the ZIP. Previous v1.3.1, v1.3.0, v1.2.0, v1.1.0 and v1.0.0 artifacts remain untouched in their own releases.
- Verify downloads with `certutil -hashfile <file> SHA256` or `sha256sum -c`.
