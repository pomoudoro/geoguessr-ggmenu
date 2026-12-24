# Análise de melhorias — sessão ao vivo de 23–24/12/2026

Documento vivo de diagnóstico e próximos passos. Base: código desta árvore, logs
`data/logs/host-2026-12-18T15-48-54-619Z.jsonl` (última sessão longa) e logs da
sessão de hoje (`host-2026-12-24T00-15-37-330Z.jsonl`, `autoplay-*`, `probe-*`).

## 1. O que foi feito nesta sessão

- **Corrigido o abort no boot do app** em `src/core/autoplay.ts`:
  - novo campo `EstadoAutoplay.viuTelaConhecida` (linha 70);
  - o contador de `tela-desconhecida` só começa a contar depois da primeira tela
    conhecida (linhas 294 e 440). Antes, `Loading...` em `/steam` por ~4 s (3 ticks
    de 2 s) fazia o autoplay abortar antes de chegar em `/steam/home`.
  - testes ajustados/ampliados em `tests/features.test.mts` (linhas 585 e 1230).
  - `npm run build && npm run build:core && npm run build:ext && npm test`:
    **194/194 passando**.
- **Autoplay solo iniciado** com `iniciar-steam.ps1 -Auto` (host Node destacado,
  conectado por CDP na porta 9222). Resultado ao vivo: 2 vitórias em 2 partidas
  concluídas; 3ª partida em andamento (V/D em atualização).

## 2. Falhas observadas ao vivo (dados reais)

| Hora (UTC, 24/12) | Sintoma | Causa provável | Impacto |
|---|---|---|---|
| 00:13:51–00:13:53 | Autoplay abortou com `tela-desconhecida` | App abriu em `/steam` (`Loading...`) e levou ~4 s até `/steam/home`; 3 ticks desconhecidos = abort | Nenhum, após o fix da seção 1 |
| 00:15:40–00:16:07 | 6 `human-clique` com `mouseMoved: timeout Input.dispatchMouseEvent` e 4 `Network.enable: timeout` | App ainda carregando e/ou janela atrás do navegador; comandos CDP expiram em 5 s | Recuperou sozinho; cliques repetidos |
| 00:17:47–00:18:07 | 5 cliques de requeue (`play-again`) com timeout | Janela do Electron atrás do navegador (renderer ocluso/pausado) | Match 2 só começou depois de trazer o jogo para frente |
| 00:21:02–00:21:20 | `auto-expandir-falha: mini-mapa ausente` (12 s), `rodada-pronta-falha`, humanizer `exec=False`, `auto-guess: submit desligado` | Mesma oclusão: o renderer do jogo pausou enquanto o navegador ficou na frente | **Rodada 1 da partida 3 perdida (0 pts)**; jogo ficou congelado até a janela voltar ao primeiro plano |

Log de 18/12 (referência de 45 panos): 41 resolves OK, **4 `UPSTREAM` (8,9%) sem
palpite**, 0 cache hits, latência p50 171 ms / p99 351 ms; `pano → auto-guess`
p50 10,0 s / p90 10,8 s.

## 3. Prioridades

### P0 — confiabilidade antes de qualquer humanização extra

1. **Oclusão / segundo plano (maior risco hoje).**
   - No Windows, o Chromium pausa renderização e input quando a janela do Electron
     fica coberta. O host depende de `Input.dispatchMouseEvent` e de geometria DOM
     ao vivo.
   - Correções: adicionar flags ao abrir o jogo em `iniciar-steam.ps1`
     (`--disable-backgrounding-occluded-windows --disable-renderer-backgrounding
     --disable-features=CalculateNativeWinOcclusion`), validar com o jogo atrás do
     navegador; manter fallback de clique via DOM (`.click()` no elemento alvo) e
     `retry` com backoff; logar o estado de foco/visibilidade (`document.hidden`)
     no `host-*.jsonl`.
2. **`mini-mapa ausente` / rodada sem palpite.**
   - Hoje: o gate em `auto-expandir` espera 12 s e desiste; o Core ainda dispara o
     humanizer, que falha (`executado:false`) e o GUESS não sai.
   - Correções: re-tentar o preparo/expansão enquanto a rodada estiver ativa (até o
     fim do timer), re-disparar `rodada-pronta` quando o canvas do mini-mapa
     aparecer, e não encerrar o fluxo por uma única falha de geometria.
