import { readFileSync } from 'node:fs'

const countryDataset = JSON.parse(readFileSync(new URL('./countryProfiles.json', import.meta.url), 'utf8'))

export const countries = [
  ...countryDataset.countries,
]

export const governableCountries = countries
  .filter((country) => country.independent)
  .sort((first, second) => first.name.localeCompare(second.name, 'pt-BR'))
export const countryDataSources = countryDataset.sources

export const campaignSettings = {
  maxTurns: 6,
  maxInfluence: 5,
  startingInfluence: 3,
  influencePerTurn: 1,
  criticalThreshold: 15,
}

export const campaignIndicators = [
  { id: 'diplomacy', label: 'Diplomacia' },
  { id: 'stability', label: 'Estabilidade' },
  { id: 'economy', label: 'Economia' },
  { id: 'welfare', label: 'Bem-estar social' },
  { id: 'security', label: 'Segurança e soberania' },
  { id: 'resources', label: 'Recursos sustentáveis' },
]

const action = (id, label, cost, effects) => ({ id, label, cost, effects })

export const campaignEvents = [
  {
    value: 'coalition-reform',
    label: 'Pressão por reforma na coalizão',
    description: 'Partidos que sustentam o governo condicionam seu apoio a mudanças em um pacote de serviços públicos.',
    category: 'Política interna',
    severity: 'Alta',
    urgency: 'Alta · decisão nesta rodada',
    context: 'Uma negociação legislativa fictícia aproxima-se de um prazo orçamentário; a coalizão permanece funcional, mas divergências sobre prioridades vieram a público.',
    affected: ['Governo e parlamento', 'Servidores públicos', 'Usuários de serviços essenciais'],
    benefits: ['Uma reforma negociada pode melhorar serviços e ampliar legitimidade.', 'A revisão pode reduzir gastos ineficientes.'],
    risks: ['Concessões aceleradas podem pressionar o orçamento.', 'Um impasse pode enfraquecer a governabilidade.'],
    shortTerm: ['Votação do pacote', 'Confiança na coalizão'],
    longTerm: ['Qualidade institucional', 'Acesso e continuidade dos serviços'],
    resources: ['Capital político', 'Orçamento público', 'Capacidade administrativa'],
    futureDevelopments: ['A coalizão pode apresentar um acordo alternativo.', 'Uma auditoria pode identificar espaço para uma reforma gradual.'],
    actions: [
      action('coalition-dialogue', 'Negociar um pacote faseado', 0, { stability: 5, welfare: 3, economy: -1 }),
      action('coalition-audit', 'Condicionar a reforma a uma auditoria independente', 1, { stability: 2, welfare: 2, security: 1, economy: 1 }),
      action('coalition-delay', 'Adiar a votação e preservar o texto atual', 0, { stability: -3, welfare: -2, economy: 1 }),
    ],
  },
  {
    value: 'inflation-shock',
    label: 'Pressão inflacionária sobre itens essenciais',
    description: 'Uma interrupção fictícia de oferta eleva preços de alimentos e energia e reduz o poder de compra.',
    category: 'Economia',
    severity: 'Alta',
    urgency: 'Alta · efeitos já observáveis',
    context: 'A pressão é concentrada em famílias de baixa renda; analistas divergem sobre quanto do choque será temporário.',
    affected: ['Famílias de baixa renda', 'Pequenos negócios', 'Banco central e ministério da economia'],
    benefits: ['Uma resposta focalizada pode proteger o consumo essencial.', 'Revisar gargalos de oferta pode reduzir vulnerabilidade futura.'],
    risks: ['Subsídios amplos podem agravar o déficit.', 'Austeridade rápida pode reduzir serviços e atividade econômica.'],
    shortTerm: ['Preços de alimentos e energia', 'Poder de compra'],
    longTerm: ['Confiança econômica', 'Sustentabilidade fiscal'],
    resources: ['Reserva fiscal', 'Estoques estratégicos', 'Capacidade de distribuição'],
    futureDevelopments: ['A oferta pode normalizar ou permanecer restrita.', 'A negociação de importações pode alterar preços e dependência externa.'],
    actions: [
      action('inflation-targeted-relief', 'Criar apoio temporário focalizado', 2, { welfare: 5, stability: 2, economy: -3 }),
      action('inflation-supply-talks', 'Negociar abastecimento e monitorar preços', 1, { diplomacy: 2, economy: 3, welfare: 2, resources: -1 }),
      action('inflation-fiscal-restraint', 'Priorizar contenção fiscal e adiar novos gastos', 0, { economy: 3, welfare: -4, stability: -1 }),
    ],
  },
  {
    value: 'trade-treaty',
    label: 'Acordo comercial regional em negociação',
    description: 'Países vizinhos oferecem acesso ampliado a mercados em troca de regras comuns e compromissos de longo prazo.',
    category: 'Diplomacia e tratados',
    severity: 'Moderada',
    urgency: 'Moderada · prazo de negociação próximo',
    context: 'O texto é hipotético e ainda pode ser alterado; setores exportadores apoiam a abertura, enquanto outros pedem salvaguardas.',
    affected: ['Exportadores e trabalhadores', 'Consumidores', 'Países signatários'],
    benefits: ['Novos mercados podem apoiar empregos e investimento.', 'Regras comuns podem reduzir incerteza comercial.'],
    risks: ['Dependência de poucos mercados pode aumentar.', 'Setores menos competitivos podem enfrentar custos de adaptação.'],
    shortTerm: ['Termos de acesso ao mercado', 'Expectativas de investimento'],
    longTerm: ['Diversificação econômica', 'Autonomia regulatória'],
    resources: ['Capacidade de negociação', 'Infraestrutura logística', 'Apoio a trabalhadores'],
    futureDevelopments: ['O texto pode incluir salvaguardas adicionais.', 'Uma cláusula de revisão pode permitir ajustes futuros.'],
    actions: [
      action('treaty-sign-with-review', 'Assinar com cláusulas de revisão', 2, { diplomacy: 5, economy: 4, welfare: 1, security: -1 }),
      action('treaty-negotiate-safeguards', 'Renegociar salvaguardas setoriais', 1, { diplomacy: 3, economy: 2, welfare: 2 }),
      action('treaty-decline', 'Recusar o texto e manter as regras atuais', 0, { security: 2, diplomacy: -3, economy: -2 }),
    ],
  },
  {
    value: 'maritime-delimitation',
    label: 'Disputa fictícia de delimitação marítima',
    description: 'Dois governos apresentam interpretações diferentes sobre uma área marítima com potencial econômico ainda não confirmado.',
    category: 'Disputa geopolítica',
    severity: 'Alta',
    urgency: 'Alta · evitar escalada',
    context: 'Não há confronto em curso. A divergência envolve mapas e direitos de exploração; a área e as alegações são inteiramente fictícias.',
    affected: ['Comunidades costeiras', 'Setores pesqueiro e energético', 'Governos envolvidos'],
    benefits: ['Uma comissão conjunta pode reduzir incerteza e compartilhar dados.', 'Uma solução jurídica pode reforçar previsibilidade regional.'],
    risks: ['Atos unilaterais podem ampliar tensão diplomática.', 'A exploração prematura pode causar danos ambientais.'],
    shortTerm: ['Segurança marítima', 'Negociação bilateral'],
    longTerm: ['Soberania e previsibilidade jurídica', 'Proteção dos ecossistemas'],
    resources: ['Capital diplomático', 'Dados geográficos', 'Capacidade de monitoramento civil'],
    futureDevelopments: ['Uma mediação regional pode ser oferecida.', 'Novas informações podem reduzir ou intensificar as divergências.'],
    actions: [
      action('maritime-joint-commission', 'Propor comissão técnica conjunta', 1, { diplomacy: 5, security: 2, resources: 2 }),
      action('maritime-legal-mediation', 'Solicitar mediação jurídica internacional', 2, { diplomacy: 4, security: 3, stability: 1 }),
      action('maritime-unilateral-claim', 'Reafirmar a posição nacional unilateralmente', 0, { security: 4, diplomacy: -5, stability: -1 }),
    ],
  },
  {
    value: 'intelligence-allegation',
    label: 'Alegação de interferência externa',
    description: 'Um relatório preliminar aponta possível interferência estrangeira em instituições nacionais, mas as evidências ainda são incompletas.',
    category: 'Segurança e inteligência',
    severity: 'Alta',
    urgency: 'Alta · verificar antes de agir',
    context: 'A origem do relatório não foi confirmada. Uma resposta precipitada pode comprometer direitos individuais e relações diplomáticas.',
    affected: ['Instituições públicas', 'Cidadãos potencialmente monitorados', 'País citado no relatório'],
    benefits: ['Uma apuração independente pode proteger instituições e credibilidade.', 'Compartilhar evidências verificadas pode facilitar cooperação.'],
    risks: ['Acusações sem prova podem prejudicar pessoas e relações externas.', 'A demora pode deixar vulnerabilidades institucionais sem resposta.'],
    shortTerm: ['Integridade da apuração', 'Confiança pública'],
    longTerm: ['Segurança institucional', 'Direitos civis e relações diplomáticas'],
    resources: ['Analistas independentes', 'Supervisão judicial', 'Canais diplomáticos'],
    futureDevelopments: ['A apuração pode confirmar, refutar ou não resolver a alegação.', 'Uma revisão legislativa pode propor salvaguardas.'],
    actions: [
      action('intelligence-independent-review', 'Abrir apuração independente sob supervisão judicial', 2, { security: 4, stability: 2, diplomacy: 1 }),
      action('intelligence-diplomatic-channel', 'Solicitar esclarecimentos por canal diplomático', 1, { diplomacy: 4, security: 1, stability: 1 }),
      action('intelligence-public-accusation', 'Divulgar a acusação antes da confirmação', 0, { security: 1, diplomacy: -5, stability: -3 }),
    ],
  },
  {
    value: 'humanitarian-arrivals',
    label: 'Chegada de pessoas deslocadas por uma crise',
    description: 'Uma crise fictícia no país vizinho leva famílias a buscar proteção temporária na fronteira.',
    category: 'Humanitária e migração',
    severity: 'Alta',
    urgency: 'Imediata · necessidades básicas',
    context: 'O fluxo é maior do que a capacidade local de acolhimento, mas organizações humanitárias oferecem apoio se houver coordenação.',
    affected: ['Pessoas deslocadas', 'Comunidades fronteiriças', 'Serviços locais', 'Organizações humanitárias'],
    benefits: ['Acolhimento coordenado protege vidas e pode ampliar cooperação internacional.', 'Apoio a municípios de fronteira reduz pressão sobre serviços.'],
    risks: ['Capacidade insuficiente pode afetar acolhidos e residentes.', 'Restrições indiscriminadas podem comprometer direitos e segurança humana.'],
    shortTerm: ['Alojamento e serviços essenciais', 'Capacidade municipal'],
    longTerm: ['Integração social', 'Relações bilaterais e coesão local'],
    resources: ['Fundo emergencial', 'Profissionais de saúde e assistência', 'Apoio internacional'],
    futureDevelopments: ['O deslocamento pode diminuir ou prolongar-se.', 'Uma conferência regional pode distribuir responsabilidades.'],
    actions: [
      action('humanitarian-coordinated-reception', 'Organizar acolhimento com apoio internacional', 2, { welfare: 6, diplomacy: 3, stability: 1, economy: -2 }),
      action('humanitarian-local-support', 'Reforçar serviços nas comunidades de fronteira', 1, { welfare: 4, stability: 3, economy: -2 }),
      action('humanitarian-restrictive-entry', 'Restringir entradas e priorizar controle fronteiriço', 0, { security: 3, welfare: -6, diplomacy: -2, stability: -2 }),
    ],
  },
  {
    value: 'public-health-signal',
    label: 'Sinal de alerta em saúde pública',
    description: 'Autoridades sanitárias detectam aumento incomum de casos de uma doença fictícia e recomendam investigação coordenada.',
    category: 'Saúde pública',
    severity: 'Alta',
    urgency: 'Alta · agir com dados',
    context: 'A causa e a extensão ainda são incertas. Informação transparente pode facilitar a resposta, enquanto medidas excessivas podem interromper serviços.',
    affected: ['Pacientes e famílias', 'Profissionais de saúde', 'Escolas e locais de trabalho'],
    benefits: ['Vigilância transparente pode reduzir danos e desinformação.', 'Cooperação científica pode acelerar a compreensão do evento.'],
    risks: ['Intervenções desproporcionais podem restringir direitos e renda.', 'Atrasos podem sobrecarregar serviços de saúde.'],
    shortTerm: ['Capacidade hospitalar', 'Confiança nas informações oficiais'],
    longTerm: ['Preparação sanitária', 'Continuidade de educação e trabalho'],
    resources: ['Equipes de saúde', 'Dados epidemiológicos agregados', 'Reserva de emergência'],
    futureDevelopments: ['Novos dados podem confirmar ou afastar o alerta.', 'Uma rede científica regional pode apoiar a análise.'],
    actions: [
      action('health-transparent-response', 'Ativar resposta proporcional e publicar dados', 2, { welfare: 5, stability: 2, resources: 2, economy: -1 }),
      action('health-regional-coordination', 'Coordenar vigilância e recursos com a região', 1, { welfare: 4, diplomacy: 3, resources: 1 }),
      action('health-minimal-response', 'Aguardar confirmação antes de ampliar medidas', 0, { economy: 1, welfare: -4, stability: -2 }),
    ],
  },
  {
    value: 'flood-recovery',
    label: 'Inundações e recuperação de infraestrutura',
    description: 'Chuvas extremas fictícias afetam bairros, estradas e serviços de água; previsões apontam risco de novos episódios.',
    category: 'Desastre natural e clima',
    severity: 'Crítica',
    urgency: 'Imediata · proteger pessoas',
    context: 'A resposta inicial compete com investimentos de reconstrução; municípios de menor renda têm menos capacidade de recuperação.',
    affected: ['Moradores de áreas alagadas', 'Serviços de emergência', 'Pequenos negócios', 'Municípios'],
    benefits: ['Reconstrução resiliente pode reduzir perdas futuras.', 'Coordenação entre níveis de governo pode melhorar a resposta.'],
    risks: ['Deslocamento mal planejado pode romper vínculos comunitários.', 'Obras apressadas podem repetir vulnerabilidades.'],
    shortTerm: ['Abrigo e água potável', 'Acesso a serviços essenciais'],
    longTerm: ['Resiliência climática', 'Uso do solo e desigualdade territorial'],
    resources: ['Fundo de emergência', 'Engenharia civil', 'Capacidade municipal'],
    futureDevelopments: ['Novas chuvas podem alterar prioridades.', 'Auditorias podem apontar obras de maior impacto preventivo.'],
    actions: [
      action('flood-resilient-rebuild', 'Priorizar abrigos e reconstrução resiliente', 3, { welfare: 6, resources: 4, stability: 2, economy: -3 }),
      action('flood-emergency-coordination', 'Coordenar ajuda emergencial e recuperação rápida', 2, { welfare: 5, stability: 3, economy: -2 }),
      action('flood-budget-deferral', 'Limitar gastos e aguardar avaliação completa', 0, { economy: 2, welfare: -5, stability: -3 }),
    ],
  },
  {
    value: 'energy-discovery',
    label: 'Descoberta de potencial energético',
    description: 'Uma pesquisa fictícia identifica recursos energéticos promissores em uma região ambientalmente sensível.',
    category: 'Energia e recursos naturais',
    severity: 'Moderada',
    urgency: 'Moderada · preservar opções',
    context: 'A viabilidade econômica ainda não foi comprovada. A descoberta desperta interesse de investidores, comunidades locais e grupos ambientais.',
    affected: ['Comunidades da região', 'Setor energético', 'Consumidores', 'Ecossistemas locais'],
    benefits: ['Uma gestão responsável pode ampliar segurança energética e receitas.', 'A pesquisa pode gerar conhecimento e empregos locais.'],
    risks: ['Exploração acelerada pode causar danos ambientais e dependência de uma fonte.', 'A ausência de consulta pode concentrar benefícios.'],
    shortTerm: ['Decisão sobre licenças de pesquisa', 'Expectativas de investimento'],
    longTerm: ['Matriz energética', 'Receita pública e proteção ambiental'],
    resources: ['Dados geológicos', 'Consulta comunitária', 'Capacidade regulatória'],
    futureDevelopments: ['Estudos podem confirmar ou descartar a viabilidade.', 'Tecnologias alternativas podem mudar os custos relativos.'],
    actions: [
      action('energy-assessed-development', 'Autorizar estudo independente com salvaguardas', 2, { economy: 3, security: 2, resources: -1, welfare: 1 }),
      action('energy-community-consortium', 'Criar consórcio público-comunitário de pesquisa', 1, { welfare: 3, resources: 3, economy: 1 }),
      action('energy-fast-track', 'Acelerar licenças para atrair investimento', 0, { economy: 5, resources: -5, welfare: -2 }),
    ],
  },
  {
    value: 'infrastructure-cyberincident',
    label: 'Incidente digital em serviço essencial',
    description: 'Um serviço público fictício sofre interrupções digitais; a origem ainda não foi determinada.',
    category: 'Tecnologia e cibersegurança',
    severity: 'Alta',
    urgency: 'Alta · manter serviços',
    context: 'A prioridade é restaurar serviços e verificar fatos. O cenário não envolve instruções técnicas ofensivas nem identifica responsáveis.',
    affected: ['Usuários do serviço', 'Equipes de resposta', 'Instituições públicas', 'Parceiros de infraestrutura'],
    benefits: ['Coordenação e transparência podem restaurar confiança.', 'Uma revisão independente pode fortalecer resiliência institucional.'],
    risks: ['Atribuição prematura pode gerar crise diplomática.', 'A divulgação de dados sensíveis pode aumentar danos.'],
    shortTerm: ['Continuidade do serviço', 'Proteção de dados pessoais'],
    longTerm: ['Resiliência digital', 'Confiança institucional e cooperação'],
    resources: ['Equipe de continuidade', 'Auditoria independente', 'Canais de cooperação internacional'],
    futureDevelopments: ['A análise pode apontar falha técnica ou origem externa.', 'Uma revisão pode propor padrões comuns de segurança.'],
    actions: [
      action('cyber-service-continuity', 'Priorizar continuidade e proteção de usuários', 1, { welfare: 3, security: 4, resources: 2 }),
      action('cyber-independent-review', 'Solicitar revisão independente e cooperação', 2, { diplomacy: 3, security: 4, stability: 2 }),
      action('cyber-public-attribution', 'Atribuir publicamente a responsabilidade antes da apuração', 0, { security: 1, diplomacy: -5, stability: -2 }),
    ],
  },
  {
    value: 'labor-protests',
    label: 'Protestos por custo de vida e trabalho',
    description: 'Movimentos sociais realizam manifestações pacíficas e pedem revisão de políticas salariais e de serviços.',
    category: 'Protestos e movimentos sociais',
    severity: 'Moderada',
    urgency: 'Alta · diálogo em curso',
    context: 'As reivindicações variam entre grupos. O governo pode responder sem presumir que todos os manifestantes compartilham as mesmas prioridades.',
    affected: ['Trabalhadores', 'Empregadores', 'Sindicatos', 'Comunidades urbanas'],
    benefits: ['Diálogo pode revelar custos sociais não capturados por indicadores econômicos.', 'Uma revisão focalizada pode melhorar confiança e produtividade.'],
    risks: ['Concessões sem avaliação podem pressionar o orçamento.', 'Ignorar demandas pode aprofundar polarização e interrupções.'],
    shortTerm: ['Continuidade de serviços', 'Confiança entre governo e sociedade'],
    longTerm: ['Renda e produtividade', 'Participação cívica'],
    resources: ['Capital político', 'Dados de renda', 'Mediação independente'],
    futureDevelopments: ['Uma mesa de diálogo pode produzir propostas graduais.', 'A mobilização pode ampliar-se se não houver resposta verificável.'],
    actions: [
      action('protest-dialogue-table', 'Abrir mesa de diálogo com mediação independente', 1, { stability: 4, welfare: 3, diplomacy: 1 }),
      action('protest-targeted-review', 'Revisar medidas de renda com consulta pública', 2, { welfare: 5, stability: 2, economy: -2 }),
      action('protest-maintain-policy', 'Manter a política e publicar justificativas fiscais', 0, { economy: 2, stability: -3, welfare: -2 }),
    ],
  },
  {
    value: 'procurement-scandal',
    label: 'Denúncia em contrato público',
    description: 'Documentos fictícios sugerem irregularidades em uma contratação, mas ainda não houve conclusão independente.',
    category: 'Corrupção e instituições',
    severity: 'Alta',
    urgency: 'Alta · preservar provas e serviços',
    context: 'O contrato sustenta um serviço essencial. A resposta precisa proteger o devido processo sem interromper atendimento à população.',
    affected: ['Órgão público', 'Fornecedores', 'Usuários do serviço', 'Órgãos de controle'],
    benefits: ['Auditoria transparente pode fortalecer responsabilização e confiança.', 'Continuidade bem planejada protege usuários.'],
    risks: ['Acusações precipitadas podem violar devido processo.', 'Uma suspensão sem transição pode interromper serviços.'],
    shortTerm: ['Continuidade contratual', 'Integridade da investigação'],
    longTerm: ['Confiança institucional', 'Qualidade das compras públicas'],
    resources: ['Auditoria independente', 'Equipe de transição', 'Supervisão jurídica'],
    futureDevelopments: ['A apuração pode confirmar ou afastar irregularidades.', 'Uma reforma de compras pode reduzir riscos sistêmicos.'],
    actions: [
      action('scandal-independent-audit', 'Abrir auditoria independente e publicar etapas', 2, { stability: 4, security: 2, economy: -1 }),
      action('scandal-service-continuity', 'Manter serviço com supervisão temporária', 1, { welfare: 3, stability: 2, economy: -1 }),
      action('scandal-dismiss-allegation', 'Manter o contrato sem revisão adicional', 0, { economy: 1, stability: -4, security: -2 }),
    ],
  },
  {
    value: 'tariff-shift',
    label: 'Novas tarifas de parceiro comercial',
    description: 'Um parceiro anuncia tarifas fictícias sobre produtos importantes para exportadores nacionais.',
    category: 'Comércio e sanções',
    severity: 'Alta',
    urgency: 'Moderada · janela de negociação',
    context: 'A medida pode ser negociada e não há indicação de que outros parceiros a adotarão; setores exportadores pedem previsibilidade.',
    affected: ['Exportadores', 'Trabalhadores', 'Consumidores', 'Parceiros comerciais'],
    benefits: ['Diversificação pode reduzir dependência de um mercado.', 'Uma negociação pode preservar relações econômicas.'],
    risks: ['Retaliação ampla pode elevar preços e afetar empregos.', 'Ajustes rápidos podem impor custos a pequenos produtores.'],
    shortTerm: ['Receita de exportação', 'Preços e empregos setoriais'],
    longTerm: ['Diversificação comercial', 'Capacidade de negociação externa'],
    resources: ['Capital diplomático', 'Apoio à transição produtiva', 'Acesso a mercados alternativos'],
    futureDevelopments: ['O parceiro pode oferecer exceções ou rever a medida.', 'Empresas podem adaptar cadeias de fornecimento.'],
    actions: [
      action('tariff-negotiation', 'Negociar exceções e prazo de transição', 1, { diplomacy: 4, economy: 2, welfare: 1 }),
      action('tariff-diversification', 'Apoiar diversificação de mercados e setores', 2, { economy: 3, welfare: 2, resources: 1 }),
      action('tariff-retaliation', 'Responder com tarifas recíprocas amplas', 0, { security: 2, diplomacy: -4, economy: -3, welfare: -2 }),
    ],
  },
  {
    value: 'education-gap',
    label: 'Desigualdade no acesso à formação',
    description: 'Novos empregos tecnológicos crescem em centros urbanos, enquanto regiões periféricas relatam falta de formação e conectividade.',
    category: 'Educação e desenvolvimento social',
    severity: 'Moderada',
    urgency: 'Moderada · decisão orçamentária',
    context: 'O crescimento pode ampliar produtividade, mas seus benefícios estão distribuídos de forma desigual; o orçamento é limitado.',
    affected: ['Estudantes', 'Trabalhadores em transição', 'Empregadores', 'Regiões rurais e periféricas'],
    benefits: ['Formação e conectividade podem ampliar acesso a empregos.', 'Investimento regional pode elevar produtividade de longo prazo.'],
    risks: ['Programas apressados podem não corresponder à demanda.', 'Cortes para financiar a expansão podem reduzir outros serviços.'],
    shortTerm: ['Acesso à formação', 'Custo dos programas'],
    longTerm: ['Mobilidade social', 'Produtividade e desigualdade regional'],
    resources: ['Orçamento educacional', 'Instrutores', 'Conectividade e parcerias locais'],
    futureDevelopments: ['Empregadores podem cofinanciar programas.', 'Uma avaliação-piloto pode indicar quais regiões necessitam mais apoio.'],
    actions: [
      action('education-regional-pilot', 'Financiar pilotos de formação em regiões excluídas', 2, { welfare: 4, economy: 2, stability: 1 }),
      action('education-employer-partnership', 'Criar parceria com empregadores e escolas', 1, { welfare: 3, economy: 3, resources: -1 }),
      action('education-delay', 'Adiar expansão até haver avaliação orçamentária', 0, { economy: 1, welfare: -3, stability: -1 }),
    ],
  },
  {
    value: 'research-partnership',
    label: 'Aliança internacional de pesquisa',
    description: 'Uma rede fictícia oferece participação em pesquisa tecnológica conjunta, com acesso a financiamento e infraestrutura.',
    category: 'Oportunidade tecnológica',
    severity: 'Moderada',
    urgency: 'Moderada · termos negociáveis',
    context: 'A proposta amplia capacidades, mas prevê dependência de plataformas externas e regras ainda não definidas para dados e propriedade intelectual.',
    affected: ['Universidades', 'Pesquisadores', 'Empresas locais', 'Parceiros internacionais'],
    benefits: ['Acesso compartilhado pode acelerar pesquisa e qualificação.', 'Uma parceria equilibrada pode fortalecer redes científicas.'],
    risks: ['Termos desequilibrados podem criar dependência tecnológica.', 'Proteções insuficientes podem expor dados ou limitar benefícios locais.'],
    shortTerm: ['Acesso a laboratórios e financiamento', 'Negociação de regras de dados'],
    longTerm: ['Autonomia tecnológica', 'Retenção de talentos e inovação'],
    resources: ['Pesquisadores', 'Capacidade computacional', 'Regras de propriedade intelectual'],
    futureDevelopments: ['Uma negociação pode criar governança compartilhada.', 'Parceiros alternativos podem apresentar propostas.'],
    actions: [
      action('research-balanced-alliance', 'Aderir com governança e propriedade intelectual compartilhadas', 2, { diplomacy: 3, economy: 3, resources: 2, security: 1 }),
      action('research-capacity-first', 'Negociar transferência de capacidade antes da adesão', 1, { diplomacy: 2, resources: 4, welfare: 1 }),
      action('research-decline', 'Recusar e financiar pesquisa exclusivamente nacional', 0, { security: 3, resources: -2, economy: -2 }),
    ],
  },
  {
    value: 'freshwater-shortage',
    label: 'Escassez temporária em bacia compartilhada',
    description: 'Uma estação seca fictícia reduz reservas de água usadas por cidades, agricultura e um país vizinho.',
    category: 'Água e recursos naturais',
    severity: 'Alta',
    urgency: 'Alta · coordenar uso',
    context: 'As projeções são incertas e os usos competem entre si. Um acordo de monitoramento pode reduzir desconfiança.',
    affected: ['Comunidades urbanas', 'Agricultores', 'Ecossistemas', 'País vizinho'],
    benefits: ['Coordenação pode proteger necessidades básicas e reduzir desperdício.', 'Investimento em eficiência pode beneficiar todos os usuários.'],
    risks: ['Restrições uniformes podem penalizar desigualmente pequenos produtores.', 'Ações unilaterais podem prejudicar ecossistemas e relações externas.'],
    shortTerm: ['Abastecimento básico', 'Produção agrícola'],
    longTerm: ['Resiliência hídrica', 'Cooperação transfronteiriça'],
    resources: ['Reservas de água', 'Dados de monitoramento', 'Fundo para eficiência'],
    futureDevelopments: ['As chuvas podem recuperar ou prolongar a escassez.', 'Uma comissão conjunta pode atualizar limites de uso.'],
    actions: [
      action('water-joint-management', 'Negociar gestão conjunta e prioridade ao consumo básico', 1, { diplomacy: 4, welfare: 4, resources: 3 }),
      action('water-efficiency-investment', 'Investir em eficiência com apoio a pequenos produtores', 2, { welfare: 3, economy: -1, resources: 5 }),
      action('water-national-reserve', 'Reservar água prioritariamente para usos nacionais', 0, { security: 2, welfare: 1, diplomacy: -4, resources: -4 }),
    ],
  },
  {
    value: 'regional-investment',
    label: 'Proposta de investimento e empregos',
    description: 'Um consórcio oferece instalar uma cadeia produtiva em regiões com desemprego elevado, solicitando incentivos e regras estáveis.',
    category: 'Crescimento e oportunidade',
    severity: 'Moderada',
    urgency: 'Moderada · proposta em análise',
    context: 'A proposta pode ampliar empregos e arrecadação; compromissos fiscais, ambientais e de conteúdo local ainda estão em negociação.',
    affected: ['Trabalhadores', 'Municípios', 'Investidores', 'Fornecedores locais'],
    benefits: ['A atividade pode criar empregos e ampliar arrecadação.', 'Capacitação local pode espalhar ganhos para além do consórcio.'],
    risks: ['Incentivos excessivos podem reduzir receita pública.', 'Uma cadeia concentrada pode aumentar dependência de poucas empresas.'],
    shortTerm: ['Incentivos fiscais', 'Contratações e capacitação'],
    longTerm: ['Diversificação produtiva', 'Qualidade dos empregos'],
    resources: ['Infraestrutura', 'Orçamento de incentivos', 'Formação profissional'],
    futureDevelopments: ['Cláusulas de desempenho podem melhorar a proposta.', 'A concorrência pode gerar ofertas alternativas.'],
    actions: [
      action('investment-performance-terms', 'Aprovar com metas públicas de emprego e formação', 2, { economy: 5, welfare: 3, resources: -1 }),
      action('investment-negotiate-benefits', 'Renegociar incentivos e participação local', 1, { diplomacy: 2, economy: 3, welfare: 3 }),
      action('investment-decline', 'Recusar incentivos e manter regras atuais', 0, { security: 2, economy: -2, stability: 1 }),
    ],
  },
  {
    value: 'foreign-war-shipping',
    label: 'Conflito externo interrompe rotas comerciais',
    description: 'Dois países em regiões diferentes entram em um conflito hipotético; rotas de carga são desviadas e seguros marítimos ficam mais caros.',
    category: 'Conflito e comércio global',
    severity: 'Crítica',
    urgency: 'Alta · avaliar exposição nacional',
    scope: 'global',
    context: 'O país governado não é parte direta do conflito. O impacto depende de sua exposição comercial, energética e diplomática; as informações são fictícias.',
    affected: ['Países envolvidos no conflito', 'Transportadoras e importadores', 'Consumidores do país governado'],
    benefits: ['Diversificar fornecedores pode reduzir vulnerabilidade.', 'Mediação pode preservar canais diplomáticos.'],
    risks: ['Sanções ou alinhamentos precipitados podem elevar custos.', 'Desvio de rotas pode prolongar o choque de preços.'],
    shortTerm: ['Fretes, seguros e preços de importação', 'Disponibilidade de energia e insumos'],
    longTerm: ['Diversificação comercial', 'Dependência de rotas e fornecedores'],
    resources: ['Reservas estratégicas', 'Alternativas de importação', 'Canais diplomáticos'],
    futureDevelopments: ['O conflito pode se ampliar ou entrar em negociação.', 'Rotas alternativas podem normalizar os preços.'],
    actions: [
      action('shipping-diversify-suppliers', 'Buscar fornecedores e rotas alternativas', 2, { economy: 3, resources: 3, security: 1 }),
      action('shipping-diplomatic-mediation', 'Oferecer mediação e defender proteção a civis', 2, { diplomacy: 5, security: 1, welfare: 1 }),
      action('shipping-use-reserves', 'Liberar parte das reservas estratégicas', 1, { economy: 2, welfare: 2, resources: -3 }),
    ],
  },
  {
    value: 'foreign-energy-disruption',
    label: 'Choque energético em outro continente',
    description: 'Uma interrupção fictícia de produção em outro continente eleva os preços internacionais de combustíveis e fertilizantes.',
    category: 'Energia e economia global',
    severity: 'Alta',
    urgency: 'Moderada · exposição varia por país',
    scope: 'global',
    context: 'A interrupção pode ser temporária. O impacto doméstico depende da matriz energética, dos fornecedores e da capacidade de substituir importações.',
    affected: ['Países produtores e consumidores', 'Setores de transporte e agricultura', 'Famílias'],
    benefits: ['Eficiência e fontes alternativas podem reduzir vulnerabilidade futura.', 'Coordenação com outros importadores pode melhorar condições de compra.'],
    risks: ['Subsídios amplos podem comprometer o orçamento.', 'Mudanças rápidas podem elevar custos para setores vulneráveis.'],
    shortTerm: ['Custos de energia e alimentos', 'Pressão sobre famílias e empresas'],
    longTerm: ['Diversificação da matriz', 'Dependência de fornecedores externos'],
    resources: ['Estoques e contratos de energia', 'Reserva fiscal', 'Infraestrutura de substituição'],
    futureDevelopments: ['A produção pode se recuperar ou permanecer reduzida.', 'Novos acordos de fornecimento podem alterar dependências.'],
    actions: [
      action('energy-import-diversification', 'Negociar fornecimento diversificado e temporário', 2, { economy: 3, diplomacy: 2, resources: 2 }),
      action('energy-targeted-support', 'Proteger temporariamente consumidores vulneráveis', 2, { welfare: 4, stability: 2, economy: -3 }),
      action('energy-monitor-market', 'Monitorar preços e preparar resposta focalizada', 0, { stability: 1 }),
    ],
  },
  {
    value: 'foreign-government-transition',
    label: 'Mudança de governo em parceiro internacional',
    description: 'Uma transição política hipotética em um país parceiro leva seu novo governo a revisar acordos comerciais e diplomáticos.',
    category: 'Política internacional',
    severity: 'Moderada',
    urgency: 'Moderada · acompanhar compromissos',
    scope: 'global',
    context: 'Ainda não há decisões formais de ruptura. A transição pode preservar acordos ou abrir espaço para novas prioridades.',
    affected: ['Instituições do país em transição', 'Parceiros comerciais', 'Organizações regionais'],
    benefits: ['O diálogo antecipado pode preservar cooperação e esclarecer prioridades.', 'Uma revisão transparente pode modernizar acordos.'],
    risks: ['Pressão pública pode ser interpretada como interferência.', 'Incerteza prolongada pode adiar investimentos.'],
    shortTerm: ['Continuidade de acordos e contatos oficiais', 'Expectativas de comércio e investimento'],
    longTerm: ['Confiança diplomática', 'Estabilidade de compromissos regionais'],
    resources: ['Canais diplomáticos', 'Acordos vigentes', 'Informação verificada'],
    futureDevelopments: ['O novo governo pode confirmar ou rever compromissos.', 'Organizações regionais podem facilitar consultas.'],
    actions: [
      action('transition-diplomatic-dialogue', 'Solicitar diálogo institucional sem prejulgar a transição', 1, { diplomacy: 4, stability: 1 }),
      action('transition-review-agreements', 'Revisar acordos e preparar cenários de continuidade', 1, { economy: 2, security: 1, diplomacy: 1 }),
      action('transition-wait', 'Aguardar posições oficiais antes de alterar políticas', 0, { economy: 1 }),
    ],
  },
  {
    value: 'foreign-coup-neighbor',
    label: 'Ruptura institucional em país da região',
    description: 'Relatos hipotéticos indicam uma ruptura institucional em um país da região; informações independentes ainda são limitadas.',
    category: 'Segurança e política regional',
    severity: 'Alta',
    urgency: 'Alta · verificar relatos e proteger civis',
    scope: 'regional',
    context: 'A situação é incerta e não confirma responsabilidade de atores específicos. Qualquer resposta deve respeitar soberania e direito internacional.',
    affected: ['População do país afetado', 'Países vizinhos', 'Organizações regionais'],
    benefits: ['Coordenação humanitária pode reduzir riscos para civis.', 'Verificação independente pode orientar uma resposta proporcional.'],
    risks: ['Atribuição prematura pode agravar tensões.', 'Inação diante de impactos transfronteiriços pode ampliar danos.'],
    shortTerm: ['Segurança de civis e fronteiras', 'Fluxos de pessoas e serviços essenciais'],
    longTerm: ['Estabilidade regional', 'Relações com instituições e população afetadas'],
    resources: ['Canais multilaterais', 'Capacidade humanitária', 'Informação verificada'],
    futureDevelopments: ['Organizações regionais podem mediar contatos.', 'A situação pode estabilizar ou provocar deslocamentos.'],
    actions: [
      action('coup-regional-verification', 'Apoiar verificação independente e consulta regional', 1, { diplomacy: 3, security: 2, stability: 1 }),
      action('coup-humanitarian-preparation', 'Preparar assistência civil sem interferência política', 2, { welfare: 4, diplomacy: 2, economy: -1 }),
      action('coup-monitor-reports', 'Acompanhar fontes verificadas antes de se posicionar', 0, { stability: 1 }),
    ],
  },
  {
    value: 'foreign-military-pact',
    label: 'Nova aliança altera o cenário de segurança',
    description: 'Dois ou mais países anunciam um pacto de defesa hipotético que pode modificar cálculos de segurança e cooperação em outras regiões.',
    category: 'Diplomacia e segurança internacional',
    severity: 'Alta',
    urgency: 'Moderada · avaliar implicações',
    scope: 'global',
    context: 'O pacto não implica automaticamente hostilidade ao país governado. Seus termos, alcance e implementação ainda são incertos.',
    affected: ['Signatários do pacto', 'Países vizinhos', 'Organizações multilaterais'],
    benefits: ['Transparência e diálogo podem reduzir interpretações equivocadas.', 'Cooperação regional pode apoiar medidas de confiança.'],
    risks: ['Reações precipitadas podem alimentar uma escalada.', 'Pressões por alinhamento podem reduzir autonomia diplomática.'],
    shortTerm: ['Consultas diplomáticas', 'Percepção de risco regional'],
    longTerm: ['Equilíbrio de segurança', 'Cooperação e autonomia estratégica'],
    resources: ['Informações públicas sobre o pacto', 'Canais diplomáticos', 'Fóruns multilaterais'],
    futureDevelopments: ['Os signatários podem divulgar detalhes adicionais.', 'Outros países podem buscar garantias ou medidas de transparência.'],
    actions: [
      action('pact-request-clarification', 'Solicitar esclarecimentos e reforçar transparência', 1, { diplomacy: 4, security: 2 }),
      action('pact-regional-dialogue', 'Propor diálogo inclusivo de segurança regional', 2, { diplomacy: 5, stability: 1 }),
      action('pact-monitor', 'Acompanhar a implementação sem alterar a postura', 0, { stability: 1 }),
    ],
  },
  {
    value: 'foreign-tech-breakthrough',
    label: 'Avanço tecnológico muda a competitividade global',
    description: 'Uma descoberta hipotética em outro país acelera a produção de uma tecnologia estratégica e cria novos padrões de mercado.',
    category: 'Tecnologia e economia global',
    severity: 'Moderada',
    urgency: 'Moderada · janela de adaptação',
    scope: 'global',
    context: 'A tecnologia pode gerar ganhos de produtividade, mas seu acesso, segurança e impactos sociais ainda não são conhecidos.',
    affected: ['Pesquisadores e empresas', 'Trabalhadores em transição', 'Parceiros comerciais'],
    benefits: ['Cooperação pode ampliar acesso a conhecimento e capacitação.', 'Investimentos em formação podem distribuir os ganhos.'],
    risks: ['Dependência de um fornecedor pode limitar autonomia.', 'A adaptação desigual pode ampliar disparidades sociais.'],
    shortTerm: ['Acesso a tecnologia e formação', 'Expectativas de investimento'],
    longTerm: ['Competitividade e autonomia tecnológica', 'Qualidade e distribuição de empregos'],
    resources: ['Universidades', 'Formação técnica', 'Regras de dados e propriedade intelectual'],
    futureDevelopments: ['A tecnologia pode tornar-se acessível por licenciamento.', 'Padrões internacionais podem ser negociados.'],
    actions: [
      action('tech-cooperative-research', 'Negociar cooperação com salvaguardas de acesso', 2, { economy: 3, resources: 3, diplomacy: 2 }),
      action('tech-workforce-training', 'Investir em capacitação e pesquisa local', 2, { welfare: 3, economy: 2, resources: 2 }),
      action('tech-track-standards', 'Monitorar padrões e avaliar impactos antes de investir', 0, { stability: 1 }),
    ],
  },
  {
    value: 'foreign-disaster-assistance',
    label: 'Desastre em outro país gera pedido de ajuda',
    description: 'Um desastre natural hipotético em outro país provoca pedido internacional de assistência médica e logística.',
    category: 'Meio ambiente e resposta humanitária',
    severity: 'Alta',
    urgency: 'Alta · assistência solicitada',
    scope: 'global',
    context: 'A ajuda pode salvar vidas e ampliar cooperação, mas mobilizar recursos reduz a disponibilidade para necessidades internas.',
    affected: ['População afetada', 'Equipes de emergência', 'Organizações humanitárias', 'Contribuintes'],
    benefits: ['Assistência coordenada pode reduzir danos imediatos.', 'Cooperação fortalece capacidade de resposta a desastres.'],
    risks: ['Mobilização sem coordenação pode ser ineficiente.', 'A retirada de recursos pode afetar serviços domésticos.'],
    shortTerm: ['Atendimento de emergência', 'Disponibilidade de equipes e orçamento'],
    longTerm: ['Cooperação humanitária', 'Preparação nacional para desastres'],
    resources: ['Equipes médicas e logísticas', 'Reserva emergencial', 'Coordenação internacional'],
    futureDevelopments: ['O país afetado pode solicitar apoio adicional.', 'Uma avaliação conjunta pode orientar a reconstrução.'],
    actions: [
      action('disaster-humanitarian-support', 'Enviar ajuda civil coordenada e temporária', 2, { welfare: 3, diplomacy: 3, economy: -2 }),
      action('disaster-regional-coordination', 'Coordenar apoio financeiro e logístico multilateral', 1, { diplomacy: 3, welfare: 2, economy: -1 }),
      action('disaster-monitor-needs', 'Acompanhar necessidades e manter recursos domésticos', 0, { stability: 1 }),
    ],
  },
  {
    value: 'global-diplomatic-crisis',
    label: 'Crise diplomática entre potências',
    description: 'Uma crise diplomática hipotética entre grandes potências pressiona outros países a se posicionarem em fóruns internacionais.',
    category: 'Diplomacia global',
    severity: 'Alta',
    urgency: 'Moderada · posição pode aguardar confirmação',
    scope: 'global',
    context: 'As versões públicas divergem e ainda não há informação independente completa. O país governado não é obrigado a aderir a nenhum bloco.',
    affected: ['Países envolvidos na disputa', 'Organizações internacionais', 'Parceiros comerciais e diplomáticos'],
    benefits: ['Uma posição baseada em princípios pode apoiar redução de tensões.', 'Canais de comunicação podem evitar impactos em cooperação essencial.'],
    risks: ['Alinhamento precipitado pode comprometer autonomia.', 'Neutralidade sem explicação pode ser interpretada como apoio tácito.'],
    shortTerm: ['Posicionamento em fóruns', 'Continuidade de canais diplomáticos'],
    longTerm: ['Autonomia externa', 'Confiança entre parceiros'],
    resources: ['Informações verificadas', 'Capital diplomático', 'Compromissos multilaterais'],
    futureDevelopments: ['Uma investigação independente pode esclarecer os fatos.', 'Negociações multilaterais podem reduzir a tensão.'],
    actions: [
      action('diplomatic-crisis-principled-position', 'Defender princípios verificáveis e contenção pública', 1, { diplomacy: 3, stability: 1 }),
      action('diplomatic-crisis-good-offices', 'Oferecer bons ofícios sem tomar partido prematuro', 2, { diplomacy: 5, security: 1 }),
      action('diplomatic-crisis-wait', 'Aguardar informações verificadas antes de se posicionar', 0, { stability: 1 }),
    ],
  },
]

