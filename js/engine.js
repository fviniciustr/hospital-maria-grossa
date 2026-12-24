/* ==========================================================================
   Motor Isométrico Pixel Art — Hospital Maria Grossa
   Renderização offscreen 1:1 pixel, ordenação topológica, iluminação,
   movimento suave, pathfinding por clique e interações do plantão.
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  class HospitalEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.ctx = this.canvas.getContext('2d');
      this.bufCanvas = document.createElement('canvas');
      this.bufCtx = this.bufCanvas.getContext('2d');
      this.lightCanvas = document.createElement('canvas');
      this.lightCtx = this.lightCanvas.getContext('2d');

      this.map = new G.HospitalMap();
      this.player = G.createPlayer('helena');
      this.shift = G.Cases.createShiftState('esperancoso');
      this.npcs = G.createNPCs();
      this.particles = new G.ParticleSystem();
      this.quests = G.createInitialQuests();

      this.started = false;
      this.showRoomLabels = true;
      this.zoom = 2;
      this.camX = 0;
      this.camY = 0;
      this.hoverTile = null;
      this.keys = new Set();
      this.touchDirs = { up: false, down: false, left: false, right: false, sprint: false };
      this.shiftMinutes = 23 * 60 + 40;
      this.time = 0;
      this.lastFrameTime = performance.now();
      this.flags = {
        checkedReception: false,
        checkedTriage: false,
        checkedPlaza: false,
        checkedAmbulance: false,
        checkedImage: false,
        checkedLab: false,
        checkedPharmacy: false,
        checkedDining: false,
        checkedWard: false,
        checkedSurgery: false,
        checkedDelivery: false,
        checkedUrgency: false,
        checkedStabilization: false,
        celebratedAll: false,
      };
      this.nearestTarget = null;

      this.ui = new G.GameUI(this);

      this.snapCameraToPlayer();
      this.resize();
      this.bindInput();
      requestAnimationFrame((t) => this.loop(t));
    }

    previewRole(buildConfig) {
      this.player = G.createPlayer(buildConfig);
    }

    startGame(buildConfig = 'helena') {
      this.map = new G.HospitalMap();
      this.player = G.createPlayer(buildConfig);
      const tone = (buildConfig && typeof buildConfig === 'object' && buildConfig.tone) || (this.player.rpg && this.player.rpg.tone) || 'esperancoso';
      this.shift = G.Cases.createShiftState(tone);
      this.npcs = G.createNPCs();
      this.particles = new G.ParticleSystem();
      this.quests = G.createInitialQuests();
      this.shiftMinutes = 23 * 60 + 40;
      this.flags = {
        checkedReception: false,
        checkedTriage: false,
        checkedPlaza: false,
        checkedAmbulance: false,
        checkedImage: false,
        checkedLab: false,
        checkedPharmacy: false,
        checkedDining: false,
        checkedWard: false,
        checkedSurgery: false,
        checkedDelivery: false,
        checkedUrgency: false,
        checkedStabilization: false,
        celebratedAll: false,
      };
      this.started = true;
      this.snapCameraToPlayer();
      this.ui.refreshAllHUD();
      this.ui.showToast(`23h40 • Plantão Sinal Vital iniciado como ${this.player.name}!`, true);
    }

    snapCameraToPlayer() {
      const { HALF_W, HALF_H } = G.sprites;
      this.camX = (this.player.x - this.player.y) * HALF_W;
      this.camY = (this.player.x + this.player.y) * HALF_H;
    }

    adjustZoom(delta) {
      this.zoom = Math.max(1.5, Math.min(3.5, this.zoom + delta * 0.5));
      this.resize();
    }

    resize() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      this.canvas.width = Math.max(320, Math.floor(rect.width));
      this.canvas.height = Math.max(240, Math.floor(rect.height));

      this.bufCanvas.width = Math.max(160, Math.ceil(this.canvas.width / this.zoom));
      this.bufCanvas.height = Math.max(120, Math.ceil(this.canvas.height / this.zoom));
      this.lightCanvas.width = this.bufCanvas.width;
      this.lightCanvas.height = this.bufCanvas.height;

      this.ctx.imageSmoothingEnabled = false;
      this.bufCtx.imageSmoothingEnabled = false;
      this.lightCtx.imageSmoothingEnabled = false;
    }

    clearInputState() {
      this.keys.clear();
      this.touchDirs.up = false;
      this.touchDirs.down = false;
      this.touchDirs.left = false;
      this.touchDirs.right = false;
      this.touchDirs.sprint = false;
    }

    toggleRoomLabels() {
      this.showRoomLabels = !this.showRoomLabels;
      const btn = document.getElementById('btn-labels-toggle');
      if (btn) btn.classList.toggle('is-active', this.showRoomLabels);
      this.render();
      return this.showRoomLabels;
    }

    navigateToTile(tx, ty) {
      if (!this.map.inBounds(tx, ty)) return false;
      const room = this.map.getRoomAt(tx, ty);
      let goalX = tx;
      let goalY = ty;
      let path = this.map.findPath(this.player.x, this.player.y, goalX, goalY);
      if (path.length === 0 && room) {
        // Procura qualquer tile livre dentro da sala alvo se o centro clicado estiver ocupado
        let best = null;
        let bestDist = Infinity;
        for (let y = room.y0; y <= room.y1; y++) {
          for (let x = room.x0; x <= room.x1; x++) {
            if (!this.map.isTileWalkable(x, y)) continue;
            const d = Math.hypot(x - tx, y - ty);
            if (d < bestDist) {
              bestDist = d;
              best = [x, y];
            }
          }
        }
        if (best) {
          goalX = best[0];
          goalY = best[1];
          path = this.map.findPath(this.player.x, this.player.y, goalX, goalY);
        }
      }
      if (path.length > 0) {
        this.player.path = path;
        this.player.pendingInteract = null;
        if (room) this.ui.showToast(`Caminhando até: ${room.name}`);
        return true;
      }
      this.ui.showToast('Você já está próximo ou o caminho está bloqueado.');
      return false;
    }

    bindInput() {
      window.addEventListener('resize', () => this.resize());
      window.addEventListener('blur', () => this.clearInputState());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.clearInputState();
      });

      window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
          e.preventDefault();
        }

        if (k === 'escape') {
          if (this.ui.closeModals()) return;
          if (this.ui.closeDialogue()) return;
          if (this.player.path.length > 0) {
            this.player.path = [];
            this.player.pendingInteract = null;
          }
          return;
        }

        if (!this.started) return;

        if (this.ui.isDiceOpen()) {
          if (['e', ' ', 'enter'].includes(k)) {
            this.ui.advanceDiceOverlay(true);
          } else if (k === 'escape') {
            this.ui.advanceDiceOverlay(false);
          }
          return;
        }

        if (k === 'c' && !this.ui.isDialogueOpen()) {
          if (this.ui.modalKind === 'sheet') {
            G.audio.playClick();
            this.ui.hideInfoModal();
          } else if (!this.ui.isModalOpen()) {
            G.audio.playClick();
            this.ui.showCharacterSheetModal();
          }
          return;
        }

        if (k === 'p' && !this.ui.isDialogueOpen()) {
          if (this.ui.modalKind === 'case') {
            G.audio.playClick();
            this.ui.hideInfoModal();
          } else if (!this.ui.isModalOpen()) {
            G.audio.playClick();
            this.ui.showCaseModal('case');
          }
          return;
        }

        if (this.ui.isModalOpen()) return;

        if (this.ui.isDialogueOpen()) {
          if (k === 'e' || k === ' ' || k === 'enter') {
            this.ui.advanceDialogue();
          }
          return;
        }

        this.keys.add(k);

        if (k === 'e' || k === ' ') {
          this.triggerNearestInteraction();
        } else if (k === 'f') {
          this.toggleFlashlight();
        } else if (k === 'm') {
          this.ui.toggleMinimap();
        } else if (k === 'l') {
          this.toggleRoomLabels();
          G.audio.playClick();
        } else if (k === '+' || k === '=') {
          this.adjustZoom(1);
        } else if (k === '-') {
          this.adjustZoom(-1);
        } else if (k >= '1' && k <= '8') {
          this.selectAndUseSlot(Number(k) - 1);
        }
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.key.toLowerCase());
      });

      this.canvas.addEventListener('mousemove', (e) => {
        const tile = this.screenToTile(e.clientX, e.clientY);
        this.hoverTile = tile;
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.hoverTile = null;
      });

      this.canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        this.adjustZoom(e.deltaY < 0 ? 1 : -1);
      }, { passive: false });

      this.canvas.addEventListener('click', (e) => {
        if (!this.started || this.ui.isModalOpen()) return;
        G.audio.ensureContext();
        if (this.ui.isDialogueOpen()) {
          this.ui.advanceDialogue();
          return;
        }
        const tile = this.screenToTile(e.clientX, e.clientY);
        if (!tile || !this.map.inBounds(tile.x, tile.y)) return;

        // Verifica se clicou diretamente em um NPC, porta ou objeto interativo próximo
        const clickedEntity = this.findEntityAtTile(tile.x, tile.y);
        let path = this.map.findPath(this.player.x, this.player.y, tile.x, tile.y);
        if (path.length === 0 && clickedEntity && clickedEntity.type === 'door') {
          const d = clickedEntity.obj;
          const altX = d.side === 'nw' ? (tile.x === d.x ? d.x - 1 : d.x) : d.x;
          const altY = d.side === 'ne' ? (tile.y === d.y ? d.y - 1 : d.y) : d.y;
          path = this.map.findPath(this.player.x, this.player.y, altX, altY);
        }
        if (path.length > 0) {
          this.player.path = path;
          this.player.pendingInteract = clickedEntity;
        } else if (clickedEntity) {
          const dist = Math.hypot(this.player.x - (tile.x + 0.5), this.player.y - (tile.y + 0.5));
          const allowed =
            clickedEntity.type === 'door'
              ? dist < 1.5
              : clickedEntity.type === 'npc'
              ? dist < 1.95 && this.map.canInteractWithTarget(this.player.x, this.player.y, clickedEntity.obj.x, clickedEntity.obj.y, 1, 1)
              : dist < 1.95 && this.map.canInteractWithTarget(this.player.x, this.player.y, clickedEntity.obj.x, clickedEntity.obj.y, clickedEntity.obj.w, clickedEntity.obj.h);
          if (allowed) {
            this.executeInteraction(clickedEntity);
          } else {
            this.ui.showToast('Caminho bloqueado ou parede entre você e o local.');
          }
        }
      });

      // Botões táteis
      document.querySelectorAll('.dpad-btn').forEach((btn) => {
        const dir = btn.dataset.dir;
        const action = btn.dataset.action;
        const setDir = (val) => {
          if (dir) this.touchDirs[dir] = val;
        };
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          G.audio.ensureContext();
          if (action === 'interact') this.triggerNearestInteraction();
          else setDir(true);
        });
        btn.addEventListener('pointerup', () => setDir(false));
        btn.addEventListener('pointerleave', () => setDir(false));
      });

      document.querySelectorAll('.touch-actions button').forEach((btn) => {
        const action = btn.dataset.action;
        if (action === 'flashlight') {
          btn.addEventListener('click', () => this.toggleFlashlight());
        } else if (action === 'sprint') {
          btn.addEventListener('pointerdown', () => { this.touchDirs.sprint = true; });
          btn.addEventListener('pointerup', () => { this.touchDirs.sprint = false; });
          btn.addEventListener('pointerleave', () => { this.touchDirs.sprint = false; });
        }
      });
    }

    getOrigin() {
      return {
        ox: Math.round(this.bufCanvas.width * 0.5 - this.camX),
        oy: Math.round(this.bufCanvas.height * 0.5 - this.camY),
      };
    }

    isoToScreen(gx, gy, origin) {
      const { HALF_W, HALF_H } = G.sprites;
      return {
        x: Math.round((gx - gy) * HALF_W + origin.ox),
        y: Math.round((gx + gy) * HALF_H + origin.oy),
      };
    }

    screenToTile(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      const bx = (clientX - rect.left) / this.zoom;
      const by = (clientY - rect.top) / this.zoom;
      const { ox, oy } = this.getOrigin();
      const { HALF_W, HALF_H } = G.sprites;

      const dx = (bx - ox) / HALF_W;
      const dy = (by - oy) / HALF_H;
      const gx = (dx + dy) * 0.5;
      const gy = (dy - dx) * 0.5;
      return { x: Math.floor(gx), y: Math.floor(gy) };
    }

    findEntityAtTile(tx, ty) {
      for (const npc of this.npcs) {
        if (Math.floor(npc.x) === tx && Math.floor(npc.y) === ty) {
          return { type: 'npc', obj: npc, label: `Falar com ${npc.name}` };
        }
      }
      for (const p of this.map.props) {
        if (!p.interactId) continue;
        if (tx >= p.x && tx < p.x + p.w && ty >= p.y && ty < p.y + p.h) {
          return { type: 'prop', obj: p, label: p.label || 'Examinar' };
        }
      }
      for (const d of this.map.doors) {
        const hit =
          (d.side === 'nw' && (tx === d.x || tx === d.x - 1) && ty === d.y) ||
          (d.side === 'ne' && (ty === d.y || ty === d.y - 1) && tx === d.x);
        if (hit) {
          return { type: 'door', obj: d, label: d.label };
        }
      }
      return null;
    }

    findNearestInteractive() {
      const p = this.player;
      let best = null;
      let bestDist = 1.65;

      for (const npc of this.npcs) {
        const d = Math.hypot(p.x - npc.x, p.y - npc.y);
        if (d < bestDist && this.map.canInteractWithTarget(p.x, p.y, npc.x, npc.y, 1, 1)) {
          bestDist = d;
          best = { type: 'npc', obj: npc, label: `Conversar: ${npc.name}` };
        }
      }

      for (const prop of this.map.props) {
        if (!prop.interactId) continue;
        const cx = prop.x + prop.w / 2;
        const cy = prop.y + prop.h / 2;
        const reach = prop.w > 1 || prop.h > 1 ? 1.95 : 1.5;
        const d = Math.hypot(p.x - cx, p.y - cy);
        if (
          d < reach &&
          d < bestDist + 0.3 &&
          this.map.canInteractWithTarget(p.x, p.y, prop.x, prop.y, prop.w, prop.h)
        ) {
          bestDist = d;
          best = { type: 'prop', obj: prop, label: prop.label || 'Examinar' };
        }
      }

      for (const door of this.map.doors) {
        const dx = door.side === 'nw' ? door.x : door.x + 0.5;
        const dy = door.side === 'ne' ? door.y : door.y + 0.5;
        const d = Math.hypot(p.x - dx, p.y - dy);
        if (d < 1.35 && d < bestDist) {
          bestDist = d;
          const verb =
            door.state === 'locked'
              ? 'Destrancar'
              : door.state === 'open'
              ? 'Fechar'
              : 'Abrir';
          best = { type: 'door', obj: door, label: `${verb}: ${door.label}` };
        }
      }

      return best;
    }

    triggerNearestInteraction() {
      if (this.nearestTarget) {
        this.executeInteraction(this.nearestTarget);
      }
    }

    toggleFlashlight() {
      this.player.flashlightOn = !this.player.flashlightOn;
      G.audio.playFlashlight();
      this.ui.refreshHotbar();
      this.ui.showToast(this.player.flashlightOn ? 'Lanterna ligada.' : 'Lanterna desligada.');
    }

    addItemToHotbar(itemId) {
      const slots = this.player.slots;
      const existing = slots.find((s) => s && s.itemId === itemId);
      if (existing) {
        existing.count += 1;
      } else {
        const emptyIdx = slots.findIndex((s) => s === null);
        if (emptyIdx !== -1) slots[emptyIdx] = { itemId, count: 1 };
      }
      this.ui.refreshHotbar();
    }

    hasItem(itemId) {
      return this.player.slots.some((s) => s && s.itemId === itemId && s.count > 0);
    }

    selectAndUseSlot(idx) {
      if (idx < 0 || idx >= this.player.slots.length) return;
      const wasSelected = this.player.selectedSlot === idx;
      this.player.selectedSlot = idx;
      const slot = this.player.slots[idx];

      if (!slot) {
        G.audio.playClick();
        this.ui.refreshHotbar();
        return;
      }

      if (slot.itemId === 'flashlight' || slot.itemId === 'kit_evacuacao') {
        this.toggleFlashlight();
        return;
      }

      if (slot.itemId === 'coffee') {
        if (wasSelected || this.player.stamina < 95 || this.player.rpg.stress > 0) {
          const rest = G.RPG.takeShortRest(this.player);
          this.player.stamina = this.player.maxStamina;
          slot.count -= 1;
          if (slot.count <= 0) this.player.slots[idx] = null;
          G.audio.playPickup();
          this.ui.refreshVitals();
          this.ui.showToast(rest.ok ? rest.msg : 'Café quente tomado! Fôlego 100%.', true);
        }
      } else if (slot.itemId === 'medkit') {
        if (this.player.hp < this.player.maxHp) {
          const fa = G.RPG.takeFirstAid(this.player);
          if (fa.ok) {
            slot.count -= 1;
            if (slot.count <= 0) this.player.slots[idx] = null;
            G.audio.playPickup();
          }
          this.ui.refreshVitals();
          this.ui.showToast(fa.msg, fa.ok);
        } else {
          this.ui.showToast('Seus PV já estão completos!');
        }
      } else if (slot.itemId === 'case_sheet' || slot.itemId === 'clipboard') {
        G.audio.playClick();
        this.ui.showCaseModal('case');
      } else {
        G.audio.playClick();
      }
      this.ui.refreshHotbar();
    }

    completeQuest(questId) {
      const q = this.quests.find((item) => item.id === questId);
      if (!q || q.done) return;
      q.done = true;
      G.audio.playTaskComplete();
      const mark = G.RPG.grantCareerMark(this.player, `Tarefa concluída: ${q.text}`);
      this.ui.refreshQuests();
      this.ui.refreshVitals();
      this.ui.showToast(`✔ ${q.text}${mark.leveledUp ? ` • ★ SUBIU PARA NV ${mark.level}!` : ` (+1 Marco ${mark.marks}/3)`}`, true);
      if (mark.leveledUp) G.audio.playLevelUp();

      if (this.quests.every((item) => item.done) && !this.flags.celebratedAll) {
        this.flags.celebratedAll = true;
        setTimeout(() => {
          this.ui.showToast('★ Plantão Sinal Vital 100% concluído no Hospital Maria Grossa!', true);
        }, 900);
      }
    }

    // Executa uma das 8 Fontes de Pistas oficiais (Cap. 12.3)
    openClueSource(sourceId, onDone = null) {
      const sh = this.shift;
      const p = this.player;
      const src = G.Cases.CLUE_SOURCES[sourceId];
      if (!src) return;

      if (sh.usedSources[sourceId]) {
        this.ui.showToast(`${src.shortName} já rendeu Pistas (regra: 1x por fonte).`);
        if (onDone) onDone();
        return;
      }

      const nd = sourceId === 'f6_antonio' && sh.clocks.limpezaB4.occurred ? src.nd + 2 : src.nd;
      const choices = src.specs.map((specId) => ({
        specId,
        nd,
        tags: src.tags,
        label: `Investigar: ${src.title}`,
        riskText: src.failRisk,
        onCommit: (roll) => {
          sh.usedSources[sourceId] = true;
          let fullCount = roll.isWide ? 2 : roll.isSuccess ? 1 : 0;
          if (roll.isSuccess && p.rpg.dom.id === 'laudo_impecavel' && !p.rpg.dom.usedThisCase) {
            p.rpg.dom.usedThisCase = true;
            fullCount += 1;
            this.ui.showToast('Dom Laudo Impecável: +1 Pista Completa extra!', true);
          }

          const award = G.Cases.awardClues(
            sh,
            fullCount,
            { title: src.fullTitle, text: src.fullText },
            src.partialText,
            { isDocumentary: src.isDocumentary, confirmsAnxiety: src.confirmsAnxiety }
          );

          let colapso = false;
          if (!roll.isSuccess && !roll.duplaChecagemUsed) {
            if (sourceId === 'f1_celia' || sourceId === 'f2_triagem') {
              G.Cases.advanceDeterioracao(sh, 1, p, true);
            } else if (sourceId === 'f3_farmacia') {
              sh.clocks.otavio.escalada = Math.min(sh.clocks.otavio.escaladaMax, sh.clocks.otavio.escalada + 1);
              colapso = G.RPG.addStress(p, 1, true).colapso;
            } else if (sourceId === 'f4_laboratorio') {
              const vig = G.RPG.rollTest(p, { specId: 'resistencia', nd: 13, tags: ['contaminante', 'iris9'] });
              if (!vig.isSuccess) {
                G.RPG.applyDamage(p, G.RPG.rollDie(4));
                G.RPG.setCondition(p.rpg, 'desorientado', true);
              }
            } else if (sourceId === 'f5_ordem_servico' && !sh.clocks.limpezaB4.stopped) {
              sh.clocks.limpezaB4.current = Math.min(sh.clocks.limpezaB4.max, sh.clocks.limpezaB4.current + 1);
            } else if (sourceId === 'f6_antonio' || sourceId === 'f8_lenco_celia') {
              colapso = G.RPG.addStress(p, 1, true).colapso;
            } else if (sourceId === 'f7_duto_b4') {
              const vig = G.RPG.rollTest(p, { specId: 'resistencia', nd: 13, tags: ['contaminante', 'iris9'] });
              if (!vig.isSuccess) {
                G.RPG.applyDamage(p, G.RPG.rollDie(4));
                colapso = G.RPG.addStress(p, G.RPG.rollDie(4), true).colapso;
              }
            }
          }

          G.RPG.recordJournal(p, {
            title: src.title,
            tag: `${roll.specName} ${roll.total}/${nd}`,
            kind: roll.isCrit ? 'crit' : roll.isSuccess ? 'ok' : 'fail',
            summary: roll.isSuccess
              ? `${fullCount} Pista(s) Completa(s) obtida(s): ${src.fullTitle}.`
              : `Falhar para a frente: +1 Pista Parcial (½)${award.mergedClue ? ' → fundida em +1 Completa!' : ''}.`,
          });

          this.ui.showToast(
            roll.isSuccess
              ? `Pista obtida (${fullCount}x): ${src.fullTitle}`
              : `Pista Parcial (½) recebida!${award.mergedClue ? ' (2 ½ → +1 Completa!)' : ''}`,
            roll.isSuccess || !!award.mergedClue
          );

          if (onDone) onDone(roll);
          return { colapso };
        },
      }));

      // Dom Médico: Leitura Clínica (1x/cena sem rolar!)
      const extraChoices = [];
      if (p.rpg.dom.id === 'leitura_clinica' && !p.rpg.dom.usedThisScene) {
        extraChoices.push({
          label: '★ Dom Leitura Clínica (1 Pista Parcial sem rolar)',
          onSelect: () => {
            p.rpg.dom.usedThisScene = true;
            const res = G.Cases.addPartialClue(sh, src.partialText, { isDocumentary: src.isDocumentary });
            this.ui.showToast(`Leitura Clínica: +1 Pista Parcial${res.mergedClue ? ' → +1 Completa!' : ''}`, true);
            this.ui.refreshVitals();
          },
        });
      }

      this.ui.openSinalVitalTestDialogue({
        speaker: `${src.sector} • ${src.title}`,
        portrait: sourceId === 'f1_celia' || sourceId === 'f8_lenco_celia' ? 'npc_celia' : p.presetId,
        text: `Fonte de Pista (${src.shortName}) • Cada fonte rende pistas 1 vez. Falha em Informação ainda gera 1 Pista Parcial (½).`,
        choices,
        extraChoices,
      });
    }

    openSectorEncounter(encId, onDone, extraChoices = []) {
      const enc = G.Cases.SECTOR_ENCOUNTERS[encId];
      if (!enc) return;
      const p = this.player;
      const choices = enc.choices.map((ch) => ({
        specId: ch.specId,
        nd: ch.nd,
        tags: ch.tags,
        label: ch.label,
        riskText: ch.riskText,
        allowEmergencyKit: (ch.tags || []).includes('estabilizacao'),
        onCommit: (roll) => {
          let colapso = false;
          if (!roll.isSuccess) {
            if (ch.riskText.includes('3 PV')) G.RPG.applyDamage(p, 3);
            else if (ch.riskText.includes('2 PV')) G.RPG.applyDamage(p, 2);
            else if (ch.riskText.includes('1 PV')) G.RPG.applyDamage(p, 1);
            if (ch.riskText.includes('+2 Estresse')) colapso = G.RPG.addStress(p, 2, true).colapso;
            else if (ch.riskText.includes('+1 Estresse')) colapso = G.RPG.addStress(p, 1, true).colapso;
          } else if (encId === 'ambulancia' && ch.specId === 'lideranca') {
            G.Cases.changeSup(this.shift, 1);
          }
          G.RPG.recordJournal(p, {
            title: enc.title,
            tag: `${roll.specName} ${roll.total}/${ch.nd}`,
            kind: roll.isCrit ? 'crit' : roll.isSuccess ? 'ok' : 'fail',
            summary: roll.isSuccess ? ch.okText : ch.failText,
          });
          this.ui.showToast(roll.isSuccess ? ch.okText : ch.failText, roll.isSuccess);
          if (onDone) onDone(roll);
          return { colapso };
        },
      }));

      this.ui.openSinalVitalTestDialogue({
        speaker: `${enc.speaker} • ${enc.title}`,
        portrait: enc.portrait,
        text: enc.intro,
        choices,
        extraChoices,
      });
    }

    openCeliaMenu() {
      const sh = this.shift;
      const cd = sh.caseData;
      const p = this.player;
      const effND = G.Cases.getEffectiveCondutaND(sh);
      const hyp = cd.hypothesis;
      const isBlind = hyp.state === 'none' || hyp.state === 'incorrect';
      const anxPen = cd.anxietyBlock && cd.anxietyPenaltyCount < 2 ? -2 : 0;

      const extraChoices = [];
      if (!sh.usedSources.f1_celia) {
        extraChoices.push({ label: 'Fonte F1: Escuta com Dona Célia (ND 13)', onSelect: () => this.openClueSource('f1_celia') });
      }
      if (!sh.usedSources.f8_lenco_celia) {
        extraChoices.push({ label: 'Fonte F8: Revisar Lenço com Permissão (ND 12)', onSelect: () => this.openClueSource('f8_lenco_celia') });
      }
      if (!cd.resolved) {
        extraChoices.push({
          label: 'Monitorar continuamente (evita +1 Det. no turno)',
          onSelect: () => {
            cd.monitoredThisWindow = true;
            this.ui.showToast('Monitoramento ativo! Deterioração não avançará no próximo Turno Clínico.', true);
          },
        });
      }
      if (p.rpg.dom.id === 'olhar_cabeceira' && !p.rpg.dom.usedThisScene && cd.deterioracao.current > 0) {
        extraChoices.push({
          label: '★ Dom Olhar de Cabeceira (−1 Deterioração)',
          onSelect: () => {
            p.rpg.dom.usedThisScene = true;
            cd.deterioracao.current = Math.max(0, cd.deterioracao.current - 1);
            this.ui.showToast('Olhar de Cabeceira reduziu 1 segmento de Deterioração!', true);
            this.ui.refreshVitals();
          },
        });
      }
      extraChoices.push({ label: 'Abrir Folha de Caso & Hipóteses [P]', onSelect: () => this.ui.showCaseModal('case') });

      const choices = [];
      if (cd.anxietyBlock && !cd.resolved) {
        choices.push({
          specId: 'psicologia',
          nd: 13,
          tags: ['escuta'],
          label: 'Acalmar medo hospitalar de Dona Célia (remove −2 & +1 Conduta)',
          riskText: 'Falha: +1 Estresse; bloqueio permanece.',
          onCommit: (roll) => {
            let colapso = false;
            if (roll.isSuccess) {
              cd.anxietyBlock = false;
              cd.truthShared = true;
              const cr = G.Cases.advanceConduta(sh, 1);
              this.ui.showToast(`Bloqueio emocional removido! Conduta ${cr.current}/${cr.max}.`, true);
              if (cr.finished) this.completeQuest('caso_celia');
            } else {
              colapso = G.RPG.addStress(p, 1, true).colapso;
            }
            return { colapso };
          },
        });
      }

      if (cd.criseFinal.active) {
        choices.push({
          specId: 'primeiros_socorros',
          nd: cd.nd,
          tags: ['estabilizacao', 'crise_final'],
          label: `CRISE FINAL (${cd.criseFinal.successes}/3 suc. • ${cd.criseFinal.failures}/2 falhas)`,
          riskText: 'Turno Rápido: 3 sucessos antes de 2 falhas!',
          allowEmergencyKit: true,
          onCommit: (roll) => {
            const out = G.Cases.resolveCriseFinalPatient(sh, roll);
            this.ui.showToast(out.msg, out.won);
            return { colapso: false };
          },
        });
      } else if (!cd.resolved) {
        choices.push({
          specId: 'medicina',
          nd: effND,
          tags: ['conduta', 'estabilizacao', 'clinico'],
          extraBonus: (hyp.state === 'correct' || hyp.state === 'incomplete' ? 1 : 0) + anxPen,
          extraLabel: anxPen ? 'Hip./Ansiedade' : 'Hipótese',
          disadvantageSources: isBlind ? ['Sem Hipótese (às cegas)'] : [],
          wideChoice: true,
          allowEmergencyKit: true,
          label: 'Executar Conduta Íris-9 (Medicina)',
          riskText: `ND ${effND} • Falha: +1 Deterioração`,
          onCommit: (roll) => this.commitCondutaResult(roll, 'medicina'),
        });
        choices.push({
          specId: 'enfermagem',
          nd: effND,
          tags: ['conduta', 'estabilizacao', 'clinico'],
          extraBonus: (hyp.state === 'correct' || hyp.state === 'incomplete' ? 1 : 0) + anxPen,
          extraLabel: anxPen ? 'Hip./Ansiedade' : 'Hipótese',
          disadvantageSources: isBlind ? ['Sem Hipótese (às cegas)'] : [],
          wideChoice: true,
          allowEmergencyKit: true,
          label: 'Executar Conduta / Suporte (Enfermagem)',
          riskText: `ND ${effND} • Falha: +1 Deterioração`,
          onCommit: (roll) => this.commitCondutaResult(roll, 'enfermagem'),
        });
        if (G.Cases.isPatientInstavel(sh) && !cd.deterioracao.instavelSuppressed) {
          choices.push({
            specId: 'primeiros_socorros',
            nd: cd.nd,
            tags: ['estabilizacao'],
            allowEmergencyKit: true,
            label: 'Estabilização de Suporte (remove +2 ND de Instável)',
            riskText: 'Falha apenas custa tempo (sem Det. extra).',
            onCommit: (roll) => {
              if (roll.isSuccess) {
                cd.deterioracao.instavelSuppressed = true;
                if (roll.isWide) cd.deterioracao.current = Math.max(0, cd.deterioracao.current - 1);
                this.ui.showToast('Instável aliviado! Penalidade +2 ND removida até próximo avanço.', true);
              }
              return { colapso: false };
            },
          });
        }
      }

      this.ui.openSinalVitalTestDialogue({
        speaker: `Dona Célia Nunes • Isolamento 01 (Cond. ${cd.conduta.current}/${cd.conduta.max} | Det. ${cd.deterioracao.current}/${cd.deterioracao.max})`,
        portrait: 'npc_celia',
        text: cd.resolved
          ? 'Dona Célia sorri aliviada: "Anotem aí: D. Lourdes — regar as samambaias! Vocês me falaram a verdade sem fazer voz de enterro." (Abra [P] para escolher sua atividade entre plantões!)'
          : 'Queixa: halos azuis na visão, tontura e manchas azul-pálido no casaco. Use Pistas e Hipótese [P] para remover Desvantagem!',
        allowEmergencyKit: true,
        choices,
        extraChoices,
      });
    }

    commitCondutaResult(roll, specId) {
      const sh = this.shift;
      const cd = sh.caseData;
      const p = this.player;
      if (cd.anxietyBlock && cd.anxietyPenaltyCount < 2) cd.anxietyPenaltyCount += 1;

      if (roll.isSuccess) {
        if (roll.isWide && roll.widePick === 'one_and_relief') {
          cd.deterioracao.current = Math.max(0, cd.deterioracao.current - 1);
          const cr = G.Cases.advanceConduta(sh, 1);
          this.ui.showToast(`Sucesso Amplo! Conduta ${cr.current}/${cr.max} e −1 Deterioração.`, true);
          if (cr.finished) this.onCaseFinished();
        } else {
          const amt = roll.isWide ? 2 : 1;
          const cr = G.Cases.advanceConduta(sh, amt);
          this.ui.showToast(
            cr.blockedAtCap
              ? `Conduta ${cr.current}/${cr.max} — último segmento bloqueado pela Hipótese Incompleta!`
              : `Conduta avançou para ${cr.current}/${cr.max}!`,
            true
          );
          if (cr.finished) this.onCaseFinished();
        }
        cd.lastFailedCondutaSpec = null;
      } else if (!roll.duplaChecagemUsed) {
        cd.lastFailedCondutaSpec = specId;
        const dr = G.Cases.advanceDeterioracao(sh, 1, p, true);
        if (dr.preventedByDom) {
          this.ui.showToast('Dom Olhar de Cabeceira evitou avanço de Deterioração!', true);
        } else {
          this.ui.showToast(
            dr.triggeredCrise
              ? '🚨 CRISE FINAL! Deterioração atingiu 6/6!'
              : `Falha na Conduta! Deterioração ${dr.current}/${dr.max}.`
          );
        }
      }
      G.RPG.recordJournal(p, {
        title: 'Conduta — Dona Célia',
        tag: `${roll.specName} ${roll.total}/${roll.target}`,
        kind: roll.isCrit ? 'crit' : roll.isSuccess ? 'ok' : 'fail',
        summary: `Conduta ${cd.conduta.current}/${cd.conduta.max} • Deterioração ${cd.deterioracao.current}/${cd.deterioracao.max}.`,
      });
      return { colapso: false };
    }

    onCaseFinished() {
      this.completeQuest('caso_celia');
      G.Cases.changeRep(this.shift, 1);
      if (this.shift.caseData.truthShared) {
        G.Cases.changeRep(this.shift, 1);
        this.ui.showToast('★ Transparência com Dona Célia rendeu +1 REP extra!', true);
      }
      setTimeout(() => {
        this.ui.startDialogue([
          {
            speaker: 'Envelope sem Remetente (Gancho Cap. 12.7)',
            portrait: this.player.presetId,
            text: 'No fundo da sua bolsa há uma etiqueta arrancada de um cilindro metálico: "ÍRIS-9 — LOTE 04 — TRANSFERÊNCIA AUTORIZADA • DESTINO: Hospital Santa Alvorada — Ala Norte".',
          },
        ]);
      }, 650);
    }

    openOtavioMenu() {
      const sh = this.shift;
      const ot = sh.clocks.otavio;
      const hasDoc = G.Cases.hasDocumentaryClue(sh);
      const canAdvance = hasDoc || sh.rep >= 8;

      this.ui.openSinalVitalTestDialogue({
        speaker: `Otávio Reis — Diretor (Acordo ${ot.acordo}/4 • Escalada ${ot.escalada}/4)`,
        portrait: 'npc_director',
        text: ot.resolved
          ? 'Otávio assinou a ordem suspendendo a limpeza de B-4 e liberou +2 SUP.'
          : hasDoc
          ? 'Sua Pista documental destravou o Traço Blindagem Institucional e concede Vantagem!'
          : 'Traço Blindagem Institucional: sem Pista Documental (F2/F3/F4/F5/F7), apelos genéricos não avançam Acordo!',
        choices: ot.resolved ? [] : [
          {
            specId: 'persuasao',
            nd: 16,
            targetLabel: 'Postura 16',
            tags: ['documento'],
            advantageSources: hasDoc ? ['Pista Documental'] : [],
            label: 'Negociar suspensão de B-4 com base em fatos',
            riskText: 'Falha: +1 Escalada (4/4 = fecha B-4!).',
            onCommit: (roll) => this.commitOtavioResult(roll, canAdvance),
          },
          {
            specId: 'lideranca',
            nd: 16,
            targetLabel: 'Postura 16',
            advantageSources: hasDoc ? ['Pista Documental'] : [],
            label: 'Exigir responsabilidade institucional e equipamentos',
            riskText: 'Falha: +1 Escalada.',
            onCommit: (roll) => this.commitOtavioResult(roll, canAdvance),
          },
        ],
      });
    }

    commitOtavioResult(roll, canAdvance) {
      const sh = this.shift;
      const ot = sh.clocks.otavio;
      if (roll.isSuccess) {
        if (!canAdvance) {
          G.RPG.recordJournal(this.player, { title: 'Otávio Reis', tag: `${roll.specName} ${roll.total}/16`, kind: 'fail', summary: 'Blindagem Institucional impediu avanço (falta Pista Documental).' });
          this.ui.showToast('Blindagem Institucional: Otávio sorri e pede provas documentais!');
          return { colapso: false };
        }
        ot.acordo = Math.min(ot.acordoMax, ot.acordo + (roll.isWide ? 2 : 1));
        G.RPG.recordJournal(this.player, { title: 'Otávio Reis', tag: `${roll.specName} ${roll.total}/16`, kind: roll.isCrit ? 'crit' : 'ok', summary: `Acordo avançou para ${ot.acordo}/4.` });
        if (ot.acordo >= ot.acordoMax) {
          ot.resolved = true;
          sh.clocks.limpezaB4.stopped = true;
          G.Cases.changeSup(sh, 2);
          this.ui.showToast('★ Acordo 4/4! Otávio suspendeu a limpeza de B-4 e liberou +2 SUP!', true);
        } else {
          this.ui.showToast(`Acordo com Otávio: ${ot.acordo}/4.`, true);
        }
      } else {
        ot.escalada = Math.min(ot.escaladaMax, ot.escalada + 1);
        G.RPG.recordJournal(this.player, { title: 'Otávio Reis', tag: `${roll.specName} ${roll.total}/16`, kind: 'fail', summary: `Escalada avançou para ${ot.escalada}/4.` });
        if (ot.escalada >= ot.escaladaMax) {
          ot.broke = true;
          sh.clocks.boato.danger = Math.min(sh.clocks.boato.dangerMax, sh.clocks.boato.danger + 1);
          this.ui.showToast('Escalada 4/4! Otávio encerrou a conversa (+1 Boato Público).');
        }
      }
      return { colapso: false };
    }

    openValdoMenu() {
      const sh = this.shift;
      const v = sh.clocks.valdo;
      this.ui.openSinalVitalTestDialogue({
        speaker: `Sr. Valdo — Pessoa em Crise (Calma ${v.calma}/4 • Escalada ${v.escalada}/4)`,
        portrait: 'npc_patient',
        text: v.resolved
          ? 'Sr. Valdo já está calmo e agradece pela transparência. Ele confirmou ter visto a caminhonete branca da Vetor Manutenção às 18h.'
          : 'Ele teme que o isolamento esconda algo sobre a mãe dele e tenta empurrar a divisória. Modelo de Cuidado (não é inimigo!):',
        choices: v.resolved ? [] : [
          {
            specId: 'psicologia',
            nd: 12,
            targetLabel: 'Defesa 12',
            tags: ['escuta'],
            label: 'Ouvir com distância respeitosa e validar o medo',
            riskText: 'Falha: +1 Escalada.',
            onCommit: (roll) => this.commitValdoResult(roll),
          },
          {
            specId: 'persuasao',
            nd: 12,
            targetLabel: 'Defesa 12',
            label: 'Explicar com verdade o que está sendo feito pela mãe dele',
            riskText: 'Falha: +1 Escalada.',
            onCommit: (roll) => this.commitValdoResult(roll),
          },
        ],
      });
    }

    commitValdoResult(roll) {
      const sh = this.shift;
      const v = sh.clocks.valdo;
      if (roll.isSuccess) {
        v.calma = Math.min(v.calmaMax, v.calma + (roll.isWide ? 2 : 1));
        G.RPG.recordJournal(this.player, { title: 'Sr. Valdo (Crise)', tag: `${roll.specName} ${roll.total}/12`, kind: roll.isCrit ? 'crit' : 'ok', summary: `Calma avançou para ${v.calma}/4.` });
        if (v.calma >= v.calmaMax) {
          v.resolved = true;
          const clue = G.Cases.addFullClue(
            sh,
            'Caminhonete da Vetor Manutenção',
            'Sr. Valdo viu uma caminhonete branca da Vetor descarregando tambores perto do subsolo às 18h.',
            { isDocumentary: false }
          );
          this.ui.showToast(`★ Calma 4/4! Nova pista obtida: ${clue.id}!`, true);
        } else {
          this.ui.showToast(`Sr. Valdo mais calmo (${v.calma}/4).`, true);
        }
      } else {
        v.escalada = Math.min(v.escaladaMax, v.escalada + 1);
        G.RPG.recordJournal(this.player, { title: 'Sr. Valdo (Crise)', tag: `${roll.specName} ${roll.total}/12`, kind: 'fail', summary: `Escalada avançou para ${v.escalada}/4.` });
        this.ui.showToast(`Escalada com Sr. Valdo: ${v.escalada}/4.`);
      }
      return { colapso: false };
    }

    executeInteraction(target) {
      if (!target) return;

      if (target.type === 'door') {
        const d = target.obj;
        d.state = d.state === 'open' ? 'closed' : 'open';
        G.audio.playDoor(false);
        return;
      }

      const id = target.obj.interactId;

      if (id === 'case_celia') {
        G.audio.playMonitorBeep();
        this.openCeliaMenu();
      } else if (id === 'talk_otavio') {
        G.audio.playClick();
        this.openOtavioMenu();
      } else if (id === 'talk_valdo') {
        G.audio.playClick();
        this.openValdoMenu();
      } else if (id === 'talk_sofia' || id === 'inspect_reception') {
        G.audio.playClick();
        const bo = this.shift.clocks.boato;
        this.ui.openSinalVitalTestDialogue({
          speaker: `Sofia (Recepção & Arquivo) • Boato Ctrl ${bo.progress}/4`,
          portrait: 'npc_reception',
          text: 'Alguém está filmando o saguão ao vivo! Você pode organizar a comunicação (Boato) ou checar a Ordem de Serviço (F5).',
          choices: bo.resolved ? [] : [
            {
              specId: 'lideranca',
              nd: 13,
              label: 'Organizar visitantes e conter o Boato Público',
              riskText: 'Falha: +1 Boato Público.',
              onCommit: (roll) => {
                if (roll.isSuccess) {
                  bo.progress = Math.min(bo.progressMax, bo.progress + (roll.isWide ? 2 : 1));
                  if (bo.progress >= bo.progressMax) bo.resolved = true;
                  this.flags.checkedReception = true;
                  if (this.flags.checkedTriage) this.completeQuest('recepcao_triagem');
                  G.RPG.recordJournal(this.player, { title: 'Recepção — Boato', tag: `${roll.specName} ${roll.total}/13`, kind: roll.isCrit ? 'crit' : 'ok', summary: `Controle do Boato: ${bo.progress}/4.` });
                  this.ui.showToast(`Controle do Boato: ${bo.progress}/4!`, true);
                } else {
                  bo.danger = Math.min(bo.dangerMax, bo.danger + 1);
                  G.RPG.recordJournal(this.player, { title: 'Recepção — Boato', tag: `${roll.specName} ${roll.total}/13`, kind: 'fail', summary: `Boato Público avançou (${bo.danger}/6).` });
                  this.ui.showToast(`Boato Público avançou (${bo.danger}/6).`);
                }
                return { colapso: false };
              },
            },
          ],
          extraChoices: !this.shift.usedSources.f5_ordem_servico
            ? [{ label: 'Fonte F5: Checar Ordem de Serviço (ND 14)', onSelect: () => this.openClueSource('f5_ordem_servico', () => { this.flags.checkedReception = true; if (this.flags.checkedTriage) this.completeQuest('recepcao_triagem'); }) }]
            : [],
        });
      } else if (id === 'inspect_triage') {
        G.audio.playMonitorBeep();
        this.ui.openSinalVitalTestDialogue({
          speaker: `Enf. Jana Lopes (Triagem) ${this.shift.janaCalmed ? '• Aliada Ativa' : '• Abalada'}`,
          portrait: 'nurse',
          text: this.shift.janaCalmed
            ? 'Jana está firme ao seu lado e pode oferecer Ajudar (Vantagem) 1x por turno!'
            : 'Jana começa Abalada após discussão com o turno anterior. Acolhê-la libera Ajudar (Vantagem) em seus testes!',
          choices: !this.shift.janaCalmed ? [
            {
              specId: 'psicologia',
              nd: 12,
              label: 'Acolher Jana sem culpá-la (libera Ajudar 1x/turno)',
              riskText: 'Falha: +1 Estresse.',
              onCommit: (roll) => {
                if (roll.isSuccess) {
                  this.shift.janaCalmed = true;
                  this.flags.checkedTriage = true;
                  if (this.flags.checkedReception) this.completeQuest('recepcao_triagem');
                  G.RPG.recordJournal(this.player, { title: 'Triagem — Enf. Jana', tag: `${roll.specName} ${roll.total}/12`, kind: roll.isCrit ? 'crit' : 'ok', summary: 'Jana acolhida: condição Abalado removida e Ajudar liberado.' });
                  this.ui.showToast('★ Jana não está mais Abalada! Ajudar (Vantagem) liberado.', true);
                } else {
                  G.RPG.recordJournal(this.player, { title: 'Triagem — Enf. Jana', tag: `${roll.specName} ${roll.total}/12`, kind: 'fail', summary: 'Conversa tensa na Triagem (+1 Estresse).' });
                  return { colapso: G.RPG.addStress(this.player, 1, true).colapso };
                }
                return { colapso: false };
              },
            },
          ] : [],
          extraChoices: !this.shift.usedSources.f2_triagem
            ? [{ label: 'Fonte F2: Cruzamento de Prontuários (ND 13)', onSelect: () => this.openClueSource('f2_triagem', () => { this.flags.checkedTriage = true; if (this.flags.checkedReception) this.completeQuest('recepcao_triagem'); }) }]
            : [],
        });
      } else if (id === 'talk_helena' || id === 'inspect_ward') {
        G.audio.playMonitorBeep();
        const extra = [];
        if (id === 'talk_helena' && !this.shift.martaMemoryUsed) {
          extra.push({
            label: '★ Traço Memória do Horizonte (1 Pista Parcial grátis)',
            onSelect: () => {
              this.shift.martaMemoryUsed = true;
              const res = G.Cases.addPartialClue(
                this.shift,
                'Dona Marta lembra de antigos dutos de pesquisa lacrados no acesso B-4.'
              );
              this.ui.showToast(`Memória do Horizonte: +1 Pista Parcial${res.mergedClue ? ' → +1 Completa!' : ''}`, true);
              this.ui.refreshVitals();
            },
          });
        }
        this.openSectorEncounter('enfermaria', () => {
          this.flags.checkedWard = true;
          if (this.flags.checkedSurgery && this.flags.checkedDelivery) this.completeQuest('enfermaria_cir');
        }, extra);
      } else if (id === 'talk_tech') {
        this.ui.startDialogue([
          {
            speaker: 'Téc. Eduardo',
            portrait: 'tech',
            text: 'Bem-vindo ao modo Sinal Vital! Visite Dona Célia no Isolamento 01, colete Pistas (F1–F8), abra a Folha de Caso [P] para Formular Hipótese e use [C] para ver suas 6 Defesas e 21 Especialidades.',
          },
          {
            speaker: 'Téc. Eduardo',
            portrait: 'tech',
            text: 'Dica: gaste 1 PD para Firmar (Vantagem antes de rolar) ou Refazer um dado! Bônus numéricos de itens não se acumulam (vale o maior).',
          },
        ]);
      } else if (id === 'talk_urgencia' || id === 'inspect_urgency') {
        G.audio.playMonitorBeep();
        this.openSectorEncounter('urgencia', () => {
          this.flags.checkedUrgency = true;
          if (this.flags.checkedStabilization) this.completeQuest('urgencia');
        });
      } else if (id === 'inspect_stabilization') {
        G.audio.playMonitorBeep();
        this.openSectorEncounter('estabilizacao', () => {
          this.flags.checkedStabilization = true;
          if (this.flags.checkedUrgency) this.completeQuest('urgencia');
        });
      } else if (id === 'inspect_tomography') {
        G.audio.playClick();
        this.openClueSource('f7_duto_b4', () => {
          this.flags.checkedImage = true;
          if (this.flags.checkedLab && this.flags.checkedPharmacy && this.flags.checkedDining) this.completeQuest('apoio_diag');
        });
      } else if (id === 'inspect_ultrasound') {
        G.audio.playClick();
        this.ui.openSinalVitalTestDialogue({
          speaker: 'Setor de Imagem • Ultrassonografia & Acesso B-4',
          portrait: this.player.presetId,
          text: 'Você pode abrir o Monitor de Ultrassom ou inspecionar o acesso técnico B-4 (F7) ligado aos dutos.',
          choices: [],
          extraChoices: [
            { label: 'Ver Monitor de Ultrassom', onSelect: () => { this.flags.checkedImage = true; this.ui.showUltrasoundModal(); if (this.flags.checkedLab && this.flags.checkedPharmacy && this.flags.checkedDining) this.completeQuest('apoio_diag'); } },
            ...(!this.shift.usedSources.f7_duto_b4 ? [{ label: 'Fonte F7: Inspecionar Duto B-4 (ND 14)', onSelect: () => this.openClueSource('f7_duto_b4', () => { this.flags.checkedImage = true; if (this.flags.checkedLab && this.flags.checkedPharmacy && this.flags.checkedDining) this.completeQuest('apoio_diag'); }) }] : []),
          ],
        });
      } else if (id === 'inspect_radiography') {
        G.audio.playClick();
        this.ui.openSinalVitalTestDialogue({
          speaker: 'Setor de Imagem • Radiografia & Acesso B-4',
          portrait: this.player.presetId,
          text: 'Você pode abrir o Negatoscópio de Raio-X ou inspecionar o acesso técnico B-4 (F7) atrás do painel.',
          choices: [],
          extraChoices: [
            { label: 'Ver Raio-X (Negatoscópio)', onSelect: () => { this.flags.checkedImage = true; this.ui.showXRayModal(); if (this.flags.checkedLab && this.flags.checkedPharmacy && this.flags.checkedDining) this.completeQuest('apoio_diag'); } },
            ...(!this.shift.usedSources.f7_duto_b4 ? [{ label: 'Fonte F7: Inspecionar Duto B-4 (ND 14)', onSelect: () => this.openClueSource('f7_duto_b4', () => { this.flags.checkedImage = true; if (this.flags.checkedLab && this.flags.checkedPharmacy && this.flags.checkedDining) this.completeQuest('apoio_diag'); }) }] : []),
          ],
        });
      } else if (id === 'inspect_lab') {
        G.audio.playClick();
        this.openClueSource('f4_laboratorio', () => {
          this.flags.checkedLab = true;
          if (this.flags.checkedImage && this.flags.checkedPharmacy && this.flags.checkedDining) this.completeQuest('apoio_diag');
        });
      } else if (id === 'inspect_pharmacy') {
        G.audio.playPickup();
        const extra = [
          {
            label: 'Repor +2 SUP (avança 1 Turno Clínico)',
            onSelect: () => {
              G.Cases.changeSup(this.shift, 2);
              const evs = G.Cases.advanceClinicalTurn(this.shift, this.player);
              this.ui.showToast(`+2 SUP! ${evs.join(' • ')}`, true);
              this.ui.refreshVitals();
            },
          },
        ];
        this.ui.openSinalVitalTestDialogue({
          speaker: `Setor de Farmácia • SUP ${this.shift.sup}/6`,
          portrait: this.player.presetId,
          text: 'Você pode conferir os lotes/diário do turno (Fonte F3) ou negociar reposição de Suprimentos (SUP).',
          choices: [
            {
              specId: 'administracao',
              nd: 13,
              label: 'Negociar reposição de Suprimentos (1d4 SUP)',
              riskText: 'Falha: +1 SUP e +1 Limpeza B-4.',
              onCommit: (roll) => {
                if (roll.isSuccess) {
                  const g = G.RPG.rollDie(4);
                  G.Cases.changeSup(this.shift, g);
                  this.ui.showToast(`Reposição negociada: +${g} SUP!`, true);
                } else {
                  G.Cases.changeSup(this.shift, 1);
                  if (!this.shift.clocks.limpezaB4.stopped) this.shift.clocks.limpezaB4.current = Math.min(4, this.shift.clocks.limpezaB4.current + 1);
                  this.ui.showToast('Apenas +1 SUP e burocracia acelerou limpeza B-4.');
                }
                return { colapso: false };
              },
            },
          ],
          extraChoices: [
            ...(!this.shift.usedSources.f3_farmacia ? [{ label: 'Fonte F3: Conferir Lotes & Diário (ND 13)', onSelect: () => this.openClueSource('f3_farmacia', () => { this.flags.checkedPharmacy = true; if (this.flags.checkedImage && this.flags.checkedLab && this.flags.checkedDining) this.completeQuest('apoio_diag'); }) }] : []),
            ...extra,
          ],
        });
      } else if (id === 'inspect_dining' || id === 'inspect_kitchen') {
        G.audio.playClick();
        this.openClueSource('f6_antonio', () => {
          this.flags.checkedDining = true;
          if (this.flags.checkedImage && this.flags.checkedLab && this.flags.checkedPharmacy) this.completeQuest('apoio_diag');
        });
      } else if (id === 'inspect_delivery') {
        G.audio.playPickup();
        this.openSectorEncounter('cirurgia_obst', () => {
          this.flags.checkedDelivery = true;
          if (this.flags.checkedSurgery && this.flags.checkedWard) this.completeQuest('enfermaria_cir');
        });
      } else if (id === 'inspect_surgery') {
        G.audio.playPickup();
        this.openSectorEncounter('cirurgia_obst', () => {
          this.flags.checkedSurgery = true;
          if (this.flags.checkedDelivery && this.flags.checkedWard) this.completeQuest('enfermaria_cir');
        });
      } else if (id === 'inspect_plaza') {
        G.audio.playClick();
        this.openSectorEncounter('pracinha', () => {
          this.flags.checkedPlaza = true;
          if (this.flags.checkedAmbulance) this.completeQuest('pracinha');
        });
      } else if (id === 'inspect_ambulance') {
        G.audio.playClick();
        this.openSectorEncounter('ambulancia', () => {
          this.flags.checkedAmbulance = true;
          if (this.flags.checkedPlaza) this.completeQuest('pracinha');
        });
      } else if (id === 'vending_coffee') {
        G.audio.playPickup();
        const rest = G.RPG.takeShortRest(this.player);
        this.player.stamina = this.player.maxStamina;
        this.addItemToHotbar('coffee');
        this.ui.refreshVitals();
        this.ui.showToast(rest.ok ? rest.msg + ' (+1 Café na mochila)' : 'Café Quente adicionado! Fôlego 100%.', true);
      } else if (id === 'wash_hands') {
        G.audio.playPickup();
        const fa = G.RPG.takeFirstAid(this.player);
        this.ui.refreshVitals();
        this.ui.showToast(fa.msg, fa.ok);
      }
    }

    getPendingObjectiveCoords() {
      const coords = [];
      const qMap = Object.fromEntries(this.quests.map((q) => [q.id, q.done]));
      if (!qMap.caso_celia) coords.push({ x: 4.5, y: 11.5 });
      if (!qMap.recepcao_triagem) {
        if (!this.flags.checkedReception) coords.push({ x: 27.0, y: 26.5 });
        if (!this.flags.checkedTriage) coords.push({ x: 28.0, y: 18.0 });
      }
      if (!qMap.pracinha) {
        if (!this.flags.checkedPlaza) coords.push({ x: 25.5, y: 34.5 });
        if (!this.flags.checkedAmbulance) coords.push({ x: 41.0, y: 33.5 });
      }
      if (!qMap.apoio_diag) {
        if (!this.flags.checkedImage) coords.push({ x: 16.5, y: 18.0 });
        if (!this.flags.checkedLab) coords.push({ x: 35.0, y: 18.0 });
        if (!this.flags.checkedPharmacy) coords.push({ x: 6.0, y: 18.0 });
        if (!this.flags.checkedDining) coords.push({ x: 7.0, y: 26.0 });
      }
      if (!qMap.enfermaria_cir) {
        if (!this.flags.checkedWard) coords.push({ x: 16.5, y: 4.5 });
        if (!this.flags.checkedSurgery) coords.push({ x: 44.0, y: 4.5 });
        if (!this.flags.checkedDelivery) coords.push({ x: 37.0, y: 11.0 });
      }
      if (!qMap.urgencia) {
        if (!this.flags.checkedUrgency) coords.push({ x: 51.0, y: 18.0 });
        if (!this.flags.checkedStabilization) coords.push({ x: 43.5, y: 18.0 });
      }
      return coords;
    }

    loop(now) {
      const dt = Math.min(0.05, (now - this.lastFrameTime) / 1000);
      this.lastFrameTime = now;
      this.time += dt;

      this.update(dt);
      this.render();

      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
      this.ui.updateDialogue(dt);

      // Atualiza relógio do plantão
      this.shiftMinutes += dt * 0.6;
      const mins = Math.floor(this.shiftMinutes) % (24 * 60);
      const hh = String(Math.floor(mins / 60)).padStart(2, '0');
      const mm = String(mins % 60).padStart(2, '0');

      const room = this.map.getRoomAt(this.player.x, this.player.y);
      this.ui.updateTopBar(
        room ? `${room.name} • ${room.wing}` : 'Hospital Maria Grossa',
        `${hh}:${mm}`
      );

      this.particles.update(dt);
      const paused = this.ui.isDialogueOpen() || this.ui.isModalOpen();
      G.updateNPCs(this.npcs, dt, this.map, paused);

      if (this.started && !paused) {
        this.updatePlayerMovement(dt);
      } else {
        this.player.frame = 0;
      }

      // Câmera suave centrada no funcionário
      const { HALF_W, HALF_H } = G.sprites;
      const targetCamX = (this.player.x - this.player.y) * HALF_W;
      const targetCamY = (this.player.x + this.player.y) * HALF_H - 12;
      const lerp = 1 - Math.exp(-10 * dt);
      this.camX += (targetCamX - this.camX) * lerp;
      this.camY += (targetCamY - this.camY) * lerp;

      if (this.started) {
        this.nearestTarget = this.findNearestInteractive();
        this.ui.updatePrompt(this.nearestTarget ? this.nearestTarget.label : null);
        this.ui.refreshVitals();
        this.ui.renderMinimap();
      }
    }

    updatePlayerMovement(dt) {
      const p = this.player;
      if (p.speed <= 0) {
        p.isMoving = false;
        p.frame = 0;
        if (this.keys.has('w') || this.keys.has('a') || this.keys.has('s') || this.keys.has('d')) {
          this.keys.clear();
          if (p.rpg && p.rpg.riscoVital) this.ui.showRiscoVitalModal();
          else if (p.rpg && G.RPG.hasCondition(p.rpg, 'impedido')) {
            this.ui.showToast('Você está Impedido! Abra a Ficha [C] para Escapar.');
          }
        }
        return;
      }

      // Vetor de entrada em espaço de tela -> convertido para eixos isométricos (gx, gy)
      // Tela Cima (dy_scr < 0) => (-1, -1) em (gx, gy)
      // Tela Direita (dx_scr > 0) => (+1, -1) em (gx, gy)
      let scrX = 0;
      let scrY = 0;
      if (this.keys.has('w') || this.keys.has('arrowup') || this.touchDirs.up) scrY -= 1;
      if (this.keys.has('s') || this.keys.has('arrowdown') || this.touchDirs.down) scrY += 1;
      if (this.keys.has('a') || this.keys.has('arrowleft') || this.touchDirs.left) scrX -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright') || this.touchDirs.right) scrX += 1;

      let vx = 0;
      let vy = 0;

      if (scrX !== 0 || scrY !== 0) {
        // Teclado cancela caminho por clique
        p.path = [];
        p.pendingInteract = null;
        vx = scrX + scrY;
        vy = scrY - scrX;
      } else if (p.path.length > 0) {
        const next = p.path[0];
        const dx = next.x - p.x;
        const dy = next.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.12) {
          p.path.shift();
          if (p.path.length === 0 && p.pendingInteract) {
            const act = p.pendingInteract;
            p.pendingInteract = null;
            this.executeInteraction(act);
          }
        } else {
          vx = dx / dist;
          vy = dy / dist;
        }
      }

      const mag = Math.hypot(vx, vy);
      if (mag > 0.001) {
        vx /= mag;
        vy /= mag;
        const wantsSprint = this.keys.has('shift') || this.touchDirs.sprint;
        const canSprint = wantsSprint && p.stamina > 4;
        const speed = p.speed * (canSprint ? p.sprintMult : 1);

        if (canSprint) {
          p.stamina = Math.max(0, p.stamina - 28 * dt);
        } else {
          p.stamina = Math.min(p.maxStamina, p.stamina + 14 * dt);
        }

        // Abre automaticamente portas destrancadas fechadas bem à frente
        this.autoOpenNearbyDoor(p.x + vx * 0.55, p.y + vy * 0.55);

        const stepX = vx * speed * dt;
        const stepY = vy * speed * dt;

        // Resolução deslizante por eixo (nunca agarra nas paredes!)
        let moved = false;
        if (this.map.canStandAt(p.x + stepX, p.y, 0.22)) {
          p.x += stepX;
          moved = true;
        }
        if (this.map.canStandAt(p.x, p.y + stepY, 0.22)) {
          p.y += stepY;
          moved = true;
        }

        p.dir = G.vecToIsoDir(vx, vy);
        p.isMoving = moved;
        if (moved) {
          p.animTimer += dt * (canSprint ? 1.45 : 1);
          p.frame = Math.floor(p.animTimer * 7) % 2 === 0 ? 1 : 2;
          const room = this.map.getRoomAt(p.x, p.y);
          G.audio.playStep(room && room.outdoor);
        } else {
          p.frame = 0;
        }
      } else {
        p.isMoving = false;
        p.frame = 0;
        p.stamina = Math.min(p.maxStamina, p.stamina + 18 * dt);
      }
    }

    autoOpenNearbyDoor(nx, ny) {
      for (const d of this.map.doors) {
        if (d.state !== 'closed') continue;
        const dx = d.side === 'nw' ? d.x : d.x + 0.5;
        const dy = d.side === 'ne' ? d.y : d.y + 0.5;
        if (Math.hypot(nx - dx, ny - dy) < 0.72) {
          d.state = 'open';
          G.audio.playDoor(false);
        }
      }
    }

    // Ordenação topológica 2.5D isométrica (zero pop entre móveis 2x1/2x2, paredes e personagens)
    sortIsoDrawables(items) {
      const n = items.length;
      const visited = new Uint8Array(n); // 0 = unvisited, 1 = visiting, 2 = done
      const sorted = [];

      // Ordena previamente pela soma dos centros como desempate determinístico
      items.sort((a, b) => a.cx + a.cy - (b.cx + b.cy));

      const visit = (i) => {
        if (visited[i] === 2) return;
        if (visited[i] === 1) return; // quebra eventual ciclo
        visited[i] = 1;
        const a = items[i];
        for (let j = 0; j < n; j++) {
          if (i === j || visited[j] === 2) continue;
          const b = items[j];
          // Ignora pares que não se sobrepõem em tela (mais rápido e evita ciclos falsos)
          if (b.sx1 <= a.sx0 || b.sx0 >= a.sx1 || b.sy1 <= a.sy0 || b.sy0 >= a.sy1) continue;
          // b deve ser desenhado ANTES de a se b está atrás de a
          if (b.maxX <= a.minX + 0.002 || b.maxY <= a.minY + 0.002) {
            if (!(b.minX >= a.maxX - 0.002 || b.minY >= a.maxY - 0.002)) {
              visit(j);
            }
          }
        }
        visited[i] = 2;
        sorted.push(a);
      };

      for (let i = 0; i < n; i++) visit(i);
      return sorted;
    }

    render() {
      const bctx = this.bufCtx;
      const bw = this.bufCanvas.width;
      const bh = this.bufCanvas.height;
      const origin = this.getOrigin();

      // Fundo atmosférico
      bctx.fillStyle = '#0f161f';
      bctx.fillRect(0, 0, bw, bh);

      // 1. Piso Isométrico (ordem back-to-front x+y)
      for (let sum = 2; sum <= this.map.width + this.map.height; sum++) {
        for (let ix = 1; ix <= 58; ix++) {
          const iy = sum - ix;
          if (iy < 1 || iy > 38) continue;
          const t = this.map.tiles[iy]?.[ix];
          if (!t) continue;
          const scr = this.isoToScreen(ix + 0.5, iy + 0.5, origin);
          if (scr.x < -48 || scr.x > bw + 48 || scr.y < -36 || scr.y > bh + 36) continue;

          const tileSpr = G.sprites.getFloorTile(t.type, ix, iy);
          bctx.drawImage(tileSpr.canvas, scr.x - tileSpr.ax, scr.y - tileSpr.ay);
        }
      }

      // Marcador de tile sob o mouse e destino de caminhada
      if (this.hoverTile && this.map.inBounds(this.hoverTile.x, this.hoverTile.y)) {
        this.drawTileHighlight(bctx, this.hoverTile.x, this.hoverTile.y, origin, 'rgba(94, 234, 212, 0.35)');
      }
      if (this.player.path.length > 0) {
        const dest = this.player.path[this.player.path.length - 1];
        this.drawTileHighlight(bctx, Math.floor(dest.x), Math.floor(dest.y), origin, 'rgba(244, 197, 91, 0.6)');
      }

      // 2. Coleta todos os elementos 3D visíveis (paredes, portas, móveis, personagens, partículas)
      const drawables = [];
      const animStep = Math.floor(this.time * 2);
      const curRoom = this.map.getRoomAt(this.player.x, this.player.y);

      const isWallCutawayNW = (wx, wy) => {
        if (wx <= 2) return false;
        if (curRoom && !curRoom.outdoor && wx === curRoom.x1 + 1 && wy >= curRoom.y0 && wy <= curRoom.y1) return true;
        return (
          wx > this.player.x - 0.1 &&
          wx < this.player.x + 2.4 &&
          wy >= this.player.y - 1.2 &&
          wy <= this.player.y + 1.8
        );
      };

      const isWallCutawayNE = (wx, wy) => {
        if (wy <= 2) return false;
        if (curRoom && !curRoom.outdoor && wy === curRoom.y1 + 1 && wx >= curRoom.x0 && wx <= curRoom.x1) return true;
        return (
          wy > this.player.y - 0.1 &&
          wy < this.player.y + 2.4 &&
          wx >= this.player.x - 1.2 &&
          wx <= this.player.x + 1.8
        );
      };

      // Paredes NW
      for (const [k, w] of this.map.wallsNW.entries()) {
        const [wx, wy] = k.split(',').map(Number);
        const top = this.isoToScreen(wx, wy, origin);
        if (top.x < -40 || top.x > bw + 40 || top.y < -60 || top.y > bh + 60) continue;

        const spr = G.sprites.getWallSprite('nw', w.style, isWallCutawayNW(wx, wy));
        const dx = top.x - spr.ax;
        const dy = top.y - spr.ay;
        drawables.push({
          minX: wx - 0.06, maxX: wx + 0.06,
          minY: wy, maxY: wy + 1,
          cx: wx, cy: wy + 0.5,
          sx0: dx, sy0: dy, sx1: dx + spr.canvas.width, sy1: dy + spr.canvas.height,
          draw: () => bctx.drawImage(spr.canvas, dx, dy),
        });
      }

      // Paredes NE
      for (const [k, w] of this.map.wallsNE.entries()) {
        const [wx, wy] = k.split(',').map(Number);
        const top = this.isoToScreen(wx, wy, origin);
        if (top.x < -40 || top.x > bw + 40 || top.y < -60 || top.y > bh + 60) continue;

        const spr = G.sprites.getWallSprite('ne', w.style, isWallCutawayNE(wx, wy));
        const dx = top.x - spr.ax;
        const dy = top.y - spr.ay;
        drawables.push({
          minX: wx, maxX: wx + 1,
          minY: wy - 0.06, maxY: wy + 0.06,
          cx: wx + 0.5, cy: wy,
          sx0: dx, sy0: dy, sx1: dx + spr.canvas.width, sy1: dy + spr.canvas.height,
          draw: () => bctx.drawImage(spr.canvas, dx, dy),
        });
      }

      // Portas
      for (const d of this.map.doors) {
        const top = this.isoToScreen(d.x, d.y, origin);
        if (top.x < -40 || top.x > bw + 40 || top.y < -60 || top.y > bh + 60) continue;
        const cut = d.side === 'nw' ? isWallCutawayNW(d.x, d.y) : isWallCutawayNE(d.x, d.y);
        const spr = G.sprites.getDoorSprite(d.side, d.state, cut);
        const dx = top.x - spr.ax;
        const dy = top.y - spr.ay;
        drawables.push({
          minX: d.side === 'nw' ? d.x - 0.06 : d.x,
          maxX: d.side === 'nw' ? d.x + 0.06 : d.x + 1,
          minY: d.side === 'ne' ? d.y - 0.06 : d.y,
          maxY: d.side === 'ne' ? d.y + 0.06 : d.y + 1,
          cx: d.side === 'nw' ? d.x : d.x + 0.5,
          cy: d.side === 'ne' ? d.y : d.y + 0.5,
          sx0: dx, sy0: dy, sx1: dx + spr.canvas.width, sy1: dy + spr.canvas.height,
          draw: () => bctx.drawImage(spr.canvas, dx, dy),
        });
      }

      // Mobiliário & Itens
      for (const prop of this.map.props) {
        const cx = prop.x + prop.w / 2;
        const cy = prop.y + prop.h / 2;
        const scr = this.isoToScreen(cx, cy, origin);
        if (scr.x < -64 || scr.x > bw + 64 || scr.y < -64 || scr.y > bh + 64) continue;
        const spr = G.sprites.getPropSprite(prop.kind, animStep);
        const dx = scr.x - spr.ax;
        const dy = scr.y - spr.ay;
        drawables.push({
          minX: prop.x + 0.06,
          maxX: prop.x + prop.w - 0.06,
          minY: prop.y + 0.06,
          maxY: prop.y + prop.h - 0.06,
          cx,
          cy,
          sx0: dx, sy0: dy, sx1: dx + spr.canvas.width, sy1: dy + spr.canvas.height,
          draw: () => bctx.drawImage(spr.canvas, dx, dy),
        });
      }

      // NPCs
      for (const npc of this.npcs) {
        const scr = this.isoToScreen(npc.x, npc.y, origin);
        const spr = G.sprites.getCharacterSprite(npc.presetId, npc.dir, npc.frame, false);
        const dx = scr.x - spr.ax;
        const dy = scr.y - spr.ay;
        drawables.push({
          minX: npc.x - 0.22,
          maxX: npc.x + 0.22,
          minY: npc.y - 0.22,
          maxY: npc.y + 0.22,
          cx: npc.x,
          cy: npc.y,
          sx0: dx, sy0: dy, sx1: dx + spr.canvas.width, sy1: dy + spr.canvas.height,
          draw: () => bctx.drawImage(spr.canvas, dx, dy),
        });
      }

      // Jogador
      {
        const p = this.player;
        const scr = this.isoToScreen(p.x, p.y, origin);
        const spr = G.sprites.getCharacterSprite(p.presetId, p.dir, p.frame, p.flashlightOn);
        const dx = scr.x - spr.ax;
        const dy = scr.y - spr.ay;
        drawables.push({
          minX: p.x - 0.22,
          maxX: p.x + 0.22,
          minY: p.y - 0.22,
          maxY: p.y + 0.22,
          cx: p.x,
          cy: p.y,
          sx0: dx, sy0: dy, sx1: dx + spr.canvas.width, sy1: dy + spr.canvas.height,
          draw: () => bctx.drawImage(spr.canvas, dx, dy),
        });
      }

      // Partículas
      for (const pt of this.particles.items) {
        const scr = this.isoToScreen(pt.x, pt.y, origin);
        const py = Math.round(scr.y - pt.z * 14);
        drawables.push({
          minX: pt.x - 0.05, maxX: pt.x + 0.05,
          minY: pt.y - 0.05, maxY: pt.y + 0.05,
          cx: pt.x, cy: pt.y,
          sx0: scr.x, sy0: py, sx1: scr.x + pt.size, sy1: py + pt.size,
          draw: () => {
            bctx.fillStyle = pt.color;
            bctx.globalAlpha = Math.max(0.15, pt.life / pt.maxLife);
            bctx.fillRect(scr.x, py, pt.size, pt.size);
            bctx.globalAlpha = 1;
          },
        });
      }

      // Desenha ordenado
      const ordered = this.sortIsoDrawables(drawables);
      for (const d of ordered) d.draw();

      // 3. Iluminação Atmosférica & Lanterna (estilo Image 4 & 6)
      this.renderLighting(bctx, origin, bw, bh);

      // 4. Sobe o buffer pixel art para o canvas principal com Nearest-Neighbor!
      this.ctx.imageSmoothingEnabled = false;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.drawImage(this.bufCanvas, 0, 0, bw, bh, 0, 0, bw * this.zoom, bh * this.zoom);

      // 5. Placas nítidas dos setores sobre o canvas escalado (ativável via L / botão Nomes)
      if (this.showRoomLabels && this.started) {
        this.renderRoomLabels(origin);
      }
    }

    renderRoomLabels(origin) {
      const ctx = this.ctx;
      const LABELS = [
        { id: 'enf_pediatrica', text: 'ENF. PEDIÁTRICA (5)' },
        { id: 'enf_masculina', text: 'ENF. MASCULINA (5)' },
        { id: 'enf_feminina', text: 'ENF. FEMININA (5)' },
        { id: 'isolamento_1', text: 'ISOL. 01' },
        { id: 'isolamento_2', text: 'ISOL. 02' },
        { id: 'enf_cirurgica', text: 'ENF. CIRÚRGICA (5)' },
        { id: 'enf_obstetrica', text: 'ENF. OBSTÉTRICA (5)' },
        { id: 'cirurgia_1', text: 'CIRURGIA 01' },
        { id: 'cirurgia_2', text: 'CIRURGIA 02' },
        { id: 'cirurgia_3', text: 'CIRURGIA 03' },
        { id: 'sala_parto', text: 'SALA DE PARTO' },
        { id: 'pre_parto', text: 'PRÉ-PARTO (3)' },
        { id: 'apoio_cme', text: 'CME' },
        { id: 'farmacia', text: 'FARMÁCIA' },
        { id: 'tomografia', text: 'TOMOGRAFIA' },
        { id: 'radiografia', text: 'RADIOGRAFIA' },
        { id: 'ultrassom', text: 'ULTRASSOM' },
        { id: 'triagem', text: 'TRIAGEM' },
        { id: 'laboratorio', text: 'LABORATÓRIO' },
        { id: 'estabilizacao', text: 'ESTABILIZAÇÃO (2)' },
        { id: 'urg_masculina', text: 'URGÊNCIA MASC (5)' },
        { id: 'urg_feminina', text: 'URGÊNCIA FEM (5)' },
        { id: 'refeitorio', text: 'REFEITÓRIO' },
        { id: 'cozinha', text: 'COZINHA' },
        { id: 'recepcao', text: 'RECEPÇÃO' },
        { id: 'pronto_atend', text: 'PRONTO ATEND.' },
        { id: 'plaza', text: 'PRACINHA' },
        { id: 'parking_west', text: 'ESTACIONAMENTO' },
        { id: 'parking_east', text: 'AMBULÂNCIAS' },
      ];

      ctx.save();
      ctx.font = 'bold 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const l of LABELS) {
        const room = G.ROOMS.find((r) => r.id === l.id);
        if (!room) continue;
        const cx = (room.x0 + room.x1 + 1) * 0.5;
        const cy = (room.y0 + room.y1 + 1) * 0.5;
        const bs = this.isoToScreen(cx, cy, origin);
        const sx = Math.round(bs.x * this.zoom);
        const sy = Math.round((bs.y - 6) * this.zoom);
        if (sx < -40 || sx > this.canvas.width + 40 || sy < 40 || sy > this.canvas.height - 60) continue;

        const tw = Math.ceil(ctx.measureText(l.text).width) + 10;
        const th = 16;
        ctx.fillStyle = 'rgba(13, 18, 26, 0.78)';
        ctx.fillRect(sx - tw * 0.5, sy - th * 0.5, tw, th);
        ctx.strokeStyle = 'rgba(63, 184, 175, 0.65)';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - tw * 0.5 + 0.5, sy - th * 0.5 + 0.5, tw - 1, th - 1);
        ctx.fillStyle = '#edf2f7';
        ctx.fillText(l.text, sx, sy + 0.5);
      }
      ctx.restore();
    }

    drawTileHighlight(ctx, tx, ty, origin, color) {
      const top = this.isoToScreen(tx, ty, origin);
      const { HALF_W, HALF_H, TILE_H } = G.sprites;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y + 1);
      ctx.lineTo(top.x + HALF_W - 1, top.y + HALF_H);
      ctx.lineTo(top.x, top.y + TILE_H - 1);
      ctx.lineTo(top.x - HALF_W + 1, top.y + HALF_H);
      ctx.closePath();
      ctx.stroke();
    }

    renderLighting(bctx, origin, bw, bh) {
      // Penumbra noturna suave na área externa (Pracinha e Estacionamento), recortada pelos postes e entrada
      const lctx = this.lightCtx;
      lctx.clearRect(0, 0, bw, bh);

      const pN = this.isoToScreen(1, 30, origin);
      const pE = this.isoToScreen(59, 30, origin);
      const pS = this.isoToScreen(59, 39, origin);
      const pW = this.isoToScreen(1, 39, origin);

      lctx.save();
      lctx.fillStyle = 'rgba(10, 18, 34, 0.34)';
      lctx.beginPath();
      lctx.moveTo(pN.x, pN.y);
      lctx.lineTo(pE.x, pE.y);
      lctx.lineTo(pS.x, pS.y + 4);
      lctx.lineTo(pW.x, pW.y + 4);
      lctx.closePath();
      lctx.fill();

      lctx.globalCompositeOperation = 'destination-out';
      const cutLight = (wx, wy, rad) => {
        const s = this.isoToScreen(wx, wy, origin);
        const g = lctx.createRadialGradient(s.x, s.y - 6, 2, s.x, s.y - 6, rad);
        g.addColorStop(0, 'rgba(0,0,0,0.95)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lctx.fillStyle = g;
        lctx.beginPath();
        lctx.arc(s.x, s.y - 6, rad, 0, Math.PI * 2);
        lctx.fill();
      };

      // Postes de luz, entrada central e ambulância
      cutLight(28.5, 30.5, 76);
      cutLight(27.5, 31.5, 60);
      cutLight(30.5, 31.5, 60);
      cutLight(27.5, 36.5, 56);
      cutLight(30.5, 36.5, 56);
      cutLight(6.5, 31.5, 55);
      cutLight(16.5, 31.5, 55);
      cutLight(42.5, 31.5, 55);
      cutLight(50.5, 31.5, 55);
      cutLight(41.0, 33.5, 52);

      if (this.player.flashlightOn) {
        const dirOffsets = { se: [1.4, 0], sw: [0, 1.4], ne: [0, -1.4], nw: [-1.4, 0] };
        const [ox, oy] = dirOffsets[this.player.dir] || [1.2, 0];
        cutLight(this.player.x, this.player.y, 44);
        cutLight(this.player.x + ox, this.player.y + oy, 64);
      }

      lctx.restore();
      bctx.drawImage(this.lightCanvas, 0, 0);

      // Brilho suave das fontes de luz quentes e clínicas (Image 4)
      bctx.save();
      bctx.globalCompositeOperation = 'lighter';
      for (const l of this.map.lights) {
        const s = this.isoToScreen(l.x, l.y, origin);
        const pxR = l.r * 16;
        if (s.x < -pxR || s.x > bw + pxR || s.y < -pxR || s.y > bh + pxR) continue;
        const g = bctx.createRadialGradient(s.x, s.y - 10, 2, s.x, s.y - 10, pxR);
        g.addColorStop(0, l.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(s.x, s.y - 10, pxR, 0, Math.PI * 2);
        bctx.fill();
      }

      // Brilho alternado da sirene da ambulância
      const ambScr = this.isoToScreen(41.0, 33.5, origin);
      const sirenColor = Math.floor(this.time * 2) % 2 === 0
        ? 'rgba(255, 65, 85, 0.24)'
        : 'rgba(65, 185, 255, 0.24)';
      const sg = bctx.createRadialGradient(ambScr.x, ambScr.y - 12, 2, ambScr.x, ambScr.y - 12, 42);
      sg.addColorStop(0, sirenColor);
      sg.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = sg;
      bctx.beginPath();
      bctx.arc(ambScr.x, ambScr.y - 12, 42, 0, Math.PI * 2);
      bctx.fill();

      if (this.player.flashlightOn) {
        const dirOffsets = { se: [1.1, 0], sw: [0, 1.1], ne: [0, -1.1], nw: [-1.1, 0] };
        const [ox, oy] = dirOffsets[this.player.dir] || [1, 0];
        const fs = this.isoToScreen(this.player.x + ox, this.player.y + oy, origin);
        const fg = bctx.createRadialGradient(fs.x, fs.y - 8, 2, fs.x, fs.y - 8, 56);
        fg.addColorStop(0, 'rgba(255, 238, 155, 0.26)');
        fg.addColorStop(1, 'rgba(0,0,0,0)');
        bctx.fillStyle = fg;
        bctx.beginPath();
        bctx.arc(fs.x, fs.y - 8, 56, 0, Math.PI * 2);
        bctx.fill();
      }
      bctx.restore();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    G.engine = new HospitalEngine();
  });
})(window);