3. **Resolver: `UPSTREAM` sem retry.**
   - `src/resolver/resolver.ts` só re-tenta em `OVER_QUERY_LIMIT`. `UPSTREAM`
     (HTTP ≠ 200 ou shape ausente) falha na hora: 4/45 panos em 18/12.
   - Correção: 1–2 retries com backoff curto + jitter para `UPSTREAM`/`TIMEOUT`;
     logar status HTTP e motivo (`shape` vs `http`) para diagnóstico; considerar
     rota keyless alternativa como segundo caminho.
4. **Limites de sessão do humanizer não são aplicados.**
   - `SessaoHumanizada` (`src/core/humanizer.ts:445`) tem pausas de 15–45 s, pausa
     longa a cada 5 partidas, `maxDiario` e `maxDerrotasSeguidas` — mas não é
     importada por nenhum arquivo do host. `human.max_daily` chega no
     `human-config` e é ignorado.
   - Hoje o autoplay usa cooldown fixo (10 s no perfil `-Auto`) e teto de 6/h.
   - Correção: ligar `SessaoHumanizada` ao loop do host/autoplay (pausa sorteada
     entre partidas, pausa longa, limite diário efetivo).

### P1 — humanização (inclui as ideias levantadas na sessão)

5. **Movimento no Street View com controles reais.**
   - Hoje `#executarAcoesHumanas` (`src/host/node-cdp/host.ts:1346`) só faz 1–3
     ações sintéticas no centro da tela: zoom por `mouseWheel`, pan/drag em 4–6
     passos lineares. Não usa as setas de deslocamento, botões de zoom/bússola,
     teclado nem sai da tela.
   - Proposta: alternar entre (a) **setas de andar** para frente/trás no canvas do
     pano (detecção visual simples das setas ou projeção dos links do panorama),
     (b) **botões DOM** de zoom +/−, bússola e fullscreen (via `aria-label`),
     (c) teclado `W/S/A/D`/`+/-` como variante, sempre com trajetória Bézier até o
     controle, pausa e press de 60–140 ms; (d) 0–2 "caminhadas" curtas por rodada
     com paradas para "ler" a placa (zoom in → pausa → zoom out); (e) perfis:
     Move permite andar/pan/zoom, No Move só olhar/zoom, NMPZ nada.
   - Cuidado: não sair da cobertura nem perder o enquadramento antes de marcar o
     pino; limitar ações a uma janela de tempo antes do palpite.
6. **Palpites humanizados no mapa (em duas etapas).**
   - Ideia: às vezes clicar em 1–2 pontos próximos ao palpite (hesitação/exploração)
     e só depois fixar o pino final; às vezes clicar direto no ponto certo.
   - Implementação viável com o mini-mapa expandido: posicionar um pino
     "provisório" a X px/ km do alvo (ex.: 40–200 km, ou 15–60 px), pausar
     0,4–1,2 s, conferir e clicar no alvo final; o GUESS só sai depois do último
     clique. Sortear o comportamento por rodada (ex.: ~30% direto, ~50% um ajuste,
     ~20% dois ajustes), variar o tempo entre cliques e o zoom do mini-mapa, e
     opcionalmente arrastar o pino com micro-correção em vez de só clicar.
   - Guardrails: manter o ponto final exatamente no alvo humanizado (offset do
     `humanizer.ts`), nunca clicar fora do mapa e não gastar mais que ~2–4 s nessa
     etapa.
7. **Ritmo mais natural.**
   - Hoje o gate do mini-mapa (~4–5 s) e o atraso humano do Core (1,5–6 s) são
     sequenciais: `pano → guess` p50 ≈ 10 s. Sobrepor o atraso humano ao preparo do
     mini-mapa economiza ~2–4 s por rodada sem tirar humanização.
   - Cooldown entre partidas fixo (10 s) → sortear (ex.: 8–25 s, com pausa longa
     ocasional) reduz padrão de tempo constante.

### P2 — robustez, estado e diagnóstico

8. **Persistir estado do autoplay** (`partidas`, `vitorias/derrotas`, janela de 1 h,
   `sequenciaDerrotas`) em `data/autoplay-state.json`: hoje reiniciar o host zera
   os guardrails (ex.: `limite-hora`).
