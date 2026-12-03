# Telemetria do portfólio no Telegram

O manual forneceu o modelo de mensagem consolidada por visita. Neste projeto, a unidade medida é o carregamento da página, com o cronômetro pausado enquanto a aba está oculta. A API atualiza a mensagem por meio de um comprovante assinado.

```text
Contexto: medir tempo visível e cliques nos projetos, links externos, currículo e contato.
Restrições: credenciais apenas na Vercel, eventos de catálogo, sem banco, sem cookies ou armazenamento local.
Etapa 1 — Cliente. Arquivos: src/telemetry/, App.jsx, ProjectCard, Portfolio, ProjectModal, Header, Hero e Footer.
Passos: medir visibilidade, marcar controles e consolidar os eventos.
Dependências: catálogo local e controles existentes.
Aceite: pausa em segundo plano, suporte a clique, teclado e toque, DNT e GPC.
Etapa 2 — API. Arquivos: api/telemetria.js e .env.example.
Passos: validar origem e dados, enviar e editar a mensagem, assinar comprovante.
Dependências: contrato dos eventos e Bot API.
Aceite: segredos server-side, rejeição de dados inválidos, entrega idempotente para edição.
Etapa 3 — Entrega. Arquivos: README.md, AGENTS.md e testes nesta pasta.
Passos: validar API, desktop/mobile, lint, build e Graphify, depois enviar a branch.
Dependências: etapas 1 e 2.
Aceite: testes aprovados e branch publicada. Entrega real depende de token novo, chat autorizado e deploy configurado.
Linear: time SIR identificado. Criação da issue recusada pelo limite do plano gratuito.
```

## Validação local

- Use o Node.js 22. Após `npm run build`, gere o Worker com `npx wrangler@4.170.0 deploy --dry-run --outdir .wrangler/telemetry-test` e execute `node --test "<pasta>/telemetria.test.mjs"`. A API usa respostas simuladas da Bot API.
- Para o teste de navegador, execute `npm run build` e sirva o resultado com `npm run preview -- --host 127.0.0.1 --port 4173`. Execute `node "<pasta>/navegador.mjs"` com Playwright e Chromium disponíveis. Se o pacote estiver fora do projeto, use `PLAYWRIGHT_PACKAGE` para apontar para ele. O Playwright respeita `PLAYWRIGHT_BROWSERS_PATH` e aceita um executável instalado via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.
- O teste de navegador valida teclado, toque, links dos projetos, download mobile, tempo com a página visível e Global Privacy Control. O endpoint simulado usa a mesma função de produção e o Telegram simulado recebe a criação e a edição do resumo.
