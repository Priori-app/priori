# Priori 2.1

Base `a5791fb`, merge do PR #4. O checkout inicial estava limpo. Baseline sem variáveis de build Supabase ou IA, com 29 testes, TypeScript, build e E2E anterior aprovados. A aplicação usa HashRouter, IndexedDB, componentes React, Vite e distribuição estática em dist. Nenhuma migração de banco foi necessária para o redesign.

## Rotas e dados

A navegação pública usa Início, Ferramentas, Serviços & Kits, Projetos e Área de trabalho. Entrar e Painel mantêm sua função de conta e acesso aos recursos legados. Os fluxos legados em ferramentas continuam consultando as chaves originais. No workspace, cada projeto mantém seus registros, histórico e configurações. O arquivamento é reversível e via metadado, sem excluir anexos ou decisões. O perfil individual fica privado por espaço, separado de participantes. Campos legados ficam preservados nos projetos. O backup JSON continua excluindo PDFs, que devem ser guardados à parte.

`#/academy` e `#/app/academy` orientam a transição. Os exercícios aparecem dentro das ferramentas correspondentes e consultam o progresso salvo anteriormente. Já `#/app/selecao?etapa=fluxograma` e as outras etapas compartilham os registros do projeto ativo. Duplicatas, Triagem e PRISMA mantêm rotas compatíveis. A Biblioteca continua disponível diretamente.

## CP-06B · comparação funcional

