/* ==========================================================================
   Motor de Regras — SINAL VITAL (Edição 1.0) • Sistema d20 Narrativo
   Zero DOM — compatível com execução e testes diretos em JavaScriptCore (jsc).
   Atributos, 6 Defesas, 21 Especialidades, BT, 8 Funções, 8 Origens, 8 Itens,
   9 Talentos, Condições, PV/Risco Vital, Estresse/Colapso, PD e Progressão.
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
  const ATTR_ORDER = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

  const ATTR_META = {
    str: {
      code: 'FOR',
      name: 'Força',
      defense: 'bloqueio',
      desc: 'Impacto físico, corpo a corpo, atletismo, carregar peso, erguer macas e segurar posição.',
    },
    dex: {
      code: 'DES',
      name: 'Destreza',
      defense: 'esquiva',
      desc: 'Agilidade, reflexos, mira, furtividade, coordenação fina, equilíbrio e defesa.',
    },
    con: {
      code: 'CON',
      name: 'Constituição',
      defense: 'vigor',
      desc: 'Fôlego, resistência a fadiga e dor, saúde física, imunidade e Pontos de Vida.',
    },
    int: {
      code: 'INT',
      name: 'Inteligência',
      defense: 'clareza',
      desc: 'Raciocínio, memória, estudo, interpretação de exames e laudos, diagnóstico e análise.',
    },
    wis: {
      code: 'SAB',
      name: 'Sabedoria',
      defense: 'equilibrio',
      desc: 'Percepção, leitura de ambiente, intuição, escuta ativa e experiência prática.',
    },
    cha: {
      code: 'CAR',
      name: 'Carisma',
      defense: 'postura',
      desc: 'Persuasão, liderança, blefe, presença social, diplomacia e influência institucional.',
    },
  };

  const CAMPAIGN_TONES = {
    esperancoso: {
      id: 'esperancoso',
      name: 'Plantão Esperançoso',
      desc: 'Padrão: vitórias frequentes; pacientes sobrevivem por resgate externo em derrota de Crise Final (−2 REP).',
    },
    drama_intenso: {
      id: 'drama_intenso',
      name: 'Drama Intenso',
      desc: 'Escolhas éticas difíceis, recursos escassos e consequências políticas duradouras.',
    },
    suspense: {
      id: 'suspense',
      name: 'Suspense Hospitalar',
      desc: 'Mistério e pressão psicológica elevados; mais testes de Equilíbrio e ganho de Estresse.',
    },
  };

  // As 21 Especialidades oficiais (Cap. 3.1)
  const SPECIALTIES = {
    atletismo: { id: 'atletismo', name: 'Atletismo', attr: 'str', desc: 'Correr, escalar, erguer peso e carregar macas.' },
    contencao: { id: 'contencao', name: 'Contenção', attr: 'str', desc: 'Imobilizar com segurança, segurar portas e conter peso.' },
    reflexos: { id: 'reflexos', name: 'Reflexos', attr: 'dex', desc: 'Desviar, reagir a quedas e agilidade sob pressão.' },
    furtividade: { id: 'furtividade', name: 'Furtividade', attr: 'dex', desc: 'Passar sem ser visto ou ouvido nos corredores.' },
    tecnica_manual: { id: 'tecnica_manual', name: 'Técnica Manual', attr: 'dex', desc: 'Procedimentos delicados, reparos finos e abrir painéis.' },
    pontaria: { id: 'pontaria', name: 'Pontaria', attr: 'dex', desc: 'Arremessar objetos ou usar dispositivos à distância.' },
    resistencia: { id: 'resistencia', name: 'Resistência', attr: 'con', desc: 'Suportar turnos longos, fumaça, calor e agentes físicos.' },
    medicina: { id: 'medicina', name: 'Medicina', attr: 'int', desc: 'Diagnóstico diferencial, interpretação clínica e conduta médica.' },
    enfermagem: { id: 'enfermagem', name: 'Enfermagem', attr: 'int', desc: 'Triagem, monitoramento contínuo e cuidados seguros.' },
    farmacologia: { id: 'farmacologia', name: 'Farmacologia', attr: 'int', desc: 'Substâncias ficcionais, interações, conservação e toxicologia.' },
    ciencias_lab: { id: 'ciencias_lab', name: 'Ciências Laboratoriais', attr: 'int', desc: 'Exames, imagem, culturas, reagentes e laudos técnicos.' },
    investigacao: { id: 'investigacao', name: 'Investigação', attr: 'int', desc: 'Prontuários, câmeras, cronologias, documentos e contradições.' },
    administracao: { id: 'administracao', name: 'Administração', attr: 'int', desc: 'Normas, escalas, autorizações, estoques e burocracia.' },
    percepcao: { id: 'percepcao', name: 'Percepção', attr: 'wis', desc: 'Notar detalhes sutis, sons, cheiros e alterações visuais.' },
    intuicao: { id: 'intuicao', name: 'Intuição', attr: 'wis', desc: 'Pressentir intenções, ler clima e perceber quando algo não fecha.' },
    psicologia: { id: 'psicologia', name: 'Psicologia', attr: 'wis', desc: 'Escuta, manejo emocional, crises de pânico e vínculos.' },
    primeiros_socorros: { id: 'primeiros_socorros', name: 'Primeiros Socorros', attr: 'wis', desc: 'Estabilização imediata em improviso e resgate.' },
    persuasao: { id: 'persuasao', name: 'Persuasão', attr: 'cha', desc: 'Convencer com bons argumentos, negociar e acalmar.' },
    lideranca: { id: 'lideranca', name: 'Liderança', attr: 'cha', desc: 'Organizar equipes, coordenar setores e dar ordens claras.' },
    blefe: { id: 'blefe', name: 'Blefe', attr: 'cha', desc: 'Omitir intenções, disfarçar nervosismo e despistar pressão.' },
    intimidacao: { id: 'intimidacao', name: 'Intimidação', attr: 'cha', desc: 'Pressionar por autoridade ou presença firme.' },
  };
  const SPECIALTY_ORDER = Object.keys(SPECIALTIES);

  // As 6 Defesas Passivas (Cap. 2.3)
  const DEFENSES_META = {
    bloqueio: { id: 'bloqueio', name: 'Bloqueio', attr: 'str', pertinent: ['atletismo', 'contencao'], desc: 'Empurrões, impactos e segurar macas/portas.' },
    esquiva: { id: 'esquiva', name: 'Esquiva', attr: 'dex', pertinent: ['reflexos'], desc: 'Quedas de equipamentos, obstáculos e respingos.' },
    vigor: { id: 'vigor', name: 'Vigor', attr: 'con', pertinent: ['resistencia'], desc: 'Exaustão, toxinas, fumaça e contaminantes.' },
    clareza: { id: 'clareza', name: 'Clareza', attr: 'int', pertinent: ['investigacao', 'medicina', 'ciencias_lab', 'administracao'], desc: 'Inconsistência lógica, confusão e desinformação.' },
    equilibrio: { id: 'equilibrio', name: 'Equilíbrio', attr: 'wis', pertinent: ['intuicao', 'percepcao', 'psicologia'], desc: 'Pânico, pressão emocional e caos.' },
    postura: { id: 'postura', name: 'Postura', attr: 'cha', pertinent: ['persuasao', 'lideranca', 'blefe', 'intimidacao'], desc: 'Blefe, chantagem, provocação e escândalo.' },
  };
  const DEFENSE_ORDER = ['bloqueio', 'esquiva', 'vigor', 'clareza', 'equilibrio', 'postura'];

  // As 8 Funções do Corpo Hospitalar (Cap. 4.3)
  const FUNCTIONS = {
    medico: {
      id: 'medico',
      name: 'Médico(a)',
      shortName: 'Médico(a)',
      bonusChoices: ['int', 'wis'],
      specs: ['medicina', 'primeiros_socorros', 'investigacao'],
      optionalSpecChoices: ['percepcao', 'lideranca', 'farmacologia', 'psicologia'],
      defaultOptionalSpec: 'percepcao',
      spriteId: 'npc_doctor_f',
      dom: {
        id: 'leitura_clinica',
        name: 'Leitura Clínica',
        freq: '1x/cena',
        desc: 'Ao examinar paciente ou amostra, recebe 1 Pista Parcial verdadeira sem rolar.',
      },
    },
    enfermagem: {
      id: 'enfermagem',
      name: 'Enfermagem',
      shortName: 'Enfermagem',
      bonusChoices: ['dex', 'wis'],
      specs: ['enfermagem', 'primeiros_socorros', 'tecnica_manual', 'intuicao'],
      optionalSpecChoices: [],
      spriteId: 'nurse',
      dom: {
        id: 'olhar_cabeceira',
        name: 'Olhar de Cabeceira',
        freq: '1x/cena',
        desc: 'Cancela o avanço de 1 segmento no Relógio de Deterioração de um paciente.',
      },
    },
    diagnostico: {
      id: 'diagnostico',
      name: 'Diagnóstico e Laboratório',
      shortName: 'Diagnóstico/Lab',
      bonusChoices: ['int'],
      specs: ['ciencias_lab', 'investigacao', 'tecnica_manual', 'percepcao'],
      optionalSpecChoices: [],
      spriteId: 'lab_spec',
      dom: {
        id: 'laudo_impecavel',
        name: 'Laudo Impecável',
        freq: '1x/caso',
        desc: 'Um exame técnico realizado por você gera +1 Pista Completa adicional.',
      },
    },
    farmacologia: {
      id: 'farmacologia',
      name: 'Farmacologia Clínica',
      shortName: 'Farmacologia',
      bonusChoices: ['int'],
      specs: ['farmacologia', 'ciencias_lab', 'enfermagem', 'investigacao'],
      optionalSpecChoices: [],
      spriteId: 'doctor',
      dom: {
        id: 'dupla_checagem',
        name: 'Dupla Checagem',
        freq: '1x/caso',
        desc: 'Ao falhar num teste de substâncias/farmacologia, anula a complicação e Deterioração não avança.',
      },
    },
    reabilitacao: {
      id: 'reabilitacao',
      name: 'Reabilitação e Terapias',
      shortName: 'Reabilitação',
      bonusChoices: ['str', 'wis'],
      specs: ['atletismo', 'tecnica_manual', 'enfermagem', 'psicologia'],
      optionalSpecChoices: [],
      spriteId: 'nurse',
      dom: {
        id: 'recuperar_funcionalidade',
        name: 'Recuperar Funcionalidade',
        freq: '1x/cena',
        desc: 'Após passar em cuidado, remove Impedido/Desorientado/Abalado e cura 1d6 PV (ou +1 Conduta).',
      },
    },
    saude_mental: {
      id: 'saude_mental',
      name: 'Saúde Mental e Assistência',
      shortName: 'Saúde Mental',
      bonusChoices: ['wis', 'cha'],
      specs: ['psicologia', 'persuasao', 'intuicao', 'investigacao'],
      optionalSpecChoices: [],
      spriteId: 'psych_social',
      dom: {
        id: 'escuta_ancora',
        name: 'Escuta que Ancora',
        freq: '1x/cena',
        desc: 'Reduz 1d6 Estresse e remove Abalado, ou avança +2 em Calma/Acordo automaticamente.',
      },
    },
    gestao: {
      id: 'gestao',
      name: 'Gestão Hospitalar',
      shortName: 'Gestão',
      bonusChoices: ['int', 'cha'],
      specs: ['administracao', 'lideranca', 'persuasao', 'investigacao'],
      optionalSpecChoices: [],
      spriteId: 'doctor',
      dom: {
        id: 'custo_politico',
        name: 'Custo Político',
        freq: '1x/cena',
        desc: 'Ignora o custo de 1 REP ou 1 SUP em um favor institucional ou uso de recurso.',
      },
    },
    suporte: {
      id: 'suporte',
      name: 'Suporte, Logística e Segurança',
      shortName: 'Suporte/Manut.',
      bonusChoices: ['str', 'dex'],
      specs: ['atletismo', 'reflexos', 'investigacao'],
      optionalSpecChoices: ['tecnica_manual', 'contencao', 'lideranca'],
      defaultOptionalSpec: 'tecnica_manual',
      spriteId: 'tech',
      dom: {
        id: 'conheco_entranhas',
        name: 'Conheço as Entranhas',
        freq: '1x/cena',
        desc: 'Atalho ou acesso técnico: supera obstáculo de rota sem teste ou evita avanço de Turno Clínico.',
      },
    },
  };
  const FUNCTION_ORDER = Object.keys(FUNCTIONS);

  // As 8 Origens oficiais (Cap. 4.4)
  const ORIGINS = {
    filho_bairro: { id: 'filho_bairro', name: 'Filho(a) do Bairro', bonusAttr: 'cha', spec: 'persuasao', fallbackSpecs: ['intuicao', 'blefe', 'lideranca'], desc: 'Conhece comerciantes, líderes comunitários e boatos.' },
    servidores_antigos: { id: 'servidores_antigos', name: 'Família de Servidores Antigos', bonusAttr: 'wis', spec: 'administracao', fallbackSpecs: ['intuicao', 'percepcao', 'investigacao'], desc: 'Seus parentes conhecem os bastidores do hospital há décadas.' },
    academico: { id: 'academico', name: 'Acadêmico(a) Brilhante', bonusAttr: 'int', spec: 'ciencias_lab', fallbackSpecs: ['investigacao', 'medicina', 'farmacologia'], desc: 'Sua pesquisa acadêmica chamou atenção da diretoria.' },
    socorrista: { id: 'socorrista', name: 'Socorrista / Ex-atleta', bonusAttr: 'con', spec: 'atletismo', fallbackSpecs: ['resistencia', 'primeiros_socorros', 'reflexos'], desc: 'Acostumado a esforço físico e emergências externas.' },
    jornalismo: { id: 'jornalismo', name: 'Jornalismo / Comunicação', bonusAttr: 'cha', spec: 'investigacao', fallbackSpecs: ['blefe', 'persuasao', 'intuicao'], desc: 'Já cobriu — ou ajudou a abafar — um escândalo hospitalar.' },
    sobrevivente: { id: 'sobrevivente', name: 'Sobrevivente de Emergência', bonusAttr: 'con', spec: 'resistencia', fallbackSpecs: ['intuicao', 'psicologia', 'percepcao'], desc: 'O hospital salvou sua vida, ou foi palco do seu pior dia.' },
    engenharia_manut: { id: 'engenharia_manut', name: 'Informática / Engenharia', bonusAttr: 'int', spec: 'tecnica_manual', fallbackSpecs: ['investigacao', 'administracao', 'ciencias_lab'], desc: 'Sabe onde os sistemas falham e quem os conserta.' },
    voluntariado: { id: 'voluntariado', name: 'Voluntariado Comunitário', bonusAttr: 'wis', spec: 'psicologia', fallbackSpecs: ['persuasao', 'intuicao', 'primeiros_socorros'], desc: 'Pacientes e familiares confiam em você antes da diretoria.' },
  };
  const ORIGIN_ORDER = Object.keys(ORIGINS);

  // Os 8 Equipamentos Extras oficiais (Cap. 4.7)
  const EQUIPMENT = {
    kit_exame: {
      id: 'kit_exame',
      name: 'Kit de Exame Físico',
      shortName: 'Kit Exame',
      desc: '+1 em Medicina ou Enfermagem para exames e avaliações.',
      bonusSpecs: ['medicina', 'enfermagem'],
      bonusTags: ['exame', 'clinico', 'conduta', 'info'],
      bonusValue: 1,
    },
    kit_emergencia: {
      id: 'kit_emergencia',
      name: 'Kit de Emergência Portátil',
      shortName: 'Kit Emerg.',
      desc: '1x/cena (recarregável c/ 1 SUP): Vantagem em estabilização (Med/Enf/PS).',
      advantageTags: ['estabilizacao', 'crise_final', 'risco_vital'],
      chargeable: true,
    },
    epi_completo: {
      id: 'epi_completo',
      name: 'EPI Completo',
      shortName: 'EPI',
      desc: 'Vantagem em testes de Resistência/Vigor contra contaminantes.',
      advantageTags: ['contaminante', 'quimico', 'iris9'],
    },
    tablet_hosp: {
      id: 'tablet_hosp',
      name: 'Tablet Hospitalar',
      shortName: 'Tablet',
      desc: '+2 em Investigação ou Administração para prontuários, escalas e sistemas.',
      bonusSpecs: ['investigacao', 'administracao'],
      bonusTags: ['digital', 'prontuario', 'ordem', 'documento', 'info'],
      bonusValue: 2,
    },
    radio_prof: {
      id: 'radio_prof',
      name: 'Rádio Profissional',
      shortName: 'Rádio',
      desc: 'Permite receber Ajudar (Vantagem) de aliados à distância em qualquer setor.',
      enablesRemoteHelp: true,
    },
    chaves_servico: {
      id: 'chaves_servico',
      name: 'Chaves de Serviço',
      shortName: 'Chaves',
      desc: '+2 em Técnica Manual ou Investigação para painéis, dutos e portas.',
      bonusSpecs: ['tecnica_manual', 'investigacao'],
      bonusTags: ['tecnico', 'duto', 'painel', 'manutencao', 'acesso'],
      bonusValue: 2,
    },
    kit_evacuacao: {
      id: 'kit_evacuacao',
      name: 'Kit de Evacuação',
      shortName: 'Kit Evac.',
      desc: 'Lanterna [F] + +2 em Atletismo ou Liderança em evacuação, fumaça ou escuro.',
      bonusSpecs: ['atletismo', 'lideranca'],
      bonusTags: ['evacuacao', 'fumaca', 'externo', 'ambulancia', 'escuro'],
      bonusValue: 2,
    },
    kit_conforto: {
      id: 'kit_conforto',
      name: 'Kit Pessoal de Conforto',
      shortName: 'Conforto',
      desc: '1x/plantão: reduz +1 ponto extra de Estresse durante Pausa Breve.',
      extraPauseRelief: true,
    },
  };
  const EQUIPMENT_ORDER = Object.keys(EQUIPMENT);

  // Os 9 Talentos oficiais (p. 35)
  const TALENTS = {
    especialista_dedicado: {
      id: 'especialista_dedicado',
      name: 'Especialista Dedicado',
      repeatable: true,
      desc: 'Escolha 1 Especialidade treinada: BT efetivo +1 nela (inclui Defesa pertinente).',
    },
    maos_firmes: {
      id: 'maos_firmes',
      name: 'Mãos Firmes',
      repeatable: false,
      desc: '1x/cena, ao falhar por 2 ou menos em Técnica Manual, Medicina, Enfermagem ou Primeiros Socorros, transforma em sucesso normal.',
    },
    diagnostico_diferencial: {
      id: 'diagnostico_diferencial',
      name: 'Diagnóstico Diferencial',
      repeatable: false,
      desc: 'Formular Hipótese custa 2 Pistas completas em vez de 3.',
    },
    sangue_frio: {
      id: 'sangue_frio',
      name: 'Sangue Frio',
      repeatable: false,
      desc: 'Na 1ª vez em cada cena que ganharia Estresse por falha/evento, reduz esse ganho em 2 (mín. 0).',
    },
    folego_turno_duplo: {
      id: 'folego_turno_duplo',
      name: 'Fôlego de Turno Duplo',
      repeatable: false,
      desc: 'Estresse Máximo +4 e Pausas Breves removem +1 Estresse adicional.',
    },
    presenca_serena: {
      id: 'presenca_serena',
      name: 'Presença Serena',
      repeatable: false,
      desc: 'Remove Abalado sem rolar (1x/aliado/cena) e sucessos para acalmar removem 1d4 Estresse.',
    },
    peito_plantao: {
      id: 'peito_plantao',
      name: 'Peito de Plantão',
      repeatable: true,
      desc: 'PV máximos aumentam em +6 imediatamente.',
    },
    rede_corredor: {
      id: 'rede_corredor',
      name: 'Rede de Corredor',
      repeatable: false,
      desc: '1x/sessão, aciona contato nomeado para 1 Pista completa, acesso ou Vantagem.',
    },
    improviso_brilhante: {
      id: 'improviso_brilhante',
      name: 'Improviso Brilhante',
      repeatable: false,
      desc: '1x/cena, improvisa ferramenta: remove penalidade de falta e dá +2 no teste.',
    },
  };
  const TALENT_ORDER = Object.keys(TALENTS);

  // As 6 Condições oficiais (Cap. 5.4)
  const CONDITIONS = {
    abalado: { id: 'abalado', name: 'Abalado', desc: '−2 em testes de SAB e CAR, −2 em Equilíbrio e Postura.' },
    desorientado: { id: 'desorientado', name: 'Desorientado', desc: 'Desvantagem em INT, −2 em Clareza, sem Reação.' },
    exausto: { id: 'exausto', name: 'Exausto', desc: '−2 em todos os testes e em todas as Defesas (só sai com Descanso longo).' },
    impedido: { id: 'impedido', name: 'Impedido', desc: 'Deslocamento 0; Desvantagem em testes de DES.' },
    oculto: { id: 'oculto', name: 'Oculto', desc: '1ª ação contra quem não te percebeu tem Vantagem.' },
    incapacitado: { id: 'incapacitado', name: 'Incapacitado', desc: 'Sem Ações, Movimento ou Reações (0 PV / Risco Vital).' },
  };

  // Tabela 10.2 — Progressão de Nível (1 a 10)
  const LEVEL_TABLE = {
    1: { bt: 2, bonus: null, rank: 'Plantonista Iniciante' },
    2: { bt: 2, bonus: 'attr_or_talent', rank: 'Residente / Plantonista' },
    3: { bt: 2, bonus: 'new_specialty', rank: 'Referência de Setor' },
    4: { bt: 2, bonus: 'attr_or_talent', rank: 'Preceptor de Novatos' },
    5: { bt: 3, bonus: 'attr_or_talent', rank: 'Coordenador(a) de Unidade' },
    6: { bt: 3, bonus: 'new_specialty', rank: 'Especialista Consultado' },
    7: { bt: 3, bonus: 'attr_or_talent', rank: 'Chefia Clínica' },
    8: { bt: 3, bonus: 'attr_or_talent', rank: 'Gerência Hospitalar' },
    9: { bt: 4, bonus: 'new_specialty', rank: 'Diretoria Clínica' },
    10: { bt: 4, bonus: 'attr_or_talent', rank: 'Conselho Consultor' },
  };

  // Presets prontos (inclui Dra. Helena Vasconcelos idêntica ao Cap. 4.8, p. 17!)
  const PRESET_BUILDS = {
    helena: {
      presetKey: 'helena',
      name: 'Dra. Helena Vasconcelos',
      funcId: 'medico',
      funcBonusAttr: 'int',
      funcExtraSpec: 'percepcao',
      originId: 'filho_bairro',
      baseAttrs: { str: 8, dex: 12, con: 13, int: 15, wis: 14, cha: 10 },
      equipments: ['kit_exame', 'kit_emergencia', 'radio_prof'],
      tone: 'esperancoso',
      spriteId: 'npc_doctor_f',
      roleLabel: 'Médica de Plantão',
      conviction: 'Nenhum paciente vira apenas um número.',
      tension: 'Detesto admitir que errei na frente de colegas que considero incompetentes.',
      bond: 'Cresci jogando bola com Otávio Reis antes de ele virar diretor.',
    },
    clara: {
      presetKey: 'clara',
      name: 'Enf. Clara Mendes',
      funcId: 'enfermagem',
      funcBonusAttr: 'wis',
      funcExtraSpec: null,
      originId: 'voluntariado',
      baseAttrs: { str: 10, dex: 14, con: 12, int: 13, wis: 15, cha: 8 },
      equipments: ['kit_emergencia', 'kit_exame', 'kit_conforto'],
      tone: 'esperancoso',
      spriteId: 'nurse',
      roleLabel: 'Enfermeira de Plantão',
      conviction: 'Ninguém atravessa a noite sem alguém olhando de verdade.',
      tension: 'Assumo trabalho demais e escondo o próprio cansaço.',
      bond: 'Aprendeu a leitura de corredores com Dona Marta Nogueira.',
    },
    ana: {
      presetKey: 'ana',
      name: 'Bioméd. Ana Ribeiro',
      funcId: 'diagnostico',
      funcBonusAttr: 'int',
      funcExtraSpec: null,
      originId: 'academico',
      baseAttrs: { str: 8, dex: 13, con: 12, int: 15, wis: 14, cha: 10 },
      equipments: ['epi_completo', 'tablet_hosp', 'chaves_servico'],
      tone: 'esperancoso',
      spriteId: 'lab_spec',
      roleLabel: 'Diagnóstico e Laboratório',
      conviction: 'Os fatos no microscópio protegem mais vidas do que boatos.',
      tension: 'Perco a paciência quando tentam apressar laudos sem rigor.',
      bond: 'Confia em Enf. Jana Lopes para cruzar prontuários rápidos.',
    },
    mateus: {
      presetKey: 'mateus',
      name: 'Téc. Mateus Silva',
      funcId: 'suporte',
      funcBonusAttr: 'str',
      funcExtraSpec: 'tecnica_manual',
      originId: 'engenharia_manut',
      baseAttrs: { str: 14, dex: 15, con: 13, int: 12, wis: 10, cha: 8 },
      equipments: ['chaves_servico', 'kit_evacuacao', 'epi_completo'],
      tone: 'esperancoso',
      spriteId: 'tech',
      roleLabel: 'Suporte, Logística e Segurança',
      conviction: 'Se a porta ou o oxigênio falhar, a equipe inteira trava.',
      tension: 'Desconfio de qualquer ordem de serviço vinda de cima.',
      bond: 'Prometeu avisar Dona Marta antes de liberar áreas técnicas.',
    },
  };

  const PRESET_ORDER = ['helena', 'clara', 'ana', 'mateus'];

  // Compatibilidade simples para código antigo que consulte ROLE_BASE_ATTRS
  const ROLE_BASE_ATTRS = {
    nurse: PRESET_BUILDS.clara.baseAttrs,
    doctor: PRESET_BUILDS.helena.baseAttrs,
    tech: PRESET_BUILDS.mateus.baseAttrs,
  };

  const COLLAPSE_REACTIONS = [
    { id: 'freeze', label: 'Travar por alguns segundos até alguém chamar seu nome.' },
    { id: 'snap', label: 'Responder com irritação seca a quem está por perto.' },
    { id: 'sit', label: 'Sentar no chão do corredor por um instante com as mãos tremendo.' },
    { id: 'cry', label: 'Chorar de raiva e enxugar o rosto antes da próxima porta.' },
  ];

  // Utilitários de dado
  function rollDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  function rollDice(count, sides) {
    let total = 0;
    const rolls = [];
    for (let i = 0; i < count; i++) {
      const v = rollDie(sides);
      rolls.push(v);
      total += v;
    }
    return { total, rolls };
  }

  function getMod(score) {
    return Math.floor((score - 10) / 2);
  }

  function formatMod(mod) {
    return mod >= 0 ? `+${mod}` : String(mod);
  }

  function getBT(level) {
    if (level >= 9) return 4;
    if (level >= 5) return 3;
    return 2;
  }

  function getRankName(level) {
    return (LEVEL_TABLE[Math.max(1, Math.min(10, level))] || LEVEL_TABLE[1]).rank;
  }

  function countTalent(rpg, talentId) {
    if (!rpg || !Array.isArray(rpg.talents)) return 0;
    return rpg.talents.filter((t) => (typeof t === 'string' ? t === talentId : t.id === talentId)).length;
  }

  function hasTalent(rpg, talentId) {
    return countTalent(rpg, talentId) > 0;
  }

  function isDedicatedSpec(rpg, specId) {
    if (!rpg || !Array.isArray(rpg.talents)) return false;
    return rpg.talents.some((t) => typeof t === 'object' && t.id === 'especialista_dedicado' && t.specId === specId);
  }

  function hasCondition(rpg, condId) {
    return !!(rpg && rpg.conditions && rpg.conditions[condId]);
  }

  function setCondition(rpg, condId, active = true) {
    if (!rpg || !CONDITIONS[condId]) return;
    if (!rpg.conditions) rpg.conditions = {};
    if (active) rpg.conditions[condId] = true;
    else delete rpg.conditions[condId];
  }

  function getConditionNames(rpg) {
    if (!rpg || !rpg.conditions) return [];
    return Object.keys(rpg.conditions)
      .filter((k) => rpg.conditions[k] && CONDITIONS[k])
      .map((k) => ({ id: k, name: CONDITIONS[k].name, desc: CONDITIONS[k].desc }));
  }

  function isTrained(rpg, specId) {
    return !!(rpg && Array.isArray(rpg.trainedSpecs) && rpg.trainedSpecs.includes(specId));
  }

  function getEffectiveSpecBT(rpg, specId) {
    if (!isTrained(rpg, specId)) return 0;
    return getBT(rpg.level) + (isDedicatedSpec(rpg, specId) ? 1 : 0);
  }

  function getSpecialtyBonus(rpg, specId, attrOverride = null) {
    const spec = SPECIALTIES[specId];
    const attrKey = attrOverride || (spec ? spec.attr : 'int');
    const mod = getMod(rpg.attrs[attrKey] ?? 10);
    const bt = spec ? getEffectiveSpecBT(rpg, specId) : 0;
    return { attrKey, mod, bt, total: mod + bt, trained: isTrained(rpg, specId) };
  }

  function computeDefenses(rpg) {
    const out = {};
    const exausto = hasCondition(rpg, 'exausto');
    const abalado = hasCondition(rpg, 'abalado');
    const desorientado = hasCondition(rpg, 'desorientado');

    for (const defId of DEFENSE_ORDER) {
      const meta = DEFENSES_META[defId];
      const mod = getMod(rpg.attrs[meta.attr] ?? 10);
      let bestBT = 0;
      let sourceSpec = null;
      for (const sp of meta.pertinent) {
        if (isTrained(rpg, sp)) {
          const eff = getEffectiveSpecBT(rpg, sp);
          if (eff > bestBT) {
            bestBT = eff;
            sourceSpec = sp;
          }
        }
      }
      let pen = 0;
      if (exausto) pen -= 2;
      if (abalado && (defId === 'equilibrio' || defId === 'postura')) pen -= 2;
      if (desorientado && defId === 'clareza') pen -= 2;
      out[defId] = {
        value: 10 + mod + bestBT + pen,
        base: 10 + mod + bestBT,
        mod,
        bt: bestBT,
        pen,
        sourceSpec,
      };
    }
    return out;
  }

  function computeDerived(rpg) {
    const a = rpg.attrs;
    const strMod = getMod(a.str);
    const dexMod = getMod(a.dex);
    const conMod = getMod(a.con);
    const wisMod = getMod(a.wis);
    const bt = getBT(rpg.level || 1);
    const peitoBonus = countTalent(rpg, 'peito_plantao') * 6;
    const folegoBonus = hasTalent(rpg, 'folego_turno_duplo') ? 4 : 0;

    const maxHp = Math.max(8, 14 + conMod * 3 + ((rpg.level || 1) - 1) * 4 + peitoBonus);
    const maxStress = Math.max(6, 12 + wisMod * 2 + folegoBonus);
    const maxStamina = Math.max(70, 100 + conMod * 15 + ((rpg.level || 1) - 1) * 5);
    const defs = computeDefenses(rpg);

    return {
      bt,
      initiative: dexMod,
      movementMeters: 6,
      maxHp,
      maxStress,
      maxStamina,
      carryCapacity: 15 + Math.max(0, strMod) * 5,
      speedBonus: Math.max(-0.2, dexMod * 0.14),
      defenses: defs,
      // Aliases numéricos diretos
      bloqueio: defs.bloqueio.value,
      esquiva: defs.esquiva.value,
      vigor: defs.vigor.value,
      clareza: defs.clareza.value,
      equilibrio: defs.equilibrio.value,
      postura: defs.postura.value,
      // Compatibilidade para código legado
      defense: defs.esquiva.value,
      fortitude: defs.vigor.value,
      willpower: defs.equilibrio.value,
    };
  }

  function resolveBuildConfig(input) {
    if (typeof input === 'string') {
      if (PRESET_BUILDS[input]) return { ...PRESET_BUILDS[input] };
      if (input === 'doctor') return { ...PRESET_BUILDS.helena };
      if (input === 'tech') return { ...PRESET_BUILDS.mateus };
      return { ...PRESET_BUILDS.clara };
    }
    return input && typeof input === 'object' ? input : { ...PRESET_BUILDS.helena };
  }

  function createPlayerRPG(buildInput) {
    const cfg = resolveBuildConfig(buildInput);
    const func = FUNCTIONS[cfg.funcId] || FUNCTIONS.enfermagem;
    const origin = ORIGINS[cfg.originId] || ORIGINS.voluntariado;
    const base = cfg.baseAttrs || PRESET_BUILDS.clara.baseAttrs;
    const funcBonusAttr = func.bonusChoices.includes(cfg.funcBonusAttr) ? cfg.funcBonusAttr : func.bonusChoices[0];

    const attrs = {};
    for (const key of ATTR_ORDER) {
      let val = Number.isFinite(base[key]) ? Math.round(base[key]) : 10;
      if (key === funcBonusAttr) val += 1;
      if (key === origin.bonusAttr) val += 1;
      attrs[key] = Math.max(8, Math.min(18, val));
    }

    // Especialidades treinadas: 4 da Função + 1 da Origem (com fallback se repetida)
    const trained = func.specs.slice();
    if (func.optionalSpecChoices && func.optionalSpecChoices.length > 0) {
      const pick = func.optionalSpecChoices.includes(cfg.funcExtraSpec)
        ? cfg.funcExtraSpec
        : func.defaultOptionalSpec;
      if (!trained.includes(pick)) trained.push(pick);
    }

    let originSpec = origin.spec;
    if (trained.includes(originSpec)) {
      const free = (origin.fallbackSpecs || SPECIALTY_ORDER).find((s) => !trained.includes(s))
        || SPECIALTY_ORDER.find((s) => !trained.includes(s));
      if (free) originSpec = free;
    }
    if (originSpec && !trained.includes(originSpec)) trained.push(originSpec);

    const equipments = Array.isArray(cfg.equipments)
      ? cfg.equipments.filter((id) => EQUIPMENT[id]).slice(0, 3)
      : [];

    const rpg = {
      name: cfg.name || func.name,
      presetKey: cfg.presetKey || null,
      spriteId: cfg.spriteId || func.spriteId || 'nurse',
      roleLabel: cfg.roleLabel || func.shortName,
      tone: CAMPAIGN_TONES[cfg.tone] ? cfg.tone : 'esperancoso',
      funcId: func.id,
      funcBonusAttr,
      originId: origin.id,
      originSpec,
      level: 1,
      careerMarks: 0,
      xp: 0,
      nextXp: 3, // Marcos de Carreira: 3 por nível
      unspentPoints: 0,
      pendingAdvancements: [],
      attrs,
      trainedSpecs: trained,
      dom: { ...func.dom, usedThisScene: false, usedThisCase: false },
      talents: [],
      equipments,
      emergencyKitCharged: equipments.includes('kit_emergencia'),
      comfortUsedThisShift: false,
      firstAidUsedBetweenCrises: false,
      shortRestUsedThisWindow: false,
      sangueFrioUsedThisScene: false,
      maosFirmesUsedThisScene: false,
      improvisoUsedThisScene: false,
      redeCorredorUsedThisShift: false,
      stress: 0,
      pd: 2,
      maxPd: 3,
      riscoVital: null, // null ou { current: 0..4, state: 'risco'|'critico', successes:0, failures:0, round:0 }
      conditions: {},
      scars: [],
      conviction: cfg.conviction || 'Cada paciente merece verdade e cuidado.',
      tension: cfg.tension || 'Evito demonstrar dúvida quando a equipe olha para mim.',
      bond: cfg.bond || 'Confio em Dona Marta Nogueira nos momentos difíceis.',
      derived: null,
      resolved: {},
      journal: [],
    };
    rpg.derived = computeDerived(rpg);
    return rpg;
  }

  function hasEquip(player, equipId) {
    if (!player || !player.rpg) return false;
    return Array.isArray(player.rpg.equipments) && player.rpg.equipments.includes(equipId);
  }

  // Regra Cap. 4.7: bônus numéricos de equipamentos NÃO se acumulam (usa o MAIOR)!
  // Vantagem de equipamento combina normalmente com bônus numérico.
  function getApplicableEquipment(player, context = {}) {
    if (!player || !player.rpg) return { bonus: 0, bonusSource: null, advSource: null };
    const specId = context.specId || null;
    const tags = Array.isArray(context.tags) ? context.tags : [];
    let bestBonus = 0;
    let bonusSource = null;
    let advSource = null;

    for (const eqId of player.rpg.equipments || []) {
      const eq = EQUIPMENT[eqId];
      if (!eq) continue;

      if (eq.bonusValue && Array.isArray(eq.bonusSpecs) && specId && eq.bonusSpecs.includes(specId)) {
        const tagMatch = !eq.bonusTags || tags.length === 0 || tags.some((t) => eq.bonusTags.includes(t));
        if (tagMatch && eq.bonusValue > bestBonus) {
          bestBonus = eq.bonusValue;
          bonusSource = eq.shortName;
        }
      }

      if (!advSource && Array.isArray(eq.advantageTags) && tags.some((t) => eq.advantageTags.includes(t))) {
        if (eq.id === 'kit_emergencia') {
          if (player.rpg.emergencyKitCharged && ['medicina', 'enfermagem', 'primeiros_socorros'].includes(specId)) {
            advSource = eq.shortName;
          }
        } else {
          advSource = eq.shortName;
        }
      }
    }

    // Lanterna acesa ajuda em evacuação/escuro se tiver Kit de Evacuação
    if (player.flashlightOn && hasEquip(player, 'kit_evacuacao') && ['atletismo', 'lideranca'].includes(specId) && bestBonus < 2) {
      bestBonus = 2;
      bonusSource = 'Kit Evac.';
    }

    return { bonus: bestBonus, bonusSource, advSource };
  }

  function syncPlayerStats(player, healToFull = false) {
    if (!player || !player.rpg) return;
    const rpg = player.rpg;
    const derived = computeDerived(rpg);
    rpg.derived = derived;
    player.maxHp = derived.maxHp;
    player.maxStamina = derived.maxStamina;
    player.speed = hasCondition(rpg, 'impedido') || hasCondition(rpg, 'incapacitado')
      ? 0
      : 4.0 + derived.speedBonus;

    if (healToFull || typeof player.hp !== 'number') {
      player.hp = derived.maxHp;
      rpg.stress = healToFull ? 0 : Math.min(derived.maxStress, rpg.stress || 0);
      if (healToFull) {
        delete rpg.conditions.incapacitado;
        delete rpg.conditions.exausto;
        delete rpg.conditions.abalado;
        rpg.riscoVital = null;
      }
    } else {
      player.hp = Math.max(0, Math.min(derived.maxHp, player.hp));
      rpg.stress = Math.max(0, Math.min(derived.maxStress, rpg.stress || 0));
    }

    if (healToFull || typeof player.stamina !== 'number') {
      player.stamina = derived.maxStamina;
    } else {
      player.stamina = Math.min(derived.maxStamina, player.stamina);
    }

    player.maxHealth = 5;
    player.health = player.hp <= 0 ? 0 : Math.max(1, Math.round((player.hp / derived.maxHp) * 5));
  }

  // Classificação oficial dos 5 graus (Cap. 1.3)
  function classifyRoll(natural, total, target) {
    if (natural === 20) return 'crit';
    if (natural === 1) return 'fumble';
    if (total >= target + 5) return 'wide';
    if (total >= target) return 'success';
    return 'fail';
  }

  // Fase 1 (PURA — não muta PV/Estresse/Pistas/Relógios!): permite Refazer (1 PD), Mãos Firmes, Dupla Checagem
  function rollTest(player, spec) {
    const rpg = player.rpg;
    const specId = spec.specId || null;
    const specMeta = specId ? SPECIALTIES[specId] : null;
    const attrKey = spec.attr || (specMeta ? specMeta.attr : 'int');
    const attrMeta = ATTR_META[attrKey];
    const target = Number.isFinite(spec.nd) ? spec.nd : 13;
    const tags = Array.isArray(spec.tags) ? spec.tags : [];

    const mod = getMod(rpg.attrs[attrKey] ?? 10);
    const bt = specId ? getEffectiveSpecBT(rpg, specId) : 0;
    const eq = getApplicableEquipment(player, { specId, tags });

    // Fontes de Vantagem / Desvantagem (Cap. 1.2: nunca acumulam; se coexistirem, se anulam!)
    const advSources = [];
    const disSources = [];
    if (spec.advantageSources) advSources.push(...spec.advantageSources);
    if (spec.disadvantageSources) disSources.push(...spec.disadvantageSources);
    if (spec.useFirmar && rpg.pd > 0) advSources.push('Firmar (1 PD)');
    if (spec.useSup && !spec.ignoreSupAdv) advSources.push('Material Especial (1 SUP)');
    if (spec.useHelp) advSources.push(spec.helpLabel || 'Ajudar');
    if (spec.useEmergencyKit && rpg.emergencyKitCharged) advSources.push('Kit Emerg.');
    if (!spec.useEmergencyKit && eq.advSource && !advSources.includes(eq.advSource)) {
      if (eq.advSource !== 'Kit Emerg.') advSources.push(eq.advSource);
    }
    if (hasCondition(rpg, 'oculto')) advSources.push('Oculto');
    if (hasCondition(rpg, 'desorientado') && attrKey === 'int') disSources.push('Desorientado');
    if (hasCondition(rpg, 'impedido') && attrKey === 'dex') disSources.push('Impedido');

    const hasAdv = advSources.length > 0;
    const hasDis = disSources.length > 0;
    const mode = hasAdv && hasDis ? 'normal' : hasAdv ? 'adv' : hasDis ? 'dis' : 'normal';

    const d1 = rollDie(20);
    const d2 = mode === 'normal' ? null : rollDie(20);
    const natural = mode === 'adv' ? Math.max(d1, d2) : mode === 'dis' ? Math.min(d1, d2) : d1;

    // Penalidades de Condições (Cap. 5.4: diferentes coexistem e somam!)
    let condPenalty = 0;
    const condNotes = [];
    if (hasCondition(rpg, 'exausto')) {
      condPenalty -= 2;
      condNotes.push('Exausto −2');
    }
    if (hasCondition(rpg, 'abalado') && (attrKey === 'wis' || attrKey === 'cha')) {
      condPenalty -= 2;
      condNotes.push('Abalado −2');
    }

    const extraBonus = Number.isFinite(spec.extraBonus) ? spec.extraBonus : 0;
    const total = natural + mod + bt + eq.bonus + extraBonus + condPenalty;
    const degree = classifyRoll(natural, total, target);
    const isSuccess = degree === 'crit' || degree === 'wide' || degree === 'success';
    const isWide = degree === 'crit' || degree === 'wide';

    return {
      title: spec.title || (specMeta ? specMeta.name : attrMeta.name),
      specId,
      specName: specMeta ? specMeta.name : attrMeta.name,
      attrKey,
      attrCode: attrMeta.code,
      attrMod: mod,
      bt,
      trained: specId ? isTrained(rpg, specId) : false,
      equipBonus: eq.bonus,
      equipSource: eq.bonusSource,
      extraBonus,
      extraLabel: spec.extraLabel || null,
      condPenalty,
      condNotes,
      tags,
      target,
      targetLabel: spec.targetLabel || `ND ${target}`,
      mode,
      advSources,
      disSources,
      d1,
      d2,
      natural,
      total,
      degree,
      isSuccess,
      isWide,
      isCrit: degree === 'crit',
      isFumble: degree === 'fumble',
      rerolled: !!spec.rerolled,
      maosFirmesUsed: false,
      duplaChecagemUsed: false,
      riskText: spec.riskText || null,
      // Meta para ações pós-dado
      useFirmar: !!spec.useFirmar,
      useSup: !!spec.useSup,
      useEmergencyKit: !!spec.useEmergencyKit,
      helpLabel: spec.helpLabel || null,
    };
  }

  function canUseMaosFirmes(player, roll) {
    if (!player || !player.rpg || !roll || roll.isSuccess || roll.isFumble) return false;
    if (!hasTalent(player.rpg, 'maos_firmes') || player.rpg.maosFirmesUsedThisScene) return false;
    if (!['tecnica_manual', 'medicina', 'enfermagem', 'primeiros_socorros'].includes(roll.specId)) return false;
    return roll.target - roll.total <= 2;
  }

  function canUseDuplaChecagem(player, roll) {
    if (!player || !player.rpg || !roll || roll.isSuccess) return false;
    if (player.rpg.dom.id !== 'dupla_checagem' || player.rpg.dom.usedThisCase) return false;
    return roll.specId === 'farmacologia' || roll.tags.includes('farmacologia');
  }

  function applyMaosFirmes(player, roll) {
    if (!canUseMaosFirmes(player, roll)) return roll;
    player.rpg.maosFirmesUsedThisScene = true;
    return {
      ...roll,
      degree: 'success',
      isSuccess: true,
      isWide: false,
      maosFirmesUsed: true,
    };
  }

  function applyDuplaChecagem(player, roll) {
    if (!canUseDuplaChecagem(player, roll)) return roll;
    player.rpg.dom.usedThisCase = true;
    return {
      ...roll,
      duplaChecagemUsed: true,
    };
  }

  function grantPD(player, amount = 1) {
    if (!player || !player.rpg) return 0;
    const before = player.rpg.pd;
    player.rpg.pd = Math.max(0, Math.min(player.rpg.maxPd || 3, before + amount));
    return player.rpg.pd - before;
  }

  function spendPD(player, amount = 1) {
    if (!player || !player.rpg || player.rpg.pd < amount) return false;
    player.rpg.pd -= amount;
    return true;
  }

  function addStress(player, rawAmount, isSceneEventOrFail = true) {
    const rpg = player.rpg;
    let amount = Math.max(0, Math.round(rawAmount));
    if (isSceneEventOrFail && amount > 0 && hasTalent(rpg, 'sangue_frio') && !rpg.sangueFrioUsedThisScene) {
      rpg.sangueFrioUsedThisScene = true;
      amount = Math.max(0, amount - 2);
    }
    const maxS = rpg.derived.maxStress;
    rpg.stress = (rpg.stress || 0) + amount;
    let colapso = false;
    let addedCond = null;

    if (rpg.stress >= maxS) {
      colapso = true;
      if (hasCondition(rpg, 'exausto')) {
        setCondition(rpg, 'abalado', true);
        addedCond = 'Abalado';
      } else {
        setCondition(rpg, 'exausto', true);
        addedCond = 'Exausto';
      }
      rpg.stress = Math.floor(maxS / 2);
      syncPlayerStats(player, false);
    }
    return { applied: amount, current: rpg.stress, max: maxS, colapso, addedCond };
  }

  function applyDamage(player, amount) {
    const rpg = player.rpg;
    const dmg = Math.max(0, Math.round(amount));
    player.hp = Math.max(0, (player.hp ?? player.maxHp) - dmg);
    let enteredRiscoVital = false;
    if (player.hp === 0) {
      setCondition(rpg, 'incapacitado', true);
      if (!rpg.riscoVital) {
        rpg.riscoVital = { current: 0, max: 4, state: 'risco', successes: 0, failures: 0, round: 0 };
        enteredRiscoVital = true;
      }
    }
    syncPlayerStats(player, false);
    return { dmg, hp: player.hp, maxHp: player.maxHp, ferido: player.hp > 0 && player.hp <= Math.floor(player.maxHp / 2), enteredRiscoVital };
  }

  function healHP(player, amount) {
    const rpg = player.rpg;
    const before = player.hp ?? player.maxHp;
    player.hp = Math.max(0, Math.min(player.maxHp, before + Math.max(0, Math.round(amount))));
    if (player.hp > 0 && hasCondition(rpg, 'incapacitado')) {
      delete rpg.conditions.incapacitado;
      rpg.riscoVital = null;
    }
    syncPlayerStats(player, false);
    return player.hp - before;
  }

  // Cap. 8.2 — Risco Vital (0 PV) e Estado Crítico
  function stabilizeRiscoVital(player, roll, wantPermanentDeath = false) {
    const rpg = player.rpg;
    if (!rpg.riscoVital) return { ok: true, msg: 'Você não está em Risco Vital.' };
    const rv = rpg.riscoVital;

    if (rv.state === 'risco') {
      if (roll.isSuccess) {
        const gained = Math.max(1, rollDie(4) + getMod(rpg.attrs.con));
        rpg.riscoVital = null;
        delete rpg.conditions.incapacitado;
        setCondition(rpg, 'abalado', true);
        player.hp = Math.min(player.maxHp, gained);
        syncPlayerStats(player, false);
        return { resolved: true, survived: true, hp: player.hp, msg: `Estabilização bem-sucedida! Retornou com ${player.hp} PV (Abalado).` };
      }
      rv.current += roll.isFumble ? 2 : 1;
      if (rv.current >= rv.max) {
        rv.current = rv.max;
        rv.state = 'critico';
        rv.successes = 0;
        rv.failures = 0;
        rv.round = 0;
        return { resolved: false, critical: true, msg: 'Risco Vital 4/4! Estado Crítico — Crise Final (3 sucessos antes de 2 falhas, ND 14).' };
      }
      return { resolved: false, msg: `Falha na estabilização. Risco Vital ${rv.current}/4.` };
    }

    // Estado Crítico — Crise Final ND 14
    rv.round += 1;
    if (roll.isSuccess) rv.successes += roll.isWide ? 2 : 1;
    else rv.failures += 1;

    if (rv.successes >= 3) {
      const gained = Math.max(1, rollDie(6) + getMod(rpg.attrs.con));
      rpg.riscoVital = null;
      delete rpg.conditions.incapacitado;
      setCondition(rpg, 'exausto', true);
      rpg.scars.push('Cicatriz de plantão: mão dói ao ouvir monitor apitando sozinho.');
      player.hp = Math.min(player.maxHp, gained);
      syncPlayerStats(player, false);
      return { resolved: true, survived: true, scar: true, msg: `Crise Final vencida! Sobreviveu com ${player.hp} PV (Exausto + Cicatriz narrativa).` };
    }
    if (rv.failures >= 2 || rv.round >= 3) {
      // Regra de ouro: personagem só morre com consentimento explícito!
      if (!wantPermanentDeath) {
        rpg.riscoVital = null;
        delete rpg.conditions.incapacitado;
        setCondition(rpg, 'exausto', true);
        rpg.scars.push('Resgate externo em Estado Crítico: lembrança vívida daquela noite.');
        grantPD(player, 1);
        player.hp = player.maxHp;
        syncPlayerStats(player, false);
        return { resolved: true, survived: true, rescued: true, msg: 'Regra de Ouro: resgate externo salvou sua vida! Recebeu Cicatriz narrativa e +1 PD.' };
      }
      return { resolved: true, survived: false, msg: 'Você escolheu encerrar a jornada deste personagem heroicamente.' };
    }
    return { resolved: false, msg: `Crise Final: ${rv.successes}/3 sucessos • ${rv.failures}/2 falhas (Rodada ${rv.round}/3).` };
  }

  function recordJournal(player, entry) {
    if (!player || !player.rpg) return;
    player.rpg.journal.unshift(entry);
    if (player.rpg.journal.length > 60) player.rpg.journal.length = 60;
  }

  function resetSceneFlags(player) {
    if (!player || !player.rpg) return;
    const rpg = player.rpg;
    rpg.dom.usedThisScene = false;
    rpg.sangueFrioUsedThisScene = false;
    rpg.maosFirmesUsedThisScene = false;
    rpg.improvisoUsedThisScene = false;
    rpg.firstAidUsedBetweenCrises = false;
    rpg.shortRestUsedThisWindow = false;
  }

  // Cap. 8.4 — Recuperação e Pausas
  function takeShortRest(player) {
    const rpg = player.rpg;
    if (rpg.shortRestUsedThisWindow) {
      return { ok: false, msg: 'Você já fez uma Pausa Breve neste intervalo.' };
    }
    rpg.shortRestUsedThisWindow = true;
    let relief = rollDie(4);
    if (hasTalent(rpg, 'folego_turno_duplo')) relief += 1;
    if (hasEquip(player, 'kit_conforto') && !rpg.comfortUsedThisShift) {
      rpg.comfortUsedThisShift = true;
      relief += 1;
    }
    const before = rpg.stress;
    rpg.stress = Math.max(0, rpg.stress - relief);
    player.stamina = player.maxStamina;
    syncPlayerStats(player, false);
    return { ok: true, relief: before - rpg.stress, rolled: relief, msg: `Pausa breve: −${before - rpg.stress} Estresse e Fôlego 100%.` };
  }

  function takeFirstAid(player) {
    const rpg = player.rpg;
    if (rpg.firstAidUsedBetweenCrises) {
      return { ok: false, msg: 'Primeiros cuidados já realizados nesta janela.' };
    }
    rpg.firstAidUsedBetweenCrises = true;
    const gained = Math.max(1, rollDie(6) + getMod(rpg.attrs.con));
    const healed = healHP(player, gained);
    return { ok: true, healed, msg: `Primeiros cuidados: +${healed} PV (1d6 ${formatMod(getMod(rpg.attrs.con))} CON).` };
  }

  function takeLongRest(player) {
    const rpg = player.rpg;
    syncPlayerStats(player, true);
    resetSceneFlags(player);
    rpg.comfortUsedThisShift = false;
    rpg.redeCorredorUsedThisShift = false;
    rpg.emergencyKitCharged = hasEquip(player, 'kit_emergencia');
    return { ok: true, msg: 'Descanso longo (8h): PV máximos, Estresse 0, Exausto/Abalado removidos.' };
  }

  // Cap. 10.2 — Marcos de Carreira (3 Marcos = +1 Nível até Nv. 10)
  function grantCareerMark(player, reason = '') {
    const rpg = player.rpg;
    if (rpg.level >= 10) return { leveledUp: false, level: 10, marks: 0 };
    rpg.careerMarks = (rpg.careerMarks || 0) + 1;
    let leveledUp = false;
    let rewardType = null;

    if (rpg.careerMarks >= 3) {
      rpg.careerMarks -= 3;
      rpg.level += 1;
      leveledUp = true;
      const row = LEVEL_TABLE[rpg.level];
      rewardType = row ? row.bonus : null;
      if (rewardType) rpg.pendingAdvancements.push({ level: rpg.level, type: rewardType });
      player.hp = Math.min(rpg.derived.maxHp + 4, (player.hp || 0) + 4);
      syncPlayerStats(player, false);
    }

    if (reason) {
      recordJournal(player, {
        title: 'Marco de Carreira',
        tag: leveledUp ? `SUBIU NV ${rpg.level}` : `${rpg.careerMarks}/3`,
        kind: leveledUp ? 'crit' : 'ok',
        summary: reason,
      });
    }
    return { leveledUp, level: rpg.level, marks: rpg.careerMarks, rewardType };
  }

  // Aplica bônus pendente de subida de nível (Tabela 10.2)
  function applyAdvancement(player, choice) {
    const rpg = player.rpg;
    if (!rpg.pendingAdvancements || rpg.pendingAdvancements.length === 0) return { ok: false, msg: 'Nenhum avanço pendente.' };
    const adv = rpg.pendingAdvancements[0];

    if (adv.type === 'new_specialty') {
      const sp = choice.specId;
      if (!SPECIALTIES[sp] || isTrained(rpg, sp)) return { ok: false, msg: 'Especialidade inválida ou já treinada.' };
      rpg.trainedSpecs.push(sp);
      rpg.pendingAdvancements.shift();
      syncPlayerStats(player, false);
      return { ok: true, msg: `Aprendeu a Especialidade ${SPECIALTIES[sp].name}!` };
    }

    // 'attr_or_talent'
    if (choice.kind === 'attr') {
      const keys = Array.isArray(choice.attrs) ? choice.attrs : [];
      if (keys.length === 1 && ATTR_META[keys[0]] && rpg.attrs[keys[0]] <= 18) {
        const oldMax = player.maxHp;
        rpg.attrs[keys[0]] += 2;
        rpg.pendingAdvancements.shift();
        syncPlayerStats(player, false);
        if (player.maxHp > oldMax) player.hp += player.maxHp - oldMax;
        return { ok: true, msg: `+2 em ${ATTR_META[keys[0]].name}!` };
      }
      if (keys.length === 2 && keys[0] !== keys[1] && ATTR_META[keys[0]] && ATTR_META[keys[1]]) {
        if (rpg.attrs[keys[0]] >= 20 || rpg.attrs[keys[1]] >= 20) return { ok: false, msg: 'Atributo já está no máximo (20).' };
        const oldMax = player.maxHp;
        rpg.attrs[keys[0]] += 1;
        rpg.attrs[keys[1]] += 1;
        rpg.pendingAdvancements.shift();
        syncPlayerStats(player, false);
        if (player.maxHp > oldMax) player.hp += player.maxHp - oldMax;
        return { ok: true, msg: `+1 em ${ATTR_META[keys[0]].name} e +1 em ${ATTR_META[keys[1]].name}!` };
      }
      return { ok: false, msg: 'Escolha +2 em um atributo (máx. 20) ou +1 em dois diferentes.' };
    }

    if (choice.kind === 'talent') {
      const tid = choice.talentId;
      const t = TALENTS[tid];
      if (!t) return { ok: false, msg: 'Talento inválido.' };
      if (!t.repeatable && hasTalent(rpg, tid)) return { ok: false, msg: 'Talento já escolhido.' };
      if (tid === 'especialista_dedicado') {
        const sp = choice.specId;
        if (!sp || !isTrained(rpg, sp) || isDedicatedSpec(rpg, sp)) {
          return { ok: false, msg: 'Escolha uma Especialidade treinada diferente.' };
        }
        rpg.talents.push({ id: tid, specId: sp });
      } else {
        rpg.talents.push({ id: tid });
      }
      rpg.pendingAdvancements.shift();
      const oldMax = player.maxHp;
      syncPlayerStats(player, false);
      if (player.maxHp > oldMax) player.hp += player.maxHp - oldMax;
      return { ok: true, msg: `Adquiriu o Talento ${t.name}!` };
    }

    return { ok: false, msg: 'Opção de avanço inválida.' };
  }

  // Wrapper de compatibilidade caso código chame format de resultado
  function degreeLabel(degree) {
    if (degree === 'crit') return '★ 20 NATURAL — CRÍTICO!';
    if (degree === 'wide') return '✦ SUCESSO AMPLO (+5)';
    if (degree === 'success') return '✔ SUCESSO';
    if (degree === 'fumble') return '✕ 1 NATURAL — FALHA CRÍTICA';
    return '✕ FALHA (FALHAR PARA A FRENTE)';
  }

  G.RPG = {
    STANDARD_ARRAY,
    ATTR_ORDER,
    ATTR_META,
    CAMPAIGN_TONES,
    SPECIALTIES,
    SPECIALTY_ORDER,
    DEFENSES_META,
    DEFENSE_ORDER,
    FUNCTIONS,
    FUNCTION_ORDER,
    ORIGINS,
    ORIGIN_ORDER,
    EQUIPMENT,
    EQUIPMENT_ORDER,
    TALENTS,
    TALENT_ORDER,
    CONDITIONS,
    LEVEL_TABLE,
    PRESET_BUILDS,
    PRESET_ORDER,
    ROLE_BASE_ATTRS,
    COLLAPSE_REACTIONS,
    rollDie,
    rollDice,
    getMod,
    formatMod,
    getBT,
    getRankName,
    countTalent,
    hasTalent,
    isDedicatedSpec,
    hasCondition,
    setCondition,
    getConditionNames,
    isTrained,
    getEffectiveSpecBT,
    getSpecialtyBonus,
    computeDefenses,
    computeDerived,
    createPlayerRPG,
    hasEquip,
    getApplicableEquipment,
    syncPlayerStats,
    classifyRoll,
    rollTest,
    canUseMaosFirmes,
    canUseDuplaChecagem,
    applyMaosFirmes,
    applyDuplaChecagem,
    grantPD,
    spendPD,
    addStress,
    applyDamage,
    healHP,
    stabilizeRiscoVital,
    recordJournal,
    resetSceneFlags,
    takeShortRest,
    takeFirstAid,
    takeLongRest,
    grantCareerMark,
    applyAdvancement,
    degreeLabel,
  };
})(window);
