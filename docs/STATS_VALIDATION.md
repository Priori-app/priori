# Motor experimental 2.0

Razões naturais transformadas por log, MD em unidades originais, estimativa intervenção menos controle. IC normal bilateral de 95%, pesos inversos de v + τ². Para SMD, g = (m1 − m2)/DP agrupado × (1 − 3/(4gl − 1)), aproximação de Hedges avec gl = n1 + n2 − 2. Variância aproximada 1/n1 + 1/n2 + g²/(2(n1+n2)). MD usa soma de variâncias das médias independentes. Correção de 0,5 em todas as células quando há zero. Estudos sem eventos em ambos os braços requerem revisão e exclusão explícita no fluxo legado.

REML resolve a equação de escore no modelo de intercepto por bisseção, até 100 duplicações de limite e 120 passos, tolerância relativa 1e−10. Não garante máximo global em perfis multimodais. Predição aproximada média ± t(0,975;k−2) × raiz de τ² + variância da média, para k ≥ 3, instável com poucos estudos.

Fixtures sintéticas nos testes advanced.test.ts usam variâncias iguais com resultado analítico e quantil t de 1 gl. Referências [Cochrane cap. 10](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-10) e [metafor](https://wviechtb.github.io/metafor/reference/escalc.html). R ausente. Executar Rscript docs/validate.R em ambiente com metafor e registrar versão. Revisão independente, datasets publicados e validação de extremos pendentes.
