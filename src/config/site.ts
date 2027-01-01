type Payment = 'pix' | 'ton' | 'infinitePay'
export const categories = {
  revisao: 'Revisão & Meta-análise',
  artigos: 'Artigos & Normas',
  apresentacoes: 'Apresentações',
  mentoria: 'Mentoria',
  kits: 'Kits Digitais',
} as const

export type Category = keyof typeof categories
export type Offer = {
  categoria: Category
  status: 'ativo' | 'piloto' | 'em_breve'
  // URL HTTPS opcional de lista de interesse para ofertas em teste.
  interestUrl?: string
  name: string
  audience: string
  includes: string[]
  timeframe: string
  price: string
  payment?: Payment
}

type Project = {
  topic: string
  design: string
  stage: string
  roles: string[]
  status: 'Aberto' | 'Em andamento' | 'Encerrado'
  criteria: string
}

export const site = {
  // Atualize também o título e a descrição em index.html se mudar a marca.
  brand: 'Priori',
  subtitle: 'Pesquisa & Evidência em Saúde',
  tagline: 'Do protocolo ao forest plot, sem atalho.',

  // Preencha o número com DDI e DDD, só dígitos. Em branco, o botão fica indisponível.
  whatsapp: '',
  // Cole URLs HTTPS completas. Em branco, o link fica indisponível.
  orcid: '',
  application: '',
  payment: { pix: '', ton: '', infinitePay: '' } satisfies Record<Payment, string>,

  // Conteúdo inicial ilustrativo. Revise escopo, prazo e faixa antes de publicar.
  services: <Offer[]>[
    { categoria: 'artigos', status: 'ativo', name: 'Formatação ABNT/Vancouver', audience: 'Estudantes e pesquisadores com manuscrito ou monografia em revisão.', includes: ['Normalização conforme as diretrizes indicadas', 'Padronização de referências e citações', 'Entrega em arquivo editável'], timeframe: '3–7 dias úteis', price: 'R$ 150–450' },
    { categoria: 'apresentacoes', status: 'ativo', name: 'Kit Congresso & Slides', audience: 'Autores com pôster ou apresentação científica prevista.', includes: ['Diagramação de pôster científico', 'Slides a partir do material do autor', 'Revisão de legibilidade e consistência visual'], timeframe: '4–8 dias úteis', price: 'R$ 250–750' },
    { categoria: 'mentoria', status: 'ativo', name: 'Assessoria/Mentoria Metodológica', audience: 'Pesquisadores que precisam estruturar uma pergunta, protocolo ou síntese.', includes: ['Sessão de orientação e discussão', 'Revisão técnica de estratégia e métodos', 'Registro dos encaminhamentos'], timeframe: 'Agendamento em 3–10 dias úteis', price: 'R$ 180–600' },
    { categoria: 'revisao', status: 'piloto', name: 'Revisão de Estratégia de Busca', audience: 'Equipes com uma estratégia bibliográfica em elaboração.', includes: ['Auditoria de descritores MeSH, Emtree e DeCS', 'Conferência de sintaxe em PubMed, Scopus, Embase e BVS', 'Registro dos ajustes sugeridos'], timeframe: '3–7 dias úteis', price: 'R$ 150–380' },
    { categoria: 'artigos', status: 'piloto', name: 'Auditoria de Checklists & PRISMA 2020', audience: 'Autores preparando o envio de um manuscrito.', includes: ['Conferência de PRISMA, STROBE, CONSORT ou CARE', 'Indicação de itens de relato pendentes'], timeframe: '3–6 dias úteis', price: 'R$ 140–360' },
    { categoria: 'apresentacoes', status: 'piloto', name: 'Diagramação de Tabelas e Figuras Científicas', audience: 'Autores com tabelas e gráficos a padronizar.', includes: ['Padronização editorial de tabelas e gráficos', 'Ajuste de legibilidade em figuras como Forest Plot'], timeframe: '4–8 dias úteis', price: 'R$ 180–500' },
    { categoria: 'revisao', status: 'em_breve', name: 'Estruturação de Planilha de Extração de Dados', audience: 'Equipes preparando uma revisão ou metanálise.', includes: ['Template de extração e dicionário de variáveis', 'Padronização de campos a partir do protocolo, sem fabricação de dados'], timeframe: '4–8 dias úteis', price: 'R$ 160–420' },
  ],
  kits: <Offer[]>[
    { categoria: 'kits', status: 'ativo', name: 'Kit de Revisão Sistemática', audience: 'Equipes organizando uma revisão da literatura.', includes: ['Modelo de protocolo', 'Planilha de extração de dados', 'Checklist de planejamento'], timeframe: 'Acesso digital após confirmação', price: 'R$ 39–69', payment: 'infinitePay' },
    { categoria: 'kits', status: 'ativo', name: 'Kit de Apresentação Científica', audience: 'Autores preparando comunicações orais ou pôsteres.', includes: ['Modelo de pôster editável', 'Modelo de slides', 'Checklist para envio'], timeframe: 'Acesso digital após confirmação', price: 'R$ 29–59', payment: 'ton' },
    { categoria: 'kits', status: 'piloto', name: 'Checklist de Submissão para Periódicos', audience: 'Autores na etapa de submissão.', includes: ['Lista de verificação editável', 'Controle de arquivos, metadados e declarações'], timeframe: 'Acesso digital após confirmação', price: 'R$ 19–39' },
    { categoria: 'kits', status: 'piloto', name: 'Guia Prático de PICO/PECO e Busca Booleana', audience: 'Estudantes e equipes iniciando buscas estruturadas.', includes: ['Exercícios de PICO e PECO', 'Exemplos de operadores, descritores e sinônimos'], timeframe: 'Acesso digital após confirmação', price: 'R$ 29–59' },
    { categoria: 'kits', status: 'em_breve', name: 'Modelo Estruturado de Pré-projeto de TCC em Saúde', audience: 'Estudantes estruturando seu próprio pré-projeto.', includes: ['Modelo editável com perguntas orientadoras', 'Estrutura para problema, objetivos, método e cronograma'], timeframe: 'Acesso digital após confirmação', price: 'R$ 29–59' },
  ],

  // Projetos fictícios. Substitua os registros e configure o formulário acima.
  team: [] as string[],
  plans: [['Gratuito','Ferramentas locais'],['Profissional','Em estudo · sincronização'],['Institucional','Em estudo · gestão de equipes']],
  samples: ['Extração | ID do estudo · fonte · desfecho · unidade · valor','Busca | população AND intervenção · base · data · total'],
  projectsAreExamples: true,
  projects: [
    { topic: 'Saúde cardiometabólica em adultos com diabetes tipo 2', design: 'Revisão sistemática', stage: 'Preparação do protocolo', roles: ['Estratégia de busca · 1 vaga', 'Triagem independente · 2 vagas'], status: 'Aberto', criteria: 'Leitura de artigos em inglês e disponibilidade para reuniões quinzenais.' },
    { topic: 'Monitoramento de desfechos em estudos de obesidade', design: 'Revisão de escopo', stage: 'Extração de dados', roles: ['Extração e conferência · equipe definida'], status: 'Em andamento', criteria: 'Familiaridade com extração padronizada de dados.' },
    { topic: 'Indicadores de adesão em intervenções de atividade física', design: 'Estudo metodológico', stage: 'Síntese concluída', roles: ['Equipe completa'], status: 'Encerrado', criteria: 'Experiência com registro e padronização de indicadores.' },
  ] satisfies Project[],
}

export function externalUrl(value: string): string | undefined {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:') return url.href
  } catch {
    return undefined
  }
}

export function whatsappUrl(message: string): string | undefined {
  if (/^\d{10,15}$/.test(site.whatsapp)) {
    return 'https://wa.me/' + site.whatsapp + '?text=' + encodeURIComponent(message)
  }
}
