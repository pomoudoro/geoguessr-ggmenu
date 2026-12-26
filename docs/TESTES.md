# Registro de verificação - GeoGuessr Menu 1.0.0 → 1.2.0

Este documento registra o que foi **realmente verificado** (e o que não foi) para o release 1.0.0 (seções 1–7), para o build da árvore em 23–24/12/2026 (seção 8), para o release 1.1.0 (seção 9) e para o release 1.2.0 (seção 10). Os logs brutos do playtest e do smoke ficam no workspace de desenvolvimento em `evidence/` (ignorado pelo Git e fora do ZIP); os números e hashes abaixo são o registro durável.

## 1. Ambiente

| Item | Valor |
|---|---|
| Data | 2026-12-17 (UTC) |
| Windows | Windows 10/11 x64 (host de teste) |
| Node.js / npm | v24.15.0 / 11.12.1 |
| Navegador do smoke | Microsoft Edge 159.0.4402.55 (Chromium 159); Google Chrome 159.0.8154.59 instalado, não usado no smoke |
| Jogo | GeoGuessr Duels (Steam app `3478870`), `C:\Program Files (x86)\Steam\steamapps\common\GeoGuessr Duels\GeoGuessr.exe` |
| CDP | porta 9222 (jogo) e porta 9333 (Edge temporário do smoke) |

## 2. Testes unitários e build

| Verificação | Resultado |
|---|---|
| `npm run build` (`tsc -p tsconfig.build.json`) | OK (exit 0) |
| `npm run build:core` (`esbuild src/core/main.ts` → `dist/core/core.js`) | OK (exit 0), 102,5 kb |
| `npm run build:ext` (`node tools/build-extension.mjs`) | OK (exit 0), 5 arquivos + `build-manifest.json` |
| `npm test` (`tsc` + `node --test "dist-test/**/*.test.mjs"`) | **189 testes, 189 pass, 0 fail, 0 skipped** (~1,9 s) |
| `npm run validate:menu` (artefatos locais de auditoria, fora do pacote) | OK (exit 0); `menu.json` 8115 B sha256 `5A7A23FC…E24B6C8`; `config.example.json` 489 B sha256 `07974A8F…6275B777` |

Cobertura relevante para este release (em `tests/features.test.mts` e `tests/host-cdp.test.mts`):

- classificação de telas (`home` com botão Quickplay e rota fora de `/quickplay`, seleção de modo, lobby, matchmaking, resultado real com título espaçado `V I C T O R Y !`, botões-ícone via `_buttonText_`);
- autoplay: cooldown armado antes da checagem do botão (teste “cooldown sem botão”), requeue com intervalo de 5 s no mesmo alvo, pausa/retomada F7, `limite-hora`, sequência de derrotas, `tela-desconhecida`, `rejoin-falhou`, `requeue-desligado`, modo `solo`/`team`;
- Humanizer v1 (offsets por perfil, nunca 0 m, timing, mouse Bézier, ações pan/zoom/drag), keyless (`Fonte ∈ {keyless-rpc, manual}`), parser do probe/GameState v2, host CDP (flags, logs separados).

### Hashes do build 1.0.0

| Arquivo | Bytes | SHA-256 |
|---|---|---|
| `dist/core/core.js` = `extension/dist/core.js` | 104.980 | `E260891C079B95EB715D613FD3BFF37E5FAC5FACE0EC525BFDE0B480B1A0119B` |
| `dist/core/autoplay.js` | 15.646 | `3AF29A4E16978C60D51300ACDEE118C2E4183363243A0C8F2C0DC7744BC667A8` |
| `dist/core/tela.js` | 7.645 | `5886BDB2498054844C88A4F83A1E84A8CEE7CABC41BC0C48D51C3B495B7357CE` |
| `extension/dist/manifest.json` | 811 | `E704FDC4D7096B3160C56F0D266A1002B1BF0CAD0BE223DBEC43C7A54ADDBFA6` |
| `extension/dist/sw.js` | 20.951 | `8013159E6C99BBE4024CC71DB2BEB98AF594765DBCB7701B024DD2564C948B4F` |
| `extension/dist/bridge.js` | 15.220 | `8045D3AA5163B4A7A095E77C6B0A105EE232ECF77EFF1345E81942C5E787D2B5` |
| `extension/dist/main-hook.js` | 12.637 | `951C6E235CB638EA0A2B174DC5D4DDDDC0C6C4EF0A42AD1122A6D8D3934A8B37` |
| `extension/dist/build-manifest.json` | 688 | `615DDA9B94ECE78D4FDFEABEAFF1A248A3548C185AFCCB45AA0CC7F290648A73` |
| `dist/host/node-cdp/cli.js` | 14.525 | `FED088C18031D858334FB0D9BBFA38598A84FE688354297270603304AAD620B6` |
| `dist/host/node-cdp/host.js` | 95.276 | `FCF01232B0C0D1AEE26C302D2BEB83E26EB8F72824C073C44640B5A5750E2193` |

`extension/dist/build-manifest.json` confere com os 5 arquivos da extensão (checado também pelo `instalar.ps1`).

## 3. Playtest ao vivo no app Steam

Cinco execuções do bloco de autoplay/Humanizer no app real, via CDP (porta 9222), jogando Quickplay solo. Cada correção motivada por falha observada foi aplicada, re-testada por `npm test`/build e exercitada na execução seguinte.

| Run | Janela (UTC) | Build usado | Partidas concluídas | Encerramento | O que exercitou |
|---|---|---|---|---|---|
| #1 | 13:37:04–13:38:52 | inicial (sem parser de resultado) | 1 vitória (não contabilizada pelo autoplay) | `parar [tela-desconhecida]` 13:38:52.315Z | overlay/HUD, 10/10 cliques humanizados OK, 3 auto-pins OK; a tela de resultado real não era reconhecida → originou o parser de resultado |
| #2 | 13:47:20–13:53:56 | parser de resultado + requeue (sem intervalo de 5 s) | **5** (13:48:37, 13:49:39, 13:50:49, 13:52:34, 13:53:56) | `parar [limite-hora]` 13:53:56.684Z | 12 cliques “Play again” OK; 46/46 cliques humanizados OK; 30 `human-acao` (15 pan, 8 zoom, 7 drag); 15 auto-pins; screenshot da tela de resultado |
| #3 | 13:57:34–14:04:30 | cooldown armado antes do botão + requeue 5 s (sem route guard) | **4** (13:59:41, 14:00:58, 14:02:13, 14:04:30) | `parar [limite-hora]` 14:04:30.990Z | 3 ciclos cooldown→requeue OK; F7 pausa 14:00:28.900 → retomada 14:00:55.910; sidebar “Quickplay” classificada como `home` durante carregamento → originou o route guard |
| #4 | 14:05:27–14:12:2x | final (route guard + cooldown + requeue 5 s) | **1** (14:06:21) | stop flag (host `codigo:0`; panos 11, entregues 10) | fluxo de entrada limpo em ~6 s; cooldown 15 s; F7 pausou durante o cooldown (14:06:23.141 → 14:07:10.162) e segurou o requeue; 1ª tentativa de clique expirou por stall do CDP (`mouseReleased: timeout`), retries OK em 14:11:59.555 e 14:12:04.791 |
| #5 | 14:17:03–14:20:29 | final (app relançado em 14:12:22Z) | **2** (14:18:14, 14:19:35) | `parar [limite-hora]` 14:19:36.138Z; stop flag → shutdown 14:20:29.229Z | fluxo home limpo (quickplay 128,710 → select 1029,828 → play 382,800 → rejoin → pano em 6 s); F7 na rodada 1 (pausa 14:17:40.100 → retomada 14:18:04.107); cooldown 10 s + requeue OK 14:18:25.637; screenshot `VICTORY! +8 Rating` |

**Total**: 13 partidas Quickplay solo concluídas pelo autoplay nas runs #2–#5, **13 vitórias e 0 derrotas** (`p=13 v=13 d=0`), mais 1 vitória na run #1 antes do parser de resultado.

### Correções feitas durante o playtest

1. **Parser da tela de resultado real** (`src/core/tela.ts`, `src/host/node-cdp/parse.ts`): título `V I C T O R Y !` com letras espaçadas (`compactarTituloEspacado`), botões-ícone `_actionButton_*` rotulados pelo ancestral `_buttonText_` e clique no centro do botão (`x + largura/2, y + altura/2`).
2. **Cooldown armado antes da checagem do botão** (`src/core/autoplay.ts`): ao detectar nova tela de resultado com `cooldown_s > 0`, entra em `fase="cooldown"`/`cooldownAteMs` antes de procurar o botão de requeue (um tick sem botão não pode consumir o cooldown). Coberto pelo teste “cooldown sem botão”.
3. **`INTERVALO_REQUEUE_MS = 5000`** para repetir clique no mesmo alvo (“Play again”): re-cliques enquanto a tela de resultado persiste são inofensivos e o matchmaking continua.
4. **Route guard de `home`** (`src/core/tela.ts`): `home` só é classificado quando existe botão `quickplay` **e** a rota não casa com `/quickplay(\/|$)/i`. Sem o guard, a sidebar “Quickplay” em x=0, y=733 durante carregamento em `/steam/quickplay/duels` gerou 3 cliques em quickplay, 2 em select e 10 em play com desvios para `/steam/home`. Com o guard, as runs #4 e #5 abriram de `/steam/home` em 1 quickplay + 1 select + 1 play, sem desvio.

### Limitações e observações do playtest

- `Network.enable: timeout` (4–6 por run) ao anexar CDP durante carregamento: não impediu probe/autoplay.
- `auto-expandir-falha`/`rodada-pronta-falha` não bloqueantes em panos transitórios de revelação/resultado (“geometria desconhecida (N canvas)” ou “mini-mapa ausente”): o host seguiu para o próximo pano.
- Stall do CDP na run #4: após ~1h45 de app aberto, `Input.dispatchMouseEvent` expirou e o endpoint HTTP do CDP ficou vários segundos sem responder; após ~4m45s o host retomou e os cliques funcionaram. O app foi reiniciado em 14:12:22Z e a run #5 rodou sem stall.
- F7 pausa a **fila** do autoplay (não cancela o pino/GUESS já em execução na rodada corrente). Na run #4, a pausa durante o cooldown (expirado em 14:06:37) segurou o requeue até a retomada (14:07:10).
- **Não exercitado ao vivo nesta run (2026-12-17)**: F9 (kill switch) e Team Duels 2v2 — ambos cobertos por testes unitários. O F9 foi exercitado ao vivo depois, em 24/12/2026 (ver §8); Team Duels 2v2 segue só com testes.
- O wrapper PowerShell usado só no playtest saía com exit 1 cosmético (stderr `host-wrapper: stop flag detectado, abortando`) enquanto o stdout do host trazia `{"codigo":0,...}`. Esse wrapper não faz parte do pacote.

## 4. Smoke test da extensão MV3 no navegador

- Navegador: Edge 159.0.4402.55, perfil temporário, `--load-extension=extension\dist`, CDP em 127.0.0.1:9333, página `https://www.geoguessr.com/pt` (sem login).
- 2026-12-17T14:40:55Z (após recarregar a página):
  - `document.documentElement.dataset.ggExt` presente: `extensao: "gg-ext-1.0.0"`, `swVersao: "gg-ext-1.0.0"`, `portConectado: true`, `swPronto: true`, `core: { versao: "1.0.0", ativo: true, morto: false, status: "aguardando" }`, `unhandledRejection: 0`, `windowErrors: 0`.
  - `#gg-core-root` presente no DOM (conteúdo em Shadow DOM fechado).
- `RShift` (Input.dispatchKeyEvent com `code: ShiftRight`): painel abriu com as 7 abas (`LOCATOR`, `MAPA`, `AUTO`, `HUMAN`, `PLAY`, `DIAG`, `CFG`) e o HUD ficou visível; segundo `RShift` fechou o painel, mantendo o HUD. Screenshots: `evidence/2026-12-17/smoke-ext/edge-hud-painel-aberto.png` e `edge-hud-painel-fechado.png`.
- Console: 0 exceções (`Runtime.exceptionThrown`), 0 erros `[gg-ext]`; apenas logs do próprio site (aviso de Tracking Prevention do Edge).
- O service worker MV3 foi suspenso pelo navegador quando ocioso (~30 s), comportamento normal do MV3 (`swPronto` passou a `false`; `swVersao` permaneceu).
- **Não verificado no navegador**: login, entrada em partida, detecção de pano real pelo `main-hook`, resolução keyless pelo service worker e palpite via extensão. O smoke cobre carregamento da extensão, content scripts, handshake com o SW, montagem do HUD/painel e atalho.

## 5. Empacotamento e ZIP

- `node tools/empacotar.mjs` → `release/geoguessr-menu-v1.0.0.zip` (48 arquivos) + `release/geoguessr-menu-v1.0.0.zip.sha256`.
- Conteúdo do ZIP (allowlist): `README.md`, `docs/TESTES.md`, `docs/img/*.png` (3), `instalar.bat/.ps1`, `iniciar-steam.bat/.ps1`, `iniciar-steam-auto.bat`, `extensao.bat`, `package.json`, `package-lock.json`, `data/selectors.json`, `dist/**` (27 arquivos), `extension/dist/**` (6 arquivos), `ARQUIVOS.sha256`. Fora do ZIP: `src/`, `tests/`, `tools/`, `fixtures/`, `PLAN.md`, `evidence/`, `node_modules/`, `data/cache/`, `data/logs/`.
- Determinismo: duas execuções consecutivas do empacotador com o mesmo conteúdo geraram ZIPs byte-idênticos (mesmo SHA-256). O SHA-256 da versão final fica em `release/geoguessr-menu-v1.0.0.zip.sha256` e na página de Releases.
- Validação do ZIP extraído (`tar -xf` em pasta temporária nova):
  - 48 arquivos extraídos; ausentes `node_modules/`, `src/`, `tests/`, `tools/`, `evidence/`, `PLAN.md`;
  - `ARQUIVOS.sha256`: 47/47 arquivos conferem (o 48º é o próprio `ARQUIVOS.sha256`);
  - varredura `AIza[0-9A-Za-z_-]{20,}` nos arquivos texto: 0 ocorrências;
  - `instalar.bat -Verificar` dentro da pasta extraída: `RESULTADO: OK` (exit 0) — Node v24.15.0, arquivos essenciais presentes, `host CLI: --help ok`, `extensao MV3: build-manifest confere (5 arquivos)`, `varredura keyless: nenhuma API key em 36 arquivos js/json/ts`;
  - `iniciar-steam.ps1 -DryRun` dentro da pasta extraída: exit 0, aponta para o `dist\host\node-cdp\cli.js` extraído.

## 6. Launcher a partir do ZIP extraído

- 2026-12-17T14:50:12Z: com o GeoGuessr fechado (porta 9222 livre), rodado `iniciar-steam.bat -DuracaoMs 40000` de dentro da pasta extraída do ZIP.
- O launcher abriu o `GeoGuessr.exe` com `--remote-debugging-port=9222` (`SteamAppId`/`SteamGameId=3478870`), aguardou o CDP responder e iniciou o host do próprio pacote (`dist\host\node-cdp\cli.js`, perfil padrão: `--no-onde --auto-pin --auto-submit --human --human-profile auto --duration-ms 40000`).
- Log do host (`evidence/2026-12-17/release-check/host-log-zip-extraido.jsonl`): `selectors ok`; `auto-config` efetivo `{pin:true, submit:true, only_move:true, delay:400, jitter:120}`; `human-config` efetivo `{on:true, perfil:"auto", offset:true, mouse:true, actions:true, max_daily:30}`; `core-injected` no iframe `https://www.geoguessr.com/steam`; `shutdown` em 14:50:55.684Z com `motivo:"duration-ms"`, `codigo:0`.
- `iniciar-steam.bat` terminou com exit 0 em ~43 s; o jogo continuou aberto em `/steam/home` com o HUD visível no canto superior esquerdo (`evidence/2026-12-17/release-check/zip-launch-hud.png`). O jogo foi fechado em seguida via CDP.
- O perfil `iniciar-steam-auto.bat` (autoplay) não foi re-executado a partir do ZIP; as flags equivalentes foram exercitadas ao vivo nas runs #2–#5 com o mesmo build (`--autoplay`, `--autoplay-mode solo`, `--autoplay-requeue`, cooldown, `--autoplay-max-hour`, `--autoplay-max-loss`).


## 7. Validação UI/UX pós-1.0.0 (2026-12-17)

Esta seção registra a verificação feita depois do release 1.0.0 (commit `f14c150`), com o plano de UI/UX: onboarding/descoberta, 3 presets com divulgação progressiva, 4 blocos com tooltips, cabeçalho com estado real + pausa/retomada e DIAG congelado com “Copiar diagnóstico”. O ZIP `release/geoguessr-menu-v1.0.0.zip` e a release v1.0.0 no GitHub **não foram alterados**; a versão em `package.json`/`manifest.json` continua 1.0.0 e as mudanças estão no build atual da árvore (sem novo empacotamento/release).

### Build e testes (árvore atual)

| Verificação | Resultado |
|---|---|
| `npm run build` / `build:core` / `build:ext` | OK (exit 0); `dist/core/core.js` 128.329 B |
| `npm test` | **194 testes, 194 pass, 0 fail, 0 skipped** |
| `npm run validate:menu` | OK: `menu.json` 8115 B sha256 `5A7A23FC…E24B6C8`; `config.example.json` 489 B sha256 `07974A8F…6275B777`; `menu.md` não validado (pendência do redteam-infra) |
| `instalar.bat -Verificar` | `RESULTADO: OK`; `host CLI: --help ok`; `build-manifest.json` confere com os 5 arquivos da extensão; varredura keyless sem `AIza…` em 199 arquivos js/json/ts |
| Varredura keyless própria | 224 arquivos de texto, 0 ocorrências do padrão de API key |
| `iniciar-steam.ps1 -Help` / `-Auto -DryRun` | OK (exit 0); o DryRun mostra `--autoplay-cooldown-s 10 --autoplay-max-hour 6 --autoplay-max-loss 3` |
| `iniciar-steam.ps1` | ASCII puro (0 bytes >127) e 168 CRLF; demais `.bat`/`.ps1` não foram alterados |

Novos testes em `tests/core.test.mts` e `tests/host-cdp.test.mts`: `PRESETS`/`aplicarPreset`/`detectarPreset`/`rotuloPreset`, `BLOCOS_PAINEL`/tooltips/modo básico-Avançado, `sanitizarResumoAutoplay`, `estadoCabecalho`, `montarDiagnostico` e `montarExpressaoEntregarAutoplay` (com e sem Core).

### Hashes do build atual (não são os do ZIP v1.0.0)

| Arquivo | Bytes | SHA-256 |
|---|---|---|
| `dist/core/core.js` = `extension/dist/core.js` | 128.329 | `D04E7DC87F06911B2F28C347A08DB46CC99591BEE94F5BA3B59C04C6F0A88DB6` |
| `dist/core/autoplay.js` | 15.646 | `3AF29A4E16978C60D51300ACDEE118C2E4183363243A0C8F2C0DC7744BC667A8` |
| `dist/core/tela.js` | 7.645 | `5886BDB2498054844C88A4F83A1E84A8CEE7CABC41BC0C48D51C3B495B7357CE` |
| `extension/dist/manifest.json` | 811 | `E704FDC4D7096B3160C56F0D266A1002B1BF0CAD0BE223DBEC43C7A54ADDBFA6` |
| `extension/dist/build-manifest.json` | 688 | `6ED1C8C7AE6F3956631EC6B8B38CCF00CFC95380450B4B27B7DDA639FAE286E2` |
| `dist/host/node-cdp/host.js` | 95.829 | `AF3793EDC81A2A0C805827D87BA3047EF9F6269439D0872848AF2301377668D1` |
| `dist/host/node-cdp/parse.js` | 21.031 | `DBDD2987B91CFF68EF0E37FA0CBB29AEF4F484BBCC157A3797CFB91D1522C7CD` |

O build v1.0.0 original do ZIP tem `dist/core/core.js` = `E260891C…A0119B` (104.980 B).

### Validação ao vivo no app Steam (CDP 9222)

Scripts auxiliares e evidências brutas ficam em `evidence/2026-12-17/ui-ux/` (fora do Git): `ui.mjs` (cliques/teclas reais e leitura do shadow root fechado via `DOM.getDocument pierce`), `shot.mjs` (screenshots), `watch.mjs` (amostras de UI + Core), `hint-timer.mjs`, `inspect.mjs`, `host-wrapper.mjs`.

- **Run A — painel, presets, blocos, pausa e DIAG** (`runA/`): `RShift` abriu o painel com **8 controles básicos visíveis e 26 ocultos**, abas DIAG/CFG ocultas e preset **Recomendado** ativo. Clique em **Manual** gravou `auto.pin=false, auto.submit=false, human.on=false` em `gg_core_cfg_v1`. Ligar **Avançado** revelou os 34 controles e as 7 abas. Na aba DIAG, **Copiar diagnóstico** foi clicado: `navigator.clipboard.writeText` foi rejeitado no app Steam e o fallback baixou `gg-diagnostico.txt` (1.469 B; conferido com versão, versões do app, estado/contadores, config efetiva e blocos de autoplay/erros), com `data-inspecao` = “diagnostico salvo em gg-diagnostico.txt (sem clipboard)” e registro `auto: "diag-copia"`, motivo `diagnostico (download)`. O botão **Pausar** levou o cabeçalho a “Pausado (F7)” (variante `pausa`, botão “Retomar” com `aria-pressed=true`, `pausadoAutoplay()=true`) e **Retomar** normalizou o estado. Um resumo sintético via `entregarAutoplay({fase:"parado", motivoParada:"limite-hora", partidas:6, vitorias:4, derrotas:2, …})` levou o cabeçalho a “Parado: limite-hora” (variante `parado`); entrada inválida manteve o resumo anterior. O preset **Autoplay solo** gravou `play.on=true, mode=solo, max_hour=6, cooldown_s=10, max_loss=3`; F7 alternou pausa/retomada. Por fim, **Recomendado** restaurado e **Avançado** desligado voltaram a 8/26 controles e à aba LOCATOR.

- **Runs B/B2 — dica de primeira sessão** (`runB/`, `runB2/`): com `gg_core_dica_v1` removido do `localStorage` e a página recarregada, a dica “RShift painel · F7 pausa · F9 desliga” apareceu em ~1,1 s após a injeção do Core, permaneceu visível e sumiu em ~10,85 s (amostras de 350 ms em `hint-timer.txt`); `gg_core_dica_v1="1"` persistiu e a dica não reapareceu nas sessões seguintes.

- **Run C — descartada** (`runC/`): o host foi lançado por um shell que terminou ~4 s depois; fez 3 cliques humanizados (Quickplay → SELECT → PLAY) e morreu junto com o shell que o lançou (log sem `shutdown`, stdout/stderr do wrapper vazios; não foi falha do produto). O jogo terminou sozinho a partida em `DEFEAT`. A run não conta como verificação do host.

- **Run D — ciclo real de autoplay + resumo do host no Core** (`runD/`): host iniciado em shell de fundo persistente com `--port 9222 --no-onde --auto-pin --auto-submit --human --human-profile auto --probe --autoplay --autoplay-mode solo --autoplay-requeue --autoplay-cooldown-s 10 --autoplay-max-hour 2 --autoplay-max-loss 3`. Partindo da tela real de `DEFEAT`, às 15:57:20Z classificou `resultado`/`derrota` (partida 1), cumpriu o cooldown de 10 s, clicou **Play again** às 15:57:30Z (`ok=true`) e entrou na partida seguinte (`pano`/`em-partida`) às 15:57:32Z. O Core resolveu panos e marcou palpites humanizados (amostras do `watch`: 4 panos ok, 3 auto-pins, 0 erros internos; sem `--onde`). Às 15:58:47Z leu a tela real `VICTORY!` como `vitoria` (partida 2, 1V/1D) e parou por `limite-hora`. O painel mostrou “Parado: limite-hora” (variante `parado`) e a nota do host “autoplay: solo · requeue on · max 2/h · cooldown 10s · para apos 3 derrotas · host: abortado (limite-hora) · 2 partidas (1V/1D)”. Encerrado por stop flag: stdout `{"codigo":0,"motivo":null,"panos":3,"entregues":3,"ondes":0,"autoPins":3,…}` e log `shutdown` com `motivo:"sinal"`, `codigo:0`.

### Limitações e observações

- No app Steam, a API de clipboard foi rejeitada; o caminho de cópia para a área de transferência não foi verificado ao vivo, apenas o fallback de download. O arquivo do fallback foi parar no diretório de trabalho do app.
- `entregarAutoplay`/status foram exercitados ao vivo tanto com resumo sintético (run A) quanto com o host real (run D); a dica de primeira sessão foi exercitada ao vivo (runs B/B2).
- Na validação de 17/12, F9 (kill switch) e Team Duels 2v2 ficaram só com cobertura unitária; o F9 foi exercitado ao vivo em 24/12/2026 (ver §8), Team Duels 2v2 continua só com testes.
- A imagem `docs/img/steam-hud-painel.png` foi atualizada com `runD/shot-04-painel-parado-limite-hora.png` (painel novo sobre a tela de resultado real).

## 8. Sessão 23–24/12/2026 — tierlist completa, correções ao vivo e limitações

Esta seção cobre o build atual da árvore (mudanças locais ainda sem commit e sem
novo ZIP/release). O release v1.0.0 original permanece inalterado.

### Build e testes

| Verificação | Resultado |
|---|---|
| `npm test` | **247 testes, 247 pass, 0 fail, 0 skipped** (~10,7 s) |
| `npm run build` | OK (exit 0) |
| `npm run build:core` | OK, `dist/core/core.js` 171.313 B |
| `npm run build:ext` | OK, `extension/dist/core.js` idêntico ao `dist/core/core.js`; `build-manifest.json` confere com os 5 arquivos |
| `npm run validate:menu` | OK (exit 0) |

Novos módulos do host cobertos por `tests/host-modulos.test.mts` e afins:
`emoji.ts`, `telemetry.ts`, `dashboard.ts`, `webhook.ts`, `bridge.ts`,
`snapshots.ts`, `png.ts`; no Core: assertivas CUSTOM/emoji, sessão humanizada,
persistência do autoplay, `emFila`, `resultado-antigo-boot`, streamer,
`TEXTO_FALHA_FILA` (novo teste: `Failed to join the matchmaking` não é `fila`).
No host: retry/fallback de clique, snapshot de rodada, dashboard, ponte, telemetria,
pré-aquecimento e projeção transformada do mini-mapa; no resolver: retry
`UPSTREAM`/`TIMEOUT` com backoff+jitter e diagnóstico de status/motivo.
Testes novos de regressão (24/12): `estadoMapaCalibracao` + mapa vivo deslocado
da calibração (desafio diário) usando `geoParaPixelMiniMapaTransformado`/
`pixelParaGeoMiniMapaTransformado`, cursor igual ao alvo e restauração de gesto
para o estado vivo inicial em vez da calibração; arredondamento de `pixelCliqueEfetivo`
para o inteiro que o Chromium entrega em `clientX/clientY` (`tests/dom.test.mts`).
Presets **Legit**/**Auto-pin**/**Autoplay solo** cobertos em `tests/core.test.mts`
(ordem, rótulos, subtítulos, aliases `manual`/`recomendado`, preservação de
keybinds/streamer, detecção por patch completo e “Personalizado”).

### Hashes do build atual (árvore local, não é o ZIP v1.0.0)

