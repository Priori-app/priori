type Payment = 'pix' | 'ton' | 'infinitePay'
type Offer = {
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
    { name: 'Formatação ABNT/Vancouver', audience: 'Estudantes e pesquisadores com manuscrito ou monografia em revisão.', includes: ['Normalização conforme as diretrizes indicadas', 'Padronização de referências e citações', 'Entrega em arquivo editável'], timeframe: '3–7 dias úteis', price: 'R$ 150–450' },
    { name: 'Kit Congresso & Slides', audience: 'Autores com pôster ou apresentação científica prevista.', includes: ['Diagramação de pôster científico', 'Slides a partir do material do autor', 'Revisão de legibilidade e consistência visual'], timeframe: '4–8 dias úteis', price: 'R$ 250–750' },
    { name: 'Assessoria/Mentoria Metodológica', audience: 'Pesquisadores que precisam estruturar uma pergunta, protocolo ou síntese.', includes: ['Sessão de orientação e discussão', 'Revisão técnica de estratégia e métodos', 'Registro dos encaminhamentos'], timeframe: 'Agendamento em 3–10 dias úteis', price: 'R$ 180–600' },
  ],
  kits: <Offer[]>[
    { name: 'Kit de Revisão Sistemática', audience: 'Equipes organizando uma revisão da literatura.', includes: ['Modelo de protocolo', 'Planilha de extração de dados', 'Checklist de planejamento'], timeframe: 'Acesso digital após confirmação', price: 'R$ 39–69', payment: 'infinitePay' },
    { name: 'Kit de Apresentação Científica', audience: 'Autores preparando comunicações orais ou pôsteres.', includes: ['Modelo de pôster editável', 'Modelo de slides', 'Checklist para envio'], timeframe: 'Acesso digital após confirmação', price: 'R$ 29–59', payment: 'ton' },
  ],

  // Projetos fictícios. Substitua os registros e configure o formulário acima.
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
