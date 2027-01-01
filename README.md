# Priori — Pesquisa & Evidência em Saúde

MVP em português do Brasil para estruturar buscas, triar artigos e gerar forest plots. Desenvolvido com React, Vite, TypeScript, Tailwind CSS e lucide-react. A aplicação usa rotas por hash e pode ser hospedada como site totalmente estático. Os rascunhos, a triagem, o gráfico e o tema são guardados no navegador onde foram criados.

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
- Revise as faixas de preço, os prazos e as entregas em `services` e `kits`.
- Substitua os projetos fictícios em `projects`, desative `projectsAreExamples` quando forem reais e informe o formulário de candidatura em `application`.

Os links comerciais e de candidatura começam em branco. Os controles correspondentes ficam indisponíveis até a configuração. Os valores comerciais iniciais são ilustrativos.

## Usar as ferramentas

- **Busca** — selecione PICO, PECO ou blocos livres. A adaptação para Embase usa a interface Embase.com. As estratégias geradas são ponto de partida e devem ser testadas nas respectivas bases.
- **Triagem** — importe CSV em UTF-8, com cabeçalho e delimitador vírgula, ponto e vírgula ou tabulação. Mapeie pelo menos a coluna de título. Os atalhos I, E, D e as setas funcionam quando o foco está fora dos controles de edição. Use o Backup JSON para transferir e restaurar decisões. A importação JSON substitui a coleção atual após confirmação.
- **Forest Plot** — informe razões e seus ICs na escala original para OR, RR e HR. A transformação logarítmica é feita no cálculo. O modelo aleatório usa DerSimonian–Laird, com IC normal e p de Q calculado pela cauda da qui-quadrado. Com um estudo, o p de heterogeneidade não se aplica. Para dados 2×2, a correção de 0,5 é somada às quatro células somente se alguma delas for zero. Compare os resultados com o seu software estatístico antes de submeter.

Referência metodológica: [Cochrane Handbook, capítulo 10](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10).

## Ativar a conta opcional no Supabase

As ferramentas e seus dados locais continuam disponíveis sem conta. Projetos em nuvem, histórico sincronizado e candidatura integrada dependem de uma etapa posterior.

1. Entre no [painel do Supabase](https://supabase.com/dashboard), selecione **New project**, escolha ou crie uma organização no plano **Free**, informe o nome do projeto e escolha a região. Defina e guarde a senha do banco no painel. Aguarde a criação do projeto.
2. Em **Connect** ou **Project Settings → API Keys**, copie a URL do projeto (por exemplo, `https://seu-projeto.supabase.co`) para `VITE_SUPABASE_URL`. Copie a chave pública **Publishable** ou a chave pública legada **anon** para `VITE_SUPABASE_ANON_KEY`. As variáveis com prefixo `VITE_` são incorporadas à aplicação pública. [Chaves de API do Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
3. Em **Authentication → Sign In / Providers**, habilite **Email** e permita novos cadastros se quiser oferecer a aba Criar conta. Para confirmar e-mails no cadastro, mantenha **Confirm email** ativo. Configure **Authentication → SMTP Settings** com seu provedor para entregar confirmações e recuperações a usuários externos. [Autenticação por senha](https://supabase.com/docs/guides/auth/passwords) · [SMTP personalizado](https://supabase.com/docs/guides/auth/auth-smtp)
4. Em **Authentication → URL Configuration**, defina **Site URL** como a URL raiz de produção (por exemplo, `https://priori.pages.dev/`). Adicione a mesma URL em **Redirect URLs**. Para testar, adicione também `http://localhost:5173/` ou a URL exata usada em seu ambiente. O retorno chega à raiz e a aplicação abre `#/entrar`. Abra links de confirmação e recuperação no navegador em que foram solicitados. [URLs de retorno](https://supabase.com/docs/guides/auth/redirect-urls) · [Fluxo PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow)
5. Localmente, copie `.env.example` para `.env.local`, preencha as duas variáveis públicas e reinicie o Vite. No **Cloudflare Pages**, adicione as duas variáveis em **Settings → Variables and Secrets** para o ambiente de produção, e também para preview se desejar. Em **Workers Builds**, adicione-as nas variáveis de **Build** em **Settings → Build**, e não nas variáveis de execução do Worker. Gere um novo build após editar as variáveis. Para envio direto de `dist`, configure-as antes de rodar `npm run build` localmente. [Configuração do Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Configuração do Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
6. Para habilitar **Continuar com Google**, cadastre um cliente OAuth do Google, configure o callback exibido pelo Supabase e habilite o provedor **Google** no Supabase. Defina `VITE_SUPABASE_GOOGLE_ENABLED=true` no ambiente de build e publique novamente. [Login com Google no Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

Se as duas variáveis públicas estiverem ausentes, a aplicação continua funcionando como site estático e a tela de conta informa que a autenticação ainda não foi ativada.

## Publicar na Cloudflare

### Pages

No painel da Cloudflare, crie um projeto Pages conectado ao repositório Git. Selecione a ramificação que deseja publicar e o preset **React (Vite)**. Defina **`npm run build`** como comando de build e **`dist`** como diretório de saída. Se preferir envio direto, rode o build localmente e carregue a pasta `dist` no painel. A navegação por hash funciona ao abrir e recarregar links internos.

[Configuração de build do Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/)

### Workers Static Assets

O `wrangler.jsonc` aponta para `dist`. Já autenticado na Cloudflare, rode `npm run build` e `npx wrangler deploy`. Na integração Git do Workers Builds, use os mesmos comandos de build e publicação. Escolha o plano gratuito na conta da Cloudflare.

[Configuração de Static Assets](https://developers.cloudflare.com/workers/static-assets/binding/)

A aplicação é hospedada como arquivos estáticos. Quando ativada, a conta usa o Supabase Auth diretamente do navegador. Os dados das ferramentas continuam locais.
