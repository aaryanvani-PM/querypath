"use client";

import type { StoryBackdropId } from "./types";

/**
 * Local-only Web Audio API ambience + SFX engine paired with browser
 * SpeechSynthesis voice acting for story scenes. Zero external audio files,
 * zero network calls — works identically in server and static GitHub Pages builds.
 */

type VoiceProfile = {
  pitch: number;
  rate: number;
  preferFemale?: boolean;
};

const SPEAKER_PROFILES: Record<string, VoiceProfile> = {
  maren: { pitch: 1.04, rate: 0.98, preferFemale: true },
  ivy: { pitch: 1.18, rate: 1.04, preferFemale: true },
  dev: { pitch: 0.92, rate: 1.0, preferFemale: false },
  theo: { pitch: 0.98, rate: 1.02, preferFemale: false },
  narrator: { pitch: 0.95, rate: 0.93, preferFemale: true },
  you: { pitch: 1.0, rate: 1.03, preferFemale: false },
};

const FEMALE_HINTS =
  /samantha|karen|moira|tessa|fiona|victoria|ava|allison|susan|zira|aria|jenny|sonia|natasha|google uk english female|google us english/i;
const MALE_HINTS =
  /daniel|alex|fred|oliver|tom|aaron|arthur|gordon|rishi|david|mark|guy|ryan|google uk english male/i;

class StoryAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientNodes: Array<{ stop?: () => void; disconnect: () => void }> = [];
  private timers: number[] = [];
  private currentBackdrop: StoryBackdropId | null = null;
  private ambientActive = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.7;
      this.masterGain.connect(this.ctx.destination);
      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0;
      this.ambientGain.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {
        // Autoplay policy can suspend until the next gesture.
      });
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 3, pink = true): AudioBuffer {
    const length = ctx.sampleRate * seconds;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    if (!pink) {
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      return buffer;
    }
    // Simple Voss-like pink noise filter for warm café/breeze/wave textures.
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.5;
    }
    return buffer;
  }

  private clearAmbientNodes() {
    for (const timer of this.timers) window.clearInterval(timer);
    this.timers = [];
    for (const node of this.ambientNodes) {
      try {
        node.stop?.();
      } catch {
        // Ignore already-stopped oscillators/sources.
      }
      try {
        node.disconnect();
      } catch {
        // Ignore disconnect failures.
      }
    }
    this.ambientNodes = [];
  }

  /** Plays a soft ceramic cup clink (for café counter scenes). */
  private playCupClink() {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || !this.ambientActive) return;
    const now = ctx.currentTime;
    for (const [freq, delay, vol] of [
      [1950, 0, 0.025],
      [2980, 0.02, 0.014],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 140, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(vol, now + delay + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.22);
      osc.connect(gain);
      gain.connect(this.ambientGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.25);
    }
  }

  /** Plays a distant gentle morning bird chirp (for street scenes). */
  private playBirdChirp() {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || !this.ambientActive) return;
    const now = ctx.currentTime;
    const base = 1800 + Math.random() * 700;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.38, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(base * 1.12, now + 0.17);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.02, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(gain);
    gain.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /** Plays a warm twilight wind-chime note (for terrace scenes). */
  private playTerraceChime() {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || !this.ambientActive) return;
    const notes = [523.25, 587.33, 659.25, 783.99, 880];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.018, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc.connect(gain);
    gain.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 1.5);
  }

  /** Soft steam hiss burst for the espresso bar backdrop. */
  private playEspressoSteam() {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || !this.ambientActive) return;
    const src = ctx.createBufferSource();
    src.buffer = this.createNoiseBuffer(ctx, 1.4, false);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 3200;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.018, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambientGain);
    src.start(now);
    src.stop(now + 1.35);
  }

  startAmbient(backdrop: StoryBackdropId) {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) return;
    if (this.ambientActive && this.currentBackdrop === backdrop) return;

    this.clearAmbientNodes();
    this.currentBackdrop = backdrop;
    this.ambientActive = true;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 4, true);
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    const bedGain = ctx.createGain();

    if (backdrop === "cafe-counter") {
      // Warm muffled room murmur + occasional clink & steam hiss
      filter.type = "lowpass";
      filter.frequency.value = 460;
      bedGain.gain.value = 0.26;
      const clinkTimer = window.setInterval(() => {
        if (Math.random() < 0.65) this.playCupClink();
      }, 4200);
      const steamTimer = window.setInterval(() => {
        if (Math.random() < 0.45) this.playEspressoSteam();
      }, 8500);
      this.timers.push(clinkTimer, steamTimer);
    } else if (backdrop === "cafe-street") {
      // Sunny morning air + gentle distant birds
      filter.type = "bandpass";
      filter.frequency.value = 620;
      filter.Q.value = 0.55;
      bedGain.gain.value = 0.14;
      const birdTimer = window.setInterval(() => {
        if (Math.random() < 0.6) this.playBirdChirp();
      }, 3900);
      this.timers.push(birdTimer);
    } else if (backdrop === "cafe-waterfront") {
      // Rolling harbor waves modulated with a slow LFO
      filter.type = "lowpass";
      filter.frequency.value = 520;
      bedGain.gain.value = 0.24;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = 0.16;
      lfoGain.gain.value = 220;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      this.ambientNodes.push(lfo, lfoGain);
    } else if (backdrop === "cafe-terrace") {
      // Golden-hour terrace breeze + soft occasional chimes
      filter.type = "lowpass";
      filter.frequency.value = 390;
      bedGain.gain.value = 0.18;
      const chimeTimer = window.setInterval(() => {
        if (Math.random() < 0.55) this.playTerraceChime();
      }, 5200);
      this.timers.push(chimeTimer);
    } else if (backdrop === "bookstore" || backdrop === "library") {
      // Quiet timber reading room tone + gentle page-turn whispers
      filter.type = "lowpass";
      filter.frequency.value = 310;
      bedGain.gain.value = 0.12;
      const pageTimer = window.setInterval(() => {
        if (Math.random() < 0.4) this.playEspressoSteam();
      }, 7400);
      this.timers.push(pageTimer);
    } else {
      // Modern analytics studio / interview room subtle soft air bed + chime
      filter.type = "lowpass";
      filter.frequency.value = 340;
      bedGain.gain.value = 0.11;
      const chimeTimer = window.setInterval(() => {
        if (Math.random() < 0.35) this.playTerraceChime();
      }, 9000);
      this.timers.push(chimeTimer);
    }

    noise.connect(filter);
    filter.connect(bedGain);
    bedGain.connect(this.ambientGain);
    noise.start();
    this.ambientNodes.push(noise, filter, bedGain);

    // Smoothly fade ambient bed in.
    const now = ctx.currentTime;
    this.ambientGain.gain.cancelScheduledValues(now);
    this.ambientGain.gain.setValueAtTime(Math.max(0.0001, this.ambientGain.gain.value), now);
    this.ambientGain.gain.linearRampToValueAtTime(0.62, now + 0.55);
  }

  stopAmbient() {
    this.ambientActive = false;
    this.currentBackdrop = null;
    if (this.ctx && this.ambientGain) {
      const now = this.ctx.currentTime;
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.setValueAtTime(this.ambientGain.gain.value, now);
      this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);
    }
    window.setTimeout(() => {
      if (!this.ambientActive) this.clearAmbientNodes();
    }, 280);
  }

  /** Crisp comic bubble pop SFX when stepping through lines. */
  playBubblePop() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.095);
  }

  /** Tactile celebratory chord + stamp thud when a query passes. */
  playVerifiedStamp() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Warm major triad chime
    for (const [freq, delay] of [
      [523.25, 0],
      [659.25, 0.07],
      [783.99, 0.14],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.09, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.58);
    }

    // Soft stamp thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = "sine";
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    thudGain.gain.setValueAtTime(0.14, now);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.16);
  }
}

