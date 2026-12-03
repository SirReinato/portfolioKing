# 👑 Renato França | Portfólio v2.0

<div align="center">

![Versão](https://img.shields.io/badge/vers%C3%A3o-2.0.0-63C1A4?style=for-the-badge)
![Status](https://img.shields.io/badge/status-ativo%20%26%20modernizado-B6EADA?style=for-the-badge)
![Deploy](https://img.shields.io/badge/deploy-vercel-06022F?style=for-the-badge&logo=vercel)

<p align="center">
  <b>Portfólio de Renato França, desenvolvedor full-stack com forte experiência em front-end, integrações e automação.</b>
</p>

[🌐 Acessar Portfólio Online](https://renato-franca.vercel.app/) • [💼 LinkedIn](https://www.linkedin.com/in/renato-fran%C3%A7a-0014b3195/) • [🐙 GitHub](https://github.com/SirReinato)

</div>

---

## 📖 Sobre o Projeto

O portfólio passou por uma **repaginação de 100% da arquitetura e da experiência de usuário (versão 2.0)**. O objetivo foi modernizar completamente o visual, eliminando gargalos de layout e padrões legados, mantendo a identidade visual única e a paleta de cores original (roxo profundo, azul elétrico, ciano e menta).

### ✨ Novidades da Versão 2.0:
- **Single Page Application Fluida:** Navegação suave entre seções via âncoras inteligentes e observer de rolagem.
- **Glassmorphism Header:** Cabeçalho fixo moderno com desfoque de fundo (*backdrop-filter*) e menu responsivo animado para mobile.
- **Barra de Progresso de Rolagem:** Indicador sutil e dinâmico de leitura no topo da página.
- **Avatar 3D Interativo:** Retrato profissional de estúdio tech com anel gradiente giratório (*conic-gradient*), halo luminoso volumétrico, *badges* flutuantes e efeito de inclinação 3D (*Tilt*) que responde ao movimento do cursor.
- **Seção Sobre & Habilidades:** Apresentação profissional com uma faixa de habilidades em loop, controle de pausa e lista estática com movimento reduzido.
- **Vitrine de Projetos Renovada:** Grid responsivo e fluído com cards modernos e modal nativo com animações de entrada/saída via `AnimatePresence`.
- **Performance de Alto Nível:** Zero dependências pesadas legadas (adeus Bootstrap, SCSS modules fragmentados, carrosséis pesados e modais externos).

---

O título do Hero tem uma passagem de brilho em Full-Stack. Na vitrine, o card de Peças Mozi recebe um foco de luz que acompanha o ponteiro. Os dois efeitos respeitam a preferência por movimento reduzido.

### Projetos em destaque

- **Peças Mozi** reúne triagem de documentos, cálculos, geração assistida por IA, revisão humana e exportação para Word.
- **N1 GuidePro** conecta documentação de suporte a busca, APIs e Supabase.
- **Guia Econômico** integra um painel financeiro a autenticação, persistência e entrada de despesas por webhook.

O cabeçalho (desktop e mobile) e o Hero baixam diretamente o currículo em PDF, com o perfil full-stack e os mesmos três projetos em destaque, na ordem da vitrine.

## 🛠️ Tecnologias Utilizadas

- **[React 18](https://react.dev/):** Biblioteca declarativa e reativa para interfaces modernas.
- **[Vite 5](https://vitejs.dev/):** Build tool ultrarrápida com Hot Module Replacement instantâneo.
- **[Styled Components](https://styled-components.com/):** CSS-in-JS com tema centralizado (`theme.js`), design tokens, tipografia e breakpoints padronizados.
- **[Framer Motion](https://www.framer.com/motion/):** Animações suaves de layout, gestos interativos (hover/tap), física de molas (*spring physics*) e transições de entrada no viewport (`whileInView`).

---

## 📂 Estrutura do Projeto

```text
src/
├── components/          # Componentes reutilizáveis
│   ├── AnimatedSection/ # Wrapper com revelação suave ao rolar
│   ├── Footer/          # Rodapé moderno com redes sociais e contato
│   ├── Header/          # Header com glassmorphism e menu mobile
│   ├── ProjectCard/     # Card de projeto com efeito 3D e hover
│   ├── ProjectModal/    # Modal animado com detalhes e links
│   └── ScrollProgress/  # Barra indicadora de scroll no topo
├── data/
│   └── projects.json    # Dados centralizados dos projetos do portfólio
├── pages/               # Seções principais da aplicação
│   ├── About/           # Seção Sobre mim e Habilidades técnicas
│   ├── Hero/            # Apresentação de destaque e Avatar 3D
│   └── Portfolio/       # Grid e visualização dos projetos
├── styles/
│   ├── GlobalStyles.js  # Reset CSS moderno e estilizações globais
│   └── theme.js         # Paleta de cores, tipografia, breakpoints e sombras
├── App.jsx              # Montagem central da aplicação
└── main.jsx             # Ponto de entrada do React
```

---

## 🚀 Como Executar Localmente

### Pré-requisitos
- [Node.js](https://nodejs.org/) 22, conforme `.nvmrc`
- Gerenciador de pacotes `npm`

### Passo a Passo

1. **Clone o repositório:**
   ```bash
   git clone https://github.com/SirReinato/portfolioKing.git
   cd portfolioKing
   ```

2. **Instale as dependências:**
   ```bash
   npm install
   ```

3. **Inicie o servidor de desenvolvimento:**
   ```bash
   npm run dev
   ```

4. **Acesse no seu navegador:**
   ```text
   http://localhost:5173
   ```

5. **Para gerar o build de produção:**
   ```bash
   npm run build
   ```

---

## Telemetria do portfólio

O site mede o tempo com a página visível e registra quais projetos tiveram os detalhes abertos, quais links de site e repositório foram clicados e se houve clique no currículo, e-mail, GitHub ou LinkedIn. Os cliques de cada tipo aparecem uma vez por visita. Uma visita corresponde a um carregamento da página, com pausa quando a aba fica oculta. O tempo indica visibilidade, inclusive se a página ficar aberta sem interação.

A função `/api/telemetria` cria uma mensagem no Telegram e edita a mesma mensagem com as atualizações. O cliente envia atualizações a cada 30 segundos com a página visível, após novos cliques ou ao ocultar a página. Visitas com menos de cinco segundos e sem cliques ficam de fora. O envio no fechamento depende do navegador e da rede. O comprovante usado para edição expira em 24 horas e fica na memória da página.

Essa coleta respeita Do Not Track e Global Privacy Control. O resumo leva horário de registro, tempo visível e eventos predefinidos. O fluxo dispensa cookies, armazenamento local, IP, localização, referrer e identificador reutilizável do visitante.

### Ativação na Vercel

1. Gere o token no BotFather. Abra o chat de destino e envie `/start` ao bot ou dê ao bot permissão de publicação no grupo ou canal.
2. Obtenha o ID do destino com `getUpdates`, conforme a [documentação da Bot API](https://core.telegram.org/bots/api#getupdates), e configure `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` e `TELEMETRY_ORIGIN` nas variáveis de **Production** do projeto Vercel. Use o domínio canônico com HTTPS e sem barra final, como `https://renato-franca.vercel.app`. O arquivo `.env.example` contém valores de exemplo.
3. Configure um limite por IP para `POST /api/telemetria` no [Vercel Firewall](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting), considerando as atualizações periódicas. A validação de origem protege contra chamadas de outros sites no navegador. O limite de borda protege o bot contra excesso de chamadas diretas.
4. Após o deploy, abra a URL canônica e clique em um projeto. Confira se o bot publica o resumo e edita a mesma mensagem ao receber as próximas interações.

A função fica inativa quando falta configuração. O Vite desativa a coleta em `npm run dev`, e `npm run preview` serve somente os arquivos do build. Os testes da API usam um Telegram simulado.

## Mapa do código

Instale a CLI oficial com `uv tool install graphifyy==0.9.96` e confirme que `graphify --version` está disponível no terminal. Na raiz do projeto, execute `npm run graphify` para gerar o mapa local de código. Abra `graphify-out/graph.html` no navegador.

## MCP shadcn e React Bits

Em um projeto confiável no Codex, abra uma nova sessão após atualizar o repositório para carregar o MCP shadcn de `.codex/config.toml`. O catálogo `@react-bits` está em `components.json`. Para testar, peça ao Codex para procurar `AnimatedContent` no React Bits.

Essa configuração permite consultar o catálogo. Ao incorporar um item, revise suas dependências e adapte os estilos para styled-components.

## 📬 Contato

- **Desenvolvedor:** Renato França
- **E-mail:** `contato@francalabs.dev`, disponível no link com Star Border no rodapé.
- **GitHub:** [@SirReinato](https://github.com/SirReinato)
- **LinkedIn:** [Renato França](https://www.linkedin.com/in/renato-fran%C3%A7a-0014b3195/)

---

<p align="center">Desenvolvido com 💙 e React por Renato França</p>
