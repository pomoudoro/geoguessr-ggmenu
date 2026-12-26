# Spike de injecao nativa no app Electron: in-process/CEF, MinHook/WebSocket e DLL (Fase 7)

Data: 25/12/2026. Escopo: avaliar, de forma isolada e somente com pesquisa
estatica, se vale a pena um caminho nativo (injetor DLL, MinHook, avaliacao
in-process) no cliente Steam para cobrir boot hook pre-CDP, captura de frames
WebSocket, `Fetch.enable`/metadados do Maps e input mais rapido, comparado ao
caminho atual CDP + extensao MV3. Nenhum injetor foi compilado, carregado ou
executado; o relatorio nao altera o pacote nem o runtime.

## Arquitetura observada (artefato instalado)

- `GeoGuessr.exe` tem 222.976.512 B, PE x64, `FileVersion` 1.1.0.0 e roda sobre
  **Electron** (Chromium embutido: `chrome_100_percent.pak`,
  `v8_context_snapshot.bin`, `snapshot_blob.bin`, `libEGL.dll`/`libGLESv2.dll`,
  `ffmpeg.dll`, `LICENSE.electron.txt`; nao ha `libcef.dll`).
- `resources/app.asar` (561.915 B, 10 arquivos) contem `dist/main.js`,
  `dist/preload.js` (4.193 B), `dist/renderer.js`, `index.html`, `koffi`
  (2.15.2) e `steam_api64.dll` (317.080 B, descompactado em
  `resources/app.asar.unpacked/redistributable_bin/win64/`). Ha tambem
  `resources/koffi/win32_x64/koffi.node` (3.190.272 B).
- A janela principal (`BrowserWindow`) carrega `index.html` local (`file://`)
  com `iframe#game-iframe`; `renderer.js` define o `src` do iframe para
  `<baseUrl>/<lang>/steam` (ex.: `https://www.geoguessr.com/pt/steam`) quando o
  `steamAPI` fica pronto. `webPreferences` tem `contextIsolation: true`,
  `preload: preload.js`, sessao Electron particionada e `devTools` habilitado
  somente em dev.
- Popup de OAuth: janela separada com `sandbox: true`,
  `nodeIntegration: false`, `contextIsolation: true` e allowlist de hosts;
  `Menu.setApplicationMenu(null)` no Windows.
- `preload.js` expoe `steamAPI` via `contextBridge` (ticket Steam, idioma do
  jogo, nome/lista de amigos, overlay, modo de exibicao, primeira execucao,
  versao) e o renderer faz ponte `postMessage` com o iframe; o processo
  principal carrega `steam_api64.dll` via `koffi` (FFI) e empacota Sentry SDK.
- A sessao Electron e por conta (`persist:<id>_v1`), limpa cookies no inicio e
  ajusta o cookie `_ncfa` para `SameSite=None; Secure`; o app aceita
  `--user-data-dir=` e switches Chromium (`in-process-gpu`,
  `disable-direct-composition`, `log-level=1`).
- Topologia esperada em runtime (nao instrumentada neste spike): processo
  principal Node/Electron; renderer local do wrapper; renderer(s) separados
  para o iframe `https://www.geoguessr.com` (site isolation/OOPIF); processos
  GPU, utility/network service e crashpad.
- Nenhum ticket, cookie, Steam ID, nome de conta ou de amigo foi copiado para
  este documento ou para logs; a inspecao foi leitura estatica em disco.

## Estado atual (implementado)

- O launcher abre o jogo com `--remote-debugging-port` (porta 9222 ou efemera
  via `-Porta 0`) e o host conecta via CDP em `127.0.0.1`.
- Boot hook: `Page.addScriptToEvaluateOnNewDocument` em todas as frames/workers
  (com auto-attach e fallback idempotente), `Runtime.addBinding`, hooks de
  WebSocket/fetch/XHR/`google.maps` (`src/host/hooks/`), `Fetch.enable` com
  allowlist, `ws-send` sintetico, screencast opcional, overlay/auto-pin/OCR.
- A extensao MV3 cobre o navegador e os clones com o mesmo bundle de hooks e
  `permissions: ["storage"]`.
- Limites conhecidos: a porta CDP local fica aberta enquanto o jogo roda e nao
  tem autenticacao propria; o host so instala o boot script depois de conectar
  (documentos ja carregados dependem do fallback de `Runtime.evaluate`); o
  `ws-send` sintetico ainda nao foi observado ao vivo (nao houve frame
  `ChatMessage`/`Emote` proprio nos logs, nao por falha de captura).

