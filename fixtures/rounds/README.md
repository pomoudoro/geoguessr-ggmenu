# fixtures/rounds — ground truth de 10 panos de rodada

10 `panoId` reais observados nas capturas CDP, para testar o resolver sem rede
(`npm run test:resolver -- --fixture fixtures/rounds/rounds.json --offline`).

## Fontes dos panos

- `evidence/2026-12-16/cdp-net.jsonl` — 3 jogos da Fase 0, 9 `panoId` de rodada
  (`VERDICT.md` §9): 8 com reveal/`pais_observado` e 1 sem reveal no snapshot.
- `evidence/2026-12-16/fase1-match/cdp-net.jsonl` — partida Solo Duels da
  Fase 1: 2 `panoId` de rodada — 1 nos 10 (10º pano) e 1 na reserva.

Os `panoId` canônicos têm 22 caracteres no alfabeto base64url
(`[A-Za-z0-9_-]{22}`); na captura WS o estado do duelo traz a forma hex-ASCII
com 44 caracteres, que decodifica para o canônico (22 bytes ASCII em hex). Os
dois são o mesmo pano; `rounds.json` e as fixtures usam sempre o canônico.
Países em `pais_observado` vêm do reveal/cc quando existiu; `null` quando não
houve reveal.

## Formato de `rounds.json`

- `v`: versão do formato (1).
- `descricao`: propósito do arquivo.
- `fontes`: arquivos de evidência de onde os panos saíram.
- `panos`: lista dos 10 panos, cada um com `panoId`, `pais_observado`,
  `origem` (fase / jogo / rodada) e `raw` (caminho relativo da fixture crua).
- `reserva`: panos extras (11º pano de rodada e panos de `LiveStreamSamples`
  do oponente, que não são pano de rodada), usados se algum `raw` falhar.

## Formato de `raw/<panoId>.json` (keyless)

Resposta crua de `POST https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata`
(rota B, RPC interno do Maps, **sem API key** e sem variável de ambiente), com
proveniência:

Request literal:

- Headers: `content-type: application/json+protobuf`,
  `x-user-agent: grpc-web-javascript/0.1`, `Referer: https://www.google.com/maps/`
- Body: `[["apiv3",null,null,null,"US",null,null,null,null,null,[[0]]],["en","US"],[[[2,"<panoId>"]]],[6]]`

Arquivo gravado (linha única JSON + `\n`, campos nesta ordem):

```json
{
  "v": 1,
  "panoId": "8gzc_5BP-ACBDvCSGoGFkw",
  "fonte": "keyless-rpc",
  "recorded_at": "2026-12-17T02:43:46.381Z",
  "endpoint": "https://maps.googleapis.com/$rpc/google.internal.maps.mapsjs.v1.MapsJsInternalService/GetMetadata",
  "request_body": "[[\"apiv3\",null,null,null,\"US\",null,null,null,null,null,[[0]]],[\"en\",\"US\"],[[[2,\"8gzc_5BP-ACBDvCSGoGFkw\"]]],[6]]",
  "http_status": 200,
  "wire_bytes": 3660,
  "body_sha256": "<sha256 hex dos bytes UTF-8 de body_raw>",
  "pais": "RW",
  "body_raw": "[[0],...texto exato recebido do Google (resp.text())..."
}
```

- `wire_bytes`: `Buffer.byteLength(body_raw, "utf8")`.
- `body_sha256`: SHA-256 hex dos bytes UTF-8 de `body_raw`.
- `pais`: token de país da resposta se casar `/^[A-Z]{2}$/`, senão `null`
  (panos sem token de país, ex.: `1B5eQeo_WrfGr4lLaZpoug`, são válidos).
- O `body_raw` é o texto exato de `resp.text()` — pode ou não começar com o
  prefixo anti-XSSI `)]}'`; o parsing remove o prefixo quando presente.

## Ground truth

Parse da rota B sobre `body_raw` (após remover prefixo XSSI `)]}'`, se houver):