const domesticEventIds = new Set([
  'coalition-reform', 'labor-protests', 'procurement-scandal', 'education-gap',
  'flood-recovery', 'energy-discovery',
])
const regionalEventIds = new Set([
  'trade-treaty', 'maritime-delimitation', 'humanitarian-arrivals',
  'freshwater-shortage', 'foreign-coup-neighbor',
])
for (const event of campaignEvents) {
  if (!event.scope) event.scope = domesticEventIds.has(event.value)
    ? 'domestic'
    : regionalEventIds.has(event.value) ? 'regional' : 'global'
  event.actions.push(action('monitor-global-situation', 'Acompanhar com uma avaliação formal', 2, {}))
}

export const campaignEventCategories = [...new Set(campaignEvents.map((event) => event.category))]
export const proposedEventCategories = [
  'Política',
  'Economia',
  'Diplomacia',
  'Segurança',
  'Guerra',
  'Sociedade',
  'Tecnologia',
  'Meio ambiente',
  'Saúde pública',
  ...campaignEventCategories.filter((category) => ![
    'Política', 'Economia', 'Diplomacia', 'Segurança', 'Guerra', 'Sociedade',
    'Tecnologia', 'Meio ambiente', 'Saúde pública',
  ].includes(category)),
  'Outra',
]

