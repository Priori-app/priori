# Priori — Pesquisa & Evidência em Saúde

Versão 2.1 experimental em português do Brasil para estruturar buscas, triar artigos e gerar forest plots. Desenvolvido com React, Vite, TypeScript, Tailwind CSS e lucide-react. A aplicação usa rotas por hash e pode ser hospedada como site totalmente estático. A aplicação abre na Home (`#/`). Os rascunhos, a triagem, o gráfico e o tema são guardados no navegador onde foram criados.

## Área de trabalho local

Abra `#/app/inicio` e crie um projeto. O fluxo de revisão começa no protocolo, passa pela estratégia, biblioteca, duplicatas e triagem e segue para PRISMA, extração, avaliação e síntese. O manuscrito aceita texto humano e versões. O módulo **Seleção de Estudos & PRISMA 2020** reúne as etapas do mesmo projeto. Os materiais da antiga Academy foram incorporados como ajuda nas ferramentas, com uma página de transição em `#/academy`. Consulte a [documentação da atualização](docs/PRIORI_2_1.md).

- O IndexedDB separa os projetos por identificador e espaço local ou conta. Não há sincronização. Use um perfil de navegador privado em equipamento confiável. Revisores locais compartilham acesso físico aos dados.
- Em **Configurações → Backup e migração do MVP**, guarde o arquivo antes de confirmar. A cópia converte blocos, decisões de título e entradas do gráfico e preserva o original. Confira os blocos livres e a escala. Para retornar, acesse `#/ferramentas`. Para recuperar a versão 2, exporte **projeto JSON** e restaure em projeto novo. O manifesto público e a lista de backups não são arquivos individuais de restauração.
- Em **Biblioteca**, expanda um registro e escolha **PDF e notas locais**. Limite de 25 MB por PDF, sujeito à quota do navegador. A leitura usa PDF.js sob demanda. Os anexos não são enviados nem incluídos no JSON. Notas entram no backup privado. Guarde os originais separadamente.
- Sem configuração, use a área de trabalho sem conta. Para exigir sessão nela, configure Supabase Auth e defina `VITE_REQUIRE_AUTH_FOR_TOOLS=true` no build. A flag não substitui autorização do servidor. O comportamento abaixo de prévia e cadastro refere-se às ferramentas anteriores.
- IA remota, colaboração e enriquecimento externo de metadados indisponíveis. PRISMA e avaliação metodológica parciais. Não use resultados em publicação sem validação independente. Consulte a [matriz P0/P1](docs/MATRIZ.md), os [checkpoints](docs/CHECKPOINTS.md) e a [validação estatística](docs/STATS_VALIDATION.md).

Após o build, `node tests/e2e.mjs --pdf` verifica o PDF no Chrome e `node tests/e2e.mjs` executa o fluxo sintético completo. Fora da instalação padrão do Chrome para Windows, defina `CHROME_PATH`. Na execução anterior, a tabela de planos gerou 266 px extras em 375 px. Após a correção, 27 rotas passaram em 375 e 1366 px. Uma importação de 5.500 registros levou cerca de 0,93 s localmente. Não é garantia de desempenho.

## Rodar localmente

Use Node.js 22.12 ou mais recente e execute:

```sh
npm install
npm run dev
npm test
npx tsc --noEmit
npm run build
```

Abra a URL exibida pelo Vite para desenvolver. O build de produção fica em `dist`. Use `npm run preview` para testá-lo localmente.

## Configurar marca, ofertas e projetos

Edite `src/config/site.ts`:

- Atualize marca, subtítulo e tagline. Se alterar a marca, revise também os metadados estáticos em `index.html`.
- Informe o WhatsApp com DDI e DDD, apenas dígitos, e a URL HTTPS do ORCID. Os contatos recebem o nome do pacote em uma mensagem pré-preenchida.
- Preencha os links HTTPS de Pix, Ton ou InfinitePay em `payment`. Associe o provedor a cada oferta com `payment: 'pix'`, `'ton'` ou `'infinitePay'`. Quando a oferta não tem um pagamento configurado, ela usa o WhatsApp, se disponível.
- Classifique cada oferta em `categoria` e `status` (`ativo`, `piloto` ou `em_breve`). Revise preço, prazo e entrega em `services` e `kits`. Para sondar demanda, informe um `interestUrl` HTTPS opcional; o botão fica indisponível se não houver destino configurado.
- Cadastre somente oportunidades reais em `projects` e configure um formulário de candidatura em `application` quando estiver disponível.

Os links comerciais e de candidatura começam em branco. Os controles correspondentes ficam indisponíveis até a configuração. Os serviços exibem faixas iniciais estimadas conforme o escopo. Os kits exibem prévias e preços sugeridos, com disponibilidade futura.

## Usar as ferramentas

- **Busca** — selecione PICO, PECO ou blocos livres. Você pode manter blocos no rascunho e excluí-los da string. Testar no PubMed usa a versão da consulta para essa base. A adaptação para Embase usa a interface Embase.com. As estratégias geradas são ponto de partida e devem ser testadas nas respectivas bases.
- **Triagem** — importe CSV em UTF-8, com cabeçalho e delimitador vírgula, ponto e vírgula ou tabulação. Mapeie pelo menos a coluna de título. Os atalhos I, E, D, Z (ou Ctrl+Z) e as setas funcionam fora dos campos de texto. O histórico de desfazer mantém as decisões da sessão de navegação atual. Use o Backup JSON para transferir e restaurar decisões. A importação JSON substitui a coleção atual após confirmação.
- **Forest Plot** — informe razões e seus ICs na escala original para OR, RR e HR. A transformação logarítmica é feita no cálculo. O modelo aleatório usa DerSimonian–Laird, com IC normal e p de Q calculado pela cauda da qui-quadrado. Com um estudo, o p de heterogeneidade não se aplica. Para dados 2×2, a correção de 0,5 é somada às quatro células somente se alguma delas for zero. Compare os resultados com o seu software estatístico antes de submeter.

