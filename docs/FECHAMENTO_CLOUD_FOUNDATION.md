# Fechamento da Cloud Foundation

## Auditoria Git e produção

| Referência | Estado verificado |
|---|---|
| PR #5 | Integrado à main em `246782b` |
| PR #6 | Encerrado como integrado. O merge `00f49ea` está em `feat/priori-product-refinement`, que era a base do PR, e não é ancestral da main |
| Branch de validação | Parte de `246782b` e reaplica os quatro commits do PR #6 com referência ao SHA de origem. O schema parte das migrations existentes |
| Produção | O HTML público carregava `/assets/index-C-DHefWV.js`, compatível com o build verificado da Priori 2.1. O SHA‑256 do JavaScript público coincide com o build sem configuração do checkout de `246782b`. O painel Cloudflare não foi consultado |

O PR #6 está fechado e seu destino histórico não pode ser alterado para reabrir o merge. O proprietário deve revisar o diff da branch de validação contra main antes de autorizar uma entrega adicional. Os quatro modelos PRISMA e os dados locais são preservados.

## Verificação reproduzível

A trilha rápida usa `npm ci`, `npm test`, `npm run typecheck`, `npm run build` e `node tests/e2e.mjs` com as variáveis VITE do Supabase ausentes. Informe `CHROME_PATH` se o navegador não estiver no caminho padrão.

A trilha completa usa Node 24, Docker funcional e Supabase CLI 2.76.8 no checkout isolado. Os serviços usam loopback. Garanta que as portas 54321, 54324 e 5173 estejam livres.

1. Execute `supabase start`, `supabase migration up --local`, `supabase test db` e `supabase db lint --local --level error`.
2. Use apenas a chave **Publishable** ou **anon** pública da instância local, em `PRIORI_LOCAL_PUBLIC_KEY`. Não cole a saída completa de `supabase status` em chat ou logs.
3. Rode `node tests/supabase-local.mjs`. O teste cria duas contas sintéticas, confirma e-mail via Mailpit, verifica PKCE, recuperação, login, logout e rejeição de token expirado. Exercita a Data API com operações permitidas e negadas, revisão concorrente e arquivamento. As contas sintéticas ficam no ambiente de teste descartável.
4. Para incluir o navegador, execute Vite em `127.0.0.1:5173` com `VITE_SUPABASE_URL=http://127.0.0.1:54321`, a chave pública de desenvolvimento e `VITE_SUPABASE_CLOUD_PROJECTS=true`. No processo que roda o teste, defina `PRIORI_AUTH_BROWSER=1` e `CHROME_PATH`. O teste confirma a leitura dos metadados após recarga e a saída da conta.

O TTL de 60 segundos se aplica ao ambiente descartável em `supabase/config.toml`, para exercitar a expiração sem esperar uma hora. Não replique essa configuração em produção. O workflow de integração executa na branch de validação ou por disparo manual, sem credenciais de nuvem.

## Portões para aprovação e publicação

- **Aprovação.** Confirme o E2E sem Supabase e a execução integral do Auth, Mailpit, PostgreSQL e PostgREST de teste. Um teste em PGlite verifica o motor RLS e os grants, mas não aprova os caminhos HTTP nem o fluxo de sessão.
- **Integração.** Após os testes da pilha completa, revise a comparação com main. A aprovação e o merge dependem do proprietário. Não execute novamente migrations cujo histórico já esteja registrado no banco de destino.
- **Supabase hospedado.** Antes de qualquer alteração autorizada, confirme o projeto de destino, compare o histórico de migrations e prepare backup e recuperação. Configure confirmação de e-mail, entrega por SMTP apropriado e a URL raiz `https://priori.thiagossiqueira095.workers.dev/` como Site URL/redirect permitido. Use um projeto separado para staging. [URLs de redirecionamento](https://supabase.com/docs/guides/auth/redirect-urls).
- **Cloudflare.** Nas variáveis de **build**, use `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` ou a chave pública anon legada e mantenha `VITE_SUPABASE_CLOUD_PROJECTS=false` no site hospedado. Confira a branch de produção, o SHA aprovado e o artefato antes de autorizar o deploy. O catálogo de metadados está deliberadamente limitado ao Supabase de loopback. Habilitá-lo para um ambiente remoto é uma decisão posterior. [Configuração de builds do Workers](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/).

Projetos de pesquisa, PDFs, protocolos, referências e decisões permanecem no dispositivo. A transferência futura exige backup, confirmação explícita, chaves de identidade, idempotência, versionamento, log de recuperação e reconciliação. Consulte [Cloud Foundation](CLOUD_FOUNDATION.md) e [o plano do PR #7](PR_7_PLANEJAMENTO.md).


## Evidência local

Executados 41 testes Vitest em 20 arquivos, TypeScript, build estático sem configuração Supabase e o E2E existente no Chrome. Também foram aplicadas as migrations 0001 e 0002 em PostgreSQL isolado com PGlite, verificando os 13 endpoints e dois usuários sintéticos. Mantido o aviso de tamanho do PDF.js sob demanda. Não houve alteração nas migrations ou nas ferramentas científicas.
