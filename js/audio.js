/* ==========================================================================
   Audio Retro Sintetizado (Web Audio API) — Hospital Maria Grossa
   ========================================================================== */

(function (global) {
  'use strict';

  const G = (global.HospitalGame = global.HospitalGame || {});

  class RetroAudio {
    constructor() {
      this.enabled = true;
      this.ctx = null;
      this.lastStepAt = 0;
    }

    ensureContext(onReady) {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        try {
          this.ctx = new AudioCtx();
        } catch (e) {
          return null;
        }
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          if (onReady && this.enabled && this.ctx && this.ctx.state === 'running') {
            onReady();
          }
        }).catch(() => {});
      } else if (onReady && this.ctx.state === 'running') {
        onReady();
      }
      return this.ctx;
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensureContext(() => this.playClick());
      }
      return this.enabled;
    }

    tone(freq, dur, type = 'square', vol = 0.05, slideTo = null, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const safeDur = Math.max(0.02, dur);
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + safeDur);
      }

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + safeDur);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch (_) {}
      };
      osc.start(now);
      osc.stop(now + safeDur + 0.02);
    }

    playStep(isOldWing = false) {
      if (!this.enabled) return;
      const now = performance.now();
      if (now - this.lastStepAt < 210) return;
      this.lastStepAt = now;
      if (isOldWing) {
        this.tone(135 + Math.random() * 25, 0.045, 'triangle', 0.035, 70);
      } else {
        this.tone(240 + Math.random() * 30, 0.032, 'sine', 0.022, 160);
      }
    }

    playClick() {
      this.tone(540, 0.045, 'square', 0.035, 760);
    }

    playDoor(locked = false) {
      if (locked) {
        this.tone(170, 0.07, 'sawtooth', 0.05, 110);
        this.tone(130, 0.09, 'sawtooth', 0.05, 95, 0.08);
      } else {
        this.tone(260, 0.07, 'triangle', 0.05, 420);
        this.tone(420, 0.09, 'triangle', 0.04, 300, 0.06);
      }
    }

    playPickup() {
      this.tone(523.25, 0.07, 'square', 0.045);
      this.tone(659.25, 0.07, 'square', 0.045, null, 0.065);
      this.tone(783.99, 0.12, 'square', 0.045, null, 0.13);
    }

    playTaskComplete() {
      this.tone(523.25, 0.08, 'triangle', 0.06);
      this.tone(659.25, 0.08, 'triangle', 0.06, null, 0.08);
      this.tone(783.99, 0.09, 'triangle', 0.06, null, 0.16);
      this.tone(1046.5, 0.18, 'triangle', 0.065, null, 0.25);
    }

    playFlashlight() {
      this.tone(920, 0.028, 'square', 0.04, 480);
    }

    playMonitorBeep() {
      this.tone(880, 0.065, 'sine', 0.025);
    }

    playPowerOn() {
      this.tone(140, 0.18, 'sawtooth', 0.045, 320);
      this.tone(320, 0.22, 'triangle', 0.05, 640, 0.16);
    }

    playDiceTick() {
      this.tone(620 + Math.random() * 240, 0.025, 'square', 0.025);
    }

    playDiceSuccess(critical = false) {
      this.tone(523.25, 0.08, 'triangle', 0.06);
      this.tone(659.25, 0.09, 'triangle', 0.06, null, 0.08);
      this.tone(783.99, 0.12, 'triangle', 0.065, null, 0.16);
      if (critical) {
        this.tone(1046.5, 0.18, 'triangle', 0.07, null, 0.25);
        this.tone(1318.5, 0.24, 'triangle', 0.07, null, 0.34);
      }
    }

    playDiceFail() {
      this.tone(240, 0.12, 'triangle', 0.055, 190);
      this.tone(185, 0.2, 'sawtooth', 0.045, 120, 0.11);
    }

    playLevelUp() {
      this.tone(523.25, 0.08, 'triangle', 0.065);
      this.tone(659.25, 0.08, 'triangle', 0.065, null, 0.08);
      this.tone(783.99, 0.09, 'triangle', 0.065, null, 0.16);
      this.tone(1046.5, 0.26, 'triangle', 0.07, null, 0.25);
    }
  }

  G.audio = new RetroAudio();
})(window);
