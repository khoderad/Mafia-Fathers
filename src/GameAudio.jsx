import { useEffect, useRef } from 'react';

const AudioContextClass =
  typeof window !== 'undefined'
    ? window.AudioContext || window.webkitAudioContext
    : null;

function makeNoise(context, seconds = 3) {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28;
    data[i] = last;
  }
  return buffer;
}

function makeGain(context, destination, value = 0) {
  const gain = context.createGain();
  gain.gain.value = value;
  gain.connect(destination);
  return gain;
}

function makeOscillator(context, destination, type, frequency, gainValue) {
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.value = gainValue;
  oscillator.connect(gain);
  gain.connect(destination);
  oscillator.start();
  return { oscillator, gain };
}

function startSoundscape() {
  if (!AudioContextClass) return null;
  const context = new AudioContextClass();
  const master = context.createGain();
  master.gain.value = 0.8;
  master.connect(context.destination);

  const ambience = makeGain(context, master, 0.65);
  const music = makeGain(context, master, 0);
  const effects = makeGain(context, master, 0.7);
  // Pre-generate shared noise buffers once (zero per-beat / per-car GC churn).
  const noiseLong = makeNoise(context, 4);
  const noiseMid = makeNoise(context, 2);
  const noiseShort = makeNoise(context, 0.25);

  const nodes = {
    context,
    master,
    ambience,
    music,
    effects,
    timers: [],
    oscillators: [],
    nightTimer: null,
    night: false,
    musicLevel: 0.8,
    enabled: true,
  };

  // Soft ocean surf.
  const surfSource = context.createBufferSource();
  surfSource.buffer = noiseLong;
  surfSource.loop = true;
  const surfFilter = context.createBiquadFilter();
  surfFilter.type = 'lowpass';
  surfFilter.frequency.value = 520;
  const surfGain = context.createGain();
  surfGain.gain.value = 0.085;
  surfSource.connect(surfFilter);
  surfFilter.connect(surfGain);
  surfGain.connect(ambience);
  surfSource.start();
  const surfLfo = makeOscillator(context, surfGain, 'sine', 0.11, 0.025);
  nodes.oscillators.push(surfLfo.oscillator);

  // Distant city bed.
  const citySource = context.createBufferSource();
  citySource.buffer = noiseLong;
  citySource.loop = true;
  const cityFilter = context.createBiquadFilter();
  cityFilter.type = 'lowpass';
  cityFilter.frequency.value = 185;
  const cityGain = context.createGain();
  cityGain.gain.value = 0.035;
  citySource.connect(cityFilter);
  cityFilter.connect(cityGain);
  cityGain.connect(ambience);
  citySource.start();

  // Coastal wind.
  const windSource = context.createBufferSource();
  windSource.buffer = noiseMid;
  windSource.loop = true;
  const windFilter = context.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 360;
  windFilter.Q.value = 0.45;
  const windGain = context.createGain();
  windGain.gain.value = 0.018;
  windSource.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(ambience);
  windSource.start();

  // Deep tanker engine rumble.
  const shipOsc = makeOscillator(context, ambience, 'sawtooth', 43, 0.012);
  const shipFilter = context.createBiquadFilter();
  shipFilter.type = 'lowpass';
  shipFilter.frequency.value = 95;
  shipOsc.oscillator.disconnect();
  shipOsc.oscillator.connect(shipFilter);
  shipFilter.connect(shipOsc.gain);
  nodes.oscillators.push(shipOsc.oscillator);

  const playPassingCar = () => {
    if (context.state !== 'running') return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noiseMid;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + 0.9);
    filter.frequency.exponentialRampToValueAtTime(330, now + 2.2);
    const panner = context.createStereoPanner();
    const pan = Math.random() > 0.5 ? 1 : -1;
    panner.pan.setValueAtTime(-pan, now);
    panner.pan.linearRampToValueAtTime(pan, now + 2.2);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.7);
    gain.gain.linearRampToValueAtTime(0.0001, now + 2.2);
    source.connect(filter);
    filter.connect(panner);
    panner.connect(gain);
    gain.connect(ambience);
    source.start(now);
    source.stop(now + 2.25);
  };
  const scheduleCar = () => {
    playPassingCar();
    nodes.timers.push(window.setTimeout(scheduleCar, 9000 + Math.random() * 9000));
  };
  nodes.timers.push(window.setTimeout(scheduleCar, 3500));

  const playShipHorn = () => {
    if (context.state !== 'running') return;
    const now = context.currentTime;
    [110, 146.8].forEach((frequency, index) => {
      const osc = context.createOscillator();
      const gain = context.createGain();
      const filter = context.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.value = frequency;
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(index ? 0.012 : 0.018, now + 0.45);
      gain.gain.setValueAtTime(index ? 0.012 : 0.018, now + 1.7);
      gain.gain.linearRampToValueAtTime(0.0001, now + 2.8);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(effects);
      osc.start(now);
      osc.stop(now + 2.85);
    });
  };
  const scheduleHorn = () => {
    if (Math.random() > 0.35) playShipHorn();
    nodes.timers.push(window.setTimeout(scheduleHorn, 42000 + Math.random() * 22000));
  };
  nodes.timers.push(window.setTimeout(scheduleHorn, 18000));

  const playKick = (time) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.16);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.16, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22);
    osc.connect(gain);
    gain.connect(music);
    osc.start(time);
    osc.stop(time + 0.23);
  };
  const playSnare = (time) => {
    const source = context.createBufferSource();
    source.buffer = noiseShort;
    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1300;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.055, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(music);
    source.start(time);
    source.stop(time + 0.14);
  };
  const playHat = (time) => {
    const source = context.createBufferSource();
    source.buffer = noiseShort;
    const filter = context.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.018, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(music);
    source.start(time);
    source.stop(time + 0.05);
  };

  // Lookahead scheduler keeps night groove steady without setInterval jitter.
  let nextBeatTime = 0;
  let beat = 0;
  const startNightMusic = () => {
    if (nodes.nightTimer) return;
    nextBeatTime = context.currentTime + 0.05;
    nodes.nightTimer = window.setInterval(() => {
      if (context.state !== 'running') return;
      while (nextBeatTime < context.currentTime + 0.15) {
        if (beat % 4 === 0 || beat % 4 === 2) playKick(nextBeatTime);
        if (beat % 4 === 1 || beat % 4 === 3) playSnare(nextBeatTime);
        playHat(nextBeatTime);
        if (beat % 2 === 0) playHat(nextBeatTime + 0.15);
        nextBeatTime += 0.3;
        beat = (beat + 1) % 16;
      }
    }, 50);
    music.gain.setTargetAtTime(nodes.musicLevel * 0.52, context.currentTime, 0.8);
  };
  const stopNightMusic = () => {
    if (nodes.nightTimer) window.clearInterval(nodes.nightTimer);
    nodes.nightTimer = null;
    music.gain.setTargetAtTime(0, context.currentTime, 0.45);
  };

  nodes.setNight = (enabled) => {
    nodes.night = enabled;
    if (enabled) startNightMusic();
    else stopNightMusic();
  };
  nodes.setVolumes = ({ master: m, ambience: a, music: mu, effects: e }) => {
    nodes.musicLevel = mu;
    const now = context.currentTime;
    master.gain.setTargetAtTime(m, now, 0.08);
    ambience.gain.setTargetAtTime(a, now, 0.08);
    music.gain.setTargetAtTime(nodes.night ? mu * 0.52 : 0, now, 0.08);
    effects.gain.setTargetAtTime(e, now, 0.08);
  };

  return nodes;
}

