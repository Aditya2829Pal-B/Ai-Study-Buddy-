// Web Audio API Procedural Ambient Sound Engine
// 100% offline, zero external audio asset dependencies, instantaneous playback

export type AmbientSoundType = 'rain' | 'lofi' | 'whiteNoise' | 'waves';

export interface AmbientTrackConfig {
  id: AmbientSoundType;
  name: string;
  description: string;
  icon: string;
  defaultVolume: number;
}

export const AMBIENT_TRACKS: AmbientTrackConfig[] = [
  {
    id: 'rain',
    name: 'Gentle Rain',
    description: 'Soothing rainfall with gentle droplet textures',
    icon: 'CloudRain',
    defaultVolume: 0.6,
  },
  {
    id: 'lofi',
    name: 'Lo-Fi Chill Chords',
    description: 'Warm analog electric piano with subtle vinyl warmth',
    icon: 'Radio',
    defaultVolume: 0.5,
  },
  {
    id: 'whiteNoise',
    name: 'Deep Focus Noise',
    description: 'Smooth pink-filtered noise to block background distractions',
    icon: 'Wind',
    defaultVolume: 0.4,
  },
  {
    id: 'waves',
    name: 'Ocean Waves',
    description: 'Rhythmic tidal swells and calming shoreline resonance',
    icon: 'Waves',
    defaultVolume: 0.5,
  },
];

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  public analyser: AnalyserNode | null = null;

  private isRunning: boolean = false;
  private trackGains: Partial<Record<AmbientSoundType, GainNode>> = {};
  private activeTracks: Set<AmbientSoundType> = new Set();

  // Internal generators / nodes
  private rainNodes: { source: AudioNode; filter: BiquadFilterNode }[] = [];
  private noiseNodes: { source: AudioNode; filter: BiquadFilterNode }[] = [];
  private waveNodes: { source: AudioNode; lfo: OscillatorNode; lfoGain: GainNode }[] = [];
  private lofiInterval: number | null = null;
  private lofiNodes: AudioNode[] = [];

  private getAudioContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.8;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public getTrackGain(type: AmbientSoundType): GainNode {
    const ctx = this.getAudioContext();
    if (!this.trackGains[type]) {
      const gain = ctx.createGain();
      const defaultVol = AMBIENT_TRACKS.find(t => t.id === type)?.defaultVolume ?? 0.5;
      gain.gain.setValueAtTime(defaultVol, ctx.currentTime);
      gain.connect(this.masterGain!);
      this.trackGains[type] = gain;
    }
    return this.trackGains[type]!;
  }

  // --- 1. Rain Synthesizer ---
  private startRain() {
    const ctx = this.getAudioContext();
    const trackGain = this.getTrackGain('rain');

    // Create pink noise buffer
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
      b6 = white * 0.115926;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    // Filter to sound like rain falling
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1400, ctx.currentTime);

    const highpass = ctx.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.setValueAtTime(300, ctx.currentTime);

    noise.connect(lowpass);
    lowpass.connect(highpass);
    highpass.connect(trackGain);

    noise.start();
    this.rainNodes.push({ source: noise, filter: lowpass });
  }

  private stopRain() {
    this.rainNodes.forEach(n => {
      try {
        (n.source as AudioBufferSourceNode).stop();
        n.source.disconnect();
        n.filter.disconnect();
      } catch {}
    });
    this.rainNodes = [];
  }

  // --- 2. White / Pink Focus Noise ---
  private startWhiteNoise() {
    const ctx = this.getAudioContext();
    const trackGain = this.getTrackGain('whiteNoise');

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.08;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    // Lowpass filter for smooth, warm pink noise without harsh treble
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, ctx.currentTime);

    source.connect(filter);
    filter.connect(trackGain);
    source.start();

    this.noiseNodes.push({ source, filter });
  }

  private stopWhiteNoise() {
    this.noiseNodes.forEach(n => {
      try {
        (n.source as AudioBufferSourceNode).stop();
        n.source.disconnect();
        n.filter.disconnect();
      } catch {}
    });
    this.noiseNodes = [];
  }

  // --- 3. Ocean Waves ---
  private startWaves() {
    const ctx = this.getAudioContext();
    const trackGain = this.getTrackGain('waves');

    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.15;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, ctx.currentTime);

    const waveGain = ctx.createGain();
    waveGain.gain.setValueAtTime(0.2, ctx.currentTime);

    // LFO to simulate rolling wave swells (~0.12 Hz, ~8.3 second wave cycle)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.12, ctx.currentTime);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.25, ctx.currentTime);

    lfo.connect(lfoGain);
    lfoGain.connect(waveGain.gain);

    noise.connect(filter);
    filter.connect(waveGain);
    waveGain.connect(trackGain);

    noise.start();
    lfo.start();

    this.waveNodes.push({ source: noise, lfo, lfoGain });
  }

  private stopWaves() {
    this.waveNodes.forEach(n => {
      try {
        (n.source as AudioBufferSourceNode).stop();
        n.lfo.stop();
        n.source.disconnect();
        n.lfo.disconnect();
        n.lfoGain.disconnect();
      } catch {}
    });
    this.waveNodes = [];
  }

  // --- 4. Lo-Fi Chill Chords & Vinyl Texture ---
  private startLoFi() {
    const ctx = this.getAudioContext();
    const trackGain = this.getTrackGain('lofi');

    // Vinyl crackle generator
    const crackleBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const cData = crackleBuffer.getChannelData(0);
    for (let i = 0; i < cData.length; i++) {
      // Occasional crackle burst
      if (Math.random() < 0.001) {
        cData[i] = (Math.random() * 2 - 1) * 0.12;
      } else {
        cData[i] = (Math.random() * 2 - 1) * 0.004;
      }
    }
    const crackle = ctx.createBufferSource();
    crackle.buffer = crackleBuffer;
    crackle.loop = true;
    const crackleFilter = ctx.createBiquadFilter();
    crackleFilter.type = 'bandpass';
    crackleFilter.frequency.setValueAtTime(2200, ctx.currentTime);
    crackle.connect(crackleFilter);
    crackleFilter.connect(trackGain);
    crackle.start();
    this.lofiNodes.push(crackle, crackleFilter);

    // Warm Lo-Fi Progression: Dm9 -> G13 -> Cmaj9 -> Am9
    // Frequencies (Hz):
    const chords = [
      [146.83, 220.00, 261.63, 329.63], // D3, A3, C4, E4
      [196.00, 246.94, 329.63, 392.00], // G3, B3, E4, G4
      [130.81, 196.00, 246.94, 293.66], // C3, G3, B3, D4
      [220.00, 261.63, 329.63, 392.00], // A3, C4, E4, G4
    ];

    let chordIndex = 0;

    const playNextChord = () => {
      if (!this.activeTracks.has('lofi') || !this.isRunning) return;

      const currentChord = chords[chordIndex];
      chordIndex = (chordIndex + 1) % chords.length;

      const now = ctx.currentTime;
      const duration = 3.6; // duration in seconds

      currentChord.forEach((freq, noteIdx) => {
        // Dual oscillator for rich chorus detuning
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        osc1.type = 'triangle';
        osc2.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.frequency.setValueAtTime(freq * 1.002, now); // subtle detune

        const noteGain = ctx.createGain();
        // Attack, Decay, Sustain, Release
        noteGain.gain.setValueAtTime(0.001, now);
        noteGain.gain.exponentialRampToValueAtTime(0.05 / (noteIdx + 1), now + 0.4);
        noteGain.gain.exponentialRampToValueAtTime(0.025 / (noteIdx + 1), now + 2.0);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now);

        osc1.connect(noteGain);
        osc2.connect(noteGain);
        noteGain.connect(filter);
        filter.connect(trackGain);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + duration + 0.1);
        osc2.stop(now + duration + 0.1);
      });
    };

    playNextChord();
    this.lofiInterval = window.setInterval(playNextChord, 3800);
  }

  private stopLoFi() {
    if (this.lofiInterval !== null) {
      clearInterval(this.lofiInterval);
      this.lofiInterval = null;
    }
    this.lofiNodes.forEach(node => {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {}
    });
    this.lofiNodes = [];
  }

  // --- Public Controls ---

  public toggleTrack(type: AmbientSoundType): boolean {
    if (this.activeTracks.has(type)) {
      this.disableTrack(type);
      return false;
    } else {
      this.enableTrack(type);
      return true;
    }
  }

  public enableTrack(type: AmbientSoundType) {
    this.getAudioContext();
    this.activeTracks.add(type);
    if (this.isRunning) {
      this.startTrackSound(type);
    }
  }

  public disableTrack(type: AmbientSoundType) {
    this.activeTracks.delete(type);
    this.stopTrackSound(type);
  }

  private startTrackSound(type: AmbientSoundType) {
    switch (type) {
      case 'rain':
        this.stopRain();
        this.startRain();
        break;
      case 'whiteNoise':
        this.stopWhiteNoise();
        this.startWhiteNoise();
        break;
      case 'waves':
        this.stopWaves();
        this.startWaves();
        break;
      case 'lofi':
        this.stopLoFi();
        this.startLoFi();
        break;
    }
  }

  private stopTrackSound(type: AmbientSoundType) {
    switch (type) {
      case 'rain':
        this.stopRain();
        break;
      case 'whiteNoise':
        this.stopWhiteNoise();
        break;
      case 'waves':
        this.stopWaves();
        break;
      case 'lofi':
        this.stopLoFi();
        break;
    }
  }

  public setTrackVolume(type: AmbientSoundType, volume: number) {
    if (this.trackGains[type] && this.ctx) {
      this.trackGains[type]!.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime);
    }
  }

  public setMasterVolume(volume: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime);
    }
  }

  public playAllActive() {
    this.getAudioContext();
    this.isRunning = true;
    this.activeTracks.forEach(type => {
      this.startTrackSound(type);
    });
  }

  public pauseAll() {
    this.isRunning = false;
    this.stopRain();
    this.stopWhiteNoise();
    this.stopWaves();
    this.stopLoFi();
  }

  public getIsRunning(): boolean {
    return this.isRunning;
  }

  public getActiveTracks(): Set<AmbientSoundType> {
    return new Set(this.activeTracks);
  }

  public dispose() {
    this.pauseAll();
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const ambientEngine = new AmbientAudioEngine();