| Arquivo | Bytes | SHA-256 |
|---|---|---|
| `dist/core/core.js` = `extension/dist/core.js` | 171.313 | `9492B8CBC0235DFCD8AC4DFADD62F5629E2D4954C32B45506F26A59605264ADA` |
| `dist/core/autoplay.js` | 23.681 | `09507C138A0C88C48A5D376F3037B157E71F2810E39835790A9D47F50272E3F1` |
| `dist/core/tela.js` | 10.411 | `A7002E0AE45F6D4A7F4D3C4E9D5F83C87566710700C4C46CCD39599455625DEE` |
| `dist/core/humanizer.js` | 34.885 | `88ED4F69EAB893A972BB132B717BB2C87E6C3670414B839F06E7320B285CF7AA` |
| `extension/dist/build-manifest.json` | 688 | `C8FF93D20B6B4AAABE1779F3F7E0A4C17FAB53CB699F1AE1A7D35E867CEACC37` |
| `dist/host/node-cdp/host.js` | 178.730 | `20157AA8FF672E1AEB7F54B74EF0D722EE218390620AF076B30DEF299C5755CB` |
| `dist/host/node-cdp/dom.js` | 58.754 | `BF7809E0A15865E0A2A2ACB86CE1F33FE3873D25FDBF992FFF453285BEC88B2C` |
| `dist/host/node-cdp/cli.js` | 20.917 | `2994CF884AA7CF196CE34053AC5E8D0C21AEDCAA0C47C839EAF880210BA2F3CB` |
| `dist/host/node-cdp/dashboard.js` | 33.184 | `B333B0D32B0DE085A23B09B17DCFD017D2CD358D7127F515F7AE007BCADC2185` |

### Playtest ao vivo (Quickplay solo, 2026-12-24 UTC)

| Partida | Janela (UTC) | Build | Rodadas / resultado | Destaques |
|---|---|---|---|---|
| 1–4 | 05:57–06:12 | builds da sessão | 4 vitórias | partidas 2 e 3 revelaram o bug de snap na máscara de água (Guam 1.854 km, Creta 431 km), corrigido depois; partida 4 venceu oponente que palpitava em ~9–10 s (telemetria `oponentePalpitouMs`; humanizer `pressa`) |
| 5 | 06:12:52–06:13:23 | atual (host `06-12-35`) | 2 rodadas, vitória | estado restaurado do disco (`autoplay-restore ok` 4/4, `sessao-restore ok`); AU 23,0 m 5000 pts (`pressa`, dur 13643 ms, opon 6349 ms), CA 2.841,5 m 4992 pts (`pressa`, dur 13886 ms, opon 6200 ms); `sessao-resultado` 5/5; pausa humanizada `pausaMs=169797` |
| 6 | 06:17:15–06:21:50 | atual (mesmo host) | 7 rodadas, vitória | BD 45,2 m 5000 (`pressa`, opon 10600 ms), LA 66,2 m 5000, KR 71,1 m 5000, DK 29,8 m 5000, BO 2.855,8 m 4992, SN 71,1 m 5000, US 56,2 m 5000; `sessao-resultado` 6/6; parada `limite-hora`; webhook `autoplay-parada` 06:21:50.837 |

- Total: **6 partidas, 6 vitórias, 0 derrotas**; `data/logs/telemetria.jsonl`
  com **23 rodadas**, todas `vitoria`.
- **Bug da máscara de água:** no host novo, 9 cliques finais (`tipo:"alvo"`) e
  **0 `ajustado:true`**; cursor igual ao alvo nos logs conferidos. Testes de
  regressão (Guam + máscara) passando.
- **Persistência:** `data/autoplay-state.json` ao final
  `fase:"abortado", partidas:6, vitorias:6, motivoParada:"limite-hora"`;
  `data/sessao-humana.json` `dia:"2026-12-24", partidas:6, vitorias:6`.
- **Fila/resultado:** `emFila` → `decisao acao:"nada" motivo:"aguardando
  matchmaking" tela:"fila"` (06:22:24, 06:24:24); `resultado-antigo-boot` em
  06:22:23.299 não contabilizou resultado antigo.
- **Observabilidade:** dashboard `/` e `/api/dados` 200; snapshots podados para
  30 pares (60 arquivos); `mapa-heatmap.json` com 131 cliques e 34
  `totalAguaEvitada`; webhook local recebeu `erros-repetidos` (timeout
  `Network.enable` no boot) e `autoplay-parada`; ponte `status`/`pausar`/
  `retomar` OK.
- **Modo streamer** (host `06-27-24`, `--streamer --no-autoplay
  --duration-ms 16000`, `--data-dir`/`--log-dir` separados): log
  `streamer-config` com `efetivo:{hotkey:"RSHIFT",kill:"F9",stealth:true,
  streamer:true}`; `gg_core_cfg_v1.cfg.streamer === true`; inspeção CDP com
  `DOM.getDocument({pierce:true})` no shadow root fechado: `.gg-hud[data-hud]`
  `display: none;`, `.gg-dica` `display:none`, `.gg-panel` `display:none`.

### Singleplayer / desafio diário e F9 ao vivo (24/12/2026 UTC)

- **Cenário:** desafio diário grátis `https://www.geoguessr.com/challenge/1qz2a8IqcE1DbuJf`
  (5 rodadas, timer 3:00), host isolado com `--no-autoplay --probe --no-auto-only-move
  --auto-pin --auto-submit --human --human-profile auto --snapshots` e
  `--data-dir`/`--log-dir`/`--cache-dir` separados (`single-data`/`single-logs`/`single-cache`).
  O modo `WORLD` do singleplayer exige assinatura; só o Daily Challenge grátis foi validado.
- **Bug encontrado (pré-correção):** o mini-mapa do desafio diário inicia com centro
  deslocado da calibração estática (`zoom:1, lat:11.9011825, lng:9.336029720214839`
  contra `lat:11.8144268, lng:0.5744444` da calibração). `executarAutoPinNoDom` lia
  esse estado como `estadoBase` e o usava também como base do transform, então o
  deslocamento se cancelava; o pino caía centenas de km fora (rodada AU
  `STE9BaTGGF0Zag4Xq4A9MA`: alvo `-26.6808125,153.1208496`, pino em `-26.47654,157.165943`
  no Mar de Coral, 806 km/2.912 pts; rodada PS `GTyvHyP2abVBXuyb5iFKfQ`:
  199 km/4.377 pts; rodadas anteriores da mesma sessão: 718 km/3.089 pts).
  Além disso, `auto-expandir` falhava após 12 s com
  `"mini-mapa colapsado sem GUESS visivel"` porque o botão GUESS só aparece
  depois do clique que expande o mapa.
- **Correção:** `estadoMapaCalibracao` fixa a base calibrada; `executarAutoPinNoDom`
  projeta/inverte usando o estado vivo atual contra essa base fixa e restaura gestos
  para o estado vivo inicial. No host, o gate de `#prepararRodadaAuto` aceita
  mini-mapa colapsado sem GUESS visível, `#registrarPreparoAuto` virou assíncrono
  e usa a projeção transformada no preparo rápido (pixel/cursor), com `estadoMapa`
  exposto em `#depsAutoPin()`. Coberto por 2 testes novos (mapa deslocado e
  restauração de gesto), total **246/246** antes do teste de arredondamento de clique.
- **Pós-correção ao vivo (host `host-2026-12-24T06-50-50-462Z.jsonl`):** rodada 5,
  pano `HeN5PZhQASWcGiH5x45PYw` resolvido EC `-2.9014229,-79.0046890` (`keyless-rpc`,
  212 ms); `auto-expandir` expandiu em 759 ms (sem falha de 12 s); `auto-mapa-pronto`
  às 06:51:07.023 (`jaExpandido:false`, `expandiu:true`, pixel `1474.359,832.547`);
  humanizer `move` executou câmera (`pan,zoom,pan,drag`), gestos no mini-mapa
  (`zoom` -240: 1→3, `arrasto` dx -37/dy -29), máscara, 2 intermediários, alvo e
  GUESS. `auto-mapa-clique` do alvo (`geo:-2.913864,-79.013359`, `ajustado:false`)
  bateu com `alvo`/`cursor` de `auto-pin-clique`; resultado exibido: **18 km,
  4.941 pts** (total 15.319). O resíduo de 18 km fica na ordem de 1 px do
  mini-mapa no zoom 3 (1 px ≈ 19,5 km), sem o deslocamento de centenas de km de antes.
  **Causa raiz do resíduo:** `Input.dispatchMouseEvent` com `x/y` fracionários chega
  ao evento como inteiro em `clientX/clientY` (o Chromium trunca), deslocando o clique
  em até 1 px. **Correção:** `pixelCliqueEfetivo` arredonda a coordenada antes do
  envio em `src/host/node-cdp/dom.ts` e `host.ts`, com regressão em
  `tests/dom.test.mts`; uma nova rodada singleplayer ao vivo após a correção não foi
  repetida (Daily já concluído, `WORLD` exige assinatura e a conta segue restrita no
  multiplayer). Observabilidade isolada gerada no build anterior ao redesenho:
  `single-data/dashboard.html` e `single-logs/mapa-heatmap.json` (11 cliques,
  1 `totalAguaEvitada`).

### UI/UX, dashboard e arredondamento de clique (24/12/2026, árvore atual)

- **Painel/HUD (`src/core/ui.ts`):** redesenho “slate glass” com tokens de cor,
  cartões de preset (subtítulo, descrição e check do ativo), switches, grupos
  básico/Avançado, resumo da resolução em grade, cartões de estatísticas do
  Autoplay, HUD/dica refinados, canvas do mapa com
  legenda, abas com rolagem/wrap e botão de kill switch em ícone de power. Os
  controles do mapa (`map.marker`, `map.line`, `map.dist`, `map.zoom`,
  `map.style`) passaram para `resolver.basicos` em `nucleo.ts`: modo básico com
  **15 controles visíveis e 28 ocultos**, 6 abas básicas; “Avançado” revela os
  **43 controles e 8 abas**. Presets, keybinds, tooltips, `data-*` e persistência
  em `gg_core_cfg_v1` preservados (`tests/core.test.mts` verde).
- **Verificação visual em harness Edge headless** (página fake + `dist/core/core.js`
  via CDP): screenshots do HUD+dica, painel nas abas LOCATOR/MAPA/AUTO/HUMAN/PLAY,
  CUSTOM/DIAG/CFG com “Avançado”, preset Manual ativo (antes do rename para Legit), estado parado
  (`Parado: limite-hora`), erro de pano (`TIMEOUT`), modo streamer (HUD, dica e
  painel ocultos) e viewport 540 px; todos os estados renderizaram sem overflow
  ou corte relevantes.
- **Interação via CDP no harness (antes do rename):** clicar em preset **Manual** gravou
  `play.on=false, auto.pin=false, auto.submit=false, human.on=false,
  custom.on=false`; **Autoplay solo** restaurou todos para `true`;
  `setConfig({"map.zoom":4})` aplicou e persistiu; “Avançado” + abas DIAG/CFG
  abriram; estado pausado/off e resposta de erro apareceram no cabeçalho/HUD;
  viewport 540 px carregou com `root-ok`; `EVENTS: none` (sem exceções no console).
- **Presets Legit / Auto-pin (24/12/2026):** `PRESETS` agora tem `legit`
  (“Legit” / “Jogo normal”), `auto-pin` (“Auto-pin” / “Marca + GUESS”) e
  `autoplay-solo` (“Autoplay solo” / “Fila Quickplay”); `CONFIG_PADRAO` é
  detectado como `legit`; `aplicarPreset` aceita os aliases legados
  `manual` → `legit` e `recomendado` → `auto-pin`; `detectarPreset` compara o
  patch completo de automação/emoji/diag (mapa, exibição e atalhos não
  descaracterizam) e devolve `null` (Personalizado) quando diverge. No painel,
  os 3 cards renderizam nome/subtítulo/descrição e o ativo recebe check; clique
  em **Legit** gravou `auto.pin=false, auto.submit=false, human.on=false,
  play.on=false, custom.on=false`; **Auto-pin** gravou `auto.pin=true,
  auto.submit=true, human.on=true, play.on=false, custom.on=false` (persistido
  em `gg_core_cfg_v1`); **Autoplay solo** gravou `play.on=true, mode=solo,
  max_hour=6, cooldown_s=10` + `custom.on=true`; `setConfig({"custom.on":true})`
  fora do preset exibiu “Personalizado” sem card ativo; `EVENTS: none`
  (screenshots `ui5-01-auto-pin.png`, `ui5-02-autoplay.png`,
  `ui5-04-personalizado.png`). Launcher: dry-run verificou padrão **Legit**
  (`--port 9222 --no-onde`, sem flags de automação), `-AutoPin` (soma
  `--auto-pin --auto-submit --human --human-profile auto`), `-Auto` (inalterado
  com fila solo/emojis) e `-SomenteOverlay` (alias do Legit); `iniciar-steam.ps1`
  e `instalar.ps1` atualizados.
- **Dashboard (`src/host/node-cdp/dashboard.ts`):** HTML/CSS/JS inline reescrito
  (sem `<script src>`/`<link href>`/dependências), com 8 KPIs, heatmap 36×26
  Web Mercator com legenda, tabela de desempenho por país, barras de urgência e
  tempo de palpite, autoplay (V/D/E, winrate, partidas, paradas recentes),
  cliques no mapa (total/água/ajustados e últimos cliques com hora e
  coordenadas) e tabela de rodadas com badges; SSR e atualização ao vivo (`render()`)
  preservando todos os IDs (`gerado`, `modo`, `cards`, `heat`, `heatInfo`,
  `paises`, `urgencia`, `tempos`, `autoplay`, `paradas`, `rodadas`, `cliques*`).
  Preview gerado a partir de `data/logs` (23 rodadas, 20 países, 131 cliques,
  autoplay 6/6 = 100%, parada `limite-hora`) renderizou 8 KPIs, 20 linhas de
  país, 20 linhas de rodada, 6 cliques recentes e heatInfo
  `cliques no mapa: 131 · máximo por célula: 4`; `tests/host-modulos.test.mts`
  cobre agregadores, HTML e servidor.
- **Screenshot do README:** `docs/img/steam-hud-painel.png` atualizado com o
  painel novo sobre o app Steam vivo (captura CDP 9222 em 24/12/2026).
- **F9 (kill switch) ao vivo:** com o jogo em foreground (pid 35080), `F9`
  enviado via CDP `Input.dispatchKeyEvent` (`keyDown`/`keyUp`, vk 120) ao iframe:
  antes `#gg-core-root` presente (`root:true`), depois `root:false` e `outerHTML`
  vazio; o host seguiu sem erro no log até ser encerrado. O overlay/Core foi
  removido pelo kill switch.

### Limitações e não verificado ao vivo

- **Restrição da conta no multiplayer:** ao tentar reentrar na fila para testar
  emoji ao vivo, `/steam/quickplay/duels` exibiu “Your account has been
  restricted from Multiplayer until December 31 2026 due to indications of a
  breach of our community guidelines.” e o WS devolveu `MatchmakingFailed`
  imediatamente (06:22:25 e 06:24:58; cliente reiniciado às 06:26 e o aviso
  persistiu). Bloqueou teste ao vivo de emoji real, Team Duels e novas partidas.
- **Emoji real:** a ponte chamou `emoji` com a guarda ativa e recebeu HTTP 200
  `resultado.ok:false` (`ocupado` em 06:18:45/06:19:23; `sem-tempo` em
  06:19:41); nenhum `ponte-emoji ok:true` foi observado — envio real no chat não
  confirmado ao vivo.
- **Pré-aquecimento:** log `pre-aquecimento` não apareceu em host ao vivo (clique
  em `play` do lobby não exercitado nestas runs); coberto por testes.
- **Content protection:** `setContentProtection(true)` é do processo principal
  Electron e não pode ser ativado via CDP; o modo streamer limpa HUD/painel.
- **Team Duels 2v2** e o fluxo de partida no navegador continuam sem exercício
  ao vivo (apenas testes unitários/smoke anterior). O **F9 (kill switch)** foi
  exercitado ao vivo em 24/12/2026 (ver acima).
- **UI/UX e arredondamento pós-correção:** o painel/HUD redesenhados e os presets
  **Legit/Auto-pin** foram verificados em harness Edge headless e dry-run do
  launcher, e capturados no app Steam vivo (home), sem novo ciclo de partida ao
  vivo; o arredondamento de clique tem teste unitário e causa raiz confirmada em
  logs, sem nova rodada singleplayer ao vivo após o patch.

## 9. Release 1.1.0 — distribuição (24/12/2026)

- **Versão:** 1.1.0 em `package.json`, `package-lock.json`, `VERSAO_CORE`, `src/host/extension/manifest.json` (`extension/dist/manifest.json`) e `VERSAO_SW`/`VERSAO_BRIDGE` = `gg-ext-1.1.0`.
- **Build/testes:** `npm run build`, `npm run build:core` (`dist/core/core.js` 171.313 B, SHA-256 `9492B8CBC0235DFCD8AC4DFADD62F5629E2D4954C32B45506F26A59605264ADA`), `npm run build:ext` (`extension/dist/build-manifest.json` `C8FF93D20B6B4AAABE1779F3F7E0A4C17FAB53CB699F1AE1A7D35E867CEACC37`, 5 arquivos), `npm run validate:menu` OK; `npm test` **247/247** (0 fail).
- **Novos arquivos/scripts:** `iniciar-steam-autopin.bat` (atalho direto do perfil Auto-pin); `instalar.ps1 -Atalhos` cria 4 atalhos (Steam/Legit, Auto-pin, Autoplay, Extensão); `iniciar-steam.ps1` e `instalar.ps1` preferem `node\node.exe` embutido (fallback Node ≥ 24 do PATH); `tools/node-portatil.mjs` baixa o ZIP oficial do Node 24.15.0, confere o SHA-256 fixado (`cc5149eabd53779ce1e7bdc5401643622d0c7e6800ade18928a767e940bb0e62`) e extrai `node/node.exe` (91.694.408 B, SHA-256 `3331E1FFE19874215472217C5E94F5A0C6D8E18C4AC7111D3937AA0AD5E9B4A5`); `tools/empacotar.mjs` inclui `node/node.exe` e `docs/MELHORIAS.md` no pacote.
- **Empacotamento:** `npm run empacotar` gerou `release/geoguessr-menu-v1.1.0.zip` determinístico (58 arquivos, ~36,4 MB, `ARQUIVOS.sha256` com 57 hashes, 0 ocorrências de `AIza...`).
- **Instalador `.exe`:** `npm run build:installer` compila `tools/installer/Instalador.cs` (csc do .NET Framework 4.x) com o payload cifrado em AES-256-CBC + HMAC-SHA256 (PBKDF2-HMAC-SHA256 100.000 iterações; cabeçalho `GGM1` + salt/IV + HMAC + ciphertext) como recurso embutido `payload.enc`. Verificações executadas:
  - `/help`: ajuda exibida, exit 0.
  - `/silent /dir <nova pasta> /no-shortcuts` com `PATH` sem Node.js: payload decifrado/autenticado, 58 arquivos extraídos, 57 hashes de `ARQUIVOS.sha256` conferidos, `instalar.ps1 -Verificar` retornou `RESULTADO: OK` com `Node.js v24.15.0 (embutido)`, `host CLI: --help ok`, `build-manifest` 5 arquivos e varredura keyless em 43 arquivos js/json/ts; exit 0.
  - Execução interativa (respostas padrão via stdin): extraiu, verificou e concluiu com exit 0, pausando no final.
  - Payload adulterado (1 byte alterado no ciphertext de uma cópia do `.exe`): `payload corrompido ou adulterado (HMAC invalido)`, exit 1, sem extração.
  - `iniciar-steam.ps1 -DryRun` no pacote instalado, com `PATH` sem `nodejs`: Node embutido v24.15.0 usado; Legit = `--port 9222 --no-onde`; Auto-pin (`-AutoPin` e `iniciar-steam-autopin.bat -DryRun`) soma `--auto-pin --auto-submit --human --human-profile auto`; `-Auto` soma fila solo + emojis (inalterado).
  - `instalar.ps1 -Atalhos -SemPausa`: 4 atalhos criados com alvos corretos (`iniciar-steam.bat`, `iniciar-steam-autopin.bat`, `iniciar-steam-auto.bat`, `extensao.bat`); atalhos de teste removidos da Área de Trabalho em seguida.
  - Limitação: `.exe` sem assinatura comercial (SmartScreen pode avisar); a instalação foi testada nesta máquina Windows 10 com `PATH` sem Node, não em uma VM limpa. Os hashes do ZIP e do `.exe` ficam nos anexos `.sha256` da release v1.1.0 no GitHub.

## 10. Release 1.2.0 — verificação (24/12/2026)

- **Versão:** 1.2.0 em `package.json`, `package-lock.json` (root + pacote), `VERSAO_CORE`, `src/host/extension/manifest.json` (`extension/dist/manifest.json`), `VERSAO_SW`/`VERSAO_BRIDGE` = `gg-ext-1.2.0`, `tools/installer/Instalador.cs` e banner do `instalar.ps1`.
- **Testes/build:** `npm test` **262/262** (0 fail, 0 skipped); `npm run build`, `npm run build:core`, `npm run build:ext` OK; paridade `dist/core/core.js` == `extension/dist/core.js` (SHA-256 `660ACC612EB279EEE00424EC32ED09386C44CD473593977DE02BCD504F175C93`, 253.302 B); guarda browser-safe em 16 arquivos (`src/core/*.ts` + `src/resolver/*.ts` exceto `cli.ts`/`cli-lib.ts`/`cache-file.ts`); varredura `AIza...` sem ocorrências.
- **Launcher `-DryRun` (PowerShell 5.1):** default Legit, `-AutoLegit -AutoLegitMode partidas -AutoLegitCada 5`, `-Team`, `-NoMove`, `-NMPZ` conferidos; `-NoMove -NMPZ` rejeitado (`use -NoMove ou -NMPZ, nao os dois`); `-AutoLegitCada 99` rejeitado (`deve estar entre 1 e 20`).
- **Ao vivo via CDP (jogo Steam aberto na home, `127.0.0.1:9222`, iframe `geoguessr.com/steam/home`):** Core 1.2.0 injetado no iframe; `controles=46`; dica do HUD em PT; painel PT/EN com abas incluindo **META**; `setConfig({cfg:{lang:"en"}})` e volta para `pt`; META EN (Japan/Brazil/Netherlands) e META PT (Japão/Brasil/Holanda); HUD EN após pano/resposta sintéticos (`ROUND 3/5`, `COUNTRY BR`, `conf 0.90`). Ao final o Core foi restaurado para PT (custom/human/play desligados).
- **Hub local ao vivo (host em `:9222`, dashboard `127.0.0.1:18765`, `--bridge-token livetok`, data/cache/log em pasta temporária):**
  - `GET /` 200 com `id="hub"` e `/api/hub`; `GET /api/hub` 405 `{"ok":false,"erro":"metodo nao permitido"}`.
  - Sem token 401 `token invalido`; ação desconhecida 400 `acao nao permitida`; corpo > 4 KB 413; 95 chamadas seguidas → 67×200 e 28×429 (rate limit).
  - Patch inválido recusado com motivo em `resultado`: `play.max_hour: 999` (`play.max_hour deve ser inteiro entre 1 e 60`), `play.legit_cada: "3"` (sem coerção), `cfg.lang: "fr"` (`cfg.lang invalido`), `preset: "hack"`.
  - Config válida aplicada (`cfg.lang=en`, `custom={on:true,mode:"gg",chance:100,cooldown_s:5}`, `human={on:true,perfil:"nomove"}`, `auto.only_move=false`); preset `legit` aplicado (auto/human/emoji desligados, play solo); preset `autoplay-solo` aplicado (pin/submit/human/emoji/play on, cooldown 10, max_hour 6); `autoplay-off` ok.
  - `pausar`/`retomar` com autoplay desligado devolveram `{ok:false,motivo:"autoplay-desligado"}`; `emoji :gg:` devolveu `{ok:false,motivo:"picker-botao-ausente"}` (sem partida ativa); `logs` ok (último evento `hub-acao`); `status` devolve config efetiva, contadores e logs.
- **Empacotamento:** `npm run empacotar` → `release/geoguessr-menu-v1.2.0.zip` determinístico (68 arquivos extraídos / 67 hashes em `ARQUIVOS.sha256`, 0 ocorrências de `AIza...`), incluindo `README.en.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE` e os 4 novos `.bat` (Legit, Team, NoMove, NMPZ). `npm run build:installer` → `release/geoguessr-menu-v1.2.0-setup.exe`. Hashes do ZIP e do `.exe` nos anexos `.sha256` da release v1.2.0; artefatos v1.0.0/v1.1.0 preservados em `release/`.
- **Não verificado ao vivo:** ciclo real de partida (Legit, Team Duels, No Move, NMPZ), envio de emoji em partida e guarda ranked/competitive — conta restrita em Multiplayer até 31/12/2026 e Quickplay/Competitive exigem assinatura; cobertos por testes unitários e `-DryRun`. Instalador continua sem assinatura comercial (SmartScreen pode avisar).

## 11. Etapa 1 (branch `dev/s-tier`) — adapters dos modos grátis + recuperação (24/12/2026)

Resumo sem dados de conta/oponentes (logs brutos ficam fora do Git, em `evidence/`).

- **Guarda de rota Quickplay:** `/steam/quickplay/*` carrega com a sidebar global ("Competitive", "World", "Quickplay") e sem botão `PLAY` por ~1 s; antes o autoplay abortava com `modo-ranked`. A guarda passou a reconhecer a rota livre (`/quickplay/duels`, `/quickplay/team-duels`, `/daily-challenges`, `/challenge/*`) e só bloqueia `ranqueado:true`/texto `RANKED` explícito ou rotas `/multiplayer/*`/Battle Royale fora do modo `competitive`.
- **Quickplay Solo:** autoplay completo com a guarda corrigida — 3 partidas concluídas, 3 vitórias, sem aborto por tela desconhecida.
- **Daily Challenge (`--autoplay-mode daily` / `-Daily`):** card Daily na home → link `/challenge/<id>` → NEXT/VIEW RESULTS entre rodadas → resumo final → parada `daily-concluido`. O launcher `iniciar-steam-daily.bat` e o `-Daily` do `iniciar-steam.ps1` foram adicionados (incluídos no `tools/empacotar.mjs`).
- **Team Duels 2v2 (`--autoplay-mode team` / `-Team`):** mapeados o lobby real (FIND TEAMMATE → REMOVE → PLAY), a partida em andamento com `REJOIN`/`TELEPORT TO TEAMMATE` por baixo do lobby (classificado como `pano`, não `rejoin`), o resumo de rodada (`Round N ...` em `/quickplay/*` como `pano`), o overlay "Waiting for teammate" com timeout → `Go back` → `REMOVE` → `FIND TEAMMATE` e o resultado com "Play again" sobre o overlay (corrigido para clicar no botão certo). Partida 2v2 completa validada ao vivo em 24/12/2026 (incluindo troca de teammate por timeout).
- **Setas do Street View (andar humanizado):** o DOM real tem `path[role="button"][aria-label^="Go "]` dentro de `svg` com `pointer-events:none` e `div.gmnoprint` com `z-index:2`; o centro do `getBoundingClientRect()` pode cair fora do path ou sobre outra seta. `montarExpressaoSetasPano()` passou a validar o ponto com `document.elementFromPoint(x,y) === path` e, quando o centro falha, calcular o ponto ao longo do path com `getPointAtLength()` + `getScreenCTM()` (frações 0,5 / 0,35 / 0,65 / 0,2 / 0,8), usando o centro do rect só como fallback se acertar o path. A distribuição do humanizer foi ajustada para o perfil `move` escolher `andar` com mais frequência (mantendo os testes de distribuição verdes).
- **Competitive (opt-in `--autoplay-mode competitive` / `play.mode = competitive`):**
  - Home: card `Competitive GET RANKED` → `/multiplayer/duels` (href `/multiplayer/duels`).
  - Lobby real: `DUELS Play 3 duels to get ranked ... PLAY ... UNRANKED`; o autoplay clica `PLAY`.
  - Duelo real: WS `DuelStarted` com `ranqueado:true`, `StandardDuels`, `solo-duel`, `move`, 15 s por rodada, até 3 rodadas; o guard permite a rota `/multiplayer/duels` com `ranqueado:true` e texto `RANKED` apenas nesse modo (Battle Royale e Quickplay/Daily continuam fora; solo/team/daily continuam bloqueando `/multiplayer/*`).
  - Resultado: `VICTORY!`/`DEFEAT!` + `PLAY NEXT DUEL` (sem `PLAY AGAIN`); o autoplay registra o resultado, espera o cooldown e clica `PLAY NEXT DUEL` — clique real em (≈879, 966) levou ao duelo seguinte da série.
  - Fim da série de 3 duelos (placement): tela `POST-GAME Welcome to the solo league! BRONZE I JOIN DIVISION` → clique em `JOIN DIVISION` → modal `You have qualified for BRONZE I ... Access granted to new features! ... CONTINUE` → clique em `CONTINUE` → página da liga (`Leaderboard` + `SUBSCRIBE TO PLAY`, seta de voltar para `/steam/home`). Classificação nova `liga` (`telaLigaCompetitive`) e parada `competitive-liga` quando a conta free não tem mais duelos. Verificado ao vivo: host iniciado na página da liga parou no primeiro tick com `tela=liga`, `motivo=competitive-liga`; o fluxo `PLAY NEXT DUEL` → duelo seguinte → fim de série também foi observado ao vivo.
