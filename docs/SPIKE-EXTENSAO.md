# Spike da extensao MV3: `chrome.debugger` e `declarativeNetRequest` (Fase 5)

Data: 25/12/2026. Escopo: avaliar se a extensao MV3 deve pedir permissoes extras
(`debugger`, `declarativeNetRequest` ou `webRequest`) para paridade com o host
CDP nas Fases 1-2, mantendo o manifesto minimo e o comportamento keyless.

## Estado atual (implementado)

- `extension/dist/manifest.json` pede apenas `permissions: ["storage"]` e
  `host_permissions` para `www.geoguessr.com`, `maps.googleapis.com` (rota
  keyless do service worker) e os clones open-source (OpenGuessr, WorldGuessr,
  FreeGuessr, GuessWhereYouAre `.com`/`.info`, Geotastic).
- `main-hook.js` roda em `world: "MAIN"`, `run_at: "document_start"`,
  `all_frames: true` e instala o modulo compartilhado
  `src/host/hooks/nucleo.ts` (o mesmo do host): WebSocket completo (recebidos e
  enviados, URL sanitizada), fetch/XHR de respostas do jogo, `google.maps`
  (`maps.ts`), `ws-send` sintetico com allowlist observada e adaptadores de
  clones (URL, DOM via `MutationObserver`, recursos de `performance`, WS, API).
- `bridge.js` (ISOLATED, `document_end`) carrega `core.js`, encaminha eventos
  `pano`/`ws`/`api`/`mapa` ao Core (`entregarPano`/`entregarGameState`) e o
  pedido `ws-send` ao main hook; `sw.js` continua keyless e origin-agnostico
  (resolvedor via `maps.googleapis.com` + cache em `chrome.storage.local`).
- Paridade dos clones coberta contra os bundles reais
  (`tests/extension-adapters.test.mts`): nos 6 hosts de clone, o script main
  hook + bridge entrega panos de URL, DOM, `performance`, WS e fetch de API,
  alem de ack de `ws-send` e GameState.

## Opcao A: `chrome.debugger` (CDP na aba)

O que daria:

- `Fetch.enable`, `Network.getResponseBody`, `Page.addScriptToEvaluateOnNewDocument`
  e `Page.startScreencast` dentro do navegador, equivalentes ao caminho CDP do
  host (`--fetch-intercept`, `--screencast`), inclusive em respostas de rede que
  o hook de pagina nao ve (ex.: corpo de fetch iniciado em worker ou antes do
  content script).

Custos e riscos:

- Exige a permissao `"debugger"` no manifesto: aviso de instalacao mais forte
  ("pode ler e alterar dados em todos os sites" / faixa "esta depurando este
  navegador"), friccao na Chrome Web Store e confianca do usuario.
- Anexa um cliente CDP por aba (`chrome.debugger.attach`), conflita com o
  DevTools aberto ("Another debugger is already attached"), exige `tabs` ou
  eventos de navegacao para anexar cedo e pode ser desanexado pelo navegador
  sem aviso; o service worker MV3 precisa manter o estado e reanexar.
- O endpoint de depuracao da extensao nao e o mesmo WebSocket que o host ja
  usa; seriam dois caminhos de manutencao para as mesmas rotas.
- `Fetch.enable` no navegador expoe todas as requisicoes da aba ao service
  worker da extensao enquanto anexado; o ganho seria capturar corpos que os
  hooks de pagina ja cobrem via fetch/XHR + WS.

## Opcao B: `declarativeNetRequest` (DNR)

O que daria:

- Bloqueio declarativo de telemetria/trackers e, com `declarativeNetRequestWithHostAccess`,
  redirecionamento/alteracao de cabecalhos, paridade parcial com
  `--fetch-block-telemetry`/`--fetch-block-scripts`/`--fetch-rewrite` do host.

Limites:

- DNR nao le corpos de resposta: nao substitui `Fetch.enable`, extracao de
  metadados lat/lng/pais nem `ws-send`.
- Exige permissao `declarativeNetRequest` (ou variante com host access) e
  conjuntos de regras estaticos ou atualizacao via `updateDynamicRules`; o
  service worker teria que compilar a allowlist do host para regras DNR.
- O ganho real para o usuario da extensao e protecao contra trackers, nao
  paridade de overlay/resolucao de pano: o Core ja resolve pelo SW e os hooks
  ja capturam panos do jogo e dos clones.
- Aumenta a superficie de revisao do manifesto e o risco de bloquear por
  engano rotas do jogo/clones; os testes atuais garantem `permissions` igual a
  `["storage"]`.

## Opcao C: `webRequest` bloqueante

- `webRequestBlocking` so esta disponivel para extensoes com politica
  corporativa/instalacao forcada em MV3; nao e viavel para o fluxo
  "baixar -> duplo clique -> carregar sem compactacao".

## Recomendacao (Fase 5)

**No-go para permissoes extras nesta fase.** Manter `permissions: ["storage"]`
e o main world hook (`document_start`, todas as frames) + bridge + SW keyless.
A paridade de clones e `ws-send` foi fechada nos testes com os bundles reais;
`chrome.debugger` nao adiciona nada essencial para GeoGuessr/clones que o hook
de pagina ja nao observe, e `declarativeNetRequest` resolveria apenas bloqueio
de terceiros (fora do escopo do overlay) com custo de permissao e manutencao.

## Condicoes para revisitar

- Se aparecer um corpo de resposta relevante que so exista em worker/antes do
  `document_start` e que o hook de pagina nao consiga ler: reavaliar
  `chrome.debugger` como opt-in separado (`optional_permissions`) com aviso
  claro, nunca no manifesto base.
- Se o produto passar a oferecer bloqueio de telemetria no navegador como
  recurso proprio: usar `declarativeNetRequest` com regras estaticas e um
  teste de manifesto/allowlist dedicado (sem alterar as rotas do jogo).
- Screencast no navegador nao e necessario: o host CDP ja expoe
  `Page.startScreencast` (`--screencast`, default desligado) e a extensao usa
  OCR/IA apenas quando o host/extensao local fornece o frame; no navegador,
  `Page.captureScreenshot` do host ou o fluxo de OCR existente continuam.

## Validacao

- Nenhuma permissao ou arquivo de extensao foi alterado nesta fase; a garantia
  de manifesto minimo e verificada por `tests/extension-adapters.test.mts`
  (`manifest.permissions` exatamente `["storage"]`, `content_scripts` com 2
  entradas, artefatos em `extension/dist/build-manifest.json`).
- `chrome.debugger`/DNR nao foram executados ao vivo em navegador (avaliacao
  estatica de viabilidade); os bundles `main-hook.js`/`bridge.js` reais foram
  exercitados em sandbox VM nos testes de paridade dos clones.
