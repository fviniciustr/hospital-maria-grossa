/* ==========================================================================
   Entidades, NPCs, Partículas e Tarefas do Plantão — Hospital Maria Grossa
   Integrado às regras de SINAL VITAL (Edição 1.0)
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  const ITEMS_META = {
    case_sheet: { id: 'case_sheet', name: 'Folha de Caso & Prancheta [P]', desc: 'Relógios, Pistas, Hipóteses e Diretório dos 42 leitos.' },
    clipboard: { id: 'clipboard', name: 'Prancheta de Plantão [P]', desc: 'Diretório das alas e acesso rápido à Folha de Caso.' },
    flashlight: { id: 'flashlight', name: 'Lanterna Tática [F]', desc: 'Ilumina a ronda externa na pracinha e estacionamento.' },
    stethoscope: { id: 'stethoscope', name: 'Estetoscópio Clínico', desc: '+1 em Medicina/Enfermagem em exames físicos.' },
    kit_exame: { id: 'kit_exame', name: 'Kit de Exame Físico', desc: '+1 em Medicina ou Enfermagem em exames e avaliações.' },
    kit_emergencia: { id: 'kit_emergencia', name: 'Kit de Emergência Portátil', desc: '1x/cena (recarrega c/ 1 SUP): Vantagem em estabilização (Med/Enf/PS).' },
    epi_completo: { id: 'epi_completo', name: 'EPI Completo', desc: 'Vantagem em Resistência/Vigor contra contaminantes (Íris-9).' },
    tablet_hosp: { id: 'tablet_hosp', name: 'Tablet Hospitalar', desc: '+2 em Investigação ou Administração (prontuários e escalas).' },
    radio_prof: { id: 'radio_prof', name: 'Rádio Profissional', desc: 'Permite receber Ajudar (Vantagem) de aliados à distância.' },
    chaves_servico: { id: 'chaves_servico', name: 'Chaves de Serviço', desc: '+2 em Técnica Manual ou Investigação (painéis e dutos).' },
    kit_evacuacao: { id: 'kit_evacuacao', name: 'Kit de Evacuação', desc: 'Lanterna [F] + +2 em Atletismo ou Liderança (evacuação/escuro).' },
    kit_conforto: { id: 'kit_conforto', name: 'Kit Pessoal de Conforto', desc: '1x/plantão: reduz +1 ponto extra de Estresse em Pausa Breve.' },
    coffee: { id: 'coffee', name: 'Café Quente (Pausa Breve)', desc: 'Fôlego 100% e reduz 1d4 de Estresse (1x por intervalo).', consumable: true },
    medkit: { id: 'medkit', name: 'Kit Primeiros Socorros', desc: 'Primeiros cuidados: recupera 1d6 + mod CON PV (mín. 1).', consumable: true },
  };

  class ParticleSystem {
    constructor() {
      this.items = [];
    }

    spawn(x, y, opts = {}) {
      this.items.push({
        x,
        y,
        z: opts.z ?? 0.5,
        vx: opts.vx ?? (Math.random() - 0.5) * 0.25,
        vy: opts.vy ?? (Math.random() - 0.5) * 0.25,
        vz: opts.vz ?? 0.35 + Math.random() * 0.3,
        life: opts.life ?? 1.2,
        maxLife: opts.life ?? 1.2,
        color: opts.color ?? '#fde047',
        size: opts.size ?? 2,
      });
    }

    update(dt) {
      if (Math.random() < 0.28) {
        this.spawn(25.5 + (Math.random() - 0.5) * 0.4, 34.5 + (Math.random() - 0.5) * 0.4, {
          z: 0.7,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4,
          vz: 0.65,
          life: 0.45,
          color: '#bae6fd',
          size: 1,
        });
      }

      if (Math.random() < 0.16) {
        this.spawn(21.5 + Math.random() * 15, 31.0 + Math.random() * 5.5, {
          z: 0.4 + Math.random() * 0.9,
          vx: (Math.random() - 0.5) * 0.2,
          vy: (Math.random() - 0.5) * 0.2,
          vz: 0.12,
          life: 1.6,
          color: '#fef08a',
          size: 1,
        });
      }

      for (let i = this.items.length - 1; i >= 0; i--) {
        const p = this.items[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.items.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
      }
    }
  }

  function createInitialQuests() {
    return [
      { id: 'caso_celia', text: 'Investigar e estabilizar Dona Célia (Íris-9)', done: false },
      { id: 'recepcao_triagem', text: 'Conter Boato na Recepção e apoiar Jana (Triagem)', done: false },
      { id: 'apoio_diag', text: 'Cruzar Farmácia, Lab, Imagem e Refeitório', done: false },
      { id: 'pracinha', text: 'Inspecionar Pracinha e Baia de Ambulâncias', done: false },
      { id: 'enfermaria_cir', text: 'Ronda: Enfermarias (27), Cirurgia (3) e Parto', done: false },
      { id: 'urgencia', text: 'Checar Ala de Urgência e Estabilização (12)', done: false },
    ];
  }

  function createPlayer(buildInput = 'helena') {
    const rpg = G.RPG ? G.RPG.createPlayerRPG(buildInput) : null;
    const spriteId = rpg ? rpg.spriteId : 'nurse';
    const preset = G.sprites.CHAR_PRESETS[spriteId] || G.sprites.CHAR_PRESETS.nurse;

    const slots = [
      { itemId: 'case_sheet', count: 1 },
      null, null, null, null, null, null, null,
    ];
    let idx = 1;
    if (rpg && Array.isArray(rpg.equipments)) {
      for (const eqId of rpg.equipments.slice(0, 3)) {
        if (idx < 8) slots[idx++] = { itemId: eqId, count: 1 };
      }
    }
    if (idx < 8) slots[idx++] = { itemId: 'coffee', count: 1 };
    if (idx < 8) slots[idx++] = { itemId: 'medkit', count: 1 };
    if (idx < 8 && !(rpg && rpg.equipments && rpg.equipments.includes('kit_evacuacao'))) {
      slots[idx++] = { itemId: 'flashlight', count: 1 };
    }

    const player = {
      presetId: spriteId,
      name: rpg ? rpg.name : preset.name,
      role: rpg ? rpg.roleLabel : preset.role,
      x: 28.5,
      y: 28.2,
      dir: 'nw',
      frame: 0,
      animTimer: 0,
      isMoving: false,
      speed: 4.1,
      sprintMult: 1.6,
      hp: 17,
      maxHp: 17,
      health: 5,
      maxHealth: 5,
      stamina: 100,
      maxStamina: 100,
      flashlightOn: false,
      selectedSlot: 0,
      slots,
      path: [],
      pendingInteract: null,
      rpg,
    };

    if (G.RPG) {
      G.RPG.syncPlayerStats(player, true);
    }
    return player;
  }

  function createNPCs() {
    return [
      {
        id: 'npc_sofia',
        presetId: 'npc_reception',
        name: 'Sofia (Recepção & Arquivo)',
        x: 26.5,
        y: 25.2,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        waypoints: null,
        interactId: 'talk_sofia',
      },
      {
        id: 'npc_otavio',
        presetId: 'npc_director',
        name: 'Otávio Reis (Diretor)',
        x: 32.5,
        y: 24.8,
        dir: 'sw',
        frame: 0,
        animTimer: 0,
        waypoints: null,
        interactId: 'talk_otavio',
      },
      {
        id: 'npc_valdo',
        presetId: 'npc_patient',
        name: 'Sr. Valdo (Familiar)',
        x: 25.2,
        y: 28.2,
        dir: 'ne',
        frame: 0,
        animTimer: 0,
        waypoints: null,
        interactId: 'talk_valdo',
      },
      {
        id: 'npc_triagem',
        presetId: 'nurse',
        name: 'Enf. Jana Lopes (Triagem)',
        x: 26.5,
        y: 18.2,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        waypoints: null,
        interactId: 'inspect_triage',
      },
      {
        id: 'npc_celia',
        presetId: 'npc_celia',
        name: 'Dona Célia Nunes (Isol. 01)',
        x: 5.3,
        y: 11.5,
        dir: 'sw',
        frame: 0,
        animTimer: 0,
        waypoints: null,
        interactId: 'case_celia',
      },
      {
        id: 'npc_helena',
        presetId: 'npc_doctor_f',
        name: 'Dona Marta Nogueira (Enfermaria)',
        x: 8.5,
        y: 7.8,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        pauseTimer: 2.0,
        wpIndex: 0,
        waypoints: [
          { x: 8.5, y: 7.8 },
          { x: 26.5, y: 7.8 },
        ],
        interactId: 'talk_helena',
      },
      {
        id: 'npc_eduardo',
        presetId: 'tech',
        name: 'Téc. Eduardo (Apoio)',
        x: 8.5,
        y: 22.8,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        pauseTimer: 2.5,
        wpIndex: 0,
        waypoints: [
          { x: 8.5, y: 22.8 },
          { x: 36.5, y: 22.8 },
        ],
        interactId: 'talk_tech',
      },
      {
        id: 'npc_urgencia',
        presetId: 'doctor',
        name: 'Dr. Marcos (Urgência)',
        x: 37.5,
        y: 27.5,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        pauseTimer: 2.2,
        wpIndex: 0,
        waypoints: [
          { x: 37.5, y: 27.5 },
          { x: 44.5, y: 27.5 },
        ],
        interactId: 'talk_urgencia',
      },
      {
        id: 'npc_farmacia',
        presetId: 'nurse',
        name: 'Farm. Lucas (Farmácia)',
        x: 5.5,
        y: 19.5,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        pauseTimer: 2.6,
        wpIndex: 0,
        waypoints: [
          { x: 4.5, y: 19.5 },
          { x: 7.5, y: 19.5 },
        ],
        interactId: 'inspect_pharmacy',
      },
      {
        id: 'npc_lab',
        presetId: 'lab_spec',
        name: 'Bioméd. Ana (Laboratório)',
        x: 34.5,
        y: 19.5,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        pauseTimer: 2.4,
        wpIndex: 0,
        waypoints: [
          { x: 34.5, y: 19.5 },
          { x: 36.5, y: 19.5 },
        ],
        interactId: 'inspect_lab',
      },
      {
        id: 'npc_cirurgia',
        presetId: 'doctor',
        name: 'Dr. Renato (Cirurgião)',
        x: 36.5,
        y: 7.8,
        dir: 'se',
        frame: 0,
        animTimer: 0,
        pauseTimer: 2.0,
        wpIndex: 0,
        waypoints: [
          { x: 35.5, y: 7.8 },
          { x: 52.5, y: 7.8 },
        ],
        interactId: 'inspect_surgery',
      },
    ];
  }

  function vecToIsoDir(dx, dy) {
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx >= 0 ? 'se' : 'nw';
    }
    return dy >= 0 ? 'sw' : 'ne';
  }

  function updateNPCs(npcs, dt, map, dialogueActive) {
    if (dialogueActive) return;
    for (const npc of npcs) {
      if (!npc.waypoints || npc.waypoints.length === 0) {
        npc.frame = 0;
        continue;
      }
      if (npc.pauseTimer > 0) {
        npc.pauseTimer -= dt;
        npc.frame = 0;
        continue;
      }
      const target = npc.waypoints[npc.wpIndex];
      const dx = target.x - npc.x;
      const dy = target.y - npc.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 0.08) {
        npc.x = target.x;
        npc.y = target.y;
        npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
        npc.pauseTimer = 2.4 + Math.random() * 1.8;
        npc.frame = 0;
      } else {
        const step = Math.min(dist, 1.55 * dt);
        const nx = npc.x + (dx / dist) * step;
        const ny = npc.y + (dy / dist) * step;
        if (map.canStandAt(nx, ny, 0.2)) {
          npc.x = nx;
          npc.y = ny;
          npc.dir = vecToIsoDir(dx, dy);
          npc.animTimer += dt;
          npc.frame = Math.floor(npc.animTimer * 5) % 2 === 0 ? 1 : 2;
        } else {
          npc.wpIndex = (npc.wpIndex + 1) % npc.waypoints.length;
          npc.pauseTimer = 1.0;
          npc.frame = 0;
        }
      }
    }
  }

  G.ITEMS_META = ITEMS_META;
  G.ParticleSystem = ParticleSystem;
  G.createInitialQuests = createInitialQuests;
  G.createPlayer = createPlayer;
  G.createNPCs = createNPCs;
  G.vecToIsoDir = vecToIsoDir;
  G.updateNPCs = updateNPCs;
})(window);
