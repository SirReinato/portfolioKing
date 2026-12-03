# Deploy automático do Cloudflare Worker

```text
Contexto: o deploy acionado por push na main republicava apenas os arquivos estáticos de dist/.
Evidência: os builds dos commits 726b553 e f6e7d11 geraram um wrangler.json sem módulo principal.
Restrição: preservar a integração Git, o domínio francalabs.dev e os Secrets de runtime.
Etapa atual — Corrigir o gatilho de produção e registrar o fluxo.
Arquivos: wrangler.jsonc como entrada existente, AGENTS.md, README.md e este plano.
Passos: apontar o comando no Workers Builds para o wrangler.jsonc versionado; disparar um build de main.
Dependência: acesso à configuração do Worker portfolioking e Secrets ativos antes do deploy de validação.
Aceite: build termina com sucesso, a rota e os dois Secrets permanecem ativos e o Telegram aceita um resumo pelo domínio.
Linear: o time SIR atingiu o limite de issues.
```
