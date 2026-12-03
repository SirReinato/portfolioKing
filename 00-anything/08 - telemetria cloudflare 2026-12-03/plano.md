# Telemetria no Cloudflare Worker

```text
Contexto: o domínio francalabs.dev usa o Worker portfolioking.
Restrições: manter o domínio e os assets existentes. Secrets apenas no Cloudflare.
Etapa 1 — Adaptar a função e publicar os assets pelo Worker existente.
Arquivos: worker/index.js, wrangler.jsonc, .env.example, .gitignore.
Passos: mover a rota, usar bindings e Web Crypto, encaminhar os demais pedidos aos assets.
Dependências: catálogo, build Vite, acesso ao Worker e secrets do Telegram.
Aceite: roteamento, rate limit, privacidade e edição do resumo testados.
Etapa 2 — Validar e entregar.
Arquivos: testes de telemetria, AGENTS.md e README.md.
Passos: lint, build, dry-run Wrangler, Graphify, desktop/mobile, push,
deploy de portfolioking e teste real de criação e edição em francalabs.dev.
Dependências: autenticação do Cloudflare e configuração dos secrets.
Linear: criação da issue recusada pelo limite de issues do time SIR.
```