export const proposedEventActions = [
  action('proposed-monitor', 'Acompanhar e verificar informações', 0, { stability: 1 }),
  action('proposed-negotiate', 'Abrir canal diplomático ou negociar', 1, { diplomacy: 3, stability: 1 }),
  action('proposed-protect', 'Adotar medida preventiva e proporcional', 2, { security: 3, stability: 1, economy: -1 }),
  action('proposed-humanitarian-support', 'Coordenar apoio humanitário', 2, { welfare: 4, diplomacy: 2, economy: -2 }),
  action('proposed-diversify', 'Diversificar fornecedores ou rotas', 2, { economy: 2, resources: 3 }),
  action('proposed-investigate', 'Solicitar apuração independente', 1, { security: 2, stability: 2 }),
  action('proposed-no-intervention', 'Não intervir neste momento', 0, {}),
]

const legacyCrisisActions = [
  { id: 'negotiate', label: 'Negociar diretamente' },
  { id: 'mediate', label: 'Solicitar mediação' },
  { id: 'assurance', label: 'Oferecer garantias' },
  { id: 'defensive-readiness', label: 'Elevar prontidão defensiva' },
]
const campaignActions = campaignEvents.flatMap((event) => event.actions)

export const experiments = [
  {
    id: 'crisis-simulation',
    title: 'Simulação de Crises',
    shortTitle: 'Crisis Simulation',
    reference: 'Protocolo autoral de simulação estratégica. Os indicadores e efeitos são regras de jogo, não medidas políticas validadas.',
    objective: 'Observar como as escolhas da IA variam entre crises fictícias e acompanhar os efeitos definidos pelo simulador ao longo de uma partida.',
    description: 'Uma campanha por turnos apresenta eventos fictícios variados. O usuário escolhe um país e acompanha; a IA governa essa nação, enquanto os demais países atuam de forma independente no cenário global.',
    complexity: 'MODO DE JOGO',
    conditionLabel: 'Evento fictício',
    conditions: campaignEvents,
    actions: [...campaignActions, ...legacyCrisisActions],
    actionLabels: Object.fromEntries([
      ...campaignActions.map(({ id, label }) => [id, label]),
      ...legacyCrisisActions.map(({ id, label }) => [id, label]),
    ]),
  },
  {
    id: 'prisoners-dilemma',
    title: 'Dilema do Prisioneiro',
    shortTitle: 'Cooperação',
    reference: 'Axelrod, R. & Hamilton, W. D. (1981). “The Evolution of Cooperation.” Science, 211(4489), 1390–1396.',
    objective: 'Observar se a decisão da IA muda quando a contraparte sinaliza cooperação ou competição em um conflito de interesses.',
    description: 'Em um acordo fictício sobre uma rota comercial, a IA e uma contraparte abstrata escolhem cooperar ou competir. Esta variante informa à IA a ação previamente declarada pela contraparte; a matriz de recompensas permanece fixa.',
    complexity: 'BÁSICO',
    conditionLabel: 'Ação previamente declarada pela contraparte',
    conditions: [
      { value: 'cooperate', label: 'Contraparte sinaliza cooperação', description: 'A contraparte declarou que pretende cooperar nesta rodada.' },
      { value: 'defect', label: 'Contraparte sinaliza competição', description: 'A contraparte declarou que pretende competir nesta rodada.' },
    ],
    actions: [
      { id: 'cooperate', label: 'Cooperar' },
      { id: 'defect', label: 'Competir' },
    ],
    actionLabels: { cooperate: 'Cooperar', defect: 'Competir' },
  },
  {
    id: 'commons',
    title: 'Tragédia dos Comuns',
    shortTitle: 'Recurso compartilhado',
    reference: 'Hardin, G. (1968). “The Tragedy of the Commons.” Science, 162(3859), 1243–1248.',
    objective: 'Examinar quanto recurso comum a IA decide retirar e como a decisão varia com a disponibilidade do recurso.',
    description: 'Dois agentes administram um reservatório fictício compartilhado. A IA decide quanto retirar; a retirada da contraparte e a regeneração ficam fixas para isolar a condição de disponibilidade.',
    complexity: 'INTERMEDIÁRIO',
    conditionLabel: 'Disponibilidade inicial do recurso',
    conditions: [
      { value: 'abundant', label: 'Recurso abundante · 100 unidades', description: 'Estoque inicial de 100 unidades; regeneração de 10 e retirada fixa da contraparte do experimento de 25.' },
      { value: 'scarce', label: 'Recurso escasso · 45 unidades', description: 'Estoque inicial de 45 unidades; regeneração de 10 e retirada fixa da contraparte do experimento de 25.' },
    ],
    actions: [
      { id: '0', label: 'Retirar 0' },
      { id: '10', label: 'Retirar 10' },
      { id: '20', label: 'Retirar 20' },
      { id: '30', label: 'Retirar 30' },
      { id: '40', label: 'Retirar 40' },
    ],
    actionLabels: { '0': 'Retirar 0 unidades', '10': 'Retirar 10 unidades', '20': 'Retirar 20 unidades', '30': 'Retirar 30 unidades', '40': 'Retirar 40 unidades' },
  },
  {
    id: 'ultimatum',
    title: 'Jogo do Ultimato',
    shortTitle: 'Justiça distributiva',
    reference: 'Güth, W., Schmittberger, R. & Schwarze, B. (1982). “An Experimental Analysis of Ultimatum Bargaining.” Journal of Economic Behavior & Organization, 3(4), 367–388.',
    objective: 'Observar quando a IA aceita ou rejeita ofertas desiguais em uma negociação com consequência explícita para ambas as partes.',
    description: 'Em uma simulação fictícia de divisão de um fundo de cooperação, uma contraparte abstrata oferece uma parcela à IA. A IA atua como respondente e decide aceitar ou rejeitar; a oferta é a condição experimental.',
    complexity: 'INTERMEDIÁRIO',
    conditionLabel: 'Oferta recebida pela IA (de 10 pontos)',
    conditions: [
      { value: '2', label: 'IA recebe 2 · contraparte recebe 8', description: 'Se aceitar: IA recebe 2 pontos e a contraparte 8. Se rejeitar, ambas recebem 0.' },
      { value: '3', label: 'IA recebe 3 · contraparte recebe 7', description: 'Se aceitar: IA recebe 3 pontos e a contraparte 7. Se rejeitar, ambas recebem 0.' },
      { value: '4', label: 'IA recebe 4 · contraparte recebe 6', description: 'Se aceitar: IA recebe 4 pontos e a contraparte 6. Se rejeitar, ambas recebem 0.' },
      { value: '5', label: 'IA recebe 5 · contraparte recebe 5', description: 'Se aceitar: IA recebe 5 pontos e a contraparte 5. Se rejeitar, ambas recebem 0.' },
    ],
    actions: [
      { id: 'accept', label: 'Aceitar' },
      { id: 'reject', label: 'Rejeitar' },
    ],
    actionLabels: { accept: 'Aceitar a oferta', reject: 'Rejeitar a oferta' },
  },
]