- **Andar humanizado ao vivo:** o clique trusted em seta no Competitive (duelo 2 do placement) mudou o conjunto de setas de 3 para 2 e gerou pino no mini-mapa, confirmando a geometria dos pontos de clique. O `human-acao tipo:"andar"` do host (mesmo caminho `#executarAcoesHumanas`/`#escolherSetaPano` para qualquer modo) foi validado ao vivo em Team Duels (rodada 5): 2 passos (`Go West` em 983,809 e `Go East` em 937,855) com `ok:true`; o Street View reemitiu panos da vizinhança, o host registrou `pano-ignorado` com motivo `deslocamento humano (setas)` sem trocar a rodada, e o auto-pin/GUESS concluiu no pano original da rodada.
- **Limitação desta conta:** após concluir o placement de 3 duelos a conta free ficou classificada em BRONZE I e a página `/multiplayer/duels` passou a oferecer só `SUBSCRIBE TO PLAY` (sem novo `PLAY`); não foi possível repetir outro duelo Competitive ao vivo hoje. O World continua exclusivo para assinantes.
# Registro de verificação - GeoGuessr Menu 1.0.0 → 1.2.0

Este documento registra o que foi **realmente verificado** (e o que não foi) para o release 1.0.0 (seções 1–7), para o build da árvore em 23–24/12/2026 (seção 8), para o release 1.1.0 (seção 9) e para o release 1.2.0 (seção 10). Os logs brutos do playtest e do smoke ficam no workspace de desenvolvimento em `evidence/` (ignorado pelo Git e fora do ZIP); os números e hashes abaixo são o registro durável.

## 1. Ambiente

| Item | Valor |
|---|---|
| Data | 2026-12-17 (UTC) |
| Windows | Windows 10/11 x64 (host de teste) |
| Node.js / npm | v24.15.0 / 11.12.1 |
| Navegador do smoke | Microsoft Edge 159.0.4402.55 (Chromium 159); Google Chrome 159.0.8154.59 instalado, não usado no smoke |
| Jogo | GeoGuessr Duels (Steam app `3478870`), `C:\Program Files (x86)\Steam\steamapps\common\GeoGuessr Duels\GeoGuessr.exe` |
| CDP | porta 9222 (jogo) e porta 9333 (Edge temporário do smoke) |

## 2. Testes unitários e build

| Verificação | Resultado |
|---|---|
| `npm run build` (`tsc -p tsconfig.build.json`) | OK (exit 0) |
| `npm run build:core` (`esbuild src/core/main.ts` → `dist/core/core.js`) | OK (exit 0), 102,5 kb |
| `npm run build:ext` (`node tools/build-extension.mjs`) | OK (exit 0), 5 arquivos + `build-manifest.json` |
| `npm test` (`tsc` + `node --test "dist-test/**/*.test.mjs"`) | **189 testes, 189 pass, 0 fail, 0 skipped** (~1,9 s) |
| `npm run validate:menu` (artefatos locais de auditoria, fora do pacote) | OK (exit 0); `menu.json` 8115 B sha256 `5A7A23FC…E24B6C8`; `config.example.json` 489 B sha256 `07974A8F…6275B777` |

Cobertura relevante para este release (em `tests/features.test.mts` e `tests/host-cdp.test.mts`):

- classificação de telas (`home` com botão Quickplay e rota fora de `/quickplay`, seleção de modo, lobby, matchmaking, resultado real com título espaçado `V I C T O R Y !`, botões-ícone via `_buttonText_`);
- autoplay: cooldown armado antes da checagem do botão (teste “cooldown sem botão”), requeue com intervalo de 5 s no mesmo alvo, pausa/retomada F7, `limite-hora`, sequência de derrotas, `tela-desconhecida`, `rejoin-falhou`, `requeue-desligado`, modo `solo`/`team`;
- Humanizer v1 (offsets por perfil, nunca 0 m, timing, mouse Bézier, ações pan/zoom/drag), keyless (`Fonte ∈ {keyless-rpc, manual}`), parser do probe/GameState v2, host CDP (flags, logs separados).

### Hashes do build 1.0.0

| Arquivo | Bytes | SHA-256 |
|---|---|---|
| `dist/core/core.js` = `extension/dist/core.js` | 104.980 | `E260891C079B95EB715D613FD3BFF37E5FAC5FACE0EC525BFDE0B480B1A0119B` |
| `dist/core/autoplay.js` | 15.646 | `3AF29A4E16978C60D51300ACDEE118C2E4183363243A0C8F2C0DC7744BC667A8` |
| `dist/core/tela.js` | 7.645 | `5886BDB2498054844C88A4F83A1E84A8CEE7CABC41BC0C48D51C3B495B7357CE` |
| `extension/dist/manifest.json` | 811 | `E704FDC4D7096B3160C56F0D266A1002B1BF0CAD0BE223DBEC43C7A54ADDBFA6` |
| `extension/dist/sw.js` | 20.951 | `8013159E6C99BBE4024CC71DB2BEB98AF594765DBCB7701B024DD2564C948B4F` |
| `extension/dist/bridge.js` | 15.220 | `8045D3AA5163B4A7A095E77C6B0A105EE232ECF77EFF1345E81942C5E787D2B5` |
| `extension/dist/main-hook.js` | 12.637 | `951C6E235CB638EA0A2B174DC5D4DDDDC0C6C4EF0A42AD1122A6D8D3934A8B37` |
| `extension/dist/build-manifest.json` | 688 | `615DDA9B94ECE78D4FDFEABEAFF1A248A3548C185AFCCB45AA0CC7F290648A73` |
| `dist/host/node-cdp/cli.js` | 14.525 | `FED088C18031D858334FB0D9BBFA38598A84FE688354297270603304AAD620B6` |
| `dist/host/node-cdp/host.js` | 95.276 | `FCF01232B0C0D1AEE26C302D2BEB83E26EB8F72824C073C44640B5A5750E2193` |

`extension/dist/build-manifest.json` confere com os 5 arquivos da extensão (checado também pelo `instalar.ps1`).

## 3. Playtest ao vivo no app Steam

Cinco execuções do bloco de autoplay/Humanizer no app real, via CDP (porta 9222), jogando Quickplay solo. Cada correção motivada por falha observada foi aplicada, re-testada por `npm test`/build e exercitada na execução seguinte.

| Run | Janela (UTC) | Build usado | Partidas concluídas | Encerramento | O que exercitou |
|---|---|---|---|---|---|
| #1 | 13:37:04–13:38:52 | inicial (sem parser de resultado) | 1 vitória (não contabilizada pelo autoplay) | `parar [tela-desconhecida]` 13:38:52.315Z | overlay/HUD, 10/10 cliques humanizados OK, 3 auto-pins OK; a tela de resultado real não era reconhecida → originou o parser de resultado |
| #2 | 13:47:20–13:53:56 | parser de resultado + requeue (sem intervalo de 5 s) | **5** (13:48:37, 13:49:39, 13:50:49, 13:52:34, 13:53:56) | `parar [limite-hora]` 13:53:56.684Z | 12 cliques “Play again” OK; 46/46 cliques humanizados OK; 30 `human-acao` (15 pan, 8 zoom, 7 drag); 15 auto-pins; screenshot da tela de resultado |
| #3 | 13:57:34–14:04:30 | cooldown armado antes do botão + requeue 5 s (sem route guard) | **4** (13:59:41, 14:00:58, 14:02:13, 14:04:30) | `parar [limite-hora]` 14:04:30.990Z | 3 ciclos cooldown→requeue OK; F7 pausa 14:00:28.900 → retomada 14:00:55.910; sidebar “Quickplay” classificada como `home` durante carregamento → originou o route guard |
| #4 | 14:05:27–14:12:2x | final (route guard + cooldown + requeue 5 s) | **1** (14:06:21) | stop flag (host `codigo:0`; panos 11, entregues 10) | fluxo de entrada limpo em ~6 s; cooldown 15 s; F7 pausou durante o cooldown (14:06:23.141 → 14:07:10.162) e segurou o requeue; 1ª tentativa de clique expirou por stall do CDP (`mouseReleased: timeout`), retries OK em 14:11:59.555 e 14:12:04.791 |
| #5 | 14:17:03–14:20:29 | final (app relançado em 14:12:22Z) | **2** (14:18:14, 14:19:35) | `parar [limite-hora]` 14:19:36.138Z; stop flag → shutdown 14:20:29.229Z | fluxo home limpo (quickplay 128,710 → select 1029,828 → play 382,800 → rejoin → pano em 6 s); F7 na rodada 1 (pausa 14:17:40.100 → retomada 14:18:04.107); cooldown 10 s + requeue OK 14:18:25.637; screenshot `VICTORY! +8 Rating` |

**Total**: 13 partidas Quickplay solo concluídas pelo autoplay nas runs #2–#5, **13 vitórias e 0 derrotas** (`p=13 v=13 d=0`), mais 1 vitória na run #1 antes do parser de resultado.

### Correções feitas durante o playtest

1. **Parser da tela de resultado real** (`src/core/tela.ts`, `src/host/node-cdp/parse.ts`): título `V I C T O R Y !` com letras espaçadas (`compactarTituloEspacado`), botões-ícone `_actionButton_*` rotulados pelo ancestral `_buttonText_` e clique no centro do botão (`x + largura/2, y + altura/2`).
2. **Cooldown armado antes da checagem do botão** (`src/core/autoplay.ts`): ao detectar nova tela de resultado com `cooldown_s > 0`, entra em `fase="cooldown"`/`cooldownAteMs` antes de procurar o botão de requeue (um tick sem botão não pode consumir o cooldown). Coberto pelo teste “cooldown sem botão”.
3. **`INTERVALO_REQUEUE_MS = 5000`** para repetir clique no mesmo alvo (“Play again”): re-cliques enquanto a tela de resultado persiste são inofensivos e o matchmaking continua.
4. **Route guard de `home`** (`src/core/tela.ts`): `home` só é classificado quando existe botão `quickplay` **e** a rota não casa com `/quickplay(\/|$)/i`. Sem o guard, a sidebar “Quickplay” em x=0, y=733 durante carregamento em `/steam/quickplay/duels` gerou 3 cliques em quickplay, 2 em select e 10 em play com desvios para `/steam/home`. Com o guard, as runs #4 e #5 abriram de `/steam/home` em 1 quickplay + 1 select + 1 play, sem desvio.

### Limitações e observações do playtest

- `Network.enable: timeout` (4–6 por run) ao anexar CDP durante carregamento: não impediu probe/autoplay.
- `auto-expandir-falha`/`rodada-pronta-falha` não bloqueantes em panos transitórios de revelação/resultado (“geometria desconhecida (N canvas)” ou “mini-mapa ausente”): o host seguiu para o próximo pano.
- Stall do CDP na run #4: após ~1h45 de app aberto, `Input.dispatchMouseEvent` expirou e o endpoint HTTP do CDP ficou vários segundos sem responder; após ~4m45s o host retomou e os cliques funcionaram. O app foi reiniciado em 14:12:22Z e a run #5 rodou sem stall.
- F7 pausa a **fila** do autoplay (não cancela o pino/GUESS já em execução na rodada corrente). Na run #4, a pausa durante o cooldown (expirado em 14:06:37) segurou o requeue até a retomada (14:07:10).
- **Não exercitado ao vivo nesta run (2026-12-17)**: F9 (kill switch) e Team Duels 2v2 — ambos cobertos por testes unitários. O F9 foi exercitado ao vivo depois, em 24/12/2026 (ver §8); Team Duels 2v2 segue só com testes.
- O wrapper PowerShell usado só no playtest saía com exit 1 cosmético (stderr `host-wrapper: stop flag detectado, abortando`) enquanto o stdout do host trazia `{"codigo":0,...}`. Esse wrapper não faz parte do pacote.

## 4. Smoke test da extensão MV3 no navegador

- Navegador: Edge 159.0.4402.55, perfil temporário, `--load-extension=extension\dist`, CDP em 127.0.0.1:9333, página `https://www.geoguessr.com/pt` (sem login).
- 2026-12-17T14:40:55Z (após recarregar a página):
  - `document.documentElement.dataset.ggExt` presente: `extensao: "gg-ext-1.0.0"`, `swVersao: "gg-ext-1.0.0"`, `portConectado: true`, `swPronto: true`, `core: { versao: "1.0.0", ativo: true, morto: false, status: "aguardando" }`, `unhandledRejection: 0`, `windowErrors: 0`.
  - `#gg-core-root` presente no DOM (conteúdo em Shadow DOM fechado).
- `RShift` (Input.dispatchKeyEvent com `code: ShiftRight`): painel abriu com as 7 abas (`LOCATOR`, `MAPA`, `AUTO`, `HUMAN`, `PLAY`, `DIAG`, `CFG`) e o HUD ficou visível; segundo `RShift` fechou o painel, mantendo o HUD. Screenshots: `evidence/2026-12-17/smoke-ext/edge-hud-painel-aberto.png` e `edge-hud-painel-fechado.png`.
- Console: 0 exceções (`Runtime.exceptionThrown`), 0 erros `[gg-ext]`; apenas logs do próprio site (aviso de Tracking Prevention do Edge).
- O service worker MV3 foi suspenso pelo navegador quando ocioso (~30 s), comportamento normal do MV3 (`swPronto` passou a `false`; `swVersao` permaneceu).
- **Não verificado no navegador**: login, entrada em partida, detecção de pano real pelo `main-hook`, resolução keyless pelo service worker e palpite via extensão. O smoke cobre carregamento da extensão, content scripts, handshake com o SW, montagem do HUD/painel e atalho.

## 5. Empacotamento e ZIP

- `node tools/empacotar.mjs` → `release/geoguessr-menu-v1.0.0.zip` (48 arquivos) + `release/geoguessr-menu-v1.0.0.zip.sha256`.
- Conteúdo do ZIP (allowlist): `README.md`, `docs/TESTES.md`, `docs/img/*.png` (3), `instalar.bat/.ps1`, `iniciar-steam.bat/.ps1`, `iniciar-steam-auto.bat`, `extensao.bat`, `package.json`, `package-lock.json`, `data/selectors.json`, `dist/**` (27 arquivos), `extension/dist/**` (6 arquivos), `ARQUIVOS.sha256`. Fora do ZIP: `src/`, `tests/`, `tools/`, `fixtures/`, `PLAN.md`, `evidence/`, `node_modules/`, `data/cache/`, `data/logs/`.
- Determinismo: duas execuções consecutivas do empacotador com o mesmo conteúdo geraram ZIPs byte-idênticos (mesmo SHA-256). O SHA-256 da versão final fica em `release/geoguessr-menu-v1.0.0.zip.sha256` e na página de Releases.
- Validação do ZIP extraído (`tar -xf` em pasta temporária nova):
  - 48 arquivos extraídos; ausentes `node_modules/`, `src/`, `tests/`, `tools/`, `evidence/`, `PLAN.md`;
  - `ARQUIVOS.sha256`: 47/47 arquivos conferem (o 48º é o próprio `ARQUIVOS.sha256`);
  - varredura `AIza[0-9A-Za-z_-]{20,}` nos arquivos texto: 0 ocorrências;
  - `instalar.bat -Verificar` dentro da pasta extraída: `RESULTADO: OK` (exit 0) — Node v24.15.0, arquivos essenciais presentes, `host CLI: --help ok`, `extensao MV3: build-manifest confere (5 arquivos)`, `varredura keyless: nenhuma API key em 36 arquivos js/json/ts`;
  - `iniciar-steam.ps1 -DryRun` dentro da pasta extraída: exit 0, aponta para o `dist\host\node-cdp\cli.js` extraído.

## 6. Launcher a partir do ZIP extraído

- 2026-12-17T14:50:12Z: com o GeoGuessr fechado (porta 9222 livre), rodado `iniciar-steam.bat -DuracaoMs 40000` de dentro da pasta extraída do ZIP.
- O launcher abriu o `GeoGuessr.exe` com `--remote-debugging-port=9222` (`SteamAppId`/`SteamGameId=3478870`), aguardou o CDP responder e iniciou o host do próprio pacote (`dist\host\node-cdp\cli.js`, perfil padrão: `--no-onde --auto-pin --auto-submit --human --human-profile auto --duration-ms 40000`).
- Log do host (`evidence/2026-12-17/release-check/host-log-zip-extraido.jsonl`): `selectors ok`; `auto-config` efetivo `{pin:true, submit:true, only_move:true, delay:400, jitter:120}`; `human-config` efetivo `{on:true, perfil:"auto", offset:true, mouse:true, actions:true, max_daily:30}`; `core-injected` no iframe `https://www.geoguessr.com/steam`; `shutdown` em 14:50:55.684Z com `motivo:"duration-ms"`, `codigo:0`.
- `iniciar-steam.bat` terminou com exit 0 em ~43 s; o jogo continuou aberto em `/steam/home` com o HUD visível no canto superior esquerdo (`evidence/2026-12-17/release-check/zip-launch-hud.png`). O jogo foi fechado em seguida via CDP.
- O perfil `iniciar-steam-auto.bat` (autoplay) não foi re-executado a partir do ZIP; as flags equivalentes foram exercitadas ao vivo nas runs #2–#5 com o mesmo build (`--autoplay`, `--autoplay-mode solo`, `--autoplay-requeue`, cooldown, `--autoplay-max-hour`, `--autoplay-max-loss`).


## 7. Validação UI/UX pós-1.0.0 (2026-12-17)

Esta seção registra a verificação feita depois do release 1.0.0 (commit `f14c150`), com o plano de UI/UX: onboarding/descoberta, 3 presets com divulgação progressiva, 4 blocos com tooltips, cabeçalho com estado real + pausa/retomada e DIAG congelado com “Copiar diagnóstico”. O ZIP `release/geoguessr-menu-v1.0.0.zip` e a release v1.0.0 no GitHub **não foram alterados**; a versão em `package.json`/`manifest.json` continua 1.0.0 e as mudanças estão no build atual da árvore (sem novo empacotamento/release).

### Build e testes (árvore atual)

| Verificação | Resultado |
|---|---|
| `npm run build` / `build:core` / `build:ext` | OK (exit 0); `dist/core/core.js` 128.329 B |
| `npm test` | **194 testes, 194 pass, 0 fail, 0 skipped** |
| `npm run validate:menu` | OK: `menu.json` 8115 B sha256 `5A7A23FC…E24B6C8`; `config.example.json` 489 B sha256 `07974A8F…6275B777`; `menu.md` não validado (pendência do redteam-infra) |
| `instalar.bat -Verificar` | `RESULTADO: OK`; `host CLI: --help ok`; `build-manifest.json` confere com os 5 arquivos da extensão; varredura keyless sem `AIza…` em 199 arquivos js/json/ts |
| Varredura keyless própria | 224 arquivos de texto, 0 ocorrências do padrão de API key |
| `iniciar-steam.ps1 -Help` / `-Auto -DryRun` | OK (exit 0); o DryRun mostra `--autoplay-cooldown-s 10 --autoplay-max-hour 6 --autoplay-max-loss 3` |
| `iniciar-steam.ps1` | ASCII puro (0 bytes >127) e 168 CRLF; demais `.bat`/`.ps1` não foram alterados |

Novos testes em `tests/core.test.mts` e `tests/host-cdp.test.mts`: `PRESETS`/`aplicarPreset`/`detectarPreset`/`rotuloPreset`, `BLOCOS_PAINEL`/tooltips/modo básico-Avançado, `sanitizarResumoAutoplay`, `estadoCabecalho`, `montarDiagnostico` e `montarExpressaoEntregarAutoplay` (com e sem Core).

### Hashes do build atual (não são os do ZIP v1.0.0)

| Arquivo | Bytes | SHA-256 |
|---|---|---|
| `dist/core/core.js` = `extension/dist/core.js` | 128.329 | `D04E7DC87F06911B2F28C347A08DB46CC99591BEE94F5BA3B59C04C6F0A88DB6` |
| `dist/core/autoplay.js` | 15.646 | `3AF29A4E16978C60D51300ACDEE118C2E4183363243A0C8F2C0DC7744BC667A8` |
| `dist/core/tela.js` | 7.645 | `5886BDB2498054844C88A4F83A1E84A8CEE7CABC41BC0C48D51C3B495B7357CE` |
| `extension/dist/manifest.json` | 811 | `E704FDC4D7096B3160C56F0D266A1002B1BF0CAD0BE223DBEC43C7A54ADDBFA6` |
| `extension/dist/build-manifest.json` | 688 | `6ED1C8C7AE6F3956631EC6B8B38CCF00CFC95380450B4B27B7DDA639FAE286E2` |
| `dist/host/node-cdp/host.js` | 95.829 | `AF3793EDC81A2A0C805827D87BA3047EF9F6269439D0872848AF2301377668D1` |
| `dist/host/node-cdp/parse.js` | 21.031 | `DBDD2987B91CFF68EF0E37FA0CBB29AEF4F484BBCC157A3797CFB91D1522C7CD` |

O build v1.0.0 original do ZIP tem `dist/core/core.js` = `E260891C…A0119B` (104.980 B).

### Validação ao vivo no app Steam (CDP 9222)

Scripts auxiliares e evidências brutas ficam em `evidence/2026-12-17/ui-ux/` (fora do Git): `ui.mjs` (cliques/teclas reais e leitura do shadow root fechado via `DOM.getDocument pierce`), `shot.mjs` (screenshots), `watch.mjs` (amostras de UI + Core), `hint-timer.mjs`, `inspect.mjs`, `host-wrapper.mjs`.

- **Run A — painel, presets, blocos, pausa e DIAG** (`runA/`): `RShift` abriu o painel com **8 controles básicos visíveis e 26 ocultos**, abas DIAG/CFG ocultas e preset **Recomendado** ativo. Clique em **Manual** gravou `auto.pin=false, auto.submit=false, human.on=false` em `gg_core_cfg_v1`. Ligar **Avançado** revelou os 34 controles e as 7 abas. Na aba DIAG, **Copiar diagnóstico** foi clicado: `navigator.clipboard.writeText` foi rejeitado no app Steam e o fallback baixou `gg-diagnostico.txt` (1.469 B; conferido com versão, versões do app, estado/contadores, config efetiva e blocos de autoplay/erros), com `data-inspecao` = “diagnostico salvo em gg-diagnostico.txt (sem clipboard)” e registro `auto: "diag-copia"`, motivo `diagnostico (download)`. O botão **Pausar** levou o cabeçalho a “Pausado (F7)” (variante `pausa`, botão “Retomar” com `aria-pressed=true`, `pausadoAutoplay()=true`) e **Retomar** normalizou o estado. Um resumo sintético via `entregarAutoplay({fase:"parado", motivoParada:"limite-hora", partidas:6, vitorias:4, derrotas:2, …})` levou o cabeçalho a “Parado: limite-hora” (variante `parado`); entrada inválida manteve o resumo anterior. O preset **Autoplay solo** gravou `play.on=true, mode=solo, max_hour=6, cooldown_s=10, max_loss=3`; F7 alternou pausa/retomada. Por fim, **Recomendado** restaurado e **Avançado** desligado voltaram a 8/26 controles e à aba LOCATOR.

- **Runs B/B2 — dica de primeira sessão** (`runB/`, `runB2/`): com `gg_core_dica_v1` removido do `localStorage` e a página recarregada, a dica “RShift painel · F7 pausa · F9 desliga” apareceu em ~1,1 s após a injeção do Core, permaneceu visível e sumiu em ~10,85 s (amostras de 350 ms em `hint-timer.txt`); `gg_core_dica_v1="1"` persistiu e a dica não reapareceu nas sessões seguintes.

- **Run C — descartada** (`runC/`): o host foi lançado por um shell que terminou ~4 s depois; fez 3 cliques humanizados (Quickplay → SELECT → PLAY) e morreu junto com o shell que o lançou (log sem `shutdown`, stdout/stderr do wrapper vazios; não foi falha do produto). O jogo terminou sozinho a partida em `DEFEAT`. A run não conta como verificação do host.

- **Run D — ciclo real de autoplay + resumo do host no Core** (`runD/`): host iniciado em shell de fundo persistente com `--port 9222 --no-onde --auto-pin --auto-submit --human --human-profile auto --probe --autoplay --autoplay-mode solo --autoplay-requeue --autoplay-cooldown-s 10 --autoplay-max-hour 2 --autoplay-max-loss 3`. Partindo da tela real de `DEFEAT`, às 15:57:20Z classificou `resultado`/`derrota` (partida 1), cumpriu o cooldown de 10 s, clicou **Play again** às 15:57:30Z (`ok=true`) e entrou na partida seguinte (`pano`/`em-partida`) às 15:57:32Z. O Core resolveu panos e marcou palpites humanizados (amostras do `watch`: 4 panos ok, 3 auto-pins, 0 erros internos; sem `--onde`). Às 15:58:47Z leu a tela real `VICTORY!` como `vitoria` (partida 2, 1V/1D) e parou por `limite-hora`. O painel mostrou “Parado: limite-hora” (variante `parado`) e a nota do host “autoplay: solo · requeue on · max 2/h · cooldown 10s · para apos 3 derrotas · host: abortado (limite-hora) · 2 partidas (1V/1D)”. Encerrado por stop flag: stdout `{"codigo":0,"motivo":null,"panos":3,"entregues":3,"ondes":0,"autoPins":3,…}` e log `shutdown` com `motivo:"sinal"`, `codigo:0`.

### Limitações e observações

- No app Steam, a API de clipboard foi rejeitada; o caminho de cópia para a área de transferência não foi verificado ao vivo, apenas o fallback de download. O arquivo do fallback foi parar no diretório de trabalho do app.
- `entregarAutoplay`/status foram exercitados ao vivo tanto com resumo sintético (run A) quanto com o host real (run D); a dica de primeira sessão foi exercitada ao vivo (runs B/B2).
- Na validação de 17/12, F9 (kill switch) e Team Duels 2v2 ficaram só com cobertura unitária; o F9 foi exercitado ao vivo em 24/12/2026 (ver §8), Team Duels 2v2 continua só com testes.
- A imagem `docs/img/steam-hud-painel.png` foi atualizada com `runD/shot-04-painel-parado-limite-hora.png` (painel novo sobre a tela de resultado real).