## Opcao A: avaliacao in-process via Electron/CEF (sem porta CDP)

O que daria:

- DLL no processo principal hookando `BrowserWindow`/`webContents` (ou
  `app.commandLine`/`session`) para chamar `executeJavaScript`/`webContents.debugger`
  internamente e instalar os hooks antes de qualquer script do iframe carregar
  (boot pre-CDP real), sem expor `--remote-debugging-port`.

Custos e riscos:

- O processo principal e Node/Electron empacotado; hookar modulos internos ou
  `require` exige offsets/wrappers por versao do Electron e quebra a cada
  atualizacao do app (a Steam atualiza `GeoGuessr.exe`/`app.asar` sem aviso).
- `webContents.debugger` por baixo ainda e CDP: o ganho de latencia de input/WS
  e pequeno ou nulo (hipotese, sem benchmark) e a manutencao do protocolo
  continua.
- Avaliacao em renderer (V8/Blink) e mais fragil: o isolamento de site manda o
  iframe do jogo para outro processo, o renderer e sandboxed e seria preciso
  lidar com versao do V8, pointer compression, locks de isolate e IPC entre
  varias frames.
- DLL nao assinada em processo de jogo: superficie de AV/EDR, risco de crash e
  Crashpad/Sentry; o pacote passaria a depender de binario nativo por versao
  de Windows/Electron.

## Opcao B: MinHook em WinHTTP/WebSocket

O que daria:

- Capturar ou enviar frames de WebSocket no nivel de rede (antes ou
  independente do JS da pagina) e possivelmente antecipar metadados/requisicoes
  HTTP.

Limites e custos:

- O Electron/Chromium no Windows usa a pilha propria `//net` com BoringSSL (TLS
  em processo), nao `winhttp.dll`, para WebSockets do jogo; o trafego passa pelo
  network service (processo utility separado, sandboxed) ou pelo renderer, com
  permessage-deflate e framing proprio.
- Hookar `ws2_32!send/recv/WSASend/WSARecv` veria TLS cifrado/HTTP2; hookar
  `SSL_read`/`SSL_write` ou estruturas internas do Chromium exigiria
  simbolos/pattern scanning sem PDB publico, repetido por processo e por versao
  do Chromium.
- Enviar frames sinteticos nesse nivel exigiria reconstruir mascara/framing/
  compressao e correlacionar conexao/topico, sem ganho sobre o `ws-send` atual
  (que ja valida allowlist observada e devolve ack).
- MinHook (MIT, x64) resolve os trampolins, mas nao o alvo: o custo real e a
  engenharia reversa continua de rede/TLS do Chromium a cada atualizacao.

## Opcao C: injecao de DLL no cliente Steam

Tecnicas comuns e o que cada uma custa:

- `CreateRemoteThread` + `LoadLibrary`: simples, porem heuristicamente muito
  visivel para AV/EDR e bloqueada/instavel em renderers sandboxed; exigiria
  timing por processo (main, renderer do wrapper, OOPIF do jogo, network
  service).
- Manual mapping/refletivo: reduz assinatura de modulo no disco, mas aumenta
  muito o custo de manutencao e a deteccao comportamental; inviavel para um
  pacote open-source auditavel.
- DLL proxying/sideload (ex.: `version.dll` na pasta do jogo): exige escrever
  em `Program Files (x86)` (elevacao), e sobrescrita/verificada em atualizacoes
  da Steam e sai do fluxo "baixar -> duplo clique -> jogar" sem admin.
- `AppInit_DLLs`/`SetWindowsHookEx`: globais/legados, elevados, afetam outros
  processos e tem deteccao ruidosa.
- Electron `--inspect` no processo principal: nao injeta DLL, mas expoe outra
  porta de depuracao Node (mesma classe de superficie que o CDP atual) e
  depende de alterar o comando de launch.
- Nao foram observados arquivos de anti-cheat de kernel (EAC/BattlEye/outros)
  na listagem da pasta do jogo (apenas runtime Electron/Steam); ainda assim,
  modulo nao assinado + thread remota e padrao classico de AV/EDR, e deteccao
  comportamental no servidor e risco separado. A contagem exata de
  processos/sandbox nao foi medida ao vivo.

## Comparativo

