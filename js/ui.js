/* ==========================================================================
   Interface de Usuário — SINAL VITAL (Edição 1.0) • Hospital Maria Grossa
   Criação completa, HUD PV/Estresse/PD/REP/SUP, Relógios, Pistas, Hipóteses,
   Dados 2d20 com Refazer (PD), Mãos Firmes, Ficha de 6 Defesas e Folha de Caso.
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  class GameUI {
    constructor(game) {
      this.game = game;
      this.selectedPreset = 'helena';
      this.buildConfig = this.clonePreset('helena');
      this.dialogueQueue = [];
      this.currentLine = null;
      this.typeIndex = 0;
      this.typeTimer = 0;
      this.minimapVisible = true;
      this.diceState = null;
      this.activeCaseTab = 'case';
      this.modalKind = null; // 'sheet' | 'case' | 'help' | 'xray' | 'us' | 'collapse' | 'risco'
      this.tactics = { useFirmar: false, useSup: false, useHelp: false, useEmergencyKit: false };

      this.el = {
        wingIndicator: document.getElementById('wing-indicator'),
        shiftClock: document.getElementById('shift-clock'),
        repText: document.getElementById('rep-text'),
        supText: document.getElementById('sup-text'),
        questProgress: document.getElementById('quest-progress'),
        hudLeft: document.getElementById('hud-left'),
        hudRight: document.getElementById('hud-right'),
        hudHotbar: document.getElementById('hud-hotbar'),
        hudPortrait: document.getElementById('hud-portrait'),
        hudCharName: document.getElementById('hud-char-name'),
        hudCharRole: document.getElementById('hud-char-role'),
        hudLevelTag: document.getElementById('hud-level-tag'),
        hudHpText: document.getElementById('hud-hp-text'),
        hudPdText: document.getElementById('hud-pd-text'),
        hudHearts: document.getElementById('hud-hearts'),
        hudStamina: document.getElementById('hud-stamina-bar'),
        hudStressBar: document.getElementById('hud-stress-bar'),
        hudStressText: document.getElementById('hud-stress-text'),
        hudResText: document.getElementById('hud-res-text'),
        hudCondBadges: document.getElementById('hud-cond-badges'),
        hudXpBar: document.getElementById('hud-xp-bar'),
        hudCaseSummary: document.getElementById('hud-case-summary'),
        hudCaseTurn: document.getElementById('hud-case-turn'),
        hudCondutaMini: document.getElementById('hud-conduta-mini'),
        hudDetMini: document.getElementById('hud-det-mini'),
        hudCluesMini: document.getElementById('hud-clues-mini'),
        sheetPtsBadge: document.getElementById('sheet-pts-badge'),
        questList: document.getElementById('quest-list'),
        hotbarSlots: document.getElementById('hotbar-slots'),
        activeItemName: document.getElementById('active-item-name'),
        minimapCanvas: document.getElementById('minimap-canvas'),
        interactPrompt: document.getElementById('interact-prompt'),
        interactLabel: document.getElementById('interact-label'),
        dialogueBox: document.getElementById('dialogue-box'),
        dialoguePortrait: document.getElementById('dialogue-portrait'),
        dialogueSpeaker: document.getElementById('dialogue-speaker'),
        dialogueText: document.getElementById('dialogue-text'),
        dialogueTactics: document.getElementById('dialogue-tactics'),
        dialogueChoices: document.getElementById('dialogue-choices'),
        dialogueHint: document.getElementById('dialogue-hint'),
        toastContainer: document.getElementById('toast-container'),
        titleOverlay: document.getElementById('title-overlay'),
        roleGrid: document.getElementById('role-grid'),
        svNameInput: document.getElementById('sv-name-input'),
        svToneSelect: document.getElementById('sv-tone-select'),
        svFuncSelect: document.getElementById('sv-func-select'),
        svFuncAttrSelect: document.getElementById('sv-func-attr-select'),
        svOriginSelect: document.getElementById('sv-origin-select'),
        svFuncExtraWrap: document.getElementById('sv-func-extra-wrap'),
        svFuncExtraSelect: document.getElementById('sv-func-extra-select'),
        creationAttrGrid: document.getElementById('creation-attr-grid'),
        creationDerivedPreview: document.getElementById('creation-derived-preview'),
        creationDefensesPreview: document.getElementById('creation-defenses-preview'),
        svEquipCount: document.getElementById('sv-equip-count'),
        svEquipGrid: document.getElementById('sv-equip-grid'),
        svConvictionInput: document.getElementById('sv-conviction-input'),
        svTensionInput: document.getElementById('sv-tension-input'),
        svBondInput: document.getElementById('sv-bond-input'),
        infoModal: document.getElementById('info-modal'),
        infoTitle: document.getElementById('info-modal-title'),
        infoBody: document.getElementById('info-modal-body'),
        diceOverlay: document.getElementById('dice-overlay'),
        diceTitle: document.getElementById('dice-title'),
        diceModeTag: document.getElementById('dice-mode-tag'),
        diceFace: document.getElementById('dice-face'),
        diceFace2: document.getElementById('dice-face-2'),
        diceFormula: document.getElementById('dice-formula'),
        diceOutcome: document.getElementById('dice-outcome'),
        diceNarrative: document.getElementById('dice-narrative'),
        diceRewards: document.getElementById('dice-rewards'),
        diceActions: document.getElementById('dice-actions'),
        btnDiceContinue: document.getElementById('btn-dice-continue'),
        touchControls: document.getElementById('touch-controls'),
      };

      this.bindEvents();
      this.initCreationForm();
      this.renderRoleSelection();
      this.renderCreationBuilder();
    }

    clonePreset(key) {
      const p = (G.RPG && G.RPG.PRESET_BUILDS[key]) || G.RPG.PRESET_BUILDS.helena;
      return {
        presetKey: p.presetKey,
        name: p.name,
        funcId: p.funcId,
        funcBonusAttr: p.funcBonusAttr,
        funcExtraSpec: p.funcExtraSpec,
        originId: p.originId,
        baseAttrs: { ...p.baseAttrs },
        equipments: p.equipments.slice(),
        tone: p.tone || 'esperancoso',
        spriteId: p.spriteId,
        roleLabel: p.roleLabel,
        conviction: p.conviction,
        tension: p.tension,
        bond: p.bond,
      };
    }

    bindEvents() {
      document.getElementById('btn-start-game').addEventListener('click', () => {
        G.audio.ensureContext();
        G.audio.playPickup();
        this.startSelectedRole();
      });

      document.getElementById('btn-sound-toggle').addEventListener('click', (e) => {
        const on = G.audio.toggle();
        e.currentTarget.textContent = on ? 'Som: ON' : 'Som: OFF';
      });

      const caseBtn = document.getElementById('btn-case');
      if (caseBtn) {
        caseBtn.addEventListener('click', () => {
          if (!this.game.started || this.isDiceOpen()) return;
          G.audio.playClick();
          this.showCaseModal('case');
        });
      }

      if (this.el.hudCaseSummary) {
        this.el.hudCaseSummary.addEventListener('click', () => {
          if (!this.game.started || this.isDiceOpen()) return;
          G.audio.playClick();
          this.showCaseModal('case');
        });
      }

      const sheetBtn = document.getElementById('btn-sheet');
      if (sheetBtn) {
        sheetBtn.addEventListener('click', () => {
          if (!this.game.started || this.isDiceOpen()) return;
          G.audio.playClick();
          this.showCharacterSheetModal();
        });
      }

      if (this.el.btnDiceContinue) {
        this.el.btnDiceContinue.addEventListener('click', () => {
          this.advanceDiceOverlay(true);
        });
      }
      if (this.el.diceOverlay) {
        this.el.diceOverlay.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          if (this.diceState && !this.diceState.done) this.finishDiceAnimation();
        });
      }

      const labelsBtn = document.getElementById('btn-labels-toggle');
      if (labelsBtn) {
        labelsBtn.classList.toggle('is-active', this.game.showRoomLabels);
        labelsBtn.addEventListener('click', () => {
          const active = this.game.toggleRoomLabels();
          labelsBtn.classList.toggle('is-active', active);
          G.audio.playClick();
        });
      }

      document.getElementById('btn-minimap-toggle').addEventListener('click', () => this.toggleMinimap());
      document.getElementById('btn-zoom-in').addEventListener('click', () => { this.game.adjustZoom(1); G.audio.playClick(); });
      document.getElementById('btn-zoom-out').addEventListener('click', () => { this.game.adjustZoom(-1); G.audio.playClick(); });
      document.getElementById('btn-help').addEventListener('click', () => { G.audio.playClick(); this.showHelpModal(); });

      document.getElementById('btn-close-info').addEventListener('click', () => {
        if (this.modalKind === 'collapse' || this.modalKind === 'risco') return; // Exige escolha narrativa/regra de ouro
        G.audio.playClick();
        this.hideInfoModal();
      });

      this.el.infoModal.addEventListener('click', (e) => {
        if (e.target === this.el.infoModal && this.modalKind !== 'collapse' && this.modalKind !== 'risco') {
          G.audio.playClick();
          this.hideInfoModal();
        }
      });

      const mm = this.el.minimapCanvas;
      const minimapToTile = (e) => {
        const rect = mm.getBoundingClientRect();
        const scaleX = mm.width / Math.max(1, rect.width);
        const scaleY = mm.height / Math.max(1, rect.height);
        return {
          x: Math.floor(((e.clientX - rect.left) * scaleX - 2) / 3),
          y: Math.floor(((e.clientY - rect.top) * scaleY - 7) / 3),
        };
      };
      mm.addEventListener('mousemove', (e) => {
        if (!this.game.started) return;
        const t = minimapToTile(e);
        const room = this.game.map.inBounds(t.x, t.y) ? this.game.map.getRoomAt(t.x, t.y) : null;
        mm.title = room ? `Ir para: ${room.name}` : 'Planta do Hospital (clique para caminhar)';
        mm.style.cursor = room ? 'pointer' : 'default';
      });
      mm.addEventListener('click', (e) => {
        if (!this.game.started || this.isModalOpen() || this.isDialogueOpen()) return;
        G.audio.ensureContext();
        const t = minimapToTile(e);
        if (this.game.map.inBounds(t.x, t.y)) this.game.navigateToTile(t.x, t.y);
      });

      document.getElementById('btn-fullscreen').addEventListener('click', () => {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {});
        else document.exitFullscreen().catch(() => {});
      });

      document.getElementById('btn-toggle-quests').addEventListener('click', (e) => {
        this.el.questList.classList.toggle('collapsed');
        e.currentTarget.textContent = this.el.questList.classList.contains('collapsed') ? '▸' : '▾';
      });

      this.el.interactPrompt.addEventListener('click', () => this.game.triggerNearestInteraction());

      this.el.dialogueBox.addEventListener('click', (e) => {
        if (e.target.closest('button') || e.target.closest('label') || e.target.tagName === 'INPUT') return;
        this.advanceDialogue();
      });

      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
        this.el.touchControls.classList.remove('hidden');
      }
    }

    initCreationForm() {
      if (!G.RPG || !this.el.svFuncSelect) return;

      this.el.svToneSelect.innerHTML = Object.values(G.RPG.CAMPAIGN_TONES)
        .map((t) => `<option value="${t.id}">${t.name}</option>`)
        .join('');
      this.el.svFuncSelect.innerHTML = G.RPG.FUNCTION_ORDER
        .map((id) => `<option value="${id}">${G.RPG.FUNCTIONS[id].name}</option>`)
        .join('');
      this.el.svOriginSelect.innerHTML = G.RPG.ORIGIN_ORDER
        .map((id) => `<option value="${id}">${G.RPG.ORIGINS[id].name} (+1 ${G.RPG.ATTR_META[G.RPG.ORIGINS[id].bonusAttr].code})</option>`)
        .join('');

      this.el.svNameInput.addEventListener('input', (e) => {
        this.buildConfig.name = e.target.value.trim() || 'Plantonista';
      });
      this.el.svToneSelect.addEventListener('change', (e) => {
        this.buildConfig.tone = e.target.value;
      });
      this.el.svFuncSelect.addEventListener('change', (e) => {
        const f = G.RPG.FUNCTIONS[e.target.value];
        this.buildConfig.funcId = f.id;
        this.buildConfig.funcBonusAttr = f.bonusChoices[0];
        this.buildConfig.funcExtraSpec = f.defaultOptionalSpec || null;
        this.buildConfig.spriteId = f.spriteId;
        this.buildConfig.roleLabel = f.shortName;
        this.buildConfig.presetKey = null;
        this.renderCreationBuilder();
        this.game.previewRole(this.buildConfig);
      });
      this.el.svFuncAttrSelect.addEventListener('change', (e) => {
        this.buildConfig.funcBonusAttr = e.target.value;
        this.renderCreationBuilder();
      });
      this.el.svFuncExtraSelect.addEventListener('change', (e) => {
        this.buildConfig.funcExtraSpec = e.target.value;
        this.renderCreationBuilder();
      });
      this.el.svOriginSelect.addEventListener('change', (e) => {
        this.buildConfig.originId = e.target.value;
        this.buildConfig.presetKey = null;
        this.renderCreationBuilder();
      });
      this.el.svConvictionInput.addEventListener('input', (e) => { this.buildConfig.conviction = e.target.value; });
      this.el.svTensionInput.addEventListener('input', (e) => { this.buildConfig.tension = e.target.value; });
      this.el.svBondInput.addEventListener('input', (e) => { this.buildConfig.bond = e.target.value; });
    }

    renderRoleSelection() {
      if (!G.RPG) return;
      this.el.roleGrid.innerHTML = '';

      G.RPG.PRESET_ORDER.forEach((key) => {
        const p = G.RPG.PRESET_BUILDS[key];
        const func = G.RPG.FUNCTIONS[p.funcId];
        const card = document.createElement('div');
        card.className = `role-card ${this.selectedPreset === key ? 'selected' : ''}`;

        const cvs = document.createElement('canvas');
        cvs.width = 48;
        cvs.height = 48;
        G.sprites.drawPortrait(cvs, p.spriteId);

        const title = document.createElement('div');
        title.className = 'role-card-title';
        title.textContent = p.name.split(' ').slice(0, 2).join(' ');

        const sub = document.createElement('div');
        sub.className = 'role-card-sub';
        sub.textContent = func.shortName;

        const desc = document.createElement('div');
        desc.className = 'role-card-desc';
        desc.textContent = key === 'helena' ? 'Ficha oficial (Cap. 4.8)' : `Dom: ${func.dom.name}`;

        card.append(cvs, title, sub, desc);
        card.addEventListener('click', () => {
          G.audio.playClick();
          this.selectedPreset = key;
          this.buildConfig = this.clonePreset(key);
          this.renderRoleSelection();
          this.renderCreationBuilder();
          this.game.previewRole(this.buildConfig);
        });
        this.el.roleGrid.appendChild(card);
      });
    }

    renderCreationBuilder() {
      if (!G.RPG || !this.el.creationAttrGrid) return;
      const cfg = this.buildConfig;
      const func = G.RPG.FUNCTIONS[cfg.funcId];
      const origin = G.RPG.ORIGINS[cfg.originId];

      this.el.svNameInput.value = cfg.name;
      this.el.svToneSelect.value = cfg.tone;
      this.el.svFuncSelect.value = cfg.funcId;
      this.el.svOriginSelect.value = cfg.originId;
      this.el.svConvictionInput.value = cfg.conviction || '';
      this.el.svTensionInput.value = cfg.tension || '';
      this.el.svBondInput.value = cfg.bond || '';

      this.el.svFuncAttrSelect.innerHTML = func.bonusChoices
        .map((a) => `<option value="${a}">+1 ${G.RPG.ATTR_META[a].code} (${G.RPG.ATTR_META[a].name})</option>`)
        .join('');
      this.el.svFuncAttrSelect.value = cfg.funcBonusAttr;

      if (func.optionalSpecChoices && func.optionalSpecChoices.length > 0) {
        this.el.svFuncExtraWrap.classList.remove('hidden');
        this.el.svFuncExtraSelect.innerHTML = func.optionalSpecChoices
          .map((sp) => `<option value="${sp}">${G.RPG.SPECIALTIES[sp].name}</option>`)
          .join('');
        this.el.svFuncExtraSelect.value = cfg.funcExtraSpec || func.defaultOptionalSpec;
      } else {
        this.el.svFuncExtraWrap.classList.add('hidden');
      }

      // Constrói preview real via motor Sinal Vital!
      const previewRPG = G.RPG.createPlayerRPG(cfg);

      this.el.creationAttrGrid.innerHTML = '';
      for (const key of G.RPG.ATTR_ORDER) {
        const meta = G.RPG.ATTR_META[key];
        const baseVal = cfg.baseAttrs[key];
        const finalVal = previewRPG.attrs[key];
        const mod = G.RPG.getMod(finalVal);
        const bonusBits = [];
        if (cfg.funcBonusAttr === key) bonusBits.push('+1F');
        if (origin.bonusAttr === key) bonusBits.push('+1O');

        const card = document.createElement('div');
        card.className = 'attr-pill-card';
        card.title = meta.desc;

        const label = document.createElement('div');
        label.className = 'attr-pill-label';
        label.innerHTML = `<strong>${meta.code} ${bonusBits.length ? `<span class="attr-bonus-tag">${bonusBits.join(' ')}</span>` : ''}</strong><span>${meta.name}</span>`;

        const ctrl = document.createElement('div');
        ctrl.className = 'attr-pill-ctrl';

        const sel = document.createElement('select');
        sel.className = 'sv-swap-sel';
        sel.innerHTML = G.RPG.STANDARD_ARRAY
          .map((v) => `<option value="${v}" ${v === baseVal ? 'selected' : ''}>${v}</option>`)
          .join('');
        sel.addEventListener('change', () => {
          const newVal = Number(sel.value);
          const oldVal = cfg.baseAttrs[key];
          const swapKey = G.RPG.ATTR_ORDER.find((k) => k !== key && cfg.baseAttrs[k] === newVal);
          cfg.baseAttrs[key] = newVal;
          if (swapKey) cfg.baseAttrs[swapKey] = oldVal;
          G.audio.playClick();
          this.renderCreationBuilder();
        });

        const scoreEl = document.createElement('span');
        scoreEl.className = 'attr-score';
        scoreEl.textContent = finalVal;
        scoreEl.title = 'Valor final com bônus';

        const modEl = document.createElement('span');
        modEl.className = 'attr-mod';
        modEl.textContent = G.RPG.formatMod(mod);

        ctrl.append(sel, scoreEl, modEl);
        card.append(label, ctrl);
        this.el.creationAttrGrid.appendChild(card);
      }

      const d = previewRPG.derived;
      this.el.creationDerivedPreview.innerHTML =
        `<span>PV: <strong>${d.maxHp}</strong></span>` +
        `<span>Estresse Máx.: <strong>${d.maxStress}</strong></span>` +
        `<span>BT: <strong>+${d.bt}</strong></span>` +
        `<span>Iniciativa: <strong>${G.RPG.formatMod(d.initiative)}</strong></span>` +
        `<span>PD: <strong>2/3</strong></span>` +
        `<span>Especialidades: <strong>${previewRPG.trainedSpecs.length}</strong></span>`;

      this.el.creationDefensesPreview.innerHTML = G.RPG.DEFENSE_ORDER
        .map((defId) => `<div><strong>${d.defenses[defId].value}</strong><span>${G.RPG.DEFENSES_META[defId].name}</span></div>`)
        .join('');

      this.el.svEquipCount.textContent = `${cfg.equipments.length}/3`;
      this.el.svEquipGrid.innerHTML = '';
      for (const eqId of G.RPG.EQUIPMENT_ORDER) {
        const eq = G.RPG.EQUIPMENT[eqId];
        const selected = cfg.equipments.includes(eqId);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sv-equip-card ${selected ? 'selected' : ''}`;
        btn.innerHTML = `<div><strong>${selected ? '✔ ' : '□ '}${eq.name}</strong><span>${eq.desc}</span></div>`;
        btn.addEventListener('click', () => {
          G.audio.playClick();
          if (selected) {
            cfg.equipments = cfg.equipments.filter((id) => id !== eqId);
          } else if (cfg.equipments.length < 3) {
            cfg.equipments.push(eqId);
          } else {
            this.showToast('Limite máximo de 3 equipamentos extras (Cap. 4.7).');
            return;
          }
          this.renderCreationBuilder();
        });
        this.el.svEquipGrid.appendChild(btn);
      }
    }

    startSelectedRole() {
      this.el.titleOverlay.classList.add('hidden');
      this.el.hudLeft.classList.remove('hidden');
      this.el.hudRight.classList.toggle('hidden', !this.minimapVisible);
      this.el.hudHotbar.classList.remove('hidden');
      const finalCfg = JSON.parse(JSON.stringify(this.buildConfig));
      this.game.startGame(finalCfg);
      requestAnimationFrame(() => {
        if (this.game.player) G.sprites.drawPortrait(this.el.hudPortrait, this.game.player.presetId);
      });
    }

    toggleMinimap() {
      this.minimapVisible = !this.minimapVisible;
      if (!this.game.started) return;
      this.el.hudRight.classList.toggle('hidden', !this.minimapVisible);
      G.audio.playClick();
    }

    refreshAllHUD() {
      const p = this.game.player;
      if (!p) return;
      G.sprites.drawPortrait(this.el.hudPortrait, p.presetId);
      this.el.hudCharName.textContent = p.name;
      this.el.hudCharRole.textContent = p.role;
      this.refreshVitals();
      this.refreshQuests();
      this.refreshHotbar();
    }

    refreshVitals() {
      const p = this.game.player;
      const sh = this.game.shift;
      if (!p) return;

      let heartsHtml = '';
      for (let i = 0; i < p.maxHealth; i++) {
        heartsHtml += `<span class="heart-icon ${i < p.health ? '' : 'empty'}">♥</span>`;
      }
      if (this.el.hudHearts.innerHTML !== heartsHtml) this.el.hudHearts.innerHTML = heartsHtml;

      const pct = Math.max(0, Math.min(100, (p.stamina / p.maxStamina) * 100));
      this.el.hudStamina.style.width = `${pct.toFixed(0)}%`;

      if (p.rpg) {
        const rpg = p.rpg;
        this.el.hudLevelTag.textContent = `NV ${rpg.level} BT+${rpg.derived.bt}`;
        this.el.hudHpText.textContent = `PV ${p.hp}/${p.maxHp}`;
        this.el.hudPdText.textContent = `PD ${rpg.pd}/${rpg.maxPd}`;

        const sPct = Math.max(0, Math.min(100, (rpg.stress / rpg.derived.maxStress) * 100));
        this.el.hudStressBar.style.width = `${sPct.toFixed(0)}%`;
        this.el.hudStressText.textContent = `EST ${rpg.stress}/${rpg.derived.maxStress}`;

        const xpPct = Math.max(0, Math.min(100, (rpg.careerMarks / 3) * 100));
        this.el.hudXpBar.style.width = `${xpPct.toFixed(0)}%`;

        const conds = G.RPG.getConditionNames(rpg);
        const ferido = p.hp > 0 && p.hp <= Math.floor(p.maxHp / 2);
        let badgesHtml = '';
        if (ferido) badgesHtml += '<span class="cond-badge">Ferido</span>';
        conds.forEach((c) => {
          badgesHtml += `<span class="cond-badge ${c.id === 'incapacitado' ? 'crit' : ''}">${c.name}</span>`;
        });
        if (this.el.hudCondBadges.innerHTML !== badgesHtml) this.el.hudCondBadges.innerHTML = badgesHtml;

        const hasPending = rpg.pendingAdvancements && rpg.pendingAdvancements.length > 0;
        if (this.el.sheetPtsBadge) {
          if (hasPending) {
            this.el.sheetPtsBadge.textContent = `+${rpg.pendingAdvancements.length}`;
            this.el.sheetPtsBadge.classList.remove('hidden');
          } else {
            this.el.sheetPtsBadge.classList.add('hidden');
          }
        }
      }

      if (sh) {
        if (this.el.repText) this.el.repText.textContent = `REP ${sh.rep}`;
        if (this.el.supText) this.el.supText.textContent = `SUP ${sh.sup}`;
        if (this.el.hudResText) this.el.hudResText.textContent = `REP ${sh.rep} • SUP ${sh.sup}`;
        if (this.el.hudCaseTurn) this.el.hudCaseTurn.textContent = `T${sh.clinicalTurn}`;
        const cd = sh.caseData;
        if (this.el.hudCondutaMini) this.el.hudCondutaMini.textContent = `Cond. ${cd.conduta.current}/${cd.conduta.max}`;
        if (this.el.hudDetMini) {
          const inst = G.Cases.isPatientInstavel(sh) ? '!' : '';
          this.el.hudDetMini.textContent = `Det. ${cd.deterioracao.current}/${cd.deterioracao.max}${inst}`;
        }
        if (this.el.hudCluesMini) {
          const fc = G.Cases.getAvailableFullClues(sh).length;
          const pc = G.Cases.getActivePartialClues(sh).length;
          this.el.hudCluesMini.textContent = `Pistas ${fc}${pc ? `+${pc}½` : ''}`;
        }
      }
    }

    refreshQuests() {
      const quests = this.game.quests;
      const doneCount = quests.filter((q) => q.done).length;
      this.el.questProgress.textContent = `${doneCount}/${quests.length} Tarefas`;
      this.el.questList.innerHTML = '';
      for (const q of quests) {
        const li = document.createElement('li');
        li.className = `quest-item ${q.done ? 'done' : ''}`;
        li.innerHTML = `<span class="quest-box">${q.done ? '✔' : '□'}</span><span>${q.text}</span>`;
        this.el.questList.appendChild(li);
      }
    }

    refreshHotbar() {
      const p = this.game.player;
      if (!p) return;
      this.el.hotbarSlots.innerHTML = '';

      p.slots.forEach((slot, idx) => {
        const btn = document.createElement('div');
        const isSelected = p.selectedSlot === idx;
        const isFlashActive = slot && (slot.itemId === 'flashlight' || slot.itemId === 'kit_evacuacao') && p.flashlightOn;
        btn.className = `hotbar-slot ${isSelected ? 'selected' : ''} ${isFlashActive ? 'active-tool' : ''}`;

        const num = document.createElement('span');
        num.className = 'slot-num';
        num.textContent = idx + 1;
        btn.appendChild(num);

        if (slot) {
          const icon = G.sprites.getItemIcon(slot.itemId);
          const cvs = document.createElement('canvas');
          cvs.width = 16;
          cvs.height = 16;
          const ctx = cvs.getContext('2d');
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(icon, 0, 0);
          btn.appendChild(cvs);

          if (slot.count > 1) {
            const cnt = document.createElement('span');
            cnt.className = 'slot-count';
            cnt.textContent = slot.count;
            btn.appendChild(cnt);
          }

          const meta = G.ITEMS_META[slot.itemId];
          btn.title = meta ? `${meta.name}: ${meta.desc}` : slot.itemId;
        }

        btn.addEventListener('click', () => this.game.selectAndUseSlot(idx));
        this.el.hotbarSlots.appendChild(btn);
      });

      const active = p.slots[p.selectedSlot];
      const meta = active ? G.ITEMS_META[active.itemId] : null;
      this.el.activeItemName.textContent = meta ? meta.name : 'Mão Livre';
    }

    updateTopBar(wingName, clockText) {
      if (wingName && this.el.wingIndicator.textContent !== wingName) this.el.wingIndicator.textContent = wingName;
      if (clockText && this.el.shiftClock.textContent !== clockText) this.el.shiftClock.textContent = clockText;
    }

    updatePrompt(promptText) {
      if (!promptText || this.isDialogueOpen() || this.isModalOpen()) {
        this.el.interactPrompt.classList.add('hidden');
      } else {
        this.el.interactLabel.textContent = promptText;
        this.el.interactPrompt.classList.remove('hidden');
      }
    }

    showToast(msg, gold = false) {
      const div = document.createElement('div');
      div.className = `toast ${gold ? 'gold' : ''}`;
      div.textContent = msg;
      this.el.toastContainer.appendChild(div);
      setTimeout(() => div.remove(), 3600);
    }

    hideInfoModal() {
      this.el.infoModal.classList.add('hidden');
      this.modalKind = null;
    }

    isDialogueOpen() { return !this.el.dialogueBox.classList.contains('hidden'); }
    isDiceOpen() { return !!(this.el.diceOverlay && !this.el.diceOverlay.classList.contains('hidden')); }
    isModalOpen() {
      return !this.el.infoModal.classList.contains('hidden') || !this.el.titleOverlay.classList.contains('hidden') || this.isDiceOpen();
    }

    closeModals() {
      if (this.isDiceOpen()) {
        this.advanceDiceOverlay(false);
        return true;
      }
      if (!this.el.infoModal.classList.contains('hidden')) {
        if (this.modalKind === 'collapse' || this.modalKind === 'risco') return true;
        this.hideInfoModal();
        return true;
      }
      return false;
    }

    closeDialogue() {
      if (this.isDialogueOpen()) {
        this.dialogueQueue = [];
        this.currentLine = null;
        this.el.dialogueTactics.classList.add('hidden');
        this.el.dialogueBox.classList.add('hidden');
        return true;
      }
      return false;
    }

    startDialogue(lines) {
      this.dialogueQueue = lines.slice();
      this.el.dialogueTactics.classList.add('hidden');
      this.nextDialogueLine();
    }

    nextDialogueLine() {
      this.el.dialogueChoices.innerHTML = '';
      this.el.dialogueTactics.classList.add('hidden');
      if (this.dialogueQueue.length === 0) {
        this.currentLine = null;
        this.el.dialogueBox.classList.add('hidden');
        return;
      }
      this.currentLine = this.dialogueQueue.shift();
      this.typeIndex = 0;
      this.typeTimer = 0;

      this.el.dialogueSpeaker.textContent = this.currentLine.speaker;
      this.el.dialogueText.textContent = '';
      G.sprites.drawPortrait(this.el.dialoguePortrait, this.currentLine.portrait || this.game.player.presetId);

      if (this.currentLine.renderTactics) {
        this.currentLine.renderTactics(this.el.dialogueTactics);
        this.el.dialogueTactics.classList.remove('hidden');
      }

      if (this.currentLine.choices) {
        this.el.dialogueHint.classList.add('hidden');
        this.currentLine.choices.forEach((ch) => {
          const btn = document.createElement('button');
          btn.className = ch.className || 'pixel-btn';
          if (ch.html) btn.innerHTML = ch.html;
          else btn.textContent = ch.label;
          btn.disabled = !!ch.disabled;
          btn.addEventListener('click', () => {
            if (btn.disabled) return;
            G.audio.playClick();
            this.dialogueQueue = [];
            this.currentLine = null;
            this.el.dialogueTactics.classList.add('hidden');
            this.el.dialogueBox.classList.add('hidden');
            ch.onSelect();
          });
          this.el.dialogueChoices.appendChild(btn);
        });
      } else {
        this.el.dialogueHint.classList.remove('hidden');
      }
      this.el.dialogueBox.classList.remove('hidden');
    }

    // Diálogo tático oficial SINAL VITAL (toggles pré-rolagem + Especialidades + BT + risco anunciado)
    openSinalVitalTestDialogue(opts) {
      const p = this.game.player;
      const sh = this.game.shift;
      const rpg = p.rpg;
      this.tactics = { useFirmar: false, useSup: false, useHelp: false, useEmergencyKit: false };

      const canHelp = (sh.janaCalmed && !sh.janaHelpUsedThisTurn) || sh.allyHelpActive;
      const helpLabel = sh.allyHelpActive ? (sh.allyHelpLabel || 'Ajudar') : 'Ajudar (Enf. Jana)';
      const canSup = sh.sup > 0 && sh.sceneSupSpent < 2;
      const canPD = rpg.pd > 0;
      const hasEmKit = rpg.emergencyKitCharged && opts.allowEmergencyKit;

      const buildChoices = () => {
        const list = (opts.choices || []).map((ch) => {
          const sp = ch.specId ? G.RPG.SPECIALTIES[ch.specId] : null;
          const b = ch.specId ? G.RPG.getSpecialtyBonus(rpg, ch.specId, ch.attr) : { attrKey: ch.attr || 'int', mod: G.RPG.getMod(rpg.attrs[ch.attr || 'int']), bt: 0, total: G.RPG.getMod(rpg.attrs[ch.attr || 'int']), trained: false };
          const eq = G.RPG.getApplicableEquipment(p, { specId: ch.specId, tags: ch.tags || [] });
          const totalBonus = b.total + eq.bonus + (ch.extraBonus || 0);
          const spName = sp ? sp.name : G.RPG.ATTR_META[b.attrKey].name;
          const btStr = b.trained ? `BT+${b.bt}` : 's/ treino';
          const eqStr = eq.bonus > 0 ? ` • +${eq.bonus} ${eq.bonusSource}` : '';
          const riskStr = ch.riskText ? `<div style="font-size:9px;color:#fda4af;margin-top:2px;">${escapeHtml(ch.riskText)}</div>` : '';
          const targetTxt = ch.targetLabel || `ND ${ch.nd || 13}`;

          return {
            className: 'pixel-btn rpg-choice-btn',
            html: `<span><span class="choice-tag">[${escapeHtml(spName)} ${G.RPG.formatMod(totalBonus)}]</span> ${escapeHtml(ch.label)} <span style="color:#9eb1c7;font-size:9px;">(${btStr}${eqStr})</span>${riskStr}</span><span class="choice-dc">${escapeHtml(targetTxt)}</span>`,
            onSelect: () => {
              const spec = {
                title: ch.title || opts.speaker,
                specId: ch.specId,
                attr: ch.attr,
                nd: ch.nd || 13,
                targetLabel: targetTxt,
                tags: ch.tags || [],
                riskText: ch.riskText,
                extraBonus: ch.extraBonus || 0,
                extraLabel: ch.extraLabel || null,
                advantageSources: ch.advantageSources || [],
                disadvantageSources: ch.disadvantageSources || [],
                useFirmar: this.tactics.useFirmar && rpg.pd > 0,
                useSup: this.tactics.useSup && sh.sup > 0 && sh.sceneSupSpent < 2,
                useHelp: this.tactics.useHelp && canHelp,
                helpLabel,
                useEmergencyKit: this.tactics.useEmergencyKit && rpg.emergencyKitCharged && ['medicina', 'enfermagem', 'primeiros_socorros'].includes(ch.specId),
              };
              // Consome recursos pré-rolagem (declarados antes de rolar, conforme manual!)
              if (spec.useFirmar) G.RPG.spendPD(p, 1);
              if (spec.useSup) G.Cases.spendResource(sh, 'sup', p, true);
              if (spec.useHelp) {
                if (sh.allyHelpActive) sh.allyHelpActive = false;
                else sh.janaHelpUsedThisTurn = true;
              }
              if (spec.useEmergencyKit) rpg.emergencyKitCharged = false;
              this.refreshVitals();

              this.playDiceRoll(spec, ch.onCommit, { wideChoice: !!ch.wideChoice });
            },
          };
        });

        (opts.extraChoices || []).forEach((ex) => list.push(ex));
        list.push({ label: opts.cancelLabel || 'Voltar depois', onSelect: () => {} });
        return list;
      };

      const renderTactics = (box) => {
        box.innerHTML = '';
        const makeToggle = (key, label, enabled) => {
          const el = document.createElement('label');
          el.className = `tactic-toggle ${this.tactics[key] ? 'active' : ''} ${!enabled ? 'disabled' : ''}`;
          el.innerHTML = `<input type="checkbox" ${this.tactics[key] ? 'checked' : ''} ${!enabled ? 'disabled' : ''}> <span>${label}</span>`;
          const inp = el.querySelector('input');
          inp.addEventListener('change', () => {
            if (!enabled) return;
            this.tactics[key] = inp.checked;
            G.audio.playClick();
            renderTactics(box);
          });
          box.appendChild(el);
        };
        makeToggle('useFirmar', `Firmar (1 PD → Vant.) [${rpg.pd}]`, canPD);
        makeToggle('useSup', `Material (1 SUP → Vant.) [${sh.sup}]`, canSup);
        if (canHelp) makeToggle('useHelp', `${helpLabel} (Vant.)`, true);
        if (hasEmKit) makeToggle('useEmergencyKit', 'Kit Emerg. (Vant. estabil.)', true);
      };

      this.startDialogue([
        {
          speaker: opts.speaker,
          portrait: opts.portrait || p.presetId,
          text: opts.text,
          renderTactics: (opts.choices && opts.choices.length > 0) ? renderTactics : null,
          choices: buildChoices(),
        },
      ]);
    }

    // Fase 1 & 2 no Overlay de Dados (suporta 2d20, Refazer 1 PD, Mãos Firmes, Dupla Checagem)
    playDiceRoll(spec, onCommit, uiOpts = {}) {
      const p = this.game.player;
      const roll = G.RPG.rollTest(p, spec);
      this.diceState = {
        spec,
        roll,
        onCommit,
        uiOpts,
        done: false,
        committed: false,
        widePick: 'two_conduta',
        timer: null,
        ticks: 0,
      };

      this.el.diceTitle.textContent = `${(spec.title || spec.specName || 'TESTE').toUpperCase()}`;
      this.el.diceModeTag.textContent = roll.mode === 'adv'
        ? `VANTAGEM (2d20 maior) • ${roll.advSources.join(', ')}`
        : roll.mode === 'dis'
        ? `DESVANTAGEM (2d20 menor) • ${roll.disSources.join(', ')}`
        : roll.advSources.length && roll.disSources.length
        ? '1d20 (Vantagem e Desvantagem se anularam)'
        : '1d20 NORMAL';

      this.el.diceFace.className = 'dice-face rolling';
      this.el.diceFace.textContent = '10';
      if (roll.mode !== 'normal') {
        this.el.diceFace2.className = 'dice-face dice-face-sec rolling';
        this.el.diceFace2.classList.remove('hidden');
      } else {
        this.el.diceFace2.classList.add('hidden');
      }

      this.el.diceFormula.textContent = `Rolando ${roll.specName} vs ${roll.targetLabel}...`;
      this.el.diceOutcome.classList.add('hidden');
      this.el.diceNarrative.textContent = '';
      this.el.diceRewards.textContent = '';
      this.el.diceActions.innerHTML = '';
      this.el.btnDiceContinue.classList.add('hidden');
      this.el.diceOverlay.classList.remove('hidden');

      this.diceState.timer = setInterval(() => {
        if (!this.diceState) return;
        this.diceState.ticks += 1;
        this.el.diceFace.textContent = String(G.RPG.rollDie(20));
        if (roll.mode !== 'normal') this.el.diceFace2.textContent = String(G.RPG.rollDie(20));
        G.audio.playDiceTick();
        if (this.diceState.ticks >= 8) this.finishDiceAnimation();
      }, 48);
    }

    finishDiceAnimation() {
      if (!this.diceState || this.diceState.done) return;
      if (this.diceState.timer) {
        clearInterval(this.diceState.timer);
        this.diceState.timer = null;
      }
      this.diceState.done = true;

      const p = this.game.player;
      const r = this.diceState.roll;
      const cls = r.isCrit ? 'crit' : r.degree === 'wide' ? 'wide' : r.isSuccess ? 'ok' : 'fail';

      this.el.diceFace.className = `dice-face ${r.isCrit ? 'crit' : r.isSuccess ? 'ok' : 'fail'}`;
      this.el.diceFace.textContent = String(r.d1);
      if (r.mode !== 'normal') {
        this.el.diceFace2.className = `dice-face dice-face-sec ${r.d2 === r.natural ? (r.isSuccess ? 'ok' : 'fail') : 'discarded'}`;
        if (r.d1 !== r.natural) this.el.diceFace.classList.add('discarded');
        this.el.diceFace2.textContent = String(r.d2);
        this.el.diceFace2.classList.remove('hidden');
      }

      const bits = [`d20(${r.natural})`, `${G.RPG.formatMod(r.attrMod)} ${r.attrCode}`];
      if (r.bt) bits.push(`+${r.bt} BT`);
      if (r.equipBonus) bits.push(`+${r.equipBonus} ${r.equipSource}`);
      if (r.extraBonus) bits.push(`${G.RPG.formatMod(r.extraBonus)} ${r.extraLabel || 'Bônus'}`);
      if (r.condPenalty) bits.push(`${r.condPenalty} (${r.condNotes.join(', ')})`);
      this.el.diceFormula.textContent = `${bits.join(' ')} = ${r.total} vs ${r.targetLabel}`;

      this.el.diceOutcome.className = `dice-outcome ${cls}`;
      this.el.diceOutcome.textContent = G.RPG.degreeLabel(r.degree);
      this.el.diceOutcome.classList.remove('hidden');

      this.el.diceNarrative.textContent = r.maosFirmesUsed
        ? 'Talento Mãos Firmes: falha convertida em sucesso normal!'
        : r.duplaChecagemUsed
        ? 'Dom Dupla Checagem: complicação e avanço de Deterioração anulados!'
        : r.isSuccess
        ? (r.isWide ? 'Resultado excelente! Benefício ampliado disponível.' : 'Ação concluída com sucesso.')
        : (r.riskText || 'Falhar para a frente: a cena continua com um custo.');

      this.el.diceActions.innerHTML = '';

      // Ações pós-rolagem (antes de consolidar!)
      if (!r.rerolled && p.rpg.pd > 0 && !r.isCrit) {
        const btn = document.createElement('button');
        btn.className = 'pixel-btn';
        btn.textContent = `↻ Refazer (1 PD) [${p.rpg.pd}]`;
        btn.addEventListener('click', () => {
          if (!G.RPG.spendPD(p, 1)) return;
          G.audio.playClick();
          this.refreshVitals();
          const spec = { ...this.diceState.spec, rerolled: true, useFirmar: false, useSup: false, useEmergencyKit: false };
          this.playDiceRoll(spec, this.diceState.onCommit, this.diceState.uiOpts);
        });
        this.el.diceActions.appendChild(btn);
      }

      if (G.RPG.canUseMaosFirmes(p, r)) {
        const btn = document.createElement('button');
        btn.className = 'pixel-btn is-active';
        btn.textContent = '✦ Mãos Firmes (Virar Sucesso)';
        btn.addEventListener('click', () => {
          this.diceState.roll = G.RPG.applyMaosFirmes(p, this.diceState.roll);
          this.diceState.done = false;
          G.audio.playDiceSuccess(false);
          this.finishDiceAnimation();
        });
        this.el.diceActions.appendChild(btn);
      }

      if (G.RPG.canUseDuplaChecagem(p, r)) {
        const btn = document.createElement('button');
        btn.className = 'pixel-btn is-active';
        btn.textContent = '✦ Dupla Checagem (Anular Falha)';
        btn.addEventListener('click', () => {
          this.diceState.roll = G.RPG.applyDuplaChecagem(p, this.diceState.roll);
          this.diceState.done = false;
          G.audio.playClick();
          this.finishDiceAnimation();
        });
        this.el.diceActions.appendChild(btn);
      }

      if (this.diceState.uiOpts.wideChoice && r.isWide) {
        const b1 = document.createElement('button');
        b1.className = `pixel-btn ${this.diceState.widePick === 'two_conduta' ? 'is-active' : ''}`;
        b1.textContent = '+2 Conduta';
        b1.addEventListener('click', () => {
          this.diceState.widePick = 'two_conduta';
          this.diceState.done = false;
          this.finishDiceAnimation();
        });
        const b2 = document.createElement('button');
        b2.className = `pixel-btn ${this.diceState.widePick === 'one_and_relief' ? 'is-active' : ''}`;
        b2.textContent = '+1 Conduta & −1 Deterioração';
        b2.addEventListener('click', () => {
          this.diceState.widePick = 'one_and_relief';
          this.diceState.done = false;
          this.finishDiceAnimation();
        });
        this.el.diceActions.append(b1, b2);
      }

      this.el.btnDiceContinue.classList.remove('hidden');
      if (r.isSuccess) G.audio.playDiceSuccess(r.isCrit);
      else G.audio.playDiceFail();
    }

    advanceDiceOverlay(allowCommit = true) {
      if (!this.diceState) {
        this.el.diceOverlay.classList.add('hidden');
        return;
      }
      if (!this.diceState.done) {
        this.finishDiceAnimation();
        return;
      }
      if (!allowCommit) return;

      const { roll, onCommit, widePick } = this.diceState;
      this.diceState = null;
      this.el.diceOverlay.classList.add('hidden');
      G.audio.playClick();

      const res = onCommit ? onCommit({ ...roll, widePick }) : null;
      this.refreshVitals();

      // Verifica efeitos reativos obrigatórios (Colapso Momentâneo ou 0 PV Risco Vital)
      if (res && res.colapso) {
        this.showCollapseModal();
      } else if (this.game.player && this.game.player.hp <= 0 && this.game.player.rpg.riscoVital) {
        this.showRiscoVitalModal();
      }
    }

    // Cap. 8.3 — Colapso Momentâneo (agência total do jogador)
    showCollapseModal() {
      this.modalKind = 'collapse';
      const rpg = this.game.player.rpg;
      this.el.infoTitle.textContent = 'Colapso Momentâneo — Escolha sua Reação';
      this.el.infoBody.innerHTML = `
        <p>O Estresse atingiu o máximo! Seu Estresse caiu para <strong>${rpg.stress}/${rpg.derived.maxStress}</strong> e você recebeu <strong>${G.RPG.hasCondition(rpg, 'abalado') ? 'Abalado' : 'Exausto'}</strong>.</p>
        <p style="color:#9eb1c7;">Em Sinal Vital, você sempre controla como seu personagem reage emocionalmente:</p>
        <div id="collapse-choices" class="dir-list"></div>
      `;
      const box = document.getElementById('collapse-choices');
      G.RPG.COLLAPSE_REACTIONS.forEach((rx) => {
        const btn = document.createElement('button');
        btn.className = 'pixel-btn rpg-choice-btn';
        btn.textContent = rx.label;
        btn.addEventListener('click', () => {
          G.RPG.recordJournal(this.game.player, {
            title: 'Colapso Momentâneo',
            tag: 'ESTRESSE',
            kind: 'fail',
            summary: rx.label,
          });
          this.hideInfoModal();
          this.refreshVitals();
          this.showToast('Reação registrada na Crônica do Plantão.');
        });
        box.appendChild(btn);
      });
      this.el.infoModal.classList.remove('hidden');
    }

    // Cap. 8.2 — 0 PV: Risco Vital (4 segmentos) & Estado Crítico + Regra de Ouro
    showRiscoVitalModal() {
      const p = this.game.player;
      const rv = p.rpg.riscoVital;
      if (!rv) return;
      this.modalKind = 'risco';
      this.el.infoTitle.textContent = rv.state === 'critico' ? 'Estado Crítico — Crise Final (ND 14)' : '0 PV — Risco Vital (Incapacitado)';
      this.el.infoBody.innerHTML = `
        <p>${rv.state === 'critico'
          ? `Crise Final: <strong>${rv.successes}/3</strong> sucessos • <strong>${rv.failures}/2</strong> falhas (Turno ${rv.round}/3).`
          : `Você está <strong>Incapacitado</strong> em 0 PV. Relógio de Risco Vital: <strong>${rv.current}/4</strong>.`}</p>
        <p style="color:#9eb1c7;">Um colega (ou equipe de resgate) pode tentar estabilizar agora (Enfermagem/Medicina/Primeiros Socorros ND ${rv.state === 'critico' ? 14 : 13}).</p>
        <div class="sv-action-bar">
          <button id="btn-rv-stab" class="pixel-btn primary-btn">Tentar Estabilizar (d20)</button>
          <button id="btn-rv-rescue" class="pixel-btn">Regra de Ouro (Resgate Externo)</button>
        </div>
      `;
      document.getElementById('btn-rv-stab').addEventListener('click', () => {
        this.hideInfoModal();
        const spec = {
          title: 'Estabilização de Risco Vital',
          specId: G.RPG.isTrained(p.rpg, 'primeiros_socorros') ? 'primeiros_socorros' : 'enfermagem',
          nd: rv.state === 'critico' ? 14 : 13,
          tags: ['estabilizacao', 'risco_vital'],
          riskText: 'Falha avança Risco Vital / Crise Final.',
        };
        this.playDiceRoll(spec, (roll) => {
          const out = G.RPG.stabilizeRiscoVital(p, roll, false);
          this.showToast(out.msg, out.survived);
          if (!out.resolved) this.showRiscoVitalModal();
          this.refreshVitals();
        });
      });
      document.getElementById('btn-rv-rescue').addEventListener('click', () => {
        p.rpg.riscoVital = null;
        delete p.rpg.conditions.incapacitado;
        G.RPG.setCondition(p.rpg, 'exausto', true);
        p.rpg.scars.push('Resgate externo após chegar a 0 PV.');
        G.RPG.grantPD(p, 1);
        p.hp = p.maxHp;
        G.RPG.syncPlayerStats(p, false);
        this.hideInfoModal();
        this.refreshVitals();
        this.showToast('Regra de Ouro: resgate externo salvou você! +Cicatriz e +1 PD.', true);
      });
      this.el.infoModal.classList.remove('hidden');
    }

    // Ficha Oficial Sinal Vital (tecla C)
    showCharacterSheetModal() {
      const p = this.game.player;
      if (!p || !p.rpg) return;
      const rpg = p.rpg;
      const d = rpg.derived;
      const func = G.RPG.FUNCTIONS[rpg.funcId];
      const origin = G.RPG.ORIGINS[rpg.originId];
      this.modalKind = 'sheet';

      this.el.infoTitle.textContent = `Ficha Sinal Vital — ${p.name}`;
      const conds = G.RPG.getConditionNames(rpg);

      let advHtml = '';
      if (rpg.pendingAdvancements && rpg.pendingAdvancements.length > 0) {
        const adv = rpg.pendingAdvancements[0];
        advHtml = `<div class="sv-inline-form">
          <strong style="color:#f4c55b;">★ SUBIDA DE NÍVEL (Nv. ${adv.level} — ${adv.type === 'new_specialty' ? 'Nova Especialidade' : '+2 Atributo(s) OU 1 Talento'})</strong>
          <div id="sv-adv-controls" class="sv-action-bar"></div>
        </div>`;
      }

      const defsHtml = G.RPG.DEFENSE_ORDER.map((id) => {
        const df = d.defenses[id];
        return `<div class="dir-kpi"><strong>${df.value}</strong><span>${G.RPG.DEFENSES_META[id].name} (${G.RPG.ATTR_META[G.RPG.DEFENSES_META[id].attr].code})</span></div>`;
      }).join('');

      const attrsHtml = G.RPG.ATTR_ORDER.map((k) => {
        const m = G.RPG.ATTR_META[k];
        return `<div class="sheet-attr-card">
          <div class="sheet-attr-info"><strong>${m.code} — ${m.name}</strong><p>${m.desc}</p></div>
          <div class="sheet-attr-val"><span class="big-score">${rpg.attrs[k]}</span><span class="mod-badge">${G.RPG.formatMod(G.RPG.getMod(rpg.attrs[k]))}</span></div>
        </div>`;
      }).join('');

      const specsHtml = G.RPG.SPECIALTY_ORDER.map((sid) => {
        const sp = G.RPG.SPECIALTIES[sid];
        const b = G.RPG.getSpecialtyBonus(rpg, sid);
        const ded = G.RPG.isDedicatedSpec(rpg, sid) ? '★' : '';
        return `<div class="sv-spec-row ${b.trained ? 'trained' : ''}">
          <span>${b.trained ? '✔ ' : ''}${sp.name}${ded} <span style="color:#9eb1c7;">(${G.RPG.ATTR_META[sp.attr].code})</span></span>
          <strong>${G.RPG.formatMod(b.total)}</strong>
        </div>`;
      }).join('');

      const talentsTxt = rpg.talents.length
        ? rpg.talents.map((t) => G.RPG.TALENTS[t.id].name + (t.specId ? ` (${G.RPG.SPECIALTIES[t.specId].name})` : '')).join(', ')
        : 'Nenhum ainda (desbloqueia nos Níveis 2, 4, 5, 7, 8 e 10).';

      this.el.infoBody.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <span><strong>${func.name}</strong> • ${origin.name} • <em>${G.RPG.getRankName(rpg.level)}</em></span>
          <span class="pts-pill">Nv. ${rpg.level} • Marcos ${rpg.careerMarks}/3 • BT +${d.bt}</span>
        </div>
        ${advHtml}
        <div class="sheet-defenses-row">
          <div class="dir-kpi"><strong>${p.hp}/${p.maxHp}</strong><span>PV (Vida)</span></div>
          <div class="dir-kpi"><strong>${rpg.stress}/${d.maxStress}</strong><span>Estresse</span></div>
          <div class="dir-kpi"><strong>${rpg.pd}/${rpg.maxPd}</strong><span>PD (Determinação)</span></div>
          <div class="dir-kpi"><strong>${G.RPG.formatMod(d.initiative)}</strong><span>Iniciativa</span></div>
          <div class="dir-kpi"><strong>${d.maxStamina}</strong><span>Fôlego</span></div>
          <div class="dir-kpi"><strong>${d.carryCapacity} kg</strong><span>Carga</span></div>
        </div>
        <h4>6 Defesas Passivas (10 + mod + BT pertinente)</h4>
        <div class="sheet-defenses-row">${defsHtml}</div>
        <h4>Condições Ativas & Dom da Função</h4>
        <div class="sv-action-bar" id="sheet-cond-actions">
          <span style="font-size:11px;color:${conds.length ? '#fca5a5' : '#4ade80'};">${conds.length ? conds.map((c) => c.name).join(', ') : 'Nenhuma condição negativa'}</span>
        </div>
        <div class="clue-card">
          <strong>Dom: ${rpg.dom.name} (${rpg.dom.freq})</strong> — ${rpg.dom.desc}
          <span style="color:${(rpg.dom.usedThisScene || rpg.dom.usedThisCase) ? '#fca5a5' : '#4ade80'};">[${(rpg.dom.usedThisScene || rpg.dom.usedThisCase) ? 'Usado' : 'Disponível'}]</span>
        </div>
        <div style="font-size:11px;"><strong>Talentos:</strong> ${talentsTxt}</div>
        <div style="font-size:11px;">
          <strong>Convicção:</strong> ${escapeHtml(rpg.conviction)}<br>
          <strong>Tensão:</strong> ${escapeHtml(rpg.tension)}<br>
          <strong>Vínculo:</strong> ${escapeHtml(rpg.bond)}
          ${rpg.scars.length ? `<br><strong>Cicatrizes:</strong> ${escapeHtml(rpg.scars.join(' | '))}` : ''}
        </div>
        <div class="sv-action-bar">
          <button id="btn-sheet-grant-pd" class="pixel-btn" ${rpg.pd >= rpg.maxPd ? 'disabled' : ''}>+1 PD (Convicção/Tensão)</button>
          <button id="btn-sheet-rest-short" class="pixel-btn">Pausa Breve (−1d4 Est.)</button>
          <button id="btn-sheet-rest-long" class="pixel-btn">Descanso Longo (8h)</button>
        </div>
        <h4>21 Especialidades (BT +${d.bt} nas treinadas)</h4>
        <div class="sv-specs-grid">${specsHtml}</div>
        <h4>6 Atributos Principais</h4>
        <div class="sheet-attrs-grid">${attrsHtml}</div>
        <h4>Crônica Narrativa (${rpg.journal.length})</h4>
        <div class="sheet-journal-list">${rpg.journal.length === 0
          ? '<p style="color:#9eb1c7;font-size:11px;">Nenhum teste registrado ainda.</p>'
          : rpg.journal.map((ev) => `<div class="journal-entry ${ev.kind === 'crit' ? 'crit' : ev.kind === 'fail' ? 'fail' : ''}"><div class="journal-meta">${escapeHtml(ev.title)} • ${escapeHtml(ev.tag || '')}</div><div>${escapeHtml(ev.summary)}</div></div>`).join('')
        }</div>
      `;

      // Ações de condição (Reorientar / Escapar)
      const cBox = document.getElementById('sheet-cond-actions');
      if (G.RPG.hasCondition(rpg, 'desorientado')) {
        const b = document.createElement('button');
        b.className = 'pixel-btn dir-go-btn';
        b.textContent = 'Reorientar (remover Desorientado)';
        b.addEventListener('click', () => {
          G.RPG.setCondition(rpg, 'desorientado', false);
          this.showCharacterSheetModal();
        });
        cBox.appendChild(b);
      }
      if (G.RPG.hasCondition(rpg, 'impedido')) {
        const b = document.createElement('button');
        b.className = 'pixel-btn dir-go-btn';
        b.textContent = 'Escapar (Atletismo ND 13)';
        b.addEventListener('click', () => {
          this.hideInfoModal();
          this.playDiceRoll({ title: 'Escapar de Impedido', specId: 'atletismo', nd: 13 }, (roll) => {
            if (roll.isSuccess) {
              G.RPG.setCondition(rpg, 'impedido', false);
              this.showToast('Você se libertou da condição Impedido!', true);
            } else this.showToast('Ainda impedido — tente novamente.');
          });
        });
        cBox.appendChild(b);
      }

      // Controles de subida de nível
      if (rpg.pendingAdvancements && rpg.pendingAdvancements.length > 0) {
        const adv = rpg.pendingAdvancements[0];
        const aBox = document.getElementById('sv-adv-controls');
        if (adv.type === 'new_specialty') {
          const sel = document.createElement('select');
          sel.innerHTML = G.RPG.SPECIALTY_ORDER
            .filter((s) => !G.RPG.isTrained(rpg, s))
            .map((s) => `<option value="${s}">${G.RPG.SPECIALTIES[s].name}</option>`)
            .join('');
          const ok = document.createElement('button');
          ok.className = 'pixel-btn primary-btn';
          ok.textContent = 'Aprender';
          ok.addEventListener('click', () => {
            const res = G.RPG.applyAdvancement(p, { specId: sel.value });
            this.showToast(res.msg, res.ok);
            this.refreshVitals();
            this.showCharacterSheetModal();
          });
          aBox.append(sel, ok);
        } else {
          const attrSel = document.createElement('select');
          attrSel.innerHTML = G.RPG.ATTR_ORDER.map((a) => `<option value="${a}">+2 ${G.RPG.ATTR_META[a].name}</option>`).join('');
          const bAttr = document.createElement('button');
          bAttr.className = 'pixel-btn dir-go-btn';
          bAttr.textContent = 'Aplicar +2 Atrib.';
          bAttr.addEventListener('click', () => {
            const res = G.RPG.applyAdvancement(p, { kind: 'attr', attrs: [attrSel.value] });
            this.showToast(res.msg, res.ok);
            this.refreshVitals();
            this.showCharacterSheetModal();
          });
          const tSel = document.createElement('select');
          tSel.innerHTML = G.RPG.TALENT_ORDER
            .filter((id) => G.RPG.TALENTS[id].repeatable || !G.RPG.hasTalent(rpg, id))
            .map((id) => `<option value="${id}">${G.RPG.TALENTS[id].name}</option>`)
            .join('');
          const bTal = document.createElement('button');
          bTal.className = 'pixel-btn dir-go-btn';
          bTal.textContent = 'Escolher Talento';
          bTal.addEventListener('click', () => {
            const specId = tSel.value === 'especialista_dedicado'
              ? rpg.trainedSpecs.find((s) => !G.RPG.isDedicatedSpec(rpg, s))
              : null;
            const res = G.RPG.applyAdvancement(p, { kind: 'talent', talentId: tSel.value, specId });
            this.showToast(res.msg, res.ok);
            this.refreshVitals();
            this.showCharacterSheetModal();
          });
          aBox.append(attrSel, bAttr, tSel, bTal);
        }
      }

      document.getElementById('btn-sheet-grant-pd').addEventListener('click', () => {
        const g = G.RPG.grantPD(p, 1);
        if (g > 0) this.showToast('+1 PD por interpretar Convicção/Tensão!', true);
        this.refreshVitals();
        this.showCharacterSheetModal();
      });
      document.getElementById('btn-sheet-rest-short').addEventListener('click', () => {
        const r = G.RPG.takeShortRest(p);
        this.showToast(r.msg, r.ok);
        this.refreshVitals();
        this.showCharacterSheetModal();
      });
      document.getElementById('btn-sheet-rest-long').addEventListener('click', () => {
        const r = G.RPG.takeLongRest(p);
        this.game.shift.sup = Math.max(4, this.game.shift.sup);
        this.game.shift.sceneRepSpent = 0;
        this.game.shift.sceneSupSpent = 0;
        this.showToast(r.msg, true);
        this.refreshVitals();
        this.showCharacterSheetModal();
      });

      this.el.infoModal.classList.remove('hidden');
    }

    renderClockSegs(current, max, cls, lockedLast = false) {
      let html = '';
      for (let i = 0; i < max; i++) {
        const isLocked = lockedLast && i === max - 1;
        html += `<span class="clock-seg ${isLocked ? 'locked' : i < current ? cls : ''}"></span>`;
      }
      return html;
    }

    // Folha de Caso Médico + Diretório (tecla P / botão Caso)
    showCaseModal(tab = null) {
      if (tab) this.activeCaseTab = tab;
      const p = this.game.player;
      const sh = this.game.shift;
      const cd = sh.caseData;
      this.modalKind = 'case';
      this.el.infoTitle.textContent = 'Folha de Caso & Prancheta — Sinal Vital';

      const tabsHtml = `<div class="modal-tabs">
        <button id="tab-sv-case" class="pixel-btn dir-go-btn ${this.activeCaseTab === 'case' ? 'active' : ''}">Folha de Caso (Íris-9)</button>
        <button id="tab-sv-dir" class="pixel-btn dir-go-btn ${this.activeCaseTab === 'dir' ? 'active' : ''}">Diretório & Mapa (42 Leitos)</button>
      </div>`;

      if (this.activeCaseTab === 'dir') {
        const done = this.game.quests.filter((q) => q.done).length;
        const destinations = [
          { name: 'Isolamento 01 — Dona Célia (F1, F8)', info: 'Caso Principal • Escuta, Lenço & Conduta', tx: 4, ty: 11, src: 'f1_celia' },
          { name: 'Recepção — Sofia, Otávio & Valdo (F5)', info: 'Boato, Conflito Social & Ordem de Serviço', tx: 28, ty: 27, src: 'f5_ordem_servico' },
          { name: 'Setor de Triagem — Enf. Jana (F2)', info: 'Prontuários & Apoio (Ajudar)', tx: 28, ty: 19, src: 'f2_triagem' },
          { name: 'Setor de Farmácia (F3)', info: 'Lotes, Diário & Reposição SUP', tx: 6, ty: 19, src: 'f3_farmacia' },
          { name: 'Setor Laboratorial (F4)', info: 'Análise Íris-9 (por trás da Triagem)', tx: 35, ty: 19, src: 'f4_laboratorio' },
          { name: 'Setor de Imagem — Duto B-4 (F7)', info: 'Tomografia, Raio-X, Ultrassom & Duto', tx: 17, ty: 19, src: 'f7_duto_b4' },
          { name: 'Refeitório & Cozinha — Sr. Antônio (F6)', info: 'Testemunha & Pausa Breve', tx: 7, ty: 26, src: 'f6_antonio' },
          { name: 'Pracinha & Estacionamento', info: 'Entrada Frontal & Ambulâncias', tx: 28, ty: 33 },
          { name: 'Enfermaria Pediátrica', info: 'Ala de Enfermaria • 5 leitos', tx: 6, ty: 5 },
          { name: 'Enfermaria Masculina', info: 'Ala de Enfermaria • 5 leitos', tx: 16, ty: 5 },
          { name: 'Enfermaria Feminina', info: 'Ala de Enfermaria • 5 leitos', tx: 26, ty: 5 },
          { name: 'Isolamento 02', info: 'Ala de Enfermaria • 1 leito', tx: 8, ty: 11 },
          { name: 'Enfermaria Cirúrgica', info: 'Ala de Enfermaria • 5 leitos', tx: 14, ty: 12 },
          { name: 'Enfermaria Obstétrica', info: 'Ala de Enfermaria • 5 leitos', tx: 25, ty: 12 },
          { name: 'Ala Cirúrgica (3 salas)', info: 'Salas Cirúrgicas 01, 02 e 03', tx: 44, ty: 5 },
          { name: 'Sala de Parto', info: 'Ala Obstétrica • 1 sala + incubadora', tx: 37, ty: 12 },
          { name: 'Enfermaria Pré-Parto', info: 'Ala Obstétrica • 3 leitos', tx: 45, ty: 12 },
          { name: 'Sala de Estabilização', info: 'Ala de Urgência • 2 leitos clínicos', tx: 43, ty: 19 },
          { name: 'Urgência — Masc. (5) & Fem. (5)', info: 'Ala de Urgência • 10 leitos', tx: 47, ty: 19 },
        ];
        this.el.infoBody.innerHTML = `${tabsHtml}
          <div class="dir-summary">
            <div class="dir-kpi"><strong>42</strong><span>Leitos Totais</span></div>
            <div class="dir-kpi"><strong>3 + 1</strong><span>Cirurgias / Parto</span></div>
            <div class="dir-kpi"><strong>${done}/${this.game.quests.length}</strong><span>Tarefas</span></div>
          </div>
          <div class="dir-list" id="clipboard-dir-list"></div>`;
        const listEl = document.getElementById('clipboard-dir-list');
        destinations.forEach((d) => {
          const used = d.src && sh.usedSources[d.src] ? ' ✔' : d.src ? ' • Pista' : '';
          const row = document.createElement('div');
          row.className = 'dir-row';
          row.innerHTML = `<div class="dir-row-info"><strong>${d.name}${used}</strong><span>${d.info}</span></div>`;
          const btn = document.createElement('button');
          btn.className = 'pixel-btn dir-go-btn';
          btn.textContent = 'Ir ▸';
          btn.addEventListener('click', () => {
            G.audio.playClick();
            this.hideInfoModal();
            this.game.navigateToTile(d.tx, d.ty);
          });
          row.appendChild(btn);
          listEl.appendChild(row);
        });
      } else {
        const hyp = cd.hypothesis;
        const hypLabel = hyp.state === 'correct'
          ? 'CORRETA (+1 Conduta, sem Desvantagem)'
          : hyp.state === 'incomplete'
          ? 'INCOMPLETA (último seg. bloqueado)'
          : hyp.state === 'incorrect'
          ? 'INCORRETA'
          : 'Nenhuma (Conduta às cegas = Desvantagem)';
        const availClues = G.Cases.getAvailableFullClues(sh).length;
        const hypCost = hyp.state === 'incomplete' ? 1 : G.Cases.getHypothesisCost(p);
        const effND = G.Cases.getEffectiveCondutaND(sh);
        const instavel = G.Cases.isPatientInstavel(sh);

        this.el.infoBody.innerHTML = `${tabsHtml}
          <div style="font-size:11px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;">
            <span><strong>${cd.patient}</strong> • Complexidade <strong>ND ${effND}</strong>${instavel && !cd.deterioracao.instavelSuppressed ? ' (INSTÁVEL +2)' : ''}</span>
            <span>Turno Clínico: <strong>T${sh.clinicalTurn}</strong></span>
          </div>
          <div class="clocks-grid">
            <div class="clock-box">
              <div class="clock-box-title"><span>Conduta (Cuidado)</span><span>${cd.conduta.current}/${cd.conduta.max}</span></div>
              <div class="clock-segs">${this.renderClockSegs(cd.conduta.current, cd.conduta.max, 'on-ok', hyp.state === 'incomplete' && !hyp.secondFactorUnlocked)}</div>
            </div>
            <div class="clock-box">
              <div class="clock-box-title"><span>Deterioração</span><span>${cd.deterioracao.current}/${cd.deterioracao.max}</span></div>
              <div class="clock-segs">${this.renderClockSegs(cd.deterioracao.current, cd.deterioracao.max, 'on-danger')}</div>
            </div>
            <div class="clock-box">
              <div class="clock-box-title"><span>Boato Público (Ctrl ${sh.clocks.boato.progress}/4)</span><span>${sh.clocks.boato.danger}/6</span></div>
              <div class="clock-segs">${this.renderClockSegs(sh.clocks.boato.danger, 6, 'on-gold')}</div>
            </div>
            <div class="clock-box">
              <div class="clock-box-title"><span>Limpeza B-4 ${sh.clocks.limpezaB4.stopped ? '(Susp.)' : sh.clocks.limpezaB4.occurred ? '(Feita)' : ''}</span><span>${sh.clocks.limpezaB4.current}/4</span></div>
              <div class="clock-segs">${this.renderClockSegs(sh.clocks.limpezaB4.current, 4, 'on-danger')}</div>
            </div>
          </div>
          <div style="font-size:11px;"><strong>Recursos Coletivos:</strong> REP <strong>${sh.rep}/10</strong> (${G.Cases.getRepBand(sh.rep).label}) • SUP <strong>${sh.sup}/6</strong> • <strong>Hipótese:</strong> ${hypLabel}</div>
          <div class="sv-action-bar">
            <button id="btn-case-turn" class="pixel-btn dir-go-btn">Avançar Turno Clínico</button>
            <button id="btn-case-rep-boato" class="pixel-btn dir-go-btn">1 REP: −2 Boato</button>
            <button id="btn-case-rep-b4" class="pixel-btn dir-go-btn">1 REP: Susp. B-4</button>
            <button id="btn-case-sup-kit" class="pixel-btn dir-go-btn">1 SUP: Recarregar Kit</button>
            <button id="btn-case-antibeco" class="pixel-btn dir-go-btn">Anti-Beco (+1 Pista / +1 Det.)</button>
            <button id="btn-case-comp" class="pixel-btn dir-go-btn">Complicação (1d6)</button>
          </div>
          <h4>Pistas Completas (${availClues} disp.) & Parciais (${G.Cases.getActivePartialClues(sh).length} ½)</h4>
          <div class="sheet-journal-list">
            ${sh.fullClues.length === 0 && sh.partialClues.length === 0
              ? '<p style="font-size:11px;color:#9eb1c7;">Visite Isolamento 01, Triagem, Farmácia, Lab, Imagem, Recepção ou Refeitório para coletar pistas!</p>'
              : sh.fullClues.map((c) => `<div class="clue-card ${c.used ? 'used' : ''}"><strong>${c.id} — ${escapeHtml(c.title)}</strong>${c.isDocumentary ? ' [DOC]' : ''}: ${escapeHtml(c.text)}</div>`).join('')
                + G.Cases.getActivePartialClues(sh).map((pc) => `<div class="clue-card partial"><strong>${pc.id} (Parcial)</strong>: ${escapeHtml(pc.text)}</div>`).join('')
            }
          </div>
          <div class="sv-inline-form">
            <strong>Pergunta Direta (1 Pista Completa)</strong>
            <div style="display:flex;gap:6px;">
              <select id="sel-direct-q" style="flex:1;">${G.Cases.DIRECT_QUESTIONS.map((q) => `<option value="${q.id}">${sh.askedQuestions[q.id] ? '✔ ' : ''}${q.q}</option>`).join('')}</select>
              <button id="btn-ask-q" class="pixel-btn dir-go-btn">Perguntar</button>
            </div>
            <strong>Formular Hipótese (${hypCost} Pista${hypCost > 1 ? 's' : ''})</strong>
            <select id="sel-hyp-cause">${G.Cases.HYPOTHESIS_CAUSES.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select>
            <select id="sel-hyp-comp">${G.Cases.HYPOTHESIS_COMPLICATIONS.map((c) => `<option value="${c.id}">${c.label}</option>`).join('')}</select>
            <button id="btn-form-hyp" class="pixel-btn primary-btn">Confirmar Hipótese</button>
          </div>
          ${cd.resolved && !sh.downtimeDone ? `<div class="sv-inline-form">
            <strong style="color:#4ade80;">★ Caso Controlado! Escolha entre Plantões (Cap. 10.1):</strong>
            <div class="sv-action-bar" id="downtime-btns"></div>
          </div>` : ''}
        `;

        document.getElementById('btn-case-turn').addEventListener('click', () => {
          const evs = G.Cases.advanceClinicalTurn(sh, p);
          this.showToast(evs.join(' • ') || 'Turno avançado.', true);
          this.refreshVitals();
          this.showCaseModal('case');
        });
        document.getElementById('btn-case-rep-boato').addEventListener('click', () => {
          const r = G.Cases.spendResource(sh, 'rep', p, true);
          if (!r.ok) { this.showToast(r.msg); return; }
          sh.clocks.boato.danger = Math.max(0, sh.clocks.boato.danger - 2);
          this.showToast(r.freeByDom ? r.msg + ' −2 Boato!' : '1 REP gasto: −2 segmentos no Boato Público!', true);
          this.refreshVitals();
          this.showCaseModal('case');
        });
        document.getElementById('btn-case-rep-b4').addEventListener('click', () => {
          if (sh.clocks.limpezaB4.stopped) { this.showToast('Limpeza B-4 já suspensa.'); return; }
          const r = G.Cases.spendResource(sh, 'rep', p, true);
          if (!r.ok) { this.showToast(r.msg); return; }
          sh.clocks.limpezaB4.stopped = true;
          this.showToast('Ordem formal obtida: Limpeza de B-4 suspensa!', true);
          this.refreshVitals();
          this.showCaseModal('case');
        });
        document.getElementById('btn-case-sup-kit').addEventListener('click', () => {
          if (!G.RPG.hasEquip(p, 'kit_emergencia')) { this.showToast('Você não está portando Kit de Emergência.'); return; }
          if (p.rpg.emergencyKitCharged) { this.showToast('Kit de Emergência já está carregado.'); return; }
          if (sh.sup <= 0) { this.showToast('Sem SUP disponível.'); return; }
          G.Cases.changeSup(sh, -1);
          p.rpg.emergencyKitCharged = true;
          this.showToast('Kit de Emergência recarregado (1 SUP)!', true);
          this.refreshVitals();
          this.showCaseModal('case');
        });
        document.getElementById('btn-case-antibeco').addEventListener('click', () => {
          const res = G.Cases.triggerAntiBeco(sh, p);
          this.showToast(`Anti-Beco: recebeu ${res.clue.id} (+1 Deterioração).`, true);
          this.refreshVitals();
          this.showCaseModal('case');
        });
        document.getElementById('btn-case-comp').addEventListener('click', () => {
          const comp = G.Cases.rollComplication(sh, p);
          this.showToast(`Complicação d6 (${comp.roll}): ${comp.title} — ${comp.text}`, true);
          this.refreshVitals();
          this.showCaseModal('case');
        });
        document.getElementById('btn-ask-q').addEventListener('click', () => {
          const qid = document.getElementById('sel-direct-q').value;
          const res = G.Cases.askDirectQuestion(sh, qid);
          this.showToast(res.ok ? `Resposta: ${res.answer}` : res.msg, res.ok);
          this.refreshVitals();
          this.showCaseModal('case');
        });
        document.getElementById('btn-form-hyp').addEventListener('click', () => {
          const cause = document.getElementById('sel-hyp-cause').value;
          const comp = document.getElementById('sel-hyp-comp').value;
          const res = G.Cases.formulateHypothesis(sh, p, cause, comp);
          this.showToast(res.msg, res.state === 'correct');
          if (res.state === 'correct') G.RPG.recordJournal(p, { title: 'Hipótese Correta', tag: 'ÍRIS-9', kind: 'crit', summary: res.msg });
          this.refreshVitals();
          this.showCaseModal('case');
        });

        const dtBox = document.getElementById('downtime-btns');
        if (dtBox) {
          const opts = [
            { id: 'folga', label: 'Folga de Verdade (Descanso 8h)' },
            { id: 'extra', label: 'Hora Extra (+2 SUP / +3 Est.)' },
            { id: 'estudo', label: 'Estudo (+1 Marco)' },
            { id: 'vinculo', label: 'Cultivar Vínculos (+1 PD)' },
          ];
          opts.forEach((o) => {
            const b = document.createElement('button');
            b.className = 'pixel-btn dir-go-btn';
            b.textContent = o.label;
            b.addEventListener('click', () => {
              sh.downtimeDone = true;
              if (o.id === 'folga') G.RPG.takeLongRest(p);
              else if (o.id === 'extra') { G.Cases.changeSup(sh, 2); G.RPG.addStress(p, 3, false); }
              else if (o.id === 'estudo') G.RPG.grantCareerMark(p, 'Estudo e especialização entre plantões.');
              else if (o.id === 'vinculo') G.RPG.grantPD(p, 1);
              this.showToast(`Atividade concluída: ${o.label}`, true);
              this.refreshVitals();
              this.showCaseModal('case');
            });
            dtBox.appendChild(b);
          });
        }
      }

      document.getElementById('tab-sv-case').addEventListener('click', () => this.showCaseModal('case'));
      document.getElementById('tab-sv-dir').addEventListener('click', () => this.showCaseModal('dir'));
      this.el.infoModal.classList.remove('hidden');
    }

    showClipboardModal() { this.showCaseModal('dir'); }

    advanceDialogue() {
      if (!this.currentLine) return;
      if (this.typeIndex < this.currentLine.text.length) {
        this.typeIndex = this.currentLine.text.length;
        this.el.dialogueText.textContent = this.currentLine.text;
        return;
      }
      if (!this.currentLine.choices) {
        G.audio.playClick();
        this.nextDialogueLine();
      }
    }

    updateDialogue(dt) {
      if (!this.currentLine) return;
      if (this.typeIndex < this.currentLine.text.length) {
        this.typeTimer += dt;
        const chars = Math.floor(this.typeTimer * 52);
        if (chars > 0) {
          this.typeTimer = 0;
          this.typeIndex = Math.min(this.currentLine.text.length, this.typeIndex + chars);
          this.el.dialogueText.textContent = this.currentLine.text.slice(0, this.typeIndex);
        }
      }
    }

    renderMinimap() {
      if (!this.minimapVisible || !this.game.started) return;
      const cvs = this.el.minimapCanvas;
      const ctx = cvs.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, cvs.width, cvs.height);

      const map = this.game.map;
      const scale = 3;
      const ox = 2;
      const oy = 7;

      for (let y = 1; y <= 38; y++) {
        for (let x = 1; x <= 58; x++) {
          const t = map.tiles[y]?.[x];
          if (!t) continue;
          let col = '#4a647d';
          if (t.roomId === 'recepcao') col = '#53827f';
          else if (t.roomId === 'triagem') col = '#3fb8af';
          else if (t.roomId === 'laboratorio') col = '#5e82a8';
          else if (t.roomId === 'farmacia') col = '#7a8a56';
          else if (t.roomId === 'refeitorio' || t.roomId === 'cozinha') col = '#a68258';
          else if (t.roomId.startsWith('enf_') || t.roomId.startsWith('isolamento_')) col = '#4b7fa8';
          else if (t.roomId === 'tomografia' || t.roomId === 'radiografia' || t.roomId === 'ultrassom') col = '#5a739c';
          else if (t.roomId === 'sala_parto' || t.roomId === 'pre_parto') col = '#6f87b8';
          else if (t.roomId.startsWith('cirurgia_') || t.roomId === 'apoio_cme') col = '#429e93';
          else if (t.roomId === 'estabilizacao') col = '#548b9c';
          else if (t.roomId.startsWith('urg_') || t.roomId === 'pronto_atend') col = '#9c6654';
          else if (t.roomId === 'plaza') col = t.type === 'plaza_stone' ? '#b3aa9c' : '#4a8f43';
          else if (t.roomId === 'parking_west' || t.roomId === 'parking_east') col = '#323a45';
          else if (t.roomId === 'sidewalk') col = '#6c7785';
          if (!map.isTileWalkable(x, y)) col = '#1b222c';
          ctx.fillStyle = col;
          ctx.fillRect(ox + x * scale, oy + y * scale, scale - 1, scale - 1);
        }
      }

      for (const d of map.doors) {
        ctx.fillStyle = d.state === 'locked' ? '#ff4d5a' : d.state === 'open' ? '#4ade80' : '#f4c55b';
        ctx.fillRect(ox + d.x * scale, oy + d.y * scale, 3, 3);
      }

      ctx.fillStyle = '#ff5d6c';
      for (const o of this.game.getPendingObjectiveCoords()) {
        ctx.fillRect(ox + Math.floor(o.x * scale) - 1, oy + Math.floor(o.y * scale) - 1, 4, 4);
      }

      ctx.fillStyle = '#f4c55b';
      for (const npc of this.game.npcs) {
        ctx.fillRect(ox + Math.floor(npc.x * scale) - 1, oy + Math.floor(npc.y * scale) - 1, 4, 4);
      }

      const p = this.game.player;
      if (p) {
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(ox + Math.floor(p.x * scale) - 2, oy + Math.floor(p.y * scale) - 2, 5, 5);
      }
    }

    showXRayModal() {
      this.modalKind = 'xray';
      this.el.infoTitle.textContent = 'Negatoscópio Digital — Sala de Radiografia';
      this.el.infoBody.innerHTML = `
        <div class="xray-viewer">
          <canvas id="xray-detail-canvas" width="96" height="64"></canvas>
          <span style="color:#7dd3fc;">SETOR DE IMAGEM • TÓRAX PA + CRÂNIO</span>
        </div>
        <p><strong>Laudo Preliminar:</strong> Campos pulmonares preservados; ausência de sinal típico de surto infeccioso — compatível com exposição ambiental externa.</p>
      `;
      this.el.infoModal.classList.remove('hidden');
      const c = document.getElementById('xray-detail-canvas');
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#0c1b29';
      ctx.fillRect(0, 0, 96, 64);
      ctx.fillStyle = '#183c59';
      ctx.fillRect(6, 6, 36, 52);
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(16, 14, 16, 18);
      ctx.fillRect(19, 32, 10, 8);
      ctx.fillStyle = '#0c1b29';
      ctx.fillRect(18, 20, 4, 4);
      ctx.fillRect(26, 20, 4, 4);
      ctx.fillRect(22, 27, 4, 3);
      ctx.fillStyle = '#183c59';
      ctx.fillRect(52, 6, 38, 52);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(70, 12, 3, 38);
      for (let r = 0; r < 6; r++) ctx.fillRect(60, 16 + r * 5, 22, 2);
    }

    showUltrasoundModal() {
      this.modalKind = 'us';
      this.el.infoTitle.textContent = 'Monitor de Ultrassonografia — Setor de Imagem';
      this.el.infoBody.innerHTML = `
        <div class="xray-viewer">
          <canvas id="us-detail-canvas" width="96" height="64"></canvas>
          <span style="color:#7dd3fc;">EXAME ECOGRÁFICO • TRANSDUTOR CONVEXO 3,5 MHz</span>
        </div>
        <p><strong>Status:</strong> Calibrado e pronto para exames abdominais, obstétricos e suporte rápido.</p>
      `;
      this.el.infoModal.classList.remove('hidden');
      const c = document.getElementById('us-detail-canvas');
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#06111c';
      ctx.fillRect(0, 0, 96, 64);
      for (let y = 10; y < 56; y++) {
        const half = Math.floor((y - 4) * 0.7);
        for (let x = 48 - half; x <= 48 + half; x += 2) {
          const wave = ((x * 7 + y * 11) % 19);
          ctx.fillStyle = wave < 4 ? '#bae6fd' : wave < 10 ? '#38bdf8' : '#0f304d';
          ctx.fillRect(x, y, 2, 1);
        }
      }
    }

    showHelpModal() {
      this.modalKind = 'help';
      this.el.infoTitle.textContent = 'Referência Rápida — Sinal Vital 1.0';
      this.el.infoBody.innerHTML = `
        <h4>Teste Básico & Graus de Resultado (Cap. 1)</h4>
        <ul>
          <li><strong>Fórmula:</strong> d20 + mod do atributo + <strong>BT</strong> (se treinado: +2 nv. 1–4, +3 nv. 5–8, +4 nv. 9–10) + maior bônus de equipamento ≥ ND/Defesa.</li>
          <li><strong>Vantagem / Desvantagem:</strong> 2d20 fica com o maior / menor. Nunca acumulam; se coexistirem, se anulam.</li>
          <li><strong>Sucesso Amplo (+5) / 20 Natural:</strong> +2 segmentos em Relógios ou 2 Pistas Completas!</li>
          <li><strong>Falhar para a frente:</strong> falha em Informação ainda rende <strong>1 Pista Parcial (½)</strong>; duas ½ fundem em +1 Completa!</li>
        </ul>
        <h4>6 Defesas, PV, Estresse, PD & Recursos (Cap. 2, 8 e 9)</h4>
        <ul>
          <li><strong>Defesas:</strong> Bloqueio (FOR), Esquiva (DES), Vigor (CON), Clareza (INT), Equilíbrio (SAB) e Postura (CAR) = <code>10 + mod + BT</code>.</li>
          <li><strong>PV & Estresse:</strong> PV = 14 + 3×mod CON (+4/nível). Estresse Máx. = 12 + 2×mod SAB (atingir = Colapso Momentâneo + Exausto).</li>
          <li><strong>PD (máx. 3):</strong> gaste 1 para <strong>Firmar</strong> (Vantagem antes de rolar) ou <strong>Refazer</strong> o teste.</li>
          <li><strong>REP (5, 0–10) & SUP (4, 0–6):</strong> use na Folha de Caso [P] ou nos testes para Material Especial, conter Boato ou suspender B-4.</li>
          <li><strong>Caso "A Cor Azul do 4º Andar":</strong> 1 Pista = Pergunta Direta • 3 Pistas (2 com Diagnóstico Diferencial) = Formular Hipótese • Conduta 6 vs Deterioração 6!</li>
        </ul>
        <h4>Atalhos</h4>
        <ul>
          <li><strong>WASD/Setas / Clique:</strong> Mover • <strong>E/Espaço:</strong> Interagir • <strong>P:</strong> Folha de Caso & Diretório • <strong>C:</strong> Ficha Sinal Vital • <strong>F:</strong> Lanterna • <strong>L:</strong> Nomes • <strong>M:</strong> Mapa.</li>
        </ul>
      `;
      this.el.infoModal.classList.remove('hidden');
    }
  }

  G.GameUI = GameUI;
})(window);
