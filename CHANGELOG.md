# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/); versionamento [SemVer](https://semver.org/lang/pt-BR/).

## [Nao lancado]

### Adicionado

- **Instrumentacao `google.maps` e modo direto (S-tier, Fase 3):** hook de main world (`src/host/hooks/maps.ts`, browser-safe, bundle `dist/host/hooks/hooks.js`) envolve `google.maps.Map`, `StreetViewPanorama` e `importLibrary` no boot (inclusive `google` tardio) e expoe `__GG_MAPS__` com registro limitado de instancias, projecao latLng<->pixel com fallback Mercator, leitura/ajuste de mapa (centro, zoom, arrasto, restauracao) e panorama (pov, girar, zoom, links, setas, irParaLink), com eventos `mapa` (panorama pano/links/pov/posicao e map centro/zoom) sanitizados no host e na bridge da extensao (pano vindo do mapa entra no mesmo dedupe/Resolver). Flag opt-in `--maps-direct/--no-maps-direct` (default desligado): preparo AUTO usa projecao direta (`projetar` -> pixel arredondado -> `geoDePixel`), gestos de camera/mini-mapa e setas via `__GG_MAPS__`, com fallback silencioso para DOM/calibracao quando a API esta ausente ou invalida e log `maps-direto` apenas na transicao `ativo`/`fallback`. Testes unitarios/sandbox, bridge da extensao, CDP falso (modo direto, fallback, default, flags) e fixture `tests/fixtures/maps-state.json`.
- **Interceptacao `Fetch.enable` (S-tier, Fase 2):** camada CDP no host (`src/host/node-cdp/fetch-intercept.ts`) com allowlist explicita de dominios/rotas do jogo, clones e metadados do Maps (nunca `*`), aplicada por sessao elegivel (paginas, iframes, workers e `blob:` do jogo; `--no-fetch-intercept` desliga tudo). Toda pausa e finalizada exatamente uma vez com fail-safe: timeout (`--fetch-timeout-ms`, default 2500 ms) ou erro de `Fetch.continueResponse`/`Fetch.getResponseBody`/`Fetch.failRequest` cai para `Fetch.continueRequest`, nunca deixando requisicao presa. Bloqueio opcional de telemetria/analytics e scripts de tracker (`--fetch-block-telemetry`, `--fetch-block-scripts`, `--fetch-block-url`; jogo/clones/Maps nunca sao bloqueados) e reescrita de URL apenas atras da flag de pesquisa `--fetch-rewrite` + `--fetch-rewrite-rule <origem=destino>` (origem e destino na allowlist). Metadados lat/lng/pais/rodada extraidos de respostas interceptadas (rota B/C do Maps e JSON do jogo, com ou sem XSSI) sao preferidos ao Resolver e cobrem upgrade tardio apos erro; corpos duplicados entre hooks e CDP sao deduplicados por hash. Testes unitarios, de host com CDP falso e fixtures sanitizadas.
- **Hooks de main world (S-tier, Fases 0–1):** modulo compartilhado entre host CDP e extensao MV3 (`src/host/hooks/`), com boot script via `Page.addScriptToEvaluateOnNewDocument` em todas as frames e auto-attach de iframes/workers (`Target.setAutoAttach` + `waitForDebuggerOnStart`, com timeout de seguranca), binding `Runtime.addBinding` (`__ggHooksHostNotify`) e fallback idempotente. Observa WebSocket completo (frames recebidos e enviados, com URL sem query/token), respostas fetch/XHR de rotas de API do jogo (pano/metadados/GameState, corpo limitado) e clones open-source; entrega pano, metadados e GameState ao Core com dedupe entre CDP Network e hooks. Novas flags `--hooks/--no-hooks`, `--fetch-intercept/--no-fetch-intercept`, `--maps-hook/--no-maps-hook`, `--ws-send/--no-ws-send`. Extensao: bridge encaminha eventos `ws`/`api` ao `entregarGameState` do Core. Testes unitarios, de bundle e simulados com CDP falso + fixtures.

## [1.3.1] - 2026-12-24

### Corrigido

- **CI no Windows (checkout LF)**: `.gitattributes` fixa `eol=lf` nos artefatos com bytes/hash conferidos (`extension/dist/*.js|json`, `dist/**/*.js|json`, `src/host/extension/*.ts` e `manifest.json`), evitando a conversao CRLF do checkout que quebrava o teste de `build-manifest.json` (2042 vs 2108 bytes) e a paridade byte a byte do `core.js`. Sem mudancas funcionais; pacote reempacotado como 1.3.1 (os artefatos da v1.3.0 permanecem intocados).

## [1.3.0] - 2026-12-24

### Adicionado