function stopSoundscape(nodes) {
  if (!nodes) return;
  nodes.timers.forEach((timer) => window.clearTimeout(timer));
  if (nodes.nightTimer) window.clearInterval(nodes.nightTimer);
  nodes.oscillators.forEach((oscillator) => {
    try {
      oscillator.stop();
    } catch {
      // Oscillator may already be stopped.
    }
  });
  try {
    nodes.context.close()?.catch?.(() => {});
  } catch {
    // Ignore close errors during unmount.
  }
}

export default function GameAudio({ isNight = false }) {
  const engineRef = useRef(null);
  const nightRef = useRef(isNight);

  useEffect(() => {
    nightRef.current = isNight;
    if (engineRef.current) engineRef.current.setNight(isNight);
  }, [isNight]);

  useEffect(() => {
    const handleVisibility = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (document.hidden && engine.context.state === 'running') {
        engine.context.suspend().catch(() => {});
      } else if (!document.hidden && engine.enabled && engine.context.state === 'suspended') {
        engine.context.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    const handleSettings = async (event) => {
      const detail = event.detail || {};
      const levels = detail.levels || {};
      const master = Math.max(0, Math.min(100, Number(levels.master ?? 70))) / 100;
      const city = Math.max(0, Math.min(100, Number(levels.city ?? 60))) / 100;
      const music = Math.max(0, Math.min(100, Number(levels.music ?? 80))) / 100;
      if (!detail.enabled) {
        if (engineRef.current) {
          engineRef.current.enabled = false;
          if (engineRef.current.context.state === 'running') {
            try {
              await engineRef.current.context.suspend();
            } catch {
              // Ignore suspend errors.
            }
          }
        }
        return;
      }
      try {
        if (!engineRef.current) engineRef.current = startSoundscape();
        if (!engineRef.current) return;
        engineRef.current.enabled = true;
        await engineRef.current.context.resume();
        engineRef.current.setNight(nightRef.current);
        engineRef.current.setVolumes({ master, ambience: city, music, effects: master });
      } catch (error) {
        console.warn('Game audio settings could not be applied:', error);
      }
    };
    window.addEventListener('mf-audio-settings-change', handleSettings);
    return () => window.removeEventListener('mf-audio-settings-change', handleSettings);
  }, []);

  useEffect(() => {
    const playTone = (frequencies, { duration = 0.3, volume = 0.055, wave = 'sine', spacing = 0.045 } = {}) => {
      const engine = engineRef.current;
      if (!engine || engine.context.state !== 'running') return;
      const context = engine.context;
      const now = context.currentTime;
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      gain.connect(engine.effects);
      frequencies.forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        oscillator.type = wave;
        oscillator.frequency.setValueAtTime(frequency, now + index * spacing);
        oscillator.connect(gain);
        oscillator.start(now + index * spacing);
        oscillator.stop(now + duration + 0.02);
      });
    };
    const handleBuildingSelect = (event) => {
      const type = event.detail?.type || 'building';
      const patterns = {
        home: [520, 780], largeHome: [490, 735], skylineHome: [560, 840],
        shop: [620, 930], police: [540, 810], hospital: [590, 885],
        bank: [500, 750], townhall: [470, 705], club: [420, 630],
        casino: [450, 675], tower: [560, 840], gunshop: [390, 585],
        court: [480, 720], taxi: [600, 900], realtor: [530, 795],
        factory: [360, 540], building: [520, 780],
      };
      playTone(patterns[type] || patterns.building, { duration: 0.24, volume: 0.045, spacing: 0.035 });
    };
    const handleBuildingEnter = () => playTone([392, 523, 659], { duration: 0.42, volume: 0.065, spacing: 0.065 });
    const handleBuildingClear = () => playTone([520, 390], { duration: 0.19, volume: 0.025, spacing: 0.055 });

    window.addEventListener('mf-building-select', handleBuildingSelect);
    window.addEventListener('mf-building-enter', handleBuildingEnter);
    window.addEventListener('mf-building-deselect', handleBuildingClear);
    return () => {
      window.removeEventListener('mf-building-select', handleBuildingSelect);
      window.removeEventListener('mf-building-enter', handleBuildingEnter);
      window.removeEventListener('mf-building-deselect', handleBuildingClear);
    };
  }, []);

  useEffect(() => () => stopSoundscape(engineRef.current), []);
  return null;
}
