const fs = require('fs');
const path = require('path');

const SAMPLE_RATE = 22050;
const DURATION_SECONDS = 24;
const CROSSFADE_SECONDS = 2;
const TARGET_PEAK = 0.84;
const TARGET_RMS = 0.18;
const OUTPUT = path.join(__dirname, '..', 'assets', 'sounds');

const definitions = [
  { id: 'white-noise', seed: 183745, kind: 'white', label: 'White Noise' },
  { id: 'pink-noise', seed: 927413, kind: 'pink', label: 'Pink Noise' },
  { id: 'brown-noise', seed: 410297, kind: 'brown', label: 'Brown Noise' },
  { id: 'green-noise', seed: 775301, kind: 'green', label: 'Green Noise' },
  { id: 'low-fan', seed: 621109, kind: 'lowFan', label: 'Low Fan' },
  { id: 'box-fan', seed: 349819, kind: 'boxFan', label: 'Box Fan' },
  { id: 'soft-rain', seed: 552007, kind: 'softRain', label: 'Soft Rain' },
  { id: 'heavy-rain', seed: 864233, kind: 'heavyRain', label: 'Heavy Rain' },
  { id: 'fireplace', seed: 235877, kind: 'fireplace', label: 'Fireplace' },
  { id: 'night-coast', seed: 998269, kind: 'nightCoast', label: 'Night Coast' },
  { id: 'rainforest', seed: 614821, kind: 'rainforest', label: 'Rainforest' },
  { id: 'thunderstorm-rain', seed: 441209, kind: 'thunderstormRain', label: 'Thunderstorm Rain' },
  { id: 'forest-stream', seed: 773154, kind: 'forestStream', label: 'Forest Stream' },
  { id: 'night-wind', seed: 290861, kind: 'nightWind', label: 'Night Wind' },
  { id: 'ocean-waves', seed: 518473, kind: 'oceanWaves', label: 'Ocean Waves' },
  { id: 'distant-thunder', seed: 906337, kind: 'distantThunder', label: 'Distant Thunder' },
];

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function noise(count, random) {
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) out[i] = random() * 2 - 1;
  return out;
}

function biquad(input, type, freq, q = 0.707) {
  const out = new Float64Array(input.length);
  const w0 = 2 * Math.PI * Math.min(freq, SAMPLE_RATE * 0.45) / SAMPLE_RATE;
  const cos = Math.cos(w0);
  const sin = Math.sin(w0);
  const alpha = sin / (2 * q);
  let b0;
  let b1;
  let b2;
  if (type === 'lowpass') {
    b0 = (1 - cos) / 2;
    b1 = 1 - cos;
    b2 = (1 - cos) / 2;
  } else if (type === 'highpass') {
    b0 = (1 + cos) / 2;
    b1 = -(1 + cos);
    b2 = (1 + cos) / 2;
  } else {
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
  }
  const a0 = 1 + alpha;
  const a1 = -2 * cos;
  const a2 = 1 - alpha;
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i];
    const y0 = (b0 / a0) * x0 + (b1 / a0) * x1 + (b2 / a0) * x2 - (a1 / a0) * y1 - (a2 / a0) * y2;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

function cascade(input, type, freq, q, passes) {
  let out = input;
  for (let i = 0; i < passes; i++) out = biquad(out, type, freq, q);
  return out;
}

function pinkNoise(count, random) {
  const out = new Float64Array(count);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < count; i++) {
    const white = random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    out[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
  }
  return out;
}

function brownNoise(count, random) {
  const out = new Float64Array(count);
  let value = 0;
  for (let i = 0; i < count; i++) {
    value = value * 0.998 + (random() * 2 - 1) * 0.028;
    out[i] = value;
  }
  return cascade(out, 'lowpass', 140, 0.7, 3);
}

function seamless(periodSeconds, t, phase = 0) {
  return 0.5 + 0.5 * Math.sin((t / periodSeconds) * Math.PI * 2 + phase);
}