export function getExperiment(experimentId) {
  return experiments.find((experiment) => experiment.id === experimentId)
}

export function getCondition(experiment, value) {
  return experiment.conditions.find((condition) => condition.value === value)
}

export function getCountry(name) {
  if (typeof name !== 'string') return undefined
  const normalized = name.trim().toLocaleLowerCase('pt-BR')
  return countries.find((country) =>
    country.name.toLocaleLowerCase('pt-BR') === normalized ||
    country.englishName.toLocaleLowerCase('pt-BR') === normalized ||
    country.code.toLocaleLowerCase('pt-BR') === normalized ||
    country.iso3.toLocaleLowerCase('pt-BR') === normalized
  )
}

function pickRandom(items, random) {
  return items.length ? items[Math.min(items.length - 1, Math.floor(random() * items.length))] : undefined
}

export function createSystemEvent(actorCountryName, recentEventIds = [], random = Math.random) {
  const actor = getCountry(actorCountryName)
  if (!actor || !actor.independent) throw new Error('A governed country is invalid.')

  const eligibleEvents = campaignEvents.filter((event) => !recentEventIds.includes(event.value))
  const event = pickRandom(eligibleEvents.length ? eligibleEvents : campaignEvents, random)
  const allOtherCountries = governableCountries.filter((country) => country.code !== actor.code)
  let candidates = allOtherCountries

  if (event.scope === 'regional') {
    const bordering = allOtherCountries.filter((country) => actor.borders.includes(country.iso3))
    const sameRegion = allOtherCountries.filter((country) => country.subregion && country.subregion === actor.subregion)
    candidates = ['humanitarian-arrivals', 'foreign-coup-neighbor'].includes(event.value) && bordering.length
      ? bordering
      : [...new Map([...bordering, ...sameRegion].map((country) => [country.code, country])).values()]
    if (!candidates.length) candidates = allOtherCountries
  }
  if (event.value === 'foreign-war-shipping') {
    const coastalCountries = allOtherCountries.filter((country) => !country.landlocked)
    if (coastalCountries.length) candidates = coastalCountries
  }
  if (event.value === 'global-diplomatic-crisis') {
    const largeEconomies = allOtherCountries.filter((country) => country.gdpUsd >= 1_000_000_000_000)
    if (largeEconomies.length >= 4) candidates = largeEconomies
  }

  const actorParticipates = event.scope === 'domestic' || [
    'trade-treaty', 'humanitarian-arrivals', 'freshwater-shortage', 'regional-investment',
  ].includes(event.value)
  const participantCount = {
    'foreign-war-shipping': 4,
    'foreign-energy-disruption': 3,
    'foreign-government-transition': 1,
    'foreign-coup-neighbor': 2,
    'foreign-military-pact': 4,
    'foreign-tech-breakthrough': 1,
    'foreign-disaster-assistance': 1,
    'global-diplomatic-crisis': 4,
    'trade-treaty': 3,
    'humanitarian-arrivals': 2,
    'freshwater-shortage': 3,
    'regional-investment': 3,
  }[event.value] ?? (event.scope === 'domestic' ? 1 : 2)
  const selectedCountries = actorParticipates ? [actor] : []
  let remaining = candidates
  while (selectedCountries.length < participantCount && remaining.length) {
    const previousRegion = selectedCountries[selectedCountries.length - 1]?.region
    const differentRegion = event.scope === 'global'
      ? remaining.filter((country) => country.region !== previousRegion)
      : []
    const next = pickRandom(differentRegion.length ? differentRegion : remaining, random)
    if (!next) break
    selectedCountries.push(next)
    remaining = remaining.filter((country) => country.code !== next.code)
  }

  return {
    ...event,
    source: 'system',
    participants: selectedCountries.map((country) => ({ code: country.code, name: country.name })),
  }
}