9. **Cliques do autoplay:** `decidirClicar` incrementa `cliques` e grava
   `ultimaAcaoEm` mesmo quando o clique falha; em falha, repetir com backoff e não
   contar a tentativa. Na tela de resultado o bot clicou `play-again` 3–4 vezes
   enquanto a tela não mudava — esperar a transição de rota/DOM antes de repetir.
10. **Observabilidade:** incluir no log do resolver o status HTTP/motivo do
    `UPSTREAM`; resumo de winrate e tempo por rodada no diagnóstico copiável;
    exercitar o kill switch `F9` ao vivo (ainda não testado, segundo o README).
11. **Testes de regressão:** cobrir retry do resolver, tolerância de boot (já
    adicionada), falha de clique sem consumir rate limit e o palpite em duas etapas.

## 4. Ordem sugerida

1. **Sprint 1 (confiabilidade):** flags de oclusão + retry/fallback de clique;
   retry de geometria/mini-mapa; retry `UPSTREAM`; persistência do autoplay.
2. **Sprint 2 (humanização):** controles reais do Street View + caminhadas;
   palpite em duas etapas no mapa; `SessaoHumanizada` ligada (pausas + `max_daily`).
3. **Sprint 3 (polimento):** sobreposição gate × atraso; telemetria local;
   testes de regressão e validação ao vivo em sessão longa.

## 5. Humanização do mini-mapa entregue (24/12/2026)

- **Gestos no mini-mapa:** em ~80% dos palpites o host dá zoom in suave no mapa
  (2–3 notches de wheel, `Input.dispatchMouseEvent` em passos de 55–100 ms) e
  faz um arrasto curto em Bezier (18–54 px) antes de fixar o pino
  (`planejarPalpiteHumano` → `GestoMapaHumano`; `#zoomMapaMiniMapa` /
  `#arrastarMapaMiniMapa` no host).
- **Reprojeção dinâmica:** o estado vivo do Google Maps (zoom/centro via React
  fiber no mundo principal do iframe) é lido antes e depois dos gestos; o alvo é
  projetado com `geoParaPixelMiniMapaTransformado` e o cursor é recalculado pela
  inversa `pixelParaGeoMiniMapaTransformado`. Sem estado vivo, os gestos são
  ignorados e vale a projeção calibrada.
- **Máscara terra/água (corrigida em 24/12 — bug de snap):** screenshot PNG do
  retângulo expandido via `Page.captureScreenshot` (sessão da página) + decoder
  próprio (`src/host/node-cdp/png.ts`, `node:zlib`); classificação de
  azul-oceano com limpeza de ruído isolado. **O clique final nunca é ajustado
  pela máscara** — o bug antigo desviava o pino para a terra mais próxima (até
  centenas de km em ilhas como Guam e Creta); cliques intermediários usam raio
  limitado de 110 px e são pulados se não houver terra. Se os gestos do mapa
  mudarem a projeção além do previsto, o alvo é re-projetado/clamped e os gestos
  são refeitos. Regressão: teste de Guam + testes de máscara reescritos
  (`alvo final intacto`).
- **Log/heatmap:** cada clique do mini-mapa sai em `auto-mapa-clique`
  (panoId, tipo, fx/fy normalizados, geo, `agua`, `ajustado`, pedido original) e
  nos arquivos `data/logs/mapa-cliques.jsonl` e `data/logs/mapa-heatmap.json`
  (grade 36×26, total de cliques e `totalAguaEvitada`).
- **Verificação:** `npm run build`, `build:core`, `build:ext`, `npm test`
  (209/209). Ao vivo: 5 rodadas com zoom 1→3 + arrasto, máscara disponível em
  todas, 2 cliques intermediários pedidos na água desviados para terra, heatmap
  com 9 cliques; autoplay 3 vitórias em 3 partidas na build nova.

## 6. Tierlist de próximos ganhos

**S — maior retorno**
- Persistir estado do autoplay (`data/autoplay-state.json`: partidas, V/D, janela
  de 1 h, sequência de derrotas) — reiniciar o host não zera mais guardrails.
- `SessaoHumanizada` de fato ligada (pausas entre rodadas, `max_daily`, curva de
  cansaço) — hoje o perfil `auto` só humaniza câmera/mapa, não o ritmo da sessão.

**A — confiabilidade**
- Retry/fallback de clique quando `Input.dispatchMouseEvent` expira (oclusão da
  janela) e `frame` curto no `Network.enable` dos frames filhos.