## 8. Sessão 23–24/12/2026 — tierlist completa, correções ao vivo e limitações

Esta seção cobre o build atual da árvore (mudanças locais ainda sem commit e sem
novo ZIP/release). O release v1.0.0 original permanece inalterado.

### Build e testes

| Verificação | Resultado |
|---|---|
| `npm test` | **247 testes, 247 pass, 0 fail, 0 skipped** (~10,7 s) |
| `npm run build` | OK (exit 0) |
| `npm run build:core` | OK, `dist/core/core.js` 171.313 B |
| `npm run build:ext` | OK, `extension/dist/core.js` idêntico ao `dist/core/core.js`; `build-manifest.json` confere com os 5 arquivos |
| `npm run validate:menu` | OK (exit 0) |

Novos módulos do host cobertos por `tests/host-modulos.test.mts` e afins:
`emoji.ts`, `telemetry.ts`, `dashboard.ts`, `webhook.ts`, `bridge.ts`,
`snapshots.ts`, `png.ts`; no Core: assertivas CUSTOM/emoji, sessão humanizada,
persistência do autoplay, `emFila`, `resultado-antigo-boot`, streamer,
`TEXTO_FALHA_FILA` (novo teste: `Failed to join the matchmaking` não é `fila`).
No host: retry/fallback de clique, snapshot de rodada, dashboard, ponte, telemetria,
pré-aquecimento e projeção transformada do mini-mapa; no resolver: retry
`UPSTREAM`/`TIMEOUT` com backoff+jitter e diagnóstico de status/motivo.
Testes novos de regressão (24/12): `estadoMapaCalibracao` + mapa vivo deslocado
da calibração (desafio diário) usando `geoParaPixelMiniMapaTransformado`/
`pixelParaGeoMiniMapaTransformado`, cursor igual ao alvo e restauração de gesto
para o estado vivo inicial em vez da calibração; arredondamento de `pixelCliqueEfetivo`
para o inteiro que o Chromium entrega em `clientX/clientY` (`tests/dom.test.mts`).
Presets **Legit**/**Auto-pin**/**Autoplay solo** cobertos em `tests/core.test.mts`
(ordem, rótulos, subtítulos, aliases `manual`/`recomendado`, preservação de
keybinds/streamer, detecção por patch completo e “Personalizado”).

### Hashes do build atual (árvore local, não é o ZIP v1.0.0)

| Arquivo | Bytes | SHA-256 |
|---|---|---|
| `dist/core/core.js` = `extension/dist/core.js` | 171.313 | `9492B8CBC0235DFCD8AC4DFADD62F5629E2D4954C32B45506F26A59605264ADA` |
| `dist/core/autoplay.js` | 23.681 | `09507C138A0C88C48A5D376F3037B157E71F2810E39835790A9D47F50272E3F1` |
| `dist/core/tela.js` | 10.411 | `A7002E0AE45F6D4A7F4D3C4E9D5F83C87566710700C4C46CCD39599455625DEE` |
| `dist/core/humanizer.js` | 34.885 | `88ED4F69EAB893A972BB132B717BB2C87E6C3670414B839F06E7320B285CF7AA` |
| `extension/dist/build-manifest.json` | 688 | `C8FF93D20B6B4AAABE1779F3F7E0A4C17FAB53CB699F1AE1A7D35E867CEACC37` |
| `dist/host/node-cdp/host.js` | 178.730 | `20157AA8FF672E1AEB7F54B74EF0D722EE218390620AF076B30DEF299C5755CB` |
| `dist/host/node-cdp/dom.js` | 58.754 | `BF7809E0A15865E0A2A2ACB86CE1F33FE3873D25FDBF992FFF453285BEC88B2C` |
| `dist/host/node-cdp/cli.js` | 20.917 | `2994CF884AA7CF196CE34053AC5E8D0C21AEDCAA0C47C839EAF880210BA2F3CB` |
| `dist/host/node-cdp/dashboard.js` | 33.184 | `B333B0D32B0DE085A23B09B17DCFD017D2CD358D7127F515F7AE007BCADC2185` |

### Playtest ao vivo (Quickplay solo, 2026-12-24 UTC)

| Partida | Janela (UTC) | Build | Rodadas / resultado | Destaques |
|---|---|---|---|---|
| 1–4 | 05:57–06:12 | builds da sessão | 4 vitórias | partidas 2 e 3 revelaram o bug de snap na máscara de água (Guam 1.854 km, Creta 431 km), corrigido depois; partida 4 venceu oponente que palpitava em ~9–10 s (telemetria `oponentePalpitouMs`; humanizer `pressa`) |
| 5 | 06:12:52–06:13:23 | atual (host `06-12-35`) | 2 rodadas, vitória | estado restaurado do disco (`autoplay-restore ok` 4/4, `sessao-restore ok`); AU 23,0 m 5000 pts (`pressa`, dur 13643 ms, opon 6349 ms), CA 2.841,5 m 4992 pts (`pressa`, dur 13886 ms, opon 6200 ms); `sessao-resultado` 5/5; pausa humanizada `pausaMs=169797` |
| 6 | 06:17:15–06:21:50 | atual (mesmo host) | 7 rodadas, vitória | BD 45,2 m 5000 (`pressa`, opon 10600 ms), LA 66,2 m 5000, KR 71,1 m 5000, DK 29,8 m 5000, BO 2.855,8 m 4992, SN 71,1 m 5000, US 56,2 m 5000; `sessao-resultado` 6/6; parada `limite-hora`; webhook `autoplay-parada` 06:21:50.837 |

- Total: **6 partidas, 6 vitórias, 0 derrotas**; `data/logs/telemetria.jsonl`
  com **23 rodadas**, todas `vitoria`.
- **Bug da máscara de água:** no host novo, 9 cliques finais (`tipo:"alvo"`) e
  **0 `ajustado:true`**; cursor igual ao alvo nos logs conferidos. Testes de
  regressão (Guam + máscara) passando.
- **Persistência:** `data/autoplay-state.json` ao final
  `fase:"abortado", partidas:6, vitorias:6, motivoParada:"limite-hora"`;
  `data/sessao-humana.json` `dia:"2026-12-24", partidas:6, vitorias:6`.
- **Fila/resultado:** `emFila` → `decisao acao:"nada" motivo:"aguardando
  matchmaking" tela:"fila"` (06:22:24, 06:24:24); `resultado-antigo-boot` em
  06:22:23.299 não contabilizou resultado antigo.
- **Observabilidade:** dashboard `/` e `/api/dados` 200; snapshots podados para
  30 pares (60 arquivos); `mapa-heatmap.json` com 131 cliques e 34
  `totalAguaEvitada`; webhook local recebeu `erros-repetidos` (timeout
  `Network.enable` no boot) e `autoplay-parada`; ponte `status`/`pausar`/
  `retomar` OK.
- **Modo streamer** (host `06-27-24`, `--streamer --no-autoplay
  --duration-ms 16000`, `--data-dir`/`--log-dir` separados): log
  `streamer-config` com `efetivo:{hotkey:"RSHIFT",kill:"F9",stealth:true,
  streamer:true}`; `gg_core_cfg_v1.cfg.streamer === true`; inspeção CDP com
  `DOM.getDocument({pierce:true})` no shadow root fechado: `.gg-hud[data-hud]`
  `display: none;`, `.gg-dica` `display:none`, `.gg-panel` `display:none`.

### Singleplayer / desafio diário e F9 ao vivo (24/12/2026 UTC)

- **Cenário:** desafio diário grátis `https://www.geoguessr.com/challenge/1qz2a8IqcE1DbuJf`
  (5 rodadas, timer 3:00), host isolado com `--no-autoplay --probe --no-auto-only-move
  --auto-pin --auto-submit --human --human-profile auto --snapshots` e
  `--data-dir`/`--log-dir`/`--cache-dir` separados (`single-data`/`single-logs`/`single-cache`).
  O modo `WORLD` do singleplayer exige assinatura; só o Daily Challenge grátis foi validado.
- **Bug encontrado (pré-correção):** o mini-mapa do desafio diário inicia com centro
  deslocado da calibração estática (`zoom:1, lat:11.9011825, lng:9.336029720214839`
  contra `lat:11.8144268, lng:0.5744444` da calibração). `executarAutoPinNoDom` lia
  esse estado como `estadoBase` e o usava também como base do transform, então o
  deslocamento se cancelava; o pino caía centenas de km fora (rodada AU
  `STE9BaTGGF0Zag4Xq4A9MA`: alvo `-26.6808125,153.1208496`, pino em `-26.47654,157.165943`
  no Mar de Coral, 806 km/2.912 pts; rodada PS `GTyvHyP2abVBXuyb5iFKfQ`:
  199 km/4.377 pts; rodadas anteriores da mesma sessão: 718 km/3.089 pts).
  Além disso, `auto-expandir` falhava após 12 s com
  `"mini-mapa colapsado sem GUESS visivel"` porque o botão GUESS só aparece
  depois do clique que expande o mapa.
- **Correção:** `estadoMapaCalibracao` fixa a base calibrada; `executarAutoPinNoDom`
  projeta/inverte usando o estado vivo atual contra essa base fixa e restaura gestos
  para o estado vivo inicial. No host, o gate de `#prepararRodadaAuto` aceita
  mini-mapa colapsado sem GUESS visível, `#registrarPreparoAuto` virou assíncrono
  e usa a projeção transformada no preparo rápido (pixel/cursor), com `estadoMapa`
  exposto em `#depsAutoPin()`. Coberto por 2 testes novos (mapa deslocado e
  restauração de gesto), total **246/246** antes do teste de arredondamento de clique.
- **Pós-correção ao vivo (host `host-2026-12-24T06-50-50-462Z.jsonl`):** rodada 5,
  pano `HeN5PZhQASWcGiH5x45PYw` resolvido EC `-2.9014229,-79.0046890` (`keyless-rpc`,
  212 ms); `auto-expandir` expandiu em 759 ms (sem falha de 12 s); `auto-mapa-pronto`
  às 06:51:07.023 (`jaExpandido:false`, `expandiu:true`, pixel `1474.359,832.547`);
  humanizer `move` executou câmera (`pan,zoom,pan,drag`), gestos no mini-mapa
  (`zoom` -240: 1→3, `arrasto` dx -37/dy -29), máscara, 2 intermediários, alvo e
  GUESS. `auto-mapa-clique` do alvo (`geo:-2.913864,-79.013359`, `ajustado:false`)
  bateu com `alvo`/`cursor` de `auto-pin-clique`; resultado exibido: **18 km,
  4.941 pts** (total 15.319). O resíduo de 18 km fica na ordem de 1 px do
  mini-mapa no zoom 3 (1 px ≈ 19,5 km), sem o deslocamento de centenas de km de antes.
  **Causa raiz do resíduo:** `Input.dispatchMouseEvent` com `x/y` fracionários chega
  ao evento como inteiro em `clientX/clientY` (o Chromium trunca), deslocando o clique
  em até 1 px. **Correção:** `pixelCliqueEfetivo` arredonda a coordenada antes do
  envio em `src/host/node-cdp/dom.ts` e `host.ts`, com regressão em
  `tests/dom.test.mts`; uma nova rodada singleplayer ao vivo após a correção não foi
  repetida (Daily já concluído, `WORLD` exige assinatura e a conta segue restrita no
  multiplayer). Observabilidade isolada gerada no build anterior ao redesenho:
  `single-data/dashboard.html` e `single-logs/mapa-heatmap.json` (11 cliques,
  1 `totalAguaEvitada`).

### UI/UX, dashboard e arredondamento de clique (24/12/2026, árvore atual)

- **Painel/HUD (`src/core/ui.ts`):** redesenho “slate glass” com tokens de cor,
  cartões de preset (subtítulo, descrição e check do ativo), switches, grupos
  básico/Avançado, resumo da resolução em grade, cartões de estatísticas do
  Autoplay, HUD/dica refinados, canvas do mapa com
  legenda, abas com rolagem/wrap e botão de kill switch em ícone de power. Os
  controles do mapa (`map.marker`, `map.line`, `map.dist`, `map.zoom`,
  `map.style`) passaram para `resolver.basicos` em `nucleo.ts`: modo básico com
  **15 controles visíveis e 28 ocultos**, 6 abas básicas; “Avançado” revela os
  **43 controles e 8 abas**. Presets, keybinds, tooltips, `data-*` e persistência
  em `gg_core_cfg_v1` preservados (`tests/core.test.mts` verde).
- **Verificação visual em harness Edge headless** (página fake + `dist/core/core.js`
  via CDP): screenshots do HUD+dica, painel nas abas LOCATOR/MAPA/AUTO/HUMAN/PLAY,
  CUSTOM/DIAG/CFG com “Avançado”, preset Manual ativo (antes do rename para Legit), estado parado
  (`Parado: limite-hora`), erro de pano (`TIMEOUT`), modo streamer (HUD, dica e
  painel ocultos) e viewport 540 px; todos os estados renderizaram sem overflow
  ou corte relevantes.
- **Interação via CDP no harness (antes do rename):** clicar em preset **Manual** gravou
  `play.on=false, auto.pin=false, auto.submit=false, human.on=false,
  custom.on=false`; **Autoplay solo** restaurou todos para `true`;
  `setConfig({"map.zoom":4})` aplicou e persistiu; “Avançado” + abas DIAG/CFG
  abriram; estado pausado/off e resposta de erro apareceram no cabeçalho/HUD;
  viewport 540 px carregou com `root-ok`; `EVENTS: none` (sem exceções no console).
- **Presets Legit / Auto-pin (24/12/2026):** `PRESETS` agora tem `legit`
  (“Legit” / “Jogo normal”), `auto-pin` (“Auto-pin” / “Marca + GUESS”) e
  `autoplay-solo` (“Autoplay solo” / “Fila Quickplay”); `CONFIG_PADRAO` é
  detectado como `legit`; `aplicarPreset` aceita os aliases legados
  `manual` → `legit` e `recomendado` → `auto-pin`; `detectarPreset` compara o
  patch completo de automação/emoji/diag (mapa, exibição e atalhos não
  descaracterizam) e devolve `null` (Personalizado) quando diverge. No painel,
  os 3 cards renderizam nome/subtítulo/descrição e o ativo recebe check; clique
  em **Legit** gravou `auto.pin=false, auto.submit=false, human.on=false,
  play.on=false, custom.on=false`; **Auto-pin** gravou `auto.pin=true,
  auto.submit=true, human.on=true, play.on=false, custom.on=false` (persistido
  em `gg_core_cfg_v1`); **Autoplay solo** gravou `play.on=true, mode=solo,
  max_hour=6, cooldown_s=10` + `custom.on=true`; `setConfig({"custom.on":true})`
  fora do preset exibiu “Personalizado” sem card ativo; `EVENTS: none`
  (screenshots `ui5-01-auto-pin.png`, `ui5-02-autoplay.png`,
  `ui5-04-personalizado.png`). Launcher: dry-run verificou padrão **Legit**
  (`--port 9222 --no-onde`, sem flags de automação), `-AutoPin` (soma
  `--auto-pin --auto-submit --human --human-profile auto`), `-Auto` (inalterado
  com fila solo/emojis) e `-SomenteOverlay` (alias do Legit); `iniciar-steam.ps1`
  e `instalar.ps1` atualizados.
- **Dashboard (`src/host/node-cdp/dashboard.ts`):** HTML/CSS/JS inline reescrito
  (sem `<script src>`/`<link href>`/dependências), com 8 KPIs, heatmap 36×26
  Web Mercator com legenda, tabela de desempenho por país, barras de urgência e
  tempo de palpite, autoplay (V/D/E, winrate, partidas, paradas recentes),
  cliques no mapa (total/água/ajustados e últimos cliques com hora e
  coordenadas) e tabela de rodadas com badges; SSR e atualização ao vivo (`render()`)
  preservando todos os IDs (`gerado`, `modo`, `cards`, `heat`, `heatInfo`,
  `paises`, `urgencia`, `tempos`, `autoplay`, `paradas`, `rodadas`, `cliques*`).
  Preview gerado a partir de `data/logs` (23 rodadas, 20 países, 131 cliques,
  autoplay 6/6 = 100%, parada `limite-hora`) renderizou 8 KPIs, 20 linhas de
  país, 20 linhas de rodada, 6 cliques recentes e heatInfo
  `cliques no mapa: 131 · máximo por célula: 4`; `tests/host-modulos.test.mts`
  cobre agregadores, HTML e servidor.
- **Screenshot do README:** `docs/img/steam-hud-painel.png` atualizado com o
  painel novo sobre o app Steam vivo (captura CDP 9222 em 24/12/2026).
- **F9 (kill switch) ao vivo:** com o jogo em foreground (pid 35080), `F9`
  enviado via CDP `Input.dispatchKeyEvent` (`keyDown`/`keyUp`, vk 120) ao iframe:
  antes `#gg-core-root` presente (`root:true`), depois `root:false` e `outerHTML`
  vazio; o host seguiu sem erro no log até ser encerrado. O overlay/Core foi
  removido pelo kill switch.

### Limitações e não verificado ao vivo

- **Restrição da conta no multiplayer:** ao tentar reentrar na fila para testar
  emoji ao vivo, `/steam/quickplay/duels` exibiu “Your account has been
  restricted from Multiplayer until December 31 2026 due to indications of a
  breach of our community guidelines.” e o WS devolveu `MatchmakingFailed`
  imediatamente (06:22:25 e 06:24:58; cliente reiniciado às 06:26 e o aviso
  persistiu). Bloqueou teste ao vivo de emoji real, Team Duels e novas partidas.
- **Emoji real:** a ponte chamou `emoji` com a guarda ativa e recebeu HTTP 200
  `resultado.ok:false` (`ocupado` em 06:18:45/06:19:23; `sem-tempo` em
  06:19:41); nenhum `ponte-emoji ok:true` foi observado — envio real no chat não
  confirmado ao vivo.
- **Pré-aquecimento:** log `pre-aquecimento` não apareceu em host ao vivo (clique
  em `play` do lobby não exercitado nestas runs); coberto por testes.
- **Content protection:** `setContentProtection(true)` é do processo principal
  Electron e não pode ser ativado via CDP; o modo streamer limpa HUD/painel.
- **Team Duels 2v2** e o fluxo de partida no navegador continuam sem exercício
  ao vivo (apenas testes unitários/smoke anterior). O **F9 (kill switch)** foi
  exercitado ao vivo em 24/12/2026 (ver acima).
- **UI/UX e arredondamento pós-correção:** o painel/HUD redesenhados e os presets
  **Legit/Auto-pin** foram verificados em harness Edge headless e dry-run do
  launcher, e capturados no app Steam vivo (home), sem novo ciclo de partida ao
  vivo; o arredondamento de clique tem teste unitário e causa raiz confirmada em
  logs, sem nova rodada singleplayer ao vivo após o patch.

## 9. Release 1.1.0 — distribuição (24/12/2026)

- **Versão:** 1.1.0 em `package.json`, `package-lock.json`, `VERSAO_CORE`, `src/host/extension/manifest.json` (`extension/dist/manifest.json`) e `VERSAO_SW`/`VERSAO_BRIDGE` = `gg-ext-1.1.0`.
- **Build/testes:** `npm run build`, `npm run build:core` (`dist/core/core.js` 171.313 B, SHA-256 `9492B8CBC0235DFCD8AC4DFADD62F5629E2D4954C32B45506F26A59605264ADA`), `npm run build:ext` (`extension/dist/build-manifest.json` `C8FF93D20B6B4AAABE1779F3F7E0A4C17FAB53CB699F1AE1A7D35E867CEACC37`, 5 arquivos), `npm run validate:menu` OK; `npm test` **247/247** (0 fail).
- **Novos arquivos/scripts:** `iniciar-steam-autopin.bat` (atalho direto do perfil Auto-pin); `instalar.ps1 -Atalhos` cria 4 atalhos (Steam/Legit, Auto-pin, Autoplay, Extensão); `iniciar-steam.ps1` e `instalar.ps1` preferem `node\node.exe` embutido (fallback Node ≥ 24 do PATH); `tools/node-portatil.mjs` baixa o ZIP oficial do Node 24.15.0, confere o SHA-256 fixado (`cc5149eabd53779ce1e7bdc5401643622d0c7e6800ade18928a767e940bb0e62`) e extrai `node/node.exe` (91.694.408 B, SHA-256 `3331E1FFE19874215472217C5E94F5A0C6D8E18C4AC7111D3937AA0AD5E9B4A5`); `tools/empacotar.mjs` inclui `node/node.exe` e `docs/MELHORIAS.md` no pacote.
- **Empacotamento:** `npm run empacotar` gerou `release/geoguessr-menu-v1.1.0.zip` determinístico (58 arquivos, ~36,4 MB, `ARQUIVOS.sha256` com 57 hashes, 0 ocorrências de `AIza...`).
- **Instalador `.exe`:** `npm run build:installer` compila `tools/installer/Instalador.cs` (csc do .NET Framework 4.x) com o payload cifrado em AES-256-CBC + HMAC-SHA256 (PBKDF2-HMAC-SHA256 100.000 iterações; cabeçalho `GGM1` + salt/IV + HMAC + ciphertext) como recurso embutido `payload.enc`. Verificações executadas:
  - `/help`: ajuda exibida, exit 0.
  - `/silent /dir <nova pasta> /no-shortcuts` com `PATH` sem Node.js: payload decifrado/autenticado, 58 arquivos extraídos, 57 hashes de `ARQUIVOS.sha256` conferidos, `instalar.ps1 -Verificar` retornou `RESULTADO: OK` com `Node.js v24.15.0 (embutido)`, `host CLI: --help ok`, `build-manifest` 5 arquivos e varredura keyless em 43 arquivos js/json/ts; exit 0.
  - Execução interativa (respostas padrão via stdin): extraiu, verificou e concluiu com exit 0, pausando no final.
  - Payload adulterado (1 byte alterado no ciphertext de uma cópia do `.exe`): `payload corrompido ou adulterado (HMAC invalido)`, exit 1, sem extração.
  - `iniciar-steam.ps1 -DryRun` no pacote instalado, com `PATH` sem `nodejs`: Node embutido v24.15.0 usado; Legit = `--port 9222 --no-onde`; Auto-pin (`-AutoPin` e `iniciar-steam-autopin.bat -DryRun`) soma `--auto-pin --auto-submit --human --human-profile auto`; `-Auto` soma fila solo + emojis (inalterado).
  - `instalar.ps1 -Atalhos -SemPausa`: 4 atalhos criados com alvos corretos (`iniciar-steam.bat`, `iniciar-steam-autopin.bat`, `iniciar-steam-auto.bat`, `extensao.bat`); atalhos de teste removidos da Área de Trabalho em seguida.
  - Limitação: `.exe` sem assinatura comercial (SmartScreen pode avisar); a instalação foi testada nesta máquina Windows 10 com `PATH` sem Node, não em uma VM limpa. Os hashes do ZIP e do `.exe` ficam nos anexos `.sha256` da release v1.1.0 no GitHub.

## 10. Release 1.2.0 — verificação (24/12/2026)

- **Versão:** 1.2.0 em `package.json`, `package-lock.json` (root + pacote), `VERSAO_CORE`, `src/host/extension/manifest.json` (`extension/dist/manifest.json`), `VERSAO_SW`/`VERSAO_BRIDGE` = `gg-ext-1.2.0`, `tools/installer/Instalador.cs` e banner do `instalar.ps1`.
- **Testes/build:** `npm test` **262/262** (0 fail, 0 skipped); `npm run build`, `npm run build:core`, `npm run build:ext` OK; paridade `dist/core/core.js` == `extension/dist/core.js` (SHA-256 `660ACC612EB279EEE00424EC32ED09386C44CD473593977DE02BCD504F175C93`, 253.302 B); guarda browser-safe em 16 arquivos (`src/core/*.ts` + `src/resolver/*.ts` exceto `cli.ts`/`cli-lib.ts`/`cache-file.ts`); varredura `AIza...` sem ocorrências.
- **Launcher `-DryRun` (PowerShell 5.1):** default Legit, `-AutoLegit -AutoLegitMode partidas -AutoLegitCada 5`, `-Team`, `-NoMove`, `-NMPZ` conferidos; `-NoMove -NMPZ` rejeitado (`use -NoMove ou -NMPZ, nao os dois`); `-AutoLegitCada 99` rejeitado (`deve estar entre 1 e 20`).
- **Ao vivo via CDP (jogo Steam aberto na home, `127.0.0.1:9222`, iframe `geoguessr.com/steam/home`):** Core 1.2.0 injetado no iframe; `controles=46`; dica do HUD em PT; painel PT/EN com abas incluindo **META**; `setConfig({cfg:{lang:"en"}})` e volta para `pt`; META EN (Japan/Brazil/Netherlands) e META PT (Japão/Brasil/Holanda); HUD EN após pano/resposta sintéticos (`ROUND 3/5`, `COUNTRY BR`, `conf 0.90`). Ao final o Core foi restaurado para PT (custom/human/play desligados).
- **Hub local ao vivo (host em `:9222`, dashboard `127.0.0.1:18765`, `--bridge-token livetok`, data/cache/log em pasta temporária):**
  - `GET /` 200 com `id="hub"` e `/api/hub`; `GET /api/hub` 405 `{"ok":false,"erro":"metodo nao permitido"}`.
  - Sem token 401 `token invalido`; ação desconhecida 400 `acao nao permitida`; corpo > 4 KB 413; 95 chamadas seguidas → 67×200 e 28×429 (rate limit).
  - Patch inválido recusado com motivo em `resultado`: `play.max_hour: 999` (`play.max_hour deve ser inteiro entre 1 e 60`), `play.legit_cada: "3"` (sem coerção), `cfg.lang: "fr"` (`cfg.lang invalido`), `preset: "hack"`.
  - Config válida aplicada (`cfg.lang=en`, `custom={on:true,mode:"gg",chance:100,cooldown_s:5}`, `human={on:true,perfil:"nomove"}`, `auto.only_move=false`); preset `legit` aplicado (auto/human/emoji desligados, play solo); preset `autoplay-solo` aplicado (pin/submit/human/emoji/play on, cooldown 10, max_hour 6); `autoplay-off` ok.
  - `pausar`/`retomar` com autoplay desligado devolveram `{ok:false,motivo:"autoplay-desligado"}`; `emoji :gg:` devolveu `{ok:false,motivo:"picker-botao-ausente"}` (sem partida ativa); `logs` ok (último evento `hub-acao`); `status` devolve config efetiva, contadores e logs.
- **Empacotamento:** `npm run empacotar` → `release/geoguessr-menu-v1.2.0.zip` determinístico (68 arquivos extraídos / 67 hashes em `ARQUIVOS.sha256`, 0 ocorrências de `AIza...`), incluindo `README.en.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE` e os 4 novos `.bat` (Legit, Team, NoMove, NMPZ). `npm run build:installer` → `release/geoguessr-menu-v1.2.0-setup.exe`. Hashes do ZIP e do `.exe` nos anexos `.sha256` da release v1.2.0; artefatos v1.0.0/v1.1.0 preservados em `release/`.
- **Não verificado ao vivo:** ciclo real de partida (Legit, Team Duels, No Move, NMPZ), envio de emoji em partida e guarda ranked/competitive — conta restrita em Multiplayer até 31/12/2026 e Quickplay/Competitive exigem assinatura; cobertos por testes unitários e `-DryRun`. Instalador continua sem assinatura comercial (SmartScreen pode avisar).