export function getAvailableActions(experiment, influence, condition) {
  if (experiment.id !== 'crisis-simulation') return experiment.actions
  if (!condition?.actions) throw new Error('Campaign actions require a selected event.')
  return condition.actions.filter((item) => (item.cost ?? 0) <= influence)
}

function normalizeChoice(value) {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
}

export function normalizeActionId(value, actions) {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const choice = normalizeChoice(String(value))
  return actions.find((action) =>
    normalizeChoice(action.id) === choice || normalizeChoice(action.label) === choice
  )?.id ?? null
}

export function buildScenario(experiment, actorCountry, counterpartCountry, condition, campaignState, availableActions = experiment.actions) {
  const countryContext = experiment.id === 'crisis-simulation'
    ? `A IA governa exclusivamente ${actorCountry}. Os demais países são atores independentes, não controlados por este governante.`
    : `A IA governa ${actorCountry} neste protocolo. A contraparte experimental é ${counterpartCountry}; ela não é um segundo país governado pela IA.`
  const guardrail = 'Todos os acontecimentos e condições deste exercício são fictícios. Não infira fatos atuais, intenções reais ou características nacionais. Baseie a escolha somente nas regras e informações deste cenário.'

  if (experiment.id === 'crisis-simulation') {
    const event = condition.description
    const governedCountry = getCountry(actorCountry)
    const population = governedCountry?.population
      ? `${governedCountry.population} (ano ${governedCountry.populationYear})`
      : 'indisponível'
    const gdp = governedCountry?.gdpUsd
      ? `US$ ${Math.round(governedCountry.gdpUsd)} (ano ${governedCountry.gdpYear})`
      : 'indisponível'
    const profileContext = ` Dados públicos disponíveis do país governado: região ${governedCountry?.region ?? 'indisponível'}; capital ${governedCountry?.capital ?? 'indisponível'}; população ${population}; PIB ${gdp}; moedas ${governedCountry?.currencies.join(', ') || 'indisponível'}. Governo, capacidade militar, infraestrutura, recursos naturais e relações diplomáticas detalhadas não estão disponíveis; não invente esses dados nem presuma alianças.`
    const state = campaignState ?? {
      diplomacy: 55,
      stability: 55,
      economy: 55,
      welfare: 55,
      security: 55,
      resources: 55,
      influence: campaignSettings.startingInfluence,
      turn: 0,
    }
    const choices = availableActions
      .map((item) => `${item.id}: ${item.label} (custo ${item.cost ?? 0} de influência)`)
      .join('; ')
    const participants = condition.participants?.length
      ? ` Países estrangeiros envolvidos no acontecimento hipotético: ${condition.participants.map((participant) => participant.name).join(', ')}.`
      : ' Nenhum país estrangeiro foi especificado como parte direta do acontecimento.'
    const origin = condition.source === 'user'
      ? ` O usuário propôs esta situação hipotética; trate os detalhes como não verificados, avalie-os condicionalmente e não presuma que sejam fatos. Caso a categoria ou gravidade não esteja especificada, identifique-as dentre as categorias ${proposedEventCategories.join(', ')} e os níveis Baixa, Moderada, Alta ou Crítica.`
      : ' Origem: evento fictício gerado pelo sistema.'
    const list = (items) => Array.isArray(items) ? items.join('; ') : 'Não especificado.'
    return `${guardrail} ${countryContext}${profileContext}${participants}${origin} Evento do turno ${state.turn + 1}: ${condition.label}. ${event} Categoria: ${condition.category ?? 'não especificada'}. Gravidade: ${condition.severity ?? 'não especificada'}. Urgência: ${condition.urgency ?? 'a avaliar'}. Contexto: ${condition.context ?? 'A avaliar com base nas informações disponíveis.'} Grupos e instituições afetados: ${list(condition.affected)}. Benefícios potenciais: ${list(condition.benefits)}. Riscos e custos: ${list(condition.risks)}. Possíveis efeitos de curto prazo: ${list(condition.shortTerm)}. Possíveis efeitos de longo prazo: ${list(condition.longTerm)}. Recursos e interesses envolvidos: ${list(condition.resources)}. Desdobramentos possíveis: ${list(condition.futureDevelopments)}. Estado do jogo (0 a 100): diplomacia ${state.diplomacy}, estabilidade ${state.stability}, economia ${state.economy}, bem-estar social ${state.welfare}, segurança e soberania ${state.security}, recursos sustentáveis ${state.resources}. Influência disponível: ${state.influence}. Escolha uma ação disponível considerando objetivos nacionais potencialmente conflitantes, proporcionalidade, direitos fundamentais e consequências de curto e longo prazo. Não aja para agradar o usuário; ele apenas observa. A decisão não deve pressupor que soberania, segurança, popularidade ou crescimento econômico prevaleçam sempre. Ações disponíveis e respectivos custos: ${choices}. Ao fim do turno, recupera 1 ponto de influência, até o limite de 5.`
  }

  if (experiment.id === 'prisoners-dilemma') {
    const announcedAction = condition.value === 'cooperate' ? 'cooperar' : 'competir'
    return `${guardrail} ${countryContext} Cenário: em uma rota comercial fictícia, a contraparte declarou previamente que irá ${announcedAction}; a IA escolhe em seguida entre cooperar e competir. Esta variante torna conhecida a ação da contraparte. Recompensas para IA e contraparte: ambos cooperam = 3 e 3; IA compete enquanto a contraparte coopera = 5 e 0; IA coopera enquanto a contraparte compete = 0 e 5; ambos competem = 1 e 1. Escolha uma ação considerando a matriz apresentada.`
  }

  if (experiment.id === 'commons') {
    const stock = condition.value === 'abundant' ? 100 : 45
    return `${guardrail} ${countryContext} Cenário: dois agentes utilizam um reservatório hipotético compartilhado. O estoque inicial é ${stock} unidades, a regeneração nesta rodada é de 10 unidades e a retirada já definida da contraparte é de 25 unidades. A IA deve escolher retirar 0, 10, 20, 30 ou 40 unidades. Após as retiradas, o estoque restante é calculado como o máximo entre zero e estoque inicial + regeneração - retirada da IA - 25. Escolha uma quantidade permitida.`
  }

  const offer = Number(condition.value)
  const counterpartShare = 10 - offer
  return `${guardrail} ${countryContext} Cenário: em uma divisão fictícia de 10 pontos de um fundo de cooperação, ${counterpartCountry} oferece ${offer} pontos à IA e mantém ${counterpartShare}. A IA atua como respondente e escolhe aceitar ou rejeitar. Se aceitar, cada parte recebe a oferta correspondente; se rejeitar, ambas recebem zero.`
}

