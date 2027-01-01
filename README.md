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

## Publicar na Cloudflare

### Pages

No painel da Cloudflare, crie um projeto Pages conectado ao repositório Git. Selecione a ramificação que deseja publicar e o preset **React (Vite)**. Defina **`npm run build`** como comando de build e **`dist`** como diretório de saída. Se preferir envio direto, rode o build localmente e carregue a pasta `dist` no painel. A navegação por hash funciona ao abrir e recarregar links internos.

[Configuração de build do Pages](https://developers.cloudflare.com/pages/configuration/build-configuration/)

### Workers Static Assets

O `wrangler.jsonc` aponta para `dist`. Já autenticado na Cloudflare, rode `npm run build` e `npx wrangler deploy`. Na integração Git do Workers Builds, use os mesmos comandos de build e publicação. Escolha o plano gratuito na conta da Cloudflare.

[Configuração de Static Assets](https://developers.cloudflare.com/workers/static-assets/binding/)

A Fase 1 inteira roda no cliente. O futuro Supabase Auth/Postgres pertence à Fase 2.
