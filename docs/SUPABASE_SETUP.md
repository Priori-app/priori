# Ambiente Supabase isolado

O guia [Cloud Foundation](CLOUD_FOUNDATION.md) descreve os callbacks, as variáveis públicas, o ambiente descartável, as migrations e os testes de isolamento. O catálogo de metadados exige endpoint local e sessão real. Projetos, referências, decisões e PDFs permanecem no IndexedDB.

O teste SQL foi executado em PostgreSQL em memória com PGlite. Antes de aprovar uma configuração do Supabase, repita a validação com o banco local, Auth e Data API. As tabelas de colaboração e ciência não estão abertas à Data API nesta etapa.