## 11. Etapa 1 (branch `dev/s-tier`) — adapters dos modos grátis + recuperação (24/12/2026)

Resumo sem dados de conta/oponentes (logs brutos ficam fora do Git, em `evidence/`).

- **Guarda de rota Quickplay:** `/steam/quickplay/*` carrega com a sidebar global ("Competitive", "World", "Quickplay") e sem botão `PLAY` por ~1 s; antes o autoplay abortava com `modo-ranked`. A guarda passou a reconhecer a rota livre (`/quickplay/duels`, `/quickplay/team-duels`, `/daily-challenges`, `/challenge/*`) e só bloqueia `ranqueado:true`/texto `RANKED` explícito ou rotas `/multiplayer/*`/Battle Royale fora do modo `competitive`.
- **Quickplay Solo:** autoplay completo com a guarda corrigida — 3 partidas concluídas, 3 vitórias, sem aborto por tela desconhecida.
- **Daily Challenge (`--autoplay-mode daily` / `-Daily`):** card Daily na home → link `/challenge/<id>` → NEXT/VIEW RESULTS entre rodadas → resumo final → parada `daily-concluido`. O launcher `iniciar-steam-daily.bat` e o `-Daily` do `iniciar-steam.ps1` foram adicionados (incluídos no `tools/empacotar.mjs`).
- **Team Duels 2v2 (`--autoplay-mode team` / `-Team`):** mapeados o lobby real (FIND TEAMMATE → REMOVE → PLAY), a partida em andamento com `REJOIN`/`TELEPORT TO TEAMMATE` por baixo do lobby (classificado como `pano`, não `rejoin`), o resumo de rodada (`Round N ...` em `/quickplay/*` como `pano`), o overlay "Waiting for teammate" com timeout → `Go back` → `REMOVE` → `FIND TEAMMATE` e o resultado com "Play again" sobre o overlay (corrigido para clicar no botão certo). Partida 2v2 completa validada ao vivo em 24/12/2026 (incluindo troca de teammate por timeout).
- **Setas do Street View (andar humanizado):** o DOM real tem `path[role="button"][aria-label^="Go "]` dentro de `svg` com `pointer-events:none` e `div.gmnoprint` com `z-index:2`; o centro do `getBoundingClientRect()` pode cair fora do path ou sobre outra seta. `montarExpressaoSetasPano()` passou a validar o ponto com `document.elementFromPoint(x,y) === path` e, quando o centro falha, calcular o ponto ao longo do path com `getPointAtLength()` + `getScreenCTM()` (frações 0,5 / 0,35 / 0,65 / 0,2 / 0,8), usando o centro do rect só como fallback se acertar o path. A distribuição do humanizer foi ajustada para o perfil `move` escolher `andar` com mais frequência (mantendo os testes de distribuição verdes).
- **Competitive (opt-in `--autoplay-mode competitive` / `play.mode = competitive`):**
  - Home: card `Competitive GET RANKED` → `/multiplayer/duels` (href `/multiplayer/duels`).
  - Lobby real: `DUELS Play 3 duels to get ranked ... PLAY ... UNRANKED`; o autoplay clica `PLAY`.
  - Duelo real: WS `DuelStarted` com `ranqueado:true`, `StandardDuels`, `solo-duel`, `move`, 15 s por rodada, até 3 rodadas; o guard permite a rota `/multiplayer/duels` com `ranqueado:true` e texto `RANKED` apenas nesse modo (Battle Royale e Quickplay/Daily continuam fora; solo/team/daily continuam bloqueando `/multiplayer/*`).
  - Resultado: `VICTORY!`/`DEFEAT!` + `PLAY NEXT DUEL` (sem `PLAY AGAIN`); o autoplay registra o resultado, espera o cooldown e clica `PLAY NEXT DUEL` — clique real em (≈879, 966) levou ao duelo seguinte da série.
  - Fim da série de 3 duelos (placement): tela `POST-GAME Welcome to the solo league! BRONZE I JOIN DIVISION` → clique em `JOIN DIVISION` → modal `You have qualified for BRONZE I ... Access granted to new features! ... CONTINUE` → clique em `CONTINUE` → página da liga (`Leaderboard` + `SUBSCRIBE TO PLAY`, seta de voltar para `/steam/home`). Classificação nova `liga` (`telaLigaCompetitive`) e parada `competitive-liga` quando a conta free não tem mais duelos. Verificado ao vivo: host iniciado na página da liga parou no primeiro tick com `tela=liga`, `motivo=competitive-liga`; o fluxo `PLAY NEXT DUEL` → duelo seguinte → fim de série também foi observado ao vivo.
- **Andar humanizado ao vivo:** o clique trusted em seta no Competitive (duelo 2 do placement) mudou o conjunto de setas de 3 para 2 e gerou pino no mini-mapa, confirmando a geometria dos pontos de clique. O `human-acao tipo:"andar"` do host (mesmo caminho `#executarAcoesHumanas`/`#escolherSetaPano` para qualquer modo) foi validado ao vivo em Team Duels (rodada 5): 2 passos (`Go West` em 983,809 e `Go East` em 937,855) com `ok:true`; o Street View reemitiu panos da vizinhança, o host registrou `pano-ignorado` com motivo `deslocamento humano (setas)` sem trocar a rodada, e o auto-pin/GUESS concluiu no pano original da rodada.
- **Limitação desta conta:** após concluir o placement de 3 duelos a conta free ficou classificada em BRONZE I e a página `/multiplayer/duels` passou a oferecer só `SUBSCRIBE TO PLAY` (sem novo `PLAY`); não foi possível repetir outro duelo Competitive ao vivo hoje. O World continua exclusivo para assinantes.

## 12. Etapa 2 (branch `dev/s-tier`) - auto-update + config remota assinada (24/12/2026)

- **Verificacao de integridade:** `src/host/node-cdp/assinatura.ts` (Ed25519 via `node:crypto` com chave publica fixada `CHAVE_PUBLICA_GG`, SHA-256 em tempo constante, envelope `gg-assinado-v1` com assinatura sobre os bytes exatos do `corpo`). Testes cobrem assinatura valida/adulterada/chave errada, hash, `sha256sum` e envelope.
- **Config remota:** `config/remoto.json` assinado (envelope `gg-assinado-v1`, versao 1, `rotas: []`, `seletores: null`) e `src/host/node-cdp/remote-config.ts`. Cadeia remota -> cache local verificado -> padrao; cache adulterado e rejeitado; aliases de rota so apontam para prefixos canonicos (allow-list) e reescrevem `rota`/`href`/botoes sem alterar o snapshot original. Host carrega no boot (`--remote-config`, `--no-remote-config`, `--remote-config-url`), usa os seletores remotos quando presentes (fallback `--selectors`/`data/selectors.json`) e aplica os aliases antes da classificacao/autoplay.
- **Auto-update:** `src/host/node-cdp/update.ts` consulta `/releases/latest` no GitHub (unico request, sem telemetria), baixa ZIP + `.sha256` + `.sig`, exige SHA-256 + Ed25519, extrai ZIP store/deflate em memoria (limites de tamanho/entradas, CRC, caminhos seguros), aplica com backup em `data/updates/backup-*` (nunca toca `node/` nem `data/`) e permite rollback. Testes unitarios cobrem update feliz, sem update, versao mais antiga, HTTP/rede, hash divergente, assinatura invalida, pacote invalido, aplicacao, rollback e segundo rollback.
- **Ferramenta de assinatura:** `tools/assinatura.mjs` (`info`, `gerar-chave`, `assinar <zip>`, `verificar <zip>`, `assinar-config <json>`). A chave privada fica fora do repositorio (default `~/.opencode/keys/ggmenu-ed25519.pem`); apenas a publica fica no codigo.
- **Dashboard/hub:** acoes `update-check`, `update-instalar`, `update-rollback` e `remote-config-refresh` na allow-list de `POST /api/hub`, com botoes e chips (`Versao`, `Update`, `Config remota`) na central de controle.
- **Testes/build:** `npm test` 288/288 (0 fail), incluindo `tests/etapa2.test.mts` (15 testes); builds/paridade/guardas conforme secao 11.
- **Nao verificado ao vivo:** fluxo de update contra um release publicado real (os artefatos da Etapa 2 ainda nao foram publicados nem a branch foi enviada ao GitHub; o download/verificacao/aplicacao foram validados com fetch e chaves de teste) e request real ao raw do GitHub para `config/remoto.json` (o conteudo do arquivo do repositorio foi verificado com a chave fixada em teste).


## 13. Etapa 3 (branch `dev/s-tier`) - humanizacao Range + sessao realista + stealth A2 (24/12/2026)

- **Core (S3):** `ConfigHuman` passou a 18 campos (defaults: `range=off`, `range_min=3500`, `range_max=4700`, `janela_inicio=0`, `janela_fim=24`, `fadiga_apos=10`, `max_derrotas=3`, `pausa_min=15`, `pausa_max=45`, `pausa_longa_min=60`, `pausa_longa_max=180`, `pausa_longa_apos=5`) e o painel a 58 controles (54 editaveis + 4 botoes; abas `[8,5,5,18,9,4,4,5]`), com tooltips PT/EN nos 58. Presets carregam os 18 campos e sliders de range fora da janela nomeada viram `human.range=custom`.
- **Range e perfis de erro:** `humanizer.ts` ganhou `RANGES_HUMANO_SCORE`, `janelaRangeHumano`, `distanciaParaPontuacao`, `normalizarScoreHumano`, `sortearPontuacaoRange` (curva cuidadoso/equilibrado/erratico), `perfilErroDoModo` (`nomove`->cuidadoso, `nmpz`->erratico, `move`->equilibrado), `sortearOffsetRangeM` e `sortearPontoHumano` com janela opcional; `main.ts` passa o range resolvido e registra `auto-pin-range` / `auto-pin-humano`.
- **Sessao realista:** `SessaoHumanizada` com `atualizarRegras` (preserva contadores), janela de horario UTC (`fim <= inicio` desliga), fadiga que aumenta pausas ate 1,5x, pausa longa a cada N partidas, parada por limite diario/derrotas seguidas; `regrasSessaoDeConfig` mapeia os campos snake_case; `criarPersonalidadeSessao` gera fatores estaveis por semente (reacao 0,88-1,12, mouse 0,90-1,12, camera 0,85-1,15, pausa 0,90-1,10) e `sortearAtrasoHumanoMs` aplica o fator de reacao (limite 0,7-1,3). Host usa as regras em 3 pontos de criacao/restauracao e atualiza no patch do hub/config; `podeContinuar` bloqueia o autoplay fora da janela/limites; pausas e resultado alimentam a sessao.
- **Host/CLI/hub:** flags `--human-range`, `--human-range-min/max`, `--human-janela-inicio/fim`, `--human-fadiga-apos`, `--human-max-derrotas`, `--human-pausa-min/max`, `--human-pausa-longa-min/max/apos`, `--human-max-daily`, `--human-offset/mouse/actions`; `validarPatchConfigHub` valida os 17 campos de `PatchHumanHub`; dashboard ganhou os campos no formulario do hub e envia todos no patch/preset/merge.
- **Stealth (A2):** `gerarIdHost()` cria root `r<16 hex>` com `crypto.getRandomValues` (fallback `Math.random`), marcador `data-gg-host` substitui `#gg-core-root` na limpeza e na sonda; com `cfg.streamer` o host e removido do DOM e HUD/dica sao limpos, reatachando ao desligar; `escolherPortaOnde` sorteia 9300-9899 para o Chrome auxiliar quando `--maps-port 0` (default do CLI), perfil temporario `gg-onde-profile-<pid>-<rand>`; `iniciar-steam.ps1` usa `-Porta 0` default (porta livre via TcpListener) e adiciona `--js-flags=--random-seed=<aleatorio>` ao abrir o jogo.
- **Testes/build:** `npm test` 293/293 (0 fail), com novos testes em `core.test.mts` (range/presets), `features.test.mts` (range, perfis de erro, personalidade, regras de sessao, ID aleatorio), `host-cdp.test.mts` (flags S3, `--maps-port 0`), `host-modulos.test.mts` (patch do hub S3); `npm run build`, `build:core`, `build:ext`, `tools/verificar-ci.mjs` e varreduras browser-safe/keyless verdes.
- **Nao verificado ao vivo nesta etapa:** validacao em sessao longa (janela/fadiga/limite diario) e comportamento em streamer real ficam para o playtest da etapa final; testes unitarios cobrem as regras e o DOM simulado.

## 14. Etapa 4 (branch `dev/s-tier`) - fallback keyless + OCR local + GeoCLIP (24/12/2026)

- **Resolver (S4):** apos a rota B esgotar os retries, o `Resolver` tenta uma vez a rota keyless alternativa (`GET /photometa/v1`, `fetchRotaC`/`montarUrlRotaC`), registra `rota: "b"|"c"` no log, grava o acerto no cache (`fonte:"keyless-rpc"`, confianca 0.9) e mantem o erro da rota B se as duas falharem; `criarFetchOffline` reproduz a rota C por `panoId` (`!2s<panoId>!4m57`). Contrato de resposta `v:1` inalterado; testes em `resolver.test.mts`, `metadata-client.test.mts` e `cli.test.mts`.
- **OCR local embutido:** `tools/build-ocr.mjs` gera `dist/ocr/` (runtime `tesseract.js` 6.0.1 + core WASM simd-lstm + `eng`/`por` traineddata; manifesto com tamanhos/SHA-256; **8.307.780 bytes**), integrado ao `npm run build`; `src/host/node-cdp/ocr.ts` (`OcrLocal`) carrega o worker sob demanda, reutiliza entre panos, aplica timeout, sanitiza texto (controles/bidi/PUA, max 2000 chars) e nunca lanca. Teste com runtime real + fixture `tests/fixtures/ocr-sample.png` (1000x320): texto `"Rua das Flores 123\nBoulangerie de Paris"`, confianca **95**, ~0,2-0,3 s; sem `dist/ocr/` o erro e `ocr-indisponivel`.
- **Pistas no Core:** `src/core/pistas.ts` (browser-safe) com 115 paises/centroides, 19 lexicos de idioma, detectores de placa/DDI/moeda/TLD/script/nome de pais, `paisMaisProximo` e sanitizacao; estado do Core ganhou `pistas` e `ia`, API `entregarPistas`/`entregarIa` valida pano ativo/atual (ignora pano obsoleto no historico), sanitiza (`sanitizarIa` limita a 5 candidatos, faixa de coordenadas/probabilidade, `ok:false` quando vazio) e o HUD mostra `OCR ...` / `IA ...%`; painel ganhou cartoes OCR e IA na aba de localizacao e chaves PT/EN.
- **GeoCLIP local (opcional):** `src/host/node-cdp/geoclip.ts` com 7 arquivos fixados por tamanho + SHA-256 (total **220.153.587 bytes** ~210 MiB: `vision_model_q4.onnx`, `location_model_quantized.onnx`, `coordinates_100K.bin`, `preprocessor_config.json`, `ort.wasm.min.mjs`, `ort-wasm-simd-threaded.mjs`, `ort-wasm-simd-threaded.wasm`), instalacao atomica em `<data-dir>/pacotes/geoclip/` via staging `.parcial` (download simulado nos testes para OK/sha errado/tamanho errado/HTTP 404/rede), remocao, pre-processamento CLIP (resize 224 + center crop + normalizacao CHW), inferencia 100% local em WASM, softmax global e top-3 com rotulo de pais.
- **Validacao real do GeoCLIP (imagem publica de teste do transformers.js, Moraine Lake):** `GeoClipLocal` com o pacote em diretorio temporario retornou `ok:true` em **34,2 s** (CPU, 1 thread, 100K coordenadas); top-1 `51.45697, -116.27402` (prob 0.0996, pais CA), top-2 `51.1759, -115.57085` (CA) - coerente com a regiao de Moraine Lake (~51.3, -116.2). Inferencia aproximada, nao e oraculo.
- **Host/CLI/hub:** flags `--ocr/--no-ocr`, `--ocr-timeout-ms`, `--ia/--no-ia`, `--ia-timeout-ms`, `--geoclip-dir`; captura do pano em recorte central (timeout CDP 2,5 s + 6 s, fallback sem recorte) e processamento assincrono fora da fila critica; logs `ocr`, `ia`, `extras-captura`, `geoclip-*` sem texto bruto nem imagem; hub ganhou acoes `ocr-on/off`, `ia-on/off`, `geoclip-install/remove` na allow-list, chips **OCR** e **IA geo**, botoes no dashboard e `extras` no `status`; worker OCR e sessoes ONNX sao liberados no encerramento.
- **Testes/build:** `npm test` **329 testes, 328 pass, 0 fail, 1 skipped** (o skipped e o teste opcional de inferencia real do GeoCLIP, executado a parte com `GG_GEOCLIP_DIR` e aprovado 8/8); `npm run build`, `npm run build:core`, `npm run build:ext` e `node tools/verificar-ci.mjs` OK; varreduras browser-safe e keyless OK.
- **Validacao ao vivo:** OCR/IA no jogo real e teste de rota C contra o backend ao vivo dependem de Steam/jogo aberto e sao registrados no fechamento do playtest (secao 15).

## 15. Etapa 5 (branch `dev/s-tier`) - 5 idiomas + onboarding A3 + Competitive opt-in + extensao para clones (24/12/2026)

- **i18n PT/EN/ES/FR/DE:** `Idioma` passou a `"pt"|"en"|"es"|"fr"|"de"`, `IDIOMAS` tem 5 entradas e `normalizarIdioma` aceita os 5 codigos; `src/core/i18n-es.ts`, `i18n-fr.ts` e `i18n-de.ts` trazem dicionarios completos tipados (`satisfies`) de textos, controles, tooltips e opcoes (`CATALOGOS_OUTROS`/`presetTextoLang`, incluindo `competitive` e chaves `onb.*`). Textos PT/EN existentes e ids nao mudaram; o seletor do cabecalho mostra os 5 idiomas; `--lang <pt|en|es|fr|de>` foi adicionado ao CLI do host (invalido/maiusculo/ausente rejeitado; `ArgsHost.lang` default `pt`, repassado a `iniciarHost`).
- **Onboarding (A3):** wizard de primeira execucao em 3 cartoes (boas-vindas/atalhos, deteccao automatica de Steam/jogo, atualizacao + helper da extensao), persistido em `gg_core_onboarding_v1`; host registra o binding `__ggOnboardingHostNotify`, injeta `globalThis.__ggOnboardingHost(acao)` no main world e entrega `entregarOnboarding({detectado, atualizacao, statusUpdate})` ao Core; `onboardingAcao("update")` dispara a checagem real (`#verificarUpdateHub`) e devolve `statusUpdate:"erro"` se o host nao confirmar; `"sem"` (sem atualizacao) so aparece quando a consulta foi confirmada (`atualizadoEm !== null`). Testes cobrem expressoes de montagem/instalacao, binding, estados e DOM/Core do wizard.
- **Preset Competitivo (opt-in):** `competitive` entrou em `PRESETS`/`PresetHub`/`validarPatchConfigHub` (auto-pin + submit + only_move, delay 400/jitter 120, humanizer default, `play {mode:"competitive", requeue:true, max_hour:3, cooldown_s:60, max_loss:3, legit:false, legit_mode:"vitorias", legit_cada:3}`, emojis/diag off); o dashboard so aplica apos `confirm()` e volta para `""` no cancelamento. O runtime de `play.mode:"competitive"` (rotas ranqueadas, Solo/Team) ja existia e segue coberto pelos testes de `features.test.mts`.
- **Extensao MV3 - clones open-source:** `manifest.json` ganhou `openguessr.com`, `worldguessr.com`, `freeguessr.com` (assets `guesswhereyouare.info`/`.com`) e `geotastic.net` em `host_permissions` e nos dois content scripts; bridge/service worker continuam keyless e origin-agnosticos. `parse.ts` ganhou `extrairPanoIdDeUrl` (query `panoid`/`pano_id`/`pano`/`panoramaid`/`panorama_id`/`panorama`, wrapper FreeGuessr `p` com `k` apenas marcando o formato e nunca lido, URLs relativas) e `extrairPanoIdsDeTexto` (hex-44, campos conhecidos, JSON com chaves minusculas, URLs e parametros; max 4/8, texto limitado a 524288 chars, guardas de falso positivo). No modo clone, `main-hook.ts` escuta DOM (`MutationObserver` + varredura), recursos de performance, fetch/XHR (URL e texto JSON da API do clone) e WebSocket generico; o modo GeoGuessr original nao mudou.
- **Launcher A3 (`iniciar-steam.ps1`):** autodeteccao de Steam via registry (`HKCU`/`HKLM`, x86/WOW6432Node) + parsing de `libraryfolders.vdf` (formatos novo e antigo) + candidatos padrao; acha o `GeoGuessr.exe` nas bibliotecas e inicia `steam.exe -silent` se necessario (aviso, espera ate 15 s). Aviso de atualizacao le o cache `data/updates/estado.json` e, opcionalmente, `releases/latest` (timeout 2 s, sem rede em `-DryRun`/`-SemUpdate`/`GG_NO_UPDATE`). Tray WinForms (`NotifyIcon` + `ContextMenuStrip`) em worker oculto (`-TrayWorker`) com Abrir painel, Abrir logs, Abrir helper da extensao, Encerrar host, clique duplo e balloon; `-SemTray`/`GG_NO_TRAY` desligam. `instalar.ps1` ganhou deteccao informativa de Steam/jogo, helper `-Extensao` que valida hashes e copia o caminho (`Set-Clipboard`), aviso de update pelo cache e `iniciar-steam-daily.bat` entre os essenciais.
- **Testes/build:** `tests/extension-adapters.test.mts` (manifesto, artefatos `extension/dist`, keyless/browser-safe/tamanho) e `tests/launchers.test.mts` (autodeteccao, tray, update, helper, sem API key) somam-se a `core.test.mts`, `i18n-meta.test.mts`, `host-cdp.test.mts` e `host-modulos.test.mts`; `npm test` **336 testes, 335 pass, 0 fail, 1 skipped** (o skipped e o teste opcional de inferencia real do GeoCLIP), `npm run build`, `npm run build:core`, `npm run build:ext`, `node tools/verificar-ci.mjs` e varreduras browser-safe/keyless OK.
- **Verificacoes de launcher (sem abrir o jogo):** `iniciar-steam.ps1 -DryRun -Auto` detectou `Steam: C:\program files (x86)\steam (rodando: sim)` e `jogo (auto: True): ...\GeoGuessr.exe (existe: True)`, sem update conhecido, tray ligado, linha do host preservada; `instalar.ps1 -Verificar -SemPausa` retornou `RESULTADO: OK` (Node embutido v24.15.0, Steam/jogo detectados, 5 arquivos da extensao, varredura keyless sem API key).
- **Validacao ao vivo (24/12/2026, app Steam, conta gratuita; resumo sanitizado, sem dados de conta/oponentes; logs brutos em `evidence/` fora do Git):**
  - **Launcher A3 (`iniciar-steam.ps1 -Porta 9222 -AutoPin -DuracaoMs 90000`):** Steam ja aberto, jogo aberto pelo launcher com CDP 9222, aviso de update via GitHub sem versao nova (1.2.0 atual), tray worker oculto (`-TrayWorker`) iniciado como filho do launcher e encerrado junto com o host; host `start`/`shutdown motivo "duration-ms" codigo 0`.
  - **Onboarding no jogo:** host injetado com id aleatorio e shadow root fechado; seletor de idioma com `pt,en,es,fr,de`; presets `legit`, `auto-pin` (ativo pelo `-AutoPin`), `autoplay-solo` e `competitive`; wizard 1/3 -> 2/3 ("Steam e jogo detectados automaticamente", vindo do binding do host) -> 3/3; o botao "Verificar atualizacao" chamou o host (`update-check ok:true atual "1.2.0" ultima "1.2.0" disponivel:false`) e o Core mostrou "Sem atualizacao pendente". **Observacao:** na primeira execucao o wizard modal cobre a tela e intercepta cliques ate ser concluido/pulado (no teste o autoplay so iniciou depois de "Pular"); depois de dispensado, `gg_core_onboarding_v1` persiste e nao reabre.
  - **Idioma `--lang es`:** host registrou `streamer-config solicitado lang:"es"` e o Core no jogo ficou em espanhol (seletor `es*`, presets "Juego normal"/"Marca + GUESS"/"Cola Quickplay"/"Clasificatorio (opt-in)" e botoes do wizard em espanhol).
  - **Quickplay solo ao vivo (5 min; `--autoplay --autoplay-mode solo --autoplay-requeue --auto-pin --auto-submit --human --human-profile move --ocr`):** 10 panos resolvidos (10/10 `keyless-rpc`), 6 auto-pins + 6 GUESS clicados, 47 cliques humanizados, 16 acoes (drag/zoom), 6 cameras humanizadas e 4 gestos de mapa; OCR local 10/10 `ok` (confianca 31-60, 250-2782 ms, todos entregues); 2 partidas concluidas com **2 vitorias**, pausas humanizadas de 26,3 s e 20,1 s, `play-again` clicado e 3a partida iniciada antes do `duration-ms`. Dashboard/hub em `127.0.0.1:9345`: HTML servido (~51,5 KB) e `POST /api/hub {"acao":"status"}` retornou `online:true`, `fase:"em-partida"`, `autoplay.partidas:1/vitorias:1`, `extras.ocr.ativo:true`, `config.play.mode:"solo"`.
  - **GeoCLIP `--ia` + `--lang es` ao vivo (2m50s):** 4 inferencias locais `ok` (~33,7-34,2 s cada; top-1 BR 0,132, TR 0,159, US 0,007, HK 0,002; 3 entregues e a 4a com `entregue:false motivo "CDP fechado"` no shutdown). **Limitacao observada:** a inferencia roda single-thread no processo do host e bloqueia o event loop por ~34 s; com `--ia` junto de autoplay/OCR, o OCR estourou timeout nas 4 rodadas (`ocr-timeout`, ~34 s), o auto-pin da 1a rodada saiu ~77 s depois e a partida terminou em derrota; o `duration-ms` atrasou ~30 s. IA e opcional e desligada por padrao; usar sem autoplay concorrente ate existir worker thread.
  - **Sessao extra "brabo" (24/12/2026, 12 min, perfil `-Auto` do launcher: `iniciar-steam.ps1 -Porta 9222 -Auto -DuracaoMs 720000` + `--ocr --dashboard-port 9345 --autoplay-max-hour 12 --human-pausa-min 8 --human-pausa-max 20`):** 5 partidas concluidas com **5 vitorias, 0 derrotas** (6a partida iniciada as 23:05:37 e cortada no meio pelo `duration-ms` as 23:06:05); 12 rodadas telemetrizadas (11 completas + 1 em andamento): 12 auto-pins + 12 GUESS, 57 cliques humanizados, 43 acoes humanas (`scan360` 21, `zoom` 11, `drag` 7, `pan` 2, `andar` 2), 12 cameras humanizadas, 9 gestos de mapa e 5 panos ignorados por `deslocamento humano (setas)` sem trocar de rodada; 11 rodadas completas com 4943-4993 pts (media 4975,7; distancias 2,6-21,1 km) e a 12a com 4890 pts; paises BR, GB, ID (2), KR, IN, CA, SI, AU, PL, IT, TH; resolver 31/32 `ok` `keyless-rpc` (1 `UPSTREAM` no primeiro pano, descartado como desatualizado na transicao de matchmaking; todas as rodadas resolveram); OCR 29/29 `ok` (confianca 30-61, 133-6726 ms) + 1 `ocr-timeout` em pano extra fora de rodada ja depois do shutdown; pausas humanizadas de 17,1/16,3/17,6/17,9 s e **pausa longa de 161,7 s apos a 5a partida** (gatilho `human-pausa-longa-apos 5`), seguida de `play-again` e inicio da 6a; hub `POST /api/hub {"acao":"status"}` respondeu `online:true`, `fase:"cooldown"`, `partidas:1/vitorias:1`, `extras.ocr.ativo:true`; `emoji-config` ativo em `espelhar`, mas 0 reacoes porque os oponentes nao mandaram emote (`oponenteEmotes:0`); host `shutdown motivo "duration-ms" codigo 0 panos:32 entregues:32 ondes:0 autoPins:12`, launcher e tray encerrados, sem erros fora dos `Network.enable` de timeout; `pano-desatualizado`/`pano-ignorado` tratados como esperado.
  - **Nao validado ao vivo / bloqueios:** Competitive ranqueado segue bloqueado por assinatura (conta free BRONZE I; `/multiplayer/duels` mostra `SUBSCRIBE TO PLAY`) - coberto por testes unitarios; clones OpenGuessr/WorldGuessr/FreeGuessr/Geotastic sem validacao ao vivo (sem conta/acesso); tray validado por processo/execucao e encerramento (icone/menu nao clicados manualmente); helper da extensao (`extensao.bat`/`instalar.ps1 -Extensao`) nao foi executado ao vivo (abre navegador/pasta) - coberto por teste estatico e `instalar.ps1 -Verificar`.

