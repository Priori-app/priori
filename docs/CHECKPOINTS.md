# Execução Priori 2.0

Ordem de dependência CP-00 inventário → 01 persistência → 02 protocolo → 03 busca → 04 biblioteca → 05 duplicatas → 06 seleção → 07 PRISMA → 08 extração e avaliação → 09 estatística → 10 relato e auditoria. Etapas sem registro estão não iniciadas. Cada linha registra o commit pelo assunto único. Checks locais por linha em checkout limpo de variáveis externas, com Node 24 e npm via node ../npm/package/bin/npm-cli.js test, ./node_modules/.bin/tsc.cmd --noEmit e node ../npm/package/bin/npm-cli.js run build. Contagem de testes aprovados, zero falhas ou ignorados e tipos/build OK salvo indicação. E2E consolidado no fechamento. Comparar bundle inicial, 5.500 referências sintéticas, fluxos 375px/desktop e fórmulas analíticas. Docker, Supabase CLI e Rscript ausentes.

| CP | Data local | Testes | Evidência e limites | Commit |
|---|---|---|---|---|
| cp-00 | 2027-01-01 13:26 | 11 | Concluído e verificado. docs/ARCHITECTURE.md, JS 357,05 kB. Tema, marca, botões vazios, triagem agrupada, grid e rascunho presentes no MVP. | docs(cp-00): registra arquitetura e baseline |
| cp-01 | 2027-01-01 13:29 | 13 | Parcial. src/lib/storage e Desk. Testes de migração e revisão. RLS não executada. Sincronização e matriz de permissões incompletas. | feat(cp-01): isola projetos no IndexedDB |
| cp-02 | 2027-01-01 13:29 | 14 | Documents.tsx. DOCX e snapshots testados. Checklist de registro básico. | feat(cp-02): versiona protocolo e gera Word |
| cp-03 | 2027-01-01 13:30 | 15 | Strategy.tsx. Doze estruturas. Adaptadores preliminares, sem equivalência validada, consulta NLM e filtros avançados pendentes. | feat(cp-03): adiciona estratégias multibase |
| cp-04 | 2027-01-01 13:31 | 17 | Library.tsx. Quatro formatos e 5500 sintéticos no fake-indexeddb. Pendentes PDF, integrações, mapeamento avançado e desfazer lote. | feat(cp-04): importa e pagina referências |
| cp-05 | 2027-01-01 13:32 | 18 | Duplicates.tsx. Índices DOI, PMID e título, Jaccard e decisão humana. Fusão de campos, Levenshtein e lotes pendentes. | feat(cp-05): compara duplicatas e vincula relatos |
| cp-06 | 2027-01-01 13:32 | 19 | Review.tsx. Consenso e recuperação locais. Sigilo servidor e paginação da seleção pendentes. | feat(cp-06): registra seleção em duas etapas |
| cp-07 | 2027-01-01 13:33 | 20 | Prisma.tsx. Referência Lovable inacessível. Modelo para revisão nova por bases apenas, faltam outros fluxos, reconciliação e motivos detalhados. | feat(cp-07): audita rascunho PRISMA por registros |
| cp-08 | 2027-01-01 13:34 | 21 | Extraction.tsx. RoB 2 preliminar e GRADE manual. Pendentes domínios específicos, avaliações múltiplas, validação de unidades e painéis. | feat(cp-08): vincula extração e julgamentos aos incluídos |
| cp-09 | 2027-01-01 13:35 | 23 | Analysis.tsx e stats/advanced.ts. Validação analítica parcial. R, Egger, subgrupos, influência e validação independente pendentes. | feat(cp-09): calcula efeitos contínuos e REML |