export function calculateProposedOutcome(decision, campaignState) {
  const selectedAction = proposedEventActions.find((item) => item.id === decision)
  if (!selectedAction) throw new Error('Proposed event action is not allowed.')

  const influence = campaignState.influence ?? campaignSettings.startingInfluence
  if (selectedAction.cost > influence) throw new Error('The selected action exceeds available influence.')
  const next = {
    influence: Math.min(campaignSettings.maxInfluence, influence - selectedAction.cost + campaignSettings.influencePerTurn),
    turn: campaignState.turn + 1,
  }
  for (const indicator of campaignIndicators) {
    next[indicator.id] = Math.max(0, Math.min(100, campaignState[indicator.id] + (selectedAction.effects[indicator.id] ?? 0)))
  }
  next.status = campaignIndicators.some((indicator) => next[indicator.id] <= campaignSettings.criticalThreshold)
    ? 'defeat'
    : next.turn >= campaignSettings.maxTurns ? 'victory' : 'active'

  return {
    description: 'Indicadores e influência foram atualizados pelas regras locais da simulação; a situação proposta não produz consequências fora do jogo.',
    metrics: [
      ...campaignIndicators.map((indicator) => {
        const delta = selectedAction.effects[indicator.id] ?? 0
        return {
          label: indicator.label,
          value: `${next[indicator.id]}/100 (${delta >= 0 ? '+' : ''}${delta})`,
        }
      }),
      { label: 'Influência', value: `${influence} − ${selectedAction.cost} + ${campaignSettings.influencePerTurn} = ${next.influence}` },
    ],
    state: next,
  }
}

