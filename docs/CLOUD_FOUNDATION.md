# Priori 2.2 · Cloud Foundation

Este PR depende do PR #5. Seu ponto de partida é o commit final desse PR. A SPA continua estática e o ambiente local funciona sem Supabase. O workspace separa três espaços.

| Espaço | Identidade | Dados |
|---|---|---|
| Local anônimo | Espaço do dispositivo | Projetos, biblioteca, PDFs e resultados em IndexedDB |
| Local da conta | UUID da sessão Supabase verificada | Mesmo armazenamento, com projetos isolados pelo identificador da conta |
| Nuvem de desenvolvimento | Sessão Supabase verificada e acesso PostgreSQL por proprietário | Somente título, tipo de estudo, estado de arquivo, datas e revisão do projeto |

Entrar não copia dados. Quando autenticada, a pessoa pode retornar ao espaço anônimo. Sair, trocar de conta ou expirar a sessão troca o componente de workspace e o identificador do espaço. As ferramentas legadas continuam com dados de dispositivo. A navegação de pesquisa funciona sem cadastro. A nuvem é um catálogo separado e desativado por padrão. Sua interface lista os até cem projetos mais recentes, consulta, edita, arquiva, restaura e exporta os metadados. O banco aplica revisão a cada atualização e a interface condiciona a escrita à versão consultada. Nenhum PDF ou objeto de pesquisa é enviado pelo catálogo.

## Auth e configuração

Preencha em `.env.local` somente as variáveis públicas. Use `VITE_SUPABASE_URL=http://127.0.0.1:54321` e `VITE_SUPABASE_PUBLISHABLE_KEY` com a chave pública do ambiente local. `VITE_SUPABASE_ANON_KEY` é a alternativa legada. A variável `VITE_SUPABASE_GOOGLE_ENABLED` permanece `false` até o provedor estar configurado. `VITE_SUPABASE_CLOUD_PROJECTS=true` habilita o catálogo **somente se o endpoint Supabase for localhost ou loopback**. O build da SPA funciona com todas vazias.

Confirme o cadastro e abra os links de recuperação no navegador que iniciou o pedido. O código PKCE volta à raiz, é removido da URL e trocado pela sessão no SDK. A navegação usa `#/entrar` depois da captura. A aplicação valida a identidade retornada pelo Supabase e expira o acesso da conta quando a sessão termina. O Google usa o mesmo retorno quando habilitado. Configure a origem exata da SPA como **Site URL** e a raiz em **Redirect URLs**, sem fragmento de rota. O ambiente local usa `http://127.0.0.1:5173/` ou `http://localhost:5173/`. Para futura ativação de Auth em produção, a raiz correspondente é `https://priori.thiagossiqueira095.workers.dev/`. O catálogo permanece local mesmo com Auth em outra origem. Evite curingias no retorno. [Configuração oficial de Auth](https://supabase.com/docs/guides/auth/redirect-urls).

## Banco e permissões

A migration `0002_cloud_foundation.sql` estende as 13 tabelas existentes. Mantém chaves e vínculos. Acrescenta datas, revisão, arquivamento, limites e índice por proprietário ao catálogo. Concede explicitamente permissões aos próprios perfis e projetos. A identidade do proprietário e a revisão ficam fora das permissões de escrita do cliente. A política atual não concede acesso por compartilhamento. As tabelas científicas, de membros, decisões, IA e auditoria permanecem sob RLS e sem grants à Data API para anônimos ou autenticados. Uma migration posterior poderá abrir operações específicas após testes de autorização e revisão. [RLS no Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security).

## Validação isolada

1. Instale Docker e Supabase CLI. Num checkout de teste, confirme que a instância é descartável, com API em `127.0.0.1:54321`, sem destino de produção. Execute `supabase start` e `supabase migration up --local`.
2. Use `supabase test db` e `supabase db lint --local`. O teste SQL usa dois usuários sintéticos e reverte a transação. Valida as permissões dos 13 endpoints, leitura, criação, edição e exclusão pelo dono, negativas entre contas e restrição de identidade e permissões.
3. Com o serviço local de e-mail no endereço padrão `127.0.0.1:54324`, rode `node tests/supabase-local.mjs` usando `PRIORI_LOCAL_PUBLIC_KEY`. O script usa apenas os endpoints fixos de loopback, confirma cadastros por e-mail, recupera senha e testa logout e isolamento via Data API.
4. Para reproduzir somente PostgreSQL sem Docker, extraia uma instalação isolada do PGlite 0.6.4 fora do bundle e rode `node tests/postgres-local.mjs /caminho/absoluto/ate/dist/index.js`. O runner cria um banco efêmero, aplica as migrations e emula exclusivamente a interface de papéis e UID que o Supabase fornece ao PostgreSQL. Esse teste verifica as políticas do PostgreSQL sem depender de tokens. Não substitui a execução com GoTrue e PostgREST. [Testes de banco no Supabase](https://supabase.com/docs/guides/database/testing).

## Transferência futura

Use o UUID local e o UUID da conta como chave de origem estável. Comece com uma ação explícita que mostre campos, volume, destino e autorização. Preserve um backup válido antes de transferir e confirme o esquema e as referências. Um identificador de lote idempotente e uma restrição única no destino devem impedir importação repetida. A origem continua íntegra após transferência interrompida. Na retomada, compare o manifesto e as revisões por entidade, confirme os itens já gravados e reapresente conflitos ao pesquisador. A versão atual não associa nem importa projetos anônimos automaticamente e não transfere documentos ou dados científicos.


## Checkpoints e resultados

| CP | Estado | Evidência |
|---|---|---|
| CP-00 | Verificado | Arquitetura e 13 tabelas da migration inicial revisadas |
| CP-01 | Implementado | Fluxos reais do SDK, isolamento de sessão validada, configuração pública e limpeza de callback. Cadastro, confirmação, recuperação e Google ainda requerem Supabase disponível para validação E2E |
| CP-02 | Verificado em PostgreSQL isolado | As migrations 0001 e 0002 executaram e preservaram as relações no PGlite |
| CP-03 | Verificado em SQL, integração pendente | Dois usuários sintéticos. RLS e grants dos 13 endpoints, negativas entre contas, acesso anônimo, troca de proprietário, alteração de revisão e autoatribuição de membro |
| CP-04 | Implementado para loopback | Criar, consultar, listar, editar, arquivar, restaurar e exportar metadados. Adaptador testado com respostas e falha de transporte controladas. Persistência via Data API ainda aguarda a instância isolada |
| CP-05 | Verificado | Suíte do modo local sem Supabase. Projetos, PDFs, backup, restauração e ferramentas preservados |
| CP-06 | Parcial | 41 testes em 20 arquivos, TypeScript, build estático e E2E Chrome aprovados. Docker, Supabase CLI e endpoints locais 54321 e 54324 indisponíveis. Não executados `supabase start`, `supabase test db`, lint da CLI nem o teste de Auth/Data API |

O teste de isolamento foi executado com PGlite 0.6.4, PostgreSQL 19.0, em memória e com rollback. O build sem configuração gera o arquivo JS inicial de 357,87 kB e mantém o aviso para o PDF.js sob demanda. A auditoria das fontes não identificou segredos reais nem execução dinâmica proibida. Nenhum banco de produção foi modificado.