- Detecção de resultado da rodada no host (logar pontuação/distância do palpite
  vs. local real) para medir acurácia real do offset humano e alimentar o
  heatmap com erro por célula.

**B — polimento**
- Visualizador local do `mapa-heatmap.json` (HTML/overlay no mapa) e resumo de
  winrate/tempo por rodada no diagnóstico.
- Variação de gestos: às vezes só arrastar sem zoom, às vezes zoom-out antes do
  pino, e caminhada no Street View com passo variável (mais teclas/setas).
- Sessão longa (1 h+) em `docs/` para validar estabilidade do heatmap e ausência
  de cliques em água ao longo de centenas de rodadas.

## 7. Tierlist entregue e verificação ao vivo — sessão final (24/12/2026)

Toda a tierlist da seção 6 está implementada no build atual da árvore (mudanças
locais ainda sem commit). Verificação automática: `npm test` **247/247**,
`npm run build`, `npm run build:core`, `npm run build:ext` verdes;
`dist/core/core.js` = `extension/dist/core.js` (171.313 B, SHA-256
`9492B8CB…5264ADA`). Os testes cobrem a projeção transformada do
mini-mapa contra a calibração fixa (mapa vivo deslocado), a restauração de gesto
para o estado vivo inicial, o arredondamento de clique (`pixelCliqueEfetivo`) e
os presets **Legit**/**Auto-pin**/**Autoplay solo** (aliases `manual`/`recomendado`
em `aplicarPreset` e detecção por patch completo em `detectarPreset`).

### 7.1 O que foi entregue