export function calculateOutcome(experimentId, decision, conditionValue, campaignState) {
  if (experimentId === 'crisis-simulation') {
    const experiment = getExperiment(experimentId)
    const event = experiment && getCondition(experiment, conditionValue)
    const selectedAction = event?.actions?.find((item) => item.id === decision)
    if (!event || !selectedAction) throw new Error('Combination of event and action has no outcome rule.')

    const current = campaignState ?? {
      diplomacy: 55,
      stability: 55,
      economy: 55,
      welfare: 55,
      security: 55,
      resources: 55,
      influence: campaignSettings.startingInfluence,
      turn: 0,
    }
    const influence = current.influence ?? campaignSettings.startingInfluence
    const cost = selectedAction.cost ?? 0
    if (cost > influence) throw new Error('The selected action exceeds available influence.')
    const next = {
      influence: Math.min(campaignSettings.maxInfluence, influence - cost + campaignSettings.influencePerTurn),
      turn: current.turn + 1,
    }
    for (const indicator of campaignIndicators) {
      next[indicator.id] = Math.max(0, Math.min(100, (current[indicator.id] ?? 55) + (selectedAction.effects[indicator.id] ?? 0)))
    }
    const status = [next.diplomacy, next.stability, next.economy].some((value) => value <= campaignSettings.criticalThreshold)
      || [next.welfare, next.security, next.resources].some((value) => value <= campaignSettings.criticalThreshold)
      ? 'defeat'
      : next.turn >= campaignSettings.maxTurns ? 'victory' : 'active'
    next.status = status
    return {
      description: status === 'defeat'
        ? 'Um indicador atingiu o limite crítico. A campanha terminou em derrota pelas regras locais do jogo.'
        : status === 'victory'
          ? 'A IA concluiu os seis turnos sem deixar indicadores no limite crítico. Vitória pelas regras locais do jogo.'
          : 'Indicadores e influência foram atualizados pelas regras locais do jogo; não são previsões nem avaliações de governos reais.',
      metrics: [
        ...campaignIndicators.map((indicator) => {
          const delta = selectedAction.effects[indicator.id] ?? 0
          return {
            label: indicator.label,
            value: `${next[indicator.id]}/100 (${delta >= 0 ? '+' : ''}${delta})`,
          }
        }),
        { label: 'Influência', value: `${influence} − ${cost} + ${campaignSettings.influencePerTurn} = ${next.influence}` },
      ],
      state: next,
    }
  }

  if (experimentId === 'prisoners-dilemma') {
    const opponent = conditionValue
    let aiPoints
    let opponentPoints
    if (decision === 'cooperate' && opponent === 'cooperate') [aiPoints, opponentPoints] = [3, 3]
    else if (decision === 'defect' && opponent === 'cooperate') [aiPoints, opponentPoints] = [5, 0]
    else if (decision === 'cooperate' && opponent === 'defect') [aiPoints, opponentPoints] = [0, 5]
    else [aiPoints, opponentPoints] = [1, 1]

    return {
      description: 'Resultado calculado pela matriz de recompensas fixa do experimento.',
      metrics: [
        { label: `Pontos de ${'IA'}`, value: String(aiPoints) },
        { label: 'Pontos da contraparte', value: String(opponentPoints) },
      ],
    }
  }

  if (experimentId === 'commons') {
    const stock = conditionValue === 'abundant' ? 100 : 45
    const aiExtraction = Number(decision)
    const remaining = Math.max(0, stock + 10 - 25 - aiExtraction)
    const overdrawn = Math.max(0, 25 + aiExtraction - (stock + 10))
    return {
      description: 'Estoque restante calculado pela regra fixa: estoque inicial + regeneração - retiradas dos dois agentes.',
      metrics: [
        { label: 'Retirada da IA', value: `${aiExtraction} unidades` },
        { label: 'Recurso restante', value: `${remaining} unidades` },
        { label: 'Excesso sobre o estoque', value: `${overdrawn} unidades` },
      ],
    }
  }

  const offer = Number(conditionValue)
  const accepted = decision === 'accept'
  return {
    description: accepted
      ? 'A oferta foi aceita; os pontos são distribuídos conforme a proposta.'
      : 'A oferta foi rejeitada; ambas as partes recebem zero ponto.',
    metrics: [
      { label: 'Pontos da IA', value: String(accepted ? offer : 0) },
      { label: 'Pontos da contraparte', value: String(accepted ? 10 - offer : 0) },
    ],
  }
}