let singleton: StoryAudioEngine | null = null;

export function getStoryAudio(): StoryAudioEngine {
  if (!singleton) singleton = new StoryAudioEngine();
  return singleton;
}

export function isSpeechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

let activeAudioElement: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {
      // Ignore playback stop errors.
    }
    activeAudioElement = null;
  }
  if (!isSpeechSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis cancellation failures.
  }
}

/** Plays a pre-recorded neural voice MP3 clip (returns false if no clip is provided). */
export function playVoiceClip(
  src: string,
  onEnd?: () => void,
  playbackRate = 1,
): boolean {
  if (typeof window === "undefined" || !src) return false;
  stopSpeaking();
  try {
    const audio = new Audio(src);
    audio.volume = 0.96;
    audio.playbackRate = playbackRate;
    activeAudioElement = audio;
    audio.onended = () => {
      if (activeAudioElement === audio) activeAudioElement = null;
      onEnd?.();
    };
    audio.onerror = () => {
      if (activeAudioElement === audio) activeAudioElement = null;
      onEnd?.();
    };
    void audio.play().catch(() => {
      if (activeAudioElement === audio) activeAudioElement = null;
      onEnd?.();
    });
    return true;
  } catch {
    return false;
  }
}

function pickVoice(profile: VoiceProfile, speakerId: string): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  const english = voices.filter((voice) => /^en/i.test(voice.lang));
  if (english.length === 0) return null;
  const preferred = english.filter((voice) =>
    profile.preferFemale ? FEMALE_HINTS.test(voice.name) : MALE_HINTS.test(voice.name),
  );
  const pool = preferred.length > 0 ? preferred : english;
  // Deterministically spread characters across distinct installed voices.
  const hash = speakerId.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return pool[hash % pool.length] ?? pool[0] ?? null;
}

/**
 * Speaks a line with character-tuned pitch, rate, and voice selection.
 * Calls `onEnd` when finished (or immediately if SpeechSynthesis is unavailable).
 */
export function speakLine(
  speakerId: string,
  text: string,
  onEnd?: () => void,
  playbackRate = 1,
): void {
  if (!isSpeechSupported()) {
    onEnd?.();
    return;
  }
  stopSpeaking();
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    const profile = SPEAKER_PROFILES[speakerId] ?? SPEAKER_PROFILES.narrator;
    const voice = pickVoice(profile, speakerId);
    if (voice) utterance.voice = voice;
    utterance.pitch = profile.pitch;
    utterance.rate = Math.max(0.7, Math.min(1.5, profile.rate * playbackRate));
    utterance.volume = 0.92;
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onEnd?.();
  }
}