| Item | Implementação | Flags / controles |
|---|---|---|
| Persistência do autoplay | `data/autoplay-state.json` (partidas, V/D/E, janela 1 h, sequência de derrotas, fase, cooldown, último resultado); restaura no boot e loga `autoplay-restore` (`src/core/autoplay.ts`, `src/host/node-cdp/host.ts`) | `--data-dir` |
| Sessão humanizada persistida | `data/sessao-humana.json` (pausas de 15–45 s, pausa longa a cada 5 partidas, `max_daily`, curva de cansaço, cooldown humanizado); `SessaoHumanizada` ligada ao loop; logs `sessao-restore`, `sessao-resultado`, `sessao-pausa`, `sessao-pausa-longa` | `human.max_daily`, `--data-dir` |
| Retry/fallback de clique | `Input.dispatchMouseEvent` com retry e fallback DOM (`#cliqueFallbackDom`) quando o CDP expira; falha não consome rate limit e aplica backoff (`tentativasFalha`, `bloqueioAteMs`); log `fallback:"dom"` | — |
| Resolver com retry | `UPSTREAM`/`TIMEOUT` ganham 1–2 retries com backoff curto + jitter; log de tentativa, status HTTP e motivo (`shape` vs `http`) (`src/resolver/resolver.ts`) | — |
| CUSTOM / emoji | Aba **CUSTOM** (8ª aba, 43 controles; padrão **off**): reagir a emojis do oponente no chat da partida espelhando/GG/aleatório; preset `autoplay-solo` e `-Auto` ligam `custom.on`; seleção de slot/hotkey no picker; guarda de segurança (`urgencia === "normal"`, `restanteS === null || > 6`, cooldown, ocupado) (`src/core/nucleo.ts`, `src/core/ui.ts`, `src/core/tela.ts`, `src/host/node-cdp/emoji.ts`, `host.ts`) | `--emoji-react`, `--emoji-mode espelhar|gg|aleatorio`, `--emoji-chance`, `--emoji-cooldown-s`, `--player-id` |
| Câmera viewer + gestos | Ações humanas no pano variadas (`scan360`, `zoom`, `drag`, `andar` com fallback pan suave), gestos de mapa (zoom/arrasto Bézier), reprojeção clampada e máscara água sem snap no alvo final (`src/core/humanizer.ts`, `src/host/node-cdp/host.ts`, `dom.ts`) | `--human`, `--human-profile` |
| Variedade de gestos | Perfis `move`/`nomove`/`nmpz`; plano por rodada mistura zoom/pan/drag/scan360; mapa às vezes só arrasta, às vezes zoom+arrasto; alvo intermediário só em terra firme | — |
| Telemetria | `data/logs/telemetria.jsonl` por rodada: pano, país, distância, pontuação, urgência (`pressa`/`normal`), duração do palpite, `oponentePalpitouMs`, resultado (`src/host/node-cdp/telemetry.ts`) | sempre ligado com `--autoplay`/resolve |
| Dashboard + heatmap | Servidor local do dashboard e resumo agregado (winrate, tempos, heatmap normalizado, cliques, autoplay) | `--dashboard-port <n>` |
| Snapshots | PNG + JSON por rodada/resultado/fim de partida, poda para 30 pares | `--snapshots` |
| Webhook | POST JSON em `erros-repetidos`, `autoplay-parada`, `host-erro` | `--webhook-url <url>` |
| Ponte local | HTTP em `127.0.0.1`: status/pausar/retomar/emoji com token, limite de taxa e log `ponte-acao`/`ponte-emoji` | `--bridge-port <n>`, `--bridge-token <t>` |
| Modo streamer | HUD, dica e painel somem via `cfg.streamer` preservado nos presets; host loga `streamer-config` | `--streamer` |
| Team Duels | Navegação/requeue e seleção de modo `team`, cobertura unitária de fluxos 2v2 (`tests/features.test.mts`) | `--autoplay-mode team` |
| Fila / resultado | `emFila` do WS segura requeue (`acao:"nada"`, `fase:"na-fila"`, `cooldownAteMs:0`); `resultado-antigo-boot` ignora tela de resultado anterior ao host; **novo:** tela `Failed to join the matchmaking` deixou de ser classificada como `fila` (`TEXTO_FALHA_FILA` em `src/core/tela.ts`, teste de regressão) | — |
| Arredondamento de clique | `pixelCliqueEfetivo` arredonda `x/y` fracionários para o inteiro que o Chromium entrega em `clientX/clientY`, eliminando o desvio de ~1 px no clique final (`src/host/node-cdp/dom.ts`, `host.ts`, regressão em `tests/dom.test.mts`) | — |
| UI/UX do painel e HUD | Redesenho “slate glass” em `src/core/ui.ts`: cartões de preset com subtítulo/descrição/check, switches, resumo da resolução, cartões de estatísticas do Autoplay, HUD/dica refinados, canvas do mapa com legenda, grupos básico/Avançado e kill switch em ícone de power. Controles do mapa viraram básicos (`resolver.basicos` em `nucleo.ts`): **15 controles visíveis / 28 ocultos** no modo básico (6 abas) e **43 controles / 8 abas** com “Avançado”; labels PT-BR claros, tooltips, keybinds, data-* e persistência preservados | `RShift`, `gg_core_cfg_v1` |
| Presets do painel | **Legit** (padrão / `-SomenteOverlay`: overlay + HUD + painel + resolvedor + mini-mapa; você marca e confirma o palpite, sem automação), **Auto-pin** (`-AutoPin`: auto-pin + GUESS + humanizer, sem autoplay/emojis) e **Autoplay solo** (`-Auto`/`iniciar-steam-auto.bat`: fila Quickplay solo 6/h + emojis CUSTOM); launcher padrão agora abre Legit; aliases legados `manual`/`recomendado` aceitos (`src/core/nucleo.ts`, `src/core/ui.ts`, `iniciar-steam.ps1`, `instalar.ps1`) | `RShift`, `-AutoPin`, `-SomenteOverlay`, `-Auto` |
| Dashboard redesenhado | HTML/CSS/JS inline com 8 KPIs, heatmap Web Mercator com legenda, desempenho por país, barras de urgência/tempo, autoplay com paradas, cliques no mapa (total/água/ajustados + últimos cliques) e rodadas com badges; SSR + `render()` ao vivo mantendo todos os IDs | `--dashboard-port <n>` |

Endpoints e formatos:

- Dashboard: `GET http://127.0.0.1:8765/` (HTML escuro gerado na hora, com
  KPIs, heatmap, tabelas, barras, autoplay, cliques e rodadas) e
  `GET http://127.0.0.1:8765/api/dados` (JSON com `telemetria`, `rodadas`,
  `heatmap`, `cliques`, `autoplay`). Também grava `data/dashboard.html`.
- Ponte: `POST http://127.0.0.1:8787/acao` com header `x-bridge-token: <token>`
  (ou `Authorization: Bearer <token>`) e corpo JSON
  `{"acao":"status"}`, `{"acao":"pausar"}`, `{"acao":"retomar"}` ou
  `{"acao":"emoji","emote":":gg:"}`. Resposta:
  `{"ok":true,"acao":"...","resultado":{...}}` (HTTP 200 mesmo quando a ação é
  recusada pela guarda, ex.: `resultado:{ok:false,motivo:"ocupado"}`).