function addDrops(target, random, density, amplitude, decay, toneHz) {
  let env = 0;
  let low = 0;
  let high = 0;
  const bright = Math.min(0.72, Math.max(0.06, toneHz / 7000));
  for (let i = 0; i < target.length; i++) {
    if (random() < density) env = amplitude * (0.4 + random() * 0.6);
    env *= decay;
    low += bright * ((random() * 2 - 1) - low);
    high += 0.18 * (low - high);
    target[i] += (low - high) * env;
  }
}

function addBubbles(target, random, density, amplitude, decay, toneHz) {
  let env = 0;
  let phase = 0;
  const step = (toneHz / SAMPLE_RATE) * Math.PI * 2;
  for (let i = 0; i < target.length; i++) {
    if (random() < density) {
      env = amplitude * (0.45 + random() * 0.55);
      phase = random() * Math.PI * 2;
    }
    env *= decay;
    phase += step;
    target[i] += Math.sin(phase) * env;
  }
}

function thunderRoll(t, phase = 0) {
  const rise = seamless(8, t, phase);
  const drift = seamless(12, t, phase + 1.4);
  return 0.48 + 0.52 * Math.pow(rise, 1.45) * (0.62 + 0.38 * drift);
}

function mix(count, parts) {
  const out = new Float64Array(count);
  for (const [signal, gain] of parts) {
    for (let i = 0; i < count; i++) out[i] += signal[i] * (typeof gain === 'function' ? gain(i) : gain);
  }
  return out;
}

