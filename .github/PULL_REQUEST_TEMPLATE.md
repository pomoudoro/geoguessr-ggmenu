## Resumo

<!-- O que muda e por que. Referencie a issue quando existir. -->

## Tipo

- [ ] fix
- [ ] feat
- [ ] docs
- [ ] chore/CI/release

## Como foi verificado

- [ ] `npm test` (informe a contagem)
- [ ] `npm run build` / `npm run build:core` / `npm run build:ext`
- [ ] Paridade `dist/core/core.js` == `extension/dist/core.js`
- [ ] Dry-run de `iniciar-steam.ps1` (se mexeu em launcher/host)
- [ ] Teste ao vivo (descreva o cenario; se nao rolou, diga o que ficou pendente)

## Checklist

- [ ] Sem `node:*`, `process` ou `require` em `src/core/` e no nucleo do Resolver
- [ ] Sem chaves `AIza...`, tokens ou webhooks hardcoded
- [ ] Strings novas da UI passam pelo dicionario PT/EN
- [ ] Preserva keybinds, kill switch, streamer e o modo Legit (cedido nunca pula GUESS)
- [ ] Docs/CHANGELOG atualizados quando muda comportamento publico
