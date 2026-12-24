# Contribuindo

Obrigado pelo interesse em contribuir com o GeoGuessr Menu.

## Antes de abrir uma issue

- Rode `npm test` e confira se o problema tambem acontece na ultima `main`.
- Procure issues abertas com o mesmo sintoma.
- Para bugs de runtime, inclua: versao impressa em `node dist/host/node-cdp/cli.js --help` (ou no painel DIAG), passos para reproduzir, log relevante de `data/logs/` e o sistema usado.
- Nunca cole tokens, webhooks, chaves ou dados pessoais. O projeto e keyless: nao envie `AIza...`.

## Ambiente

- Node.js 24 (`node -v`), Windows para os scripts `.ps1`/`.bat` e para o instalador `.exe`.
- `npm ci` instala apenas dependencias de desenvolvimento (`typescript`, `esbuild`, `@types/node`). Nao ha dependencias de runtime no painel, host ou extensao.

## Fluxo

1. Crie uma branch curta a partir da `main` (`feat/...`, `fix/...`, `docs/...`).
2. Altere `src/` e, quando mudar comportamento publico, adicione ou ajuste testes em `tests/`.
3. Rode a verificacao completa:

```powershell
npm test
npm run build
npm run build:core
npm run build:ext
```

4. Se mexeu no Core (`src/core/`), confirme que `dist/core/core.js` e `extension/dist/core.js` continuam identicos (o CI confere o SHA-256) e que nao entrou `node:*`, `process` ou `require` em `src/core/` ou no nucleo do Resolver.
5. Se mexeu em instalador/empacotamento, rode `npm run empacotar` e confira `release/` localmente. Nao commite artefatos de `release/`, `node/` nem `data/`.
6. Abra o PR preenchendo o template e descreva o que foi verificado ao vivo versus apenas em teste unitario.

## Convencoes

- Codigo, comentarios e docs em pt-BR claro; identificadores publicos em portugues seguem o padrao existente (`nucleo`, `humanizer`, `autoplay`).
- Sem emojis em strings da UI.
- UI em Shadow DOM fechado, sem dependencias externas; dashboard em `127.0.0.1` sem telemetria externa.
- Strings novas da interface devem passar pelo dicionario de `src/core/i18n.ts` (PT canonico + traducao EN).
- Testes usam `node:test` + `node:assert/strict` e rodam com `npm test`.
- Preserve keybinds, kill switch, modo streamer e o comportamento do modo Legit (palpite cedido nunca pula GUESS nem o humanizer).

## Licenca

Ao contribuir voce concorda em licenciar sua contribuicao sob a licenca MIT deste repositorio.