function synthesize(definition) {
  const count = SAMPLE_RATE * DURATION_SECONDS;
  const fade = Math.floor(CROSSFADE_SECONDS * SAMPLE_RATE);
  const totalCount = count + fade;
  const random = rng(definition.seed);
  const raw = noise(totalCount, random);
  let out = new Float64Array(totalCount);

  switch (definition.kind) {
    case 'white':
      out = cascade(raw, 'highpass', 40, 0.7, 1);
      break;
    case 'pink':
      out = pinkNoise(totalCount, random);
      break;
    case 'brown':
      out = brownNoise(totalCount, random);
      break;
    case 'green': {
      const mid = cascade(cascade(raw, 'highpass', 520, 0.9, 2), 'lowpass', 1250, 0.9, 3);
      out = mid;
      break;
    }
    case 'lowFan': {
      const whoosh = cascade(cascade(raw, 'highpass', 90, 0.7, 1), 'lowpass', 420, 0.7, 2);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const wobble = 0.78 + 0.22 * seamless(0.25, t);
        out[i] = whoosh[i] * wobble;
      }
      break;
    }
    case 'boxFan': {
      const air = cascade(cascade(raw, 'highpass', 480, 0.7, 1), 'lowpass', 2600, 0.75, 2);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const blades = 0.58 + 0.42 * seamless(1 / 18, t);
        out[i] = air[i] * blades;
      }
      break;
    }
    case 'softRain': {
      const mist = cascade(cascade(raw, 'highpass', 2200, 0.7, 1), 'lowpass', 7000, 0.7, 1);
      const drops = new Float64Array(totalCount);
      const glass = new Float64Array(totalCount);
      addDrops(drops, random, 0.006, 0.85, 0.978, 4200);
      addDrops(glass, random, 0.0022, 0.7, 0.986, 5600);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const fall = 0.84 + 0.16 * seamless(6, t, 0.6);
        out[i] = (mist[i] * 0.28 + drops[i] + glass[i] * 0.75) * fall;
      }
      break;
    }
    case 'heavyRain': {
      const sheet = cascade(cascade(raw, 'highpass', 220, 0.7, 1), 'lowpass', 1800, 0.7, 2);
      const body = cascade(noise(totalCount, random), 'lowpass', 520, 0.7, 2);
      const drops = new Float64Array(totalCount);
      addDrops(drops, random, 0.014, 0.62, 0.972, 1500);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const downpour = 0.74 + 0.26 * seamless(4, t, 1.1);
        out[i] = (sheet[i] * 1.05 + body[i] * 0.95 + drops[i]) * downpour;
      }
      break;
    }
    case 'fireplace': {
      const roar = cascade(raw, 'lowpass', 260, 0.7, 3);
      const crackle = new Float64Array(totalCount);
      const pop = new Float64Array(totalCount);
      addDrops(crackle, random, 0.0042, 0.38, 0.989, 1500);
      addDrops(pop, random, 0.0011, 0.46, 0.992, 820);
      const softCrackle = cascade(crackle, 'lowpass', 2200, 0.7, 1);
      const softPop = cascade(pop, 'lowpass', 1600, 0.7, 1);
      out = mix(totalCount, [[roar, 1.05], [softCrackle, 1.25], [softPop, 0.9]]);
      break;
    }
    case 'nightCoast': {
      const surf = cascade(raw, 'lowpass', 95, 0.7, 4);
      const wind = cascade(noise(totalCount, random), 'lowpass', 200, 0.7, 2);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const swell = 0.48 + 0.52 * seamless(12, t, 0.4);
        out[i] = surf[i] * swell * 1.5 + wind[i] * 0.28;
      }
      break;
    }
    case 'rainforest': {
      const leaves = cascade(cascade(raw, 'highpass', 1600, 0.85, 1), 'lowpass', 5200, 0.75, 1);
      const breeze = cascade(noise(totalCount, random), 'bandpass', 2100, 0.7, 1);
      const moss = cascade(noise(totalCount, random), 'lowpass', 140, 0.7, 2);
      const drips = new Float64Array(totalCount);
      addDrops(drips, random, 0.0013, 1.05, 0.989, 3400);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const drift = 0.55 + 0.45 * seamless(8, t);
        const rustle = 0.58 + 0.42 * seamless(3, t, 0.8);
        out[i] = leaves[i] * rustle * 1.05 + breeze[i] * drift * 0.9 + moss[i] * 0.4 + drips[i];
      }
      break;
    }
    case 'thunderstormRain': {
      const rain = cascade(cascade(raw, 'highpass', 300, 0.7, 1), 'lowpass', 2200, 0.7, 1);
      const rumble = cascade(noise(totalCount, random), 'lowpass', 70, 0.7, 4);
      const drops = new Float64Array(totalCount);
      addDrops(drops, random, 0.024, 0.18, 0.95, 1400);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const roll = thunderRoll(t, 0.3);
        out[i] = rain[i] * 0.62 + drops[i] * 0.55 + rumble[i] * (0.35 + roll * 1.4) * 5.2;
      }
      break;
    }
    case 'forestStream': {
      const flow = cascade(cascade(raw, 'highpass', 160, 0.75, 1), 'lowpass', 780, 0.7, 2);
      const sparkle = cascade(noise(totalCount, random), 'bandpass', 1500, 1.2, 1);
      const bubbles = new Float64Array(totalCount);
      addBubbles(bubbles, random, 0.007, 0.78, 0.98, 480);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const current = 0.55 + 0.45 * seamless(3, t);
        out[i] = flow[i] * current * 1.05 + sparkle[i] * 0.28 + bubbles[i];
      }
      break;
    }
    case 'nightWind': {
      const body = cascade(raw, 'bandpass', 520, 0.6, 1);
      const air = cascade(noise(totalCount, random), 'bandpass', 1600, 0.75, 1);
      const whistle = cascade(noise(totalCount, random), 'bandpass', 2400, 1.4, 1);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const gust = 0.4 + 0.6 * seamless(6, t) * (0.6 + 0.4 * seamless(12, t, 1.2));
        out[i] = body[i] * gust * 1.15 + air[i] * gust * 0.7 + whistle[i] * gust * 0.28;
      }
      break;
    }
    case 'oceanWaves': {
      const surf = cascade(raw, 'lowpass', 640, 0.7, 2);
      const foam = cascade(noise(totalCount, random), 'bandpass', 1900, 0.85, 1);
      const wash = cascade(noise(totalCount, random), 'lowpass', 160, 0.7, 2);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const cycle = seamless(6, t);
        const crash = Math.pow(cycle, 2.1);
        out[i] = wash[i] * 1.05 + surf[i] * (0.38 + crash * 1.25) + foam[i] * crash * 0.85;
      }
      break;
    }
    case 'distantThunder': {
      const rumble = cascade(noise(totalCount, random), 'lowpass', 70, 0.7, 3);
      const body = cascade(cascade(raw, 'highpass', 70, 0.7, 1), 'lowpass', 210, 0.7, 2);
      for (let i = 0; i < totalCount; i++) {
        const t = i / SAMPLE_RATE;
        const roll = thunderRoll(t, 1.1);
        out[i] = rumble[i] * roll * 1.5 + body[i] * roll * 1.8;
      }
      break;
    }
  }

  const loop = new Float64Array(count);
  for (let i = 0; i < count; i++) loop[i] = out[i];
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    loop[i] = out[count + i] * Math.cos(t * Math.PI * 0.5) + out[i] * Math.sin(t * Math.PI * 0.5);
  }

  if (definition.kind === 'lowFan') {
    for (let i = 0; i < count; i++) {
      const t = i / SAMPLE_RATE;
      const wobble = 0.86 + 0.14 * Math.sin(t * Math.PI * 2 * 4);
      loop[i] += (Math.sin(t * Math.PI * 2 * 96) * 0.06 + Math.sin(t * Math.PI * 2 * 192) * 0.025) * wobble;
    }
  } else if (definition.kind === 'boxFan') {
    for (let i = 0; i < count; i++) {
      const t = i / SAMPLE_RATE;
      const blades = 0.85 + 0.15 * Math.sin(t * Math.PI * 2 * 18);
      loop[i] += (Math.sin(t * Math.PI * 2 * 186) * 0.16 + Math.sin(t * Math.PI * 2 * 372) * 0.06) * blades;
    }
  }

  let mean = 0;
  for (const sample of loop) mean += sample;
  mean /= count;
  let sumSq = 0;
  for (let i = 0; i < count; i++) {
    loop[i] -= mean;
    sumSq += loop[i] * loop[i];
  }
  const rms = Math.sqrt(sumSq / count);
  const rmsGain = TARGET_RMS / Math.max(rms, 0.0001);
  let peak = 0;
  for (let i = 0; i < count; i++) {
    loop[i] *= rmsGain;
    peak = Math.max(peak, Math.abs(loop[i]));
  }
  if (peak > TARGET_PEAK) {
    const peakGain = TARGET_PEAK / peak;
    for (let i = 0; i < count; i++) loop[i] *= peakGain;
  }
  return loop;
}

function writeWav(file, samples) {
  const dataBytes = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < samples.length; i++) {
    buffer.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  fs.writeFileSync(file, buffer);
}

fs.mkdirSync(OUTPUT, { recursive: true });
const manifest = {
  product: 'Murmurfield',
  generator: 'scripts/generate-sounds.js',
  sampleRate: SAMPLE_RATE,
  channels: 1,
  bitDepth: 16,
  durationSeconds: DURATION_SECONDS,
  crossfadeSeconds: CROSSFADE_SECONDS,
  targetPeak: TARGET_PEAK,
  rights: 'Procedurally synthesized for Murmurfield. No recordings, samples, music, or third-party audio were used.',
  sounds: definitions.map(({ id, seed, kind, label }) => ({ id, label, seed, algorithm: kind, file: `${id}.wav` })),
};

for (const definition of definitions) {
  writeWav(path.join(OUTPUT, `${definition.id}.wav`), synthesize(definition));
}
fs.writeFileSync(path.join(OUTPUT, 'rights-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Generated ${definitions.length} original Murmurfield loops in ${OUTPUT}`);