## 16. Release 1.3.0 - verificacao (24/12/2026)

- **Versao:** 1.3.0 em `package.json`, `package-lock.json` (root + pacote), `VERSAO_CORE`, `VERSOES_APP` (`exe: "1.3.0.0"`, `pacote: "1.3.0"`), `src/host/extension/manifest.json` (`extension/dist/manifest.json`), `VERSAO_SW`/`VERSAO_BRIDGE` = `gg-ext-1.3.0`, `tools/installer/Instalador.cs` e banner do `instalar.ps1`.
- **Testes/build:** `npm test` **336 testes, 335 pass, 0 fail, 1 skipped** (teste opcional de inferencia real do GeoCLIP); `npm run build`, `npm run build:core`, `npm run build:ext` OK; `node tools/verificar-ci.mjs` OK (paridade `core.js`, versao 1.3.0 coerente em package/lock/manifest/core/extensao/instalador); varredura browser-safe/keyless OK; `instalar.ps1 -Verificar -SemPausa` OK. O teste da extensao passou a derivar a versao `gg-ext-<versao>` de `package.json` (em vez de fixar 1.2.0).
- **Pacote:** `npm run empacotar` gerou `release/geoguessr-menu-v1.3.0.zip` deterministicamente (85 arquivos, `ARQUIVOS.sha256` com 84 hashes, varredura keyless sem `AIza...`); `npm run build:installer` gerou `release/geoguessr-menu-v1.3.0-setup.exe`; `tools/assinatura.mjs assinar` gerou `geoguessr-menu-v1.3.0.zip.sig` + `.zip.sha256`, conferidos com `tools/assinatura.mjs verificar` (Ed25519 + SHA-256 contra a chave publica fixada). Hashes do ZIP e do `.exe` nos anexos `.sha256` da release v1.3.0; hashes dos artefatos internos em `README.md` (secao Versao e integridade) e em `ARQUIVOS.sha256` dentro do ZIP. Artefatos v1.2.0/v1.1.0/v1.0.0 preservados.
- **Conteudo:** Etapas 1-5 (modos gratuitos + recuperacao A1, auto-update assinado + config remota, humanizacao Range + sessao realista + stealth A2, fallback keyless + OCR local + GeoCLIP opcional, 5 idiomas + onboarding + Competitive opt-in + tray + adapters de clones), com validacao ao vivo registrada nas secoes 11-15. **Ressalvas:** Competitive ranqueado sem validacao ao vivo (assinatura), clones sem validacao ao vivo, instalador sem assinatura comercial, `--ia` single-thread no host.

## 17. Release 1.3.1 - correcao de CI (LF) e reempacote (24/12/2026)

- **Motivo:** o CI da tag v1.3.0 no runner Windows falhou porque o checkout converteu CRLF/LF em arquivos versionados, quebrando o teste de bytes de `extension/dist/build-manifest.json` (2042 vs 2108) e a paridade byte a byte do `core.js`. A tag v1.3.0 e seus artefatos ficaram intocados; a correcao entrou na main em `ci: fixa checkout LF dos artefatos com hash no CI` (`.gitattributes` com `eol=lf` em `extension/dist/*.js|json`, `dist/**/*.js|json`, `src/host/extension/*.ts` e `manifest.json`), com CI verde, e o pacote foi reempacotado como 1.3.1 sem mudancas funcionais.
- **Versao:** 1.3.1 em `package.json`, `package-lock.json` (root + pacote), `VERSAO_CORE`, `VERSOES_APP` (`exe: "1.3.1.0"`, `pacote: "1.3.1"`), `src/host/extension/manifest.json` (`extension/dist/manifest.json`), `VERSAO_SW`/`VERSAO_BRIDGE` = `gg-ext-1.3.1`, `tools/installer/Instalador.cs` e banner do `instalar.ps1`.
- **Testes/build:** `npm test` **336 testes, 335 pass, 0 fail, 1 skipped** (teste opcional de inferencia real do GeoCLIP); `npm run build`, `npm run build:core`, `npm run build:ext` OK; `node tools/verificar-ci.mjs` OK (paridade `core.js`, versao 1.3.1 coerente em package/lock/manifest/core/extensao/instalador); varredura browser-safe/keyless OK; `instalar.ps1 -Verificar -SemPausa` OK no repo e no staging (`RESULTADO: OK - ambiente pronto`; varredura keyless em 56 arquivos sem `AIza...`); `iniciar-steam.ps1 -DryRun -SemUpdate` no staging OK.
- **Pacote:** `npm run empacotar` gerou `release/geoguessr-menu-v1.3.1.zip` (85 arquivos, `ARQUIVOS.sha256` com 84 hashes conferidos, varredura keyless 0 hits); `npm run build:installer` gerou `release/geoguessr-menu-v1.3.1-setup.exe`; `tools/assinatura.mjs assinar` gerou `geoguessr-menu-v1.3.1.zip.sig` + `.zip.sha256`, conferidos com `tools/assinatura.mjs verificar` (okHash/okSig true). Artefatos v1.3.0 e anteriores preservados.
- **Build 1.3.1 (SHA-256):** `dist/core/core.js` = `extension/dist/core.js` `29484378A9409EF625409ACA076985C41CF1CFE985083EED9166C3C622CEE400` (417.944 B); `extension/dist/build-manifest.json` `50DDEE64CDCB4D93D4139A9E38610CC4946DCD722ACB28E3B6BB39332B0255AC` (689 B); `extension/dist/manifest.json` `455E2B7A4D5D8E807083B1B13C66CADD18AB513D7A55FC7C290A1D40935366A9` (2.042 B); `extension/dist/sw.js` `B98E95F97D2BE7CEE246D45C11E54B13942A6EDE81CB6058373111096E0B0A3E` (26.685 B); `extension/dist/bridge.js` `6A7598A7203A8C2F8ABAF019862A8922455BB4FD607AD6D28FF47131CFF4E469` (15.220 B). `dist/core/autoplay.js`, `dist/core/tela.js`, `extension/dist/main-hook.js` e `dist/host/node-cdp/*` (host/dom/cli/dashboard) inalterados em relacao a 1.3.0.
- **CI:** o workflow `CI` do GitHub Actions (Node 24) repete na main os mesmos gates (Unit tests, Build host + resolver, Build core bundle, Build MV3 extension, Verify bundle parity and version coherence, Guard browser-safe, Guard keyless). O `.gitattributes` mantem o checkout LF mesmo em runners Windows.

## 18. S-tier - Fases 0 e 1: hooks de main world e cobertura completa (24-25/12/2026)

- **Escopo entregue:** modulo compartilhado `src/host/hooks/` (host CDP + extensao MV3), bundle `dist/host/hooks/hooks.js` keyless/browser-safe, boot script no `document_start` para todas as frames do jogo, auto-attach de iframes/workers com `waitForDebuggerOnStart` e timeout de seguranca, binding `__ggHooksHostNotify`. WebSocket (recebido/enviado) e respostas fetch/XHR de rotas do jogo geram eventos `ws`/`api`/`pano`; host entrega pano, metadados e GameState ao Core (`entregarGameState`) com dedupe por hash (janela de 1,5 s) contra `Network.webSocketFrameReceived/Sent`, mantendo o CDP como fallback. Bridge da extensao encaminha `ws`/`api` ao `entregarGameState` do Core. Flags novas: `--hooks/--no-hooks`, `--fetch-intercept/--no-fetch-intercept`, `--maps-hook/--no-maps-hook`, `--ws-send/--no-ws-send`.
- **Testes unitarios e de bundle:** `npm test` -> **357 testes, 356 pass, 0 fail, 1 skipped** (skip opcional do GeoCLIP sem pacote instalado). Cobertura nova: `tests/hooks.test.mts` (validacao de eventos, allowlist de worker `blob:`, bundle real em sandbox com WebSocket/fetch/XHR/filas/idempotencia), `tests/hooks-host.test.mts` (CDP falso: boot/binding antes do fallback, entrega via binding, `--no-hooks`, frame WS via hook + dedupe com Network CDP, fallback CDP sem hooks, evento `api` de fixture, worker waitingForDebugger com binding -> evaluate -> liberar e filtro de host terceiro), `tests/extension-adapters.test.mts` (bridge real chama `entregarGameState` para ws/api e ignora enviado/lixo/tamanho excessivo). Fixtures sanitizadas: `tests/fixtures/ws-duel-new-round.json` e `tests/fixtures/api-game-state.json`.
- **Build/gates:** `npm run build`, `npm run build:core`, `npm run build:ext`, `node tools/verificar-ci.mjs` (paridade `core.js` + versao 1.3.1 coerente) e varredura browser-safe/keyless OK. `extension/dist/bridge.js` 15.877 B; `dist/host/hooks/hooks.js` 33.356 B. Nenhuma alteracao no `core.js` nesta fase.
- **Live:** nao executado nesta fase (jogo fechado); validacao ao vivo do host/CDP fica para o fechamento do S-tier.

## 19. S-tier - Fase 2: interceptacao `Fetch.enable` e metadados preferidos (25/12/2026)

- **Escopo entregue:** modulo puro `src/host/node-cdp/fetch-intercept.ts` (allowlist explicita de hosts/rotas do jogo, clones e metadados do Maps; padroes `Fetch.enable` por estagio `Response`/`Request`, nunca `*`; bloqueio configuravel de telemetria/scripts/URLs custom; reescrita de URL research-only atras de `--fetch-rewrite` + `--fetch-rewrite-rule`; parsing de metadados de respostas RPC anti-XSSI e JSON do jogo; montagem de `RespostaOk` com confianca 0.97). Host CDP liga `Fetch.enable` por sessao elegivel (pagina, iframe, worker e `blob:` do jogo; `--no-fetch-intercept` desliga), trata `Fetch.requestPaused` nos dois estagios com finalizacao unica e fail-safe (timeout configuravel `--fetch-timeout-ms` 200..30000 ms, default 2500; fallback `Fetch.continueRequest` quando `continueResponse`/`getResponseBody`/`failRequest` falham; pausas de erro de rede nao leem corpo; `fetch-pausa-timeout`/`fetch-pausa-erro` no log). Metadados interceptados (canal CDP ou hooks fetch/XHR, com dedupe por hash) guardam lat/lng/pais/rodada por panoId e tem prioridade sobre o Resolver; erro do Resolver e promovido para `ok` e reentregue (`pano-enriquecido`), e `pais` ausente e preenchido sem rearmar AUTO-PIN. Novas flags: `--fetch-block-telemetry/--no-fetch-block-telemetry`, `--fetch-block-scripts/--no-fetch-block-scripts`, `--fetch-block-url <url>` (repetivel), `--fetch-rewrite/--no-fetch-rewrite`, `--fetch-rewrite-rule <origem=destino>` (repetivel, allowlist validada no parse), `--fetch-timeout-ms <n>`.
- **Testes unitarios e de host:** `npm test` -> **372 testes, 371 pass, 0 fail, 1 skipped** (skip opcional do GeoCLIP sem pacote instalado). Cobertura nova: `tests/fetch-intercept.test.mts` (config/defaults/timeout, allowlist positiva e negativa, padroes explicitos sem curinga solto, bloqueio de telemetria/scripts/URL custom sem bloquear jogo/Maps, bloqueio custom standalone, reescrita so com flag e regra exata na allowlist, extracao de panoId da requisicao, metadados de fixture Rota B com XSSI e JSON do jogo, `respostaOkDeMetadata`, sanitizacao de URL, flags/erros/ajuda do CLI). `tests/hooks-host.test.mts` (CDP falso): `Fetch.enable` com padroes explicitos e metadata da rota B preferida ao Resolver (0 chamadas ao Resolver, entrega `-23.55/-46.63/BR`), `Fetch.requestPaused` sempre continuado em timeout/erro com finalizacao unica e fallback, bloqueio/falha de bloqueio/reescrita/continuacao normal no estagio Request, cobertura de pagina/iframe/worker do jogo com filtro de terceiro/`file:` e `--no-fetch-intercept`, metadata tardia promovendo erro do Resolver e reentregando ao Core. Fixtures sanitizadas: `tests/fixtures/fetch-rota-b.json`, `tests/fixtures/fetch-api-metadata.json`.
- **Build/gates:** `npm run build`, `npm run build:core`, `npm run build:ext`, `node tools/verificar-ci.mjs`, varredura browser-safe/keyless e `scans.mjs` OK. Bundles de hooks/extensao e `core.js` sem mudanca funcional nesta fase.
- **Live:** nao executado nesta fase (jogo fechado); smoke ao vivo do `Fetch.enable`/metadados fica para o fechamento do S-tier.

## 20. S-tier - Fase 3: instrumentacao `google.maps` e modo direto (25/12/2026)

- **Escopo entregue:** hook browser-safe `src/host/hooks/maps.ts` (bundle `dist/host/hooks/hooks.js`, 75.372 B) instalado pelo nucleo antes dos clones: envolve `google.maps.Map`, `StreetViewPanorama` e `importLibrary` no boot (suporta `google` tardio com poll limitado), registro de ate 8 instancias, projecao latLng<->pixel (`projetar`/`geoDePixel` com container/div/point e fallback Mercator), leitura/restauracao de mapa (`estadoMapa`/`setCenter`/`setZoom`/`zoomMapa`/`arrastarMapa`/`restaurarMapa`), panorama (`pov`/`girar`/`zoomPanorama`/`links`/`irParaLink`/`setasPano` com links normalizados e rotulo `Go (maps)`), `rect`/`instancias` e parada `__ggMapsParar`. Eventos `mapa` (panorama pano/links/pov/posicao; map centro/zoom) sao validados no host (`interpretarEventoMapa`, limites/heading normalizado/links max 16) e na bridge da extensao (apenas `panorama`/`pano` entra no dedupe/Resolver). Host guarda ultimo panorama/mapa, entrega pano do hook `mapa` pelo mesmo `#agendarPano` (dedupe com `pano`/`ws`/`api`/CDP) e loga `hooks-mapa` limitado a 500 ms (forcado em `instalado` e troca de pano, campo `eventoMapa`). Modo direto opt-in `--maps-direct` (default desligado): preparo AUTO usa `__GG_MAPS__` para projetar/geoDePixel (`pixel`/`cursor`/`fonte: "maps"`), escolher setas, girar panoramas (`girar`), zoom (`zoomPanorama`) e arrastar camera/mini-mapa (`arrastarMapa`), com fallback silencioso para DOM/calibracao quando a API falta ou responde invalido; `maps-direto` so loga na transicao `ativo`/`fallback` e `auto-mapa-pronto` informa `fonte` (`maps`/`dom`). Flag nova: `--maps-direct/--no-maps-direct` (`parseArgsHost` + `USO_HOST`).
- **Testes unitarios, sandbox e de host:** `npm test` -> **380 testes, 379 pass, 0 fail, 1 skipped** (skip opcional do GeoCLIP sem pacote instalado). Cobertura nova: `tests/hooks.test.mts` (`recursos.maps`, `interpretarEventoHook` mapa valido/invalido, fixture `maps-state.json`, bundle real em sandbox com `google.maps` falso: construtores/`instanceof`, limite de registro, `projetar`/`geoDePixel`/clamp/fallback Mercator, `setCenter`/`setZoom`/`zoomMapa`/`arrastarMapa`/`restaurarMapa`, `pov`/`girar`/`zoomPanorama`/`links`/`irParaLink`/`setasPano`, `pano_changed`, `google` tardio, `importLibrary`, `--no-maps-hook`, flags `--maps-direct/--no-maps-direct` e ajuda). `tests/extension-adapters.test.mts` (bridge real: `mapa` panorama pano entrega pano com origem `maps` e deduplica; ignora pov/map/curto/ausente/null e pede resolver). `tests/hooks-host.test.mts` (CDP falso): eventos `mapa` do fixture entregam pano ao Core, dedupe entre `mapa`/`pano`/`ws`, log `hooks-mapa` com janela de 500 ms e forca em troca de pano; `--maps-direct` projeta via `__GG_MAPS__` no preparo AUTO (pixel arredondado, cursor, `mouseMoved` pre-posicionado, `auto-mapa-pronto` `fonte: "maps"`, `maps-direto` unico), fallback silencioso sem API e com projecao invalida (sem spam de log), default desligado sem avaliar `__GG_MAPS__`. Fixture sanitizada: `tests/fixtures/maps-state.json`.
- **Build/gates:** `npm run build`, `npm run build:core`, `npm run build:ext`, `node tools/verificar-ci.mjs`, varredura browser-safe/keyless e `scans.mjs` OK. `extension/dist/main-hook.js` 74.885 B (`DE166479...`), `extension/dist/bridge.js` 16.183 B (`F8B831EB...`). `core.js` inalterado nesta fase.
- **Live:** nao executado nesta fase (jogo fechado); smoke ao vivo do hook `google.maps`/`--maps-direct` fica para o fechamento do S-tier.

## 21. S-tier - Fase 4: ws-send sintetico, eventos HUD e injecao profunda opcional (25/12/2026)

- **Escopo entregue (Fase 4):** envio sintetico de `ChatMessage`/`Emote` pelo WebSocket do jogo no hook compartilhado (`src/host/hooks/nucleo.ts`, browser-safe), com allowlist derivada dos frames observados: normalizacao de emote `:nome:` (1..24 chars `[a-z0-9_+-]`, trim/lowercase), validacao de `sourceId`/`roomId` (`[A-Za-z0-9_-]{4,64}`), topico `chat:<contexto>:EmotesOnly:<sala>` (`/^chat:[A-Za-z0-9:_-]{1,100}$/`, <= 120), frame outer `{code:"ChatMessage", topic, payload, accessToken:null, client:"Unknown", timestamp}` <= 16 KiB, ISO deterministico via `agoraMs`, e recusas com motivo (`enviado`, `ws-send-desligado`, `sem-conexao`, `conexao-fechada`, `invalido`, `falha-envio`; host/extensao acrescentam `sem-hook`, `sem-sala`/`sem-topico`, `sem-self`, `emote-invalido`, `timeout`). Host (`src/host/node-cdp/host.ts` + `parse.ts`) expoe acao `ws-send` no hub e na ponte local, descobre o `sourceId` proprio (`--player-id`, sourceIds observados ou `montarExpressaoDescobrirSelfId`), aplica a allowlist na ordem documentada e publica feedback transitorio no HUD via `entregarEventoHud` (texto sanitizado, <= 120 chars, tom `ok`/`erro`/`info`, oculto apos `DICA_MS`, sem consumir sequencia no modo streamer). Extensao MV3: `main-hook.js` replica envio/allowlist e `bridge.js` encaminha `ws-send` com timeout e os mesmos motivos. Flag `--ws-send/--no-ws-send` (default ligado).
- **Escopo entregue (injecao profunda opcional):** `cfg.injecao` (default `true`) no Core (`src/core/nucleo.ts`, `main.ts`, `ui.ts`, catalogos PT/EN/ES/FR/DE) com rotulo "Injecao profunda" na aba CFG e preservacao em presets; sincronizacao Core->host pelo binding `__ggInjecaoHostNotify`/`globalThis.__ggInjecaoHost` so quando o booleano muda (`setConfig`, `aplicarPreset`, `resetarConfig`). Host (`--injecao/--no-injecao`, `injecao` em `OpcoesHost`/config, `#injecaoAtiva`): com `injecao:false` carrega o bundle mas nao instala hooks/Fetch/boot scripts/worker hooks nem `ws-send`, loga `hooks-config` `{ativo:false, motivo:"injecao-desligada"}` e `start` com `injecao:false`/`hooks:false`; Core, auto-pin, onboarding, resolvedor keyless e fallback DOM seguem ativos. Em runtime: desligar finaliza pausas pendentes, envia `Fetch.disable` por sessao, remove boot scripts por identifier (`Page.removeScriptToEvaluateOnNewDocument`) e limpa estado; religar reaplica `Fetch.enable` e boot scripts nas sessoes ativas do jogo. Hub ganhou checkbox `injecao` com validacao booleana estrita; `status` do host/ponte e `acaoHub` refletem `injecao`; iniciador ganhou `-SemInjecao` (repassa `--no-injecao`). Correcoes incluidas: guarda `semDocumento(win)` antes de ler `win.location` no hook de nucleo e `Fetch.enable` restrito a sessoes de pagina/iframe do jogo (inclusive `targetInfoChanged`).
- **Testes unitarios, sandbox e de host:** `npm test` -> **395 testes, 394 pass, 0 fail, 1 skipped** (skip opcional do GeoCLIP sem pacote instalado). Cobertura nova: `tests/core.test.mts` (contagem 59/55/4, defaults, `cfg.injecao` booleano estrito, preservacao por preset/clone, bundle avisando o host so na mudanca via `setConfig`), `tests/hooks.test.mts` (normalizacao/allowlist/frame/limites/recusas do envio sintetico no bundle real em sandbox), `tests/hooks-host.test.mts` (CDP falso: `ws-send` pelo hub/ponte com allowlist observada, log sanitizado e evento HUD; `injecao:false` no boot sem boot script/Fetch/binding de hooks mas com Core/auto-pin/onboarding/binding de injecao; ligar em runtime reinstala Fetch e boot script e volta a processar eventos; desligar remove boot script por identifier e envia `Fetch.disable`; valores repetidos nao geram log), `tests/host-cdp.test.mts` (expressao `montarExpressaoInstalarInjecao`, binding sanitizado, payload `{ativo,ts}`, cfg com `injecao`), `tests/host-modulos.test.mts` (validacao/markup do hub, `montarExpressaoAplicarConfigAuto` com `injecao`, flags `--injecao/--no-injecao` e ajuda), `tests/extension-adapters.test.mts` (bridge real com `ws-send`, timeout e allowlist; `mapa`/HUD) e `tests/launchers.test.mts` (`-SemInjecao` e `--no-injecao`).
- **Build/gates:** `npm run build`, `npm run build:core`, `npm run build:ext` OK; `node tools/verificar-ci.mjs` OK (paridade `core.js`, `756C3F2C5FFA1661A4ABAC650A2B74ED2CDD2DD9987F0296AF1EF3924E31734A`, 423.296 B); varredura browser-safe/keyless e `scans.mjs` OK; `git diff --check` limpo (o `iniciar-steam.ps1` mantem CRLF nativo do repo, conferido com `core.whitespace=cr-at-eol`). `dist/host/hooks/hooks.js` 80.471 B (`FFE2F6B6...`); `extension/dist/main-hook.js` 82.401 B (`1B1EFF34...`); `extension/dist/bridge.js` 19.098 B (`6283836E...`); `extension/dist/build-manifest.json` 689 B (`C226B947...`).
- **Live (sessao autenticada Quickplay solo, 25/12/2026):** injecao ativa durante ~150 s em partida solo autenticada, 3 rodadas jogadas (panos resolvidos de forma keyless em MX/US/JP, auto-pin/guess), 0 crashes e 0 relatorios Crashpad; falha de documento sem `location` nao reapareceu. Registros ficam em diretorio `evidence/` ignorado pelo Git (sem IDs de conta/Steam nos resumos). **Nao validado ao vivo:** envio sintetico `ws-send` (nao houve frame de `ChatMessage`/`Emote` proprio observado), toggle de injecao em runtime pelo painel/hub (coberto por testes e CDP falso), `--maps-direct` e extensao em clones.

## 22. S-tier - Fase 5: paridade da extensao nos clones, screencast CDP opcional e spike debugger/DNR (25/12/2026)

