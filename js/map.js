/* ==========================================================================
   Mapa Isométrico do Quarteirão — Hospital Maria Grossa (60 x 40)
   Quarteirão retangular (mais largo que comprido), entrada central com
   pracinha e estacionamento, Recepção -> Triagem -> Setor de Imagem (frente)
   e Laboratório (atrás), Farmácia <-> Refeitório + Cozinha, e as 4 Alas:
   1) Urgência (12 leitos), 2) Enfermaria (27 leitos), 3) Cirúrgica (3 salas),
   4) Obstétrica (1 sala de parto + pré-parto 3 leitos).
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  const MAP_W = 60;
  const MAP_H = 40;

  const ROOMS = [
    // --- Ala de Enfermaria (27 leitos) ---
    { id: 'enf_pediatrica', name: 'Enfermaria Pediátrica (5 leitos)', wing: 'Ala de Enfermaria', x0: 2, y0: 2, x1: 11, y1: 6, floor: 'pediatric', outdoor: false },
    { id: 'enf_masculina', name: 'Enfermaria Masculina (5 leitos)', wing: 'Ala de Enfermaria', x0: 12, y0: 2, x1: 21, y1: 6, floor: 'ward', outdoor: false },
    { id: 'enf_feminina', name: 'Enfermaria Feminina (5 leitos)', wing: 'Ala de Enfermaria', x0: 22, y0: 2, x1: 31, y1: 6, floor: 'ward', outdoor: false },
    { id: 'isolamento_1', name: 'Enfermaria de Isolamento 01 (1 leito)', wing: 'Ala de Enfermaria', x0: 2, y0: 9, x1: 5, y1: 13, floor: 'isolation', outdoor: false },
    { id: 'isolamento_2', name: 'Enfermaria de Isolamento 02 (1 leito)', wing: 'Ala de Enfermaria', x0: 6, y0: 9, x1: 9, y1: 13, floor: 'isolation', outdoor: false },
    { id: 'enf_cirurgica', name: 'Enfermaria Cirúrgica (5 leitos)', wing: 'Ala de Enfermaria', x0: 10, y0: 9, x1: 20, y1: 13, floor: 'ward', outdoor: false },
    { id: 'enf_obstetrica', name: 'Enfermaria Obstétrica (5 leitos)', wing: 'Ala de Enfermaria', x0: 21, y0: 9, x1: 31, y1: 13, floor: 'ward', outdoor: false },

    // --- Ala Cirúrgica (3 salas) & Ala Obstétrica ---
    { id: 'cirurgia_1', name: 'Sala Cirúrgica 01', wing: 'Ala Cirúrgica', x0: 32, y0: 2, x1: 39, y1: 6, floor: 'sterile', outdoor: false },
    { id: 'cirurgia_2', name: 'Sala Cirúrgica 02', wing: 'Ala Cirúrgica', x0: 40, y0: 2, x1: 47, y1: 6, floor: 'sterile', outdoor: false },
    { id: 'cirurgia_3', name: 'Sala Cirúrgica 03', wing: 'Ala Cirúrgica', x0: 48, y0: 2, x1: 57, y1: 6, floor: 'sterile', outdoor: false },
    { id: 'sala_parto', name: 'Sala de Parto', wing: 'Ala Obstétrica', x0: 32, y0: 9, x1: 40, y1: 13, floor: 'sterile', outdoor: false },
    { id: 'pre_parto', name: 'Enfermaria Pré-Parto (3 leitos)', wing: 'Ala Obstétrica', x0: 41, y0: 9, x1: 49, y1: 13, floor: 'ward', outdoor: false },
    { id: 'apoio_cme', name: 'Central de Material Estéril', wing: 'Apoio Cirúrgico', x0: 50, y0: 9, x1: 57, y1: 13, floor: 'sterile', outdoor: false },

    // --- Corredores Horizontais & Verticais ---
    { id: 'corredor_norte', name: 'Corredor das Enfermarias & Cirurgia', wing: 'Circulação Norte', x0: 2, y0: 7, x1: 57, y1: 8, floor: 'clean', outdoor: false },
    { id: 'corredor_central', name: 'Corredor Central', wing: 'Circulação Central', x0: 2, y0: 14, x1: 57, y1: 15, floor: 'clean', outdoor: false },
    { id: 'corredor_v_img', name: 'Galeria Imagem ↔ Triagem', wing: 'Circulação Interna', x0: 23, y0: 16, x1: 24, y1: 21, floor: 'clean', outdoor: false },
    { id: 'corredor_v_urg', name: 'Acesso Urgência & Estabilização', wing: 'Circulação Leste', x0: 39, y0: 16, x1: 40, y1: 21, floor: 'clean', outdoor: false },
    { id: 'corredor_sul', name: 'Corredor Principal Sul', wing: 'Circulação Sul', x0: 2, y0: 22, x1: 57, y1: 23, floor: 'clean', outdoor: false },

    // --- Faixa Média: Farmácia, Imagem, Triagem, Laboratório, Estabilização & Urgência Masc ---
    { id: 'farmacia', name: 'Setor de Farmácia', wing: 'Medicamentos & Materiais', x0: 2, y0: 16, x1: 10, y1: 21, floor: 'clean', outdoor: false },
    { id: 'tomografia', name: 'Sala de Tomografia', wing: 'Setor de Imagem', x0: 11, y0: 16, x1: 14, y1: 21, floor: 'ward', outdoor: false },
    { id: 'radiografia', name: 'Sala de Radiografia', wing: 'Setor de Imagem', x0: 15, y0: 16, x1: 18, y1: 21, floor: 'ward', outdoor: false },
    { id: 'ultrassom', name: 'Sala de Ultrassonografia', wing: 'Setor de Imagem', x0: 19, y0: 16, x1: 22, y1: 21, floor: 'ward', outdoor: false },
    { id: 'triagem', name: 'Setor de Triagem', wing: 'Aferição de Sinais Vitais', x0: 25, y0: 16, x1: 31, y1: 21, floor: 'triage', outdoor: false },
    { id: 'laboratorio', name: 'Setor Laboratorial', wing: 'Análises Clínicas', x0: 32, y0: 16, x1: 38, y1: 21, floor: 'lab', outdoor: false },
    { id: 'estabilizacao', name: 'Sala de Estabilização (2 leitos)', wing: 'Ala de Urgência', x0: 41, y0: 16, x1: 46, y1: 21, floor: 'sterile', outdoor: false },
    { id: 'urg_masculina', name: 'Urgência — Enf. Masculina (5 leitos)', wing: 'Ala de Urgência', x0: 47, y0: 16, x1: 57, y1: 21, floor: 'urgency', outdoor: false },

    // --- Faixa Frontal: Refeitório, Cozinha, Recepção, Pronto Atendimento & Urgência Fem ---
    { id: 'refeitorio', name: 'Refeitório do Hospital', wing: 'Alimentação', x0: 2, y0: 24, x1: 12, y1: 29, floor: 'dining', outdoor: false },
    { id: 'cozinha', name: 'Cozinha do Hospital', wing: 'Serviço de Nutrição', x0: 13, y0: 24, x1: 23, y1: 29, floor: 'kitchen', outdoor: false },
    { id: 'recepcao', name: 'Setor de Recepção (Entrada Central)', wing: 'Saguão Principal', x0: 24, y0: 24, x1: 34, y1: 29, floor: 'check', outdoor: false },
    { id: 'pronto_atend', name: 'Pronto Atendimento & Acesso Ambulância', wing: 'Ala de Urgência', x0: 35, y0: 24, x1: 45, y1: 29, floor: 'urgency', outdoor: false },
    { id: 'urg_feminina', name: 'Urgência — Enf. Feminina (5 leitos)', wing: 'Ala de Urgência', x0: 46, y0: 24, x1: 57, y1: 29, floor: 'urgency', outdoor: false },

    // --- Área Externa Frontal: Estacionamento & Pracinha ---
    { id: 'parking_west', name: 'Estacionamento de Visitantes', wing: 'Área Externa Frontal', x0: 2, y0: 30, x1: 20, y1: 37, floor: 'asphalt', outdoor: true },
    { id: 'plaza', name: 'Pracinha do Hospital', wing: 'Entrada Principal', x0: 21, y0: 30, x1: 37, y1: 37, floor: 'grass', outdoor: true },
    { id: 'parking_east', name: 'Estacionamento & Ambulâncias', wing: 'Área Externa Urgência', x0: 38, y0: 30, x1: 57, y1: 37, floor: 'asphalt', outdoor: true },
    { id: 'sidewalk', name: 'Calçada do Quarteirão', wing: 'Perímetro Externo', x0: 1, y0: 1, x1: 58, y1: 38, floor: 'sidewalk', outdoor: true },
  ];

  class HospitalMap {
    constructor() {
      this.width = MAP_W;
      this.height = MAP_H;
      this.tiles = [];
      this.wallsNW = new Map();
      this.wallsNE = new Map();
      this.doors = [];
      this.doorMap = new Map();
      this.props = [];
      this.solidTiles = new Set();
      this.lights = [];

      this.build();
    }

    key(x, y) {
      return `${x},${y}`;
    }

    getRoomAt(x, y) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      for (const r of ROOMS) {
        if (ix >= r.x0 && ix <= r.x1 && iy >= r.y0 && iy <= r.y1) {
          return r;
        }
      }
      return null;
    }

    inBounds(ix, iy) {
      return ix >= 1 && ix <= 58 && iy >= 1 && iy <= 38;
    }

    build() {
      // 1. Pisos do quarteirão (58 x 38)
      for (let y = 0; y < MAP_H; y++) {
        this.tiles[y] = [];
        for (let x = 0; x < MAP_W; x++) {
          const room = this.getRoomAt(x, y);
          if (!room) {
            this.tiles[y][x] = null;
            continue;
          }
          let floorType = room.floor;

          if ((room.id === 'parking_west' || room.id === 'parking_east') && y === 30) {
            floorType = 'sidewalk';
          }
          if (room.id === 'parking_west' && (y === 33 || y === 35) && (x === 5 || x === 10 || x === 15)) {
            floorType = 'parking_line';
          }
          if (room.id === 'parking_east' && y === 33 && (x === 40 || x === 45 || x === 51)) {
            floorType = 'parking_line';
          }
          if (room.id === 'plaza') {
            if (y === 30 || (x >= 28 && x <= 29)) {
              floorType = 'plaza_stone';
            } else if ((x + y) % 3 === 0) {
              floorType = 'grass_flower';
            }
          }

          this.tiles[y][x] = { type: floorType, roomId: room.id };
        }
      }

      // Tapete Entrada Principal & Baia de Ambulância
      this.tiles[29][28].type = 'threshold';
      this.tiles[29][29].type = 'threshold';
      this.tiles[30][40].type = 'hazard';

      // 2. Paredes Externas do Prédio (x: 2..57, y: 2..29)
      for (let y = 2; y <= 29; y++) {
        this.wallsNW.set(this.key(2, y), { style: y % 5 === 4 ? 'clean_window' : 'clean' });
        this.wallsNW.set(this.key(58, y), { style: y % 5 === 4 ? 'clean_window' : 'clean' });
      }
      for (let x = 2; x <= 57; x++) {
        let style = 'clean';
        if (x % 6 === 4) style = 'clean_window';
        else if (x === 35 || x === 43 || x === 52) style = 'clean_cross';
        this.wallsNE.set(this.key(x, 2), { style });
      }

      // Fachada Frontal (y = 30, x = 2..57) — Entrada Principal exatamente no centro (x = 28..29)!
      for (let x = 2; x <= 57; x++) {
        if (x === 28 || x === 29) {
          this.addDoor('ne', x, 30, 'open', 'Entrada Principal — Hospital Maria Grossa');
        } else if (x === 40) {
          this.addDoor('ne', x, 30, 'closed', 'Acesso Ambulância (Pronto Atendimento)');
        } else {
          let style = 'clean';
          if (x === 27 || x === 30) style = 'clean_cross';
          else if (x === 6 || x === 16 || x === 37 || x === 50) style = 'clean_window';
          else if (x === 41) style = 'clean_exit';
          this.wallsNE.set(this.key(x, 30), { style });
        }
      }

      // --- Paredes Fileira A (y = 2..6) ---
      for (let y = 2; y <= 6; y++) {
        this.wallsNW.set(this.key(12, y), { style: 'clean' });
        this.wallsNW.set(this.key(22, y), { style: 'clean' });
        this.wallsNW.set(this.key(32, y), { style: y === 4 ? 'clean_cross' : 'clean' });
        this.wallsNW.set(this.key(40, y), { style: 'clean' });
        this.wallsNW.set(this.key(48, y), { style: 'clean' });
      }
      // Parede sul da Fileira A (y = 7) com portas para Corredor Norte
      for (let x = 2; x <= 57; x++) {
        if (x === 6) this.addDoor('ne', x, 7, 'closed', 'Enfermaria Pediátrica');
        else if (x === 16) this.addDoor('ne', x, 7, 'closed', 'Enfermaria Masculina');
        else if (x === 26) this.addDoor('ne', x, 7, 'closed', 'Enfermaria Feminina');
        else if (x === 36) this.addDoor('ne', x, 7, 'closed', 'Sala Cirúrgica 01');
        else if (x === 44) this.addDoor('ne', x, 7, 'closed', 'Sala Cirúrgica 02');
        else if (x === 52) this.addDoor('ne', x, 7, 'closed', 'Sala Cirúrgica 03');
        else this.wallsNE.set(this.key(x, 7), { style: x === 35 || x === 43 || x === 51 ? 'clean_cross' : 'clean' });
      }

      // --- Paredes Fileira B (y = 9..13) ---
      for (let y = 9; y <= 13; y++) {
        this.wallsNW.set(this.key(6, y), { style: 'clean' });
        this.wallsNW.set(this.key(10, y), { style: 'clean' });
        this.wallsNW.set(this.key(21, y), { style: 'clean' });
        this.wallsNW.set(this.key(32, y), { style: 'clean' });
        if (y === 11) this.addDoor('nw', 41, y, 'closed', 'Passagem Pré-Parto ↔ Sala de Parto');
        else this.wallsNW.set(this.key(41, y), { style: 'clean' });
        this.wallsNW.set(this.key(50, y), { style: 'clean' });
      }
      // Parede norte da Fileira B (y = 9)
      for (let x = 2; x <= 57; x++) {
        if (x === 4) this.addDoor('ne', x, 9, 'closed', 'Isolamento 01');
        else if (x === 8) this.addDoor('ne', x, 9, 'closed', 'Isolamento 02');
        else if (x === 20) this.addDoor('ne', x, 9, 'closed', 'Enfermaria Cirúrgica');
        else if (x === 31) this.addDoor('ne', x, 9, 'closed', 'Enfermaria Obstétrica');
        else if (x === 39) this.addDoor('ne', x, 9, 'closed', 'Sala de Parto');
        else if (x === 48) this.addDoor('ne', x, 9, 'closed', 'Enfermaria Pré-Parto');
        else if (x === 53) this.addDoor('ne', x, 9, 'closed', 'Central de Material Estéril');
        else this.wallsNE.set(this.key(x, 9), { style: 'clean' });
      }
      // Parede sul da Fileira B (y = 14) dando ao Corredor Central
      for (let x = 2; x <= 57; x++) {
        if (x === 4) this.addDoor('ne', x, 14, 'closed', 'Isolamento 01');
        else if (x === 8) this.addDoor('ne', x, 14, 'closed', 'Isolamento 02');
        else if (x === 14) this.addDoor('ne', x, 14, 'closed', 'Enfermaria Cirúrgica');
        else if (x === 25) this.addDoor('ne', x, 14, 'closed', 'Enfermaria Obstétrica');
        else if (x === 36) this.addDoor('ne', x, 14, 'closed', 'Sala de Parto');
        else if (x === 45) this.addDoor('ne', x, 14, 'closed', 'Enfermaria Pré-Parto');
        else if (x === 53) this.addDoor('ne', x, 14, 'closed', 'Central de Material Estéril');
        else this.wallsNE.set(this.key(x, 14), { style: x === 35 ? 'clean_cross' : 'clean' });
      }

      // --- Paredes Faixa Média (y = 16..21) ---
      for (let y = 16; y <= 21; y++) {
        this.wallsNW.set(this.key(11, y), { style: 'clean' });
        if (y === 19) this.addDoor('nw', 15, y, 'open', 'Acesso Tomografia ↔ Radiografia');
        else this.wallsNW.set(this.key(15, y), { style: 'clean' });

        if (y === 19) this.addDoor('nw', 19, y, 'open', 'Acesso Radiografia ↔ Ultrassonografia');
        else this.wallsNW.set(this.key(19, y), { style: 'clean' });

        // Frente da Triagem (x = 23..24 é corredor vertical entre Imagem e Triagem!)
        if (y === 19) this.addDoor('nw', 23, y, 'open', 'Acesso ao Setor de Imagem');
        else this.wallsNW.set(this.key(23, y), { style: 'clean' });

        if (y === 19) this.addDoor('nw', 25, y, 'open', 'Porta da Triagem (Frente para Imagem)');
        else this.wallsNW.set(this.key(25, y), { style: 'clean' });

        // Parede traseira separando Triagem (25..31) e Laboratório (32..38)
        this.wallsNW.set(this.key(32, y), { style: 'clean' });

        // Corredor Leste (x = 39..40)
        this.wallsNW.set(this.key(39, y), { style: 'clean' });
        if (y === 19) this.addDoor('nw', 41, y, 'closed', 'Acesso Sala de Estabilização');
        else this.wallsNW.set(this.key(41, y), { style: 'clean' });

        this.wallsNW.set(this.key(47, y), { style: 'clean' });
      }
      // Parede norte da Faixa Média (y = 16) — deixa corredores verticais x=23..24 e x=39..40 abertos!
      for (let x = 2; x <= 57; x++) {
        if (x === 23 || x === 24 || x === 39 || x === 40) continue;
        if (x === 28) this.addDoor('ne', x, 16, 'closed', 'Setor de Triagem');
        else if (x === 35) this.addDoor('ne', x, 16, 'closed', 'Setor Laboratorial');
        else if (x === 46) this.addDoor('ne', x, 16, 'closed', 'Sala de Estabilização');
        else if (x === 47) this.addDoor('ne', x, 16, 'closed', 'Urgência — Enf. Masculina');
        else this.wallsNE.set(this.key(x, 16), { style: x === 12 || x === 17 ? 'clean_xray' : 'clean' });
      }
      // Parede sul da Faixa Média (y = 22)
      for (let x = 2; x <= 57; x++) {
        if (x === 23 || x === 24 || x === 39 || x === 40) continue;
        if (x === 6) this.addDoor('ne', x, 22, 'closed', 'Setor de Farmácia');
        else if (x === 13) this.addDoor('ne', x, 22, 'closed', 'Sala de Tomografia');
        else if (x === 17) this.addDoor('ne', x, 22, 'closed', 'Sala de Radiografia');
        else if (x === 21) this.addDoor('ne', x, 22, 'closed', 'Sala de Ultrassonografia');
        else if (x === 28) this.addDoor('ne', x, 22, 'open', 'Entrada da Triagem');
        else if (x === 35) this.addDoor('ne', x, 22, 'closed', 'Setor Laboratorial');
        else if (x === 43) this.addDoor('ne', x, 22, 'closed', 'Sala de Estabilização');
        else if (x === 51) this.addDoor('ne', x, 22, 'closed', 'Urgência — Enf. Masculina');
        else this.wallsNE.set(this.key(x, 22), { style: x === 5 ? 'clean_cross' : 'clean' });
      }

      // --- Paredes Faixa Frontal (y = 24..29) ---
      for (let y = 24; y <= 29; y++) {
        if (y === 26) this.addDoor('nw', 13, y, 'open', 'Acesso Cozinha ↔ Refeitório');
        else this.wallsNW.set(this.key(13, y), { style: 'clean' });

        this.wallsNW.set(this.key(24, y), { style: 'clean' });

        if (y === 26) this.addDoor('nw', 35, y, 'open', 'Acesso Recepção ↔ Pronto Atendimento');
        else this.wallsNW.set(this.key(35, y), { style: 'clean' });

        if (y === 27) this.addDoor('nw', 46, y, 'closed', 'Urgência — Enf. Feminina');
        else this.wallsNW.set(this.key(46, y), { style: 'clean' });
      }
      // Parede norte da Faixa Frontal (y = 24)
      for (let x = 2; x <= 57; x++) {
        if (x === 6) this.addDoor('ne', x, 24, 'closed', 'Refeitório do Hospital');
        else if (x === 18) this.addDoor('ne', x, 24, 'closed', 'Cozinha do Hospital');
        else if (x === 28 || x === 29) this.addDoor('ne', x, 24, 'open', 'Passagem Recepção ↔ Triagem');
        else if (x === 38) this.addDoor('ne', x, 24, 'open', 'Acesso Pronto Atendimento');
        else if (x === 47) this.addDoor('ne', x, 24, 'closed', 'Urgência — Enf. Feminina');
        else this.wallsNE.set(this.key(x, 24), { style: x === 27 || x === 30 ? 'clean_exit' : 'clean' });
      }

      // =========================================================================
      // 3. MOBILIÁRIO COMPLETO COM CONTAGEM EXATA DE LEITOS E SALAS
      // =========================================================================

      // --- 2) ALA DE ENFERMARIA (27 leitos!) ---
      // 2a. Enfermaria Pediátrica (5 leitos)
      for (const bx of [2, 4, 6, 8, 10]) {
        this.addProp({ kind: 'bed_v_pediatric', x: bx, y: 2, w: 1, h: 2, solid: true, label: 'Leito Pediátrico', interactId: 'inspect_ward' });
      }
      this.addProp({ kind: 'iv_blue', x: 3, y: 2, solid: true });
      this.addProp({ kind: 'iv_blue', x: 7, y: 2, solid: true });
      this.addProp({ kind: 'desk_papers', x: 3, y: 5, solid: true, label: 'Posto Pediatria', interactId: 'inspect_ward' });
      this.addProp({ kind: 'cabinet_med', x: 9, y: 5, solid: true });

      // 2b. Enfermaria Masculina (5 leitos)
      for (const bx of [12, 14, 16, 18, 20]) {
        this.addProp({ kind: bx === 16 ? 'bed_v_occupied' : 'bed_v_blue', x: bx, y: 2, w: 1, h: 2, solid: true, label: 'Leito Enf. Masculina', interactId: 'inspect_ward' });
      }
      this.addProp({ kind: 'iv_blue', x: 13, y: 2, solid: true });
      this.addProp({ kind: 'monitor_cart', x: 19, y: 2, solid: true });
      this.addProp({ kind: 'desk_papers', x: 13, y: 5, solid: true });

      // 2c. Enfermaria Feminina (5 leitos)
      for (const bx of [22, 24, 26, 28, 30]) {
        this.addProp({ kind: 'bed_v_white', x: bx, y: 2, w: 1, h: 2, solid: true, label: 'Leito Enf. Feminina', interactId: 'inspect_ward' });
      }
      this.addProp({ kind: 'iv_blue', x: 23, y: 2, solid: true });
      this.addProp({ kind: 'iv_blue', x: 27, y: 2, solid: true });
      this.addProp({ kind: 'wheelchair', x: 23, y: 5, solid: true });

      // 2d. Isolamento 01 (1 leito) e Isolamento 02 (1 leito)
      this.addProp({ kind: 'bed_v_isolation', x: 3, y: 9, w: 1, h: 2, solid: true, label: 'Leito Isolamento 01', interactId: 'inspect_ward' });
      this.addProp({ kind: 'iv_red', x: 2, y: 9, solid: true });
      this.addProp({ kind: 'sink', x: 2, y: 12, solid: true, label: 'Pia de Isolamento', interactId: 'wash_hands' });

      this.addProp({ kind: 'bed_v_isolation', x: 7, y: 9, w: 1, h: 2, solid: true, label: 'Leito Isolamento 02', interactId: 'inspect_ward' });
      this.addProp({ kind: 'iv_red', x: 6, y: 9, solid: true });
      this.addProp({ kind: 'sink', x: 6, y: 12, solid: true, label: 'Pia de Isolamento', interactId: 'wash_hands' });

      // 2e. Enfermaria Cirúrgica (5 leitos)
      for (const bx of [11, 13, 15, 17, 19]) {
        this.addProp({ kind: 'bed_v_blue', x: bx, y: 9, w: 1, h: 2, solid: true, label: 'Leito Enf. Cirúrgica', interactId: 'inspect_ward' });
      }
      this.addProp({ kind: 'iv_red', x: 12, y: 9, solid: true });
      this.addProp({ kind: 'iv_red', x: 16, y: 9, solid: true });
      this.addProp({ kind: 'cart', x: 11, y: 12, solid: true });
      this.addProp({ kind: 'oxygen', x: 18, y: 12, solid: true });

      // 2f. Enfermaria Obstétrica (5 leitos)
      for (const bx of [22, 24, 26, 28, 30]) {
        this.addProp({ kind: 'bed_v_white', x: bx, y: 9, w: 1, h: 2, solid: true, label: 'Leito Enf. Obstétrica', interactId: 'inspect_ward' });
      }
      this.addProp({ kind: 'iv_blue', x: 23, y: 9, solid: true });
      this.addProp({ kind: 'iv_blue', x: 27, y: 9, solid: true });
      this.addProp({ kind: 'incubator', x: 22, y: 12, solid: true, label: 'Berço Auxiliar Obstétrico' });

      // --- 3) ALA CIRÚRGICA (3 Salas Cirúrgicas) ---
      const addSurgeryProps = (ox, label) => {
        this.addProp({ kind: 'operating_table', x: ox + 3, y: 3, w: 2, h: 1, solid: true, label, interactId: 'inspect_surgery' });
        this.addProp({ kind: 'surgical_lamp', x: ox + 2, y: 3, solid: true });
        this.addProp({ kind: 'surgical_tray', x: ox + 5, y: 3, solid: true });
        this.addProp({ kind: 'monitor_cart', x: ox + 3, y: 2, solid: true });
        this.addProp({ kind: 'iv_red', x: ox + 1, y: 3, solid: true });
        this.addProp({ kind: 'sink', x: ox + 1, y: 5, solid: true, label: 'Pia Cirúrgica', interactId: 'wash_hands' });
        this.addProp({ kind: 'cabinet_med', x: ox + 6, y: 5, solid: true });
      };
      addSurgeryProps(32, 'Sala Cirúrgica 01');
      addSurgeryProps(40, 'Sala Cirúrgica 02');
      addSurgeryProps(48, 'Sala Cirúrgica 03');

      // --- 4) ALA OBSTÉTRICA (1 Sala de Parto + Pré-Parto 3 leitos) ---
      // Sala de Parto
      this.addProp({ kind: 'bed_clean_white', x: 34, y: 10, w: 2, h: 1, solid: true, label: 'Leito da Sala de Parto', interactId: 'inspect_delivery' });
      this.addProp({ kind: 'incubator', x: 38, y: 10, solid: true, label: 'Incubadora Neonatal', interactId: 'inspect_delivery' });
      this.addProp({ kind: 'surgical_lamp', x: 36, y: 10, solid: true });
      this.addProp({ kind: 'monitor_cart', x: 34, y: 9, solid: true });
      this.addProp({ kind: 'iv_blue', x: 33, y: 10, solid: true });
      this.addProp({ kind: 'sink', x: 33, y: 12, solid: true, interactId: 'wash_hands' });

      // Enfermaria Pré-Parto (3 leitos)
      for (const bx of [42, 44, 46]) {
        this.addProp({ kind: 'bed_v_white', x: bx, y: 9, w: 1, h: 2, solid: true, label: 'Leito Pré-Parto', interactId: 'inspect_delivery' });
      }
      this.addProp({ kind: 'iv_blue', x: 43, y: 9, solid: true });
      this.addProp({ kind: 'monitor_cart', x: 47, y: 9, solid: true });
      this.addProp({ kind: 'chair', x: 42, y: 12, solid: true });

      // Central de Material Estéril
      this.addProp({ kind: 'cabinet_med', x: 51, y: 10, solid: true });
      this.addProp({ kind: 'cabinet_med', x: 55, y: 10, solid: true });
      this.addProp({ kind: 'cart', x: 53, y: 11, solid: true });
      this.addProp({ kind: 'sink', x: 56, y: 12, solid: true, interactId: 'wash_hands' });

      // --- FARMÁCIA, REFEITÓRIO & COZINHA ---
      // Farmácia (x: 2..10, y: 16..21)
      for (const sx of [2, 4, 6, 8]) {
        this.addProp({ kind: 'pharmacy_shelf', x: sx, y: 16, solid: true, label: 'Estoque de Medicamentos & Materiais', interactId: 'inspect_pharmacy' });
      }
      this.addProp({ kind: 'desk_monitor', x: 3, y: 20, solid: true, label: 'Balcão da Farmácia', interactId: 'inspect_pharmacy' });
      this.addProp({ kind: 'cart', x: 8, y: 19, solid: true });

      // Refeitório (x: 2..12, y: 24..29 — NA FRENTE DA FARMÁCIA!)
      for (const [tx, ty] of [[4, 25], [9, 25], [4, 28], [9, 28]]) {
        this.addProp({ kind: 'dining_table', x: tx, y: ty, solid: true, label: 'Mesa do Refeitório', interactId: 'inspect_dining' });
        this.addProp({ kind: 'chair', x: tx - 1, y: ty, solid: true });
      }
      this.addProp({ kind: 'vending', x: 11, y: 24, solid: true, label: 'Bebedouro & Café', interactId: 'vending_coffee' });

      // Cozinha (x: 13..23, y: 24..29 — AO LADO DO REFEITÓRIO!)
      this.addProp({ kind: 'kitchen_stove', x: 14, y: 25, solid: true, label: 'Fogão Industrial', interactId: 'inspect_kitchen' });
      this.addProp({ kind: 'kitchen_stove', x: 17, y: 25, solid: true, label: 'Chapa & Forno', interactId: 'inspect_kitchen' });
      this.addProp({ kind: 'sink', x: 20, y: 25, solid: true, label: 'Pia da Cozinha' });
      this.addProp({ kind: 'lab_fridge', x: 22, y: 24, solid: true, label: 'Câmara Fria / Geladeira' });
      this.addProp({ kind: 'desk_papers', x: 15, y: 28, solid: true, label: 'Bancada de Preparo', interactId: 'inspect_kitchen' });
      this.addProp({ kind: 'desk_papers', x: 18, y: 28, solid: true });
      this.addProp({ kind: 'bin_recycle', x: 22, y: 28, solid: true });

      // --- RECEPÇÃO -> TRIAGEM -> IMAGEM (frente) & LABORATÓRIO (atrás) ---
      // Recepção (x: 24..34, y: 24..29)
      this.addProp({ kind: 'desk_monitor', x: 26, y: 26, solid: true, label: 'Balcão da Recepção', interactId: 'inspect_reception' });
      this.addProp({ kind: 'desk_papers', x: 27, y: 26, solid: true, label: 'Atendimento Inicial', interactId: 'inspect_reception' });
      this.addProp({ kind: 'chair', x: 31, y: 26, solid: true });
      this.addProp({ kind: 'chair', x: 32, y: 26, solid: true });
      this.addProp({ kind: 'chair', x: 31, y: 28, solid: true });
      this.addProp({ kind: 'vending', x: 33, y: 24, solid: true, label: 'Máquina de Café', interactId: 'vending_coffee' });
      this.addProp({ kind: 'plant', x: 24, y: 29, solid: true });
      this.addProp({ kind: 'plant', x: 33, y: 29, solid: true });

      // Triagem (x: 25..31, y: 16..21)
      this.addProp({ kind: 'desk_monitor', x: 27, y: 17, solid: true, label: 'Posto de Triagem', interactId: 'inspect_triage' });
      this.addProp({ kind: 'vitals_scale', x: 29, y: 17, solid: true, label: 'Balança & Sinais Vitais', interactId: 'inspect_triage' });
      this.addProp({ kind: 'monitor_cart', x: 30, y: 17, solid: true, label: 'Monitor de Pressão/SpO2', interactId: 'inspect_triage' });
      this.addProp({ kind: 'chair', x: 28, y: 19, solid: true, label: 'Cadeira do Paciente (Triagem)', interactId: 'inspect_triage' });

      // Setor de Imagem (x: 11..22, y: 16..21) — Tomografia, Radiografia, Ultrassonografia
      // Tomografia (11..14)
      this.addProp({ kind: 'mri_scanner', x: 11, y: 17, w: 2, h: 2, solid: true, label: 'Tomógrafo Digital', interactId: 'inspect_tomography' });
      this.addProp({ kind: 'desk_monitor', x: 11, y: 20, solid: true, label: 'Console Tomografia', interactId: 'inspect_tomography' });
      // Radiografia (15..18)
      this.addProp({ kind: 'xray_machine', x: 16, y: 17, w: 2, h: 1, solid: true, label: 'Aparelho de Radiografia', interactId: 'inspect_radiography' });
      this.addProp({ kind: 'lead_screen', x: 16, y: 20, solid: true });
      this.addProp({ kind: 'desk_monitor', x: 15, y: 20, solid: true, label: 'Estação de Raio-X', interactId: 'inspect_radiography' });
      // Ultrassonografia (19..22)
      this.addProp({ kind: 'bed_clean_white', x: 19, y: 17, w: 2, h: 1, solid: true, label: 'Maca de Ultrassonografia', interactId: 'inspect_ultrasound' });
      this.addProp({ kind: 'ultrasound', x: 21, y: 17, solid: true, label: 'Aparelho de Ultrassom', interactId: 'inspect_ultrasound' });
      this.addProp({ kind: 'chair', x: 20, y: 20, solid: true });

      // Setor Laboratorial (x: 32..38, y: 16..21 — POR TRÁS DA TRIAGEM!)
      this.addProp({ kind: 'lab_bench', x: 33, y: 17, solid: true, label: 'Bancada de Análises Clínicas', interactId: 'inspect_lab' });
      this.addProp({ kind: 'lab_bench', x: 36, y: 17, solid: true, label: 'Bancada de Microscopia', interactId: 'inspect_lab' });
      this.addProp({ kind: 'lab_fridge', x: 37, y: 16, solid: true, label: 'Geladeira de Amostras' });
      this.addProp({ kind: 'sink', x: 33, y: 20, solid: true, interactId: 'wash_hands' });
      this.addProp({ kind: 'bin_bio', x: 37, y: 20, solid: true });

      // --- 1) ALA DE URGÊNCIA (12 leitos clínicos: Estabilização 2 + Masc 5 + Fem 5) ---
      // Sala de Estabilização (2 leitos clínicos)
      this.addProp({ kind: 'bed_v_occupied', x: 42, y: 16, w: 1, h: 2, solid: true, label: 'Estabilização — Leito 01', interactId: 'inspect_stabilization' });
      this.addProp({ kind: 'bed_v_blue', x: 44, y: 16, w: 1, h: 2, solid: true, label: 'Estabilização — Leito 02', interactId: 'inspect_stabilization' });
      this.addProp({ kind: 'iv_red', x: 41, y: 16, solid: true });
      this.addProp({ kind: 'monitor_cart', x: 43, y: 16, solid: true });
      this.addProp({ kind: 'monitor_cart', x: 45, y: 16, solid: true });
      this.addProp({ kind: 'cart', x: 42, y: 20, solid: true });
      this.addProp({ kind: 'oxygen', x: 45, y: 20, solid: true });

      // Urgência — Enfermaria Masculina (5 leitos clínicos)
      for (const bx of [48, 50, 52, 54, 56]) {
        this.addProp({ kind: 'bed_v_blue', x: bx, y: 16, w: 1, h: 2, solid: true, label: 'Urgência Masculina — Leito', interactId: 'inspect_urgency' });
      }
      this.addProp({ kind: 'iv_red', x: 49, y: 16, solid: true });
      this.addProp({ kind: 'monitor_cart', x: 51, y: 16, solid: true });
      this.addProp({ kind: 'iv_red', x: 53, y: 16, solid: true });
      this.addProp({ kind: 'desk_papers', x: 55, y: 20, solid: true });

      // Urgência — Enfermaria Feminina (5 leitos clínicos)
      for (const bx of [48, 50, 52, 54, 56]) {
        this.addProp({ kind: 'bed_v_white', x: bx, y: 24, w: 1, h: 2, solid: true, label: 'Urgência Feminina — Leito', interactId: 'inspect_urgency' });
      }
      this.addProp({ kind: 'iv_blue', x: 49, y: 24, solid: true });
      this.addProp({ kind: 'monitor_cart', x: 51, y: 24, solid: true });
      this.addProp({ kind: 'iv_blue', x: 53, y: 24, solid: true });
      this.addProp({ kind: 'oxygen', x: 56, y: 28, solid: true });

      // Pronto Atendimento & Acesso de Ambulância
      this.addProp({ kind: 'desk_monitor', x: 37, y: 25, solid: true, label: 'Posto de Pronto Atendimento', interactId: 'inspect_urgency' });
      this.addProp({ kind: 'wheelchair', x: 42, y: 25, solid: true });
      this.addProp({ kind: 'cart', x: 43, y: 25, solid: true });
      this.addProp({ kind: 'oxygen', x: 44, y: 25, solid: true });

      // --- PRACINHA & ESTACIONAMENTO NA FRENTE DO HOSPITAL (y: 30..37) ---
      // Pracinha Central (x: 21..37)
      for (const [tx, ty] of [[21, 32], [21, 36], [25, 31], [33, 31], [37, 32], [37, 36]]) {
        this.addProp({ kind: 'tree', x: tx, y: ty, solid: true, label: 'Árvore da Pracinha' });
      }
      this.addProp({ kind: 'fountain', x: 25, y: 34, solid: true, label: 'Fonte da Pracinha', interactId: 'inspect_plaza' });
      this.addProp({ kind: 'bench', x: 24, y: 32, solid: true, label: 'Banco da Pracinha', interactId: 'inspect_plaza' });
      this.addProp({ kind: 'bench', x: 32, y: 32, solid: true, label: 'Banco da Pracinha', interactId: 'inspect_plaza' });
      this.addProp({ kind: 'bench', x: 32, y: 35, solid: true });
      this.addProp({ kind: 'lamp_post', x: 27, y: 31, solid: true });
      this.addProp({ kind: 'lamp_post', x: 30, y: 31, solid: true });
      this.addProp({ kind: 'lamp_post', x: 27, y: 36, solid: true });
      this.addProp({ kind: 'lamp_post', x: 30, y: 36, solid: true });

      // Estacionamento Visitantes / Funcionários (Oeste: x: 2..20)
      this.addProp({ kind: 'car_blue', x: 3, y: 33, w: 2, h: 1, solid: true });
      this.addProp({ kind: 'car_silver', x: 8, y: 33, w: 2, h: 1, solid: true });
      this.addProp({ kind: 'car_blue', x: 13, y: 33, w: 2, h: 1, solid: true });
      this.addProp({ kind: 'car_silver', x: 6, y: 36, w: 2, h: 1, solid: true });
      this.addProp({ kind: 'lamp_post', x: 6, y: 31, solid: true });
      this.addProp({ kind: 'lamp_post', x: 16, y: 31, solid: true });

      // Estacionamento & Ambulância (Leste: x: 38..57)
      this.addProp({ kind: 'ambulance', x: 40, y: 33, w: 2, h: 1, solid: true, label: 'Ambulância de Urgência', interactId: 'inspect_ambulance' });
      this.addProp({ kind: 'car_silver', x: 47, y: 33, w: 2, h: 1, solid: true });
      this.addProp({ kind: 'car_blue', x: 52, y: 33, w: 2, h: 1, solid: true });
      this.addProp({ kind: 'lamp_post', x: 42, y: 31, solid: true });
      this.addProp({ kind: 'lamp_post', x: 50, y: 31, solid: true });

      this.rebuildLights();
    }

    rebuildLights() {
      this.lights = [
        { x: 28.5, y: 30.5, r: 5.2, color: 'rgba(255, 226, 150, 0.28)' },
        { x: 27.5, y: 31.5, r: 3.6, color: 'rgba(255, 215, 130, 0.24)' },
        { x: 30.5, y: 31.5, r: 3.6, color: 'rgba(255, 215, 130, 0.24)' },
        { x: 16.5, y: 31.5, r: 3.6, color: 'rgba(255, 215, 130, 0.22)' },
        { x: 42.5, y: 31.5, r: 3.6, color: 'rgba(255, 215, 130, 0.22)' },
        { x: 36.0, y: 4.5, r: 4.2, color: 'rgba(150, 245, 235, 0.20)' },
        { x: 44.0, y: 4.5, r: 4.2, color: 'rgba(150, 245, 235, 0.20)' },
        { x: 52.0, y: 4.5, r: 4.2, color: 'rgba(150, 245, 235, 0.20)' },
        { x: 17.0, y: 18.5, r: 4.2, color: 'rgba(140, 215, 255, 0.22)' },
      ];
    }

    addDoor(side, x, y, state, label, requiredItem = null) {
      const door = { id: `door_${side}_${x}_${y}`, side, x, y, state, label, requiredItem };
      this.doors.push(door);
      this.doorMap.set(`${side}:${x},${y}`, door);
    }

    addProp(prop) {
      const p = { w: 1, h: 1, solid: true, ...prop };
      this.props.push(p);
      if (p.solid) {
        for (let dy = 0; dy < p.h; dy++) {
          for (let dx = 0; dx < p.w; dx++) {
            this.solidTiles.add(this.key(p.x + dx, p.y + dy));
          }
        }
      }
    }

    removePropById(id) {
      const idx = this.props.findIndex((p) => p.id === id);
      if (idx === -1) return;
      const p = this.props[idx];
      this.props.splice(idx, 1);
      if (p.solid) {
        for (let dy = 0; dy < p.h; dy++) {
          for (let dx = 0; dx < p.w; dx++) {
            this.solidTiles.delete(this.key(p.x + dx, p.y + dy));
          }
        }
      }
    }

    getPropAt(tx, ty) {
      for (const p of this.props) {
        if (tx >= p.x && tx < p.x + p.w && ty >= p.y && ty < p.y + p.h) {
          return p;
        }
      }
      return null;
    }

    canInteractWithTarget(px, py, targetX, targetY, targetW = 1, targetH = 1) {
      const ptx = Math.floor(px);
      const pty = Math.floor(py);
      const playerRoom = this.getRoomAt(ptx, pty);
      const targetRoom = this.getRoomAt(targetX, targetY);
      if (!playerRoom || !targetRoom) return false;
      if (playerRoom.id === targetRoom.id) return true;
      if (playerRoom.outdoor && targetRoom.outdoor) return true;

      // Permite interação imediata apenas se houver passagem/porta aberta entre os tiles
      for (let dy = 0; dy < targetH; dy++) {
        for (let dx = 0; dx < targetW; dx++) {
          const tx = Math.floor(targetX) + dx;
          const ty = Math.floor(targetY) + dy;
          if (Math.abs(ptx - tx) + Math.abs(pty - ty) === 1) {
            const edgeBlocked =
              ptx !== tx
                ? this.isEdgeBlocked('nw', ptx < tx ? tx : ptx, pty)
                : this.isEdgeBlocked('ne', ptx, pty < ty ? ty : pty);
            if (!edgeBlocked) return true;
          }
        }
      }
      return false;
    }

    isTileWalkable(ix, iy) {
      if (!this.inBounds(ix, iy)) return false;
      return !this.solidTiles.has(this.key(ix, iy));
    }

    canStandAt(px, py, radius = 0.24) {
      if (px - radius < 1.05 || px + radius > 58.95 || py - radius < 1.05 || py + radius > 38.95) {
        return false;
      }

      const minX = Math.floor(px - radius);
      const maxX = Math.floor(px + radius);
      const minY = Math.floor(py - radius);
      const maxY = Math.floor(py + radius);

      for (let ty = minY; ty <= maxY; ty++) {
        for (let tx = minX; tx <= maxX; tx++) {
          if (!this.isTileWalkable(tx, ty)) return false;
        }
      }

      for (let k = Math.ceil(px - radius); k <= Math.floor(px + radius); k++) {
        const spanY0 = Math.floor(py - radius);
        const spanY1 = Math.floor(py + radius);
        for (let ty = spanY0; ty <= spanY1; ty++) {
          if (this.isEdgeBlocked('nw', k, ty)) return false;
        }
      }

      for (let k = Math.ceil(py - radius); k <= Math.floor(py + radius); k++) {
        const spanX0 = Math.floor(px - radius);
        const spanX1 = Math.floor(px + radius);
        for (let tx = spanX0; tx <= spanX1; tx++) {
          if (this.isEdgeBlocked('ne', tx, k)) return false;
        }
      }

      return true;
    }

    isEdgeBlocked(side, x, y) {
      const k = this.key(x, y);
      const door = this.doorMap.get(`${side}:${k}`);
      if (door) return door.state !== 'open';
      if (side === 'nw') return this.wallsNW.has(k);
      return this.wallsNE.has(k);
    }

    canStepBetween(x, y, nx, ny, allowUnlockedDoors = true) {
      if (!this.isTileWalkable(nx, ny)) return false;
      const dx = nx - x;
      const dy = ny - y;

      const checkEdge = (side, ex, ey) => {
        const door = this.doorMap.get(`${side}:${ex},${ey}`);
        if (door) {
          if (door.state === 'open') return true;
          return allowUnlockedDoors && door.state === 'closed';
        }
        return side === 'nw' ? !this.wallsNW.has(this.key(ex, ey)) : !this.wallsNE.has(this.key(ex, ey));
      };

      if (Math.abs(dx) === 1 && dy === 0) {
        return checkEdge('nw', dx === 1 ? nx : x, y);
      }
      if (Math.abs(dy) === 1 && dx === 0) {
        return checkEdge('ne', x, dy === 1 ? ny : y);
      }
      if (Math.abs(dx) === 1 && Math.abs(dy) === 1) {
        return (
          this.canStepBetween(x, y, x + dx, y, allowUnlockedDoors) &&
          this.canStepBetween(x, y, x, y + dy, allowUnlockedDoors) &&
          this.canStepBetween(x + dx, y, nx, ny, allowUnlockedDoors) &&
          this.canStepBetween(x, y + dy, nx, ny, allowUnlockedDoors)
        );
      }
      return false;
    }

    findPath(sx, sy, gx, gy) {
      const startX = Math.floor(sx);
      const startY = Math.floor(sy);
      let goalX = Math.floor(gx);
      let goalY = Math.floor(gy);

      if (!this.inBounds(goalX, goalY)) return [];

      if (!this.isTileWalkable(goalX, goalY)) {
        const prop = this.getPropAt(goalX, goalY);
        const x0 = prop ? prop.x : goalX;
        const y0 = prop ? prop.y : goalY;
        const x1 = prop ? prop.x + prop.w - 1 : goalX;
        const y1 = prop ? prop.y + prop.h - 1 : goalY;
        const propRoom = this.getRoomAt(x0, y0);

        const sameRoomCandidates = [];
        const doorFallbackCandidates = [];

        for (let cy = y0 - 1; cy <= y1 + 1; cy++) {
          for (let cx = x0 - 1; cx <= x1 + 1; cx++) {
            // Apenas perímetro imediato fora do objeto (evita diagonais de canto distante se não adjacente)
            if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) continue;
            const onCardEdge = (cx >= x0 && cx <= x1 && (cy === y0 - 1 || cy === y1 + 1)) ||
              (cy >= y0 && cy <= y1 && (cx === x0 - 1 || cx === x1 + 1));
            if (!onCardEdge) continue;
            if (!this.isTileWalkable(cx, cy)) continue;

            const cr = this.getRoomAt(cx, cy);
            if (!propRoom || !cr) continue;

            if (cr.id === propRoom.id || (propRoom.outdoor && cr.outdoor)) {
              sameRoomCandidates.push([cx, cy]);
            } else {
              // Fallback somente se a aresta entre (cx, cy) e o móvel for uma porta destrancada
              const adjX = Math.max(x0, Math.min(x1, cx));
              const adjY = Math.max(y0, Math.min(y1, cy));
              const doorKey =
                cx !== adjX
                  ? `nw:${cx < adjX ? adjX : cx},${cy}`
                  : `ne:${cx},${cy < adjY ? adjY : cy}`;
              const door = this.doorMap.get(doorKey);
              if (door && door.state !== 'locked') {
                doorFallbackCandidates.push([cx, cy]);
              }
            }
          }
        }

        const pool = sameRoomCandidates.length > 0 ? sameRoomCandidates : doorFallbackCandidates;
        let best = null;
        let bestDist = Infinity;
        for (const [cx, cy] of pool) {
          const d = Math.hypot(cx - startX, cy - startY);
          if (d < bestDist) {
            bestDist = d;
            best = [cx, cy];
          }
        }
        if (!best) return [];
        [goalX, goalY] = best;
      }

      if (startX === goalX && startY === goalY) return [];

      const startKey = this.key(startX, startY);
      const goalKey = this.key(goalX, goalY);
      const open = [{ x: startX, y: startY, k: startKey, g: 0, f: Math.hypot(goalX - startX, goalY - startY) }];
      const cameFrom = new Map();
      const gScore = new Map([[startKey, 0]]);
      const closed = new Set();

      const dirs = [
        [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
        [1, 1, 1.414], [-1, -1, 1.414], [1, -1, 1.414], [-1, 1, 1.414],
      ];

      let steps = 0;
      while (open.length > 0 && steps++ < 4000) {
        open.sort((a, b) => a.f - b.f);
        const cur = open.shift();
        if (cur.k === goalKey) {
          const path = [];
          let currK = goalKey;
          while (currK !== startKey) {
            const [px, py] = currK.split(',').map(Number);
            path.unshift({ x: px + 0.5, y: py + 0.5 });
            currK = cameFrom.get(currK);
          }
          return path;
        }
        closed.add(cur.k);

        for (const [dx, dy, cost] of dirs) {
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          const nk = this.key(nx, ny);
          if (closed.has(nk)) continue;
          if (!this.canStepBetween(cur.x, cur.y, nx, ny, true)) continue;

          const tentativeG = cur.g + cost;
          if (tentativeG < (gScore.get(nk) ?? Infinity)) {
            cameFrom.set(nk, cur.k);
            gScore.set(nk, tentativeG);
            const f = tentativeG + Math.hypot(goalX - nx, goalY - ny);
            const existing = open.find((n) => n.k === nk);
            if (existing) {
              existing.g = tentativeG;
              existing.f = f;
            } else {
              open.push({ x: nx, y: ny, k: nk, g: tentativeG, f });
            }
          }
        }
      }
      return [];
    }
  }

  G.ROOMS = ROOMS;
  G.HospitalMap = HospitalMap;
})(window);
