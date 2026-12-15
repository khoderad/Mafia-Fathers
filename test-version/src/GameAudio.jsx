import { useEffect, useRef, useState } from 'react';

const AudioContextClass = typeof window !== 'undefined'
  ? (window.AudioContext || window.webkitAudioContext)
  : null;

function makeNoise(context, seconds = 3) {
  const length = Math.max(1, Math.floor(context.sampleRate * seconds));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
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
  const nodes = { context, master, ambience, music, effects, timers: [], oscillators: [], nightTimer: null, night: false };

  // Soft ocean surf: filtered, slowly swelling noise, never a harsh white-noise loop.
  const surfSource = context.createBufferSource();
  surfSource.buffer = makeNoise(context, 4);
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
  surfLfo.gain.gain.value = 0.025;
  nodes.oscillators.push(surfLfo.oscillator);

  // Distant city bed: quiet low-frequency traffic and coastal wind.
  const citySource = context.createBufferSource();
  citySource.buffer = makeNoise(context, 3);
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

  const windSource = context.createBufferSource();
  windSource.buffer = makeNoise(context, 5);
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

  // Deep, restrained tanker engine rumble.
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
    source.buffer = makeNoise(context, 1.8);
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

  // Occasional low marine horn, kept sparse so it does not become repetitive.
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
    osc.connect(gain); gain.connect(music);
    osc.start(time); osc.stop(time + 0.23);
  };
  const playSnare = (time) => {
    const source = context.createBufferSource();
    source.buffer = makeNoise(context, 0.22);
    const filter = context.createBiquadFilter();
    filter.type = 'highpass'; filter.frequency.value = 1300;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(0.055, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);
    source.connect(filter); filter.connect(gain); gain.connect(music);
    source.start(time); source.stop(time + 0.14);
  };
  const playHat = (time) => {
    const source = context.createBufferSource();
    source.buffer = makeNoise(context, 0.08);
    const filter = context.createBiquadFilter();
    filter.type = 'highpass'; filter.frequency.value = 6500;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.018, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
    source.connect(filter); filter.connect(gain); gain.connect(music);
    source.start(time); source.stop(time + 0.05);
  };
  const startNightMusic = () => {
    if (nodes.nightTimer) return;
    let beat = 0;
    nodes.nightTimer = window.setInterval(() => {
      if (context.state !== 'running') return;
      const at = context.currentTime + 0.025;
      if (beat % 4 === 0 || beat % 4 === 2) playKick(at);
      if (beat % 4 === 1 || beat % 4 === 3) playSnare(at);
      playHat(at);
      if (beat % 2 === 0) playHat(at + 0.29);
      beat = (beat + 1) % 16;
    }, 300);
    music.gain.setTargetAtTime((nodes.musicLevel ?? 0.48) * 0.52, context.currentTime, 0.8);
  };
  const stopNightMusic = () => {
    if (nodes.nightTimer) window.clearInterval(nodes.nightTimer);
    nodes.nightTimer = null;
    music.gain.setTargetAtTime(0, context.currentTime, 0.45);
  };
  nodes.setNight = enabled => {
    nodes.night = enabled;
    if (enabled) startNightMusic();
    else stopNightMusic();
  };
  nodes.setVolumes = ({ master: m, ambience: a, music: mu, effects: e }) => {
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
  nodes.timers.forEach(timer => window.clearTimeout(timer));
  if (nodes.nightTimer) window.clearInterval(nodes.nightTimer);
  nodes.oscillators.forEach(oscillator => { try { oscillator.stop(); } catch {} });
  try { nodes.context.close(); } catch {}
}

export default function GameAudio({ isNight = false }) {
  const engineRef = useRef(null);
  const [enabled, setEnabled] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const [volumes, setVolumes] = useState({ master: 0.8, ambience: 0.65, music: 0.48, effects: 0.7 });

  useEffect(() => {
    if (engineRef.current) engineRef.current.setNight(isNight);
  }, [isNight]);

  useEffect(() => {
    if (engineRef.current) engineRef.current.setVolumes(volumes);
  }, [volumes]);

  useEffect(() => () => stopSoundscape(engineRef.current), []);

  const toggleAudio = async () => {
    if (enabled) {
      setEnabled(false);
      if (engineRef.current) {
        engineRef.current.context.suspend();
      }
      return;
    }
    try {
      if (!engineRef.current) engineRef.current = startSoundscape();
      if (!engineRef.current) return;
      await engineRef.current.context.resume();
      engineRef.current.setNight(isNight);
      engineRef.current.setVolumes(volumes);
      setEnabled(true);
    } catch (error) {
      console.warn('Game audio could not start:', error);
    }
  };

  const updateVolume = (key, value) => setVolumes(current => ({ ...current, [key]: value / 100 }));

  return (
    <div style={{ position: 'absolute', top: 160, right: 14, zIndex: 12, fontFamily: 'inherit', color: '#fff3d4' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <button type="button" onClick={toggleAudio} aria-pressed={enabled} style={{ border: '1px solid rgba(255,255,255,.3)', borderRadius: 22, padding: '9px 13px', background: 'linear-gradient(145deg,rgba(255,255,255,.22),rgba(17,31,47,.88))', color: '#fff3d4', backdropFilter: 'blur(12px)', boxShadow: '0 4px 16px #0005', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}>
          {enabled ? '♫ صدا خاموش' : '♫ فعال‌سازی صدا'}
        </button>
        <button type="button" onClick={() => setPanelOpen(value => !value)} aria-label="تنظیمات صدا" title="تنظیمات صدا" style={{ width: 36, height: 36, border: '1px solid rgba(255,255,255,.3)', borderRadius: 13, background: 'rgba(17,31,47,.78)', color: '#fff3d4', backdropFilter: 'blur(12px)', fontSize: 16, cursor: 'pointer' }}>⚙</button>
      </div>
      {panelOpen && (
        <div style={{ width: 224, marginTop: 8, padding: 13, borderRadius: 16, border: '1px solid rgba(255,255,255,.24)', background: 'rgba(13,25,39,.9)', backdropFilter: 'blur(16px)', boxShadow: '0 8px 26px #0007' }}>
          <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: 1, marginBottom: 10 }}>تنظیمات صدا</div>
          {[
            ['master', 'صدای کلی'],
            ['ambience', 'محیط شهر و دریا'],
            ['music', 'موسیقی شب'],
            ['effects', 'افکت‌ها']
          ].map(([key, label]) => (
            <label key={key} style={{ display: 'block', marginBottom: 9, fontSize: 10 }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}><span>{label}</span><b>{Math.round(volumes[key] * 100)}٪</b></span>
              <input aria-label={label} type="range" min="0" max="100" value={Math.round(volumes[key] * 100)} onChange={event => updateVolume(key, Number(event.target.value))} style={{ width: '100%', accentColor: '#d8b66e' }} />
            </label>
          ))}
          <div style={{ fontSize: 9, color: 'rgba(255,243,212,.65)', lineHeight: 1.6 }}>برای شروع صدا، یک‌بار دکمه فعال‌سازی را لمس کن.</div>
        </div>
      )}
    </div>
  );
}