- Webhook: `POST <webhook-url>` com corpo JSON
  `{"evento":"autoplay-parada","ts":"...","motivo":"...","estado":{...},"tela":"..."}`
  (também `erros-repetidos` e `host-erro`).
- Snapshots: `data/snapshots/snap-<AAAAMMDD-HHMMSS>-r<rodada>-<tipo>.png` +
  `.json` (tipos observados: `rodada`, `fim-partida`, `resultado`).

### 7.2 Verificação ao vivo (24/12/2026, UTC)

**Partidas Quickplay solo (6/6 vitórias):**

| Partida | Janela | Build | Resultado / destaques |
|---|---|---|---|
| 1–4 | 05:57–06:12 | builds anteriores da sessão | 4 vitórias; partida 2 teve o bug de água em Guam (1.854 km) e a 3 em Creta (431 km), ambos corrigidos depois; partida 4 venceu oponente que palpitava em ~9–10 s (telemetria `oponentePalpitouMs`), humanizer em `pressa` |
| 5 | 06:12:52–06:13:23 | build atual (host `06-12-35`) | Vitória restaurada com estado 4/4 do disco (`autoplay-restore ok`, `sessao-restore ok`): AU 23,0 m 5000 pts (`pressa`, dur 13,6 s, opon 6349 ms), CA 2.841,5 m 4992 pts (`pressa`, dur 13,9 s, opon 6200 ms); clique final exato (`ajustado:false`, cursor == alvo); `sessao-resultado` 5/5; pausa humanizada `pausaMs=169797` |
| 6 | 06:17:15–06:21:50 | build atual (mesmo host) | Vitória em 7 rodadas: BD 45,2 m 5000 (`pressa`, opon 10600 ms), LA 66,2 m 5000, KR 71,1 m 5000, DK 29,8 m 5000, BO 2.855,8 m 4992, SN 71,1 m 5000, US 56,2 m 5000; requeue antes veio do cooldown expirado 06:16:13; `sessao-resultado` 6/6 às 06:21:50; parada `limite-hora`; webhook `autoplay-parada` postado às 06:21:50.837 |

- `data/logs/telemetria.jsonl`: 23 rodadas registradas nas 6 partidas, todas
  `resultado:"vitoria"`.
- No host novo (`host-2026-12-24T06-12-35-610Z.jsonl`): 9 `auto-pin-execucao`
  executados, 9 `human-camera` (perfil `move`), 9 `humanizer`
  (`normal`=6, `pressa`=3), 9 cliques finais (`tipo:"alvo"`) com **0
  `ajustado:true`** — confirma ao vivo o fim do snap para água; 34 `human-acao`
  e gestos de mapa (`mapa-gesto`) registrados.
- Persistência: `data/autoplay-state.json` terminou
  `fase:"abortado", partidas:6, vitorias:6, motivoParada:"limite-hora"`;
  `data/sessao-humana.json` com `dia:"2026-12-24", partidas:6, vitorias:6`.
- Fila/resultado: `emFila` produziu `decisao acao:"nada" motivo:"aguardando
  matchmaking" tela:"fila"` (06:22:24 e 06:24:24); `resultado-antigo-boot` às
  06:22:23.299 não contabilizou a tela de resultado antiga.
- Observabilidade: dashboard respondeu 200 em `/` e `/api/dados`; snapshots
  podados para 30 pares (60 arquivos PNG+JSON); `mapa-heatmap.json` com 131
  cliques e 34 `totalAguaEvitada`; webhook local recebeu `erros-repetidos`
  (timeout `Network.enable` no boot) e `autoplay-parada`; ponte respondeu
  `status`/`pausar`/`retomar` OK.
- Streamer (host `06-27-24`, `--streamer --no-autoplay --duration-ms 16000`,
  `--data-dir`/`--log-dir` separados): log `streamer-config` com
  `efetivo:{hotkey:"RSHIFT",kill:"F9",stealth:true,streamer:true}`;
  `localStorage.gg_core_cfg_v1.cfg.streamer === true`; inspeção CDP com
  `DOM.getDocument({pierce:true})` no shadow root fechado mostrou
  `.gg-hud[data-hud]` `display: none;`, `.gg-dica` `display:none` e
  `.gg-panel` `display:none`.
