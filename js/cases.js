/* ==========================================================================
   Casos Médicos, Relógios Paralelos, Recursos (REP/SUP) & Encontros
   SINAL VITAL (Edição 1.0) — Caso Oficial "A Cor Azul do 4º Andar" (Cap. 12)
   Zero DOM — compatível com execução e testes diretos em JavaScriptCore (jsc).
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  // 8 Fontes de Pistas Oficiais (Cap. 12.3, pp. 42–43) mapeadas aos setores do Hospital Maria Grossa
  const CLUE_SOURCES = {
    f1_celia: {
      id: 'f1_celia',
      shortName: 'F1 Escuta Célia',
      sector: 'Isolamento 01',
      title: 'Escuta com Dona Célia',
      specs: ['psicologia', 'persuasao', 'intuicao'],
      nd: 13,
      tags: ['info', 'escuta'],
      fullTitle: 'Relato do Acesso B-4 e Lenço',
      fullText: 'Dona Célia conta do acesso técnico B-4, do "cheiro de giz doce" e entrega o lenço com retalho azul.',
      partialText: 'Célia lembra de um cheiro doce, como tinta escolar, antes de sentar no banco do corredor.',
      isDocumentary: false,
      confirmsAnxiety: false,
      failRisk: 'Falha: Célia se assusta — +1 Deterioração por ansiedade.',
    },
    f2_triagem: {
      id: 'f2_triagem',
      shortName: 'F2 Prontuários',
      sector: 'Setor de Triagem',
      title: 'Cruzamento de Prontuários',
      specs: ['enfermagem', 'investigacao'],
      nd: 13,
      tags: ['info', 'prontuario', 'digital'],
      fullTitle: 'Rota Comum no Corredor B-4',
      fullText: 'Internados que não saíram do quarto estão bem; todos os casos passaram pelo corredor/acesso B-4 nas últimas 3h.',
      partialText: 'O mapa de leitos não mostra contágio difuso — apenas dois setores próximos foram afetados.',
      isDocumentary: true,
      confirmsAnxiety: false,
      failRisk: 'Falha: tempo perdido em papel — +1 Deterioração no fim do turno.',
    },
    f3_farmacia: {
      id: 'f3_farmacia',
      shortName: 'F3 Farmácia/Diário',
      sector: 'Setor de Farmácia',
      title: 'Lotes e Diário do Turno Anterior',
      specs: ['farmacologia', 'medicina', 'investigacao'],
      nd: 13,
      tags: ['info', 'farmacologia', 'documento', 'prontuario'],
      fullTitle: 'Lote Íntegro e Obra Omitida',
      fullText: 'O lote noturno está íntegro; contudo, o registro da terceirizada Vetor Manutenção às 17h foi omitido do diário.',
      partialText: 'As assinaturas de medicação parecem certas, mas há uma lacuna de duas horas no livro de ocorrências.',
      isDocumentary: true,
      confirmsAnxiety: false,
      failRisk: 'Falha: tensão com turno anterior — +1 Escalada interna / +1 Estresse.',
    },
    f4_laboratorio: {
      id: 'f4_laboratorio',
      shortName: 'F4 Lab Íris-9',
      sector: 'Setor Laboratorial',
      title: 'Análise do Resíduo Azul',
      specs: ['ciencias_lab'],
      nd: 16,
      tags: ['info', 'exame', 'contaminante', 'iris9'],
      fullTitle: 'Identificação de Íris-9 (Não Contagioso)',
      fullText: 'Identifica o marcador fluorescente Íris-9 (resíduo de pesquisa antiga) e confirma ausência de contágio entre pessoas.',
      partialText: 'A amostra brilha sob luz específica e parece composto químico/resíduo antigo, não vírus ou bactéria.',
      isDocumentary: true,
      confirmsAnxiety: false,
      failRisk: 'Falha: contato sem cuidado — teste Vigor ND 13 ou 1d4 PV / Desorientado.',
    },
    f5_ordem_servico: {
      id: 'f5_ordem_servico',
      shortName: 'F5 Ordem de Serviço',
      sector: 'Recepção / CME',
      title: 'Ordem de Serviço & Manutenção',
      specs: ['administracao', 'investigacao', 'tecnica_manual'],
      nd: 14,
      tags: ['info', 'documento', 'digital', 'ordem', 'manutencao'],
      fullTitle: 'Assinatura da Assessoria de Otávio',
      fullText: 'A Vetor Manutenção abriu o compartimento selado B-4/A sem engenheiro do hospital; ordem assinada pela assessoria de Otávio.',
      partialText: 'Há uma ordem de serviço feita às pressas, com horário de saída alterado à mão.',
      isDocumentary: true,
      confirmsAnxiety: false,
      failRisk: 'Falha: arquivo avisa a diretoria — +1 no marco da limpeza de B-4.',
    },
    f6_antonio: {
      id: 'f6_antonio',
      shortName: 'F6 Testemunha',
      sector: 'Refeitório / Cozinha',
      title: 'Testemunho de Sr. Antônio (Limpeza)',
      specs: ['persuasao', 'psicologia', 'intuicao'],
      nd: 13,
      tags: ['info', 'testemunha'],
      fullTitle: 'Cilindro Aberto e Pó nos Filtros',
      fullText: 'Sr. Antônio viu um cilindro cinza aberto e a terceirizada varrendo pó azul antes de fugir (há resíduo nos filtros de retorno).',
      partialText: 'Ele viu gente de uniforme cinza saindo apressada com sacos pretos, mas temeu dizer detalhes.',
      isDocumentary: false,
      confirmsAnxiety: false,
      failRisk: 'Falha: Antônio teme retaliação — +1 Estresse por impasse.',
    },
    f7_duto_b4: {
      id: 'f7_duto_b4',
      shortName: 'F7 Acesso B-4',
      sector: 'Setor de Imagem / Duto',
      title: 'Inspeção do Acesso Técnico B-4',
      specs: ['percepcao', 'investigacao', 'tecnica_manual'],
      nd: 14,
      tags: ['info', 'duto', 'tecnico', 'painel', 'contaminante', 'iris9'],
      fullTitle: 'Cilindro Aberto e Grade Fluorescente',
      fullText: 'Encontra o cilindro aberto atrás do painel e resíduo fluorescente na grade de retorno — prova visual irrefutável.',
      partialText: 'Há pegadas escuras e poeira azulada perto do ralo, mas parte da área já foi molhada.',
      isDocumentary: true,
      confirmsAnxiety: false,
      failRisk: 'Falha: poeira levantada — teste Vigor ND 13 ou 1d4 Estresse e 1d4 PV.',
    },
    f8_lenco_celia: {
      id: 'f8_lenco_celia',
      shortName: 'F8 Lenço & Trauma',
      sector: 'Isolamento 01',
      title: 'Revisar Lenço (com Permissão)',
      specs: ['percepcao'],
      nd: 12,
      tags: ['info', 'exame'],
      fullTitle: 'Retalho Azul e Medo Hospitalar',
      fullText: 'Confirma o retalho tingido de azul no lenço e revela o medo agudo de hospitais desde a perda do marido.',
      partialText: 'Há marcas tênues de pigmento azul no tecido dobrado e sinais claros de ansiedade em Célia.',
      isDocumentary: false,
      confirmsAnxiety: true,
      failRisk: 'Falha: abordagem brusca — +1 Estresse.',
    },
  };
  const CLUE_SOURCE_ORDER = Object.keys(CLUE_SOURCES);

  const DIRECT_QUESTIONS = [
    {
      id: 'q_contagio',
      q: 'A Síndrome de Íris transmite de pessoa para pessoa?',
      a: 'Não. Todos os doentes passaram pelo acesso B-4; nenhum paciente restrito ao leito adoeceu.',
    },
    {
      id: 'q_medicacao',
      q: 'Os sintomas vieram de erro no lote de medicação noturno?',
      a: 'Não. O lote da Farmácia está íntegro — o desvio ocorreu na manutenção terceirizada das 17h.',
    },
    {
      id: 'q_origem',
      q: 'O que unifica a exposição ambiental no prédio?',
      a: 'Um cilindro antigo com resíduo Íris-9 foi violado atrás de um painel do corredor/acesso B-4 e atingiu a grade de retorno.',
    },
    {
      id: 'q_celia',
      q: 'Por que Dona Célia reage mal às primeiras condutas?',
      a: 'Por trauma agudo com hospitais desde a morte do marido; acolhimento calmo (Psicologia/Persuasão ND 13) elimina o bloqueio.',
    },
  ];

  const HYPOTHESIS_CAUSES = [
    { id: 'iris9_ambiental', label: 'Exposição ambiental ao resíduo bioluminescente Íris-9 no acesso B-4' },
    { id: 'surto_infeccioso', label: 'Surto contagioso interno na Ala de Enfermaria' },
    { id: 'intoxicacao_refeitorio', label: 'Intoxicação coletiva pela comida do Refeitório' },
    { id: 'erro_medicacao', label: 'Erro de medicação do turno anterior' },
  ];

  const HYPOTHESIS_COMPLICATIONS = [
    { id: 'trauma_ansiedade', label: 'Trauma/ansiedade hospitalar aguda de Dona Célia atrapalhando o cuidado' },
    { id: 'alergia_antibiotico', label: 'Reação alérgica secundária a antibiótico de rotina' },
    { id: 'nenhuma', label: 'Nenhuma complicação associada relevante' },
  ];

  // Tabela d6 — Complicações de Plantão (Cap. 11.7)
  const COMPLICATIONS_D6 = [
    { roll: 1, title: 'Dois relógios ao mesmo tempo', text: 'Pico súbito no Pronto-Socorro: +1 Deterioração no caso principal.' },
    { roll: 2, title: 'Ordem de cima', text: 'A diretoria pressiona o turno: +1 Escalada com Otávio Reis.' },
    { roll: 3, title: 'Boato nas redes sociais', text: 'Vídeo fora de contexto viraliza: +2 segmentos no Boato Público.' },
    { roll: 4, title: 'Material indisponível', text: 'Insumo essencial em falta: −1 SUP (mín. 0).' },
    { roll: 5, title: 'Falha de passagem de informação', text: 'Registro desencontrado: +1 no marco da Limpeza de B-4.' },
    { roll: 6, title: 'Gancho pessoal entra em cena', text: 'Sua Tensão/Vínculo é acionado em cena: +1 PD (máx. 3) e +1 Estresse.' },
  ];

  // Encontros nos demais setores do Hospital Maria Grossa com Especialidades oficiais
  const SECTOR_ENCOUNTERS = {
    pracinha: {
      id: 'pracinha',
      title: 'Encontro na Pracinha',
      speaker: 'Pracinha do Hospital',
      portrait: 'npc_patient',
      intro: 'Perto da fonte iluminada, um idoso desorientado tenta voltar sozinho ao estacionamento sob a chuva fina.',
      choices: [
        { specId: 'percepcao', nd: 13, tags: ['externo'], label: 'Ler a pulseira de identificação e sinais de alerta', okText: 'Você identifica o setor e escolta o idoso com segurança antes da piora.', failText: 'A penumbra atrasa a leitura, mas você o conduz com desgaste.', riskText: 'Falha: +1 Estresse' },
        { specId: 'persuasao', nd: 13, tags: ['externo'], label: 'Acolher com calma até ganhar sua confiança', okText: 'Ele sorri e aceita acompanhá-lo de volta à Recepção.', failText: 'Ele resiste por instantes, gerando tensão antes de voltar.', riskText: 'Falha: +1 Estresse' },
        { specId: 'resistencia', nd: 13, tags: ['externo', 'evacuacao'], label: 'Ampará-lo no frio até o saguão aquecido', okText: 'Você sustenta o esforço firme sem perder o fôlego!', failText: 'O esforço frio cobra fôlego e energia física.', riskText: 'Falha: 2 PV' },
      ],
    },
    ambulancia: {
      id: 'ambulancia',
      title: 'Rampa da Ambulância Travada',
      speaker: 'Estacionamento de Ambulâncias',
      portrait: 'tech',
      intro: 'A trava lateral da maca emperrou diante da baia de Urgência! Cada segundo conta.',
      choices: [
        { specId: 'atletismo', nd: 13, tags: ['evacuacao', 'ambulancia'], label: 'Erguer e alinhar a maca com força controlada', okText: 'Com impulso firme, você libera a maca direto para o Pronto Atendimento!', failText: 'A alavanca escapa e machuca seu ombro ao soltar.', riskText: 'Falha: 3 PV' },
        { specId: 'tecnica_manual', nd: 13, tags: ['tecnico', 'ambulancia'], label: 'Soltar o pino mecânico com precisão', okText: 'Clique limpo! A trava cede em segundos sem sacudir o paciente.', failText: 'Seu dedo resvala na mola rígida antes de soltar.', riskText: 'Falha: 2 PV' },
        { specId: 'lideranca', nd: 13, tags: ['evacuacao', 'ambulancia'], label: 'Coordenar socorristas em contagem única', okText: 'Equipe sincronizada! A maca entra perfeitamente alinhada (+1 SUP recuperado no apoio).', failText: 'Ruído atrasa a entrada por um instante.', riskText: 'Falha: +1 Estresse' },
      ],
    },
    urgencia: {
      id: 'urgencia',
      title: 'Agitação Aguda na Ala de Urgência',
      speaker: 'Dr. Marcos (Ala de Urgência — 12 leitos)',
      portrait: 'doctor',
      intro: 'Um paciente em crise tenta levantar-se e quase derruba o monitor cardíaco entre os 5 leitos da Enfermaria!',
      choices: [
        { specId: 'reflexos', nd: 13, tags: ['crise'], label: 'Aparar o suporte e proteger o acesso', okText: 'Reflexo preciso! O monitor não tomba e o acesso fica íntegro.', failText: 'O suporte atinge seu antebraço, mas você evita danos maiores.', riskText: 'Falha: 3 PV' },
        { specId: 'contencao', nd: 13, tags: ['contencao'], label: 'Conter de forma não letal e travar o leito', okText: 'Contenção segura e respeitosa! Leito travado sem ferimentos.', failText: 'O esforço exige força e deixa você ofegante.', riskText: 'Falha: 3 PV' },
        { specId: 'psicologia', nd: 13, tags: ['escuta'], label: 'Reduzir ruído e acalmar com voz serena', okText: 'O paciente reduz a agitação e permite a avaliação com calma!', failText: 'O tumulto dificulta a escuta e desgasta você.', riskText: 'Falha: +1 Estresse' },
      ],
    },
    estabilizacao: {
      id: 'estabilizacao',
      title: 'Alarme na Sala de Estabilização (2 leitos)',
      speaker: 'Dr. Marcos (Box de Estabilização)',
      portrait: 'doctor',
      intro: 'Monitor multiparamétrico dispara no Box 01 indicando queda súbita de sinais!',
      choices: [
        { specId: 'medicina', nd: 16, tags: ['estabilizacao', 'clinico'], label: 'Reavaliar curva do monitor e ajustar conduta', okText: 'Causa corrigida rapidamente! Parâmetros estabilizam no Box 01.', failText: 'Você precisa revisar os sinais sob forte tensão.', riskText: 'Falha: +2 Estresse' },
        { specId: 'primeiros_socorros', nd: 13, tags: ['estabilizacao', 'clinico'], label: 'Checar conexões, oxigênio e suporte imediato', okText: 'Você localiza uma dobra no circuito de oxigênio e normaliza na hora!', failText: 'Demora um ciclo extra até restaurar o fluxo.', riskText: 'Falha: +1 Estresse' },
        { specId: 'resistencia', nd: 13, tags: ['estabilizacao'], label: 'Manter suporte contínuo até estabilizar', okText: 'Fôlego firme segura a equipe até normalizar o leito!', failText: 'A fadiga cobra um preço físico.', riskText: 'Falha: 2 PV e +1 Estresse' },
      ],
    },
    enfermaria: {
      id: 'enfermaria',
      title: 'Ronda na Ala de Enfermaria (27 leitos)',
      speaker: 'Dona Marta Nogueira (Enfermeira Chefão)',
      portrait: 'npc_doctor_f',
      intro: 'Os 27 leitos (Pediátrica 5, Masc. 5, Fem. 5, 2 Isolamentos, Cirúrgica 5 e Obstétrica 5) estão sob vigília. Dona Marta conhece segredos antigos do hospital!',
      choices: [
        { specId: 'enfermagem', nd: 13, tags: ['clinico', 'exame'], label: 'Executar ronda de evolução e checar Isolamentos', okText: 'Ronda impecável! Todos os 27 leitos e isolamentos estão seguros.', failText: 'Ritmo intenso cansa a equipe, mas a ala segue assistida.', riskText: 'Falha: +1 Estresse' },
        { specId: 'intuicao', nd: 13, tags: ['escuta'], label: 'Antecipar risco de queda ou ansiedade nos quartos', okText: 'Você intervém antes da queda e conquista a confiança da equipe.', failText: 'Um alarme secundário atrasa a ronda.', riskText: 'Falha: +1 Estresse' },
        { specId: 'tecnica_manual', nd: 13, tags: ['tecnico'], label: 'Reajustar equipos e travas de leito com agilidade', okText: 'Ajuste silencioso e rápido sem acordar a enfermaria!', failText: 'Um suporte vazio cai, mas nada se quebra.', riskText: 'Falha: 1 PV' },
      ],
    },
    cirurgia_obst: {
      id: 'cirurgia_obst',
      title: 'Prontidão: Cirurgia (3) & Obstetrícia',
      speaker: 'Dr. Renato (Ala Cirúrgica)',
      portrait: 'doctor',
      intro: 'Preparo simultâneo das 3 Salas Cirúrgicas (01, 02 e 03), Sala de Parto e Enfermaria Pré-Parto (3 leitos)!',
      choices: [
        { specId: 'medicina', nd: 13, tags: ['clinico'], label: 'Validar checklist cirúrgico e incubadora neonatal', okText: 'Tudo validado! As 3 salas e a Sala de Parto estão prontas.', failText: 'Um item exige reconferência demorada.', riskText: 'Falha: +1 Estresse' },
        { specId: 'administracao', nd: 13, tags: ['documento', 'digital'], label: 'Reorganizar escala e fluxo entre Pré-Parto e Parto', okText: 'Gargalo desfeito e tempo de resposta reduzido!', failText: 'Burocracia atrasa o remanejamento.', riskText: 'Falha: +1 Estresse' },
        { specId: 'lideranca', nd: 13, tags: ['escuta'], label: 'Briefing rápido integrando cirurgiões e obstetras', okText: 'As duas equipes entram em sintonia plena!', failText: 'Divergência inicial gera desgaste até o alinhamento.', riskText: 'Falha: +1 Estresse' },
      ],
    },
  };

  function createShiftState(tone = 'esperancoso') {
    return {
      tone: G.RPG && G.RPG.CAMPAIGN_TONES[tone] ? tone : 'esperancoso',
      rep: 5, // Faixa 0..10 (Cap. 9.1)
      sup: 4, // Faixa 0..6 (Cap. 9.2)
      sceneRepSpent: 0,
      sceneSupSpent: 0,
      clinicalTurn: 0,
      complicationsRolled: 0,
      martaMemoryUsed: false,
      caseData: {
        id: 'cor_azul_4andar',
        title: 'A Cor Azul do 4º Andar',
        patient: 'Dona Célia Nunes (69 anos)',
        nd: 16,
        conduta: { current: 0, max: 6 },
        deterioracao: { current: 0, max: 6, instavelSuppressed: false },
        anxietyBlock: true, // -2 nos 2 primeiros testes de Conduta até acalmar Célia
        anxietyPenaltyCount: 0,
        hypothesis: {
          state: 'none', // 'none' | 'correct' | 'incomplete' | 'incorrect'
          lastCause: null,
          lastComp: null,
          secondFactorUnlocked: false,
        },
        lastFailedCondutaSpec: null,
        monitoredThisWindow: false,
        criseFinal: { active: false, successes: 0, failures: 0, round: 0, won: false, lost: false },
        resolved: false,
        truthShared: false,
      },
      // Quadro de Pistas
      fullClues: [],
      partialClues: [],
      usedSources: {},
      askedQuestions: {},
      // Relógios Paralelos (Cap. 12.4–12.6)
      clocks: {
        boato: { progress: 0, progressMax: 4, danger: 0, dangerMax: 6, resolved: false },
        limpezaB4: { current: 0, max: 4, stopped: false, occurred: false },
        otavio: { acordo: 0, acordoMax: 4, escalada: 0, escaladaMax: 4, resolved: false, broke: false },
        valdo: { calma: 0, calmaMax: 4, escalada: 0, escaladaMax: 4, resolved: false, broke: false },
      },
      janaCalmed: false,
      janaHelpUsedThisTurn: false,
      allyHelpActive: false,
      allyHelpLabel: null,
      downtimeDone: false,
      endingEnvelopeShown: false,
    };
  }

  function getRepBand(rep) {
    if (rep <= 2) return { id: 'suspeita', label: 'Sob suspeita (ND 15 p/ gastar REP)' };
    if (rep >= 8) return { id: 'referencia', label: 'Referência pública' };
    return { id: 'normal', label: 'Funcionando normalmente' };
  }

  function getAvailableFullClues(shift) {
    return shift.fullClues.filter((c) => !c.used);
  }

  function getActivePartialClues(shift) {
    return shift.partialClues.filter((c) => !c.merged);
  }

  function hasDocumentaryClue(shift) {
    return shift.fullClues.some((c) => c.isDocumentary);
  }

  function isPatientInstavel(shift) {
    const det = shift.caseData.deterioracao;
    return det.current >= Math.ceil(det.max / 2);
  }

  function getEffectiveCondutaND(shift) {
    const base = shift.caseData.nd;
    if (shift.caseData.criseFinal.active) return base; // p. 28: sem +2 na Crise Final
    const det = shift.caseData.deterioracao;
    if (isPatientInstavel(shift) && !det.instavelSuppressed) return base + 2;
    return base;
  }

  function addFullClue(shift, title, text, opts = {}) {
    const id = `P${shift.fullClues.length + 1}`;
    const clue = {
      id,
      title,
      text,
      used: false,
      isDocumentary: !!opts.isDocumentary,
      confirmsAnxiety: !!opts.confirmsAnxiety,
    };
    shift.fullClues.push(clue);
    if (opts.confirmsAnxiety && shift.caseData.hypothesis.state === 'incomplete') {
      shift.caseData.hypothesis.secondFactorUnlocked = true;
    }
    return clue;
  }

  // Cap. 7.3 — 2 Pistas Parciais (½ + ½) fundem automaticamente em +1 Pista Completa!
  function addPartialClue(shift, text, opts = {}) {
    const p = { id: `½${shift.partialClues.length + 1}`, text, merged: false };
    shift.partialClues.push(p);
    const active = getActivePartialClues(shift);
    let mergedClue = null;
    if (active.length >= 2) {
      active[0].merged = true;
      active[1].merged = true;
      mergedClue = addFullClue(
        shift,
        'Síntese de Pistas Parciais',
        `Ligação confirmada: ${active[0].text} + ${active[1].text}`,
        { isDocumentary: !!opts.isDocumentary }
      );
    }
    return { partial: p, mergedClue };
  }

  function awardClues(shift, fullCount, fullMeta, partialText, opts = {}) {
    const createdFull = [];
    let mergedClue = null;
    for (let i = 0; i < fullCount; i++) {
      const label = i === 0 ? fullMeta.title : `${fullMeta.title} (Detalhe Extra)`;
      createdFull.push(addFullClue(shift, label, fullMeta.text, opts));
    }
    if (fullCount === 0 && partialText) {
      const res = addPartialClue(shift, partialText, opts);
      mergedClue = res.mergedClue;
    }
    return { createdFull, mergedClue };
  }

  function spendFullClues(shift, count) {
    const avail = getAvailableFullClues(shift);
    if (avail.length < count) return false;
    for (let i = 0; i < count; i++) avail[i].used = true;
    return true;
  }

  function askDirectQuestion(shift, questionId) {
    const qObj = DIRECT_QUESTIONS.find((q) => q.id === questionId);
    if (!qObj) return { ok: false, msg: 'Pergunta inválida.' };
    if (shift.askedQuestions[questionId]) {
      return { ok: true, already: true, question: qObj.q, answer: qObj.a, msg: 'Pergunta já consultada (sem custo adicional).' };
    }
    if (!spendFullClues(shift, 1)) {
      return { ok: false, msg: 'Você precisa de 1 Pista Completa disponível.' };
    }
    shift.askedQuestions[questionId] = true;
    return { ok: true, question: qObj.q, answer: qObj.a, msg: 'Resposta direta revelada (1 Pista gasta).' };
  }

  function getHypothesisCost(player) {
    return G.RPG && G.RPG.hasTalent(player.rpg, 'diagnostico_diferencial') ? 2 : 3;
  }

  function formulateHypothesis(shift, player, causeId, compId) {
    const c = shift.caseData;
    const cost = getHypothesisCost(player);
    // Se já está Incompleta e o jogador apenas desbloqueia a 2ª parte: custa 1 Pista!
    if (c.hypothesis.state === 'incomplete' && causeId === 'iris9_ambiental' && compId === 'trauma_ansiedade') {
      if (!spendFullClues(shift, 1)) return { ok: false, msg: 'Precisa de 1 Pista Completa para confirmar o segundo fator.' };
      c.hypothesis.state = 'correct';
      c.hypothesis.secondFactorUnlocked = true;
      c.hypothesis.lastComp = compId;
      return { ok: true, state: 'correct', msg: '2ª parte confirmada! Hipótese agora é CORRETA (+1 em Conduta e segmento final liberado).' };
    }

    if (!spendFullClues(shift, cost)) {
      return { ok: false, msg: `Você precisa de ${cost} Pistas Completas disponíveis.` };
    }
    c.hypothesis.lastCause = causeId;
    c.hypothesis.lastComp = compId;

    if (causeId === 'iris9_ambiental' && compId === 'trauma_ansiedade') {
      c.hypothesis.state = 'correct';
      c.hypothesis.secondFactorUnlocked = true;
      return { ok: true, state: 'correct', msg: 'Hipótese CORRETA! Remove Desvantagem e concede +1 em todos os testes de Conduta.' };
    }
    if (causeId === 'iris9_ambiental') {
      c.hypothesis.state = 'incomplete';
      return {
        ok: true,
        state: 'incomplete',
        msg: 'Hipótese INCOMPLETA: a causa principal (Íris-9 ambiental) está certa, mas há um segundo fator emocional/pessoal atrapalhando o cuidado. Último segmento de Conduta bloqueado até confirmar (1 Pista ou Pista do lenço).',
      };
    }

    c.hypothesis.state = 'incorrect';
    const partialRes = addPartialClue(shift, 'Reavaliação clínica: nenhum indício confirma essa hipótese; foque nos setores em comum.');
    return {
      ok: true,
      state: 'incorrect',
      msg: `Hipótese INCORRETA. Os fatos não sustentam "${causeId}". (+1 Pista Parcial de reavaliação${partialRes.mergedClue ? ' → fundida em +1 Completa!' : ''}).`,
    };
  }

  function advanceDeterioracao(shift, amount, player = null, allowOlhar = false) {
    const det = shift.caseData.deterioracao;
    if (shift.caseData.resolved || amount <= 0) return { added: 0, triggeredCrise: false, instavelNow: false };

    if (allowOlhar && player && player.rpg && player.rpg.dom.id === 'olhar_cabeceira' && !player.rpg.dom.usedThisScene) {
      player.rpg.dom.usedThisScene = true;
      return { added: 0, preventedByDom: true, triggeredCrise: false, instavelNow: isPatientInstavel(shift) };
    }

    const wasInstavel = isPatientInstavel(shift);
    det.current = Math.min(det.max, det.current + amount);
    det.instavelSuppressed = false;
    const nowInstavel = isPatientInstavel(shift);
    let triggeredCrise = false;

    if (det.current >= det.max && !shift.caseData.criseFinal.active) {
      shift.caseData.criseFinal.active = true;
      triggeredCrise = true;
    }

    return {
      added: amount,
      current: det.current,
      max: det.max,
      instavelNow: nowInstavel && !wasInstavel,
      triggeredCrise,
    };
  }

  function advanceConduta(shift, amount) {
    const cond = shift.caseData.conduta;
    const hyp = shift.caseData.hypothesis;
    let cap = cond.max;
    if (hyp.state === 'incomplete' && !hyp.secondFactorUnlocked) {
      cap = cond.max - 1; // Último segmento bloqueado!
    }
    const before = cond.current;
    cond.current = Math.min(cap, cond.current + amount);
    const finished = cond.current >= cond.max;
    if (finished) {
      shift.caseData.resolved = true;
      shift.rep = Math.min(10, shift.rep + 1);
    }
    return { gained: cond.current - before, current: cond.current, max: cond.max, blockedAtCap: cond.current === cap && cap < cond.max, finished };
  }

  // Avança 1 Turno Clínico (10 min de ficção) e atualiza Relógios paralelos
  function advanceClinicalTurn(shift, player) {
    const events = [];
    shift.clinicalTurn += 1;
    shift.janaHelpUsedThisTurn = false;

    // 1. Deterioração por tempo (cancelada se alguém monitorou neste intervalo!)
    if (!shift.caseData.resolved && !shift.caseData.criseFinal.active) {
      if (shift.caseData.monitoredThisWindow) {
        shift.caseData.monitoredThisWindow = false;
        events.push('Monitoramento contínuo impediu avanço de Deterioração neste turno.');
      } else {
        const dr = advanceDeterioracao(shift, 1, player, false);
        if (dr.added > 0) events.push(`Passagem de turno: Deterioração ${dr.current}/${dr.max}.`);
        if (dr.instavelNow) events.push('⚠ Dona Célia ficou INSTÁVEL (+2 ND em Conduta)!');
        if (dr.triggeredCrise) events.push('🚨 CRISE FINAL! Deterioração 6/6 — aja em Turnos Rápidos!');
      }
    }

    // 2. Boato público (+1 a cada 2 Turnos Clínicos se Controle < 4)
    const bo = shift.clocks.boato;
    if (!bo.resolved && bo.progress < bo.progressMax && shift.clinicalTurn % 2 === 0) {
      bo.danger = Math.min(bo.dangerMax, bo.danger + 1);
      events.push(`Boato Público avançou (${bo.danger}/${bo.dangerMax}).`);
      if (bo.danger >= bo.dangerMax && !bo.resolved) {
        bo.resolved = true;
        shift.rep = Math.max(0, shift.rep - 2);
        events.push('⚠ Transmissão viralizou! −2 REP no hospital.');
      }
    }

    // 3. Limpeza de B-4 / Encobrimento (4 Turnos Clínicos)
    const limp = shift.clocks.limpezaB4;
    if (!limp.stopped && !limp.occurred) {
      limp.current = Math.min(limp.max, limp.current + 1);
      if (limp.current >= limp.max) {
        limp.occurred = true;
        events.push('⚠ Equipe Vetor lavou B-4! Testemunha Sr. Antônio agora está em ND 15 (filtros seguem com Íris-9).');
      } else {
        events.push(`Marco de Limpeza B-4: ${limp.current}/${limp.max}.`);
      }
    }

    return events;
  }

  function changeRep(shift, delta) {
    shift.rep = Math.max(0, Math.min(10, shift.rep + delta));
    return shift.rep;
  }

  function changeSup(shift, delta) {
    shift.sup = Math.max(0, Math.min(6, shift.sup + delta));
    return shift.sup;
  }

  function spendResource(shift, kind, player, allowDomFree = true) {
    if (allowDomFree && player && player.rpg && player.rpg.dom.id === 'custo_politico' && !player.rpg.dom.usedThisScene) {
      player.rpg.dom.usedThisScene = true;
      return { ok: true, freeByDom: true, msg: 'Dom Custo Político: favor obtido sem gastar recurso!' };
    }
    if (kind === 'rep') {
      if (shift.rep <= 0) return { ok: false, msg: 'Sem Reputação (REP 0).' };
      if (shift.sceneRepSpent >= 2) return { ok: false, msg: 'Limite de 2 REP por cena atingido.' };
      shift.rep -= 1;
      shift.sceneRepSpent += 1;
      return { ok: true, remaining: shift.rep };
    }
    if (kind === 'sup') {
      if (shift.sup <= 0) return { ok: false, msg: 'Sem Suprimentos (SUP 0).' };
      if (shift.sceneSupSpent >= 2) return { ok: false, msg: 'Limite de 2 SUP em testes por cena atingido.' };
      shift.sup -= 1;
      shift.sceneSupSpent += 1;
      return { ok: true, remaining: shift.sup };
    }
    return { ok: false, msg: 'Recurso inválido.' };
  }

  function resolveCriseFinalPatient(shift, roll) {
    const cf = shift.caseData.criseFinal;
    cf.round += 1;
    if (roll.isSuccess) cf.successes += roll.isWide ? 2 : 1;
    else cf.failures += 1;

    if (cf.successes >= 3) {
      cf.active = false;
      cf.won = true;
      shift.caseData.deterioracao.current = Math.ceil(shift.caseData.deterioracao.max / 2);
      shift.caseData.deterioracao.instavelSuppressed = true;
      return { finished: true, won: true, msg: 'Crise Final vencida! Dona Célia estabilizada (Deterioração voltou à metade, sem penalidade até avançar).' };
    }
    if (cf.failures >= 2 || cf.round >= 3) {
      cf.active = false;
      cf.lost = true;
      if (shift.tone === 'esperancoso') {
        shift.rep = Math.max(0, shift.rep - 2);
        shift.caseData.deterioracao.current = shift.caseData.deterioracao.max - 1;
        return { finished: true, won: false, msg: 'Plantão Esperançoso: equipe de apoio salvou Dona Célia, mas o hospital perdeu −2 REP.' };
      }
      shift.rep = Math.max(0, shift.rep - 2);
      shift.caseData.deterioracao.current = shift.caseData.deterioracao.max - 1;
      return { finished: true, won: false, msg: 'Derrota na Crise Final: transferência emergencial imposta, sequela grave e −2 REP!' };
    }
    return { finished: false, msg: `Crise Final: ${cf.successes}/3 sucessos • ${cf.failures}/2 falhas (Turno Rápido ${cf.round}/3).` };
  }

  // Regra Anti-beco (Cap. 7.3)
  function triggerAntiBeco(shift, player) {
    const clue = addFullClue(
      shift,
      'Pista Anti-Beco (Colaborador)',
      'Um auxiliar encontra um registro de acesso ao corredor B-4 contendo poeira azulada fluorescente.',
      { isDocumentary: true }
    );
    const det = advanceDeterioracao(shift, 1, player, false);
    return { clue, det };
  }

  function rollComplication(shift, player) {
    const r = G.RPG ? G.RPG.rollDie(6) : 1;
    const comp = COMPLICATIONS_D6[r - 1];
    shift.complicationsRolled += 1;
    if (r === 1) advanceDeterioracao(shift, 1, player, false);
    else if (r === 2) shift.clocks.otavio.escalada = Math.min(shift.clocks.otavio.escaladaMax, shift.clocks.otavio.escalada + 1);
    else if (r === 3) shift.clocks.boato.danger = Math.min(shift.clocks.boato.dangerMax, shift.clocks.boato.danger + 2);
    else if (r === 4) changeSup(shift, -1);
    else if (r === 5 && !shift.clocks.limpezaB4.stopped) shift.clocks.limpezaB4.current = Math.min(shift.clocks.limpezaB4.max, shift.clocks.limpezaB4.current + 1);
    else if (r === 6 && player) {
      G.RPG.grantPD(player, 1);
      G.RPG.addStress(player, 1, true);
    }
    return comp;
  }

  G.Cases = {
    CLUE_SOURCES,
    CLUE_SOURCE_ORDER,
    DIRECT_QUESTIONS,
    HYPOTHESIS_CAUSES,
    HYPOTHESIS_COMPLICATIONS,
    COMPLICATIONS_D6,
    SECTOR_ENCOUNTERS,
    createShiftState,
    getRepBand,
    getAvailableFullClues,
    getActivePartialClues,
    hasDocumentaryClue,
    isPatientInstavel,
    getEffectiveCondutaND,
    addFullClue,
    addPartialClue,
    awardClues,
    spendFullClues,
    askDirectQuestion,
    getHypothesisCost,
    formulateHypothesis,
    advanceDeterioracao,
    advanceConduta,
    advanceClinicalTurn,
    changeRep,
    changeSup,
    spendResource,
    resolveCriseFinalPatient,
    triggerAntiBeco,
    rollComplication,
  };
})(window);