| Criterio | CDP atual (host + launcher) | Extensao MV3 | Nativo A (in-process) | Nativo B (MinHook WS) | Nativo C (DLL generico) |
|---|---|---|---|---|---|
| Boot hook pre-CDP | parcial (novos documentos; documento inicial via fallback) | sim (`document_start` no navegador) | sim | nao resolve JS | depende do alvo |
| Captura de WS/fetch | sim (hooks + Network/Fetch) | sim (main world) | sim (reusa hooks) | parcial/fragil (TLS/framing) | sim se avaliar JS |
| `ws-send` sintetico | sim (allowlist observada) | sim | sim | muito complexo | sim |
| Exposicao de porta local | porta CDP em `127.0.0.1` | nao | nao | nao | nao |
| Latencia de input | ja in-process via CDP (sem benchmark) | n/a | ganho nao medido | n/a | ganho nao medido |
| Manutencao por update | baixa (protocolo CDP estavel) | baixa | alta (Electron/internos) | muito alta (Chromium/BoringSSL) | alta (offsets/processos) |
| Superficie AV/EDR/SmartScreen | baixa (Node assinado + flags Chromium) | baixa | alta (DLL nao assinada) | alta | muito alta |
| Custo no pacote | +0 MB | +0 MB | +DLL nativa | +DLL/MinHook | +DLL/loader |
| Reversibilidade/fail-safe | alta (desliga com flag) | alta | baixa (crash derruba o jogo) | baixa | baixa |

## Recomendacao (Fase 7)

**No-go para injecao nativa no pacote padrao nesta fase.** Manter CDP + hooks
compartilhados + extensao MV3 + screencast opcional. O caminho atual ja cobre
boot hook (novas frames/workers), captura de WS/fetch/XHR, `Fetch.enable`,
`google.maps`/metadados e `ws-send` com allowlist; o que falta ao vivo e
validacao de jogo, nao uma lacuna que o nativo resolva sem trocar um risco
baixo (porta local + flags Chromium) por um risco alto (DLL nao assinada,
acoplamento a versao do Electron/Chromium, crash no processo do jogo,
manutencao por update da Steam). O spike fica como documento e nao gera
artefatos no ZIP/instalador.

Melhorias nao nativas que atacam os mesmos limites, se necessario:

- reduzir a janela pre-CDP no launcher (conectar/instalar hooks o mais cedo
  possivel depois que o CDP subir, ou reutilizar sessao ja aberta);
- porta CDP efemera/aleatoria por sessao (`-Porta 0`) para reduzir exposicao
  local, mantendo o bind em loopback;
- preferir `Fetch.enable`/hooks ja existentes antes de qualquer camada de rede.

## Condicoes para revisitar

- Se a Steam/GeoGuessr deixar de aceitar os switches de depuracao Chromium
  (`--remote-debugging-port`) ou bloquear CDP no build: reavaliar a Opcao A
  como pesquisa isolada, com gate por versao do app e fallback obrigatorio.
- Se houver evidencia medida de que eventos entre o boot do processo e o attach
  do host causam falhas reais de rodada: primeiro atacar no launcher/host; so
  considerar hook pre-CDP nativo se o ganho for demonstrado com dados.
- Se a latencia de `Input.dispatch*` for gargalo comprovado (ex.: p95 > 50 ms
  ou falha de clique recorrente): comparar com dispatch nativo em benchmark
  isolado antes de adotar.
- Se a captura de WS via hooks/CDP se mostrar incompleta contra o
  comportamento do servidor: estender Network/hooks; so entao estudar hook de
  BoringSSL, ainda fora do pacote padrao.
- Se surgir API oficial/estavel (Electron/Steam) para overlay/injecao:
  preferir a API suportada.
- Qualquer prototipo nativo futuro deve ficar em branch/artefato separado, x64,
  sem driver de kernel, sem ler ticket/cookie/credenciais, com code signing
  antes de qualquer distribuicao e teste offline antes de tocar no jogo.

## Validacao

- Inspecao estatica read-only do artefato instalado (PE, `resources/app.asar`,
  `app.asar.unpacked` e manifesto do asar); nenhum byte do jogo foi alterado.
- Nenhum injetor, DLL, MinHook ou hook de rede foi compilado/executado; nenhum
  teste ao vivo foi feito nesta fase; os testes unitarios/builds existentes nao
  mudam.
- Sem dados de conta/Steam/cookies/tickets em docs, logs ou commits; apenas
  metadados de arquitetura e tamanhos.
