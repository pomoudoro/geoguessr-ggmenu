# GeoGuessr Menu

```text
  ____  _____   ___    ____  _   _  _____  ____   ____   ____      __  __  _____  _   _  _   _ 
 / ___|| ____| / _ \  / ___|| | | || ____|/ ___| / ___| |  _ \    |  \/  || ____|| \ | || | | |
| |  _ |  _|  | | | || |  _ | | | ||  _|  \___ \ \___ \ | |_) |   | |\/| ||  _|  |  \| || | | |
| |_| || |___ | |_| || |_| || |_| || |___  ___) | ___) ||  _ <    | |  | || |___ | |\  || |_| |
 \____||_____| \___/  \____| \___/ |_____||____/ |____/ |_| \_\   |_|  |_||_____||_| \_| \___/ 
```

**Overlay (HUD + painel) + resolvedor keyless + mini-mapa + AUTO-PIN/GUESS com mouse humanizado + Humanizer + Autoplay Quickplay** para **GeoGuessr Duels** — no app Steam (via CDP, sem injeção) e como extensão MV3 para navegadores Chromium (Chrome/Edge).

> **100% keyless** · sem API key · sem injeção · sem telemetria · zero admin · **PT/EN** · [English README](README.en.md)

| `408` testes unitários | `Node 24.15.0` portátil embutido | `Steam` app 3478870 | `Chrome/Edge` ≥ 116 |
|---|---|---|---|
| `node:test`, 0 fail | `node\node.exe` verificado por SHA-256 | host CDP + Core | extensão MV3 |

---

## Sumário