Referência metodológica: [Cochrane Handbook, capítulo 10](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10).

## Testar acesso e ativar o Supabase Auth

Em `#/ferramentas`, a navegação e a visualização das três ferramentas com dados fictícios são públicas. Editar, importar, decidir na triagem, testar uma busca no PubMed e exportar exigem conta gratuita quando o Supabase está configurado. Com Auth ativo, a edição só é liberada após validar a sessão no Supabase. Os dados de pesquisa continuam no navegador.

- **Prévia local.** Deixe `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` ambas em branco. Acesse uma ferramenta e clique em um controle de edição, ou abra `#/entrar`. Use **Explorar em modo de prévia (testes locais)** para praticar as ações sem criar conta. Ao sair da prévia, os rascunhos ficam salvos neste navegador.
- **Bloqueio real.** Informe as duas variáveis e faça outro build. Em uma janela anônima, acesse uma ferramenta, confira a demonstração e tente editar, importar ou exportar. O modal de conta deve aparecer sem a opção de prévia local. Faça login com uma conta do projeto e repita a ação. Sair da conta deve restaurar a leitura. Uma configuração parcial ou inválida mantém a edição bloqueada.

### Configurar Supabase e Cloudflare

1. Entre no [painel do Supabase](https://supabase.com/dashboard), selecione **New project**, escolha ou crie uma organização no plano **Free**, informe o nome do projeto e escolha a região. Defina e guarde a senha do banco no painel. Aguarde a criação do projeto.
2. Em **Connect** ou **Project Settings → API Keys**, copie a URL do projeto (por exemplo, `https://seu-projeto.supabase.co`) para `VITE_SUPABASE_URL`. Copie a chave pública **Publishable** ou a chave pública legada **anon** para `VITE_SUPABASE_ANON_KEY`. As variáveis com prefixo `VITE_` são incorporadas à aplicação pública. [Chaves de API do Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
3. Em **Authentication → Sign In / Providers**, habilite **Email** e permita novos cadastros se quiser oferecer a aba Criar conta. Para confirmar e-mails no cadastro, mantenha **Confirm email** ativo. Configure **Authentication → SMTP Settings** com seu provedor para entregar confirmações e recuperações a usuários externos. [Autenticação por senha](https://supabase.com/docs/guides/auth/passwords) · [SMTP personalizado](https://supabase.com/docs/guides/auth/auth-smtp)
4. Em **Authentication → URL Configuration**, defina **Site URL** como a URL raiz de produção (por exemplo, `https://priori.pages.dev/`). Adicione a mesma URL em **Redirect URLs**. Para testar, adicione também `http://localhost:5173/` ou a URL exata usada em seu ambiente. O retorno chega à raiz e a aplicação abre `#/entrar`. Abra links de confirmação e recuperação no navegador em que foram solicitados. [URLs de retorno](https://supabase.com/docs/guides/auth/redirect-urls) · [Fluxo PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow)
5. Localmente, copie `.env.example` para `.env.local`, preencha as duas variáveis públicas e reinicie o Vite. No **Cloudflare Pages**, adicione as duas variáveis em **Settings → Variables and Secrets** para o ambiente de produção, e também para preview se desejar. Em **Workers Builds**, adicione-as nas variáveis de **Build** em **Settings → Build**, e não nas variáveis de execução do Worker. Gere um novo build após editar as variáveis. Para envio direto de `dist`, configure-as antes de rodar `npm run build` localmente. [Configuração do Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Configuração do Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
6. Para habilitar **Continuar com Google**, cadastre um cliente OAuth do Google, configure o callback exibido pelo Supabase e habilite o provedor **Google** no Supabase. Defina `VITE_SUPABASE_GOOGLE_ENABLED=true` no ambiente de build e publique novamente. [Login com Google no Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

Use as rotas `#/entrar?modo=login`, `#/entrar?modo=cadastro` e `#/entrar?modo=recuperar` para abrir a aba correspondente. O painel em `#/painel` mostra apenas dados deste navegador e retoma a última ferramenta usada.

## Publicar na Cloudflare

### Pages

No painel da Cloudflare, crie um projeto Pages conectado ao repositório Git. Selecione a ramificação que deseja publicar e o preset **React (Vite)**. Defina **`npm run build`** como comando de build e **`dist`** como diretório de saída. Se preferir envio direto, rode o build localmente e carregue a pasta `dist` no painel. A navegação por hash funciona ao abrir e recarregar links internos.

[Configuração de build do Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/)

### Workers Static Assets

O `wrangler.jsonc` aponta para `dist`. Já autenticado na Cloudflare, rode `npm run build` e `npx wrangler deploy`. Na integração Git do Workers Builds, use os mesmos comandos de build e publicação. Escolha o plano gratuito na conta da Cloudflare.

[Configuração de Static Assets](https://developers.cloudflare.com/workers/static-assets/binding/)

A aplicação é hospedada como arquivos estáticos. Quando ativada, a conta usa o Supabase Auth diretamente do navegador. Os dados das ferramentas continuam locais.