- **Escopo entregue (paridade da extensao):** o main hook continua usando o modulo compartilhado `src/host/hooks/nucleo.ts` (WebSocket, fetch/XHR, `google.maps`, `ws-send` e adaptadores de clones) e o bundle real `extension/dist/main-hook.js` + `extension/dist/bridge.js` passou a ser exercitado em sandbox VM contra os 6 hosts de clone: `openguessr.com`, `www.worldguessr.com`, `freeguessr.com`, `guesswhereyouare.com`, `guesswhereyouare.info` e `geotastic.net`. Para cada host o teste cobre: `pronto` com `recursos.clones: true`; replay de panos de URL, DOM inicial (`querySelectorAll`), recurso (`performance.getEntriesByType`) e mutacao DOM via `MutationObserver` (com dedupe); pano recebido por WebSocket e envio sintetico `ws-send` com ack (`enviado`, `enviados: 1`, `conexoes: 1`, `bytes`), frame entregue a WS aberta e HUD `ok`; fetch de API do clone entregando pano + `api` ao Core via `__GG_CORE__.entregarGameState`; `__GG_EXT_ENVIAR_WS__`/bridge sem proxy; URL de origem preservada em todos os panos entregues. O teste tambem confirma que `bridge.js` continua origin-agnostico (sem string `geoguessr.com`).
- **Escopo entregue (screencast opcional):** `src/host/node-cdp/png.ts` ganhou `codificarPng` (RGBA 8-bit sem perdas, filtro 0, CRC32 proprio), `recortarImagem` e `recortarPngCentro` (recorte central 84% x 76% com fallback para o PNG original em imagem pequena/invalida). Novo `src/host/node-cdp/screencast.ts`: `ConfigScreencast`/`SCREENCAST_PADRAO` (PNG, qualidade 70, 1280x720, `everyNthFrame` 10, `maxIdadeMs` 1000, recorte ligado), `SCREENCAST_LIMITES` (qualidade 1-100, largura 320-1920, altura 240-1080, everyNth 1-60, idade 150-5000 ms), `normalizarConfigScreencast` (clamp/inteiro/fallback), `ScreencastLocal` (envia `Page.startScreencast` com parametros normalizados por sessao, idempotente na mesma sessao e para a anterior ao trocar; `aoFrame` ignora sessao inativa antes do ack, responde `Page.screencastFrameAck` com `sessionId` numerico truncado, valida assinatura PNG e limites de 12 MB base64/8 MB frame, mantem apenas o ultimo frame em memoria com recorte memoizado e `quadroFresco(agora)` que expira por idade ou formato JPEG; `parar`/`aoDessanexar`/`limpar`/`resumo` com sessao truncada em 8 chars e erros contabilizados sem lancar). Host (`host.ts`): `--screencast` cria `ScreencastLocal`, inicia no boot na sessao da pagina do jogo (`#garantirScreencast`, log `screencast-inicio`), trata `Page.screencastFrame` antes do guard de sessao, limpa em `Target.detachedFromTarget` e envia `Page.stopScreencast` em `#finalizar`, reconexao e `#encerrarCom` (log `screencast-fim`); `#capturarPngPano` usa o frame fresco da mesma sessao (`origem:"screencast"` com `idadeMs`) e cai para `Page.getLayoutMetrics` + clip central + `Page.captureScreenshot` (`origem:"screenshot"`); `extras-captura` loga `origem`/`bytes`/`capturaMs`/`idadeMs`; status do hub/ponte expoe `extras.screencast`; `start` loga `screencast` e `screencastConfig`. CLI: `--screencast/--no-screencast` (default desligado, independente de `--injecao`) e `--screencast-every-nth`, `--screencast-quality`, `--screencast-max-width`, `--screencast-max-height`, `--screencast-max-idade-ms` com validacao de faixa e ajuda.
- **Escopo entregue (spike debugger/DNR):** `docs/SPIKE-EXTENSAO.md` registra a avaliacao estatica de `chrome.debugger` (CDP por aba, `Fetch.enable`/screencast, custo de permissao/aviso, conflito com DevTools, reanexacao em MV3), `declarativeNetRequest` (bloqueio/headers sem leitura de corpo, nao substitui `ws-send` nem metadados) e `webRequestBlocking` (inviavel em MV3 fora de politica corporativa). Recomendacao no-go para permissoes extras nesta fase; `src/host/extension/manifest.json` permanece com `permissions: ["storage"]` e o teste de manifesto continua assertando exatamente esse valor, 2 content scripts, `host_permissions` iguais entre os scripts e artefatos em `extension/dist/build-manifest.json`.
- **Testes unitarios, sandbox e de host:** `npm test` -> **402 testes, 401 pass, 0 fail, 1 skipped** (skip opcional do GeoCLIP sem pacote instalado). Cobertura nova: `tests/screencast.test.mts` (normalizacao/defaults/limites; roundtrip PNG + recorte central + fallback/erros de dimensao; `ScreencastLocal` start/idempotencia/troca de sessao/ack so da sessao ativa/frame recente e expirado/cache de recorte/jpeg/assinatura invalida/base64 e tamanho/erros de start e ack sem lancar/detach/limpar/resumo; `parseArgsHost` default, flags combinadas, rejeicao de faixas/valores invalidos/`--screencast-formato` e presenca na ajuda; integracao do host com CDP falso: `Page.startScreencast` no boot em S1 com config normalizada, log `screencast-inicio`, primeira captura OCR sem frame cai em `Page.captureScreenshot` com clip central, `Page.screencastFrame` com `sessionId: 42` responde `Page.screencastFrameAck` e o pano seguinte usa `origem:"screencast"`, OCR recebe o PNG recortado 84x76 sem novo screenshot, `AbortController` dispara `Page.stopScreencast` e `screencast-fim` motivo `sinal`); `tests/extension-adapters.test.mts` (teste de paridade dos 6 clones descrito acima). `tests/hooks.test.mts`, `tests/hooks-host.test.mts` e os demais suites seguem verdes sem alteracao.
- **Build/gates:** `npm run build` (hooks 80.471 B `FFE2F6B6...`; OCR 8.307.780 B), `npm run build:core`, `npm run build:ext` OK; `node tools/verificar-ci.mjs` OK (paridade `core.js`, `756C3F2C5FFA1661A4ABAC650A2B74ED2CDD2DD9987F0296AF1EF3924E31734A`, 423.296 B; versao 1.3.1 coerente). `dist/host/node-cdp/screencast.js` e os demais modulos do host foram recompilados por `tsc`; `extension/dist/main-hook.js` 82.401 B (`1B1EFF34...`), `bridge.js` 19.098 B (`6283836E...`) e `core.js` inalterados nesta fase. Varredura browser-safe/keyless e `scans.mjs` OK; `git diff --check` limpo com `core.whitespace=cr-at-eol`.
- **Live:** nao executado nesta fase (sem sessao de jogo aberta). Ficam **nao verificados ao vivo**: screencast (`--screencast*`) em pagina real do app Steam, uso do frame fresco pelo OCR/IA real (coberto por CDP falso e OCR falso) e execucao dos hooks da extensao nos clones em navegador real (coberto pelos bundles reais em sandbox VM); `chrome.debugger`/DNR nao foram executados (spike estatico).

## 23. S-tier - Fase 6: card do pais no HUD, tier list completa (117) e quiz offline (25/12/2026)

- **Escopo entregue (tier list):** `src/core/tierlist.ts` passa de 42 para **117 paises**, com ids em minusculas alinhados a `paisesPista()`/`PAISES_BASE` de `src/core/pistas.ts` (117 ids, 0 ausentes), schema completo bilingue PT/EN (`nome`, `continente`, `placas`, `paisagem`, `bollards`, `linhas`, `dica`), `tier` (S 11, A 36, B 59, C 11) e `direcao`; as 42 entradas originais e seus textos PT/EN foram preservados. `paisMetaPorId(id)` normaliza caixa/trim e devolve `null` para vazio/desconhecido; `buscarPaisesMeta` e `textoMeta` seguem inalterados. Sem dicas duplicadas e sem campos vazios/curtos na checagem local.
- **Escopo entregue (card do pais):** novo elemento `[data-pais-card]` no HUD (`src/core/ui.ts`), renderizado por `renderizarCardPais` a partir de `estado.resposta.pais` + `paisMetaPorId`: nome no idioma ativo, tier (`data-tier`), continente, placas, direcao, paisagem, bollards, linhas e dica de ouro. Visivel apenas com `estado.ativo`, `!estado.morto`, `config.loc.hud`, `config.cfg.card !== false` e pais conhecido; caso contrario fica `display:none` com `innerHTML` limpo (inclusive no modo streamer via `limparHudStreamer` e no kill switch). Novo `cfg.card` (default `true`) em `ConfigCfg`/`CONFIG_PADRAO`/`CONTROLES` (aba CFG com 7 controles; painel com 60 controles: 56 editaveis + 4 botoes), preservado em presets/reset/clone e traduzido nos 5 idiomas. Host: `ConfigCfgHost.card`, `OpcoesHost.card` (default ligado), `#expressaoConfigCore` com `card`, `#statusHub`/patch do hub (`card` booleano estrito no dashboard) e acao `status`. CLI: `--card/--no-card` (default ligado) e ajuda; iniciador: `-SemCard` repassa `--no-card`.
- **Escopo entregue (quiz offline):** logica pura em `tierlist.ts` (`MODOS_QUIZ`: `multipla`/`flashcard`; `CAMPOS_PISTA_QUIZ`: `dica`/`paisagem`/`placas`/`bollards`/`linhas`; `EstadoQuiz`/`PerguntaQuiz`; `criarEstadoQuiz`, `atualizarPlacarQuiz`, `sortearPaisQuiz`, `gerarPerguntaQuiz`, `verificarRespostaQuiz`, `fatiarRng`) com RNG injetavel, distratores unicos e retorno `null` sem distratores suficientes. Widget na aba META (`[data-quiz]`) com selects de modo/campo, botao iniciar, selo, placar em memoria (acertos/total/sequencia/melhor), opcoes clicaveis, feedback apos responder, revelar no flashcard, marcar acerto/erro, proxima pergunta e atalhos de teclado `1`-`4`, `Enter` e `Espaco` apenas com o painel aberto na aba META e fora de input/select/textarea. Troca de idioma regenera a pergunta e traduz a UI; sem rede e sem dependencias. Chaves `card.titulo`, `quiz.*` e `cfg.card` presentes em PT/EN/ES/FR/DE.
- **Testes unitarios, DOM falso e de host:** `npm test` -> **407 testes, 406 pass, 0 fail, 1 skipped** (skip opcional do GeoCLIP sem pacote instalado). Cobertura nova/atualizada: `tests/core.test.mts` (contagens 60/56/4, ids e abas, default `cfg.card`, toggle/validacao, DOM falso do card com visibilidade por pais resolvido/`cfg.card`/kill/streamer/idioma/pais desconhecido, DOM falso do quiz com iniciar, resposta por tecla, bloqueio de resposta repetida, Enter, troca para flashcard, revelar por Espaco, acerto, proxima e traducao EN); `tests/i18n-meta.test.mts` (117 paises, paridade de ids com `paisesPista()`, schema completo, `paisMetaPorId`, quiz puro deterministico com RNG e placar, chaves de card/quiz nos 5 idiomas); `tests/host-modulos.test.mts` (markup/checkbox `card` do hub, validacao booleana, patch de config, flags `--card/--no-card`, ajuda, expressao de config com `card:false`); `tests/host-cdp.test.mts` (expressao `cfg` com `card`); `tests/launchers.test.mts` (`-SemCard`/`--no-card`).
- **Build/gates:** `npm run build` (hooks 80.471 B `FFE2F6B6...`; OCR 8.307.780 B), `npm run build:core` (`dist/core/core.js` 510.042 B `12076ACFA3A9724FAFC76B1C39265B2FF31C7F403058DA8E8D6E50FE150FC619`), `npm run build:ext` (paridade byte a byte; `extension/dist/build-manifest.json` 689 B `AA5C4AD54DD36AC799886B618BB5F205CE5DD7DFEE448C40397C98666F888CB4`; `main-hook.js` 82.401 B, `bridge.js` 19.098 B e `sw.js` 26.685 B inalterados) OK; `node tools/verificar-ci.mjs` OK (paridade `core.js`, versao 1.3.1 coerente); varredura browser-safe/keyless e `scans.mjs` OK; `git -c core.whitespace=cr-at-eol diff --check` limpo.
- **Live:** nao executado nesta fase (jogo fechado). Ficam **nao verificados ao vivo**: o card do pais durante partida real (coberto por DOM falso e bundle) e o quiz offline na UI do app Steam (coberto por DOM falso).

## 24. S-tier - Fase 7: spike de injecao nativa (Electron/CEF, MinHook, DLL) (25/12/2026)

- **Escopo entregue (spike):** `docs/SPIKE-NATIVO.md` (PT, somente pesquisa estatica read-only) mapeia o cliente Steam instalado: `GeoGuessr.exe` 222.976.512 B (PE x64, FileVersion 1.1.0.0) sobre **Electron** com Chromium embutido (`chrome_100_percent.pak`, `v8_context_snapshot.bin`, `libEGL.dll`/`libGLESv2.dll`, `ffmpeg.dll`, `LICENSE.electron.txt`; sem `libcef.dll`); `resources/app.asar` 561.915 B (10 arquivos: `dist/main.js`, `dist/preload.js` 4.193 B, `dist/renderer.js`, `index.html`, `koffi` 2.15.2, `steam_api64.dll` 317.080 B em `app.asar.unpacked/redistributable_bin/win64/`) e `resources/koffi/win32_x64/koffi.node` 3.190.272 B. `BrowserWindow` principal carrega `index.html` local com `iframe#game-iframe` para `https://www.geoguessr.com/<lang>/steam`, `contextIsolation:true`, `preload.js`, sessao `persist:<id>_v1`, `devTools` somente em dev; popup OAuth com `sandbox:true`/`nodeIntegration:false`; nenhum arquivo de anti-cheat de kernel observado na pasta. Nenhum ticket, cookie, Steam ID, nome de conta ou de amigo foi copiado para docs, logs ou commits; inspecao somente leitura em disco.
- **Escopo entregue (comparativo e recomendacao):** o documento compara o caminho atual (launcher `--remote-debugging-port` + host CDP + hooks compartilhados + extensao MV3 + screencast opcional) com tres opcoes nativas: (A) avaliacao in-process/CEF via hook em `BrowserWindow`/`webContents`/`executeJavaScript`/`webContents.debugger` (boot pre-CDP sem porta local, porem acoplada a versao do Electron/internos e ainda CDP por baixo); (B) MinHook em WinHTTP/WebSocket (o Chromium usa `//net` com BoringSSL em processo/sandbox, nao `winhttp.dll`, e `ws2_32` so ve TLS/HTTP2 cifrados; exigiria pattern scanning de estruturas internas do Chromium e reconstruir framing/mascara/compressao sem ganho sobre o `ws-send` atual); (C) injecao de DLL (`CreateRemoteThread`+`LoadLibrary`, manual map/refletivo, proxy/sideload em `Program Files (x86)`, `AppInit_DLLs`/`SetWindowsHookEx`, `--inspect` no processo principal), com custos de AV/EDR/SmartScreen, elevacao, crash/Crashpad e manutencao por atualizacao da Steam. Tabela cobre boot pre-CDP, captura de WS/fetch, `ws-send`, exposicao de porta local, latencia de input (sem benchmark), manutencao, superficie AV/EDR, custo no pacote e reversibilidade. Recomendacao **no-go** para injecao nativa no pacote padrao nesta fase, mantendo CDP + extensao + screencast; condicoes para revisitar (bloqueio de `--remote-debugging-port`/CDP pela Steam, evidencia medida de falha pre-CDP ou de latencia p95 de input, captura WS incompleta, API oficial estavel) e regras para qualquer prototipo futuro (branch/artefato separado, x64, sem driver de kernel, sem ler credenciais, code signing e teste offline antes de tocar no jogo).
- **Build/gates:** sem mudanca de codigo-fonte, testes ou bundles nesta fase (somente documentacao). Reexecutados: `npm run build` (hooks 80.471 B `FFE2F6B6...`; OCR 8.307.780 B), `npm run build:core` (`dist/core/core.js` 510.042 B `12076ACFA3A9724FAFC76B1C39265B2FF31C7F403058DA8E8D6E50FE150FC619`), `npm run build:ext` (paridade byte a byte; `extension/dist/build-manifest.json` 689 B `AA5C4AD5...`), `npm test` -> **407 testes, 406 pass, 0 fail, 1 skipped**, `node tools/verificar-ci.mjs` OK (paridade `core.js`, versao 1.3.1 coerente), varredura browser-safe/keyless e `scans.mjs` OK e `git -c core.whitespace=cr-at-eol diff --check` limpo. O relatorio `docs/SPIKE-NATIVO.md` fica fora do allowlist do empacotador (nao entra no ZIP/instalador, como `docs/SPIKE-EXTENSAO.md`).
- **Live:** nao executado nesta fase; nenhum injetor, DLL, MinHook ou hook de rede foi compilado, carregado ou executado e nenhum byte do jogo foi alterado. Ficam **nao verificados ao vivo**: todos os itens ja registrados nas Fases 0-6 (partida real com card/quiz, screencast e OCR real, `ws-send` sintetico sem frame `ChatMessage`/`Emote` proprio observado, execucao dos hooks da extensao nos clones em navegador real, `chrome.debugger`/DNR) e, por definicao do spike, a topologia de processos/sandbox em runtime e qualquer opcao nativa.

## 25. S-tier - Verificacao ao vivo das Fases 0-6 no app Steam (25-26/12/2026)

- **Sessao 1 (injecao completa, 25-26/12/2026 UTC, ~12 min):** `iniciar-steam.ps1 -Porta 9223 -Auto -SemTray -SemUpdate --dashboard-port 8765 --bridge-port 8787 --screencast --ocr` no cliente Steam. O estado persistido do autoplay veio `abortado/tela-desconhecida` da sessao anterior; a fila foi retomada com `autoplay-off` + `autoplay-on` pelo hub (zera contadores e reinicia o ciclo). **4 partidas Quickplay solo concluidas, 4 vitorias, 0 derrotas** (4 eventos `sessao-resultado` = `vitoria` no log de autoplay); 31 panos resolvidos (`resolve` 31: 27 via Resolver `keyless-rpc` + 4 via metadados interceptados `origem:"metadata"`), 12 `rodada-pronta`, 12 `auto-guess` (10 com GUESS clicado; 2 com `submit desligado`: 1 apos timeout do mini-mapa em rodada isolada — recuperada, partida vencida — e 1 durante o teste do F9, ja em uma 5a partida em andamento interrompida no encerramento), 2 `auto-pin-falha` (1 timeout do mini-mapa; 1 `core morto` no teste do F9), sem crash do jogo ou do host durante as partidas. Detalhes sanitizados por fase:
  - **Fases 0/1 (overlay e hooks):** Core injetado no iframe do jogo; painel aberto/fechado com `RShift` via CDP; `__GG_HOOKS__` presente com `recursos {ws:true, fetch:true, xhr:true, maps:true, wsSend:true, clones:false}`, `versao:1` e binding `__ggHooksHostNotify`; 216 eventos `hooks` ok (sessoes/frames/workers) e 107 `hooks-sessao` (inclui recusas esperadas de URL fora da allowlist no boot); sondas `ws`/`dom`/`transicao` classificaram home -> selecao -> fila -> pano -> resultado e alimentaram o autoplay.
  - **Fase 2 (`Fetch.enable`):** 93 pares `fetch-meta`/`fetch-cdp` com `status:200` (rota GetMetadata do Maps), cobrindo 11 paises distintos na sessao; 4 rodadas usaram `origem:"metadata"` + `meta-tardia`/`pano-enriquecido` entregues (`entreguePano:true`, `entregueResposta:true`); as demais foram resolvidas pelo Resolver keyless (`fonte:"keyless-rpc"`).
  - **Fase 3 (`google.maps`):** `__GG_MAPS__` instalado com a API completa exposta, porem no app Steam desta sessao `recursos: {map:false, panorama:false, importLibrary:false}` e `instancias: []` — o wrapper nao expos instancias `google.maps` ao hook; `--maps-direct` nao foi exercitado ao vivo (o fallback DOM/calibracao permaneceu).
  - **Fase 4 (`ws-send` e HUD):** `POST /api/hub {"acao":"ws-send","emote":":GG:"}` com injecao ligada -> `{ok:true, motivo:"enviado", emote:":gg:", enviados:1, conexoes:3, bytes:594}`; com injecao desligada -> `{ok:false, motivo:"ws-send-desligado", enviados:0, conexoes:0}`. Na recusa, o host registrou `ponte-ws-send` com `ok:false` e chamou o aviso de HUD `ws-send recusado (ws-send-desligado)` (caminho e texto conferidos no codigo; exibicao nao inspecionada visualmente). Espelho de emojis: 24 eventos `emoji-oponente` detectados e 3 tentativas `emoji-reacao` recusadas com `motivo:"ocupado"` (sem entrega confirmada); nenhum frame espontaneo `ChatMessage`/`Emote` proprio foi observado, entao o envio real ficou validado apenas pelo caminho sintetico do host.
  - **Fase 5 (screencast e OCR):** `Page.startScreencast` ativo na sessao da pagina; contadores finais da sessao 1: `frames:7326, acks:7326, erros:0, recusas:0` (sessao 2: `818/818`); 31 capturas para OCR na sessao 1 e 2 na sessao 2, todas `origem:"screencast"` (`idadeMs` 7-92 ms na sessao 1; 72-115 ms na sessao 2); OCR `eng+por` inicializado (`disponivel:true, inicializado:true`) com 31+2 eventos `ocr` ok/entregues (sessao 1: 1-570 chars, confianca 26-84, 46-3.319 ms; sessao 2: 7-38 chars, confianca 54-96, 43-344 ms); 1 `extras-pulado` por `pano-desatualizado` na sessao 2.
  - **Fase 6 (card, quiz e i18n):** card do pais populado em partida real com varios paises/tiers (ex.: Italia S, Noruega A, Espanha S, Quenia C, Chile A, Turquia A) exibindo tier, continente, placas, direcao, bollards e dica de ouro; `config {card:false}` pelo hub ocultou/limpou o card e `card:true` restaurou; o toggle `cfg.card` na aba CFG (mouse real via CDP) tambem ocultou/reexibiu (o campo `card` do status do hub reflete a flag do host, nao o toggle local do Core). Quiz offline na aba META: multipla escolha com 4 opcoes, tecla `1` respondeu (`1/1`, estado `ok`), repeticao ignorada, `Enter` nao duplicou, troca para Flashcard, `Espaco` revelou, tecla `1` marcou acerto (`2/2 acertos · sequencia 2 · melhor 2`); o seletor de idioma traduziu quiz/rodape para EN e voltou para PT; placar so em memoria.
  - **Injecao opcional (runtime):** 4 ciclos liga/desliga (hub e CFG do painel com mouse real) registraram 8 transicoes `injecao` (`ativo:false/true`); com injecao desligada o `ws-send` passou a recusar `ws-send-desligado`, hooks/Fetch foram desligados/removidos e overlay/card/autoplay continuaram; religar restaurou hooks/Fetch e `ws-send`. O toggle `cfg.injecao` do painel refletiu no status do hub.
  - **Kill switch F9:** enviado via CDP no iframe; `[data-gg-host]`, painel, card e HUD foram de 1 para 0 no DOM (overlay removido); `__GG_HOOKS__`/`__GG_MAPS__` permaneceram definidos no main world e o host/autoplay seguiu online (o F9 remove a UI do Core, nao desinstala hooks do host). O F9 foi aplicado durante uma 5a partida em andamento (interrompida no encerramento da sessao, nao contabilizada nos 4 resultados concluidos); em seguida o autoplay foi desligado pelo hub, o host encerrado e o jogo fechado via `Browser.close`.
- **Sessao 2 (boot sem injecao e sem card, 25-26/12/2026 UTC, ~2 min):** `iniciar-steam.ps1 ... -SemInjecao -SemCard --screencast --ocr`. Log `start {injecao:false, hooks:false, screencast:true}` e `hooks-config {ativo:false, motivo:"injecao-desligada"}`; **0** eventos `hooks`, `hooks-sessao` ou `fetch-*` e `__GG_HOOKS__`/`__GG_MAPS__` `undefined` no iframe; Core injetado (`[data-gg-host]` presente) e card `display:none` com texto vazio; `ws-send` recusado (`ws-send-desligado`, com aviso despachado ao HUD pela ponte); o autoplay retomado via hub jogou **1 partida Quickplay solo (0 vitoria, 1 derrota)**, 3 panos resolvidos por `keyless-rpc` via Resolver (sem Fetch), `auto-mapa-pronto` com `fonte:"dom"`, 1 `auto-guess` com GUESS clicado, 2 capturas `origem:"screencast"` + 2 OCR ok/entregues (`duracao_ms` 344/43) e 1 `extras-pulado` por pano desatualizado. Confirma que o caminho base CDP (overlay, auto-pin, resolucao keyless, fallback DOM, screencast+OCR) funciona com injecao e card desligados ja no boot.
- **Nao verificado ao vivo nesta sessao:** `--maps-direct` e instancias reais de `google.maps`; entrega do espelho de emojis (3 tentativas `ocupado`); frame espontaneo `ChatMessage`/`Emote` proprio; acuracia qualitativa do OCR; GeoCLIP (`--ia`, pacote nao instalado — 7 arquivos faltando, total 220.153.587 B); Team Duels 2v2, No Move/NMPZ e modo legit; Competitive/ranqueado (exige assinatura); extensao/clones em navegador real; instalador silencioso, bandeja e onboarding em perfil limpo. O estado persistido `abortado/tela-desconhecida` do autoplay exigiu `autoplay-off` + `autoplay-on` para retomar nas duas sessoes.
- **Privacidade:** registros brutos ficaram somente em `data/logs/` (ignorado pelo Git); nenhum nome de conta/oponente, Steam ID, ticket, cookie, token, panoId ou trecho bruto de log foi copiado para este documento, README, CHANGELOG ou commit.
- **Gates reexecutados apos a sessao:** `npm test` -> **407 testes, 406 pass, 0 fail, 1 skipped**; `npm run build` (hooks 80.471 B `FFE2F6B6...`; OCR 8.307.780 B), `npm run build:core` (`dist/core/core.js` 510.042 B `12076ACFA3A9724FAFC76B1C39265B2FF31C7F403058DA8E8D6E50FE150FC619`), `npm run build:ext` (paridade byte a byte; `extension/dist/build-manifest.json` 689 B `AA5C4AD54DD36AC799886B618BB5F205CE5DD7DFEE448C40397C98666F888CB4`) OK; `node tools/verificar-ci.mjs` OK; varredura browser-safe/keyless e `scans.mjs` OK; `git -c core.whitespace=cr-at-eol diff --check` limpo.

## 26. Verificacao ao vivo complementar - instalador, extensao em Edge, onboarding, legit, NoMove/NMPZ, GeoCLIP, competitivo, bandeja e helper (26/12/2026)

- **Instalador silencioso e upgrade:** `release/geoguessr-menu-v1.3.1-setup.exe /help` saiu com codigo 0; `/silent /dir %TEMP%\gg-install-test-131 /no-shortcuts` saiu com codigo 0 em 2.613 ms (payload decifrado/autenticado de 42.327.331 B, 85 arquivos extraidos = 103.342.728 B, `ARQUIVOS.sha256` com 84 hashes conferidos e 0 divergencias, `instalar.ps1` via Node 24.15.0 embutido com `RESULTADO: OK - ambiente pronto`, sem atalhos na Area de Trabalho por `/no-shortcuts`). Reinstalar por cima da mesma pasta saiu com codigo 0 e preservou `data/logs/marcador-upgrade.txt` e `data/autoplay-state.json`; `instalar.ps1 -Verificar -SemPausa` saiu com codigo 0 e `iniciar-steam.ps1 -DryRun -SemUpdate -Auto` no pacote extraido saiu com codigo 0 (Node portatil v24.15.0, jogo detectado, porta CDP livre sorteada, `tray: ligado`, `--remote-debugging-port` + `--js-flags=--random-seed`). A pasta temporaria de instalacao ficou fora do repositorio, em `%TEMP%`.
- **Extensao MV3 em navegador real (Edge 159 headed, perfil temporario, `--load-extension=extension/dist`):** na reexecucao final (26/12/2026), a extensao carregou sem compactacao e sem erros no console e injetou o Core em mundo isolado + `__GG_HOOKS__` no main world nos 6 dominios do manifesto (`www.geoguessr.com`, `openguessr.com`, `worldguessr.com`, `freeguessr.com`, `guesswhereyouare.com`, `geotastic.net`), todos com `hooks {versao:1, origem:"extensao", recursos:{ws:true, fetch:true, xhr:true, maps:true, wsSend:true, clones:false}}`, Core presente/ativo (`status:"aguardando"`) e host shadow DOM fechado (`data-gg-host` confirmado via `DOM.getDocument(pierce:true)`); em todos o onboarding apareceu (`display:flex`, passo 1/3) e fechou para `display:none` gravando `gg_core_onboarding_v1="1"`; em `www.geoguessr.com` o `RShift` abriu o painel (540x650, `display:block`) e fechou (`display:none`, 0x0); em `freeguessr.com`, o adapter de clone do `main-hook.js` capturou um wrapper sintetico `?k=wrapper&p=<panoId>&l=0,0` em iframe oculto com URL de rede bloqueada, o `bridge.js`/service worker resolveu o pano de forma keyless e o Core recebeu `{ok:true, pais:"JP", fonte:"keyless-rpc", temCoord:true}` sem ler API key; nenhuma instancia real de `google.maps` foi exposta nas paginas publicas (`googleMaps:null`, `mapsRecursos {map:false, panorama:false, importLibrary:false}`, `instancias:[]`) — o fluxo de partida autenticada no navegador/clones nao foi jogado (exige login/captcha). Resumo sanitizado; nenhum panoId ou nome de conta foi copiado.
- **Onboarding em perfil limpo (app Steam):** com `localStorage` limpo, o wizard de 3 cartoes apareceu no passo 1/3, avancou com cliques reais ate o cartao final (deteccao de Steam/jogo e status de atualizacao preenchidos pelo host), concluiu com o botao de fechar e gravou `gg_core_onboarding_v1="1"`; o Core permaneceu injetado e o autoplay foi retomado via hub (`autoPin:true, autoSubmit:true, onlyMove:true, humanPerfil:"auto"`).
- **Sessao 3 - modo legit + humanizer Move + envio WS sintetico + emojis (26/12/2026 UTC, ~3 min):** `iniciar-steam.ps1 -Porta 9223 -Auto -AutoLegit -AutoLegitMode partidas -AutoLegitCada 2 -SemTray -SemUpdate --dashboard-port 8765 --bridge-port 8787 --screencast --ocr --maps-direct` com `injecao`/card ligados. **2 partidas Quickplay solo concluidas: 1 vitoria e 1 derrota deliberada** (eventos `sessao-resultado` 2, `sessao-pausa` 2). A 1a partida teve 3 rodadas vencidas (9,9 / 8,6 / 4,7 km; 4973 / 4977 / 4987 pts). A 2a foi cedida pelo ciclo `legit_mode:"partidas", legit_cada:2`: 2 rodadas com palpites errados de 3254,9 km (861 pts) e 2723,8 km (1147 pts), Core com 2 eventos `auto-pin-legit-cede` (alvos ~3260/2729 km), hub com `legitCedendo:true` entre as partidas, `legitCedidas:1`, ciclo zerado (`legitPartidasCiclo:0`, `legitVitoriasCiclo:0`) e `legitCedendo:false` ao final.
  - **Humanizer Move:** 2 eventos `human-camera` no perfil `move` com plano `{zoom:2, drag:1, pan:1, scan360:1, andar:1}` e execucao `{zoom-ida-volta:1, drag:1, pan:1, zoom:1, scan360:1, keyboard-walk(1/1):1}`; 8 eventos `human-acao` (zoom 2, drag 1, pan 1, scan360 3, andar 1), 8/8 ok, 0 interrompidas.
  - **Auto-pin/GUESS/mapa:** 3 `auto-pin-execucao` executadas de 3 rodadas reais (11 cliques no mini-mapa, 5 intermediarios, 3 submits), 3 `auto-guess` clicados, 3 `mapa-gesto` de zoom via `dom` ok; 0 falhas de auto-pin; `mapsDireto` 0 (com `--maps-direct` ligado, mas `maps.recursos {map:false, panorama:false, importLibrary:false}`, `googleMaps:null`, `scripts:0` no inicio, fallback DOM/calibracao).
  - **WS sintetico e emojis:** 2 envios `ws-send` pelo hub aceitos (`{ok:true, motivo:"enviado", enviados:1, conexoes:3, bytes:594}`); o CDP `Network` capturou o frame `ChatMessage` de 594 B correspondente (`frameLenMatch:true`); tentativas iniciais recusadas com `sem-sala` (2). No total foram 168 frames WebSocket observados. No espelho de emojis: 4 eventos naturais `emoji-oponente`, 1 `emoji-plano`; 1 `emoji-reacao` sem entrega (`ocupado`); 3 `emoji-pulado` (`pendente` 1, `cooldown` 2); 1 `ponte-emoji` com falha; os disparos de emoji pelo hub falharam 6 vezes com `ocupado` e 2 com `sem-tempo` (sem entrega confirmada).
  - **Screencast/OCR/hooks/Core:** 8 capturas `extras-captura` ok com `origem:"screencast"` (idade 12-88 ms, captura 39-81 ms); 8 `ocr` ok, 7 entregues (1 `sem-texto`), 0-161 chars, confianca 0-63, 41-1184 ms; 69 eventos `hooks`; Core final `{eventos:33, panos:14, ok:14, erro:0, autoPins:5, errosInternos:0}`.
