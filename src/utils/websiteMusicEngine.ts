/**
 * ShagunShri Consent-Based Background Music Engine
 *
 * Uses pure browser Web Audio API gentle harmonic chimes & drone loops
 * so zero pre-consent network audio files are downloaded and zero uninvited
 * autoplay sound ever plays until a visitor explicitly clicks Play.
 */
import type { WebsiteMusicTrackId } from '../data/shagunlyData';

export interface MusicTrackMetadata {
  id: WebsiteMusicTrackId;
  title: string;
  subtitle: string;
  mood: string;
  tempoMs: number;
  scaleHz: number[];
  waveform: OscillatorType;
}

export const WEBSITE_MUSIC_TRACKS: MusicTrackMetadata[] = [
  {
    id: 'shehnai-morning',
    title: 'Morning Shehnai',
    subtitle: 'Soft Raag Bhupali auspicious morning notes',
    mood: 'Auspicious & Traditional',
    tempoMs: 1150,
    scaleHz: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
    waveform: 'sine',
  },
  {
    id: 'sitar-serenade',
    title: 'Sitar Serenade',
    subtitle: 'Warm evening plucked classical calm',
    mood: 'Romantic & Heritage',
    tempoMs: 920,
    scaleHz: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
    waveform: 'triangle',
  },
  {
    id: 'santoor-bliss',
    title: 'Santoor Bliss',
    subtitle: 'Kashmiri shimmer chimes for joyful milestones',
    mood: 'Serene & Celebratory',
    tempoMs: 780,
    scaleHz: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
    waveform: 'triangle',
  },
  {
    id: 'flute-garden',
    title: 'Bansuri Courtyard',
    subtitle: 'Gentle bamboo flute breeze for intimate gatherings',
    mood: 'Soft & Floral',
    tempoMs: 1280,
    scaleHz: [246.94, 293.66, 329.63, 392.0, 440.0, 493.88],
    waveform: 'sine',
  },
  {
    id: 'royal-sarangi',
    title: 'Darbar Resonance',
    subtitle: 'Deep palace evening drone and harmonic glow',
    mood: 'Grand & Royal',
    tempoMs: 1400,
    scaleHz: [220.0, 261.63, 329.63, 392.0, 440.0, 523.25],
    waveform: 'sine',
  },
];

export function getMusicTrackMeta(trackId?: WebsiteMusicTrackId): MusicTrackMetadata {
  return (
    WEBSITE_MUSIC_TRACKS.find((t) => t.id === trackId) || WEBSITE_MUSIC_TRACKS[0]
  );
}

class ConsentWebsiteMusicController {
  private audioCtx: AudioContext | null = null;
  private timerId: number | null = null;
  private droneOsc: OscillatorNode | null = null;
  private droneGain: GainNode | null = null;
  private isPlaying = false;
  private currentTrackId: WebsiteMusicTrackId = 'shehnai-morning';
  private volumePct = 35;
  private stepIdx = 0;

  private ensureAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public start(trackId: WebsiteMusicTrackId, volumePct = 35): boolean {
    const ctx = this.ensureAudioContext();
    if (!ctx) return false;
    this.stop();

    this.currentTrackId = trackId;
    this.volumePct = Math.max(5, Math.min(100, volumePct));
    const meta = getMusicTrackMeta(trackId);
    const masterLevel = (this.volumePct / 100) * 0.08;

    try {
      // Soft tanpura-inspired root drone
      const drone = ctx.createOscillator();
      const dGain = ctx.createGain();
      drone.type = 'sine';
      drone.frequency.setValueAtTime(meta.scaleHz[0] / 2, ctx.currentTime);
      dGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      dGain.gain.exponentialRampToValueAtTime(
        Math.max(0.002, masterLevel * 0.35),
        ctx.currentTime + 1.1
      );
      drone.connect(dGain);
      dGain.connect(ctx.destination);
      drone.start();
      this.droneOsc = drone;
      this.droneGain = dGain;
    } catch {
      // ignore audio init restrictions
    }

    const pattern = [0, 2, 4, 3, 5, 4, 2, 1];
    const playStep = () => {
      if (!this.audioCtx || !this.isPlaying) return;
      const now = this.audioCtx.currentTime;
      const noteFreq = meta.scaleHz[pattern[this.stepIdx % pattern.length]] || meta.scaleHz[0];
      this.stepIdx += 1;
      try {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = meta.waveform;
        osc.frequency.setValueAtTime(noteFreq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.004, masterLevel), now + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + meta.tempoMs / 1000);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(now);
        osc.stop(now + meta.tempoMs / 1000 + 0.05);
      } catch {
        // ignore oscillator stop edge
      }
    };

    this.isPlaying = true;
    playStep();
    this.timerId = window.setInterval(playStep, meta.tempoMs);
    return true;
  }

  public setVolume(volumePct: number) {
    this.volumePct = Math.max(5, Math.min(100, volumePct));
    if (this.droneGain && this.audioCtx) {
      const level = (this.volumePct / 100) * 0.08 * 0.35;
      this.droneGain.gain.setTargetAtTime(Math.max(0.001, level), this.audioCtx.currentTime, 0.2);
    }
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.droneOsc) {
      try {
        this.droneOsc.stop();
        this.droneOsc.disconnect();
      } catch {
        // ignore
      }
      this.droneOsc = null;
    }
    if (this.droneGain) {
      try {
        this.droneGain.disconnect();
      } catch {
        // ignore
      }
      this.droneGain = null;
    }
  }

  public getStatus() {
    return {
      isPlaying: this.isPlaying,
      trackId: this.currentTrackId,
      volumePct: this.volumePct,
    };
  }
}

export const websiteMusicController = new ConsentWebsiteMusicController();

const VISITOR_AUDIO_CONSENT_KEY = 'shagunshri_visitor_music_consent';

export function getVisitorMusicPreference(): 'unasked' | 'accepted' | 'muted' {
  if (typeof sessionStorage === 'undefined') return 'unasked';
  const raw = sessionStorage.getItem(VISITOR_AUDIO_CONSENT_KEY);
  if (raw === 'accepted' || raw === 'muted') return raw;
  return 'unasked';
}

export function saveVisitorMusicPreference(pref: 'accepted' | 'muted') {
  if (typeof sessionStorage === 'undefined') return;
  try {
    sessionStorage.setItem(VISITOR_AUDIO_CONSENT_KEY, pref);
  } catch {
    // ignore
  }
}
