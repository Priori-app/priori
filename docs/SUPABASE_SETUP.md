# Ambiente isolado

Siga os callbacks e variáveis de build do README. VITE_REQUIRE_AUTH_FOR_TOOLS=false mantém /app local. Ative somente com Auth funcional. Configure Google separadamente. No ambiente descartável use supabase start e supabase migration up --local. Execute psql "$DEV_DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql. Faça dump antes de migrar e teste restauração em outra instância. Reverter a SPA mantendo as chaves antigas é possível. A exclusão no servidor depende de administrador autorizado.

RLS não executada. O script cobre apenas ativação e anonimato. Antes de produção testar grants, convites, remoção, duas contas, escopos adulterados e cegamento. Somente proprietário gerencia membros, administrador e revisor escrevem conteúdo próprio, leitor consulta conteúdo comum. Decisões ficam privadas por autor. Sem bucket, envio, sincronização ou colaboração habilitados.