- **Singleplayer / desafio diário (grátis, 5 rodadas):** validado com host
  isolado (`--no-autoplay --probe --no-auto-only-move --snapshots`). O bug do
  centro do mini-mapa deslocado no desafio diário (estado vivo
  `lat:11.9011825,lng:9.3360297` vs calibração `11.8144268,0.5744444`) fazia o
  pino cair longe: pré-correção 718 km/3.089 pts (ES), 806 km/2.912 pts (AU,
  pino no Mar de Coral em vez de Sunshine Coast) e 199 km/4.377 pts (PS), além
  de `auto-expandir` falhar em 12 s com `"mini-mapa colapsado sem GUESS visivel"`.
  Correção: `estadoMapaCalibracao` como base fixa, projeção/inversa transformada
  contra o estado vivo em `executarAutoPinNoDom` e `#registrarPreparoAuto`, gate
  de `#prepararRodadaAuto` aceitando colapsado sem GUESS visível, `estadoMapa` em
  `#depsAutoPin()`. Pós-correção ao vivo (rodada 5, pano
  `HeN5PZhQASWcGiH5x45PYw`, EC `-2.9014229,-79.0046890`): `auto-expandir` em
  759 ms, `auto-mapa-pronto` em 06:51:07.023, humanizer `move` com câmera
  (`pan,zoom,pan,drag`), mini-mapa (`zoom` 1→3 + `arrasto` dx -37/dy -29),
  máscara, 2 intermediários, alvo e GUESS; alvo/cursor `-2.913864,-79.013359`
  iguais, `ajustado:false`, resultado **18 km / 4.941 pts** (total 15.319). O
  resíduo de 18 km fica na ordem de 1 px do mini-mapa no zoom 3 (1 px ≈ 19,5 km);
  causa raiz confirmada nos logs: `Input.dispatchMouseEvent` com `x/y`
  fracionários chega ao DOM truncado em `clientX/clientY`. Corrigido por
  `pixelCliqueEfetivo` (arredondamento em `dom.ts`/`host.ts`, teste novo em
  `tests/dom.test.mts`); nova rodada singleplayer ao vivo não foi repetida após
  a correção (Daily concluído, `WORLD` exige assinatura, conta restrita no
  multiplayer). `single-data/dashboard.html` e `single-logs/mapa-heatmap.json`
  (11 cliques, 1 `totalAguaEvitada`) gerados no build anterior ao redesenho.
  `WORLD` do singleplayer exige assinatura e não foi testado.
- **F9 (kill switch) ao vivo:** `F9` via CDP (`keyDown`/`keyUp`, vk 120) no
  iframe com o jogo em foreground: antes `#gg-core-root` presente (`root:true`),
  depois `root:false`/`outerHTML` vazio; host sem erro até o encerramento.
- **UI/UX e dashboard (árvore atual):** painel/HUD redesenhados em
  `src/core/ui.ts` e dashboard em `dashboard.ts`; verificação por harness Edge
  headless (CDP) com screenshots de todas as abas/estados (HUD, presets, Legit,
  Auto-pin, Autoplay solo, Personalizado, parado, erro, streamer, mapa básico,
  mobile 540 px) e interação:
  Legit → `play/auto/human/custom = false`; Auto-pin → `play/custom = false`,
  `auto.pin/submit/human = true`; Autoplay solo → todos `true` (`max_hour=6`,
  `cooldown_s=10`); `setConfig({"custom.on":true})` fora do preset mostrou
  “Personalizado” sem card ativo; `setConfig({"map.zoom":4})`
  aplicado/persistido; “Avançado” + DIAG/CFG; `EVENTS: none`. Dry-run do
  launcher conferido: padrão (Legit) = `--port 9222 --no-onde`; `-AutoPin` soma
  `--auto-pin --auto-submit --human --human-profile auto`; `-Auto` soma fila
  solo/emojis; `-SomenteOverlay` é alias do Legit. Preview do dashboard gerado
  de `data/logs` (23 rodadas,
  20 países, 131 cliques, autoplay 6/6 = 100%, parada `limite-hora`) com 8 KPIs,
  20 países, 20 rodadas, 6 cliques recentes e heatInfo
  `cliques no mapa: 131 · máximo por célula: 4`. `npm test` **247/247**;
  `docs/img/steam-hud-painel.png` atualizado com captura do app Steam vivo.