A [aplicação de referência](https://prisma-thiago.lovable.app/) foi lida no Chrome. Foram observados painéis de dados e aparência, colagem, importação CSV, idioma, citação, limpar, exportar, motivos de exclusão, fluxos de bases e outras fontes e instruções para editar, mover e restaurar caixas. Os números exibidos ali foram tratados como exemplo. Nenhum código ou layout da aplicação foi copiado. O [PRISMA Executive](https://www.prisma-statement.org/prisma-2020-flow-diagram) distingue modelos novos e atualizados, com ou sem outras fontes. A adaptação cita PRISMA 2020 e CC BY 4.0.

| Capacidade | Referência observada | Priori antes | Priori 2.1 e limite |
|---|---|---|---|
| Entrada e configuração | Colar, CSV e grupos de campos | CSV/RIS/BibTeX/NBIB e contagens manuais | Revê colunas CSV, registra origem e lote e preserva PDFs e paginação. Colagem do MVP segue disponível na ferramenta legada |
| Triagem e seleção | Uma tela de números agregados. Não foi verificado um fluxo por artigo | Módulos separados de duplicatas e triagem | Oito etapas no mesmo projeto. Critérios, duas etapas, conflitos, histórico e decisões locais preservados |
| Fluxo de bases | Identificação, remoções, recuperação, motivos e inclusão | Derivação de registros e decisões com edição manual | Mantém a matemática, mostra origens, alerta para pendências e exporta decisões e contagens |
| Outras fontes | Coluna com sites, organizações e citações | Não havia | Origem por registro, contagem automática ou dados externos manuais com reconciliação explícita. Quatro variantes de revisão e remoções documentadas |
| Apresentação | PT, aparência, mover caixas e restaurar | Diagrama de largura e rótulos fixos | PT/EN, título, rótulos, largura, espaçamento, arraste, controles de direção, zoom e restauração por modelo |
| Saídas | Controle Exportar e Citar visíveis. Formatos não confirmados | SVG, PNG, JSON e impressão | Mantém saídas e acrescenta CSV de decisões finais, origem e opções de aparência no JSON |

O fluxo automático deriva da seleção do projeto. O modo manual usa campos distintos e mantém o histórico. Antes de submissão, confira a correspondência entre o diagrama e os dados, particularmente quando houver fontes complementares. Não foram ativados serviços externos de IA, autenticação ou colaboração nesta atualização.


## Checkpoints e verificação

| CP | Estado | Evidência |
|---|---|---|
| CP-01 | Concluído | PR #4 na main. Baseline aprovada e rotas inventariadas |
| CP-02 | Concluído | Sete serviços, cinco prévias de kits, um perfil informado, contatos comerciais vazios e Connect sem oportunidades fictícias |
| CP-03 | Concluído | Home, menu público responsivo, acesso por teclado e links de conta e tema |
| CP-04 | Concluído | Visão geral derivada do projeto, criação, gerenciamento, arquivamento reversível e configurações separadas. Exclusão individual ficou fora desta entrega |
| CP-05 | Concluído | Ajuda contextual, página de transição e progresso legado preservado |
| CP-06 | Concluído | Protocolo, busca, biblioteca, triagem, análise e relato com apresentação refinada. Algoritmos e precisão das exportações preservados |
| CP-06B | Concluído | Quatro modelos, arraste e controles acessíveis, contagens de outras fontes e remoções documentadas. Ver detalhamento abaixo |
| CP-07 | Concluído | 32 testes em 17 arquivos, TypeScript, build estático e E2E aprovados |

Comandos executados pelo npm do ambiente. `npm test`, `npm run typecheck`, `npm run build` e `node tests/e2e.mjs`. Não foi preciso reinstalar dependências. Sem variáveis de Supabase ou IA no build. Chrome 159.0.8154.113 validou 28 rotas em 375, 768, 1024, 1366 e 1920 px. O E2E também cobriu o menu móvel por teclado, tema escuro, PDF local, importações de duas bases, deduplicação, conflito, recuperação, CSV/SVG/PNG, modo manual, restauração, alternância de projetos e arquivamento. A importação sintética de 5.500 referências levou 1,571 s na execução final. O Vite sinalizou o módulo de PDF.js de 501,34 kB, carregado sob demanda.

Contraste calculado dos pares principais. Texto secundário no fundo principal em 7,34:1 no claro e 7,31:1 no escuro. Azul-marinho em branco com 11,50:1 e azul claro em carvão com 7,31:1. Sem auditoria formal de acessibilidade. A busca por padrões de segredos e código proibido retornou zero ocorrências nas fontes, testes e worker. Sem alteração em src/lib/stats, armazenamento, migrações ou dependências. Não houve merge nem deploy.

### Comparação visual

Antes, o menu do workspace listava todos os módulos com o mesmo peso e repetia o formulário de criação e a restauração. Agora, o menu separa espaço de trabalho, pesquisa e recursos complementares. A visão geral resume dados do projeto ativo. A Home passa a indicar as 12 bases de sintaxe preliminar e a disponibilidade real de oportunidades, serviços e kits. As capturas desta rodada registram o estado posterior da Home, da visão geral e do PRISMA em 375 e 1366 px.

## Fechamento do CP-06B

O fluxo Seleção de Estudos & PRISMA 2020 oferece quatro variantes, revisão nova e atualizada com bases e registros, cada uma com opção de outras fontes. A variante atualizada explicita estudos e relatórios anteriores, os identificados nesta etapa e a sobreposição conferida. Campo ausente permanece desconhecido. Para fontes importadas, a contagem de inclusão conjunta usa os próprios identificadores de estudos e relatórios. A coluna manual é usada somente na ausência de registros importados dessas fontes. Uma revisão manual exige documentar a conferência de duplicação antes de consolidar valores. Agregados externos, por natureza, dependem da conferência do pesquisador. Remoções anteriores à triagem são registros explícitos com motivo, e duplicatas ficam em categoria própria. A interface não executa nenhuma automação de elegibilidade.

A prévia SVG permite arrastar ou mover pelas quatro direções, atualiza as conexões e grava as coordenadas por projeto e modelo. Ajuste e zoom afetam a prévia. SVG, PNG 2× e impressão usam as mesmas posições com margem de conteúdo. JSON inclui origens, modo de preenchimento e auditoria. Há exportação separada dos motivos. O modelo manual preserva os registros e a cópia de totais salva o estado anterior. A apresentação editorial é uma adaptação de [PRISMA 2020](https://www.prisma-statement.org/prisma-2020-flow-diagram) sob CC BY 4.0. Valores e classificação das fontes legadas devem ser conferidos ao migrar.

Linha de base desta rodada com 32 testes, tipos, build e E2E aprovados. Fechamento com 36 testes em 18 arquivos, `npm run typecheck`, `npm run build`, `node tests/e2e.mjs --pdf` e `node tests/e2e.mjs`. O E2E cobre as quatro variantes, movimento por controles e arraste, recarga, restauração do layout, exportações, modo manual, recuperação do leitor PDF e regressão das rotas em 375, 768, 1024, 1366 e 1920 px. A varredura por construções proibidas e padrões de segredos não encontrou ocorrências. Mantido o aviso de tamanho do PDF.js carregado sob demanda.
