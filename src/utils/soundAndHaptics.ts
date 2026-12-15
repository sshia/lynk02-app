// 离线 Web Audio 车载音效合成器 + 安卓真机震动反馈 + 小憩模式白噪音引擎

class SoundAndHapticsEngine {
  private ctx: AudioContext | null = null;
  private noiseNode: AudioNode | null = null;
  private noiseGain: GainNode | null = null;
  public soundEnabled = true;
  public hapticEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public vibrate(pattern: number | number[] = 18) {
    if (!this.hapticEnabled) return;
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported browser restrictions
      }
    }
  }

  public playTap() {
    this.vibrate(12);
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.035);

    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.04);
  }

  // 锁车/解锁电子“啾啾”提示音
  public playLockChirp(isLocking: boolean) {
    this.vibrate(isLocking ? [28] : [20, 45, 20]);
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pulses = isLocking ? [0] : [0, 0.11];
    pulses.forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = ctx.currentTime + offset;
      const baseFreq = isLocking ? 1480 : 1720;
      osc.frequency.setValueAtTime(baseFreq, start);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, start + 0.06);

      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.08);
    });
  }

  // 寻车汽车双音蜗牛喇叭 + 双闪继电器音效
  public playHornAndFlash(withHorn: boolean) {
    this.vibrate(withHorn ? [80, 90, 80, 90, 120] : [25, 120, 25, 120]);
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (withHorn) {
      // 欧洲车系经典 F4 + A4 双音喇叭和弦 (349Hz + 440Hz)
      [0, 0.34].forEach((offset) => {
        const start = ctx.currentTime + offset;
        [349.23, 440].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, start);

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1450, start);

          gain.gain.setValueAtTime(0.09, start);
          gain.gain.setValueAtTime(0.09, start + 0.16);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(start);
          osc.stop(start + 0.23);
        });
      });
    } else {
      // 仅闪灯时的转向灯继电器咔哒声
      [0, 0.35, 0.7, 1.05].forEach((offset, idx) => {
        const start = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(idx % 2 === 0 ? 920 : 680, start);
        gain.gain.setValueAtTime(0.05, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.025);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.03);
      });
    }
  }

  // Drive-E 2.0TD 点火启动低频轰鸣模拟
  public playEngineStart(starting: boolean) {
    this.vibrate(starting ? [35, 30, 45, 25, 110] : [40]);
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(260, now);

    osc.type = 'sawtooth';
    if (starting) {
      osc.frequency.setValueAtTime(52, now);
      osc.frequency.linearRampToValueAtTime(125, now + 0.28);
      osc.frequency.exponentialRampToValueAtTime(74, now + 0.75);
      gain.gain.setValueAtTime(0.02, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.26);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.82);
    } else {
      osc.frequency.setValueAtTime(75, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    }
  }

  // 小憩模式真实助眠环境白噪音 ('rain' | 'waves' | 'forest')
  public startAmbientSound(type: 'rain' | 'waves' | 'forest') {
    this.stopAmbientSound();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.03 * white) / 1.03;
      lastOut = output[i];
      output[i] *= 2.8;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    if (type === 'rain') {
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.55;
    } else if (type === 'waves') {
      filter.type = 'lowpass';
      filter.frequency.value = 380;
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 620;
      filter.Q.value = 0.9;
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.8);

    // 海浪起伏调制
    if (type === 'waves') {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14; // ~7秒一次海浪潮汐
      lfoGain.gain.value = 0.1;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      lfo.start();
    }

    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();

    this.noiseNode = source;
    this.noiseGain = gain;
  }

  public stopAmbientSound() {
    if (this.noiseNode) {
      try {
        if (this.noiseGain && this.ctx) {
          this.noiseGain.gain.setValueAtTime(0.001, this.ctx.currentTime);
        }
        (this.noiseNode as AudioBufferSourceNode).stop();
        this.noiseNode.disconnect();
      } catch {
        // already stopped
      }
      this.noiseNode = null;
      this.noiseGain = null;
    }
  }
}

export const feedback = new SoundAndHapticsEngine();