### 7.3 Limitações e itens não verificados ao vivo

- **Conta restrita no multiplayer:** ao tentar reentrar na fila para o teste ao
  vivo de emoji, a página `/steam/quickplay/duels` passou a exibir “Your account
  has been restricted from Multiplayer until December 31 2026 due to indications
  of a breach of our community guidelines.” e o WS respondeu
  `MatchmakingFailed` de imediato (06:22:25 e 06:24:58; cliente reiniciado às
  06:26 e o aviso persistiu). Isso bloqueou o teste ao vivo de envio real de
  emoji, Team Duels e de novas partidas nesta sessão.
- **Emoji real:** a ponte chamou a ação `emoji` com a guarda ativa e recebeu
  HTTP 200 com `resultado.ok:false` (`ocupado` às 06:18:45 e 06:19:23;
  `sem-tempo` às 06:19:41); não houve `ponte-emoji ok:true` — o envio real de
  emoji no chat não foi confirmado ao vivo (código e testes unitários cobrem
  seleção de slot, modos e guardas).
- **Pré-aquecimento:** `planejarPreAquecimento` está coberto por testes, mas o
  log `pre-aquecimento` não apareceu em nenhum host ao vivo (o fluxo de clique
  em `play` do lobby não foi exercitado nessas runs).
- **Content protection:** o host/CDP não consegue ativar
  `setContentProtection(true)` do Electron; o modo streamer cobre HUD/painel,
  mas ocultar a janela de captura exige a chamada no processo principal do app.
- **Team Duels 2v2**: apenas testes unitários; não exercitado ao vivo. O **F9
  (kill switch)** foi exercitado ao vivo em 24/12/2026 (seção 7.2).
- **UI/UX pós-redesenho:** a interação completa do painel novo foi exercitada em
  harness Edge headless e capturada ao vivo no app Steam (tela home, painel
  aberto); um novo ciclo de partida ao vivo com o painel/HUD redesenhados não
  foi executado por causa da restrição da conta e do Daily já concluído.
- **Arredondamento de clique:** correção validada por teste unitário e pela
  causa raiz observada nos logs ao vivo; sem nova rodada singleplayer ao vivo
  após o patch (ver 7.2).
- `Failed to join the matchmaking` agora não é mais confundido com fila; a
  recuperação automática clicando em “Go back”/“Play again” não foi adicionada
  (a tela é tratada como desconhecida e o autoplay para com
  `tela-desconhecida`).

### 7.4 Distribuição v1.1.0 (release)

- **Instalador `.exe` criptografado** (`tools/build-installer.mjs` +
  `tools/installer/Instalador.cs`): payload = ZIP determinístico do release,
  cifrado em AES-256-CBC + HMAC-SHA256 (PBKDF2-HMAC-SHA256, 100.000 iterações;
  encrypt-then-MAC), embutido como recurso `payload.enc`; stub C# (C# 5, csc do
  .NET Framework 4.x) valida o HMAC em tempo constante antes de decifrar,
  bloqueia path traversal, extrai, confere `ARQUIVOS.sha256` e roda
  `instalar.ps1` com o Node embutido; opções `/silent`, `/dir`, `/no-shortcuts`
  e `/help`; atalhos padrão para Legit, Auto-pin, Autoplay e Extensão.
- **Node.js 24.15.0 portátil embutido** (`tools/node-portatil.mjs`): download
  oficial conferido por SHA-256 (`cc5149ea…0e62`), extração de `node.exe`
  (`3331e1ff…b4a5`, 91.694.408 B) para `node/node.exe`, incluído no ZIP;
  `iniciar-steam.ps1` e `instalar.ps1` usam o embutido primeiro (fallback
  Node ≥ 24 do PATH).
- **Launcher:** novo `iniciar-steam-autopin.bat`; `instalar.ps1 -Atalhos` cria
  4 atalhos; textos e versão 1.1.0; `iniciar-steam.ps1 -DryRun` mostra o Node
  usado; instalador em lote/verificador com varredura keyless ancorada na raiz
  do pacote (não pula mais arquivos do staging).
- Verificação completa em `docs/TESTES.md` §9 (exe silencioso/interativo/
  adulterado, dry-run sem Node no PATH, atalhos, ZIP com 58 arquivos;
  `npm test` **247/247**).