| | |
|---|---|
| [Baixe e rode (2 minutos)](#baixe-e-rode-2-minutos) | [Painel, HUD e atalhos](#painel-hud-e-atalhos) |
| [Diferenciais](#diferenciais) | [AUTO-PIN, GUESS e Humanizer](#auto-pin-guess-e-humanizer) |
| [O que faz](#o-que-faz) | [Autoplay Quickplay](#autoplay-quickplay) |
| [Onde roda e onde foi testado](#onde-roda-e-onde-foi-testado) | [Flags do host (avançado)](#flags-do-host-avançado) |
| [Requisitos](#requisitos) | [Onde foi testado](#onde-foi-testado) |
| [Instalação](#instalação) | [Checklist pós-instalação](#checklist-pós-instalação) |
| [Uso no Steam (GeoGuessr Duels)](#uso-no-steam-geoguessr-duels) | [Solução de problemas](#solução-de-problemas) |
| [Uso no navegador (extensão MV3)](#uso-no-navegador-extensão-mv3) | [Estrutura do projeto](#estrutura-do-projeto) · [Desenvolvimento](#desenvolvimento) |
| | [Privacidade e modo keyless](#privacidade-e-modo-keyless) · [Versão e integridade](#versão-e-integridade) |

---

## Baixe e rode (2 minutos)

```text
  baixar .exe  -->  duplo clique  -->  escolher a pasta  -->  atalhos na Area de Trabalho  -->  jogar
```

**Opção A — instalador `.exe` (recomendado; sem admin, sem instalar Node):**

1. Baixe `geoguessr-menu-v1.4.0-setup.exe` na página de Releases e dê duplo clique. (Binário sem assinatura comercial pode disparar o aviso do SmartScreen: “Mais informações” → “Executar assim mesmo”.)
2. O instalador pede a pasta (padrão `%LOCALAPPDATA%\GeoGuessrMenu`), decifra o payload em memória, extrai os arquivos, confere `ARQUIVOS.sha256`, cria os atalhos na Área de Trabalho (**Steam/Legit**, **Auto-pin**, **Autoplay**, **Autoplay legit** no build atual, **Extensão**) e roda a verificação com o Node 24 embutido.
3. Com a Steam aberta e logada, abra o jogo pelo atalho **GeoGuessr Menu (Steam)** (perfil **Legit**) ou escolha outro perfil na tabela abaixo. No jogo, `RShift` abre o painel.

Instalação silenciosa do `.exe` (para scripts): `geoguessr-menu-v1.4.0-setup.exe /silent /dir "C:\GeoGuessrMenu" /no-shortcuts` (veja `/help`).

**Opção B — ZIP portátil (sem instalador):**

1. Baixe `geoguessr-menu-v1.4.0.zip`, extraia em uma pasta (ex.: `C:\GeoGuessrMenu`) e rode `instalar.bat` (ou `instalar.bat -Verificar`). O Node 24 portátil já vai em `node\node.exe`.
2. Abra o jogo por um dos iniciadores (`iniciar-steam.bat`, `iniciar-steam-autopin.bat`, `iniciar-steam-auto.bat`, `iniciar-steam-auto-legit.bat`, `iniciar-steam-team.bat`, `iniciar-steam-nomove.bat` ou `iniciar-steam-nmpz.bat`).

Em qualquer opção, a dica de primeira sessão aparece no HUD por ~10 s (`RShift painel · F7 pausa · F9 desliga`) e o painel abre o **wizard de 3 cartões** (boas-vindas, detecção de Steam/jogo, atualização + helper da extensão). Pressione `RShift` para abrir o painel e escolher o preset (**Legit** / **Auto-pin** / **Autoplay solo** / **Competitivo** opt-in), o idioma (**PT/EN/ES/FR/DE** no cabeçalho), a aba **META** (tier list de 117 países, pistas, card do país e quiz offline) ou ligar “Avançado” para DIAG/CFG. O iniciador ainda autodetecta Steam/jogo, avisa quando há atualização e mostra um ícone na bandeja (`-SemTray` / `-SemUpdate` desligam).

> Prefere compilar do código? `npm ci && npm run build && npm run build:core && npm run build:ext && npm run empacotar && npm run build:installer` gera o ZIP e o `.exe` em `release/`.

### Checklist rápido

- [ ] Baixei o `.exe` (ou extraí o ZIP) e a pasta tem `iniciar-steam.bat`, `instalar.ps1` e `dist\host\node-cdp\cli.js`.
- [ ] `iniciar-steam.bat -DryRun` mostra o `GeoGuessr.exe` e o comando do host sem erro.
- [ ] Com a Steam aberta e logada, `iniciar-steam.bat` conecta e o HUD aparece no canto superior esquerdo.
- [ ] `RShift` abre o painel, `F3`/`F4` alternam resolver/HUD e `F9` é o kill switch.
- [ ] Escolhi o perfil: **Legit** (manual), **Auto-pin** (`-AutoPin`), **Autoplay solo** (`-Auto`), **Autoplay legit** (`-AutoLegit`), **Team** (`-Team`) ou **No Move/NMPZ** (`-NoMove`/`-NMPZ`).

| Painel + HUD no app Steam | Tela de resultado real | Extensão no Edge |
|---|---|---|
| ![Painel e HUD do GeoGuessr Menu sobre a tela de resultado do app Steam](docs/img/steam-hud-painel.png) | ![Tela de resultado do GeoGuessr Duels com VICTORY, Rating e botões](docs/img/steam-resultado.png) | ![HUD e painel da extensão MV3 no Edge sobre geoguessr.com](docs/img/extensao-edge-painel.png) |

---

## Diferenciais

- **Zero configuração**: o pacote traz Node.js 24 portátil (`node\node.exe`), `dist/` e a extensão já compilados; não precisa de `npm install`, Node no PATH, admin ou runtime extra. O `.exe` instala tudo em uma pasta do usuário e cria os atalhos.
- **100% keyless e sem telemetria**: nenhuma API key, nenhum servidor do projeto, nenhum dado sai da máquina; a rede é a rota pública `GetMetadata` do próprio GeoGuessr (com fallback keyless e cache local) e, só se você clicar em instalar, o download único do pacote opcional GeoCLIP (Hugging Face/jsDelivr). OCR e IA rodam 100% locais, offline.
- **Sem injeção no jogo**: o host usa apenas o CDP local (`127.0.0.1:9222`) do app Steam; a extensão MV3 roda com o mesmo `core.js` (mesmo SHA-256) no navegador.
- **Quatro presets prontos e honestos**: **Legit** (jogo normal: só overlay/HUD/painel/mini-mapa, zero automação), **Auto-pin** (marca + GUESS + humanizer), **Autoplay solo** (fila Quickplay + emojis, com **modo legit** opcional) e **Competitivo** (opt-in com confirmação: fila ranqueada Competitive Solo/Team, 3/h, cooldown 60 s, para após 3 derrotas; exige assinatura), com aliases para configs antigas e presets que não quebram ao mexer em mapa/atalhos.
- **Resolver robusto**: país e coordenadas por pano, cache por `panoId` com TTL, fallback para cache expirado (`confiança ×0.5`), retry com backoff+jitter para `UPSTREAM`/`TIMEOUT`, **rota keyless alternativa** (rota B → rota C `photometa/v1` → cache) e **single-flight por `panoId`** (chamadas concorrentes do mesmo pano compartilham uma única busca/cache/log), confiança e latência no HUD.
- **OCR local + modelo de país opcional (Etapa 4)**: OCR WASM embutido (`tesseract.js`, Apache-2.0, ~8,3 MB em `dist/ocr/`, línguas `eng+por`) lê placas/ruas/idioma do screenshot do pano sem rede; heurísticas de pistas (`core/pistas.ts`) cruzam placas, TLD, telefone, moeda, script e nomes de país. Pacote opcional **GeoCLIP** (~210 MB, ONNX q4 via onnxruntime-web, licença MIT/Apache-2.0) é instalado em 1 clique no hub, com SHA-256 fixo, inferência 100% local (~30 s CPU) e nunca é obrigatório.
- **Mini-mapa próprio**: projeção Web Mercator, marcador/linha/distância, zoom e estilos sem tiles externos, com máscara terra/água e preservação do alvo exato no clique final.
- **Humanização de verdade**: offset espacial por perfil (nunca 0 m), timing lognormal, mouse Bézier com overshoot, pressão variável, câmera (zoom/pan/drag/scan) e gestos no mini-mapa — com mãos humanas e correção de pixel para o clique cair onde foi resolvido.
- **Autoplay com guardrails**: fluxo completo Quickplay solo/team, resultado real, cooldown, requeue, teto por hora, parada por sequência de derrotas, pausa/retomada por F7, persistência de estado/sessão entre reinícios, aborto seguro em tela desconhecida/ranked e **modo legit** determinístico (cede 1 partida por ciclo), com perfis adaptados para Team Duels 2v2, No Move e NMPZ.
- **Observabilidade e hub local**: dashboard web sem dependências externas (KPIs, heatmap, países, autoplay, cliques e rodadas) com **central de controle** em `POST /api/hub` (iniciar/parar autoplay, pausar/retomar, preset/modo/legit/emoji/idioma, logs recentes, token/rate limit), telemetria JSONL por rodada, snapshots PNG+JSON, webhook e ponte HTTP local (status/pausar/retomar/emoji).
- **5 idiomas + Meta**: dicionário central (`src/core/i18n.ts` + catálogos ES/FR/DE), seletor de idioma no cabeçalho do painel (`cfg.lang`, padrão `pt`) e `--lang pt|en|es|fr|de` no host, HUD/presets/diagnóstico/onboarding traduzidos e aba **META** com 117 países (tiers S/A/B/C, placas, direção, paisagem, bollards, linhas e dica), busca local e quiz offline.
- **Onboarding e launcher (Etapa 5)**: wizard de primeira execução em 3 cartões (boas-vindas/atalhos, detecção de Steam/jogo, atualização + helper da extensão) persistido em `gg_core_onboarding_v1`; o iniciador detecta Steam/jogo via registry + `libraryfolders.vdf`, abre o Steam se estiver fechado, mostra aviso de atualização (cache local + GitHub, `-SemUpdate` desliga), roda ícone de bandeja com menu (painel, logs, helper da extensão, encerrar; `-SemTray` desliga) e o helper `extensao.bat` valida hashes, abre a pasta, copia o caminho, abre o navegador e orienta digitar `edge://extensions`/`chrome://extensions` na barra de endereços (páginas internas não abrem por linha de comando).
- **Extensão também nos clones open-source**: o main hook detecta `panoId` em OpenGuessr, WorldGuessr, FreeGuessr, GuessWhereYouAre (`.com`/`.info`) e Geotastic (URLs de tile/embed/wrapper, JSON de WS/API, DOM e recursos, sem rede e sem copiar API key de URL); bridge e service worker continuam keyless e origin-agnósticos. A paridade dos clones (URL/DOM/recurso/WS/fetch/`ws-send`) é exercitada contra os bundles reais `extension/dist/main-hook.js` e `bridge.js` em sandbox.
- **Hooks de main world e injeção profunda opcional (S-tier)**: boot script em todas as frames/workers (`--hooks`), `Fetch.enable` com allowlist explícita e fail-safe (`--fetch-intercept`), instrumentação `google.maps` com modo direto opt-in (`--maps-hook`, `--maps-direct`), envio sintético pelo WS do jogo (`--ws-send`, ações `ChatMessage`/`Emote` validadas por allowlist observada, com feedback transitório no HUD) e `ws-send` também no hub/ponte/extensão. O controle **Injeção profunda** (`cfg.injecao`, padrão ligado) na aba CFG, o checkbox do hub, `--injecao/--no-injecao` e `-SemInjecao` no iniciador desligam em runtime (ou já no boot) hooks/Fetch/ws-send sem parar overlay, auto-pin, resolução keyless, onboarding nem o fallback DOM; religar reinstala hooks/Fetch nas sessões ativas.
- **Screencast CDP opcional e paridade da extensão (S-tier, Fase 5)**: `--screencast` (default desligado) liga `Page.startScreencast` no host e usa o último frame PNG recente (recorte central memoizado, limite de idade e de bytes em memória, `Page.screencastFrameAck` em todo frame) como fonte de OCR/IA, caindo para `Page.captureScreenshot` com clip central quando não há frame fresco ou o formato é JPEG; `Page.stopScreencast` é enviado no detach, reconexão e encerramento. A extensão MV3 mantém `permissions: ["storage"]` e o main hook compartilhado nos clones; a viabilidade de `chrome.debugger`/`declarativeNetRequest` está registrada em [docs/SPIKE-EXTENSAO.md](docs/SPIKE-EXTENSAO.md) (sem permissões extras).
- **Card do país no HUD e quiz offline (S-tier, Fase 6)**: o card do país aparece no HUD quando o país é resolvido (`estado.resposta.pais`), com nome, tier, continente, placas, direção, paisagem, bollards, linhas de estrada e dica de ouro nos 5 idiomas; fica oculto e limpo quando o HUD está desligado, no modo streamer, após o kill switch, com `cfg.card` desligado ou para país fora da tier list. A tier list (`src/core/tierlist.ts`) foi ampliada de 42 para **117 países**, alinhada por id a todos os países de `src/core/pistas.ts` (tiers S 11, A 36, B 59, C 11) mantendo as 42 entradas e textos PT/EN originais, com `paisMetaPorId` tolerante a caixa/espaços. O quiz offline na aba **META** tem modo múltipla escolha (4 opções) e flashcard (revelar), campos dica/paisagem/placas/bollards/linhas/aleatória, placar/acertos/sequência/melhor em memória, atalhos `1`–`4`/`Enter`/`Espaço` (só com o painel aberto na aba META e fora de campos de texto), sem rede e sem dependências; a lógica pura (`criarEstadoQuiz`, `gerarPerguntaQuiz`, `verificarRespostaQuiz`, `atualizarPlacarQuiz`, `sortearPaisQuiz`) aceita RNG injetável. O card é controlável por `cfg.card` (padrão ligado) na aba CFG, checkbox do hub, `--card/--no-card` e `-SemCard` no iniciador.
- **Spike de injeção nativa isolado (S-tier, Fase 7)**: [docs/SPIKE-NATIVO.md](docs/SPIKE-NATIVO.md) registra a avaliação estática do cliente Steam (`GeoGuessr.exe` x64 sobre Electron, `resources/app.asar`, `webPreferences`, iframe do jogo, popup OAuth, `steam_api64.dll` via `koffi`) e compara o caminho atual (CDP + extensão MV3) com avaliação in-process/CEF, MinHook em WinHTTP/WebSocket e injeção de DLL (`CreateRemoteThread`/manual map/proxy/`AppInit_DLLs`/`--inspect`). Recomendação **no-go** para injeção nativa no pacote padrão nesta fase, com condições para revisitar; nenhum injetor/DLL/MinHook foi compilado ou executado e o relatório fica fora do ZIP/instalador.
- **Modo streamer e kill switch**: `--streamer` esconde HUD/painel/dica; `F9` derruba o overlay e para a operação na hora.
- **Distribuição verificável**: ZIP determinístico com `ARQUIVOS.sha256` e instalador `.exe` com payload cifrado em **AES-256-CBC + HMAC-SHA256** (PBKDF2-HMAC-SHA256, 100 mil iterações), decifrado só em memória após validar o HMAC; os hashes do ZIP e do `.exe` acompanham os anexos da release.
- **Qualidade**: 408 testes unitários (`node:test`, 407 pass + 1 opcional skipped), builds TypeScript/esbuild, CI no GitHub Actions (testes, builds, paridade `core.js`, guarda keyless/browser-safe), validação do menu e verificação ao vivo registrada em [docs/TESTES.md](docs/TESTES.md).

---

## O que faz

- **HUD do pano**: mostra ID do pano, rodada, país, coordenadas, distância até o palpite, fonte e tempo de resolução (linha 1/2 no canto superior esquerdo).
- **Painel GG (RShift)**: visual escuro “slate glass” com presets em cartões (**Legit**, **Auto-pin**, **Autoplay solo**, **Competitivo**) com subtítulo e marca de ativo, seletor de idioma **PT/EN/ES/FR/DE** no cabeçalho, cabeçalho com estado real + **Pausar/Retomar** + kill switch, 5 blocos (Resolver / AUTO / Humanizer / Autoplay / CUSTOM) com switches e agrupamento básico/Avançado. Sem “Avançado” ficam 15 controles essenciais (inclui Marcador, Linha do palpite, Distância, Zoom e Estilo do mapa) e 7 abas (com **META**); “Avançado” revela os 60 controles (56 editáveis + 4 botões) e as 9 abas (`DIAG`/`CFG`) — preferências salvas em `localStorage` (`gg_core_cfg_v1`).
- **Idiomas PT/EN/ES/FR/DE**: tudo no painel, HUD, presets, tooltips, onboarding e diagnóstico pode ser exibido em português (padrão), inglês, espanhol, francês ou alemão pelo seletor no cabeçalho (`cfg.lang`) ou por `--lang`; dados e ids existentes não mudam.
- **Meta (tier list), card do país e quiz offline**: aba **META** com 117 países em tiers **S/A/B/C**, placas, lado de direção, paisagem, bollards, linhas de estrada e dica; busca local em PT ou EN (sem acentos, por qualquer campo), filtro por tier e quiz offline (múltipla escolha ou flashcard), sem rede. O card do país no HUD mostra tier, continente, pistas e dica do país resolvido (controlado por `cfg.card`, padrão ligado).
- **Resolver keyless**: descobre país e coordenadas aproximadas do pano atual pela rota pública `GetMetadata` (sem API key). Se a rota B esgotar os retries, o resolver tenta uma vez a rota C keyless (`GetMetadata` em `/photometa/v1`, `rota: "b"|"c"` no log) e grava o acerto no cache (`fonte:"keyless-rpc"`, confiança 0.9, replay offline nos testes). Fonte de rede: `keyless-rpc`; existe também a fonte `manual`. Cache local por `panoId` com TTL configurável, fallback de cache expirado com confiança ×0.5, retry com backoff+jitter para `UPSTREAM`/`TIMEOUT`, single-flight por `panoId` e log de status/motivo.
- **OCR local e pistas**: com `--ocr` (ou **OCR on** no hub), o host captura o pano (recorte central, timeouts curtos e fallback sem recorte) e entrega o texto reconhecido ao Core (`entregarPistas`), que extrai placas, DDI, moeda, TLD, alfabeto e nomes de país com centróides (115 países) e mostra cartões **OCR** e **IA** na aba de localização do painel. O OCR é opcional e nunca bloqueia o fluxo do pano.
- **Modelo de país local (IA)**: com `--ia` e o pacote **GeoCLIP** instalado pelo hub (**Instalar GeoCLIP (~210 MB)**), o host roda o modelo ONNX local sobre o mesmo screenshot, entrega top-3 coordenadas/país ao Core (`entregarIa`) e registra `ia` no log (sem texto/imagem do pano). O download valida tamanho e SHA-256 de cada arquivo em staging `.parcial` atômico; `Remover GeoCLIP` apaga o pacote.
- **Mapa local**: marcador do pano, marcador do palpite, linha entre eles, distância (haversine) e projeção Web Mercator — sem tiles externos.
- **AUTO-PIN + GUESS**: marca o palpite no mapa e (opcionalmente) clica em GUESS; por padrão só age em rodadas de movimento (`auto.only_move`). Clique com retry e fallback DOM quando o CDP expira; backoff sem consumir rate limit.
- **Humanizer**: offset espacial realista por perfil (nunca 0 m; cauda rara de 0,5–3 km), atraso lognormal 1,5–6 s, mouse Bézier com overshoot/micro-pausas, pressão 60–140 ms, câmera variada (`zoom`, `drag`, `scan360`, `andar` com fallback) e gestos no mini-mapa (zoom/arrasto) com máscara terra/água — o clique final **nunca** é desviado pela máscara.
- **Autoplay Quickplay**: joga sozinho a fila solo (ou team): abre Quickplay → seleciona modo → lobby → PLAY → confirma ready/rejoin → partida → tela de resultado → cooldown → “Play again”. Persiste estado (`data/autoplay-state.json`) e sessão humanizada (`data/sessao-humana.json`) entre reinícios, faz pré-aquecimento, respeita `emFila` do WS, ignora resultado anterior ao boot, tem teto por hora, cooldown, parada por derrotas, pausa/retomada por F7 e aborto seguro em tela desconhecida/ranked. O **modo legit** (solo) cede 1 partida por ciclo (padrão: a cada 3 vitórias) trocando o alvo por um ponto a 1.500–4.500 km do local real, mantendo humanizer, mouse e o clique final em GUESS; os perfis `-Team`, `-NoMove` e `-NMPZ` adaptam fila e humanizer.
- **CUSTOM / emojis no chat**: aba **CUSTOM** (padrão desligado; preset **Autoplay solo** e `-Auto` ligam) reage a emojis do oponente no chat da partida (espelhar, GG ou aleatório) com cooldown e guarda de segurança; seleção de slot/hotkey no picker.
- **Observabilidade local e hub**: telemetria por rodada (`data/logs/telemetria.jsonl`), dashboard escuro em `http://127.0.0.1:8765/` (KPIs, heatmap Web Mercator, desempenho por país, urgência/tempo, autoplay, cliques no mapa e rodadas) com **central de controle** (autoplay on/off, pausar/retomar, preset/modo/legit/emoji/idioma, logs e status ao vivo via `POST /api/hub`), snapshots PNG+JSON por rodada, webhook opcional e ponte HTTP local (`127.0.0.1:8787`) para status/pausar/retomar/emoji.
- **Modo streamer** (`--streamer`): esconde HUD, dica e painel da tela do jogo.
- **Extensão MV3 para navegador**: empacota o mesmo Core + um service worker que resolve panos de forma keyless e um bridge que detecta o `panoId` na página do GeoGuessr (e, via adapters no main hook, em OpenGuessr, WorldGuessr, FreeGuessr e Geotastic).

---

## Onde roda e onde foi testado

| Ambiente | Como roda | Status |
|---|---|---|
| **GeoGuessr Duels (Steam, app `3478870`, Windows)** | App aberto com `--remote-debugging-port=9222`; host Node (`dist/host/node-cdp/cli.js`) conecta via CDP e injeta o Core | **Suportado e testado ao vivo** — 5 runs de autoplay em 2026-12-17, sessão de 24/12/2026 e sessões de 25–26/12/2026 ([docs/TESTES.md](docs/TESTES.md) §25–§26) |
| **Navegador Chrome/Edge ≥ 116 (extensão MV3)** | Carregar `extension/dist` sem compactação em `edge://extensions` / `chrome://extensions` | **Testado ao vivo em Edge 159** (17/12 e 26/12/2026): Core/hooks nos 6 domínios, shadow DOM fechado, onboarding/painel e adapter FreeGuessr com wrapper sintético keyless (`keyless-rpc`, JP); **partida autenticada no navegador não exercitada** (exige login/captcha) — §26 |
| **Team Duels 2v2** | `--autoplay-mode team` / `-Team` / `iniciar-steam-team.bat` / controle `play.mode` | Implementado e coberto por testes unitários; **validado ao vivo em 24/12/2026** (partida 2v2 completa, troca de teammate e overlay de resultado) |
| **Daily Challenge (autoplay)** | `--autoplay-mode daily` / `-Daily` / `iniciar-steam-daily.bat` / controle `play.mode` | Implementado e coberto por testes unitários; **validado ao vivo em 24/12/2026** (joga as 5 rodadas e para com `daily-concluido`) |
| **Competitive Duels (opt-in)** | `--autoplay-mode competitive` / controle `play.mode` | Implementado e coberto por testes unitários; **validado ao vivo em 24/12/2026** (placement de 3 duelos, `PLAY NEXT DUEL`, telas de liga `liga`/`competitive-liga`); em 26/12/2026 a conta free mostrou `SUBSCRIBE TO PLAY` na rota competitiva e os guards `modo-ranked`/`competitive-liga` + preset foram validados ao vivo — §26 |
| **No Move / NMPZ** | `-NoMove` / `-NMPZ` ou `--human-profile nomove\|nmpz --no-auto-only-move` | **Validado ao vivo em 26/12/2026**: 1 partida Quickplay solo vencida em cada (3 rodadas; 3,1–10,2 km e 4.916–4.994 pts), perfil `nomove` sem drag/scan360/andar e `nmpz` sem ações de câmera; fallback DOM — §26 |
| **Modo legit** | `-AutoLegit` / `--autoplay-legit` / controle `play.legit` | **Validado ao vivo em 26/12/2026** (Quickplay solo, `legit_mode:"partidas"`, `legit_cada:2`): 1 vitória + 1 partida cedida com 2 palpites errados (861/1147 pts) e reset do ciclo — §26 |
| **i18n PT/EN, aba META, card do país e hub local (v1.2.0 + Fase 6)** | Seletor de idioma no painel (`cfg.lang`), 117 países na aba META + quiz offline, card do país no HUD (`cfg.card`), `POST /api/hub` + central no dashboard | Implementados e cobertos por testes unitários/HTTP (262 testes na v1.2.0; card e quiz cobertos por DOM falso e bundle na Fase 6) e verificados ao vivo no app Steam em 25–26/12/2026 ([docs/TESTES.md](docs/TESTES.md) §25) |
| **Spike de injeção nativa (Fase 7)** | Relatório estático do app Electron/Chromium e comparativo CDP + extensão × in-process/CEF × MinHook × DLL | Concluído como documento ([docs/SPIKE-NATIVO.md](docs/SPIKE-NATIVO.md)); nenhum injetor compilado/executado; recomendação no-go mantida |
| **Etapa 5 (PT/EN/ES/FR/DE, onboarding 3 cartões, tray, preset Competitivo, extensão clones)** | Seletor de idioma / `--lang`, wizard `gg_core_onboarding_v1`, iniciador com autodetecção/tray/aviso de update, preset `competitive` com confirmação, adapters OpenGuessr/WorldGuessr/FreeGuessr/Geotastic | Implementados e cobertos por testes unitários/estáticos; **onboarding em perfil limpo, tray (ícone/menu/ações) e helper `extensao.bat` validados ao vivo em 26/12/2026**; adapter de clone validado em Edge real só com wrapper sintético; **Competitive/ranqueado limitado por assinatura** — [docs/TESTES.md](docs/TESTES.md) §15, §25 e §26 |
| **Kill switch (F9)** | `matar()` no Core | Implementado e coberto por testes unitários; **exercitado ao vivo em 24/12/2026** (CDP F9 no desafio diário: `#gg-core-root` removido, `root:false`) |
| **Linux / macOS** | Apenas o host Node e o Core são portáteis; os instaladores `.bat`/`.ps1` são só para Windows | Não testado fora do Windows |

**Destaques do playtest ao vivo (Steam, 2026-12-17 e 24/12/2026):**

- 5 runs de autoplay em 2026-12-17: **13 partidas Quickplay solo concluídas, 13 vitórias, 0 derrotas**; mais 1 vitória na primeira run antes do parser de resultado.
- Sessão de 24/12/2026 no build atual: **6 partidas Quickplay solo, 6 vitórias**, 23 rodadas com telemetria, persistência, snapshot, dashboard, webhook, ponte e modo streamer verificados.
- **Desafio diário singleplayer** validado ao vivo após corrigir o centro do mini-mapa (18 km / 4.941 pts; antes 806 / 199 km); o resíduo de 18 km foi rastreado até o truncamento de `clientX/clientY` no CDP e corrigido por arredondamento (`pixelCliqueEfetivo`; coberto por testes, sem nova rodada ao vivo).
- **F9 (kill switch)** exercitado ao vivo; **UI/UX e dashboard** redesenhados e verificados em harness Edge headless.
- **Autoplay dos modos grátis (24/12/2026):** Quickplay solo 3/3 vitórias; Team Duels 2v2 completo (troca de teammate e correção do overlay de resultado sobre "Waiting for teammate"); Daily Challenge até `daily-concluido`; Competitive opt-in com placement de 3 duelos, `PLAY NEXT DUEL`, `JOIN DIVISION`/`CONTINUE` e parada `competitive-liga`; setas do Street View com ponto de clique validado no path (`elementFromPoint` + `getPointAtLength`/`getScreenCTM`) e ação humanizada `andar`.
- **Verificação ao vivo complementar (26/12/2026):** instalador silencioso + upgrade preservando dados, extensão MV3 em Edge 159 real (6 domínios + adapter sintético), onboarding em perfil limpo, modo legit (1 vitória + 1 partida cedida), No Move e NMPZ (1 vitória em cada), GeoCLIP instalado + inferência ao vivo (com OCR em paralelo), limites reais de Competitive (paywall) e tray/helper exercitados com cliques reais; resumo e limites em [docs/TESTES.md](docs/TESTES.md) §26–§27.
- Demais detalhes em [docs/TESTES.md](docs/TESTES.md) §8, §10, §11 e §25–§27 e [docs/MELHORIAS.md](docs/MELHORIAS.md) §7.

---

## Requisitos

- Windows 10/11 (x64).
- **GeoGuessr Duels** instalado pela Steam (caminho padrão `C:\Program Files (x86)\Steam\steamapps\common\GeoGuessr Duels\GeoGuessr.exe`; outro caminho pode ser passado com `-Jogo`).
- Cliente **Steam aberto e logado** na conta do jogo.
- Para a extensão: Chrome, Edge ou outro navegador Chromium ≥ 116.
- **Node.js não é necessário para o usuário final**: o pacote inclui `node\node.exe` (Node 24.15.0 portátil, verificado por SHA-256). Node 24 no PATH só é usado como fallback se o embutido faltar, e é obrigatório apenas para desenvolvimento/testes (`npm`).

O pacote da release **não precisa de `npm install`**: `dist/`, `extension/dist/` e `node/node.exe` já vão prontos. O instalador `.exe` usa apenas o .NET Framework 4.x e o Windows PowerShell, ambos nativos do Windows 10/11; não precisa de admin.

---

## Instalação

### Opção A — instalador `.exe` criptografado

Baixe `geoguessr-menu-v1.4.0-setup.exe` na release e dê duplo clique (ou rode no terminal):

```bat
geoguessr-menu-v1.4.0-setup.exe
geoguessr-menu-v1.4.0-setup.exe /silent /dir "C:\GeoGuessrMenu" /no-shortcuts
geoguessr-menu-v1.4.0-setup.exe /help
```

O que o `.exe` faz:

1. lê o payload embutido (`payload.enc`, ZIP do release cifrado em AES-256-CBC + HMAC-SHA256, chaves derivadas por PBKDF2-HMAC-SHA256, 100.000 iterações) e **valida o HMAC antes de decifrar** — payload adulterado/corrompido aborta com erro e código 1;
2. pergunta a pasta de destino (padrão `%LOCALAPPDATA%\GeoGuessrMenu`; `%VAR%` e `~` não são expandidos, use caminho completo ou relativo), preservando `data/logs`, `data/cache` e estado em atualizações;
3. extrai os arquivos, confere todos os hashes de `ARQUIVOS.sha256` (contagem no `ARQUIVOS.sha256` do pacote) e roda `instalar.ps1` com o Node embutido;
4. por padrão cria os atalhos na Área de Trabalho: **GeoGuessr Menu (Steam)** → Legit, **(Auto-pin)**, **(Autoplay)**, **(Autoplay legit)** e **(Extensão)** (`/no-shortcuts` desliga; `/silent` não pergunta nada);
5. imprime os caminhos dos iniciadores e aguarda Enter (exceto `/silent`).

O `.exe` não é assinado com certificado comercial; o SmartScreen pode exibir “Windows protegeu seu PC”. Clique em “Mais informações” → “Executar assim mesmo” ou use a Opção B e confira os hashes.

### Opção B — ZIP portátil

Baixe `geoguessr-menu-v1.4.0.zip`, extraia em uma pasta qualquer (ex.: `C:\GeoGuessrMenu`) e dê duplo clique em:

```bat
instalar.bat
```

O `instalar.bat` chama `instalar.ps1` (sem exigir admin) e:

1. confere Node.js ≥ 24 — prioriza o `node\node.exe` embutido, com fallback para o `PATH` — e PowerShell;
2. confere os arquivos essenciais (`dist/core/*`, `dist/host/node-cdp/cli.js`, `extension/dist/*`, `data/selectors.json`, `iniciar-steam*.bat`, `README.md`);
3. roda `node dist/host/node-cdp/cli.js --help`;
4. confere os hashes de `extension/dist/build-manifest.json`;
5. faz uma varredura keyless básica (procura padrão `AIza...` em `.js/.json/.ts`);
6. imprime `RESULTADO: OK` e as opções de início.

Opções do instalador:

```bat
instalar.bat -Verificar
instalar.bat -Atalhos     rem cria atalhos na Area de Trabalho (Steam, Auto-pin, Autoplay, Autoplay legit, Extensao)
instalar.bat -Extensao    rem valida hashes, abre a pasta extension\dist, copia o caminho e abre o navegador (digite edge://extensions ou chrome://extensions)
instalar.bat -SemPausa    rem nao aguarda Enter ao final
```

- `-Verificar`: só verifica o ambiente e os arquivos, sem pausa e sem abrir nada.

Alternativa manual: com o ZIP extraído, rode `node\node.exe dist\host\node-cdp\cli.js --help` ou `iniciar-steam.bat -DryRun` dentro da pasta.

---

## Uso no Steam (GeoGuessr Duels)

### 1. Iniciar

```text
  +--------------------------+       +-------------------------+       +-------------------------------+
  |  iniciar-steam.bat       |       |  Auto-pin               |       |  Autoplay Quickplay           |
  |  Legit (padrao, manual)  |  -->  |  -AutoPin               |  -->  |  -Auto / -AutoLegit / -Team   |
  |  so overlay + HUD        |       |  -NoMove / -NMPZ        |       |  solo . team . legit . emojis |
  +--------------------------+       +-------------------------+       +-------------------------------+
```

Feche o GeoGuessr antes (ou deixe o iniciador abrir por você) e use um dos atalhos:

| Script | Perfil |
|---|---|
| `iniciar-steam.bat` | **Padrão / Legit**: overlay + HUD + painel + resolvedor keyless + mini-mapa (`--port 9222 --no-onde`). Você joga normalmente, marca e confirma o palpite — sem auto-pin, humanizer, autoplay ou emojis. |
| `iniciar-steam-autopin.bat` | **Auto-pin** (atalho direto): igual a `iniciar-steam.bat -AutoPin` + `--auto-pin --auto-submit --human --human-profile auto` (sem autoplay/emojis). O Core marca o palpite e clica GUESS nas rodadas em que age. |
| `iniciar-steam.bat -AutoPin` | Mesmo perfil **Auto-pin** pelo iniciador principal. |
| `iniciar-steam-auto.bat` | **Autoplay solo**: Auto-pin + fila Quickplay solo + emojis CUSTOM: `--auto-pin --auto-submit --human --human-profile auto --probe --autoplay --autoplay-mode solo --autoplay-requeue --autoplay-cooldown-s 10 --autoplay-max-hour 6 --autoplay-max-loss 3 --emoji-react --emoji-mode espelhar --emoji-cooldown-s 20`. |
| `iniciar-steam-auto-legit.bat` | **Autoplay solo + modo legit**: igual ao `-Auto` + `--autoplay-legit --autoplay-legit-mode vitorias --autoplay-legit-cada 3` (ou `-AutoLegit -AutoLegitMode partidas -AutoLegitCada 5`). Cede 1 partida por ciclo com palpites a 1.500–4.500 km; humanizer/mouse/GUESS normais. |
| `iniciar-steam-team.bat` | **Autoplay Team Duels 2v2**: igual ao `-Auto` com `--autoplay-mode team` (o modo legit não age no Team; emojis CUSTOM ligados). |
| `iniciar-steam-daily.bat` | **Autoplay Daily Challenge grátis**: igual ao `-Auto` com `--autoplay-mode daily`; joga as 5 rodadas do dia e para ao concluir. |
| `iniciar-steam-nomove.bat` | **Auto-pin No Move**: `--auto-pin --auto-submit --human --human-profile nomove --no-auto-only-move`; some `-Auto`, `-AutoLegit` ou `-Team` para incluir a fila. |
| `iniciar-steam-nmpz.bat` | **Auto-pin NMPZ**: `--auto-pin --auto-submit --human --human-profile nmpz --no-auto-only-move`; some `-Auto`, `-AutoLegit` ou `-Team` para incluir a fila. |
| `iniciar-steam.bat -SomenteOverlay` | Alias de compatibilidade do perfil padrão **Legit** (não arma auto-pin/human). |
| `iniciar-steam.bat -Auto` | Igual ao `iniciar-steam-auto.bat`. |
| `iniciar-steam.bat -AutoLegit` | Igual ao `iniciar-steam-auto-legit.bat` (aceita `-AutoLegitMode vitorias\|partidas` e `-AutoLegitCada 1..20`). |
| `iniciar-steam.bat -Team` | Igual ao `iniciar-steam-team.bat`. |
| `iniciar-steam.bat -Daily` | Igual ao `iniciar-steam-daily.bat`. |
| `iniciar-steam.bat -NoMove` / `-NMPZ` | Igual aos perfis Auto-pin adaptados (mutuamente exclusivos). |
| `iniciar-steam.bat -DryRun` | Mostra o plano e o comando exato do host sem abrir o jogo (inclui qual Node será usado: embutido ou PATH). |
| `iniciar-steam.bat -Help` | Ajuda. |

**Combinações úteis:**

```bat
iniciar-steam.bat -AutoLegit -AutoLegitMode partidas -AutoLegitCada 5
iniciar-steam.bat -Auto -NoMove
iniciar-steam.bat -Team
iniciar-steam.bat -NMPZ -DryRun
```

Flags extras do `.ps1`:

- `-Jogo <exe>`: caminho alternativo do `GeoGuessr.exe`.
- `-Porta <n>`: porta CDP (padrão `9222`).
- `-DuracaoMs <n>`: encerra o host após N ms (0 = até Ctrl+C).
- `-AutoLegit`: liga o modo legit no Autoplay solo (implica `-Auto`); `-AutoLegitMode vitorias|partidas` (padrão `vitorias`) e `-AutoLegitCada 1..20` (padrão `3`).
- `-Team`: fila Quickplay Team Duels 2v2 (implica `-Auto` com `--autoplay-mode team`).
- `-Daily`: autoplay do Daily Challenge grátis (implica `-Auto` com `--autoplay-mode daily`; para ao concluir).
- `-NoMove` / `-NMPZ`: adapta o Auto-pin para rodadas sem movimento (desliga `only_move` e usa `--human-profile nomove|nmpz`; some com `-Auto`/`-AutoLegit`/`-Team` para incluir a fila).
- `-SemInjecao`: desliga a injeção profunda (hooks/WS/maps/Fetch/ws-send) já no boot, repassando `--no-injecao`; overlay, auto-pin, resolução keyless e onboarding continuam funcionando.
- `-SemCard`: oculta o card do país no HUD, repassando `--no-card`; overlay, auto-pin, resolução keyless e o quiz da aba META continuam funcionando.
- Flags extras depois das opções são repassadas ao host, ex.: `iniciar-steam.bat -Auto --autoplay-cooldown-s 20 --autoplay-max-hour 10`.

O `iniciar-steam.ps1`:

1. escolhe o Node: `node\node.exe` embutido (preferido) ou Node ≥ 24 do `PATH`, e valida o CLI do host;
2. se o CDP já estiver respondendo em `127.0.0.1:<porta>`, apenas conecta;
3. caso contrário, abre o `GeoGuessr.exe` com `--remote-debugging-port=<porta> --disable-backgrounding-occluded-windows --disable-renderer-backgrounding` (e `SteamAppId`/`SteamGameId=3478870`), espera o CDP responder e inicia o host;
4. `Ctrl+C` encerra o host; o jogo continua aberto. O host termina de forma graciosa com código `0`.

> Se o GeoGuessr já estiver aberto **sem** CDP, o iniciador avisa e sai (código 2): feche o jogo e rode de novo.

### 2. Jogar

- Partida manual (perfil **Legit**, padrão): entre em qualquer duelo no jogo; o HUD e o painel aparecem sobre a página do GeoGuessr e você marca e confirma o palpite.
- Com `--auto-pin --auto-submit` (perfil **Auto-pin** via `-AutoPin` / `iniciar-steam.bat -AutoPin`, ou **Autoplay solo** via `-Auto`), o Core marca e confirma o palpite nas rodadas de movimento.
- Com `-Auto`, o autoplay navega sozinho: na tela inicial ele clica em Quickplay, escolhe o modo, entra no lobby, clica em PLAY, passa pelo matchmaking/rejoin e joga as rodadas; ao terminar, espera o cooldown e clica em “Play again”.
- `F7` pausa/retoma a fila do autoplay (veja [Autoplay Quickplay](#autoplay-quickplay)).
- `RShift` abre/fecha o painel; `F9` é o kill switch; `F3`/`F4` alternam resolver/HUD.

**Logs e cache** ficam na pasta do projeto:

```text
  data/
  ├─ logs/host-*.jsonl        driver do host: cliques, pinos, entregas, erros, telemetria
  ├─ logs/probe-*.jsonl       sonda de modo (quando --probe)
  ├─ logs/autoplay-*.jsonl    decisoes do autoplay (quando --autoplay)
  ├─ logs/telemetria.jsonl    uma linha por rodada (distancia, pontos, urgencia, resultado)
  ├─ logs/mapa-cliques.jsonl  cliques do mini-mapa + mapa-heatmap.json (totalAguaEvitada)
  ├─ autoplay-state.json      persistencia do autoplay (inclui contadores do modo legit)
  ├─ sessao-humana.json       persistencia da sessao humanizada
  ├─ dashboard.html           dashboard local + snapshots/ (PNG+JSON)
  └─ cache/                   cache do resolver por panoId
```

Esses diretórios e arquivos de runtime são ignorados pelo Git e não vão no ZIP.

---

## Uso no navegador (extensão MV3)

A extensão fica pronta em `extension/dist/` (também vai no ZIP):

1. Rode `extensao.bat` (valida hashes, abre a pasta `extension\dist`, copia o caminho e abre o navegador; digite `edge://extensions` ou `chrome://extensions` na barra de endereços, pois navegadores bloqueiam abrir páginas internas por linha de comando) ou abra a página de extensões manualmente.
2. Ative o **Modo desenvolvedor**.
3. Clique em **Carregar sem compactação** e aponte para a pasta `extension/dist`.
4. Abra `https://www.geoguessr.com/` e entre na sua conta. O HUD e o painel (`RShift`) aparecem como no app Steam.

**Como funciona:**

```text
  pagina geoguessr.com
  +-------------------------------------------------------------------+
  |  main-hook.js (MAIN, document_start)                              |
  |    observa WebSocket/fetch/XHR --> detecta o panoId da rodada     |
  |                 | window.postMessage  gg-ext-v1                   |
  |                 v                                                 |
  |  bridge.js (ISOLATED) ---- valida o canal, entrega ao Core        |
  |        |                                |                         |
  |        v                                v                         |
  |  Core (__GG_CORE__)              sw.js (service worker MV3)       |
  |  HUD + painel + auto-pin         porta gg-resolve -> GetMetadata  |
  |                                  (keyless, sem API key)           |
  +-------------------------------------------------------------------+
```

- `core.js` é **o mesmo bundle validado no host Steam** (mesmo SHA-256).

Escopo do que foi verificado no navegador: veja [Onde foi testado](#onde-foi-testado). O service worker MV3 pode ser suspenso pelo navegador quando ocioso (comportamento padrão do MV3); o campo `swPronto` de `data-gg-ext` reflete isso.

---

## Painel, HUD e atalhos

### Atalhos

| Tecla | Ação |
|---|---|
| `RShift` (direito) | Abre/fecha o painel (configurável em `cfg.hotkey`) |
| `F9` | Kill switch: `matar()` no Core — remove overlay e para a operação (configurável em `cfg.kill`) |
| `F7` | Pausa/retoma a **fila do autoplay**; não cancela o pino/guess já em execução na rodada corrente |
| `F3` | Liga/desliga o “Resolver pano” (`loc.on`) |
| `F4` | Liga/desliga o HUD do pano (`loc.hud`) |

Teclas seguradas não repetem a ação; keybinds inválidas ou reservadas (`F3`, `F4`, `F7`) são rejeitadas. Preferências ficam em `localStorage` (`gg_core_cfg_v1`); “Resetar preferências” na aba CFG volta aos padrões.

### Presets, blocos e Avançado

- **Barra de presets** (topo do painel): **Legit** (padrão / `-SomenteOverlay`; overlay, HUD e mini-mapa — você marca e confirma o palpite, sem auto-pin, humanizer, autoplay ou emojis), **Auto-pin** (`-AutoPin`; overlay + auto-pin + GUESS + humanizer auto, sem autoplay), **Autoplay solo** (`-Auto` / `iniciar-steam-auto.bat`; Auto-pin + fila Quickplay solo 6/h, cooldown 10 s, para após 3 derrotas + emojis CUSTOM) e **Competitivo** (opt-in com confirmação no hub: ativa auto-pin + humanizer + fila `play.mode=competitive`, requeue, 3/h, cooldown 60 s, para após 3 derrotas, sem legit/emojis; exige assinatura Unlimited/Elite). O preset ativo fica destacado; ajustes de automação/emojis fora do preset (ou `play.mode=team`, `play.legit*`) viram “Personalizado” — ajustes de mapa, exibição e atalhos não descaracterizam o preset.
- **Cabeçalho**: mostra o estado real — `Aguardando pano`, `Resolvendo pano`, `Pano resolvido`, `Erro no pano`, `Pausado (F7)` ou `Parado: <motivo>` (`limite-hora`, `sequencia-derrotas`, `requeue-desligado`, `rejoin-falhou`, `tela-desconhecida`, `modo-ranked`, `modo-nao-suportado`, `kill switch`) — e o botão **Pausar/Retomar** (mesmo efeito do F7). Com `--autoplay`, o host envia o resumo do Autoplay ao Core a cada tick.
- **5 blocos**: **Resolver** (abas LOCATOR + MAPA), **AUTO**, **Humanizer** (aba HUMAN), **Autoplay** (aba PLAY) e **CUSTOM** (aba CUSTOM). Sem “Avançado”, cada bloco mostra só os controles essenciais: Resolver pano, HUD do pano, Marcador, Linha do palpite, Distância, Zoom, Estilo, Marcar palpite, Enviar palpite, Humanizer, Perfil, Autoplay Quickplay, Modo, Reagir no chat e Modo dos emojis (15 no total). O painel usa cartões de preset com subtítulo/descrição, switches no lugar de checkboxes, resumo estruturado da última resolução (coordenadas, país, onde, confiança, palpite/distância, latência e pano), cartões de estatísticas do Autoplay, HUD/dica refinados e botão de kill switch como ícone de power.
- **Avançado** (checkbox na barra de presets): revela o restante dos controles (60 no total: 56 editáveis + 4 botões) e as abas **DIAG** e **CFG**.
- Todo controle tem tooltip; **Enviar palpite** exibe o rótulo explícito “clica GUESS automaticamente”.
- **DIAG** ganhou o botão **Copiar diagnóstico** (versão, config efetiva, estado do Autoplay e últimos erros); frames de rede, inspecionar seletores, exportar JSONL e o restante ficam no modo Avançado.
- **Onboarding**: na primeira sessão o HUD mostra por ~10 s a dica `RShift painel · F7 pausa · F9 desliga` (chave `gg_core_dica_v1`) e o painel abre o **wizard de 3 cartões** (boas-vindas/atalhos, Steam/jogo detectados pelo host, atualização + helper da extensão), persistido em `gg_core_onboarding_v1`; o cartão de atualização só mostra “sem atualização” quando o host confirmou a consulta e aceita `statusUpdate="erro"` quando está offline/sem host.

### HUD

```text
  +-------------------------------------------------------------------------------+
  | PANO abc123...  .  RODADA 2/5  .  PAIS BR                                     |
  | -15.793889, -47.882778  .  keyless-rpc  .  42 ms  .  conf 0.93  .  18 km       |
  +-------------------------------------------------------------------------------+
```

Duas linhas no canto superior esquerdo: `PANO <id> · RODADA <n>/<total> · PAÍS <código>` e `<lat>, <lng> · <fonte> · <latência> ms · conf <0..1>`; quando há palpite, mostra também a distância. Na primeira sessão, uma terceira linha exibe por ~10 s a dica `RShift painel · F7 pausa · F9 desliga`.

### Abas do painel (9 abas, 60 controles)

| Aba | O que tem |
|---|---|
| **LOCATOR** | Localizar pano (F3), Fonte (`keyless-rpc`), Cache por panoId, TTL (1–168 h), Confirmar pano, HUD do pano (F4), Casas decimais (4/5/6), País; resumo da última resolução com panoId, coordenadas, país, onde, confiança, latência e palpite/distância. |
| **MAPA** | Marcador, Linha do palpite, Distância, Zoom (1–6), Estilo (`crosshair` etc.) — os 5 controles ficam visíveis também no modo básico. |
| **AUTO** | Marcar palpite, Enviar palpite, Só em movimento, Atraso (50–3000 ms), Jitter (0–500 ms). |
| **HUMAN** | Humanizer on/off, Perfil (`auto`/`move`/`nomove`/`nmpz`), Offset espacial, Mouse Bézier, Pan/zoom/drag, Máx. partidas/dia, Range de score (`off`/`alto`/`medio`/`baixo`/`custom` + min/max), janela de horário UTC, fadiga, parar após derrotas seguidas, pausas (mín/máx) e pausa longa (mín/máx/a cada N). |
| **PLAY** | Autoplay Quickplay on/off, Modo (`solo`/`team`), Requeue pós-partida, Máx. partidas/hora (1–60), Cooldown (0–900 s), Parar após derrotas (0–10; 0 desliga), Modo legit, Legit modo (`vitorias`/`partidas`), Legit a cada (1–20); cartões de estatísticas (inclui ciclo legit, cedidas e próxima cedida) e partida atual. |
| **CUSTOM** | Reagir no chat (emojis), Modo (`espelhar`/`gg`/`aleatório`), Chance (0–100%) e Cooldown (5–120 s). |
| **META** | Tier list de 117 países em tiers S/A/B/C com placas, direção, paisagem, bollards, linhas de estrada e dica; busca local PT/EN, filtro por tier e quiz offline (múltipla escolha/flashcard, atalhos 1–4/Enter/Espaço, placar em memória). |
| **DIAG** | Copiar diagnóstico (versão, config efetiva, autoplay, últimos erros); frames de rede, exportar log, inspecionar seletores e versão do app (no modo Avançado). |
| **CFG** | Atalho do menu, Atalho de kill switch, Suprimir exceção, Injeção profunda (`cfg.injecao`, padrão ligado), Card do país (`cfg.card`, padrão ligado), Resetar preferências. O idioma fica no seletor do cabeçalho (`cfg.lang`). |

### Dashboard local e hub

Com `--dashboard-port 8765`, `http://127.0.0.1:8765/` (e `/api/dados`) mostra o dashboard em HTML inline (sem dependências externas): 8 KPIs (rodadas, score médio, distância média, partidas, vitórias, winrate, emojis enviados/recebidos e água evitada), heatmap de cliques no mapa (Web Mercator), desempenho por país, distribuição de urgência, tempo de palpite, autoplay (V/D/E, winrate, partidas e paradas recentes), cliques no mapa (total/água/ajustados e últimos cliques), tabela de rodadas com badges e a **Central de controle** (hub). A página também é gravada em `data/dashboard.html`.

**Central de controle (hub)**: card no topo do dashboard com botões **Autoplay on/off**, **Pausar**, **Retomar**, seletor de preset (`legit`/`auto-pin`/`autoplay-solo`/`competitive` com confirmação), campos de modo/legit/humanizer/emojis/streamer/idioma/injeção profunda/card do país, envio de emoji e status/logs recentes. Ela fala com `POST /api/hub` no próprio servidor do dashboard:

```text
POST /api/hub        corpo JSON {"acao": "...", ...}  (<= 4 KB)
token opcional       header x-bridge-token ou Authorization: Bearer <token> (mesmo --bridge-token)
rate limit           ~90 req/min por servidor (429 acima)
acoes                status | logs | autoplay-on | autoplay-off | pausar | retomar | config | emoji | update-check | update-instalar | update-rollback | remote-config-refresh | ocr-on | ocr-off | ia-on | ia-off | geoclip-install | geoclip-remove
resposta             200 {"ok":true,"acao":"...","resultado":...} | 4xx/5xx {"ok":false,"erro":"..."}
```

`config` valida tipos e faixas sem coerção silenciosa (campo inválido devolve `{ok:false, motivo}` no `resultado`), aplica o patch e reaplica a config no Core; o patch `cfg` inclui `lang`, `streamer`, `injecao` e `card` (booleano estrito); `status` devolve fase, pausa, contadores, sessão, config efetiva e últimas linhas de log. Sem `aoAcao` (uso do servidor isolado), `POST /api/hub` responde `503 hub indisponivel`. Continua restrito a `127.0.0.1`, sem nuvem e sem telemetria externa.

---

**Update e config remota (Etapa 2)**: `update-check` consulta `/releases/latest` no GitHub (unico request, sem telemetria); `update-instalar` baixa o ZIP + `.sha256` + `.sig`, exige SHA-256 e assinatura Ed25519 com a chave fixada em `src/host/node-cdp/assinatura.ts`, faz backup em `data/updates/` e aplica no pacote (nunca toca `node/` nem `data/`); `update-rollback` restaura o backup. `remote-config-refresh` busca o envelope assinado `config/remoto.json` (seletores de auto-pin + aliases de rota), valida a assinatura, grava cache local e usa fallback remota -> cache -> padrao; o host carrega essa config no boot (`--remote-config` / `--no-remote-config`). A chave privada de assinatura fica fora do repositorio (`~/.opencode/keys/ggmenu-ed25519.pem`, usada por `tools/assinatura.mjs`).

**OCR local e GeoCLIP (Etapa 4)**: `ocr-on`/`ocr-off` e `ia-on`/`ia-off` ligam/desligam o OCR embutido e o modelo local no host (o `ia-on` recusa com `geoclip-nao-instalado` sem o pacote); `geoclip-install` baixa o pacote (~210 MB) para `<data-dir>/pacotes/geoclip/` com progresso no log e verifica tamanho + SHA-256 de cada arquivo; `geoclip-remove` apaga o pacote e desliga a IA. O dashboard mostra chips **OCR** e **IA geo** e os botões correspondentes; `status` inclui `extras.ocr` e `extras.ia`.

**Idiomas, onboarding, Competitive e clones (Etapa 5)**: `cfg.lang` e `--lang` aceitam `pt|en|es|fr|de`; o host registra o binding `__ggOnboardingHostNotify`, injeta `globalThis.__ggOnboardingHost(acao)` no main world e entrega `entregarOnboarding({detectado, atualizacao, statusUpdate})` ao Core (o botão "Verificar atualização" do wizard consulta o GitHub via host e devolve `statusUpdate:"erro"` offline); o preset `competitive` aplica o patch de fila ranqueada só após confirmação no dashboard e o runtime existente de Competitive Solo/Team continua bloqueando rotas ranqueadas nos outros modos. A extensão adiciona `host_permissions`/`matches` para OpenGuessr, WorldGuessr, FreeGuessr (e host de assets `guesswhereyouare.info`) e Geotastic; o main hook extrai `panoId` de tiles/embeds/wrapper FreeGuessr, JSON de WS/API, DOM e recursos, sem rede e sem ler/copiar a API key de URL (`k` só identifica o formato do wrapper).

---

## AUTO-PIN, GUESS e Humanizer

- `--auto-pin` / controle **Marcar palpite** (`auto.pin`): coloca o alfinete no mapa com as coordenadas resolvidas.
- `--auto-submit` / **Enviar palpite** (`auto.submit`): após o pino, clica em GUESS.
- **Só em movimento** (`auto.only_move`, padrão ligado): só age em rodadas do tipo Move; com NMPZ/nomove desligado, o Core não marca sozinho.
- `--auto-delay` (padrão 400 ms) e `--auto-jitter` (padrão 120 ms) controlam o atraso antes de agir.

Humanizer v1 (ativado com `--human`; perfil via `--human-profile auto|move|nomove|nmpz`):

```text
  pano resolvido --> offset espacial (nunca 0 m) --> timing lognormal (1,5-6 s)
                 --> camera/gestos no mini-mapa  --> mouse Bezier + overshoot
                 --> clique final exato no alvo (mascara nunca desvia o GUESS)
```

- **Offset espacial** pelo perfil: Move 20–80 m, No Move 60–200 m, NMPZ 100–400 m; cauda ocasional de 0,5–3 km; **nunca 0 m**.
- **Timing**: atraso lognormal entre 1,5 s e 6 s.
- **Mouse**: trajetória Bézier (8–28 passos) com overshoot e micro-pausas; pressão de botão 60–140 ms.
- **Ações no street view**: pan/zoom/drag no Move (1–3 ações), só pan/zoom no No Move, nenhuma no NMPZ (quando `human.actions` está ligado).
- Controle `human.max_daily` limita partidas por dia com humanizer.
- **Range + sessão realista (Etapa 3)**: `human.range` (`off`/`alto 4300–4800`/`medio 2800–4300`/`baixo 1000–2800`/`custom`) sorteia a pontuação-alvo dentro da janela com curva por perfil de erro (`nomove`→cuidadoso, `nmpz`→errático, `move`→equilibrado); `SessaoHumanizada` respeita janela de horário UTC, limite diário, cansaço (pausas até 1,5× após `fadiga_apos` partidas), pausa longa a cada N partidas e parada após `max_derrotas` derrotas seguidas; personalidade por sessão varia reação/mouse/câmera/pausa. Flags de host equivalentes: `--human-range`, `--human-range-min/max`, `--human-janela-inicio/fim`, `--human-fadiga-apos`, `--human-max-derrotas`, `--human-pausa-min/max`, `--human-pausa-longa-min/max/apos`, `--human-max-daily`, `--human-offset/mouse/actions`.
- **Stealth (A2)**: o root do overlay recebe ID aleatório (`r` + 16 hex) e marcador `data-gg-host`; com `cfg.streamer` o host é removido do DOM e HUD/dica são limpos (reatachado ao desligar); a porta CDP do Chrome auxiliar (`--maps-port 0`) e o perfil temporário são aleatórios por execução, e `iniciar-steam.ps1` sorteia porta livre + `--js-flags=--random-seed=<aleatório>` quando `-Porta 0` (default).

---

## Autoplay Quickplay

Ligado por `--autoplay` (ou `-Auto` / `iniciar-steam-auto.bat` / controle `play.on`).

```text
  +--------+     +------------+     +-------------+     +------+     +-------------+
  |  home  | --> |  Quickplay | --> | SELECT modo | --> | PLAY | --> | matchmaking | --+
  +--------+     +------------+     | solo/team   |     +------+     |   / rejoin  |   |
                                    +-------------+                  +-------------+   |
                                                                                       v
  +--------+     +----------+     +----------------+     +--------------+     +----------------+
  |  home  | <-- |  Play    | <-- |    cooldown    | <-- |  resultado   | <-- |    partida     |
  |  (ou   |     |  again   |     | (cooldown_s)   |     |  real (V/D/E)|     | pano a pano    |
  |  para) |     +----------+     +----------------+     +--------------+     +----------------+
  +--------+
```

1. **Fluxo de entrada**: em `/steam/home` (com botão Quickplay visível e rota fora de `/quickplay`) clica em Quickplay → seleciona o modo (`solo`/`team`) → no lobby clica em PLAY → trata matchmaking/rejoin transitório.
2. **Partida**: cada pano é resolvido, marcado e confirmado (conforme AUTO/Humanizer); ao terminar, lê a tela de resultado real (título `VICTORY!`/derrota/draw, mesmo com letras espaçadas) e registra vitória/derrota/empate.
3. **Cooldown**: após uma nova tela de resultado, arma o cooldown (`cooldown_s`, padrão 60 s; 10 s no perfil `-Auto`) **antes** de qualquer clique de requeue.
4. **Requeue**: se `requeue` está ligado, clica no botão “Play again” da tela de resultado (botões-ícone são localizados pelo rótulo no ancestral), com intervalo mínimo de 5 s para repetir clique no mesmo alvo; voltar à fila reinicia o ciclo.

### Guardrails

| Motivo | Quando para | O que fazer |
|---|---|---|
| `limite-hora` | Atingiu `max_hour` partidas concluídas na última hora (padrão 10; 6 no `-Auto`) | Normal; aumente `--autoplay-max-hour` ou aguarde |
| `sequencia-derrotas` | Atingiu `max_loss` derrotas seguidas (padrão 3; 0 desliga) | Normal; ajuste `--autoplay-max-loss` |
| `requeue-desligado` | Fim normal quando o requeue está desligado | — |
| `tela-desconhecida` | Tela atual não reconhecida (modal, anúncio, rota nova) | Aborta com segurança em vez de clicar às cegas |
| `modo-ranked` | Rota `/competitive`, `/ranked` ou `/battle-royale`, `isRated: true` no WS ou tela/lobby só com RANKED/COMPETITIVE/BATTLE ROYALE (sem QUICKPLAY/UNRANKED/SOLO DUELS/TEAM DUELS) | Esperado: o autoplay só opera Quickplay |
| `modo-nao-suportado` | WS reporta modo `outro` | Volte ao Quickplay ou use o Auto-pin manualmente |
| `rejoin-falhou` | Rejoin do matchmaking falhou além do limite de tentativas | Reinicie a fila manualmente |
| `F7` | `autoplay-pausado` congela as decisões da fila (o pino/GUESS já em curso continua); `F7` de novo grava `autoplay-retomado` e o ciclo segue | Pausar durante o cooldown segura o requeue até a retomada |
| `F9` | `matar()` no Core encerra a operação e remove o overlay | — |

Estados e decisões aparecem em `data/logs/autoplay-*.jsonl`.

### Modo legit (solo)

`play.legit` / `--autoplay-legit` (ou `-AutoLegit` / `iniciar-steam-auto-legit.bat`) faz o autoplay ceder 1 partida por ciclo de forma determinística:

```text
  vitorias (legit_cada = 3):
    V  V  V  ->  [ CEDIDA ]  ->  V  V  V  ->  [ CEDIDA ]  -> ...
    (derrota natural no meio NAO zera o ciclo; so a partida cedida zera)

  partidas (legit_cada = 5):
    P  P  P  P  [ CEDIDA ]  ->  P  P  P  P  [ CEDIDA ]  -> ...
                ^ a N-esima partida do ciclo e cedida
```

- `legit_mode: "vitorias"` (padrão): após `legit_cada` vitórias no ciclo, a próxima partida é cedida; derrotas naturais não zeram o ciclo.
- `legit_mode: "partidas"`: a cada `legit_cada` partidas, a N-ésima é cedida (N−1 normais + 1 cedida).
- Na partida cedida, o alvo do palpite é trocado por um ponto aleatório a 1.500–4.500 km do local real (`sortearPontoCedido`), mantendo humanizer, mouse, gestos e o clique final em GUESS; a decisão é tomada uma vez por partida e preservada em rejoin.
- Contadores (`legitVitoriasCiclo`, `legitPartidasCiclo`, `legitCedidas`, `legitCedendo`) persistem em `data/autoplay-state.json` e aparecem no resumo da aba PLAY e nos logs do host.
- Só vale para Quickplay solo (`mode === "solo"`); no Team o modo legit não age.

### Modos adaptados

- **Team Duels 2v2** (`--autoplay-mode team` / `-Team` / `iniciar-steam-team.bat`): a fila escolhe o card TEAM DUELS; se houver mais de um botão candidato sem contexto no DOM, o host espera em vez de clicar no modo errado. Trata o overlay "Waiting for teammate" (timeout → Go back → REMOVE → FIND TEAMMATE), distingue lobby de partida em andamento (REJOIN por baixo) e resumo de rodada.
- **Daily Challenge** (`--autoplay-mode daily` / `-Daily` / `iniciar-steam-daily.bat`): abre o card Daily na home, inicia o challenge do dia pelo link `/challenge/...`, avança NEXT/VIEW RESULTS e para com `daily-concluido` ao terminar ou se o dia já foi jogado.
- **Competitive Duels (opt-in)** (`--autoplay-mode competitive` / controle `play.mode`): abre o card Competitive (`GET RANKED`/`BRONZE I`) para `/multiplayer/duels`, joga os duelos da série (rodadas, `PLAY NEXT DUEL`), clica `JOIN DIVISION`/`CONTINUE` no fim do placement e para com `competitive-liga` quando a conta free não tem mais duelos (página da liga com `SUBSCRIBE TO PLAY`). Nos demais modos, `/multiplayer/*`, `isRated: true` e Battle Royale continuam parando com `modo-ranked`.
- **No Move / NMPZ** (`-NoMove` / `-NMPZ` ou `--human-profile nomove|nmpz --no-auto-only-move`): desliga a restrição de só agir em rodadas Move e usa o humanizer no perfil correspondente; some com `-Auto`/`-AutoLegit`/`-Team` para incluir a fila.
- **Ranked / fora do Quickplay**: rotas `/competitive`, `/ranked` ou `/battle-royale`, `isRated: true` ou lobby só com RANKED/COMPETITIVE/BATTLE ROYALE sem QUICKPLAY/UNRANKED/SOLO DUELS/TEAM DUELS param o autoplay com motivo `modo-ranked`; modos desconhecidos param com `modo-nao-suportado`. A detecção usa `isRated` (não o nome `StandardDuels`, que também aparece no Quickplay unranked).

---

## Flags do host (avançado)

`node dist\host\node-cdp\cli.js --help` mostra a lista completa:

| Flag | Padrão | Descrição |
|---|---|---|
| `--port <n>` | `9222` | Porta CDP do app/jogo |
| `--core <path>` | `dist/core/core.js` | Bundle do Core injetado na página |
| `--cache-dir <dir>` | `data/cache` | Cache do resolver |
| `--log-dir <dir>` | `data/logs` | Logs JSONL |
| `--selectors <json>` | `data/selectors.json` (se existir) | Seletores DOM do AUTO |
| `--duration-ms <n>` | `0` | Duração máxima do host (0 = até Ctrl+C) |
| `--connect-timeout-ms <n>` | `15000` | Espera pelo CDP |
| `--once` | desligado | Encerra após entregar 1 pano resolvido |
| `--injecao` / `--no-injecao` | ligado | Injeção profunda: desliga/liga hooks de main world, `Fetch.enable`, `google.maps` e `ws-send` (também controlável em runtime por `cfg.injecao` na aba CFG, checkbox do hub e `-SemInjecao`); overlay, auto-pin, resolução keyless, onboarding e fallback DOM continuam |
| `--card` / `--no-card` | ligado | Mostra/oculta o card do país no HUD (tier, continente, placas, direção, paisagem, bollards, linhas e dica do país resolvido; também `cfg.card` na aba CFG, checkbox do hub e `-SemCard` no iniciador) |
| `--hooks` / `--no-hooks` | ligado | Hooks de main world via `Runtime.addBinding` + boot script em todas as frames/workers do jogo (WebSocket, fetch/XHR); exige `--injecao` ligado |
| `--fetch-intercept` / `--no-fetch-intercept` | ligado | Observa respostas fetch/XHR da API do jogo (hooks) e via `Fetch.enable` CDP (allowlist de hosts/rotas do jogo, clones e metadados do Maps; nunca `*`); metadados lat/lng/país capturados têm prioridade sobre o Resolver |
| `--fetch-block-telemetry` / `--no-fetch-block-telemetry` | desligado | Bloqueia endpoints conhecidos de telemetria/analytics via `Fetch.failRequest` (nunca bloqueia jogo, clones ou metadados do Maps) |
| `--fetch-block-scripts` / `--no-fetch-block-scripts` | desligado | Bloqueia scripts de anúncio/tracker de terceiros via `Fetch.failRequest` |
| `--fetch-block-url <url>` | — | URL extra para bloquear (http/https com host concreto, repetível, máx. 32; wildcard de host/path permitido, nunca `*` isolado) |
| `--fetch-rewrite` / `--no-fetch-rewrite` | desligado | Flag de pesquisa: habilita reescrita de URL mapeada em `--fetch-rewrite-rule` |
| `--fetch-rewrite-rule <origem=destino>` | — | Regra exata de reescrita (origem e destino precisam estar na allowlist; repetível, máx. 16) |
| `--fetch-timeout-ms <n>` | `2500` | Timeout de fail-safe (200–30000 ms) para auto-continuar qualquer pausa do `Fetch.enable` |
| `--maps-hook` / `--no-maps-hook` | ligado | Instrumenta `google.maps`/StreetView no boot e expõe `__GG_MAPS__` (projeção latLng↔pixel, yaw/pitch/zoom, links do pano, setas); eventos `mapa` (pano/links/pov/centro) alimentam o host |
| `--maps-direct` / `--no-maps-direct` | desligado | Opt-in: usa `__GG_MAPS__` no preparo AUTO (projeção direta, gestos de câmera/mini-mapa e setas); sem API ou com resposta inválida cai silenciosamente para o caminho DOM/calibração (log `maps-direto` só na transição) |
| `--ws-send` / `--no-ws-send` | ligado | Permite envio sintético pelo WebSocket do jogo (`ChatMessage`/`Emote` com allowlist derivada dos frames observados, limite de tamanho e feedback transitório no HUD; exposto no hub, na ponte e na extensão) |
| `--screencast` / `--no-screencast` | desligado | Screencast opcional `Page.startScreencast` como fonte de frames PNG para OCR/IA (último frame fresco em memória com recorte central; sem frame fresco cai para `Page.captureScreenshot` com clip central; independente de `--injecao`) |
| `--screencast-every-nth <n>` | `10` | Envia 1 a cada N frames do screencast (1–60) |
| `--screencast-quality <n>` | `70` | Qualidade JPEG do screencast (1–100; ignorada em PNG) |
| `--screencast-max-width <n>` | `1280` | Largura máxima do screencast (320–1920) |
| `--screencast-max-height <n>` | `720` | Altura máxima do screencast (240–1080) |
| `--screencast-max-idade-ms <n>` | `1000` | Idade máxima (ms) do frame para reutilizar no OCR/IA (150–5000) |
| `--onde` / `--no-onde` | `--no-onde` nos iniciadores | Rótulo do Google Maps no HUD (o `--onde` usa um Chrome auxiliar; o iniciador padrão usa `--no-onde`) |
| `--chrome <exe>` / `--maps-port <n>` / `--onde-timeout-ms <n>` | — | Opções do modo `--onde` |
| `--auto-pin` / `--no-auto-pin` | desligado | Arma o AUTO-PIN no Core |
| `--auto-submit` / `--no-auto-submit` | desligado | Clica GUESS após o pino |
| `--auto-only-move` / `--no-auto-only-move` | ligado | AUTO só em rodadas Move |
| `--auto-delay <n>` / `--auto-jitter <n>` | `400` / `120` | Atraso e jitter do AUTO-PIN (ms) |
| `--human` / `--no-human` | desligado | Ativa o Humanizer v1 |
| `--human-profile <p>` | `auto` | `auto`, `move`, `nomove`, `nmpz` |
| `--probe` / `--no-probe` | desligado | Sonda de modo (grava `probe-*.jsonl`) |
| `--autoplay` / `--no-autoplay` | desligado | Autoplay Quickplay |
| `--autoplay-mode <m>` | `solo` | `solo`, `team`, `daily` ou `competitive` (opt-in) |
| `--autoplay-requeue` / `--no-autoplay-requeue` | ligado | Requeue pós-partida |
| `--autoplay-max-hour <n>` | `10` | Teto de partidas por hora (1–60) |
| `--autoplay-cooldown-s <n>` | `60` | Cooldown entre partidas (0–900 s) |
| `--autoplay-max-loss <n>` | `3` | Para após N derrotas seguidas (0–10; 0 desliga) |
| `--autoplay-legit` / `--no-autoplay-legit` | desligado | Modo legit no Autoplay solo (cede 1 partida por ciclo) |
| `--autoplay-legit-mode <m>` | `vitorias` | `vitorias` (a cada N vitórias) ou `partidas` (a cada N partidas) |
| `--autoplay-legit-cada <n>` | `3` | Tamanho do ciclo do modo legit (1–20) |
| `--emoji-react` / `--no-emoji-react` | desligado | Reage com emojis no chat da partida |
| `--emoji-mode <m>` / `--emoji-chance <n>` / `--emoji-cooldown-s <n>` | `espelhar` / `50` / `20` | Modo, chance (0–100%) e cooldown (5–120 s) dos emojis |
| `--player-id <id>` | descobre no `localStorage` | `playerId` próprio no chat |
| `--streamer` / `--no-streamer` | desligado | Modo streamer: esconde HUD/painel/dica |
| `--lang <p>` | `pt` | Idioma do painel/HUD/onboarding: `pt\|en\|es\|fr\|de` |
| `--webhook-url <url>` | — | POST JSON em parada/falhas do autoplay |
| `--bridge-port <n>` / `--bridge-token <t>` | `0` / — | Ponte HTTP local (`127.0.0.1:<n>`, ações `emoji`/`pausar`/`retomar`/`status`, token opcional) |
| `--dashboard-port <n>` | `0` | Dashboard + hub ao vivo em `127.0.0.1:<n>` (usa o mesmo token da ponte) |
| `--snapshots` / `--no-snapshots` | desligado | Salva PNG+JSON por rodada |
| `--data-dir <dir>` | `data` | Diretório de estado/dashboard/snapshots |
| `--remote-config` / `--no-remote-config` | ligado | Seletores/rotas remotos assinados (fallback: cache local e depois `data/selectors.json`) |
| `--remote-config-url <url>` | raw GitHub do repo | URL do envelope `gg-assinado-v1` |
| `--ocr` / `--no-ocr` | desligado | OCR local embutido (`dist/ocr/`, tesseract.js WASM `eng+por`) no screenshot do pano |
| `--ocr-timeout-ms <n>` | `20000` | Timeout do OCR por pano (500–120000 ms) |
| `--ia` / `--no-ia` | desligado | Modelo local GeoCLIP no screenshot do pano (exige pacote instalado) |
| `--ia-timeout-ms <n>` | `120000` | Timeout da inferência GeoCLIP por pano (1000–300000 ms) |
| `--geoclip-dir <dir>` | `<data-dir>/pacotes/geoclip` | Diretório do pacote GeoCLIP |

Códigos de saída do host: `0` encerramento gracioso (inclui flag de parada/`--duration-ms`), `1` argumentos inválidos, `2` CDP inacessível ou falha de preparação.

---

## Onde foi testado

Resumo (detalhes, horários, contagens e limitações em [docs/TESTES.md](docs/TESTES.md)):

- **Testes unitários**: `npm test` → **408 testes, 407 pass, 0 fail, 1 opcional** (o teste de inferência real do GeoCLIP roda com `GG_GEOCLIP_DIR` apontando para o pacote; sem a variável fica skipped). Inclui `tests/core.test.mts`, `tests/features.test.mts`, `tests/i18n-meta.test.mts`, `tests/host-cdp.test.mts`, `tests/host-modulos.test.mts`, `tests/resolver.test.mts`, `tests/etapa2.test.mts`, `tests/ocr.test.mts`, `tests/geoclip.test.mts`, `tests/pistas.test.mts`, `tests/extension-adapters.test.mts`, `tests/hooks.test.mts`, `tests/hooks-host.test.mts`, `tests/fetch-intercept.test.mts`, `tests/screencast.test.mts` e `tests/launchers.test.mts`; o OCR real também roda contra `dist/ocr/` + fixture `tests/fixtures/ocr-sample.png`. A validação ao vivo da Etapa 5 fica em [docs/TESTES.md](docs/TESTES.md) §15 e a das Fases S-tier e das verificações complementares em §18–§27.
- **Verificação ao vivo S-tier (25–26/12/2026)**: duas sessões no app Steam com autoplay Quickplay solo. Sessão 1 (injeção, card, screencast e OCR ligados): 4 partidas concluídas (4V/0D), 31 panos resolvidos (27 keyless + 4 via metadados do Fetch), 93 respostas de metadados interceptadas, 7.326 frames de screencast com 7.326 acks (0 erros), 31 capturas/OCR entregues via `origem:"screencast"`, card do país visível em partida real, quiz offline (múltipla escolha e flashcard, teclado e troca EN/PT), `ws-send` sintético aceito, toggles de `cfg.card`/`cfg.injecao` pelo hub e pelo painel e kill switch F9 (removeu overlay/HUD/card/painel). Sessão 2 (`-SemInjecao -SemCard`): 0 hooks/Fetch instalados, card oculto, `ws-send` recusado (`ws-send-desligado`) e 1 partida concluída (0V/1D) pelo caminho base CDP (keyless, fallback DOM, screencast+OCR). `__GG_MAPS__` foi instalado sem instâncias `google.maps` observadas; resumo sanitizado e limitações em [docs/TESTES.md](docs/TESTES.md) §25.
- **Verificação ao vivo complementar (26/12/2026):** instalador silencioso e upgrade (exit 0, 85 arquivos, 84 hashes conferidos, dados preservados); extensão MV3 em Edge 159 headed (6 domínios com Core/hooks, shadow DOM fechado, onboarding/painel e adapter FreeGuessr resolvendo wrapper sintético JP via `keyless-rpc`); onboarding em perfil limpo (wizard 1/3 → `gg_core_onboarding_v1="1"`); sessão 3 com modo legit (1 vitória + 1 partida cedida pelo ciclo `partidas`/`legit_cada:2`), humanizer `move` (8/8 `human-acao`), `ws-send` sintético aceito com frame `ChatMessage` de 594 B capturado, emojis com recusas (`ocupado`/`sem-tempo`), screencast+OCR (8 ok, 7 entregues); No Move e NMPZ (1 partida vencida em cada, 3 rodadas, `nomove` sem drag/scan360/andar e `nmpz` sem ações de câmera); instalação GeoCLIP pelo hub (7 arquivos, 220.153.587 B, SHA-256 conferidos) e sessão `--ia` (1 vitória; 4/4 `ia` ok/entregues em 33,6–34,1 s, top-1 com confiança 0,3–2,7%; OCR 3/4 com 1 `ocr-timeout`); Competitive limitado por assinatura (`SUBSCRIBE TO PLAY`) com guards/preset validados; tray com ícone/menu clicados (painel no Brave, pasta de logs, helper da extensão e `Encerrar host`) e `extensao.bat` direto (exit 0, `RESULTADO: OK`, clipboard/Explorer/Edge). Limites reais (partida autenticada em navegador/clones e acurácia qualitativa de OCR/GeoCLIP) e agregados em [docs/TESTES.md](docs/TESTES.md) §26. Na rodada seguinte (§27), `Encerrar host` passou a encerrar só host/iniciador mantendo o jogo aberto, o helper passou a instruir a URL interna (bloqueada por linha de comando) e o hook de `google.maps` passou a instrumentar API carregada após 30 s, validado ao vivo com `--maps-direct` (3 instâncias `map` + 3 `panorama`, zoom via `maps`, 2/2 `auto-mapa-pronto` com `fonte:"maps"`).
- **i18n PT/EN, aba META, hub local e single-flight do Resolver (v1.2.0)**: cobertos por testes unitários e HTTP (validação de token/rate limit/corpo, allow-list, patch estrito, endpoints do dashboard e HTML da central), além dos 288 testes no total.
- **Modo legit e perfis Team/No Move/NMPZ**: implementados e cobertos por testes unitários e `-DryRun` do iniciador; **validados ao vivo** — Team Duels 2v2 em 24/12/2026 e modo legit (ciclo `partidas`/`legit_cada:2`, 1 vitória + 1 partida cedida) e perfis No Move/NMPZ (1 vitória cada) em 26/12/2026 ([docs/TESTES.md](docs/TESTES.md) §25–§26).
- **Validação do menu**: `npm run validate:menu` → OK (artefatos de auditoria do plano de desenvolvimento; fora do pacote).

### Playtest ao vivo no app Steam (2026-12-17, runs de autoplay #1–#5 + validação UI/UX A/B/B2/D)

| Run | Contexto | Resultado |
|---|---|---|
| #1 | build inicial | 1 partida vencida; abortou em `tela-desconhecida` na tela de resultado real — motivou o parser de resultado |
| #2 | parser de resultado + requeue | **5 partidas** concluídas; parada por `limite-hora` |
| #3 | cooldown armado antes do botão + requeue 5 s | **4 partidas**; F7 pausa/retomada; desvio pela sidebar “Quickplay” motivou o route guard de `home` |
| #4 | build final com route guard | fluxo de entrada limpo; F7 durante o cooldown; stall do CDP após ~1h45 de app aberto (host retomou e foi parado; app relançado) |
| #5 | build final no app relançado | **2 partidas** com fluxo limpo; F7 na rodada 1; cooldown 10 s + requeue; parada por `limite-hora` |
| A | UI/UX (nomes da época — hoje **Auto-pin** = antigo Recomendado e **Legit** = antigo Manual) | painel abriu com 8 controles básicos visíveis e 26 ocultos, abas DIAG/CFG ocultas e preset **Recomendado** ativo; clique em **Manual** salvou `auto.pin/submit=false, human.on=false`; **Avançado** revelou os 34 controles e as 7 abas; **Copiar diagnóstico** caiu no fallback de download (`gg-diagnostico.txt`, 1.469 B) porque `navigator.clipboard.writeText` foi rejeitado dentro do app Steam (registro `auto: "diag-copia"`, motivo `diagnostico (download)`); botão **Pausar/Retomar** refletiu `Pausado (F7)` / variante `pausa`; resumo sintético do host levou o cabeçalho a `Parado: limite-hora` e entrada inválida foi ignorada; preset **Autoplay solo** gravou `play.on=true, mode=solo, max_hour=6, cooldown_s=10, max_loss=3` e F7 pausou/retomou; **Recomendado** restaurado e **Avançado** desligado voltou a 8/26 controles e à aba LOCATOR |
| B/B2 | dica de primeira sessão | com `gg_core_dica_v1` limpo e a página recarregada, a dica `RShift painel · F7 pausa · F9 desliga` apareceu em ~1,1 s após a injeção, ficou visível até ~10,85 s e sumiu; `gg_core_dica_v1="1"` persistiu no `localStorage` e a dica não reapareceu nas sessões seguintes |
| C | descartada | o host foi iniciado por um shell que terminou em seguida; fez 3 cliques humanizados (Quickplay → SELECT → PLAY) e morreu junto com o shell (~4 s depois); o jogo terminou sozinho em `DEFEAT`; não conta como verificação do host |
| D | ciclo real de autoplay + resumo no Core | host em shell de fundo persistente; partindo de `DEFEAT`, detectou `resultado`/`derrota` (partida 1) às 15:57:20Z, cumpriu o cooldown de 10 s, clicou **Play again** às 15:57:30Z e entrou na partida seguinte às 15:57:32Z; o Core resolveu panos e marcou palpites humanizados (3 auto-pins, 4 panos ok, 0 erros internos no `watch`); `VICTORY!` às 15:58:47Z lido como `vitoria` (partida 2, 1V/1D) e parada por `limite-hora`; cabeçalho mostrou `Parado: limite-hora` e a nota refletiu `host: abortado (limite-hora) · 2 partidas (1V/1D)`; encerrado por stop flag com `codigo: 0` |

- Total das runs de autoplay #2–#5: **13 partidas Quickplay solo concluídas, 13 vitórias, 0 derrotas**; run #1: 1 vitória antes do parser; run D: 2 partidas contabilizadas (1 vitória jogada com o host ativo e 1 derrota de partida já encerrada antes de iniciar o host).
- Limitações observadas: no app Steam, `navigator.clipboard.writeText` foi rejeitado; o caminho de cópia para a área de transferência não foi exercitado ao vivo (o fallback de download foi validado). O download do fallback caiu no diretório de trabalho do app.
- **Smoke test da extensão no Edge 159** (`https://www.geoguessr.com/pt`, perfil temporário, sem login): MV3 carregada sem compactação; service worker registrado; bridge conectado ao SW (`swVersao: gg-ext-1.0.0`); Core ativo (`versao: 1.0.0`); HUD visível; `RShift` abre e fecha o painel com as 7 abas; `unhandledRejection: 0`, `windowErrors: 0`, zero exceções no console. **Não** foi jogada partida pelo navegador (sem login) — o ciclo pano → resolver keyless no SW → palpite no navegador não foi exercitado ao vivo.
- **Instaladores/empacotamento v1.1.0**: `npm run empacotar` gerou ZIP determinístico (58 arquivos, ~36 MB, com `node\node.exe` v24.15.0 portátil conferido contra o SHA-256 oficial do ZIP do Node); `npm run build:installer` gerou o `.exe` criptografado; instalação silenciosa testada em pasta nova com `PATH` sem Node (`payload` decifrado/autenticado, 58 arquivos extraídos, 57 hashes de `ARQUIVOS.sha256` conferidos, `instalar.ps1` OK com Node embutido, varredura keyless em 43 arquivos), dry-run dos perfis no pacote instalado sem Node no PATH, atalhos criados com alvos corretos, execução interativa e rejeição de payload adulterado (HMAC inválido, exit 1). Detalhes em [docs/TESTES.md](docs/TESTES.md) §9.

Não exercitado ao vivo: o fluxo de **partida autenticada dentro do navegador/clones** (exige login/captcha; o adapter de clone foi validado em Edge real com wrapper sintético) e a **acurácia qualitativa do OCR/GeoCLIP** (só pipeline, tempo e entrega). **Competitive/ranqueado** segue bloqueado por assinatura (conta free no paywall `SUBSCRIBE TO PLAY`; guards e preset validados ao vivo). Team Duels 2v2, No Move, NMPZ, modo legit, extensão em Edge real, instalador silencioso+upgrade, bandeja, helper da extensão, onboarding em perfil limpo e `--maps-direct` com `google.maps` tardio (e `Encerrar host` preservando o jogo) foram exercitados ao vivo em 24–26/12/2026 (§25–§27). O **F9 (kill switch)** foi exercitado ao vivo em 24/12/2026 e em 25–26/12/2026 (overlay/HUD/card/painel removidos; hooks do main world permanecem).

---

## Checklist pós-instalação

### Base

- [ ] `instalar.bat -Verificar` termina com `RESULTADO: OK` e mostra `Node.js v24.15.0 (embutido)` (ou Node ≥ 24 do PATH se o `node\node.exe` faltar).
- [ ] `iniciar-steam.bat -DryRun` mostra o `GeoGuessr.exe` encontrado e o comando do host.
- [ ] `iniciar-steam.bat` conecta ao jogo e o HUD aparece no canto superior esquerdo.
- [ ] `RShift` abre o painel; as 6 abas básicas aparecem (e `DIAG`/`CFG` com “Avançado”); `RShift` de novo fecha.
- [ ] Na aba LOCATOR, “Fonte” está em `keyless-rpc`; após um pano, o rodapé mostra panoId, coordenadas, país e confiança.
- [ ] `F3` liga/desliga o resolver e `F4` liga/desliga o HUD.
- [ ] No perfil **Legit** (padrão): o HUD resolve o pano, mas nada é marcado nem clicado sozinho — você marca e confirma o palpite.
- [ ] `data/logs/host-*.jsonl` cresce com as decisões do host.

### Auto-pin, Autoplay e modos

- [ ] Com `-AutoPin` (ou preset **Auto-pin**): o AUTO-PIN marca o palpite na rodada atual e o GUESS é clicado (nas rodadas em que age).
- [ ] Com `-Auto`: o autoplay entra no Quickplay, joga uma partida, reconhece a tela de resultado e faz requeue após o cooldown; `F7` pausa/retoma a fila; `autoplay-*.jsonl` cresce.
- [ ] Com `-AutoLegit`: o contador do ciclo na aba PLAY sobe; ao atingir `legit_cada`, a partida seguinte é marcada como cedida (`legitCedendo`) e o palpite cai a 1.500–4.500 km do local real, com humanizer/mouse/GUESS normais.
- [ ] Com `-Team`: a fila escolhe o card TEAM DUELS 2v2 e o lobby abre o modo certo (sem clicar em SOLO DUELS).
- [ ] Com `-NoMove` / `-NMPZ` (sozinho ou somado a `-Auto`/`-AutoLegit`/`-Team`): o humanizer usa o perfil certo e o `only_move` fica desligado.
- [ ] Ao cair em Competitive/Ranked/Battle Royale: o autoplay para com `modo-ranked` em vez de clicar.

### Extensão (opcional)

- [ ] `extension/dist` carregada em `edge://extensions` sem erros; HUD e painel aparecem em `geoguessr.com`.
- [ ] `document.documentElement.dataset.ggExt` (`data-gg-ext`) aparece no `<html>` e o SW responde `gg-resolve`.

---

## Solução de problemas

| Sintoma | Causa provável | O que fazer |
|---|---|---|
| `[erro] CDP nao respondeu em http://127.0.0.1:9222` | Jogo demorou mais que ~45 s para abrir ou não subiu com CDP | Aguarde o jogo carregar e rode de novo; se necessário feche o jogo e tente outra vez |
| `[erro] GeoGuessr ja esta aberto sem CDP na porta 9222` | O jogo foi aberto pela Steam sem `--remote-debugging-port` | Feche o GeoGuessr e use `iniciar-steam.bat` |
| SmartScreen/antivírus avisa ao abrir o `.exe` | Instalador sem assinatura comercial | “Mais informações” → “Executar assim mesmo” ou use o ZIP portátil; hashes nos anexos `.sha256` |
| `[erro] Node.js >= 24 nao encontrado (nem embutido...)` | `node\node.exe` ausente (ZIP incompleto) e Node não está no PATH | Extraia o pacote completo da release ou instale Node.js 24 |
| `[erro] payload corrompido ou adulterado (HMAC invalido)` | `.exe` baixado incompleto/alterado | Baixe de novo na release e confira o `.sha256` |
| `[erro] GeoGuessr.exe nao encontrado em ...` | Instalação em outro drive/pasta | `iniciar-steam.bat -Jogo "D:\...\GeoGuessr.exe"` |
| Cliques/teclas não acontecem, `Input.dispatchMouseEvent: timeout` | App aberto por muito tempo com CDP lento (visto na run #4 após ~1h45) | Feche o app e rode o iniciador de novo; o host retoma cliques com retry quando o CDP volta |
| Log `auto-expandir-falha` / `rodada-pronta-falha` (“geometria desconhecida (N canvas)” / “mini-mapa ausente”) | Panos transitórios de revelação/resultado | Aviso não bloqueante: o host segue para o próximo pano |
| Autoplay parou com `limite-hora` | Atingiu `max_hour` partidas na última hora | Normal; aumente `--autoplay-max-hour` ou aguarde |
| Autoplay parou com `sequencia-derrotas` | Atingiu `max_loss` derrotas seguidas | Normal; ajuste `--autoplay-max-loss` (0 desliga) |
| Autoplay parou com `tela-desconhecida` | Tela atual não reconhecida (ex.: modal, anúncio, rota nova) | Veja o screenshot/log; destrave manualmente e reinicie |
| Autoplay parou com `modo-ranked` | Rota/estado de Competitive/Ranked/Battle Royale (ou `isRated: true`) | Esperado: o autoplay só opera Quickplay; volte ao Quickplay/lobby livre |
| Autoplay parou com `modo-nao-suportado` | WS reportou modo `outro` | Volte ao Quickplay ou use o perfil Auto-pin manualmente |
| `tela-desconhecida` na tela de resultado | Tela de resultado em formato inesperado | Já coberto para o formato atual (`VICTORY!`, botões-ícone); relate o caso |
| Extensão não mostra o painel | Carregada em outro perfil de navegador ou fora de `geoguessr.com` | Recarregue a extensão em `edge://extensions`, confirme `data-gg-ext` no `<html>` e recarregue a página |
| `host-wrapper: stop flag detectado, abortando` | Script auxiliar de playtest (não faz parte do pacote) | Ignore: era só do wrapper de teste |

---

## Estrutura do projeto

```text
.
├─ README.md / README.en.md
├─ LICENSE (MIT) / CHANGELOG.md / CONTRIBUTING.md / .editorconfig
├─ .github/workflows/ci.yml  CI: testes, builds, paridade core.js, guardas keyless/browser-safe
├─ docs/
│  ├─ TESTES.md              registro de verificação (testes, playtest, smoke, release)
│  ├─ SPIKE-EXTENSAO.md      avaliação debugger/DNR na extensão MV3 (Fase 5)
│  ├─ SPIKE-NATIVO.md        avaliação de injeção nativa (Electron/CEF, MinHook, DLL) (Fase 7)
│  ├─ MELHORIAS.md           histórico de melhorias e decisões
│  └─ img/                   screenshots curados do README
├─ instalar.bat / .ps1       instalador/verificador (usa node\node.exe embutido; -Atalhos cria os atalhos)
├─ iniciar-steam.bat / .ps1  abre o jogo com CDP e roda o host (perfil padrão Legit; -AutoPin para Auto-pin)
├─ iniciar-steam-autopin.bat idem + perfil Auto-pin (auto-pin + GUESS + humanizer)
├─ iniciar-steam-auto.bat    idem + autoplay Quickplay solo (perfil Autoplay solo)
├─ iniciar-steam-auto-legit.bat  idem + autoplay solo com modo legit (-AutoLegit)
├─ iniciar-steam-team.bat    idem + autoplay Quickplay Team Duels 2v2 (-Team)
├─ iniciar-steam-nomove.bat  Auto-pin adaptado a No Move (-NoMove)
├─ iniciar-steam-nmpz.bat    Auto-pin adaptado a NMPZ (-NMPZ)
├─ extensao.bat              abre a pasta da extensão e a página de extensões
├─ node/node.exe             Node.js 24.15.0 portátil embutido (verificado por SHA-256; gerado no build)
├─ data/selectors.json       seletores DOM usados pelo AUTO
│  └─ config/remoto.json    envelope assinado (seletores + aliases de rota remotos)
├─ dist/                     build JS (gerado por build/build:core)
│  ├─ core/                  core.js (bundle único), autoplay.js, tela.js, ...
│  ├─ host/node-cdp/         host CDP: cli.js, host.js, parse.js, dom.js, ...
│  └─ resolver/              resolver keyless (cache, contrato, cli)
├─ extension/dist/           extensão MV3 pronta: manifest.json, sw.js, main-hook.js, bridge.js, core.js, build-manifest.json
├─ src/                      fontes TypeScript (core, host, resolver)
├─ tests/                    testes unitários (node:test)
├─ tools/                    build-extension.mjs, empacotar.mjs, build-installer.mjs, node-portatil.mjs, installer/Instalador.cs, validate-menu.ts, ...
└─ fixtures/                 fixtures dos testes
```

`evidence/`, `node_modules/`, `dist-test/`, `data/cache/`, `data/logs/`, `release/`, `node/`, `*.zip` e `*.exe` ficam fora do Git (`.gitignore`). O ZIP e o instalador `.exe` da release ficam na página de Releases do GitHub.

---

## Desenvolvimento

```text
  src/**/*.ts --tsc--> dist/**  --esbuild--> dist/core/core.js --copia--> extension/dist/core.js
                                                  \--> extension/dist/{sw,bridge,main-hook}.js
  dist + scripts + data/selectors.json + node/node.exe --empacotar--> release/*.zip
                                                     --build-installer--> release/*-setup.exe
```

```bash
npm ci                                # instala devDependencies (esbuild, typescript, @types/node)
npm run build                         # tsc -> dist/host, dist/resolver, dist/core (modulos)
npm run build:core                    # esbuild -> dist/core/core.js (bundle IIFE)
npm run build:ext                     # esbuild -> extension/dist/* + build-manifest.json (copia core.js)
npm test                              # build:test + node --test (408 testes)
npm run empacotar                     # baixa/verifica Node portatil + staging limpo + release/geoguessr-menu-v<versao>.zip deterministico
npm run build:installer               # empacota de novo + gera release/geoguessr-menu-v<versao>-setup.exe (payload AES-256 + HMAC-SHA256)
```

O `tools/empacotar.mjs` usa allowlist explícita (`README.md`, `README.en.md`, `CHANGELOG.md`, `CONTRIBUTING.md`, `LICENSE`, `docs/TESTES.md`, `docs/MELHORIAS.md`, instaladores `.bat`/`.ps1`, `data/selectors.json`, `dist/`, `extension/dist/`, `node/node.exe`, `package*.json`), gera `ARQUIVOS.sha256` dentro do pacote (contagem no próprio `ARQUIVOS.sha256`), aborta se achar padrão de API key e produz sempre o mesmo ZIP para o mesmo conteúdo (data fixa e entradas ordenadas). O `tools/node-portatil.mjs` baixa o ZIP oficial `node-v24.15.0-win-x64.zip` para `release/cache/`, confere o SHA-256 fixado (`cc5149ea…0e62`), extrai apenas `node.exe` (SHA-256 `3331e1ff…b4a5`, 91.694.408 B) para `node/node.exe` e reutiliza o cache.

O `tools/build-installer.mjs` compila `tools/installer/Instalador.cs` (C# 5, `csc.exe` do .NET Framework 4.x) com o payload cifrado como recurso `payload.enc` e grava o `.exe` + `.sha256` em `release/`. O formato do payload é `GGM1` (4 B) + salt (16 B) + IV (16 B) + HMAC-SHA256 (32 B) + ciphertext AES-256-CBC (PKCS7); chaves de 64 B via PBKDF2-HMAC-SHA256 (100.000 iterações); o HMAC cobre `magic || salt || iv || ciphertext` (encrypt-then-MAC). O stub C# confere o HMAC em tempo constante antes de decifrar, extrai em memória (bloqueando path traversal) e valida `ARQUIVOS.sha256`.

`npm run validate:menu` (`tools/validate-menu.ts`) valida o plano de menu contra artefatos locais de auditoria que ficam fora deste repositório; não é necessário para usar o pacote.

---

## Privacidade e modo keyless

- **Nenhuma API key** no código, no bundle ou na extensão. A varredura do instalador e do empacotador falha se encontrar o padrão `AIza...`.
- **Fonte de rede**: `keyless-rpc` — a rota pública `GetMetadata` (sem chave), com fallback keyless, usada para descobrir país/coordenadas do pano; alternativa `manual`. OCR e GeoCLIP rodam 100% locais (sem rede durante a inferência); o único download opcional é o pacote GeoCLIP, iniciado por você no hub, com SHA-256 fixo.
- **Sem telemetria**: nada é enviado a servidores do projeto. Cache (`data/cache/`) e logs (`data/logs/`) ficam locais e são ignorados pelo Git.
- **Update/config remota**: o host so faz request HTTPS ao GitHub (API de releases e raw do envelope assinado) quando `--remote-config` esta ligado ou pelo botao do hub; nada de telemetria.
- O host usa apenas o CDP local do jogo (`127.0.0.1:9222`); a extensão usa apenas a permissão `storage` e `host_permissions` de `geoguessr.com`, `maps.googleapis.com`, OpenGuessr (`openguessr.com`), WorldGuessr (`worldguessr.com`), FreeGuessr (`freeguessr.com`, assets em `guesswhereyouare.info`) e Geotastic (`geotastic.net`). Nomes e domínios de clone só entram no manifesto; nenhuma API key ou cookie deles é lido, copiado ou embutido.
- O mapa do painel é desenhado localmente (Web Mercator + haversine), sem tiles externos.

---

## Versão e integridade

- Versão: **1.4.0** (`package.json`, `package-lock.json`, `src/core/nucleo.ts`, `src/host/extension/manifest.json`, `extension/dist/manifest.json`, `extension/dist/build-manifest.json`, `tools/installer/Instalador.cs`). A release **v1.4.0** consolida o conteúdo S-tier das Fases 0–6 (hooks de main world WebSocket/fetch/XHR, interceptação `Fetch.enable` com allowlist e fail-safe, instrumentação `google.maps` e modo `--maps-direct`, `ws-send` sintético e eventos HUD, injeção profunda opcional, screencast CDP opcional, card do país no HUD, tier list de 117 países e quiz offline, paridade dos clones) e as correções pós-§26 (`Encerrar host` na bandeja mantendo o jogo aberto, helper da extensão orientando a página interna e polling contínuo do `google.maps`), mantendo os modos gratuitos, auto-update assinado + config remota, humanização/sessão realista, OCR/GeoCLIP, 5 idiomas, onboarding, tray e adapters. Os releases v1.3.1, v1.3.0, v1.2.0, v1.1.0 e v1.0.0 permanecem no histórico.
- Artefatos principais do build 1.4.0 (SHA-256):
  - `dist/core/core.js` = `extension/dist/core.js`: `13287D7C732E9E44F18DBC03E330244E299A76FBE455A47B50B48481306C8952` (510.042 B)
  - `dist/core/autoplay.js`: `379F00C46C134AB81B6E01BBD39440EE7F967DCF33CF5A21402622C38DE291B4` (48.502 B)
  - `dist/core/tela.js`: `E6E84B0667865570D508ADD57DAC6E9EF2742CE1FCDDEFB79DBA07463D130F88` (17.179 B)
  - `extension/dist/build-manifest.json`: `5D19DE7D274BA71AE4E6D022ED09FF79B6A816E37851845F5C1D69E2C8A02C04` (689 B, confere com os arquivos da extensão)
  - `extension/dist/manifest.json`: `6786F6546936748D519B1D664F4FA558DD55F109DA34887F2D295B7128BDCA42` (2.042 B)
  - `extension/dist/sw.js`: `0488FF44A8755B0754C9D7D8B1D41B7D2EFF6B40E61D981AA203AF0EE889C56A` (26.685 B)
  - `extension/dist/bridge.js`: `05C2BB0FCBF200069F0202DE7BEF2E72E868CCC208639E30633907A295A77403` (19.098 B)
  - `extension/dist/main-hook.js`: `CBAF92499E8FC59DCC8345255E7B36A8FFCC5EF146DDDC8D14D32E9861FD3AC3` (82.487 B)
  - `dist/host/hooks/hooks.js`: `F91BA97209CB582D90EF905905FCF00AA431B783717A5E40C16430EF441DAAC6` (80.557 B)
  - `dist/host/node-cdp/host.js`: `56AA158EEC17F872BB898A6C34091B90EE4D29232CA8C1C8516A93F58A22EF59` (290.746 B)
  - `dist/host/node-cdp/dom.js`: `1A85941BBFDE53688721EDE0B6DE0B968271F15E753F077EB1D0B218F5DE9B90` (59.665 B)
  - `dist/host/node-cdp/cli.js`: `C9998B81B5A08185D9D2C8BB6B94D0535B5CB4429F59FB83F3050984F2980658` (42.983 B)
  - `dist/host/node-cdp/dashboard.js`: `BF6475E66C4A55CDCD7D28AF01CB6F10A4C2F4C25B7BE11E04E8250D51DB9507` (67.488 B)
  - `node/node.exe` (Node.js 24.15.0 portátil): `3331E1FFE19874215472217C5E94F5A0C6D8E18C4AC7111D3937AA0AD5E9B4A5` (91.694.408 B; ZIP oficial `node-v24.15.0-win-x64.zip` conferido contra o SHA-256 `cc5149eabd53779ce1e7bdc5401643622d0c7e6800ade18928a767e940bb0e62`)
- Anexos da release v1.4.0: `geoguessr-menu-v1.4.0-setup.exe` (instalador criptografado), `geoguessr-menu-v1.4.0.zip` (portátil, 93 arquivos, `ARQUIVOS.sha256` com 92 hashes), `geoguessr-menu-v1.4.0.zip.sig` (assinatura Ed25519 para o auto-update) e os respectivos `.sha256` (confira com `sha256sum -c` / `certutil -hashfile <arquivo> SHA256`). Os hashes do ZIP e do `.exe` ficam nesses anexos porque o conteúdo do `.exe`/ZIP inclui este README (não é possível embutir o hash do próprio arquivo).
- Histórico: hashes do ZIP v1.0.0 e dos artefatos v1.1.0/v1.2.0/v1.3.0/v1.3.1 ficam nos anexos das releases correspondentes (`ARQUIVOS.sha256` dentro de cada ZIP).
