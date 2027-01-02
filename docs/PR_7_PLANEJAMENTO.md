# PR #7 · Planejamento do fluxo científico

## Objetivo

Orientar da criação do projeto até a análise científica, preservando o trabalho feito no Priori e permitindo retomar qualquer etapa. O planejamento começa após o fechamento da Cloud Foundation. Os módulos existentes e o IndexedDB continuam como fonte do trabalho científico.

## Entregas propostas

1. **Assistente em etapas.** Identificação, desenho, pergunta, elegibilidade, planejamento e revisão antes de criar. Salvar um rascunho local recuperável. A criação deve ser idempotente e permitir continuar no workspace existente. Não alterar projetos legados na abertura.
2. **Percursos por desenho.** Revisão sistemática liga PICO/PECO, protocolo, busca, seleção, PRISMA, extração e síntese. Revisão de escopo usa PCC, mapeamento de fontes e extração apropriada. Para estudos primários, oferecer planejamento e checklist adequados e deixar explícitos os módulos não pertinentes. Manter acesso às ferramentas independentes.
3. **Integração científica.** Preparar contratos entre etapas com os identificadores de projeto, estudo e relatório. Mudanças posteriores em critérios, seleção ou desfechos devem produzir uma indicação de impacto, rastreável ao protocolo e à revisão que originaram o resultado. Evitar cópias não rastreáveis.
4. **Progresso a partir de evidência.** Definir estados verificáveis por etapa, como rascunho, decisão pendente, conflito e conclusão registrada. Exibir numerador, denominador e motivo do bloqueio. Uma etapa sem dados permanece pendente. Não inferir qualidade científica pelo percentual.
5. **Preparação para IA contextual.** Mapear os pontos onde o pesquisador poderia pedir ajuda e a autorização necessária para ler material privado. Preparar critérios de citação, proveniência, revisão humana e logs. Provedores, RAG, envio automático e decisões por IA ficam fora deste plano.
6. **Integridade e testes.** Preservar versões, decisões originais, motivos, autoria científica e exports. Validar criação, recarga, backup/restauração, edição de protocolo, conflitos e regressão de modelos PRISMA. Usar somente dados sintéticos nos testes. Resultados e alertas continuam derivados de regras determinísticas.

## Critérios para iniciar

Aprovar a Cloud Foundation e confirmar quais dados continuam no dispositivo. Revisar quais desenhos têm percurso completo e quais começam com suporte limitado. Só planejar sincronização após definir consentimento, idempotência, detecção de divergências e recuperação. Nenhum novo recurso do PR #7 está implementado nesta entrega.
