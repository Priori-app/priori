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
  description?: string
  format?: string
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
  tagline: 'Da pergunta científica à evidência.',
  replyTime: '24 a 48 horas úteis',
  contactEmail: '',
  commercialForm: '',
  legal: {
    name: 'Thiago de Sousa Siqueira',
    email: 'thiagossiq9@outlook.com.br',
  },
  team: [
    {
      name: 'Thiago de Sousa Siqueira',
      affiliation:
        'Estudante de Medicina (5º período) — Afya UNINOVAFAPI, Teresina - PI.',
      orcid: 'https://orcid.org/0009-0001-4213-4264',
      distinction: 'Menção honrosa no COMEC',
      bio: 'Estudante de Medicina com interesse em pesquisa científica em saúde, revisões sistemáticas, metanálises e rigor metodológico.',
    },
  ],

  // Preencha o número com DDI e DDD, só dígitos. Em branco, o botão fica indisponível.
  whatsapp: '',
  // Cole URLs HTTPS completas. Em branco, o link fica indisponível.
  orcid: 'https://orcid.org/0009-0001-4213-4264',
  application: '',
  payment: { pix: '', ton: '', infinitePay: '' } satisfies Record<
    Payment,
    string
  >,

  services: <Offer[]>[
    {
      categoria: 'artigos',
      status: 'ativo',
      name: 'Formatação ABNT / Vancouver',
      audience:
        'Estudantes e pesquisadores com manuscrito ou monografia em revisão.',
      includes: [
        'Normalização conforme as diretrizes indicadas',
        'Padronização de referências e citações',
        'Entrega em arquivo editável',
      ],
      timeframe: '2 a 4 dias úteis',
      price: 'R$ 60 – R$ 150',
      description:
        'Normalização editorial de manuscritos e trabalhos elaborados pelo autor.',
    },
    {
      categoria: 'apresentacoes',
      status: 'ativo',
      name: 'Kit Congresso (Resumo + Pôster/Slides)',
      audience: 'Autores com pôster ou apresentação científica prevista.',
      includes: [
        'Diagramação de pôster científico',
        'Slides a partir do material do autor',
        'Revisão de legibilidade e consistência visual',
      ],
      timeframe: '3 a 5 dias úteis',
      price: 'R$ 90 – R$ 190',
      description:
        'Apoio, revisão, formatação e apresentação a partir do material científico produzido pelo próprio autor.',
    },
    {
      categoria: 'mentoria',
      status: 'ativo',
      name: 'Mentoria Metodológica (1:1)',
      audience:
        'Pesquisadores que precisam estruturar uma pergunta, protocolo ou síntese.',
      includes: [
        'Sessão de orientação e discussão',
        'Revisão técnica de estratégia e métodos',
        'Registro dos encaminhamentos',
      ],
      timeframe: 'Agendamento em 24–48h úteis',
      price: 'R$ 80 (60 min) ou R$ 260 (4 sessões)',
      description:
        'Orientação individual sobre decisões de método e organização da pesquisa.',
    },
    {
      categoria: 'revisao',
      status: 'ativo',
      name: 'Revisão de Estratégia de Busca',
      audience: 'Equipes com uma estratégia bibliográfica em elaboração.',
      includes: [
        'Auditoria de descritores MeSH, Emtree e DeCS',
        'Conferência de sintaxe em PubMed, Scopus, Embase e BVS',
        'Registro dos ajustes sugeridos',
      ],
      timeframe: '2 a 3 dias úteis',
      price: 'R$ 70 – R$ 140',
      description: 'Revisão da estratégia elaborada pela equipe de pesquisa.',
    },
    {
      categoria: 'artigos',
      status: 'ativo',
      name: 'Auditoria de Checklists & PRISMA 2020',
      audience: 'Autores preparando o envio de um manuscrito.',
      includes: [
        'Conferência de PRISMA, STROBE, CONSORT ou CARE',
        'Indicação de itens de relato pendentes',
      ],
      timeframe: '2 a 4 dias úteis',
      price: 'R$ 90 – R$ 160',
      description: 'Verificação do relato em relação à diretriz aplicável.',
    },
    {
      categoria: 'apresentacoes',
      status: 'ativo',
      name: 'Diagramação de Tabelas e Figuras Científicas',
      audience: 'Autores com tabelas e gráficos a padronizar.',
      includes: [
        'Padronização editorial de tabelas e gráficos',
        'Ajuste de legibilidade em figuras como Forest Plot',
      ],
      timeframe: '2 a 3 dias úteis',
      price: 'R$ 60 – R$ 130',
      description:
        'Apresentação editorial das tabelas e figuras a partir dos dados fornecidos.',
    },
    {
      categoria: 'revisao',
      status: 'ativo',
      name: 'Estruturação de Planilha de Extração de Dados',
      audience: 'Equipes preparando uma revisão ou metanálise.',
      includes: [
        'Template de extração e dicionário de variáveis',
        'Padronização de campos a partir do protocolo, sem fabricação de dados',
      ],
      timeframe: '2 a 3 dias úteis',
      price: 'R$ 80 – R$ 150',
      description: 'Estrutura de coleta baseada no protocolo da pesquisa.',
    },
  ],
  kits: <Offer[]>[
    {
      categoria: 'kits',
      status: 'em_breve',
      name: 'Kit Revisão Sistemática — Fluxo Completo',
      audience: 'Equipes organizando uma revisão da literatura.',
      includes: [
        'Modelo de protocolo',
        'Planilha de extração de dados',
        'Checklist de planejamento',
      ],
      timeframe: 'Em breve',
      format: 'DOCX + XLSX',
      price: 'R$ 39',
    },
    {
      categoria: 'kits',
      status: 'em_breve',
      name: 'Kit Congresso (Pôster + Resumo + Slides)',
      audience: 'Autores preparando comunicações orais ou pôsteres.',
      includes: [
        'Modelo de pôster editável',
        'Modelo de slides',
        'Checklist para envio',
      ],
      timeframe: 'Em breve',
      format: 'PPTX + DOCX + PDF',
      price: 'R$ 29',
    },
    {
      categoria: 'kits',
      status: 'em_breve',
      name: 'Checklist de Submissão para Periódicos',
      audience: 'Autores na etapa de submissão.',
      includes: [
        'Lista de verificação editável',
        'Controle de arquivos, metadados e declarações',
      ],
      timeframe: 'Em breve',
      format: 'PDF + checklist editável',
      price: 'R$ 19',
    },
    {
      categoria: 'kits',
      status: 'em_breve',
      name: 'Guia Prático de PICO/PECO e Busca Booleana',
      audience: 'Estudantes e equipes iniciando buscas estruturadas.',
      includes: [
        'Exercícios de PICO e PECO',
        'Exemplos de operadores, descritores e sinônimos',
      ],
      timeframe: 'Em breve',
      format: 'PDF',
      price: 'R$ 25',
    },
    {
      categoria: 'kits',
      status: 'em_breve',
      name: 'Modelo de Pré-projeto de TCC em Saúde',
      audience: 'Estudantes estruturando seu próprio pré-projeto.',
      includes: [
        'Modelo editável com perguntas orientadoras',
        'Estrutura para problema, objetivos, método e cronograma',
      ],
      timeframe: 'Em breve',
      format: 'DOCX ABNT',
      price: 'R$ 29',
    },
  ],

  plans: [
    [
      'Gratuito',
      'R$ 0',
      'Projetos locais, busca, seleção de estudos e análise experimental',
    ],
    ['Profissional', 'Em breve', 'Sob consulta'],
    ['Institucional', 'Em breve', 'Sob consulta'],
  ],
  projects: [] as Project[],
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
    return (
      'https://wa.me/' + site.whatsapp + '?text=' + encodeURIComponent(message)
    )
  }
}