- **Etapa 5 - 5 idiomas + onboarding A3 + Competitive opt-in + extensao para clones**: i18n completo em `pt|en|es|fr|de` (`src/core/i18n.ts` + catalogos ES/FR/DE tipados com `satisfies`, seletor no painel, `--lang <p>` no host/CLI, HUD/presets/tooltips/diagnostico/onboarding traduzidos, ids e textos PT inalterados); wizard de primeira execucao em 3 cartoes (`gg_core_onboarding_v1`: boas-vindas/atalhos, deteccao Steam/jogo pelo host via binding `__ggOnboardingHostNotify`/`globalThis.__ggOnboardingHost`, atualizacao real com `statusUpdate: "sem"|"erro"` e helper da extensao); preset **Competitivo** opt-in com confirmacao no dashboard e patch de fila ranqueada (`play.mode=competitive`, 3/h, cooldown 60 s, max_loss 3, sem legit/emojis; testes unitarios, validacao live bloqueada por assinatura); iniciador com autodeteccao de Steam/jogo (registry + `libraryfolders.vdf`), aviso de atualizacao (cache local + `releases/latest`, `-SemUpdate`), tray NotifyIcon com menu (painel, logs, helper da extensao, encerrar; `-SemTray`) e helper `extensao.bat`/`instalar.ps1 -Extensao` que valida hashes, abre a pasta, copia o caminho e abre a pagina de extensoes; extensao MV3 com adapters no main hook para OpenGuessr, WorldGuessr, FreeGuessr e Geotastic (panoId de URLs de tile/embed/wrapper, JSON de WS/API, DOM e recursos; `panoId` do wrapper FreeGuessr `k`/`p` sem ler a API key), `matches`/`host_permissions` ampliados e bridge/service worker ainda keyless e origin-agnosticos.
- **Etapa 4 - fallback keyless + OCR local + modelo de pais opcional (GeoCLIP)**: resolver tenta a rota keyless alternativa (`photometa/v1`) uma vez quando a rota principal esgota os retries, registra `rota: "b"|"c"`, grava o acerto no cache (`keyless-rpc`, confianca 0.9) e reproduz a rota C offline nos testes; OCR local embutido em `dist/ocr/` (`tesseract.js` WASM Apache-2.0, ~8,3 MB, `eng+por`, `tools/build-ocr.mjs` integrado ao `npm run build`), wrapper `OcrLocal` com worker sob demanda, timeout e sanitizacao; motor de pistas browser-safe em `src/core/pistas.ts` (115 paises/centroides, 19 lexicos de idioma, placas, DDL, moeda, TLD, script e nomes de pais) integrado ao Core (`entregarPistas`, cartoes OCR/IA na aba de localizacao, HUD, i18n PT/EN); pacote opcional **GeoCLIP** (`src/host/node-cdp/geoclip.ts`, ~210 MB, ONNX q4 + onnxruntime-web, MIT/Apache-2.0) com manifesto de tamanho/SHA-256 fixos, instalacao 1 clique atomica (`geoclip-install`/`geoclip-remove`), inferencia local offline (top-3 coordenadas/pais, `entregarIa`); host ganha flags `--ocr`, `--ia`, `--ocr-timeout-ms`, `--ia-timeout-ms`, `--geoclip-dir`, captura assincrona do pano fora do caminho critico, acoes/chips no hub local e limpeza de worker/sessoes no encerramento.
- **Etapa 3 - humanizacao Range + sessao realista + stealth A2**: `human.range` (`off`/`alto`/`medio`/`baixo`/`custom`) com janela de score, curva por perfil de erro e personalidade por sessao (reacao/mouse/camera/pausa); `SessaoHumanizada` com janela de horario UTC, limite diario, fadiga, pausa longa e parada apos derrotas seguidas, aplicada no Core e no host (flags `--human-range*`, `--human-janela-*`, `--human-fadiga-apos`, `--human-max-derrotas`, `--human-pausa-*` e campos no hub/dashboard); root do overlay com ID aleatorio + marcador `data-gg-host`, remocao real do DOM no modo streamer e randomizacao de porta/perfil/args de debug (`--maps-port 0`, `-Porta 0` livre + `--js-flags=--random-seed`).
- **Etapa 2 - auto-update e config remota assinada**: verificacao de release no GitHub (`/releases/latest`, sem telemetria), download do ZIP + `.sha256` + `.sig`, verificacao SHA-256 + Ed25519 com chave publica fixada, aplicacao com backup/rollback em `data/updates/` (preserva `node/` e `data/`), acoes de hub `update-check`, `update-instalar`, `update-rollback` e `remote-config-refresh` com botoes/chips no dashboard; config remota assinada `config/remoto.json` (seletores de auto-pin + aliases de rota) com fallback remota -> cache local -> padrao e flags `--remote-config` / `--no-remote-config` / `--remote-config-url`; ferramenta de assinatura `tools/assinatura.mjs` (chave privada fora do repo).

