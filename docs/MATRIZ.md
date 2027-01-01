# Priori 2.0 · matriz de aceite

Estado no fechamento do rascunho. As contagens em CHECKPOINTS são acumuladas. Os caminhos de componentes abaixo são relativos a src/v2. E2E indica o fluxo sintético de tests/e2e.mjs no Chrome, sem sessão real.

| Prioridade e CP | Implementação | Evidência | Situação e limites |
|---|---|---|---|
| P0 00 | docs/ARCHITECTURE.md e inventário do MVP | 11 testes iniciais | Verificado localmente |
| P0 01 | Desk, src/lib/storage, src/lib/auth.ts, supabase/ | storage.test.ts, E2E criação, reabertura e restauração | Parcial. Migração por cópia corrigida para termos, decisões e gráfico. Espaços no IndexedDB, sem sincronização. SQL e políticas sem execução. Permissões e cegamento remoto pendentes |
| P0 02 | Documents, protocolo e versões | Documents.test.ts, E2E Word | Parcial. Edição, histórico, DOCX e impressão. Registro e validações por desenho incompletos |
| P0 03 | Strategy, 12 estruturas e sugestões por base | Strategy.test.ts, E2E registro de busca | Parcial. Sintaxes preliminares. Sem validação automática de descritores, filtros avançados ou integração NLM |
| P0 04 | Library, Pdf, IndexedDB | Library.test.ts, storage.test.ts, E2E CSV/RIS e --pdf | Parcial. CSV, RIS, BibTeX e NBIB básicos. PDF local e notas por página funcionais. Sem enriquecimento externo de metadados, mapeamento avançado ou desfazer lote |
| P0 05 | Duplicates | Duplicates.test.ts, E2E confirmação | Parcial. DOI, PMID, título, Jaccard, decisões e vínculo de estudo. Sem fusão de campos, lotes ou Levenshtein |
| P0 06 | Review | Review.test.ts, E2E conflito A/B, consenso e texto completo | Parcial. Dois revisores simulam o fluxo no mesmo navegador. Sem isolamento entre pessoas no dispositivo. Carrega coleção inteira |
| P0 07 | Prisma | Prisma.test.ts e E2E SVG | Parcial. Revisão nova por bases, contagem, motivos após leitura, edição manual, SVG, PNG, JSON e impressão. Faltam outros modelos, reconciliação completa e revisão da figura |
| P0 08 | Extraction | Extraction.test.ts, E2E inclusão, desfecho e campo de avaliação | Parcial. RoB 2 preliminar e GRADE manual. ROBINS-I, QUADAS-2, JBI e AMSTAR 2 têm campos genéricos, sem instrumentos completos. Faltam avaliações múltiplas, consistência de unidades e painéis |
| P0 09 | Analysis, Diagnostics, src/lib/stats | stats.test.ts, advanced.test.ts, diagnostics.test.ts, E2E gráfico, subgrupos, omissão, CSV, SVG e PNG | Experimental. MD, g aproximado, DL, REML, predição, subgrupos sob efeito comum, influência, leave-one-out, funil e Egger restrito a MD. Sem execução em R, validação independente, cobertura ampla de extremos ou personalização completa |
| P1 10 | Extras, Documents | Extras.test.ts, E2E backup, Academy, IA desligada | Parcial. Manifesto e inventário com backup privado opcional, sem pacote completo de figuras. IMRaD e versões, sem checklists completos ou inserção rastreável de todas as figuras. Quatro exercícios introdutórios. IA apenas instruções copiáveis, Worker indisponível e histórico remoto pendente |
| P1 10 | src/components/Marketplace.tsx, src/config/site.ts | Rotas e largura no Chrome | Parcial. Filtros, amostras de estrutura, planos sem cobrança, equipe configurável. Sem perfil público ou candidatura integrada. Exemplos do MVP identificados. Configurar contatos e remover exemplos antes de operar |

Não executar migrações em produção. Revisão jurídica, metodológica e estatística independente, credenciais, validação de Auth/RLS e revisão de acessibilidade completa permanecem pendentes. Não há garantia de reabertura offline da SPA. Não inserir dados identificáveis de pacientes.