- **Sessao 4 - No Move (`-NoMove`, 26/12/2026 UTC, ~2 min):** `-Porta 9223 -Auto -NoMove -SemTray -SemUpdate --dashboard-port 8765 --bridge-port 8787 --screencast --ocr`; status confirmou `auto.only_move:false` e `human.perfil:"nomove"`. O estado persistido do autoplay veio `abortado/tela-desconhecida` e foi zerado com `autoplay-off` + `autoplay-on` pelo hub. **1 partida Quickplay solo, 3 rodadas vencidas** (10,2 / 2,1 / 4,1 km; 4973 / 4994 / 4989 pts). Humanizer: 2 `human-camera` no perfil `nomove` com plano/execucao somando `{pan:3, zoom:1}`; 4 `human-acao` (pan 3, zoom 1), 4/4 ok; **0** acoes de drag/scan360/andar. Auto-pin: 3 execucoes reais (7 cliques no mini-mapa, 1 intermediario, 3 submits) em 7 tentativas (4 ignoradas em transicao com `submit desligado`; falhas de auto-pin: 3 `geometria do mini-mapa desconhecida`, 1 `mini-mapa ausente`), 3 `mapa-gesto` zoom via `dom` ok, 3 `auto-mapa-pronto` com `fonte:"dom"` e mini-mapa expandido. 6 capturas `origem:"screencast"` ok (idade 7-85 ms, captura 40-97 ms), 6 OCR ok/entregues (5-624 chars, confianca 28-50, 106-3014 ms), 40 eventos `hooks` e 4 `hooks-sessao`, Core final `{eventos:17, panos:7, ok:7, erro:0, autoPins:7, errosInternos:0}`. No probe final, `google.maps {Map:true, panorama:true, importLibrary:true}` e 14 scripts, mas `__GG_MAPS__.recursos {map:false, panorama:false, importLibrary:false}` e `instancias:[]` (fallback DOM).
- **Sessao 5 - NMPZ (`-NMPZ`, 26/12/2026 UTC, ~2,5 min):** `-Porta 9223 -Auto -NMPZ -SemTray -SemUpdate --dashboard-port 8765 --bridge-port 8787 --screencast --ocr`; status confirmou `auto.only_move:false`, `human.perfil:"nmpz"`, `human.actions:true`. **1 partida Quickplay solo, 3 rodadas vencidas** (7,3 / 15,0 / 31,3 km; 4980 / 4960 / 4916 pts). Humanizer: **0 eventos `human-camera` e 0 `human-acao`** (nenhuma acao de camera no NMPZ), mantendo offset e timing humanos (offset ~252,5 m na ultima rodada). Auto-pin: 3 execucoes reais (11 cliques no mini-mapa, 5 intermediarios, 3 submits) em 7 tentativas (4 ignoradas em transicao com `submit desligado`; mesmas falhas de transicao do No Move: 3 geometria + 1 mini-mapa ausente), 1 `mapa-gesto` zoom via `dom` ok, 10 `auto-mapa-pronto` com `fonte:"dom"` (3 expandiram, 7 ja expandidos). 4 capturas `origem:"screencast"` ok (idade 64-88 ms, captura 40-90 ms), 4 OCR ok/entregues (39-293 chars, confianca 36-43, 315-1825 ms), 66 eventos `hooks` e 6 `hooks-sessao`, Core final `{eventos:35, panos:16, ok:16, erro:0, autoPins:7, errosInternos:0}`. Probe final igual ao No Move: `google.maps` presente (14 scripts), `__GG_MAPS__` sem recursos/instancias e fallback DOM.
- **GeoCLIP (`geoclip-install` + `--ia`, 26/12/2026 UTC):** a instalacao pelo hub (`POST /api/hub {"acao":"geoclip-install"}`) terminou com `ok:true`, `instalado:true`, 7 arquivos, 220.153.587 B em ~10 s, todos os 7 prefixos SHA-256 conferindo com `GEOCLIP_ARQUIVOS`, versao `geoclip-large-patch14-q4`; cache em `data/pacotes/geoclip` (agora ignorado pelo Git). Na sessao de inferencia (`-Porta 9223 -Auto -NoMove -SemTray -SemUpdate --dashboard-port 8765 --bridge-port 8787 --screencast --ocr --ia`), o status confirmou `ocrAtivo:true, iaAtivo:true, iaInstalado:true, screencast:true`, `only_move:false` e `human.perfil:"nomove"`. **1 partida Quickplay solo vencida** (2 rodadas concluidas: 3,1 km / 4992 pts e 5,6 km / 4985 pts; `duracaoPalpiteMs` 51.070 / 50.802 ms). IA: **4/4 eventos `ia` ok e entregues** (`candidatos:3`), top-1 CA 2,7% (34.127 ms), AE 1,5% (33.725 ms), LU 0,3% (33.687 ms) e ID 2,4% (33.650 ms) — confiancas baixas e acuracia qualitativa nao medida. OCR em paralelo: 4 eventos, 3 ok/entregues (549 / 137 / 185 chars, confianca 40 / 38 / 30, 33.653-33.727 ms) e 1 `ocr-timeout` (34.141 ms); as latencias de ~34 s por pano refletem a disputa entre IA e OCR no mesmo pipeline. Auto-pin: 2 execucoes reais em 4 tentativas (6 cliques no mini-mapa, 2 intermediarios, 4 submits; 2 falhas `geometria do mini-mapa desconhecida`), 2 `auto-guess` clicados e 2 ignorados por `submit desligado`; 3 `auto-mapa-pronto` com `fonte:"dom"` (2 expandiram, 1 ja expandido); 2 `mapa-gesto` zoom via `dom` ok; `mapsDireto` 0; 4 capturas `origem:"screencast"` ok (idade 24-88 ms, captura 43-76 ms, 380.222-1.014.897 B); humanizer `nomove` com 2 `human-camera` (zoom; zoom-ida-volta+pan) e 3 `human-acao` ok (zoom 2, pan 1); 50 eventos `hooks` e 16 `hooks-sessao`; Core final `{eventos:12, panos:5, ok:5, erro:0, autoPins:4, errosInternos:0}`. No probe final, `__GG_HOOKS__.recursos.maps:true`, `__GG_MAPS__.recursos {map:true, panorama:true, importLibrary:true}`, `instancias:["map"]` e `google.maps {Map:true, panorama:true, importLibrary:true}` (14 scripts), mas sem `--maps-direct` o host seguiu no fallback DOM.
- **Competitive/ranqueado ao vivo (limite real da conta free):** na aba/rota competitiva (`/multiplayer/duels`), a pagina da conta free mostrou `QUALIFIED FOR`, `LEADERBOARD`, `SUBSCRIBE TO PLAY` e `VIEW PLANS`, com botao `SUBSCRIBE TO PLAY`, sem `JOIN DIVISION`/`CONTINUE`. Com o autoplay em modo solo nessa rota, ligar pelo hub parou imediatamente com motivo `modo-ranked` (`tela:"liga"`, eventos `decisao`/`parada`). O preset competitive pelo hub (`config {preset:"competitive"}`) aplicou `play {on:true, mode:"competitive", cooldown_s:60, max_hour:3, legit:false}`; `autoplay-on` na mesma pagina parou imediatamente com `competitive-liga` (`telaAtual:"liga"`), e o autoplay foi desligado em seguida. A fila ranqueada real nao pode ser exercitada porque exige assinatura ativa; os guards e o preset foram validados ao vivo.
- **Bandeja (Windows 11, icone e menu clicados de verdade):** `iniciar-steam.ps1 -Porta 9223 -NoMove -SemUpdate --dashboard-port 8765 --bridge-port 8787` (sem `-SemTray`) subiu o worker oculto `powershell.exe -TrayWorker` como filho do iniciador; o icone `SystemIcons.Application` apareceu no overflow da barra de tarefas com tooltip `GeoGuessr Menu - host ativo` e o menu de contexto abriu com `Abrir painel (HTML)`, `Abrir pasta de logs`, `Abrir helper da extensao`, separador e `Encerrar host`. `Abrir painel (HTML)` abriu `data\dashboard.html` no Brave (processo filho do worker, janela `GeoGuessr Helper - Dashboard - Brave`); `Abrir pasta de logs` abriu uma nova janela do Explorador em `data\logs` sem fechar a janela pre-existente do usuario; `Abrir helper da extensao` executou `extensao.bat` e deixou `...\extension\dist` na area de transferencia, abriu o Explorador nessa pasta e lancou o Edge com `edge://extensions` na linha de comando (a janela abriu como `Nova guia`, sem navegar para a pagina interna); `Encerrar host` executou `taskkill /PID <iniciador> /T /F` e encerrou a arvore inteira — iniciador, worker da bandeja, host Node e tambem os 6 processos `GeoGuessr` abertos pelo proprio iniciador naquela sessao, liberando as portas 8765/8787/9223 (com o jogo aberto pelo iniciador, o jogo fecha junto; manter o jogo aberto apos esse item nao foi validado).
- **Helper da extensao direto (`cmd /c extensao.bat -SemPausa`):** saiu com codigo 0; a saida mostrou `GeoGuessr Menu 1.3.1 - instalador / verificador`, Node.js v24.15.0 embutido, Steam e GeoGuessr Duels detectados, arquivos essenciais ok, `host CLI: --help ok`, `extensao MV3: build-manifest confere (5 arquivos)` e varredura keyless sem API key em 780 arquivos js/json/ts, seguida das instrucoes do Edge e de `RESULTADO: OK - ambiente pronto`; o caminho `...\extension\dist` foi confirmado na area de transferencia, o Explorador abriu a pasta e o Edge foi lancado com `edge://extensions` nos argumentos (de novo janela `Nova guia`, sem carregar a pagina interna); os processos e janelas de teste foram fechados em seguida e a janela pre-existente do Explorador foi preservada.
- **Limites reais e nao verificados ao vivo:** fila ranqueada/Competitive exige assinatura (conta free para no paywall `SUBSCRIBE TO PLAY`; guards e preset validados ao vivo); partida autenticada dentro do navegador/clones nao foi jogada (paginas publicas sem login/captcha; adapter de clone validado com wrapper sintetico em Edge real); `--maps-direct` com instancia real de `google.maps` em uso nao foi exercitado (na sessao 3, com `--maps-direct`, os recursos do hook estavam indisponiveis e o fallback DOM atuou; em NoMove/NMPZ o probe final viu `google.maps`, mas `__GG_MAPS__` sem recursos/instancias; na sessao GeoCLIP o probe final viu `instancias:["map"]`, porem sem `--maps-direct` e com fallback DOM); acuracia qualitativa do OCR/GeoCLIP nao foi medida (so pipeline, tempo e entrega); `chrome.debugger`/DNR e injecao nativa seguem apenas spikes estaticos; o helper da extensao abriu o Edge em `Nova guia` em vez de carregar `edge://extensions` por linha de comando neste teste.
- **Privacidade:** registros brutos ficaram somente em `data/logs/` (ignorado pelo Git) e em perfis/pastas temporarias fora do repositorio; `data/remote-config.json` e `data/pacotes/` passaram a ser ignorados pelo Git; nenhum nome de conta/oponente, Steam ID, ticket, cookie, token, panoId ou trecho bruto de log foi copiado para este documento, README, CHANGELOG ou commit.
- **Gates reexecutados apos a sessao:** `npm test` -> **407 testes, 406 pass, 0 fail, 1 skipped**; `npm run build` (hooks 80.471 B `FFE2F6B6...`; OCR 8.307.780 B), `npm run build:core` (`dist/core/core.js` 510.042 B `12076ACFA3A9724FAFC76B1C39265B2FF31C7F403058DA8E8D6E50FE150FC619`), `npm run build:ext` (paridade byte a byte; `extension/dist/build-manifest.json` 689 B `AA5C4AD54DD36AC799886B618BB5F205CE5DD7DFEE448C40397C98666F888CB4`) OK; `node tools/verificar-ci.mjs` OK; varredura browser-safe/keyless e `scans.mjs` OK; `git -c core.whitespace=cr-at-eol diff --check` limpo.

## 27. Correcoes pos-verificacao complementar - Encerrar host seguro, helper da extensao e google.maps tardio (26/12/2026)

- **Encerrar host (bandeja) sem fechar o jogo, ao vivo:** na sessao de 26/12/2026 com a bandeja ligada e o jogo aberto pelo iniciador (6 processos `GeoGuessr`, janela `GeoGuessr - Game Client` respondendo), o clique real em `Encerrar host` encerrou somente o host Node filho (`taskkill /PID <host> /T /F`) e o iniciador (`taskkill /PID <iniciador> /F`, sem `/T`); o worker da bandeja (`-TrayWorker`) saiu ao detectar o iniciador ausente, as portas do host 8765/8787 fecharam, o jogo e seus 5 processos filhos continuaram abertos e respondendo (a porta CDP 9223 seguiu aberta porque pertence ao proprio jogo) e so foram fechados manualmente ao final do teste. Corrige o comportamento anterior (§26), em que `/T` no iniciador derrubava tambem os 6 processos do jogo.
- **Helper da extensao (`instalar.ps1 -Extensao` / `extensao.bat` / bandeja):** Edge 159 e Chrome bloqueiam abrir paginas internas `edge://extensions`/`chrome://extensions` por linha de comando (abrem `Nova guia` mesmo com `--new-tab`, `--new-window`, `--app` ou protocolo); o helper agora abre apenas o navegador, imprime instrucoes explicitas para digitar a URL na barra de enderecos, copia `extension\dist` para a area de transferencia e aguarda Enter ao final (exceto com `-SemPausa` ou `-Verificar`), para que as instrucoes nao sumam quando aberto pela bandeja/atalho. Teste ao vivo (`instalar.ps1 -Extensao -SemPausa`): instrucao do Edge presente, instrucao de carregar sem compactacao presente, caminho no clipboard confirmado, Edge aberto em `Nova guia`, Explorador aberto em `extension\dist` (nova janela fechada preservando a pre-existente) e processos novos do navegador fechados. Testes estaticos cobrem a instrucao, a ausencia de `Start-Process` para URL interna e a pausa.
- **`google.maps` tardio + `--maps-direct` ao vivo:** `src/host/hooks/maps.ts` trocou o polling limitado (150 x 200 ms = 30 s) por polling continuo: 150 tentativas a 200 ms (~30 s) e depois 1 a cada 1 s ate `embrulhouTudo()` (para no primeiro ciclo em que `Map`, `StreetViewPanorama` e `importLibrary` estao instrumentados). Sessao ao vivo `iniciar-steam.ps1 -Porta 9223 -Auto -SemUpdate --dashboard-port 8765 --bridge-port 8787 --screencast --ocr --maps-direct` (bandeja ligada): hooks instalados as 02:33:02 UTC e `google.maps` so apareceu na pratica ~192,5 s depois (02:36:15 UTC), apos a janela antiga de 30 s — 3 instancias `map` e 3 `panorama` instrumentadas (`hooks-mapa` 18 eventos), 5 panos resolvidos, 2 rodadas; `maps-direto` 3 transicoes `ativo` e 2 `fallback` transitorios (`girar falhou` em `arrastar-camera`, `zoomPanorama falhou` em `zoom-pano`) com retorno a `ativo`; `mapa-gesto` 1 zoom via `maps` ok; `auto-mapa-pronto` 2/2 com `fonte:"maps"` e `expandiu:true` (~4,9 s); `auto-pin-execucao` 2/2 executadas; 0 erros. Confirma que o hook instrumenta `google.maps` que chega depois de 30 s e que o modo direto atua em partida real (o fallback DOM segue cobrindo transicoes/acoes sem API).
- **Testes/gates:** `npm test` -> **408 testes, 407 pass, 0 fail, 1 skipped** (novo teste de bundle cobre 500 ticks de polling e instrumentacao tardia); `npm run build` (hooks 80.557 B `F91BA972...`; OCR 8.307.780 B), `npm run build:core` (`dist/core/core.js` 510.042 B `12076ACF...`), `npm run build:ext` (paridade; `extension/dist/build-manifest.json` 689 B `BFC2AA1E...`) OK; `node tools/verificar-ci.mjs` OK; `scans.mjs` OK; `git -c core.whitespace=cr-at-eol diff --check` limpo; `iniciar-steam.ps1` (513 CRLF/0 LF) e `instalar.ps1` (323 CRLF/0 LF) parseiam em PowerShell.
- **Limites atualizados:** os limites de §26 sobre `--maps-direct`/`google.maps` tardio e sobre `Encerrar host` derrubar o jogo foram resolvidos nesta rodada. Seguem fora do alcance: fila ranqueada/Competitive exige assinatura (paywall `SUBSCRIBE TO PLAY`); partida autenticada no navegador/clones exige login/captcha; acuracia qualitativa de OCR/GeoCLIP nao medida; `edge://extensions`/`chrome://extensions` nao abrem por linha de comando (o helper orienta digitar a URL).
- **Privacidade:** somente agregados sanitizados; nenhum nome de conta/oponente, panoId, token, cookie ou trecho bruto de log foi copiado. Registros brutos ficaram em `data/logs/` (ignorado pelo Git).

## 28. Release 1.4.0 - S-tier Fases 0-6, correcoes pos-§26 e empacotamento (26/12/2026)

- **Motivo:** consolidar na primeira release estavel o conteudo S-tier das Fases 0-6 (hooks de main world, `Fetch.enable`, `google.maps`/`--maps-direct`, `ws-send`, screencast, card/tier/quiz, injecao profunda opcional, paridade dos clones) e as correcoes pos-§26, mantendo o canal de auto-update assinado (Ed25519) apontando para o ZIP novo.
- **Versao:** 1.4.0 em `package.json`, `package-lock.json` (root + pacote), `VERSAO_CORE`, `VERSOES_APP` (`exe: "1.4.0.0"`, `pacote: "1.4.0"`), `src/host/extension/manifest.json` (`extension/dist/manifest.json`), `VERSAO_SW`/`VERSAO_BRIDGE` = `gg-ext-1.4.0`, `tools/installer/Instalador.cs`, banner do `instalar.ps1`, placeholder do issue template e testes de versao em `tests/core.test.mts`.
- **Conteudo:** Fases 0-6 (hooks WebSocket/fetch/XHR, `Fetch.enable` com allowlist/fail-safe, `google.maps` + `--maps-direct`, `ws-send` sintetico e eventos HUD, injecao profunda opcional, screencast CDP opcional, card do pais/tier list 117/quiz offline, paridade dos clones); correcoes de `semDocumento`/escopo `Fetch.enable`, `Encerrar host` seguro na bandeja, helper da extensao orientando a pagina interna e polling continuo do `google.maps`; o spike nativo da Fase 7 permanece apenas como documento no repositorio, fora do ZIP/instalador.
- **Testes/build:** `npm test` -> **408 testes, 407 pass, 0 fail, 1 skipped**; `npm run build` (hooks 80.557 B `F91BA972...`; OCR 8.307.780 B), `npm run build:core` (`dist/core/core.js` 510.042 B `13287D7C...`), `npm run build:ext` (paridade byte a byte; `extension/dist/build-manifest.json` 689 B `5D19DE7D...`) OK; `node tools/verificar-ci.mjs` OK (versao 1.4.0 coerente em package/lock/manifest/core/extensao/instalador); varredura browser-safe/keyless e `scans.mjs` OK; `git -c core.whitespace=cr-at-eol diff --check` limpo; `iniciar-steam.ps1` (513 CRLF/0 LF) e `instalar.ps1` (323 CRLF/0 LF) parseiam em PowerShell.
- **Pacote:** `npm run build:installer` (que roda `tools/empacotar.mjs`) gerou `release/geoguessr-menu-v1.4.0.zip` deterministico (93 arquivos, `ARQUIVOS.sha256` com 92 hashes conferidos, varredura keyless 0 hits) e `release/geoguessr-menu-v1.4.0-setup.exe` (payload ZIP cifrado em AES-256-CBC + HMAC-SHA256); `tools/assinatura.mjs assinar` gerou `geoguessr-menu-v1.4.0.zip.sig` + `.zip.sha256`, conferidos com `tools/assinatura.mjs verificar` (`okHash:true`, `okSig:true` contra a chave publica fixada). Hashes do ZIP e do `.exe` nos anexos `.sha256` da release v1.4.0; hashes dos artefatos internos em `README.md` (secao Versao e integridade) e em `ARQUIVOS.sha256` dentro do ZIP. Artefatos v1.3.1 e anteriores preservados.
- **Smoke do pacote:** no staging extraido, os 92 hashes de `ARQUIVOS.sha256` conferiram (`92 ok / 0 bad`), `instalar.ps1 -Verificar -SemPausa` saiu 0 com `RESULTADO: OK - ambiente pronto` (varredura keyless em 64 arquivos js/json/ts), `iniciar-steam.ps1 -DryRun -SemUpdate` saiu 0 e o setup `/help` saiu 0; instalacao silenciosa do `.exe` em pasta temporaria (`/silent /dir <temp> /no-shortcuts`) saiu 0, extraiu 93 arquivos (104.089.175 B) e `instalar.ps1 -Verificar -SemPausa` na pasta instalada saiu 0 com `RESULTADO: OK - ambiente pronto`.
- **Build 1.4.0 (SHA-256):** `dist/core/core.js` = `extension/dist/core.js` `13287D7C732E9E44F18DBC03E330244E299A76FBE455A47B50B48481306C8952` (510.042 B); `dist/core/autoplay.js` `379F00C46C134AB81B6E01BBD39440EE7F967DCF33CF5A21402622C38DE291B4` (48.502 B); `dist/core/tela.js` `E6E84B0667865570D508ADD57DAC6E9EF2742CE1FCDDEFB79DBA07463D130F88` (17.179 B); `dist/host/hooks/hooks.js` `F91BA97209CB582D90EF905905FCF00AA431B783717A5E40C16430EF441DAAC6` (80.557 B); `extension/dist/build-manifest.json` `5D19DE7D274BA71AE4E6D022ED09FF79B6A816E37851845F5C1D69E2C8A02C04` (689 B); `extension/dist/manifest.json` `6786F6546936748D519B1D664F4FA558DD55F109DA34887F2D295B7128BDCA42` (2.042 B); `extension/dist/sw.js` `0488FF44A8755B0754C9D7D8B1D41B7D2EFF6B40E61D981AA203AF0EE889C56A` (26.685 B); `extension/dist/bridge.js` `05C2BB0FCBF200069F0202DE7BEF2E72E868CCC208639E30633907A295A77403` (19.098 B); `extension/dist/main-hook.js` `CBAF92499E8FC59DCC8345255E7B36A8FFCC5EF146DDDC8D14D32E9861FD3AC3` (82.487 B); `dist/host/node-cdp/host.js` `56AA158EEC17F872BB898A6C34091B90EE4D29232CA8C1C8516A93F58A22EF59` (290.746 B); `dist/host/node-cdp/dom.js` `1A85941BBFDE53688721EDE0B6DE0B968271F15E753F077EB1D0B218F5DE9B90` (59.665 B); `dist/host/node-cdp/cli.js` `C9998B81B5A08185D9D2C8BB6B94D0535B5CB4429F59FB83F3050984F2980658` (42.983 B); `dist/host/node-cdp/dashboard.js` `BF6475E66C4A55CDCD7D28AF01CB6F10A4C2F4C25B7BE11E04E8250D51DB9507` (67.488 B). Lista completa em `ARQUIVOS.sha256` do ZIP e no README.
- **CI:** workflow `CI` (Node 24, Windows) repete na main os gates de testes/builds/paridade/guards; tag `v1.4.0` criada apos CI verde e release publicada com ZIP, setup.exe, `.zip.sig` e os `.sha256`.
- **Ressalvas:** fila ranqueada/Competitive exige assinatura (paywall `SUBSCRIBE TO PLAY`); partida autenticada em navegador/clones exige login/captcha; acuracia qualitativa de OCR/GeoCLIP nao medida; `edge://extensions`/`chrome://extensions` nao abrem por linha de comando (helper orienta digitar a URL); instalador sem assinatura comercial (SmartScreen pode avisar).
- **Privacidade:** somente agregados sanitizados; nenhum nome de conta/oponente, panoId, token, cookie ou trecho bruto de log foi copiado para este documento, README, CHANGELOG ou release. Registros brutos ficaram em `data/logs/` (ignorado pelo Git).