## [1.2.0] - 2026-12-24

### Adicionado

- **Modo Legit no Autoplay solo**: cede 1 partida por ciclo com palpites errados (1500-4500 km do alvo, `sortearPontoCedido`), mantendo humanizer, mouse e clique em GUESS normais; ciclo por `vitorias` (cede depois de N vitorias) ou `partidas` (cede na N-esima partida), configuravel de 1 a 20. Vale so no Quickplay solo; no modo team e ignorado. No host, o palpite cedido e marcado no historico como `auto-pin-legit-cede`.
- **Team Duels, No Move e NMPZ**: `--autoplay-mode team` / `-Team`, `--human-profile nomove|nmpz` com `--no-auto-only-move` / `-NoMove` e `-NMPZ`; novos atalhos `iniciar-steam-auto-legit.bat`, `iniciar-steam-team.bat`, `iniciar-steam-nomove.bat` e `iniciar-steam-nmpz.bat`.
- **Guarda de ranked/competitive**: `motivoModoNaoSuportado` bloqueia rotas `/competitive`, `/ranked`, `/battle-royale`, duelos ranqueados (`isRated`) e modos nao suportados com parada registrada (`modo-ranked` / `modo-nao-suportado`).
- **i18n PT/EN no Core**: dicionario central em `src/core/i18n.ts`, seletor de idioma no painel (`cfg.lang`, default `pt`), rotulos, tooltips, HUD, presets e diagnostico traduzidos; `README.en.md` em ingles.
- **Tier list de paises e pistas**: nova aba `META` no painel com tiers S/A/B/C, placas, lado de direcao, paisagem, bollards, linhas de estrada e busca local, sem rede.
- **Hub local no dashboard**: o servidor local `:8765` (`--dashboard-port`) ganhou `POST /api/hub` (allow-list `status`, `logs`, `autoplay-on`, `autoplay-off`, `pausar`, `retomar`, `config`, `emoji`) e a central de controle no HTML para pausar/retomar, iniciar/parar a fila, trocar preset/modo/legit/emoji/idioma e enviar emojis; valida token/rate limit/corpo <= 4 KB, valida o patch de configuracao sem coercoes silenciosas, mostra status e logs recentes; continua restrito a `127.0.0.1`, sem nuvem e sem telemetria externa.
- **Resiliencia do Resolver**: fallback para cache expirado com confianca reduzida (x0.5) quando a rota B falha, retentativas com backoff exponencial + jitter em `UPSTREAM`/`TIMEOUT`, diagnostico por tentativa, suporte a entradas legadas sem `pais` e **single-flight por panoId** (chamadas concorrentes do mesmo pano compartilham uma unica busca/cache/log).
- **Repositorio**: `LICENSE` (MIT), `README.en.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, templates de issue/PR, `.editorconfig` e workflow de CI (testes, builds, paridade `core.js`, guarda keyless e browser-safe).

### Alterado

- `encontrarBotao` espera em vez de clicar no primeiro candidato quando ha varios botoes com o mesmo texto e nenhum casa com o contexto.
- README redesenhado (banner ASCII, diagramas, tabelas de guardrails e playtest, checklist de pos-instalacao) e atualizado para a v1.2.0 (9 abas, i18n, META, hub local).

### Corrigido

- Pausa/retomada e estado do autoplay sincronizados entre host, Core e ponte local.
- Detalhes de robustez no cache/parse do panoId e validacao de argumentos dos iniciadores (1-20, modos validos, NoMove+NMPZ mutuamente exclusivos).

## [1.1.0] - 2026-12-23

### Adicionado

- Presets na cara do painel: Legit, Auto-pin e Autoplay solo, com deteccao automatica e fallback "Personalizado".
- Tier list completa, revisao de UI/UX do painel (abas, HUD, resumo, diagnostico copiavel, dica de primeira sessao).
- Instalador `.exe` autoextraivel criptografado (AES-256-CBC + HMAC-SHA256) com Node portatil embutido no ZIP.
- Modo streamer, kill switch, ponte local de automacao (`emoji`, `pausar`, `retomar`, `status`) e dashboard local em `127.0.0.1`.

## [1.0.0] - 2026-12-16

### Adicionado

- Release inicial: overlay/HUD/painel em Shadow DOM fechado, AUTO-PIN e GUESS, Humanizer, Resolver keyless (rota B `GetMetadata`), host Steam via CDP puro e extensao MV3 keyless.
- Iniciadores `.bat`/`.ps1`, `README.md` e primeiros instaladores.