- `lat/lng` = `$[1][0][5][0][1][0][2]` / `$[1][0][5][0][1][0][3]` (números
  finitos). O payload traz também panos vizinhos; só a primeira coordenada
  (`$[1][0][5][0][1][0]`) é usada.
- `pais` = `$[1][0][5][0][1][4]` quando string `/^[A-Z]{2}$/`, senão `null`.

Comparar em float cheio da fixture; exibir com 6 casas. `loc.decimals=5` é só
exibição (1e-5 ≈ 1,11 m no equador), não é a precisão da ground truth.

## Formato de `reveals.json`

Reveals reais das capturas (lat/lng pós-reveal + país), gerados por
`node tools/extract-reveals.mjs`:

```json
{
  "v": 1,
  "fonte": "evidence/2026-12-16/cdp-net.jsonl; evidence/2026-12-16/fase1-match/cdp-net.jsonl",
  "reveals": [
    {"panoId":"8gzc_5BP-ACBDvCSGoGFkw","lat":-2.450901652750299,"lng":29.091013290829228,"pais":"RW","origem":"evidence/2026-12-16/cdp-net.jsonl","ts":"2026-12-16T22:43:05.651Z"}
  ]
}
```

- Uma entrada por `panoId` de `panos[]` que tenha reveal em alguma das duas
  capturas, na ordem de `panos[]`.
- `origem` é a captura onde o reveal foi encontrado; `ts` é o `ts` do frame.
- Extração determinística e somente leitura sobre `evidence/`: aceita só
  frame pós-reveal (`hasProcessedRoundTimeout === true` ou `DuelRoundTimedOut`)
  com panorama de coordenada real (fora do placeholder `37.826655,-122.42289`);
  `pais` normalizado para maiúsculas (`null` se ausente). Sem reveal no
  snapshot → sem entrada (`1B5eQeo_WrfGr4lLaZpoug`).

## Como preencher

```powershell
node tools/record-fixtures.mjs --dry-run   # sem rede/escrita
node tools/record-fixtures.mjs             # grava os 10 raw/<panoId>.json
node tools/extract-reveals.mjs             # gera reveals.json
```

- `--fixture <caminho>`: `rounds.json` alternativo (default:
  `fixtures/rounds/rounds.json`).
- `--dry-run`: valida a fixture, não faz rede nem grava; imprime
  `DRY-RUN raw/<panoId>.json` para cada pano, exit 0.
- `--help`: uso resumido.
- Sem API key e sem variável de ambiente: a rota B é keyless.
- Validação antes de qualquer rede/dry-run: `panoId` em
  `/^[A-Za-z0-9_-]{22}$/`, `raw` string não vazia, relativa, sem `..`,
  resolvida dentro do diretório da fixture e igual a `raw/<panoId>.json`
  normalizado dentro de `raw/`; erro → exit 1.
- Coleta sequencial (sem paralelismo), timeout de 10 s por tentativa
  (`AbortController`); em HTTP 429/5xx tenta 1 retry após backoff de 1 s.
- Sucesso = HTTP 200 + JSON parseável + coordenadas finitas em
  `[1][0][5][0][1][0][2..3]`; imprime
  `OK <panoId> <status> <bytes>B pais=<XX|->`.
- Falha em um pano não grava arquivo e não interrompe os demais; imprime
  `FALHA <panoId> http=<status> <motivo>`; exit 1 se qualquer falha, 0 se os
  10 forem gravados.

## Estado atual

- **raw keyless gravado**: os 10 `raw/<panoId>.json` em `fixtures/rounds/raw/`
  (rota B `GetMetadata`, sem key; `http_status` 200 e `fonte: "keyless-rpc"`
  em todos; 2026-12-17).
- **reveals**: `reveals.json` com 9/10 panos de `panos[]`
  (`1B5eQeo_WrfGr4lLaZpoug` sem reveal no snapshot; `l094sjYOl4p0RWQCFQUkAA`
  com reveal pela `fase1-match`).
